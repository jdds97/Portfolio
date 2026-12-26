/** Plays the score of lib/techno.ts. Nothing is recorded: each sound is made here. */
import { note, STEP, voices, type Voice } from '../lib/techno.ts';

export function techno(onKick: () => void) {
	let context: AudioContext | undefined;
	let master: GainNode;
	let noise: AudioBuffer;
	let timer = 0;
	let step = 0;
	let next = 0;
	let wanted = false;

	const build = () => {
		context = new AudioContext();
		const limiter = new DynamicsCompressorNode(context, { threshold: -10, ratio: 12, attack: 0.002, release: 0.08 });
		master = new GainNode(context, { gain: 0 });
		master.connect(limiter).connect(context.destination);
		noise = new AudioBuffer({ length: context.sampleRate / 2, sampleRate: context.sampleRate });
		const data = noise.getChannelData(0);
		for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
		return context;
	};

	/** A gain that starts at `level` and dies in `seconds`. */
	const fade = (audio: AudioContext, at: number, level: number, seconds: number) => {
		const gain = new GainNode(audio, { gain: 0 });
		gain.gain.setValueAtTime(level, at);
		gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
		return gain;
	};
	const crunch = (audio: AudioContext, amount: number) =>
		new WaveShaperNode(audio, { curve: Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * amount)) });
	const hiss = (audio: AudioContext, at: number, type: BiquadFilterType, frequency: number, level: number, seconds: number) => {
		const source = new AudioBufferSourceNode(audio, { buffer: noise });
		source.connect(new BiquadFilterNode(audio, { type, frequency })).connect(fade(audio, at, level, seconds)).connect(master);
		source.start(at);
		source.stop(at + seconds);
	};

	const sounds: Record<Voice, (audio: AudioContext, at: number, step: number) => void> = {
		kick(audio, at) {
			const tone = new OscillatorNode(audio, { frequency: 210 });
			tone.frequency.setValueAtTime(210, at);
			tone.frequency.exponentialRampToValueAtTime(46, at + 0.09);
			tone.connect(crunch(audio, 5)).connect(fade(audio, at, 0.95, 0.3)).connect(master);
			tone.start(at);
			tone.stop(at + 0.3);
		},
		rumble(audio, at) {
			const tone = new OscillatorNode(audio, { frequency: 49 });
			tone.connect(crunch(audio, 3)).connect(fade(audio, at, 0.34, 0.11)).connect(master);
			tone.start(at);
			tone.stop(at + 0.11);
		},
		hat: (audio, at) => hiss(audio, at, 'highpass', 8000, 0.3, 0.07),
		clap: (audio, at) => hiss(audio, at, 'bandpass', 1700, 0.75, 0.16),
		stab(audio, at, now) {
			const filter = new BiquadFilterNode(audio, { type: 'lowpass', Q: 9, frequency: 1500 });
			filter.frequency.setValueAtTime(1500, at);
			filter.frequency.exponentialRampToValueAtTime(240, at + 0.13);
			filter.connect(fade(audio, at, 0.2, 0.15)).connect(master);
			for (const detune of [-9, 9]) {
				const tone = new OscillatorNode(audio, { type: 'sawtooth', frequency: note(now) * 2, detune });
				tone.connect(filter);
				tone.start(at);
				tone.stop(at + 0.15);
			}
		},
	};

	/** Writes the next tenth of a second, a few times per tenth, so a slow page doesn't lose the beat. */
	const write = (audio: AudioContext) => {
		// After a long stop of the page, go on from now instead of playing all at once.
		if (next < audio.currentTime) next = audio.currentTime + 0.05;
		for (; next < audio.currentTime + 0.12; next += STEP, step++) {
			const now = voices(step);
			for (const voice of now) sounds[voice](audio, next, step);
			if (now.includes('kick')) setTimeout(onKick, (next - audio.currentTime) * 1000);
		}
	};

	return {
		async play() {
			wanted = true;
			const audio = context ?? build();
			await audio.resume();
			// Opening the audio can take a while, and somebody may have stopped it or left.
			if (!wanted) return;
			clearInterval(timer);
			step = 0;
			next = audio.currentTime + 0.05;
			master.gain.cancelScheduledValues(audio.currentTime);
			master.gain.setTargetAtTime(0.5, audio.currentTime, 0.01);
			timer = window.setInterval(() => write(audio), 30);
		},
		stop() {
			wanted = false;
			clearInterval(timer);
			if (!context) return;
			master.gain.cancelScheduledValues(context.currentTime);
			master.gain.setTargetAtTime(0, context.currentTime, 0.03);
		},
	};
}
