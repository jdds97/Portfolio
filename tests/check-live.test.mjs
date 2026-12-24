import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const script = new URL('../scripts/check-live.mjs', import.meta.url).pathname;
let server;
let origin;
let dir;
const requests = [];

before(async () => {
	dir = mkdtempSync(join(tmpdir(), 'portfolio-live-'));
	server = createServer((req, res) => {
		requests.push(`${req.method} ${req.url}`);
		res.statusCode = req.url === '/down' ? 503 : 200;
		res.end('<html><body><h1>Que <em>se</em> vea</h1><script>"Parked"</script></body></html>');
	});
	await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
	origin = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
	server.close();
	rmSync(dir, { recursive: true, force: true });
});

async function check(name, targets) {
	const input = join(dir, `${name}-targets.json`);
	const output = join(dir, `${name}-result.json`);
	writeFileSync(input, JSON.stringify(targets.map(([path, expected]) => ({ id: path, url: origin + path, expected }))));
	const child = spawn(process.execPath, [script, '--targets', input, '--out', output]);
	const code = await new Promise((resolve) => child.on('close', resolve));
	return { code, result: JSON.parse(readFileSync(output, 'utf8')) };
}

test('exits 0 and records date and result when status and text match, with one GET per site', async () => {
	requests.length = 0;
	const { code, result } = await check('ok', [['/a', 'Que se vea']]);
	assert.equal(code, 0);
	assert.equal(result.projects['/a'].ok, true);
	assert.match(result.checkedAt, /^\d{4}-\d{2}-\d{2}T/);
	assert.deepEqual(requests, ['GET /a']);
});

test('exits 1 when the status is 200 but the expected text is missing', async () => {
	const { code, result } = await check('missing', [['/a', 'Que se vea'], ['/b', 'Neu Studio']]);
	assert.equal(code, 1);
	assert.equal(result.projects['/b'].ok, false);
	assert.equal(result.projects['/b'].status, 200);
	assert.equal(result.projects['/a'].ok, true);
});

test('text that only appears inside a script does not count', async () => {
	const { code } = await check('script', [['/a', 'Parked']]);
	assert.equal(code, 1);
});

test('exits 1 when the status is not 200', async () => {
	const { code, result } = await check('down', [['/down', 'Que se vea']]);
	assert.equal(code, 1);
	assert.equal(result.projects['/down'].status, 503);
});
