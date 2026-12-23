// The sound of paper and a wooden marimba. Everything goes through withMix on the shared mixer; notes are only
// built once the context is running. Effects peak at 0.05, the ambient bed at 0.012.
import { withMix } from '../../sound.js';

export const MAX_VOICES = 14;
export const PEAK = { effect: 0.05, ambient: 0.012 };

// C major pentatonic, by number of sides
export const SIDE_NOTE = { 3: 392.0, 4: 440.0, 5: 523.25, 6: 587.33, 7: 659.25, 8: 783.99 };
export const WHEEL_NOTE = { half: 261.63, third: 329.63, quarter: 392.0, sixth: 440.0, twelfth: 523.25, tall: 587.33 };
// a pentatonic scale per chapter: root frequency, bpm
export const KEYS = {
  title: { root: 261.63, bpm: 66 },
  1: { root: 261.63, bpm: 72 },
  2: { root: 392.0, bpm: 84 },
  3: { root: 349.23, bpm: 66 },
  4: { root: 293.66, bpm: 54, minor: true },
  5: { root: 220.0, bpm: 60 },
};
const MAJOR = [0, 2, 4, 7, 9];
const MINOR = [0, 3, 5, 7, 10];
export const scaleNote = (key, degree) => {
  const steps = key.minor ? MINOR : MAJOR;
  const octave = Math.floor(degree / 5);
  return key.root * 2 ** ((steps[((degree % 5) + 5) % 5] + 12 * octave) / 12);
};

export function wheelNote(id) {
  if (/^quarter/.test(id)) return WHEEL_NOTE.quarter;
  if (/Third$|^third$/.test(id)) return WHEEL_NOTE.third;
  if (/Sixth$|^sixth$/.test(id)) return WHEEL_NOTE.sixth;
  if (/welfth$/.test(id)) return WHEEL_NOTE.twelfth;
  if (id === 'half') return WHEEL_NOTE.half;
  return WHEEL_NOTE.tall;
}

export function createSounds(audio, settings = { sound: true }) {
  let voices = 0;
  let noiseFor = null;
  let noiseBuf = null;
  let ambientTimer = 0;
  let ambientKey = null;
  let beat = 0;
  const on = () => settings.sound !== false;

  const noise = (ctx) => {
    if (noiseFor !== ctx) {
      noiseFor = ctx;
      const len = Math.floor(ctx.sampleRate * 1.4);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  };

  const voice = (ctx, dur) => {
    if (voices >= MAX_VOICES) return false;
    voices += 1;
    setTimeout(() => { voices = Math.max(0, voices - 1); }, Math.min(4000, (dur + 0.2) * 1000));
    return true;
  };

  function osc(ctx, dest, t, { type = 'sine', f, f2 = null, gain, attack = 0.004, decay }) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + decay);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + decay + 0.05);
  }

  function burst(ctx, dest, t, { dur, type = 'lowpass', f, f2 = null, q = 0.7, gain, trem = 0 }) {
    const s = ctx.createBufferSource();
    s.buffer = noise(ctx);
    const flt = ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.setValueAtTime(f, t);
    if (f2) flt.frequency.linearRampToValueAtTime(f2, t + dur);
    flt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + Math.min(0.01, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(flt);
    flt.connect(g);
    let out = g;
    if (trem) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = trem;
      lg.gain.value = gain * 0.5;
      lfo.connect(lg);
      lg.connect(g.gain);
      lfo.start(t);
      lfo.stop(t + dur);
      out = g;
    }
    out.connect(dest);
    s.start(t, Math.random() * 0.5, dur + 0.02);
  }

  /** the marimba: a sine at f, a quiet fourth harmonic, and a triangle an octave below */
  function marimba(ctx, dest, t, f, level = 1) {
    osc(ctx, dest, t, { f, gain: 0.04 * level, decay: 0.5 });
    osc(ctx, dest, t, { f: f * 4, gain: 0.006 * level, decay: 0.12 });
    osc(ctx, dest, t, { type: 'triangle', f: f / 2, gain: 0.014 * level, decay: 0.3 });
  }

  const play = (dur, fn) => {
    if (!on()) return;
    withMix(audio, (ctx, dest, t) => {
      if (!voice(ctx, dur)) return;
      fn(ctx, dest, t);
    });
  };

  const api = {
    note(f) {
      play(0.6, (ctx, dest, t) => marimba(ctx, dest, t, f));
    },
    tock(f = 0) {
      play(0.6, (ctx, dest, t) => {
        osc(ctx, dest, t, { f: 196, f2: 130, gain: 0.05, decay: 0.09 });
        burst(ctx, dest, t, { dur: 0.02, f: 900, gain: 0.035 });
        if (f) marimba(ctx, dest, t, f);
      });
    },
    lift() {
      play(0.05, (ctx, dest, t) => burst(ctx, dest, t, { dur: 0.04, type: 'bandpass', f: 2200, q: 1, gain: 0.02 }));
    },
    pat() {
      play(0.04, (ctx, dest, t) => burst(ctx, dest, t, { dur: 0.03, f: 500, gain: 0.03 }));
    },
    rustle() {
      play(0.26, (ctx, dest, t) => burst(ctx, dest, t, { dur: 0.25, type: 'bandpass', f: 600, f2: 3200, q: 1.2, gain: 0.025, trem: 30 }));
    },
    snip() {
      play(0.09, (ctx, dest, t) => {
        for (const d of [0, 0.03]) {
          burst(ctx, dest, t + d, { dur: 0.015, type: 'highpass', f: 3000, gain: 0.03 });
          osc(ctx, dest, t + d, { type: 'triangle', f: 1900, gain: 0.02, decay: 0.02 });
        }
      });
    },
    turn() {
      play(0.13, (ctx, dest, t) => osc(ctx, dest, t, { f: 520, f2: 780, gain: 0.02, decay: 0.12 }));
    },
    flip() {
      play(0.2, (ctx, dest, t) => {
        for (let i = 0; i < 6; i += 1) burst(ctx, dest, t + i * 0.02, { dur: 0.012, f: 2000, gain: 0.02 });
      });
    },
    paste() {
      play(1.3, (ctx, dest, t) => burst(ctx, dest, t, { dur: 1.2, f: 400, f2: 1800, gain: 0.02 }));
    },
    bell(f = 523.25) {
      play(0.7, (ctx, dest, t) => {
        osc(ctx, dest, t, { f, gain: 0.03, decay: 0.6 });
        osc(ctx, dest, t, { f: f * 2.4, gain: 0.01, decay: 0.3 });
        osc(ctx, dest, t, { f: f * 5.4, gain: 0.004, decay: 0.15 });
      });
    },
    mend(f = 440) {
      play(0.6, (ctx, dest, t) => {
        marimba(ctx, dest, t, f);
        marimba(ctx, dest, t + 0.08, f * 1.5);
      });
    },
    complete(chapter = 1) {
      const key = KEYS[chapter] || KEYS[1];
      play(3, (ctx, dest, t) => {
        [0, 2, 4, 7, 9].forEach((d, i) => marimba(ctx, dest, t + 0.08 + i * 0.28, scaleNote(key, d + 5)));
        const hold = t + 1.5;
        for (const r of [1, 1.5, 2]) osc(ctx, dest, hold, { type: 'triangle', f: key.root * 2 * r, gain: 0.018, attack: 0.05, decay: 1.6 });
      });
      this.paste();
    },
    chord(chapter = 1) {
      const key = KEYS[chapter] || KEYS[1];
      play(1.5, (ctx, dest, t) => {
        for (const d of [0, 2, 4]) osc(ctx, dest, t, { type: 'triangle', f: scaleNote(key, d + 5), gain: 0.016, attack: 0.04, decay: 1.2 });
      });
    },
    finale() {
      this.complete(5);
      play(3, (ctx, dest, t) => {
        for (const r of [1, 1.25, 1.5]) osc(ctx, dest, t + 0.5, { type: 'sine', f: 220 * r, gain: 0.02, attack: 0.5, decay: 2.4 });
      });
    },
    /** a gentle bed of sparse notes on the chapter's scale */
    ambient(key) {
      this.stopAmbient();
      if (!on() || !KEYS[key]) return;
      ambientKey = key;
      const k = KEYS[key];
      const bar = (60 / k.bpm) * 4 * 1000;
      beat = 0;
      const bars = () => {
        ambientTimer = setTimeout(bars, bar);
        if (document.hidden || !on() || ambientKey !== key) return;
        beat += 1;
        withMix(audio, (ctx, dest, t) => {
          const count = 2 + (beat % 2);
          for (let i = 0; i < count; i += 1) {
            const when = t + 0.5 + (i * (bar / 1000)) / count + Math.random() * 0.3;
            const f = scaleNote(k, Math.floor(Math.random() * 7));
            osc(ctx, dest, when, { f, gain: PEAK.ambient, decay: key === 4 ? 1.4 : 0.7 });
            if (key === 5) osc(ctx, dest, when + 0.35, { f: 2600, gain: 0.004, decay: 0.02 });
          }
          if (key === 2) burst(ctx, dest, t + 0.5 + bar / 2000, { dur: 0.05, type: 'bandpass', f: 1500, gain: 0.008 });
          if (key === 3) burst(ctx, dest, t + 0.5, { dur: bar / 1000, f: 3000, gain: 0.005 });
        });
      };
      ambientTimer = setTimeout(bars, 600);
    },
    stopAmbient() {
      clearTimeout(ambientTimer);
      ambientTimer = 0;
      ambientKey = null;
    },
    destroy() {
      this.stopAmbient();
    },
  };
  return api;
}
