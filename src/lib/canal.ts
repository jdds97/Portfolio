/*
 * A small model of how events travel between the services of Volts:
 * a service that is off keeps its messages, a repeated one counts once, and an old version never wins.
 */
export type House = 'bookings' | 'checkin' | 'locks' | 'users';
export const SWITCHES: readonly House[] = ['bookings', 'checkin', 'locks', 'users'];
const READERS = ['bookings', 'checkin', 'locks'] as const;

export interface Envelope {
	id: string;
	kind: 'booking' | 'registered' | 'code' | 'access';
	from: House;
	to: House;
	version?: number;
}
export type Result = 'waiting' | 'done' | 'repeated' | 'old';

export interface Canal {
	on: Record<House, boolean>;
	waiting: Record<House, Envelope[]>;
	seen: Set<string>;
	version: Record<(typeof READERS)[number], number>;
	sent: number;
	changes: number;
}

export const createCanal = (): Canal => ({
	on: { bookings: true, checkin: true, locks: true, users: true },
	waiting: { bookings: [], checkin: [], locks: [], users: [] },
	seen: new Set(),
	version: { bookings: 0, checkin: 0, locks: 0 },
	sent: 0,
	changes: 0,
});

export function sendBooking(canal: Canal, copies = 1): Envelope[] {
	if (!canal.on.bookings) return [];
	const id = `booking-${++canal.sent}`;
	return Array.from({ length: copies }, () => ({ id, kind: 'booking', from: 'bookings', to: 'checkin' }));
}

export function changeAccess(canal: Canal): Envelope[] {
	if (!canal.on.users) return [];
	const version = ++canal.changes;
	return READERS.map((to) => ({ id: `access-${version}-${to}`, kind: 'access', from: 'users', to, version }));
}

/** An envelope reaches its house. Says what the house does with it, and what leaves as a consequence. */
export function arrive(canal: Canal, envelope: Envelope): { result: Result; next: Envelope[] } {
	const { id, kind, to } = envelope;
	if (!canal.on[to]) {
		canal.waiting[to].push(envelope);
		return { result: 'waiting', next: [] };
	}
	if (kind === 'access') {
		const house = to as keyof Canal['version'];
		if (envelope.version! <= canal.version[house]) return { result: 'old', next: [] };
		canal.version[house] = envelope.version!;
		return { result: 'done', next: [] };
	}
	if (canal.seen.has(id)) return { result: 'repeated', next: [] };
	canal.seen.add(id);
	const next: Envelope[] = [];
	if (kind === 'booking') next.push({ id: `${id}-registered`, kind: 'registered', from: 'checkin', to: 'locks' });
	if (kind === 'registered') next.push({ id: `${id}-code`, kind: 'code', from: 'locks', to: 'checkin' });
	return { result: 'done', next };
}

/** Turns a house off or on. When it comes back it gets what was waiting, not always in the order it was sent. */
export function toggle(canal: Canal, house: House): Envelope[] {
	canal.on[house] = !canal.on[house];
	if (!canal.on[house]) return [];
	return canal.waiting[house].splice(0).sort((a, b) => (b.version ?? 0) - (a.version ?? 0));
}
