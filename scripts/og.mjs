// Draws public/og.png (1200x630) with the same art as the page, using a local headless Chrome.
// Run it again only when the image must change: npm run og
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { place, THINGS } from '../src/lib/things.ts';

const root = new URL('..', import.meta.url);
const inline = async (path, type) =>
	`data:${type};base64,${(await readFile(new URL(path, root))).toString('base64')}`;
const art = (name) => inline(`src/assets/art/${name}.webp`, 'image/webp');
const font = await inline('node_modules/@fontsource/dela-gothic-one/files/dela-gothic-one-latin-400-normal.woff2', 'font/woff2');
const trolley = (await readFile(new URL('src/components/Trolley.astro', root), 'utf8')).match(/<svg[\s\S]*<\/svg>/)[0];
const MAN = 330;
const load = [];
for (const thing of THINGS.slice(0, 6)) load.push(place(load, thing));
const pile = await Promise.all(
	load.map(async ({ id, x, y }) => {
		const { h, ratio } = THINGS.find((t) => t.id === id);
		const width = MAN * h * ratio;
		return `<img style="position:absolute;height:${MAN * h}px;left:${470 + MAN * (0.7 + x) - width / 2}px;bottom:${84 + MAN * (0.149 + y)}px" src="${await art(`things/${id}`)}">`;
	}),
);

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:D;src:url(${font})}
*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;background:#ffbf2b;color:#17123a;font-family:D}
h1{position:absolute;left:56px;top:44px;margin:0;font-weight:400;font-size:78px;line-height:.98;letter-spacing:-1px}
p{position:absolute;left:58px;top:216px;margin:0;font-size:27px;line-height:1.25}
.sun{position:absolute;right:30px;bottom:150px;width:360px;height:360px;border-radius:50%;background:#ff6a1f}
.city{position:absolute;inset:auto 0 96px;height:470px;background:url(${await art('sevilla')}) right -60px bottom/auto 100% repeat-x}
.curb{position:absolute;inset:auto 0 52px;height:48px;background:url(${await art('azulejos')}) 0 -48px/192px auto;border-block:3px solid #17123a}
.road{position:absolute;inset:auto 0 0;height:52px;background:#2a2456}
.man{position:absolute;left:470px;bottom:84px;height:${MAN}px}.trolley{position:absolute;left:${470 + MAN * 0.655}px;bottom:84px;width:${MAN * 0.96}px}</style>
<div class="sun"></div><div class="city"></div><div class="curb"></div><div class="road"></div>
${trolley}${pile.join('')}<img class="man" src="${await art('empujar')}">
<h1>I make sure<br>things arrive.</h1><p>Jesús de Dios<br>Software engineer, backend and architecture</p>`;

const dir = await mkdtemp(join(tmpdir(), 'portfolio-og-'));
try {
	await writeFile(join(dir, 'og.html'), html);
	execFileSync(process.env.CHROME_PATH ?? 'google-chrome', [
		'--headless',
		'--disable-gpu',
		'--hide-scrollbars',
		'--force-device-scale-factor=1',
		'--window-size=1200,630',
		`--user-data-dir=${join(dir, 'profile')}`,
		`--screenshot=${fileURLToPath(new URL('public/og.png', root))}`,
		`file://${join(dir, 'og.html')}`,
	]);
} finally {
	await rm(dir, { recursive: true, force: true, maxRetries: 3 });
}
