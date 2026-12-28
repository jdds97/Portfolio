import { test } from 'node:test';
import assert from 'node:assert/strict';
import { doorOpen } from '../src/lib/door.ts';

test('both fixes open the door when they are made', () => {
	assert.equal(doorOpen('quick', 0), true);
	assert.equal(doorOpen('proper', 0), true);
});

test('the quick fix works for one day: shut from the 24th hour', () => {
	assert.equal(doorOpen('quick', 23), true);
	assert.equal(doorOpen('quick', 24), false);
	assert.equal(doorOpen('quick', 48), false);
});

test('the proper fix keeps the door open', () => {
	for (const hours of [23, 24, 48, 24 * 365]) assert.equal(doorOpen('proper', hours), true);
});
