/** One bar of hard techno, written as a score: sixteen steps, and an x where something sounds. */
export const BPM = 148;
export const STEPS = 16;
export const SCORE = {
	kick: 'x...x...x...x...',
	rumble: '..xx..xx..xx..xx',
	hat: '..x...x...x...x.',
	clap: '....x.......x...',
	stab: 'x..x..x...x..x..',
} as const;
export type Voice = keyof typeof SCORE;

/** Seconds between two steps. */
export const STEP = 60 / BPM / 4;

/** The stab changes its note in each bar, so four bars go by before it repeats. */
export const NOTES = [55, 55, 65.41, 51.91];

/** What sounds in a step, counted from the start. The clap and the stab wait for the second bar. */
export function voices(step: number): Voice[] {
	const bar = Math.floor(step / STEPS);
	return (Object.keys(SCORE) as Voice[]).filter(
		(voice) => SCORE[voice][step % STEPS] === 'x' && (bar > 0 || (voice !== 'clap' && voice !== 'stab')),
	);
}
export const note = (step: number) => NOTES[Math.floor(step / STEPS) % NOTES.length];
