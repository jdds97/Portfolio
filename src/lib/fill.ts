/** Puts values in the {gaps} of a text. A gap without a value is a mistake, so it stops. */
export function fill(text: string, values: Record<string, string | number>): string {
	return text.replace(/\{(\w+)\}/g, (_, key: string) => {
		if (!(key in values)) throw new Error(`No value for {${key}} in "${text}"`);
		return String(values[key]);
	});
}
