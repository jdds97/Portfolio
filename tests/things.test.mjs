import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { en } from '../src/content/en.ts';
import { FULL, place, THINGS, top } from '../src/lib/things.ts';

test('each thing goes on the lower pile, on top of what is already there', () => {
	const load = [];
	for (const thing of THINGS.slice(0, 4)) load.push(place(load, thing));
	const [database, queue, tests, alarm] = load;
	assert.deepEqual([database.y, queue.y], [0, 0]);
	assert.notEqual(database.pile, queue.pile);
	assert.equal(tests.pile, database.pile);
	assert.equal(tests.y, 0.3);
	assert.equal(alarm.pile, queue.pile);
	assert.equal(alarm.y, 0.3);
	assert.equal(top(load), 0.61);
	assert.equal(top([]), 0);
});

test('not everything fits, so something always falls', () => {
	const load = [];
	let fell = 0;
	for (const thing of THINGS) {
		const spot = place(load, thing);
		if (spot.y + thing.h > FULL) fell++;
		else load.push(spot);
	}
	assert.ok(fell > 0 && load.length > 5, `${fell} fell, ${load.length} packed`);
});

test('every thing has its drawing, its texts and its own id', () => {
	assert.deepEqual(Object.keys(en.things).sort(), THINGS.map((t) => t.id).sort());
	assert.equal(new Set(THINGS.map((t) => t.id)).size, THINGS.length);
	for (const { id } of THINGS) {
		assert.ok(existsSync(new URL(`../src/assets/art/things/${id}.webp`, import.meta.url)), id);
	}
});
