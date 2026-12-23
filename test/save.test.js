import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sanitize, parseSave, loadSave, defaultSave, hasSave, createStore, KEY } from '../src/games/shape-friends/save.js';
import * as E from '../src/games/shape-friends/engine.js';

const memory = (initial = null) => {
  let v = initial;
  return { getItem: () => v, setItem: (k, x) => { v = x; }, removeItem: () => { v = null; }, peek: () => v };
};
const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };

test('sanitize turns junk into the default without throwing', () => {
  for (const junk of [{}, null, [], 7, 'x', { v: 2, chapter: 'zz', done: 7, progress: null }, { v: 2, solved: 4, beats: 'P', studio: 9, where: 3, current: [] }]) {
    const s = sanitize(junk);
    assert.equal(s.v, 2);
    assert.equal(hasSave(s), false);
  }
});

test('truncated JSON and unknown versions are no save', () => {
  assert.equal(hasSave(parseSave('{"v":99,"x":[1,')), false);
  assert.equal(hasSave(parseSave('{"v":99,"chapter":3}')), false);
  assert.equal(hasSave(parseSave('{"v":2,"chapter":"zz","done":7,"progress":null}')), false);
  assert.equal(hasSave(parseSave('')), false);
});

test('a v1 payload becomes a welcome back', () => {
  for (const text of ['{"v":1,"unlocked":5,"done":[1,2,3],"tips":[]}', '{"done":[1,2]}']) {
    const s = parseSave(text);
    assert.equal(s.welcomeBack, true);
    assert.equal(hasSave(s), true);
    assert.equal(s.chapter, 1);
    assert.deepEqual(s.solved, {});
  }
});

test('solved entries are replayed against the puzzle', () => {
  const p = E.byId.get('1.1');
  const good = { v: 2, solved: { '1.1': { p: p.solution, ways: 3 } } };
  assert.ok(sanitize(good).solved['1.1']);
  const overlap = { v: 2, solved: { '1.1': { p: [...p.solution.slice(0, 3), p.solution[2]], ways: 1 }, '1.2': { p: [['nope', 0, 0, 0]] }, '9.9': { p: [] } } };
  assert.deepEqual(sanitize(overlap).solved, {});
  const off = JSON.parse(JSON.stringify(good));
  off.solved['1.1'].p[0][2] = 40;
  assert.deepEqual(sanitize(off).solved, {});
});

test('chapter reaches at least the furthest solved chapter', () => {
  const p = E.byId.get('3.1');
  assert.equal(sanitize({ v: 2, chapter: 1, solved: { '3.1': { p: p.solution } } }).chapter, 3);
});

test('a mid-puzzle state survives a round trip and a damaged one is dropped', () => {
  const p = E.byId.get('1.3');
  const st = E.deal(p, 1);
  const s = p.solution[0];
  const pc = st.pieces.find((q) => q.k === s[0]);
  pc.o = s[1];
  E.dropCover(p, st, pc.uid, s[2], s[3]);
  const cur = JSON.parse(JSON.stringify(E.serialize(st)));
  const kept = sanitize({ v: 2, current: cur });
  assert.equal(kept.current.id, '1.3');
  assert.equal(hasSave(kept), true);
  cur.pieces.pop();
  assert.equal(sanitize({ v: 2, current: cur }).current, null);
  cur.pieces = 'x';
  assert.equal(sanitize({ v: 2, current: cur }).current, null);
});

test('oversized studio data is cut down and every number is clamped', () => {
  const shape = { poly: Array.from({ length: 80 }, (_, i) => [i * 5000, -9e9]), c: 'pink', x: 1e9, y: NaN, rot: 900, flip: 'yes', s: 99 };
  const sheet = { id: 'a', shapes: Array.from({ length: 90 }, () => shape) };
  const s = sanitize({ v: 2, studio: Array.from({ length: 20 }, () => sheet) });
  assert.ok(s.studio.length <= 12);
  for (const sh of s.studio) {
    assert.ok(sh.shapes.length <= 60);
    for (const q of sh.shapes) {
      assert.ok(q.poly.length <= 48 && q.s <= 4 && q.rot <= 359 && q.c === 'ultramarine' && q.flip === false);
      for (const [x, y] of q.poly) assert.ok(Math.abs(x) <= 2000 && Math.abs(y) <= 2000);
    }
  }
  assert.ok(JSON.stringify(s).length <= 200 * 1024);
});

test('extra keys are discarded and booleans coerced', () => {
  const s = sanitize({ v: 2, evil: 1, waiting: { wobble: 'yes', twelfth: true }, choices: { c2: 7, c4: 2 }, settings: { sound: 0, voice: false }, finale: 'x' });
  assert.equal(s.evil, undefined);
  assert.deepEqual(s.waiting, { wobble: false, twelfth: true });
  assert.deepEqual(s.choices, { c2: 0, c4: 2 });
  assert.deepEqual(s.settings, { sound: true, voice: false });
  assert.equal(s.finale, false);
});

test('storage that throws never breaks loading or saving', () => {
  assert.equal(hasSave(loadSave(blocked)), false);
  const store = createStore(blocked);
  store.change((d) => { d.chapter = 3; });
  assert.equal(store.data.chapter, 3);
  store.flush();
  store.reset();
});

test('the store writes at once, flushes later writes and resets to a clean save', () => {
  const m = memory();
  const store = createStore(m);
  store.change((d) => { d.chapter = 2; });
  assert.equal(JSON.parse(m.peek()).chapter, 2);
  store.soon((d) => { d.studio.push({ id: 'a', shapes: [] }); });
  store.flush();
  assert.equal(JSON.parse(m.peek()).studio.length, 1);
  store.change((d) => { d.settings.sound = false; });
  store.change((d) => { d.chapter = 3; d.solved['1.1'] = { p: [], ways: 1 }; });
  store.reset();
  assert.equal(store.data.settings.sound, false);
  assert.equal(store.has(), false);
  assert.equal(store.data.chapter, 1);
  assert.deepEqual(store.data.solved, {});
  // New game never deletes her Free play sheets
  assert.equal(store.data.studio.length, 1);
  assert.equal(JSON.parse(m.peek()).studio.length, 1);
});

test('a save which holds only Free play sheets is not a story save', () => {
  const only = sanitize({ v: 2, studio: [{ id: 'a', shapes: [{ poly: [[0, 0], [10, 0], [5, 9]], c: 'lemon', x: 1, y: 1, rot: 0, flip: false, s: 1 }] }] });
  assert.equal(only.studio.length, 1);
  assert.equal(hasSave(only), false);
});

test('the key is a string literal in save.js', () => {
  assert.equal(KEY, 'sparkle-games:shape-friends');
  assert.match(fs.readFileSync(new URL('../src/games/shape-friends/save.js', import.meta.url), 'utf8'), /'sparkle-games:shape-friends'/);
  assert.deepEqual(defaultSave().where, { scene: 'title', chapter: 1, puzzle: null });
});
