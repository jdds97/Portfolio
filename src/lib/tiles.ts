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
