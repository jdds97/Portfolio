import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GROUPS, STICKERS } from '../src/lib/stickers.ts';
import { TEXTS } from '../src/content/index.ts';

test('every tool with a sticker is also written in the list, in the three languages', () => {
	const rename = { 'EventBridge, SQS': 'EventBridge' };
	for (const [lang, { skills }] of Object.entries(TEXTS)) {
		for (const { name, group } of STICKERS.filter((sticker) => sticker.name)) {
			const row = skills.list[GROUPS.indexOf(group)][1];
			assert.ok(row.includes(rename[name] ?? name), `${lang}: ${name} is not in "${row}"`);
		}
		for (const { id } of STICKERS.filter(({ group }) => group === 'say')) assert.ok(skills.slogans[id], `${lang}: ${id}`);
	}
});

test('every group has stickers, and no sticker is there twice', () => {
	for (const group of GROUPS) assert.ok(STICKERS.some((sticker) => sticker.group === group), group);
	assert.equal(new Set(STICKERS.map(({ id }) => id)).size, STICKERS.length);
});
