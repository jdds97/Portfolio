/** What starts when somebody arrives has to stop when they leave, also in a slow browser. */
import { test } from 'node:test';
import assert from 'node:assert/strict';

let tell;
globalThis.matchMedia = () => ({ matches: false });
globalThis.document = { hidden: false, addEventListener() {} };
globalThis.IntersectionObserver = class {
	constructor(callback) {
		tell = (...seen) => callback(seen.map((isIntersecting) => ({ isIntersecting })), this);
	}
	observe() {}
	disconnect() {}
};
const { onceVisible, whileVisible } = await import('../src/scripts/motion.ts');

test('when the browser says "left" and "came back" together, the last one counts', () => {
	const calls = [];
	whileVisible({}, (visible) => calls.push(visible));
	tell(false);
	tell(true);
	tell(false, true);
	assert.deepEqual(calls, [true]);
	tell(false);
	assert.deepEqual(calls, [true, false]);
});

test('something that runs once also runs when the good news is not the first', () => {
	let times = 0;
	onceVisible({}, () => times++);
	tell(false);
	assert.equal(times, 0);
	tell(false, true);
	assert.equal(times, 1);
});

/** An audio that opens when the test says so. `heard` is the volume that was asked for last. */
function slowAudio() {
	const state = { heard: 0, timers: new Set(), open: [] };
	const param = { cancelScheduledValues() {}, setTargetAtTime: (value) => (state.heard = value) };
	const node = class {
		gain = param;
		connect = (next) => next;
	};
	Object.assign(globalThis, {
		GainNode: node,
		DynamicsCompressorNode: node,
		AudioBuffer: class {
			getChannelData = () => [];
		},
		AudioContext: class {
			sampleRate = 8;
			currentTime = 0;
			resume = () => new Promise((resolve) => state.open.push(resolve));
		},
		window: { setInterval: () => (state.timers.add(state.timers.size + 1), state.timers.size) },
		clearInterval: (id) => state.timers.delete(id),
	});
	return state;
}
const { techno } = await import('../src/scripts/techno.ts');
const run = async (...steps) => {
	const real = globalThis.clearInterval;
	const state = slowAudio();
	const band = techno(() => {});
	const waiting = steps.map((step) => band[step]());
	state.open.forEach((resolve) => resolve());
	await Promise.all(waiting);
	globalThis.clearInterval = real;
	return { volume: state.heard, playing: state.timers.size };
};

test('music that was stopped before the audio opened never starts', async () => {
	assert.deepEqual(await run('play', 'stop'), { volume: 0, playing: 0 });
});

test('music plays once when nobody stopped it, or when it was asked for again', async () => {
	assert.deepEqual(await run('play'), { volume: 0.5, playing: 1 });
	assert.deepEqual(await run('play', 'stop', 'play'), { volume: 0.5, playing: 1 });
});
