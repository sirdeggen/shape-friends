import { withMix } from '../../sound.js';

// A pentatonic scale, so any order of clicks makes a little tune.
export const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];

// A wooden bell: the note, a quiet octave, a soft fifth, and a lower body.
const BELL = [
  { ratio: 1, type: 'sine', gain: 0.04, decay: 0.58 },
  { ratio: 2, type: 'sine', gain: 0.014, decay: 0.32 },
  { ratio: 1.5, type: 'triangle', gain: 0.012, decay: 0.26 },
  { ratio: 0.5, type: 'triangle', gain: 0.02, decay: 0.36 },
];

// The finishing tune is a single line, not a stack of bells.
const TUNE = [
  { ratio: 1, type: 'sine', gain: 0.036, decay: 0.4 },
  { ratio: 2, type: 'sine', gain: 0.01, decay: 0.22 },
];

const MAX_BELLS = 14;

/**
 * Game sounds on the shared mixer. Notes are built only once the context is
 * running, and a flurry of taps cannot stack more bells than MAX_BELLS.
 */
export function createSounds(audio) {
  let noiseCtx = null;
  let noiseBuffer = null;
  let bells = 0;
  let lastLift = 0;
  let lastSeat = 0;

  function tone(freq, dur, options = {}) {
    audio.tone?.({ freq, dur, type: 'sine', gain: 0.03, ...options });
  }

  function tick(ctx, out, when) {
    if (noiseCtx !== ctx) {
      noiseCtx = ctx;
      const length = Math.max(1, Math.floor(ctx.sampleRate * 0.02));
      noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        const envelope = 1 - i / length;
        data[i] = (Math.random() * 2 - 1) * envelope * envelope;
      }
    }
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 980;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, when);
    amp.gain.exponentialRampToValueAtTime(0.035, when + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + 0.045);
    source.connect(filter);
    filter.connect(amp);
    amp.connect(out);
    source.start(when);
    source.stop(when + 0.05);
  }

  function bell(freq, delay = 0, level = 1, { click = true, partials = BELL } = {}) {
    if (bells >= MAX_BELLS) return;
    bells += 1;
    const life = delay + 0.7;
    const timer = setTimeout(() => {
      bells = Math.max(0, bells - 1);
    }, Math.min(4000, life * 1000));
    timer.unref?.();
    withMix(audio, (ctx, out, time) => {
      const start = (Number.isFinite(time) ? time : ctx.currentTime || 0) + delay;
      for (const partial of partials) {
        const osc = ctx.createOscillator();
        const amp = ctx.createGain();
        osc.type = partial.type;
        osc.frequency.setValueAtTime(Math.max(40, freq * partial.ratio), start);
        amp.gain.setValueAtTime(0.0001, start);
        amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, partial.gain * level), start + 0.012);
        amp.gain.exponentialRampToValueAtTime(0.0001, start + partial.decay);
        osc.connect(amp);
        amp.connect(out);
        osc.start(start);
        osc.stop(start + partial.decay + 0.03);
      }
      if (click) tick(ctx, out, start);
    });
  }

  return {
    lift() {
      const now = Date.now();
      if (now - lastLift < 90) return;
      lastLift = now;
      tone(392, 0.06, { gain: 0.028, slideTo: 494 });
      tone(587, 0.07, { type: 'triangle', gain: 0.016, delay: 0.03 });
    },
    snap(index) {
      const i = Math.max(0, Math.min(PENTA.length - 1, index));
      bell(PENTA[i], 0, 1, { click: true, partials: BELL });
    },
    /** A quiet knock when a piece comes to rest in the tray. */
    seat() {
      const now = Date.now();
      if (now - lastSeat < 90) return;
      lastSeat = now;
      tone(220, 0.07, { type: 'triangle', gain: 0.03, slideTo: 140 });
    },
    home() {
      tone(494, 0.22, { gain: 0.026, slideTo: 349 });
      tone(330, 0.26, { type: 'triangle', gain: 0.018, delay: 0.05 });
    },
    park() {
      tone(440, 0.13, { type: 'triangle', gain: 0.03 });
      tone(554, 0.15, { type: 'triangle', gain: 0.024, delay: 0.06 });
      tone(659, 0.12, { type: 'sine', gain: 0.014, delay: 0.11 });
    },
    turn() {
      tone(494, 0.05, { gain: 0.028, slideTo: 659 });
      tone(784, 0.08, { type: 'triangle', gain: 0.018, delay: 0.04 });
    },
    wiggle() {
      tone(440, 0.07, { type: 'triangle', gain: 0.026 });
      tone(523, 0.08, { type: 'triangle', gain: 0.02, delay: 0.08 });
    },
    giggle() {
      [523, 659, 784].forEach((freq, index) => {
        tone(freq, 0.08, { type: 'triangle', gain: 0.028, delay: index * 0.07, slideTo: freq * 1.04 });
      });
    },
    /** A small warm chord when one side of a shared picture is finished. */
    warm() {
      tone(523, 0.18, { type: 'triangle', gain: 0.028 });
      tone(659, 0.2, { type: 'triangle', gain: 0.02, delay: 0.07 });
      tone(784, 0.22, { type: 'sine', gain: 0.016, delay: 0.13 });
    },
    tune(indices) {
      indices.forEach((index, n) => {
        const i = Math.max(0, Math.min(PENTA.length - 1, index));
        bell(PENTA[i], n * 0.14, 0.85, { click: false, partials: TUNE });
      });
    },
  };
}
