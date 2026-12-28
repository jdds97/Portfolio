import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reportMotifs } from '../src/lib/tiles.ts';
import { REPORTS } from '../src/lib/sheet.ts';

// Envelope, key, suitcase and house: the blue and white ones that read as a report or a booking.
const CHOSEN = ['2,1', '1,1', '2,2', '3,3'];

test('the wall is painted only with the chosen tiles, and with all four', () => {
	const used = new Set(reportMotifs(REPORTS).map(String));
	assert.deepEqual([...used].sort(), [...CHOSEN].sort());
});

test('there is one tile for each report, the same on every visit', () => {
	assert.equal(reportMotifs(REPORTS).length, 1727);
	assert.deepEqual(reportMotifs(REPORTS), reportMotifs(REPORTS));
});
