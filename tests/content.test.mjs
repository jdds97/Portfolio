import { test } from 'node:test';
import assert from 'node:assert/strict';
import { en } from '../src/content/en.ts';
import { es } from '../src/content/es.ts';
import { nl } from '../src/content/nl.ts';
import { fill } from '../src/lib/fill.ts';

const flat = (value, path = '') =>
	typeof value === 'string' ? [[path, value]] : Object.entries(value).flatMap(([key, v]) => flat(v, path ? `${path}.${key}` : key));
const gaps = (text) => [...text.matchAll(/\{\w+\}/g)].map(([gap]) => gap).sort();
const base = Object.fromEntries(flat(en));

for (const text of [es, nl]) {
	test(`${text.name} has every text, with the same gaps`, () => {
		const mine = Object.fromEntries(flat(text));
		assert.deepEqual(Object.keys(mine), Object.keys(base));
		for (const [path, value] of Object.entries(base)) {
			assert.deepEqual(gaps(mine[path]), gaps(value), path);
			if (value) assert.ok(mine[path], `${path} is empty`);
		}
	});
}

// "may" and "march" are also verbs in English, so there only the capital letter counts.
const OLD = [
	/\b20[1-3]\d\b/,
	/\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/,
	/\b(enero|febrero|marzo|abril|mayo|junio|julio|agosto|sept?iembre|octubre|noviembre|diciembre)\b/i,
	/\b(januari|februari|maart|mei|juni|juli|augustus|oktober)\b/i,
	/\bnot open yet\b|\bavailable (from|until)\b|\bdisponible (desde|hasta)\b|\bbeschikbaar (vanaf|tot)\b/i,
];
const getsOld = (text) => OLD.some((pattern) => pattern.test(text));

test('nothing in the texts gets old: no years, months or availability', () => {
	for (const text of ['Since 2026', 'Available until spring', 'In March', 'Disponible desde marzo', 'Beschikbaar tot mei']) assert.ok(getsOld(text), text);
	for (const text of [en, es, nl]) {
		for (const [path, value] of flat(text)) assert.ok(!getsOld(value), `${text.code} ${path}: ${value}`);
	}
});

test('only the page in a language he does not speak says so', () => {
	assert.equal(en.notice, '');
	assert.equal(es.notice, '');
	assert.match(nl.notice, /Ik spreek nog geen Nederlands/);
});

test('fill puts the values in, and complains about a forgotten one', () => {
	assert.equal(fill('{n} of {total}', { n: 1, total: '2' }), '1 of 2');
	assert.throws(() => fill('{n}', {}), /\{n\}/);
});

test('the robot guard opens for the same things in the three languages', () => {
	for (const { name, rules } of [en, es, nl]) assert.deepEqual(rules.tries.map(({ pass }) => pass), [false, false, false, true, true], name);
});
