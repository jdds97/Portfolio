import data from '../data/stickers.json' with { type: 'json' };

/** The groups follow the first rows of the list next to the laptop. */
export const GROUPS = ['design', 'build', 'between', 'run', 'front', 'ai'] as const;
export type Group = (typeof GROUPS)[number] | 'say';

export interface Sticker {
	id: string;
	group: Group;
	shape: 'round' | 'square' | 'pill' | 'word' | 'say' | 'hexagon' | 'drawing';
	name?: string;
	/** The ones he uses most are bigger. */
	big?: boolean;
	/** Colours of the paper and of the letters. */
	back?: string;
	ink?: string;
	word?: string;
	/** Which drawing of assets/art/things it shows. */
	art?: string;
	/** A logo: the side of its box, and each colour with its shape. */
	box?: number;
	paths?: [string, string][];
}

/** Logos from Simple Icons (CC0) and, for AWS and Docker, Devicon (MIT). The brands belong to their owners. */
export const STICKERS = data as Sticker[];
