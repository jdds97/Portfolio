// Opens each live project with one GET and checks the status AND a text on the page.
// Writes the date and result to src/data/live-check.json. Exits 1 if any check fails.
// Options (used by the tests): --targets <file.json> --out <file.json>
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
	options: { targets: { type: 'string' }, out: { type: 'string' } },
});
const targetsFile = values.targets ?? new URL('../src/data/projects.json', import.meta.url);
const outFile = values.out ?? new URL('../src/data/live-check.json', import.meta.url);

const pageText = (html) =>
	html
		.replace(/<!--[\s\S]*?-->/g, ' ')
		.replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/&nbsp;/g, ' ')
		.replace(/\s+/g, ' ');

async function check({ url, expected }) {
	try {
		const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
		const found = pageText(await response.text()).includes(expected);
		return { url, expected, status: response.status, found, ok: response.status === 200 && found };
	} catch (error) {
		return { url, expected, status: null, found: false, ok: false, error: String(error.cause?.code ?? error.name) };
	}
}

const targets = JSON.parse(await readFile(targetsFile, 'utf8'));
const results = await Promise.all(targets.map(check));
const projects = Object.fromEntries(targets.map((target, i) => [target.id, results[i]]));

await writeFile(outFile, JSON.stringify({ checkedAt: new Date().toISOString(), projects }, null, '\t') + '\n');

for (const result of results) {
	const detail = result.error ?? `status ${result.status}, "${result.expected}" ${result.found ? 'found' : 'not found'}`;
	console.log(`${result.ok ? 'ok  ' : 'FAIL'} ${result.url}: ${detail}`);
}
process.exitCode = results.every((result) => result.ok) ? 0 : 1;
