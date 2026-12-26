import { runInNewContext } from 'node:vm';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, existsSync, statSync } from 'node:fs';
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
	pages = ['index.html', 'es/index.html', 'nl/index.html', '404.html'].map((name) => ({ name, html: readFileSync(join(out, name), 'utf8') }));
});

after(() => rmSync(out, { recursive: true, force: true }));

const visibleText = (html) =>
	html
		.replace(/<!--[\s\S]*?-->/g, ' ')
		.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
		.replace(/<[^>]+>/g, ' ');

// Text, attributes and JSON-LD, without CSS and SVG coordinates (numbers that are not content).
const content = (html) => html.replace(/<style\b[\s\S]*?<\/style>/gi, ' ').replace(/\sd="[^"]*"/g, '');

test('scripts are the page\'s own, small, and nothing depends on another server', () => {
	for (const { name, html } of pages) {
		for (const [, src] of html.matchAll(/<script\b[^>]*\ssrc="([^"]*)"/gi)) {
			assert.ok(src.startsWith('/Portfolio/'), `${name}: ${src}`);
		}
		assert.doesNotMatch(html, /\son[a-z]+="/i, name);
	}
	const scripts = readdirSync(out, { recursive: true }).map(String).filter((f) => f.endsWith('.js'));
	const bytes = scripts.reduce((sum, file) => sum + statSync(join(out, file)).size, 0);
	assert.ok(bytes < 40_000, `${bytes} bytes of JavaScript`);
});

test('scroll timelines stay out of the animation shorthand, where browsers drop them', () => {
	const css = pages[0].html;
	assert.match(css, /animation-timeline:\s*scroll\(/);
	assert.doesNotMatch(css, /animation:[^;}]*\b(?:scroll|view)\(/);
});

test('the envelopes of the canal escape the global max-width, which would make them 0 wide', () => {
	assert.match(pages[0].html, /sky[^{}]*svg\s*\{[^}]*max-width:\s*none/);
});

test('what only works with JavaScript is hidden until it runs', () => {
	const { html } = pages[0];
	for (const hook of ['data-lights', 'data-drop', 'data-fix', 'data-controls', 'data-switch', 'data-panel', 'data-try', 'data-techno']) {
		const tag = html.match(new RegExp(`<[^>]*\\s${hook}\\b[^>]*>`))?.[0] ?? '';
		assert.match(tag, /\shidden\b/, hook);
	}
	assert.match(html, /<div class="wrap play"[^>]*\shidden/);
});

test('without JavaScript no poster button can be pressed', () => {
	for (const { name, html } of pages.filter(({ name }) => name.endsWith('index.html'))) {
		const posters = html.match(/<button\b[^>]*\sdata-poster\b[^>]*>/g) ?? [];
		assert.equal(posters.length, 8, name);
		for (const tag of posters) assert.match(tag, /\sdisabled\b/, `${name}: ${tag}`);
	}
});

test('every image says what it shows or is marked as decoration', () => {
	for (const { name, html } of pages) {
		for (const tag of html.match(/<img\b[^>]*>/g) ?? []) assert.match(tag, /\salt(=|\s|>)/, `${name}: ${tag}`);
	}
});

// 9 to 15 digits with at most a separator or two between them, so "1,727" and "8,000" pass.
const PHONE = /(?<![\w/#]|\d[.,])(?:\+|\(\+?)?\d(?:(?:[ .\u00a0()-]|&nbsp;){0,2}\d){8,14}(?![\w/]|[.,]\d)/;

test('no phone number', () => {
	for (const number of ['+34 600 123 456', '655-123-456', '655 12 34 56', '600.123.456', '655123456', '(+31) 6 1234 5678']) {
		assert.match(`Call ${number}, or write.`, PHONE);
	}
	for (const number of ['1,727', '8,000', '23,000', '1200', 'viewBox="0 0 420 260"']) assert.doesNotMatch(number, PHONE);
	for (const { name, html } of pages) {
		// Sizes and coordinates are long runs of numbers that nobody can dial.
		const text = content(html).replace(/\s(?:viewBox|style|srcset|sizes)="[^"]*"/g, '');
		assert.doesNotMatch(text, PHONE, name);
		assert.doesNotMatch(text, /href="tel:|"telephone"/, name);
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
			assert.ok(existsSync(join(out, file.endsWith('/') ? `${file}index.html` : file)), `${name}: ${url} has no file`);
		}
	}
});

test('each language has its address, and they all point at each other', () => {
	for (const [name, lang, url] of [['index.html', 'en', ''], ['es/index.html', 'es', 'es/'], ['nl/index.html', 'nl', 'nl/']]) {
		const { html } = pages.find((page) => page.name === name);
		assert.match(html, new RegExp(`<html lang="${lang}"`));
		assert.ok(html.includes(`<link rel="canonical" href="https://example.test/Portfolio/${url}"`), name);
		for (const [code, path] of [['en', ''], ['es', 'es/'], ['nl', 'nl/'], ['x-default', '']]) {
			assert.ok(html.includes(`hreflang="${code}" href="https://example.test/Portfolio/${path}"`), `${name} ${code}`);
		}
		assert.match(html, new RegExp(`data-lang="${lang}" aria-current="true"`));
		assert.equal(html.includes('Ik spreek nog geen Nederlands'), lang === 'nl');
	}
});

test('every page links to the live site of each project', () => {
	const projects = JSON.parse(readFileSync(new URL('../src/data/projects.json', import.meta.url), 'utf8'));
	const languages = pages.filter(({ name }) => name.endsWith('index.html'));
	assert.equal(languages.length, 3);
	for (const { name, html } of languages) {
		for (const { url } of projects) assert.ok(html.includes(`href="${url}"`), `${name} ${url}`);
	}
});

test('no date in the page that will look old', () => {
	for (const { name, html } of pages) assert.doesNotMatch(visibleText(html), /\b20[1-3]\d\b/, name);
});

test('metadata uses SITE_URL and BASE_PATH', () => {
	const { html } = pages[0];
	assert.match(html, /<html lang="en"/);
	assert.match(html, /<title>Jesús de Dios, software engineer, backend and architecture<\/title>/);
	assert.match(html, /<link rel="canonical" href="https:\/\/example\.test\/Portfolio\/"/);
	assert.match(html, /property="og:image" content="https:\/\/example\.test\/Portfolio\/og\.png"/);
	const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
	assert.equal(data['@type'], 'Person');
	assert.ok(existsSync(join(out, 'robots.txt')));
	const png = readFileSync(join(out, 'og.png'));
	assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});

test('the English address opens the language that was picked, or the one of the browser', () => {
	const script = pages[0].html.match(/<script>([^<]*navigator\.languages[^]*?)<\/script>/)[1];
	const visit = (picked, languages) => {
		let to = 'stays';
		runInNewContext(script, {
			document: { documentElement: { classList: { add() {} }, dataset: {} } },
			localStorage: { getItem: (key) => (key === 'lang' ? picked : null) },
			navigator: { languages },
			location: { hash: '#work', replace: (url) => (to = url) },
		});
		return to;
	};
	assert.equal(visit(null, ['es-ES', 'en']), 'es/#work');
	assert.equal(visit(null, ['fr-FR', 'nl-NL']), 'nl/#work');
	assert.equal(visit(null, ['fr-FR']), 'stays');
	assert.equal(visit('en', ['es-ES']), 'stays');
	assert.equal(visit('es', ['en-GB']), 'es/#work');
	assert.equal(visit('nl', ['es-ES']), 'nl/#work');
	assert.equal(visit('xx', ['es-ES']), 'es/#work');
});
