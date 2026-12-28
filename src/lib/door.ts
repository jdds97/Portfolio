export type Fix = 'quick' | 'proper';

/** The permissions behind the door expire after this long, unless events keep them up to date. */
export const EXPIRY_HOURS = 24;

/** Is the admin page still open this many hours after the fix? */
export function doorOpen(fix: Fix, hours: number): boolean {
	return fix === 'proper' || hours < EXPIRY_HOURS;
}
