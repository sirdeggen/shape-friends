import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createSounds, MAX_VOICES, PEAK, SIDE_NOTE, WHEEL_NOTE, KEYS, scaleNote, wheelNote } from '../src/games/shape-friends/sound.js';

const src = fs.readFileSync(new URL('../src/games/shape-friends/sound.js', import.meta.url), 'utf8');

function fakeAudio() {
  const log = { gains: [], started: 0, plays: 0 };
  const param = (name) => ({
    setValueAtTime() {},
    exponentialRampToValueAtTime(v) { if (name === 'gain') log.gains.push(v); },
    linearRampToValueAtTime() {},
    value: 0,
  });
  const node = (type) => ({
    type, gain: param('gain'), frequency: param('freq'), Q: { value: 0 }, buffer: null,
    connect() {}, start() { log.started += 1; }, stop() {},
  });
  const ctx = {
    sampleRate: 44100, currentTime: 0,
    createOscillator: () => node('osc'), createGain: () => node('gain'), createBiquadFilter: () => node('filter'),
    createBufferSource: () => node('src'), createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }),
  };
  return { log, play(fn) { log.plays += 1; fn(ctx, {}, 0); } };
}

test('sound uses only the shared mixer through withMix', () => {
  assert.match(src, /import \{ withMix \} from '\.\.\/\.\.\/sound\.js'/);
  assert.doesNotMatch(src, /audio\.tone|new AudioContext|audio\.js/);
});

test('every recipe stays quiet: effects peak at 0.05, the ambient bed at 0.012', () => {
  const audio = fakeAudio();
  const s = createSounds(audio, { sound: true });
  s.note(440); s.tock(440); s.lift(); s.pat(); s.rustle(); s.snip(); s.turn(); s.flip(); s.paste(); s.bell(523); s.mend(440); s.complete(3); s.chord(2); s.finale();
  assert.ok(audio.log.gains.length > 20);
  for (const g of audio.log.gains) assert.ok(g <= PEAK.effect + 1e-9, `gain ${g}`);
  assert.equal(PEAK.effect, 0.05);
  assert.equal(PEAK.ambient, 0.012);
});

test('a flurry of sounds is capped at the polyphony limit', () => {
  const audio = fakeAudio();
  const s = createSounds(audio, { sound: true });
  for (let i = 0; i < 40; i += 1) s.pat();
  assert.equal(MAX_VOICES, 14);
  assert.ok(audio.log.started <= MAX_VOICES * 3, `${audio.log.started} nodes started`);
});

test('sound off means silence', () => {
  const audio = fakeAudio();
  const s = createSounds(audio, { sound: false });
  s.note(440); s.tock(); s.complete(1); s.ambient(1);
  assert.equal(audio.log.plays, 0);
  s.destroy();
});

test('notes follow the design: pentatonic by number of sides, and by fraction', () => {
  assert.deepEqual(Object.keys(SIDE_NOTE).map(Number), [3, 4, 5, 6, 7, 8]);
  assert.equal(SIDE_NOTE[3], 392.0);
  assert.equal(SIDE_NOTE[5], 523.25);
  assert.equal(WHEEL_NOTE.half, 261.63);
  assert.equal(wheelNote('quarterA'), WHEEL_NOTE.quarter);
  assert.equal(wheelNote('outerThird'), WHEEL_NOTE.third);
  assert.equal(wheelNote('innerTwelfth'), WHEEL_NOTE.twelfth);
  for (const k of Object.values(KEYS)) assert.ok(scaleNote(k, 0) === k.root && scaleNote(k, 5) === k.root * 2);
});
