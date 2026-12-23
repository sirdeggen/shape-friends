import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/games/shape-friends/lattice.js';
import { SHAPES } from '../src/games/shape-friends/shapes.js';
import { flipOrient, turnOrient, lookChips, isChiral } from '../src/games/shape-friends/engine.js';

const chips = (id) => L.fromRows(SHAPES[id].rows);

test('four quarter turns are the identity and two flips are the identity', () => {
  for (const id of Object.keys(SHAPES)) {
    const base = L.transform(chips(id), 0);
    assert.deepEqual(L.transform(chips(id), 0), base);
    let o = 0;
    for (let i = 0; i < 4; i += 1) o = turnOrient(o);
    assert.equal(o, 0);
    assert.equal(flipOrient(flipOrient(5)), 5);
    for (let o2 = 0; o2 < 8; o2 += 1) assert.equal(flipOrient(flipOrient(o2)), o2);
    for (let o2 = 0; o2 < 8; o2 += 1) {
      let t = o2;
      for (let i = 0; i < 4; i += 1) t = turnOrient(t);
      assert.equal(t, o2);
    }
  }
});

test('a flip in the app is a real mirror of the look on screen', () => {
  for (const id of ['wob', 'para', 'ell', 'arrow', 'trap']) {
    for (let o = 0; o < 8; o += 1) {
      const mirrored = L.transform(lookChips(id, o), 4);
      assert.deepEqual(lookChips(id, flipOrient(o)), mirrored, `${id} ${o}`);
    }
  }
});

test('orientations dedupe and Wobble has eight looks', () => {
  assert.equal(L.orientations(chips('sq')).length, 1);
  assert.equal(L.orientations(chips('rect2')).length, 2);
  assert.equal(L.looks(chips('wob')), 8);
  assert.ok(isChiral('wob') && isChiral('para') && !isChiral('sq'));
});

test('shape names agree with measured sides and right angles', () => {
  for (const [id, sh] of Object.entries(SHAPES)) {
    const p = L.properties(chips(id));
    assert.equal(p.sides, sh.sides, id);
    assert.equal(p.right, sh.right, id);
  }
});

test('placements counts on a small board', () => {
  const board = new Set(L.fromRows(['FF', 'FF']));
  assert.equal(L.placements(chips('sq'), board).length, 4);
  assert.equal(L.placements(chips('rect2'), board).length, 4);
});
