import assert from 'node:assert/strict';
import test from 'node:test';
import { note, NOTES, SCORE, STEPS, voices } from '../src/lib/techno.ts';

test('every voice fills one bar and the kick is on each beat', () => {
	for (const [voice, line] of Object.entries(SCORE)) assert.match(line, /^[x.]{16}$/, voice);
	for (let step = 0; step < STEPS * 4; step++) assert.equal(voices(step).includes('kick'), step % 4 === 0, `step ${step}`);
});

test('the first bar has no clap or stab, the second has both', () => {
	const bar = (n) => new Set(Array.from({ length: STEPS }, (_, i) => voices(n * STEPS + i)).flat());
	assert.deepEqual([...bar(0)].sort(), ['hat', 'kick', 'rumble']);
	assert.deepEqual([...bar(1)].sort(), ['clap', 'hat', 'kick', 'rumble', 'stab']);
});

test('the note changes with the bar and comes back after the last one', () => {
	assert.equal(note(0), NOTES[0]);
	assert.equal(note(STEPS * 2), NOTES[2]);
	assert.equal(note(STEPS * NOTES.length), NOTES[0]);
});
