import { seeded } from './random.ts';

/** Position of each painted motif in src/assets/art/azulejos.webp (4 by 4). */
export const TILES = {
	board: [0, 0],
	orange: [1, 0],
	camera: [2, 0],
	ball: [3, 0],
	bulb: [0, 1],
	key: [1, 1],
	envelope: [2, 1],
	bike: [3, 1],
	windmill: [0, 2],
	lock: [1, 2],
	suitcase: [2, 2],
	notebook: [3, 2],
	dish: [0, 3],
	cloud: [1, 3],
	padlock: [2, 3],
	house: [3, 3],
} as const;

export type TileName = keyof typeof TILES;

/** The blue and white motifs that read as a report or a booking, so only the holes are orange. */
const REPORTS_OF: readonly TileName[] = ['envelope', 'key', 'suitcase', 'house'];

/** The motif painted on each tile of the wall, the same on every visit. */
export function reportMotifs(count: number, seed = 29) {
	const random = seeded(seed);
	return Array.from({ length: count }, () => TILES[REPORTS_OF[Math.floor(random() * REPORTS_OF.length)]]);
}
