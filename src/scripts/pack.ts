import type { Text } from '../content/index.ts';
import { fill } from '../lib/fill.ts';
import { FULL, place, THINGS, top, type Place, type Thing } from '../lib/things.ts';
import { calm, whileVisible } from './motion.ts';

/*
 * He packs the first things alone. Then he asks about each one, and the visitor decides.
 */
const hero = document.querySelector<HTMLElement>('.hero');
if (hero) {
	const $ = <T extends HTMLElement>(selector: string) => hero.querySelector<T>(selector)!;
	const load = $('.load');
	const ask = $('[data-ask]');
	const said = $('.said');
	const choices = $('[data-choices]');
	const again = $<HTMLButtonElement>('[data-again]');
	const pause = $<HTMLButtonElement>('[data-pause]');
	const node = (id: string) => load.querySelector<HTMLElement>(`[data-thing="${id}"]`)!;
	const words = JSON.parse(hero.dataset.words!) as { hero: Text['hero']; things: Text['things'] };
	const ALONE = 4;

	let packed: Place[] = [];
	let at = 0;
	let left = 0;
	let timer = 0;
	let step = 0; // apart from `timer`, so that a pause cannot cancel the next piece
	let visible = false;
	let paused = false;
	let mine = true; // he is still packing alone

	const move = (el: HTMLElement, x: number, y: number) => {
		el.style.setProperty('--x', String(x));
		el.style.setProperty('--y', String(y));
	};
	const tall = () => load.clientHeight;
	const run = () => visible && !paused && !calm.matches;

	function show() {
		const thing: Thing | undefined = THINGS[at];
		if (!thing) {
			ask.textContent = fill(words.hero.end, { n: packed.length });
			said.textContent = left ? fill(words.hero.left, { n: left }) : words.hero.all;
			const held = choices.contains(document.activeElement);
			choices.hidden = true;
			again.hidden = false;
			if (held) again.focus({ preventScroll: true });
			return;
		}
		ask.textContent = fill(words.hero.ask, { thing: words.things[thing.id][0] });
		const el = node(thing.id);
		el.dataset.state = 'asked';
		move(el, 0.46, top(packed) + 0.16);
	}

	function decide(yes: boolean) {
		const thing: Thing | undefined = THINGS[at];
		if (!thing) return;
		const el = node(thing.id);
		const keep = yes || 'always' in thing;
		said.textContent = words.things[thing.id][yes ? 1 : 2];
		at++;
		if (!keep) {
			left++;
			el.dataset.state = 'gone';
		} else {
			const spot = place(packed, thing);
			const drop = Math.max(0.06, top(packed) + 0.16 - spot.y) * tall();
			packed.push(spot);
			move(el, spot.x, spot.y);
			el.dataset.state = 'packed';
			if (!calm.matches) {
				el.animate(
					[
						{ transform: `translate(-50%, ${-drop}px) rotate(-6deg)`, easing: 'cubic-bezier(.5,0,.9,.6)' },
						{ transform: 'translate(-50%, 0) scale(1.08, .88)', offset: 0.62 },
						{ transform: 'translate(-50%, -9px) scale(.98, 1.03)', offset: 0.8 },
						{ transform: 'translate(-50%, 0)' },
					],
					{ duration: 520 },
				);
			}
			if (spot.y + thing.h > FULL) {
				packed.pop();
				left++;
				said.textContent = fill(words.hero.fell, { thing: words.things[thing.id][0] });
				setTimeout(() => (el.dataset.state = 'fell'), calm.matches ? 0 : 620);
			}
		}
		load.style.setProperty('--sway', `${Math.min(2.4, packed.length * 0.24)}deg`);
		clearTimeout(timer);
		clearTimeout(step);
		step = window.setTimeout(next, calm.matches ? 0 : 560);
	}

	function next() {
		show();
		if (mine && at >= ALONE) {
			mine = false;
			choices.hidden = false;
		}
		wait();
	}

	function wait() {
		clearTimeout(timer);
		if (mine && run()) timer = window.setTimeout(() => decide(true), at ? 1700 : 900);
	}

	function start() {
		packed = [];
		at = left = 0;
		for (const el of load.querySelectorAll<HTMLElement>('[data-thing]')) el.dataset.state = 'waiting';
		again.hidden = true;
	}

	const update = () => {
		hero.classList.toggle('go', run());
		wait();
	};

	start();
	if (calm.matches) {
		// No show, just the pile and the questions.
		for (const thing of THINGS.slice(0, ALONE)) {
			const spot = place(packed, thing);
			packed.push(spot);
			move(node(thing.id), spot.x, spot.y);
			node(thing.id).dataset.state = 'packed';
		}
		at = ALONE;
		pause.hidden = true;
	}
	$('.play').hidden = false;
	next();

	choices.addEventListener('click', (event) => {
		const button = (event.target as Element).closest('button');
		if (!button || node(THINGS[at]?.id ?? '')?.dataset.state !== 'asked') return;
		// Only from the first answer, so the show he does alone is not read out.
		for (const line of [said, ask]) line.setAttribute('role', 'status');
		decide(button.dataset.pack === 'yes');
	});
	again.addEventListener('click', () => {
		start();
		said.textContent = '';
		choices.hidden = false;
		next();
		choices.querySelector('button')!.focus();
	});
	pause.addEventListener('click', () => {
		paused = !paused;
		pause.setAttribute('aria-pressed', String(paused));
		pause.setAttribute('aria-label', paused ? words.hero.play : words.hero.pause);
		update();
	});
	whileVisible(hero, (now) => {
		visible = now;
		update();
	});
}
