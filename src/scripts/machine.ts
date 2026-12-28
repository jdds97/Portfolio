import type { Text } from '../content/index.ts';
import { route, type Place } from '../lib/machine.ts';
import { calm, whileVisible } from './motion.ts';

/*
 * The booking goes round the machine: once when all is well, once with a broken piece.
 * After that, or as soon as somebody presses, it belongs to the visitor.
 */
const hero = document.querySelector<HTMLElement>('.hero');
if (hero) {
	const $ = <T extends Element = HTMLElement>(selector: string) => hero.querySelector<T>(selector)!;
	const words = JSON.parse(hero.dataset.words!) as Text['hero'];
	const says = $('[data-says]');
	const book = $<HTMLButtonElement>('[data-book]');
	const smash = $<HTMLButtonElement>('[data-break]');
	const stop = $<HTMLButtonElement>('[data-stop]');
	const note = $('.note');
	const finger = $('.finger');
	const message = $('.message');
	/** Every piece and its room, which is lit when the booking gets there. */
	const pieces = [...hero.querySelectorAll('[data-piece], [data-room]')];
	const mark = (id: string, name: 'on' | 'broken') => {
		for (const el of hero.querySelectorAll(`[data-piece=${id}], [data-room=${id}]`)) {
			el.classList.remove('on', 'broken');
			el.classList.add(name);
		}
	};

	// In the units of the drawing.
	const SPOT: Record<Place | 'button', [number, number]> = {
		button: [120, 327],
		code: [344, 206],
		data: [548, 404],
		queue: [440, 404],
		notices: [318, 404],
		phone: [130, 428],
	};
	const at = ([x, y]: [number, number], more = '') => `translate(${x}px, ${y}px) ${more}`;
	const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

	let turn = 0; // the run that is allowed to go on
	let demo: 'waiting' | 'playing' | 'over' = 'waiting';

	const state = (name: 'free' | 'wait' | 'booked') => {
		hero.dataset.state = name;
		for (const button of [book, smash]) button.setAttribute('aria-disabled', String(name !== 'free' && demo === 'over'));
	};
	const clean = () => {
		note.getAnimations().forEach((move) => move.cancel());
		finger.getAnimations().forEach((move) => move.cancel());
		hero.classList.remove('fixing');
		message.classList.remove('on');
		for (const el of pieces) el.classList.remove('on', 'broken');
	};
	const light = (id: string) => {
		mark(id, 'on');
		const thing = hero.querySelector(`[data-piece=${id}] .thing`);
		if (thing && !calm.matches) {
			const bump = ['none', 'scale(1.16, 0.9)', 'scale(0.95, 1.08)', 'none'].map((transform) => ({ transform }));
			thing.animate(bump, { duration: 380 });
		}
	};

	async function run(broken: boolean) {
		const mine = ++turn;
		const gone = () => mine !== turn;
		clean();
		state('wait');
		if (broken) mark('notices', 'broken');
		let from: Place | 'button' = 'button';
		for (const step of route(broken)) {
			says.textContent = words.says[step.say];
			if (step.place !== from) {
				const phone = step.place === 'phone';
				await note
					.animate(
						[
							{ opacity: 1, transform: at(SPOT[from]) },
							// Out of the phone by the pipe, not over the machine.
							...(from === 'button' ? [{ opacity: 1, transform: at([238, 206]), offset: 0.6 }] : []),
							// Behind him, and down to the ground floor.
							...(step.place === 'data' ? [
								{ opacity: 1, transform: at([602, 206]), offset: 0.55 },
								{ opacity: 1, transform: at([602, 404]), offset: 0.9 },
							] : []),
							{ opacity: phone ? 0 : 1, transform: at(SPOT[step.place], phone ? 'scale(0.4)' : '') },
						],
						{ duration: calm.matches ? 1 : 640, easing: 'ease-in-out', fill: 'forwards' },
					)
					.finished.catch(() => {});
				if (gone()) return;
				light(step.place);
				from = step.place;
			}
			if (step.booked) state('booked');
			if (step.message) message.classList.add('on');
			if (step.fixed) {
				hero!.classList.add('fixing');
				await wait(2200);
				if (gone()) return;
				hero!.classList.remove('fixing');
				light('notices');
			}
			await wait(step.waits ? 2400 : step.message ? 500 : 950);
			if (gone()) return;
		}
		if (demo === 'over') state('free');
	}

	/** Everything on and still, waiting for the visitor. */
	function rest() {
		turn++;
		demo = 'over';
		clean();
		for (const { place } of route(false)) mark(place, 'on');
		message.classList.add('on');
		state('free');
		says.textContent = words.yours;
		const held = document.activeElement === stop;
		stop.hidden = true;
		smash.hidden = false;
		if (held) smash.focus({ preventScroll: true });
	}

	async function show() {
		demo = 'playing';
		stop.hidden = false;
		smash.hidden = true;
		const mine = ++turn;
		await wait(700);
		if (mine !== turn) return;
		await finger
			.animate(
				[
					{ opacity: 0, transform: at([190, 470]) },
					{ opacity: 1, transform: at([128, 342]), offset: 0.65 },
					{ opacity: 1, transform: at([128, 342], 'scale(0.88)'), offset: 0.85 },
					{ opacity: 0, transform: at([170, 420]) },
				],
				{ duration: 1500, easing: 'ease-in-out' },
			)
			.finished.catch(() => {});
		if (mine !== turn) return;
		await run(false);
		if (turn !== mine + 1) return;
		await wait(1900);
		if (turn !== mine + 1) return;
		await run(true);
		if (turn !== mine + 2) return;
		await wait(2600);
		if (turn === mine + 2) rest();
	}

	function press(broken: boolean) {
		if (demo === 'over' && hero!.dataset.state !== 'free') return;
		demo = 'over';
		stop.hidden = true;
		smash.hidden = false;
		// Only what the visitor asks for is read aloud.
		says.setAttribute('role', 'status');
		run(broken);
	}

	book.addEventListener('click', () => press(false));
	smash.addEventListener('click', () => press(true));
	stop.addEventListener('click', rest);
	book.hidden = false;

	if (calm.matches) {
		rest();
	} else {
		smash.hidden = false;
		says.textContent = words.start;
		// The lights are on until somebody presses.
		for (const { place } of route(false)) if (place !== 'phone') mark(place, 'on');
		state('free');
		whileVisible($('.machine'), (visible) => {
			if (visible && demo === 'waiting') show();
			// Nobody is looking, so it does not go on alone.
			else if (!visible && demo === 'playing') rest();
		});
	}
}
