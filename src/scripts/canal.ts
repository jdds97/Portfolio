import type { Text } from '../content/index.ts';
import { arrive, changeAccess, createCanal, sendBooking, SWITCHES, toggle, type Envelope, type House, type Result } from '../lib/canal.ts';
import { fill } from '../lib/fill.ts';
import { calm, onceVisible } from './motion.ts';

/* Seven houses, and envelopes that fly from one to another. The rules are in lib/canal.ts; this only draws them. */
const root = document.querySelector<HTMLElement>('[data-canal]');
if (root) {
	const section = root.closest('section')!;
	const words = JSON.parse(root.dataset.canal!) as Pick<Text['volts'], 'houses' | 'says' | 'waiting' | 'stop' | 'resume'>;
	const sky = root.querySelector<HTMLElement>('[data-sky]')!;
	const desk = section.querySelector<HTMLElement>('[data-panel]')!;
	const status = desk.querySelector<HTMLElement>('[role="status"]')!;
	const caption = desk.querySelector<HTMLElement>('[data-demo]')!;
	const main = desk.querySelector<HTMLButtonElement>('[data-main]')!;
	const node = (house: House) => root.querySelector<HTMLElement>(`[data-house="${house}"]`)!;
	const canal = createCanal();
	let touched = false;
	let inbound = 0; // bookings in the air towards Check-in
	/* How much a chain of envelopes may say: all of it, only that it got stuck further on, or nothing. */
	type Voice = 'all' | 'stuck' | 'none';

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

	/** The badge and the message at the door say what a house is keeping. */
	function count(house: House) {
		const n = canal.waiting[house].length;
		node(house).classList.toggle('holding', n > 0);
		const bubble = node(house).querySelector<HTMLElement>('[data-waits]')!;
		bubble.hidden = !n;
		bubble.textContent = n ? fill(words.waiting, { n }) : '';
	}

	function hear(envelope: Envelope, result: Result, voice: Voice) {
		if (voice === 'all' || (voice === 'stuck' && result === 'waiting' && envelope.to !== 'checkin')) explain(envelope, result);
	}

	const squash = (house: House) =>
		calm.matches ||
		node(house)
			.querySelector('img')!
			.animate([{ transform: 'none' }, { transform: 'scale(1.05, .94)' }, { transform: 'scale(.98, 1.04)' }, { transform: 'none' }], { duration: 380 });

	async function deliver(envelope: Envelope, voice: Voice) {
		const coming = envelope.kind === 'booking' && envelope.to === 'checkin';
		if (coming) inbound++;
		const box = await fly(envelope);
		if (coming) inbound--;
		const { result, next } = arrive(canal, envelope);
		hear(envelope, result, voice);
		count(envelope.to);
		if (box) {
			if (result === 'repeated' || result === 'old') {
				const here = getComputedStyle(box).transform;
				box
					.animate([{ transform: here, opacity: 1 }, { transform: `${here} translateY(300px) rotate(80deg) scale(4)`, opacity: 0 }], { duration: 700, easing: 'ease-in' })
					.finished.then(() => box.remove());
			} else box.remove();
		}
		if (result === 'done') squash(envelope.to);
		await pause(850);
		await Promise.all(next.map((e) => deliver(e, voice)));
	}

	/** One after another, so each one can be read. */
	const launch = (envelopes: Envelope[], gap: number) => envelopes.forEach((envelope, i) => setTimeout(() => deliver(envelope, 'all'), i * gap));

	/** Turns a house off or on and shows it everywhere. Gives back what was waiting at its door. */
	function flip(house: House) {
		const back = toggle(canal, house);
		const on = canal.on[house];
		node(house).classList.toggle('out', !on);
		desk.querySelector(`[data-turn="${house}"]`)!.setAttribute('aria-pressed', String(!on));
		main.textContent = canal.on.checkin ? words.stop : words.resume;
		if (!on) count(house);
		return back;
	}

	/** What was at the door goes in; it does not fly again. */
	function goIn(house: House, back: Envelope[], voice: Voice) {
		if (!back.length) return count(house);
		const bubble = node(house).querySelector<HTMLElement>('[data-waits]')!;
		bubble.hidden = true;
		if (!calm.matches) {
			node(house)
				.querySelector('[data-letter]')!
				.animate([{ transform: 'none' }, { transform: 'translateY(-6px) scale(.15)' }], { duration: 700, easing: 'ease-in' });
		}
		back.forEach((envelope, i) =>
			setTimeout(
				async () => {
					const { result, next } = arrive(canal, envelope);
					hear(envelope, result, voice);
					count(house);
					if (result === 'done') squash(house);
					await pause(850);
					next.forEach((e) => deliver(e, voice));
				},
				700 + i * 1500,
			),
		);
	}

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

	/** Any press by the visitor ends the demo, and from then on the results are announced. */
	function take() {
		touched = true;
		caption.textContent = '';
	}

	main.addEventListener('click', () => {
		take();
		if (canal.on.checkin) {
			flip('checkin');
			const envelopes = sendBooking(canal);
			say(envelopes.length ? words.says.stopped : words.says.nobody);
			envelopes.forEach((envelope) => deliver(envelope, 'stuck'));
		} else {
			const booking = inbound > 0 || canal.waiting.checkin.some((envelope) => envelope.kind === 'booking');
			const back = flip('checkin');
			say(booking ? words.says.resumed : fill(back.length ? words.says.back : words.says.on, { house: words.houses.checkin }));
			goIn('checkin', back, 'stuck');
		}
	});
	for (const house of SWITCHES) {
		desk.querySelector(`[data-turn="${house}"]`)!.addEventListener('click', () => {
			take();
			const back = flip(house);
			say(fill(!canal.on[house] ? words.says.off : back.length ? words.says.back : words.says.on, { house: words.houses[house] }));
			if (canal.on[house]) goIn(house, back, 'all');
		});
	}
	for (const button of desk.querySelectorAll<HTMLButtonElement>('[data-send]')) {
		button.addEventListener('click', () => {
			take();
			send(button.dataset.send!);
		});
	}

	/* Once: Check-in goes off, a booking waits at its door, it comes back and the door code is sent. */
	async function demo() {
		if (touched) return;
		flip('checkin');
		caption.textContent = words.says.stopped;
		await Promise.all(sendBooking(canal).map((envelope) => deliver(envelope, 'none')));
		// This is what the scene is about, so there is time to read it.
		await pause(3200);
		if (touched) return;
		const back = flip('checkin');
		caption.textContent = words.says.resumed;
		goIn('checkin', back, 'none');
	}

	desk.hidden = false;
	// Without motion there is no demo, only how it ends.
	if (calm.matches) caption.textContent = words.says.resumed;
	else onceVisible(root, () => setTimeout(demo, 500), 0.6);
}
