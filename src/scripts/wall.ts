import { columnsFor, MISSING, missingTiles, REPORTS } from '../lib/sheet.ts';
import { reportMotifs } from '../lib/tiles.ts';
import { calm, onceVisible, whileVisible } from './motion.ts';

/*
 * Every tile is a report. The 28 that never arrived fall once, on their own.
 * Then the visitor can put them back and look for them with the magnifying glass.
 */
const canvas = document.querySelector<HTMLCanvasElement>('[data-wall]');
const ctx = canvas?.getContext('2d');

if (canvas && ctx) {
	const section = canvas.closest('section')!;
	const countNode = section.querySelector<HTMLElement>('[data-found]')!;
	const of = section.querySelector<HTMLElement>('[data-of]')!;
	const status = section.querySelector<HTMLElement>('[role="status"]')!;
	const button = section.querySelector<HTMLButtonElement>('[data-drop]')!;
	const INK = '#17123a';
	const HOLE = '#ff6a1f';
	const words = JSON.parse(canvas.dataset.words!) as { never: string };
	const motif = reportMotifs(REPORTS);
	const sprite = new Image();
	const base = document.createElement('canvas'); // the wall, already painted
	const pen = base.getContext('2d')!;

	let columns = 0;
	let cell = 0;
	let ratio = 1;
	let width = 0;
	let height = 0;
	let missing: number[] = [];
	const found = new Set<number>();
	const falling: { tile: number; x: number; y: number; vy: number; vx: number; turn: number; wait: number }[] = [];
	const glass = { x: 0, y: 0, tx: 0, ty: 0, held: false };
	const drops: number[] = [];
	let frame = 0;
	let last = 0;
	let ready = false;
	let visible = false;
	let dropped = false; // the 28 have fallen, or are falling
	let hunting = false; // the visitor has the glass

	const place = (tile: number) => ({ x: (tile % columns) * cell, y: Math.floor(tile / columns) * cell });

	/** The classic lattice of a tiled Seville courtyard, in blues only: orange is kept for the holes. */
	function colour(tile: number) {
		const col = tile % columns;
		const row = Math.floor(tile / columns);
		const down = (col + row) % 12 === 0;
		const up = (((col - row) % 12) + 12) % 12 === 0;
		if (down || up) return '#a9c4ff';
		return (col + row) % 2 ? '' : '#dcebff';
	}

	function tileAt(target: CanvasRenderingContext2D, index: number, x: number, y: number, size: number) {
		const [mx, my] = motif[index];
		const s = sprite.naturalWidth / 4;
		// From far away the painted border is only noise, so small tiles show the drawing alone.
		const cut = size < 40 ? s * 0.17 : 0;
		target.drawImage(sprite, mx * s + cut, my * s + cut, s - cut * 2, s - cut * 2, x, y, size, size);
		const tint = colour(index);
		if (tint) {
			target.globalCompositeOperation = 'multiply';
			target.fillStyle = tint;
			target.fillRect(x, y, size, size);
			target.globalCompositeOperation = 'source-over';
		}
		if (cut) {
			target.strokeStyle = '#8f97b8';
			target.lineWidth = 1;
			target.strokeRect(x, y, size, size);
		}
	}

	function hole(target: CanvasRenderingContext2D, x: number, y: number, size: number) {
		target.fillStyle = HOLE;
		target.fillRect(x, y, size, size);
		target.strokeStyle = INK;
		target.lineWidth = Math.max(1, size * 0.07);
		target.strokeRect(x + target.lineWidth / 2, y + target.lineWidth / 2, size - target.lineWidth, size - target.lineWidth);
	}

	function paint() {
		base.width = canvas!.width;
		base.height = canvas!.height;
		pen.setTransform(ratio, 0, 0, ratio, 0, 0);
		pen.imageSmoothingQuality = 'high';
		for (let i = 0; i < REPORTS; i++) {
			const { x, y } = place(i);
			if (found.has(i)) hole(pen, x, y, cell);
			else tileAt(pen, i, x, y, cell);
		}
	}

	function setCount() {
		countNode.textContent = String(found.size);
		of.hidden = !hunting;
	}

	function find(tile: number, falls = false) {
		if (found.has(tile)) return;
		found.add(tile);
		const { x, y } = place(tile);
		hole(pen, x, y, cell);
		if (falls) falling.push({ tile, x, y, vy: -60 - Math.random() * 120, vx: (Math.random() - 0.5) * 90, turn: 0, wait: 0 });
		setCount();
		if (hunting && found.size === MISSING) status.textContent = `${MISSING} ${words.never}`;
	}

	/** No tile left in the air or about to fall. */
	function still() {
		drops.splice(0).forEach(clearTimeout);
		falling.length = 0;
	}

	/** The 28 fall one by one while the third figure counts them. */
	function drop() {
		if (hunting) return;
		dropped = true;
		missing.forEach((tile, i) => drops.push(window.setTimeout(() => find(tile, true), i * 80)));
	}

	function lens() {
		const r = Math.min(110, Math.max(66, width * 0.075));
		// Big enough to see a tile, small enough to show several at once.
		const zoom = (r * 0.56) / cell;
		const { x, y } = glass;
		ctx!.save();
		ctx!.beginPath();
		ctx!.arc(x, y, r, 0, Math.PI * 2);
		ctx!.fillStyle = '#cfd3e6';
		ctx!.fill();
		ctx!.clip();
		const reach = Math.ceil(r / (cell * zoom)) + 1;
		const cx = Math.floor(x / cell);
		const cy = Math.floor(y / cell);
		for (let row = cy - reach; row <= cy + reach; row++) {
			for (let col = cx - reach; col <= cx + reach; col++) {
				const tile = row * columns + col;
				if (col < 0 || col >= columns || row < 0 || tile >= REPORTS) continue;
				const size = cell * zoom;
				const px = x + (col * cell - x) * zoom;
				const py = y + (row * cell - y) * zoom;
				if (missing.includes(tile)) {
					hole(ctx!, px, py, size);
					if (Math.hypot(px + size / 2 - x, py + size / 2 - y) < r * 0.85) find(tile);
				} else tileAt(ctx!, tile, px, py, size);
			}
		}
		ctx!.restore();
		// Ring and handle
		ctx!.lineCap = 'round';
		const a = Math.PI * 0.28;
		const handle = (w: number, c: string, from: number, to: number) => {
			ctx!.strokeStyle = c;
			ctx!.lineWidth = w;
			ctx!.beginPath();
			ctx!.moveTo(x + Math.cos(a) * r * from, y + Math.sin(a) * r * from);
			ctx!.lineTo(x + Math.cos(a) * r * to, y + Math.sin(a) * r * to);
			ctx!.stroke();
		};
		handle(26, INK, 1.12, 1.72);
		handle(17, '#ffbf2b', 1.14, 1.7);
		ctx!.strokeStyle = INK;
		ctx!.lineWidth = 16;
		ctx!.beginPath();
		ctx!.arc(x, y, r + 2, 0, Math.PI * 2);
		ctx!.stroke();
		ctx!.strokeStyle = '#a9d3ff';
		ctx!.lineWidth = 8;
		ctx!.stroke();
	}

	function draw(dt: number) {
		ctx!.setTransform(1, 0, 0, 1, 0, 0);
		ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
		ctx!.drawImage(base, 0, 0);
		ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
		if (hunting) lens();
		for (const f of falling) {
			f.vy += 1500 * dt;
			f.x += f.vx * dt;
			f.y += f.vy * dt;
			f.turn += f.vx * 0.06 * dt;
			const size = cell * 2.4;
			ctx!.save();
			ctx!.translate(f.x + cell / 2, f.y + cell / 2);
			ctx!.rotate(f.turn);
			ctx!.fillStyle = INK;
			ctx!.fillRect(-size / 2 - 2, -size / 2 - 2, size + 4, size + 4);
			tileAt(ctx!, f.tile, -size / 2, -size / 2, size);
			ctx!.restore();
		}
		for (let i = falling.length - 1; i >= 0; i--) if (falling[i].y > height + cell * 4) falling.splice(i, 1);
	}

	function loop(now: number) {
		frame = requestAnimationFrame(loop);
		const dt = Math.min(0.04, (now - last) / 1000);
		last = now;
		const ease = 1 - Math.exp(-dt * (glass.held ? 22 : 2.6));
		glass.x += (glass.tx - glass.x) * ease;
		glass.y += (glass.ty - glass.y) * ease;
		draw(dt);
	}

	function resize() {
		const w = canvas!.clientWidth;
		if (!w || !ready) return;
		const again = columnsFor(w) !== columns;
		width = w;
		height = canvas!.clientHeight;
		ratio = Math.min(2, devicePixelRatio || 1);
		canvas!.width = Math.round(width * ratio);
		canvas!.height = Math.round(height * ratio);
		columns = columnsFor(w);
		cell = width / columns;
		if (again) {
			missing = missingTiles(columns);
			still();
			found.clear();
			// Without motion, or once they have fallen, a new wall shows its holes straight away.
			if (!hunting && (dropped || calm.matches)) missing.forEach((tile) => found.add(tile));
			setCount();
			glass.x = glass.tx = width * 0.3;
			glass.y = glass.ty = height * 0.4;
		}
		paint();
		draw(0);
	}

	/** Moves the glass, inside the wall. */
	function look(x: number, y: number) {
		if (!hunting) return;
		glass.tx = Math.min(width, Math.max(0, x));
		glass.ty = Math.min(height, Math.max(0, y));
		if (calm.matches) {
			glass.x = glass.tx;
			glass.y = glass.ty;
			draw(0);
		}
	}

	const move = (event: PointerEvent) => {
		const box = canvas.getBoundingClientRect();
		glass.held = true;
		look(event.clientX - box.left, event.clientY - box.top);
	};
	canvas.addEventListener('pointermove', move);
	canvas.addEventListener('pointerdown', move);
	canvas.addEventListener('pointerleave', () => (glass.held = false));
	// The same hunt with the keyboard: one tile for each press of an arrow.
	canvas.addEventListener('keydown', (event) => {
		const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
		if (!step || !hunting) return;
		event.preventDefault();
		glass.held = false;
		look(glass.tx + step[0] * cell, glass.ty + step[1] * cell);
	});

	/* Every tile back in its place, and the glass in the visitor's hand. */
	button.addEventListener('click', () => {
		hunting = true;
		still();
		found.clear();
		status.textContent = '';
		canvas.classList.add('hunting');
		canvas.tabIndex = 0;
		setCount();
		glass.x = glass.tx = width / 2;
		glass.y = glass.ty = height / 2;
		paint();
		draw(0);
	});

	const start = () => {
		if (sprite.src) return;
		sprite.src = getComputedStyle(document.documentElement).getPropertyValue('--tiles').replace(/^url\(["']?|["']?\)$/g, '');
		sprite.decode().then(() => {
			ready = true;
			button.hidden = false;
			resize();
			new ResizeObserver(resize).observe(canvas);
			run();
			if (!calm.matches) onceVisible(canvas, () => setTimeout(drop, 500), 0.6);
		});
	};
	const run = () => {
		cancelAnimationFrame(frame);
		if (visible && ready && !calm.matches) {
			last = performance.now();
			frame = requestAnimationFrame(loop);
		}
	};
	new IntersectionObserver((entries, observer) => entries.some((entry) => entry.isIntersecting) && (observer.disconnect(), start()), {
		rootMargin: '600px',
	}).observe(canvas);
	whileVisible(canvas, (now) => {
		visible = now;
		run();
	});
}
