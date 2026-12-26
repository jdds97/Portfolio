import { seeded } from './random.ts';

export const REPORTS = 1727;
export const MISSING = 28;
/** Minimum distance in tiles between two missing ones, so each has to be found on its own. */
const SPACING = 4;

/** Which of the 1,727 tiles are missing, for a wall with this number of columns. Positions are invented. */
export function missingTiles(columns: number, seed = 1727): number[] {
	const random = seeded(seed);
	const picked: number[] = [];
	const far = (a: number, b: number) =>
		Math.max(Math.abs((a % columns) - (b % columns)), Math.abs(Math.floor(a / columns) - Math.floor(b / columns))) >= SPACING;
	while (picked.length < MISSING) {
		const tile = Math.floor(random() * REPORTS);
		if (picked.every((other) => far(other, tile))) picked.push(tile);
	}
	return picked.sort((a, b) => a - b);
}

/** Columns that make a wall of 1,728 places (one stays empty at the end) with a good shape for this width. */
export const columnsFor = (width: number) => (width >= 1100 ? 72 : width >= 700 ? 54 : 32);
