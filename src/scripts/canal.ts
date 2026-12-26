import type { Text } from '../content/index.ts';
import { arrive, changeAccess, createCanal, sendBooking, toggle, type Envelope, type House, type Result } from '../lib/canal.ts';
import { fill } from '../lib/fill.ts';
import { calm, onceVisible } from './motion.ts';

/* Seven houses, and envelopes that fly from one to another. The rules are in lib/canal.ts; this only draws them. */
const root = document.querySelector<HTMLElement>('[data-canal]');
if (root) {
	const section = root.closest('section')!;
	const words = JSON.parse(root.dataset.canal!) as Pick<Text['volts'], 'houses' | 'says' | 'waiting'>;
	const sky = root.querySelector<HTMLElement>('[data-sky]')!;
	const desk = section.querySelector<HTMLElement>('[data-panel]')!;
	const status = desk.querySelector<HTMLElement>('[role="status"]')!;
	const node = (house: House) => root.querySelector<HTMLElement>(`[data-house="${house}"]`)!;
	const canal = createCanal();
	let touched = false;

	const say = (text: string) => (status.textContent = text);
	const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

	const door = (house: House) => {
		const box = node(house).querySelector('img')!.getBoundingClientRect();
		const from = root.getBoundingClientRect();
		return { x: box.left - from.left + box.width / 2, y: box.top - from.top + box.height * 0.72, top: box.top - from.top };
	};

	function draw(version?: number) {
		const box = document.createElement('div');
		box.style.cssText = 'position:absolute;left:0;top:0';
		const colour = version ? '#ffbf2b' : '#fff';
		box.innerHTML = `<svg viewBox="0 0 64 44"><rect x="2" y="2" width="60" height="40" rx="5" fill="${colour}" stroke="#17123a" stroke-width="5"/><path d="M4 5l28 21L60 5" fill="none" stroke="#17123a" stroke-width="5" stroke-linejoin="round"/></svg>`;
		sky.append(box);
		return box;
	}

	async function fly(envelope: Envelope): Promise<HTMLElement | undefined> {
		// Nothing flies, but it takes as long, so each message can be read.
		if (calm.matches) {
			await pause(1500);
			return;
		}
		const box = draw(envelope.version);
		const a = door(envelope.from);
		const b = door(envelope.to);
		const top = Math.min(a.top, b.top) - 34 - Math.random() * 26;
		const frames = Array.from({ length: 21 }, (_, i) => {
			const p = i / 20;
			const q = 1 - p;
			// A cubic curve over the roofs, from door to door.
			const x = a.x * (q ** 3 + 3 * q * q * p) + b.x * (3 * q * p * p + p ** 3);
			const y = a.y * q ** 3 + top * 3 * q * p + b.y * p ** 3;
			const grow = Math.min(1, 0.25 + Math.sin(Math.PI * p) * 2);
			return { transform: `translate(${x}px, ${y}px) rotate(${Math.sin(p * 9) * 7}deg) scale(${grow})` };
		});
		await box.animate(frames, { duration: 1500, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' }).finished;
		return box;
	}

	function explain(envelope: Envelope, result: Result) {
		const house = words.houses[envelope.to];
		if (result === 'waiting') return say(fill(words.says.waits, { house }));
		if (result === 'repeated') return say(words.says.repeated);
		if (envelope.kind === 'access') return say(fill(result === 'old' ? words.says.old : words.says.accessDone, { house, v: envelope.version! }));
		say(words.says[envelope.kind]);
	}

	function count(house: House) {
		const bubble = node(house).querySelector<HTMLElement>('[data-waits]')!;
		const n = canal.waiting[house].length;
		bubble.hidden = !n;
		bubble.textContent = n ? fill(words.waiting, { n }) : '';
	}

	async function deliver(envelope: Envelope) {
		const box = await fly(envelope);
		const { result, next } = arrive(canal, envelope);
		explain(envelope, result);
		count(envelope.to);
		if (box) {
			const dropped = result === 'repeated' || result === 'old';
			const here = getComputedStyle(box).transform;
			box
				.animate(dropped ? [{ transform: here, opacity: 1 }, { transform: `${here} translateY(300px) rotate(80deg) scale(4)`, opacity: 0 }] : [{ opacity: 1 }, { opacity: 0 }], {
					duration: dropped ? 700 : 140,
					easing: 'ease-in',
				})
				.finished.then(() => box.remove());
			if (result === 'done') {
				node(envelope.to)
					.querySelector('img')!
					.animate([{ transform: 'none' }, { transform: 'scale(1.05, .94)' }, { transform: 'scale(.98, 1.04)' }, { transform: 'none' }], { duration: 380 });
			}
		}
		await pause(850);
		await Promise.all(next.map(deliver));
	}

	/** One after another, so each one can be read. */
	const launch = (envelopes: Envelope[], gap: number) => envelopes.forEach((envelope, i) => setTimeout(() => deliver(envelope), i * gap));

	function send(what: string) {
		if (what === 'access') {
			const envelopes = changeAccess(canal);
			say(envelopes.length ? words.says.sentAccess : words.says.noUsers);
			return launch(envelopes, 500);
		}
		const envelopes = sendBooking(canal, what === 'twice' ? 2 : 1);
		say(!envelopes.length ? words.says.nobody : what === 'twice' ? words.says.sentTwice : words.says.sent);
		launch(envelopes, 1100);
	}

	for (const button of root.querySelectorAll<HTMLButtonElement>('li button')) {
		const item = button.closest<HTMLElement>('li')!;
		const house = item.dataset.house as House;
		button.disabled = false;
		item.querySelector<HTMLElement>('[data-knob]')!.hidden = false;
		button.addEventListener('click', () => {
			touched = true;
			const back = toggle(canal, house);
			const on = canal.on[house];
			button.setAttribute('aria-pressed', String(!on));
			item.classList.toggle('out', !on);
			say(fill(!on ? words.says.off : back.length ? words.says.back : words.says.on, { house: words.houses[house] }));
			count(house);
			// They were already at the door, so they don't fly again.
			back.forEach((envelope, i) =>
				setTimeout(async () => {
					const { result, next } = arrive(canal, envelope);
					explain(envelope, result);
					count(house);
					await pause(850);
					next.forEach(deliver);
				}, 900 + i * 1500),
			);
		});
	}
	for (const button of desk.querySelectorAll<HTMLButtonElement>('[data-send]')) {
		button.addEventListener('click', () => {
			touched = true;
			send(button.dataset.send!);
		});
	}
	desk.hidden = false;
	section.querySelector<HTMLElement>('[data-try]')!.hidden = false;
	if (!calm.matches) onceVisible(root, () => setTimeout(() => touched || send('booking'), 500), 0.6);
}
