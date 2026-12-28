import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arrive, changeAccess, createCanal, sendBooking, toggle } from '../src/lib/canal.ts';

/** Runs every envelope to the end and returns what happened, in order. */
function run(canal, envelopes) {
	const seen = [];
	const queue = [...envelopes];
	while (queue.length) {
		const envelope = queue.shift();
		const { result, next } = arrive(canal, envelope);
		seen.push(`${envelope.kind} ${envelope.to} ${result}`);
		queue.push(...next);
	}
	return seen;
}

test('a booking goes from Bookings to the door code', () => {
	const canal = createCanal();
	assert.deepEqual(run(canal, sendBooking(canal)), ['booking checkin done', 'registered locks done', 'code checkin done']);
});

test('the same booking twice counts once', () => {
	const canal = createCanal();
	const seen = run(canal, sendBooking(canal, 2));
	assert.equal(seen.filter((s) => s === 'booking checkin done').length, 1);
	assert.equal(seen.filter((s) => s === 'booking checkin repeated').length, 1);
	assert.equal(seen.filter((s) => s.startsWith('code')).length, 1);
});

test('a house that is off keeps its messages, and reads them when it comes back', () => {
	const canal = createCanal();
	assert.deepEqual(toggle(canal, 'locks'), []);
	assert.deepEqual(run(canal, sendBooking(canal)), ['booking checkin done', 'registered locks waiting']);
	assert.equal(canal.waiting.locks.length, 1);
	const back = toggle(canal, 'locks');
	assert.equal(canal.waiting.locks.length, 0);
	assert.deepEqual(run(canal, back), ['registered locks done', 'code checkin done']);
});

test('a permission goes to the three houses that need it', () => {
	const canal = createCanal();
	assert.deepEqual(run(canal, changeAccess(canal)), ['access bookings done', 'access checkin done', 'access locks done']);
	assert.deepEqual(canal.version, { bookings: 1, checkin: 1, locks: 1 });
});

test('an old permission that arrives late never replaces a newer one', () => {
	const canal = createCanal();
	toggle(canal, 'locks');
	run(canal, changeAccess(canal));
	run(canal, changeAccess(canal));
	// Queues do not promise the order, so the newest comes first here.
	assert.deepEqual(run(canal, toggle(canal, 'locks')), ['access locks done', 'access locks old']);
	assert.equal(canal.version.locks, 2);
});

test('a house that is off sends nothing', () => {
	const canal = createCanal();
	toggle(canal, 'bookings');
	toggle(canal, 'users');
	assert.deepEqual(sendBooking(canal), []);
	assert.deepEqual(changeAccess(canal), []);
});

test('with Check-in off one booking waits, and turned on again it goes on to the door code', () => {
	const canal = createCanal();
	toggle(canal, 'checkin');
	assert.deepEqual(run(canal, sendBooking(canal)), ['booking checkin waiting']);
	assert.equal(canal.waiting.checkin.length, 1);
	assert.deepEqual(run(canal, toggle(canal, 'checkin')), ['booking checkin done', 'registered locks done', 'code checkin done']);
	assert.equal(canal.waiting.checkin.length, 0);
});
