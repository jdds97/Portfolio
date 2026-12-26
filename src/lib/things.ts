/** Pieces of a system. Their texts are in src/content. Heights are in "man heights", so everything scales together. */
export const THINGS = [
	{ id: 'database', h: 0.3, ratio: 155 / 199, always: true },
	{ id: 'queue', h: 0.3, ratio: 208 / 203 },
	{ id: 'tests', h: 0.31, ratio: 151 / 211, always: true },
	{ id: 'alarm', h: 0.29, ratio: 222 / 207 },
	{ id: 'terraform', h: 0.21, ratio: 215 / 163 },
	{ id: 'cache', h: 0.37, ratio: 155 / 213 },
	{ id: 'orchestrator', h: 0.3, ratio: 214 / 215 },
	{ id: 'broadcast', h: 0.25, ratio: 197 / 195 },
	{ id: 'protection', h: 0.26, ratio: 147 / 206 },
	{ id: 'timeout', h: 0.27, ratio: 125 / 216 },
	{ id: 'replica', h: 0.25, ratio: 184 / 180 },
	{ id: 'agent', h: 0.33, ratio: 163 / 224 },
] as const;

export type Thing = (typeof THINGS)[number];
export type ThingId = Thing['id'];

/** Middle of the two piles on the trolley, and the height where things start to fall. */
const PILES = [0.25, 0.67];
export const FULL = 1.02;

export interface Place {
	id: ThingId;
	pile: number;
	x: number;
	y: number;
}

/** Puts the next thing on the lower pile. */
export function place(load: readonly Place[], thing: Pick<Thing, 'id' | 'h'>): Place {
	const heights = PILES.map((_, pile) =>
		load.filter((p) => p.pile === pile).reduce((sum, p) => sum + THINGS.find((t) => t.id === p.id)!.h, 0),
	);
	const pile = heights[1] < heights[0] ? 1 : 0;
	return { id: thing.id, pile, x: PILES[pile], y: Math.round(heights[pile] * 1000) / 1000 };
}

export const top = (load: readonly Place[]) =>
	load.reduce((max, p) => Math.max(max, p.y + THINGS.find((t) => t.id === p.id)!.h), 0);
