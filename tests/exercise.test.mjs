import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildExercise } from '../src/lib/exercise.ts';

test('the exercise has 12 properties with unique names', () => {
	const properties = buildExercise();
	assert.equal(properties.length, 12);
	assert.equal(new Set(properties.map((p) => p.name)).size, 12);
});

test('exactly one property has different totals', () => {
	const off = buildExercise().filter((p) => p.theirs.length !== p.ours.length);
	assert.equal(off.length, 1);
});

test('exactly one booking is missing on our side, and only in that property', () => {
	let missing = 0;
	for (const property of buildExercise()) {
		const theirs = property.theirs.map((b) => b.ref);
		const ours = property.ours.map((b) => b.ref);
		assert.equal(new Set(theirs).size, theirs.length);
		assert.ok(ours.every((ref) => theirs.includes(ref)));
		const gone = theirs.filter((ref) => !ours.includes(ref));
		missing += gone.length;
		assert.equal(gone.length, theirs.length - ours.length);
		for (const booking of property.ours) {
			assert.deepEqual(booking, property.theirs.find((b) => b.ref === booking.ref));
		}
	}
	assert.equal(missing, 1);
});

test('the exercise is the same on every run', () => {
	assert.deepEqual(buildExercise(), buildExercise());
});
