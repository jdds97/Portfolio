import { between, seeded } from './random.ts';

export interface Booking {
	ref: string;
	checkIn: string;
	nights: number;
}

export interface Property {
	name: string;
	theirs: Booking[];
	ours: Booking[];
}

// Invented names. No real property or booking is used.
const NAMES = [
	'Casa Azahar',
	'Patio de la Luna',
	'Ático Giralda',
	'Loft Cartuja',
	'Casa del Limonero',
	'Estudio Alameda',
	'Piso Buganvilla',
	'La Azotea Azul',
	'Corral del Agua',
	'Casa Romero',
	'Dúplex Naranjo',
	'Mirador del Río',
];

/** 12 invented properties; exactly one of them lacks exactly one booking on our side. */
export function buildExercise(seed = 195): Property[] {
	const random = seeded(seed);
	const used = new Set<string>();
	const reference = () => {
		let ref: string;
		do ref = `R-${between(random, 1000, 9999)}`;
		while (used.has(ref));
		used.add(ref);
		return ref;
	};
	const properties = NAMES.map((name) => {
		let day = between(random, 1, 5);
		const theirs = Array.from({ length: between(random, 4, 7) }, (): Booking => {
			const booking = { ref: reference(), checkIn: `${day} Mar`, nights: between(random, 1, 3) };
			day += booking.nights + between(random, 0, 1);
			return booking;
		});
		return { name, theirs, ours: [...theirs] };
	});
	const broken = properties[between(random, 2, properties.length - 2)];
	broken.ours.splice(between(random, 1, broken.ours.length - 2), 1);
	return properties;
}
