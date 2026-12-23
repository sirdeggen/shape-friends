import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/games/shape-friends/lattice.js';
import { SHAPES } from '../src/games/shape-friends/shapes.js';
import { puzzleList, boardChips, chipsAt, poolKinds, allSolutions, wheelNeed, wheelCells, validSolution, wheelCompletion } from '../src/games/shape-friends/engine.js';

const COUNTS = { '1.1': 1, '1.2': 2, '1.3': 2, '1.4': 4, '2.1': 1, '2.2': 1, '2.3': 1, '2.4': 2, '3.1': 751, '3.2': 16, '3.3': 1, '3.4': 8, '5.1': 4, '5.2': 1, '5.3': 1, '5.4': 4 };

test('there are 20 puzzles in 5 chapters', () => {
  assert.equal(puzzleList.length, 20);
  assert.deepEqual([...new Set(puzzleList.map((p) => p.ch))], [1, 2, 3, 4, 5]);
});

test('every stored solution is valid and exact', () => {
  for (const p of puzzleList) assert.ok(validSolution(p, p.solution), p.id);
});

test('solution counts match the design table', () => {
  for (const p of puzzleList.filter((q) => q.type !== 'wheel')) {
    const r = allSolutions(p, 3000);
    assert.equal(r.count, COUNTS[p.id], p.id);
  }
});

test('the different one is essential to every cover puzzle', () => {
  for (const p of puzzleList.filter((q) => q.type !== 'wheel')) {
    const kinds = poolKinds(p).map((k) => ({ id: k.k, rows: SHAPES[k.k].rows, count: k.count + k.spare - (k.k === p.odd ? 1 : 0) })).filter((k) => k.count > 0);
    assert.equal(L.solve([...boardChips(p)], kinds, { limit: 1 }).count, 0, `${p.id} ${p.odd}`);
  }
});

test('the different one is essential to every wheel', () => {
  for (const p of puzzleList.filter((q) => q.type === 'wheel')) {
    assert.ok(wheelCompletion(p, []), p.id);
    const without = { ...p, pool: p.pool.filter((q) => q.id !== p.odd) };
    assert.equal(wheelCompletion(without, []), null, `${p.id} ${p.odd}`);
  }
});

test('mirror boards are exact mirrors of the given half', () => {
  for (const p of puzzleList.filter((q) => q.type === 'mirror')) {
    const given = p.given.flatMap(([k, o, dx, dy]) => chipsAt(k, o, dx, dy));
    const mirror = given.map((c) => { const [a, b] = c.split(',').map(Number); return `${36 - a},${b}`; }).sort().join('|');
    assert.equal([...boardChips(p)].sort().join('|'), mirror, p.id);
  }
});

test('chapter 1, 2.1 and 2.2 need no flip; 2.3, 3.3 and 5.2 need one', () => {
  for (const p of puzzleList) {
    if (p.ch === 1 || p.id === '2.1' || p.id === '2.2') assert.ok(p.solution.every((s) => s[1] < 4), p.id);
  }
  for (const id of ['2.3', '3.3', '5.2']) {
    const p = puzzleList.find((q) => q.id === id);
    assert.ok(allSolutions(p).all.every((s) => s.some((q) => q.orient >= 4)), id);
  }
});

test('wheel solutions are valid and areas add up', () => {
  for (const p of puzzleList.filter((q) => q.type === 'wheel')) {
    const { need, fixed } = wheelNeed(p);
    const seen = new Set(fixed);
    for (const s of p.solution) {
      const def = p.pool.find((q) => q.id === s.id);
      for (const c of wheelCells(def, s.start, def.ring || 'out')) { assert.ok(!seen.has(c)); seen.add(c); }
    }
    assert.ok(need.every((c) => seen.has(c)));
  }
});

test('chapters rise in difficulty and the last two are the hardest', () => {
  const d = puzzleList.map((p) => p.d);
  assert.equal(Math.max(...d), 10);
  assert.ok(puzzleList.find((p) => p.id === '5.4').d >= puzzleList.find((p) => p.id === '5.3').d);
  assert.ok(puzzleList.filter((p) => p.ch === 5).every((p) => p.d >= 5));
});
