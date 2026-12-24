// Draws public/og.png (1200x630) from the same sheet data as the page, using a local headless Chrome.
// Run it again only when the image must change: npm run og
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSheet } from '../src/lib/sheet.ts';
import { pencilLoop } from '../src/lib/pencil.ts';
import { seeded } from '../src/lib/random.ts';

const root = new URL('..', import.meta.url);
const font = await readFile(
	new URL('node_modules/@fontsource-variable/familjen-grotesk/files/familjen-grotesk-latin-wght-normal.woff2', root),
);

const random = seeded(28);
let squares = '';
let marks = '';
for (const { col, row, missing } of buildSheet()) {
	const x = col * 10 + 1.2;
	const y = row * 10 + 1.2;
	if (missing) marks += pencilLoop(x + 3.8, y + 3.8, 10, random);
	else squares += `M${x.toFixed(1)} ${y.toFixed(1)}h7.6v7.6h-7.6z`;
}

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:F;src:url(data:font/woff2;base64,${font.toString('base64')});font-weight:400 700}
body{margin:0;width:1200px;height:630px;overflow:hidden;background:#fbfcfa;color:#16211a;font-family:F;display:flex;align-items:center;gap:40px;padding-left:64px;box-sizing:border-box}
div{width:488px}h1{margin:0 0 32px;font-size:56px;line-height:1.06;font-weight:600;letter-spacing:-1px}p{margin:0;font-size:28px;color:#47554b}
svg{width:560px;flex:none}</style>
<div><h1>The system said it was sent.<br>I check that it arrived.</h1><p>Jesús de Dios, Python backend engineer</p></div>
<svg viewBox="-12 -12 504 384"><path fill="#1d5c3a" opacity=".3" d="${squares}"/><path fill="none" stroke="#c8321f" stroke-width="1.8" stroke-linecap="round" d="${marks}"/></svg>`;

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
