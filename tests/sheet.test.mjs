import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLUMNS, ROWS, buildSheet } from '../src/lib/sheet.ts';

test('the sheet has exactly 1,727 squares and 28 of them are missing', () => {
	const cells = buildSheet();
	assert.equal(COLUMNS, 48);
	assert.equal(ROWS, 36);
	assert.equal(cells.length, 1727);
	assert.equal(cells.filter((c) => c.missing).length, 28);
});

test('every square has its own position and the last cell stays empty', () => {
	const cells = buildSheet();
	const positions = new Set(cells.map((c) => `${c.col},${c.row}`));
	assert.equal(positions.size, 1727);
	assert.ok(cells.every((c) => c.col >= 0 && c.col < 48 && c.row >= 0 && c.row < 36));
	assert.ok(!positions.has('47,35'));
});

test('the missing squares are spread out, so their marks do not touch', () => {
	const missing = buildSheet().filter((c) => c.missing);
	for (const a of missing) {
		for (const b of missing) {
			if (a === b) continue;
			assert.ok(Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row)) >= 4);
		}
	}
	const quadrants = new Set(missing.map((c) => `${c.col < 24},${c.row < 18}`));
	assert.equal(quadrants.size, 4);
});

test('the sheet is the same on every run', () => {
	assert.deepEqual(buildSheet(), buildSheet());
});
