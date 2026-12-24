import { seeded } from './random.ts';

export const COLUMNS = 48;
export const ROWS = 36;
export const REPORTS = 1727;
export const MISSING = 28;
/** Minimum distance in cells between two missing squares, so their marks never touch. */
const SPACING = 4;

export interface Cell {
	col: number;
	row: number;
	missing: boolean;
}

/** 1,727 squares in a 48 by 36 grid (the last cell stays empty), 28 of them missing. */
export function buildSheet(seed = 1727): Cell[] {
	const random = seeded(seed);
	const cells: Cell[] = Array.from({ length: REPORTS }, (_, i) => ({
		col: i % COLUMNS,
		row: Math.floor(i / COLUMNS),
		missing: false,
	}));
	const picked: Cell[] = [];
	while (picked.length < MISSING) {
		const cell = cells[Math.floor(random() * cells.length)];
		const apart = picked.every(
			(other) => Math.max(Math.abs(other.col - cell.col), Math.abs(other.row - cell.row)) >= SPACING,
		);
		if (apart) {
			cell.missing = true;
			picked.push(cell);
		}
	}
	return cells;
}
