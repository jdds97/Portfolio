import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
let out;
let pages;

before(() => {
	out = mkdtempSync(join(tmpdir(), 'portfolio-build-'));
	const run = spawnSync('npx', ['astro', 'build', '--outDir', out], {
		cwd: root,
		env: { ...process.env, BASE_PATH: '/Portfolio/', SITE_URL: 'https://example.test' },
		encoding: 'utf8',
	});
	assert.equal(run.status, 0, run.stdout + run.stderr);
	pages = ['index.html', '404.html'].map((name) => ({ name, html: readFileSync(join(out, name), 'utf8') }));
});

after(() => rmSync(out, { recursive: true, force: true }));

const visibleText = (html) =>
	html
		.replace(/<!--[\s\S]*?-->/g, ' ')
		.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
		.replace(/<[^>]+>/g, ' ');

// Text, attributes and JSON-LD, without CSS and SVG coordinates (numbers that are not content).
const content = (html) => html.replace(/<style\b[\s\S]*?<\/style>/gi, ' ').replace(/\sd="[^"]*"/g, '');

test('the only scripts are JSON-LD and no script file is built', () => {
	for (const { name, html } of pages) {
		for (const tag of html.match(/<script\b[^>]*>/gi) ?? []) {
			assert.match(tag, /type="application\/ld\+json"/, name);
		}
		assert.doesNotMatch(html, /\son[a-z]+="/i, name);
	}
	const files = readdirSync(out, { recursive: true });
	assert.deepEqual(files.filter((f) => String(f).endsWith('.js')), []);
});

test('no phone number', () => {
	for (const { name, html } of pages) {
		assert.doesNotMatch(content(html), /692|href="tel:|"telephone"/, name);
	}
});

test('none of the banned skills', () => {
	for (const { name, html } of pages) {
		assert.doesNotMatch(content(html), /kubernetes|azure|\bgcp\b|kafka|dutch|bachelor/i, name);
	}
});

test('no em dash and no exclamation mark in visible text', () => {
	for (const { name, html } of pages) {
		assert.doesNotMatch(content(html), /\u2014|&mdash;|&#8212;/, name);
		assert.doesNotMatch(visibleText(html), /!/, name);
	}
});

test('internal links and assets respect BASE_PATH and point at files that exist', () => {
	for (const { name, html } of pages) {
		const urls = [
			...[...html.matchAll(/\s(?:href|src)="([^"]*)"/g)].map((m) => m[1]),
			...[...html.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map((m) => m[1]),
		].filter((url) => !/^(https:|mailto:|data:|#)/.test(url));
		assert.ok(urls.length > 0, name);
		for (const url of urls) {
			assert.ok(url.startsWith('/Portfolio/'), `${name}: ${url}`);
			const file = url.slice('/Portfolio/'.length).split('#')[0] || 'index.html';
			assert.ok(existsSync(join(out, file)), `${name}: ${url} has no file`);
		}
	}
});

test('metadata uses SITE_URL and BASE_PATH', () => {
	const { html } = pages[0];
	assert.match(html, /<html lang="en"/);
	assert.match(html, /<title>Jesús de Dios, Python backend engineer<\/title>/);
	assert.match(html, /<link rel="canonical" href="https:\/\/example\.test\/Portfolio\/"/);
	assert.match(html, /property="og:image" content="https:\/\/example\.test\/Portfolio\/og\.png"/);
	const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
	assert.equal(data['@type'], 'Person');
	assert.ok(existsSync(join(out, 'robots.txt')));
	const png = readFileSync(join(out, 'og.png'));
	assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});
