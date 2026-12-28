import { test } from 'node:test';
import assert from 'node:assert/strict';
import { columnsFor, MISSING, missingTiles, REPORTS } from '../src/lib/sheet.ts';

const WIDTHS = [320, 390, 768, 1024, 1440, 2560];

test('28 of the 1,727 tiles are missing at every screen size', () => {
	assert.equal(REPORTS, 1727);
	assert.equal(MISSING, 28);
	for (const width of WIDTHS) {
		const missing = missingTiles(columnsFor(width));
		assert.equal(new Set(missing).size, 28, `${width}`);
		assert.ok(missing.every((tile) => Number.isInteger(tile) && tile >= 0 && tile < 1727), `${width}`);
	}
});

test('the wall has 1,728 places, so exactly one stays empty at the end', () => {
	for (const width of WIDTHS) assert.equal(1728 % columnsFor(width), 0, `${width}`);
});

test('missing tiles are at least four places apart', () => {
	for (const width of WIDTHS) {
		const columns = columnsFor(width);
		const missing = missingTiles(columns).map((tile) => [tile % columns, Math.floor(tile / columns)]);
		for (const [i, a] of missing.entries()) {
			for (const b of missing.slice(i + 1)) assert.ok(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) >= 4);
		}
	}
});

test('the wall is the same on every visit', () => {
	assert.deepEqual(missingTiles(72), missingTiles(72));
});

test('the reports that arrived and the missing ones add up to all of them', () => {
	for (const width of WIDTHS) {
		const missing = new Set(missingTiles(columnsFor(width)));
		const arrived = Array.from({ length: REPORTS }, (_, tile) => tile).filter((tile) => !missing.has(tile));
		assert.equal(arrived.length, 1699, `${width}`);
		assert.equal(arrived.length + missing.size, REPORTS, `${width}`);
	}
});
