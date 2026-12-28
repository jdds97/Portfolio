// Draws public/og.png (1200x630) with the same scene as the page, using a local headless Chrome.
// Run it again only when the image must change: npm run build && npm run og
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('..', import.meta.url);
const inline = async (path, type) =>
	`data:${type};base64,${(await readFile(new URL(path, root))).toString('base64')}`;
const art = (name) => inline(`src/assets/art/${name}.webp`, 'image/webp');
const font = await inline('node_modules/@fontsource/dela-gothic-one/files/dela-gothic-one-latin-400-normal.woff2', 'font/woff2');

// The machine as the page has it without JavaScript: everything has already happened.
const page = await readFile(new URL('dist/index.html', root), 'utf8');
let machine = page.match(/<div class="machine"[\s\S]*?(<svg[\s\S]*?<\/svg>)/)[1];
for (const [, src] of machine.matchAll(/href="([^"]+)"/g)) {
	machine = machine.replaceAll(src, await inline(`dist/_astro/${basename(src)}`, 'image/webp'));
}

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:D;src:url(${font})}
*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;background:#ffbf2b;color:#17123a;font-family:D}
h1{position:absolute;left:44px;top:96px;margin:0;font-weight:400;font-size:57px;line-height:1;letter-spacing:-1px}
p{position:absolute;left:46px;top:44px;margin:0;font-size:24px;line-height:1.25}
.sun{position:absolute;right:20px;bottom:200px;width:400px;height:400px;border-radius:50%;background:#ff6a1f}
.city{position:absolute;inset:auto 0 60px;height:480px;background:url(${await art('sevilla')}) right -60px bottom/auto 100% repeat-x}
.curb{position:absolute;inset:auto 0 16px;height:48px;background:url(${await art('azulejos')}) 0 -48px/192px auto;border-block:3px solid #17123a}
.road{position:absolute;inset:auto 0 0;height:16px;background:#2a2456}
svg{position:absolute;right:28px;bottom:26px;width:660px;overflow:visible}
.ink,.panel{stroke:#17123a}.panel{fill:#2a2456}.name{fill:#fff;font-size:23px}.flat,.message text{fill:#17123a;font-size:20px}.message text{font-size:19px}
.press rect{fill:#1f45d8}.yes{fill:#fff;font-size:25px}.ask,.fault,.keys,.note,.finger{display:none}</style>
<div class="sun"></div><div class="city"></div><div class="curb"></div><div class="road"></div>${machine}
<h1>You press<br>a button.<br>I build what<br>happens<br>behind it.</h1><p>Jesús de Dios, software engineer, backend and architecture</p>`;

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
