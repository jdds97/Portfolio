/** Internal link or asset under the configured base path. */
export function withBase(path = ''): string {
	const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
	return base + path.replace(/^\//, '');
}
