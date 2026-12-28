import { test } from 'node:test';
import assert from 'node:assert/strict';
import { route } from '../src/lib/machine.ts';
import { TEXTS } from '../src/content/index.ts';

const at = (steps, key) => steps.findIndex((step) => step[key]);

test('it is booked when it is saved, before any message goes out', () => {
	for (const broken of [false, true]) {
		const steps = route(broken);
		assert.equal(steps[at(steps, 'booked')].place, 'data');
		assert.ok(at(steps, 'booked') < steps.findIndex(({ place }) => place === 'queue'));
	}
});

test('with the notices broken the message waits in the queue, and arrives after the fix', () => {
	const steps = route(true);
	const [waits, fixed, arrives] = [at(steps, 'waits'), at(steps, 'fixed'), at(steps, 'message')];
	assert.equal(steps[waits].place, 'queue');
	assert.ok(waits < fixed && fixed < steps.findIndex(({ place }) => place === 'notices') && arrives === steps.length - 1);
});

test('broken or not, it goes through the same places and ends the same way', () => {
	const places = (broken) => [...new Set(route(broken).map(({ place }) => place))];
	assert.deepEqual(places(true), places(false));
	assert.ok(route(false).at(-1).message);
	assert.equal(at(route(false), 'waits'), -1);
});

test('every step has its sentence in the three languages', () => {
	for (const [lang, { hero }] of Object.entries(TEXTS)) {
		for (const { say } of [...route(false), ...route(true)]) assert.ok(hero.says[say], `${lang}: ${say}`);
	}
});
