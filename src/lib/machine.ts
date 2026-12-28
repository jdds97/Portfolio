/** What happens behind the button of the first screen. */
export type Place = 'code' | 'data' | 'queue' | 'notices' | 'phone';

export interface Step {
	place: Place;
	/** Which sentence of `hero.says` goes with it. */
	say: 'get' | 'save' | 'queue' | 'broken' | 'fix' | 'sent' | 'resume' | 'done' | 'arrived';
	/** The booking is safe from here. What comes later can fail and wait. */
	booked?: true;
	waits?: true;
	fixed?: true;
	/** The message is on the phone. */
	message?: true;
}

export function route(broken: boolean): Step[] {
	return [
		{ place: 'code', say: 'get' },
		{ place: 'data', say: 'save', booked: true },
		...(broken
			? ([
					{ place: 'queue', say: 'broken', waits: true },
					{ place: 'queue', say: 'fix', fixed: true },
				] as const)
			: ([{ place: 'queue', say: 'queue' }] as const)),
		{ place: 'notices', say: broken ? 'resume' : 'sent' },
		{ place: 'phone', say: broken ? 'arrived' : 'done', message: true },
	];
}
