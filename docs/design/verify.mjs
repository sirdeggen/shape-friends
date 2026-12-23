// node docs/design/verify.mjs  - re-solves every puzzle and checks the design rules.
import * as L from '../../src/games/shape-friends/lattice.js';
import { SHAPES } from '../../src/games/shape-friends/shapes.js';
import { PUZZLES } from '../../src/games/shape-friends/puzzles.js';

const N = 12;
const pool = (k) => Object.entries(k).map(([id, count]) => ({ id, rows: SHAPES[id].rows, count }));
let bad = 0;

const fail = (m) => { bad += 1; console.log('FAIL', m); };

// Wobble must be lopsided: 8 different looks, five sides, no inward corner.
{
  const w = L.fromRows(SHAPES.wob.rows);
  const p = L.properties(w);
  if (L.looks(w) !== 8 || p.sides !== 5 || p.reflex) fail('wobble is not lopsided');
}

for (const [id, sh] of Object.entries(SHAPES)) {
  const pr = L.properties(L.fromRows(sh.rows));
  if (pr.sides !== sh.sides || pr.right !== sh.right) fail(`${id}: says ${sh.sides} sides / ${sh.right} right angles, measured ${pr.sides} / ${pr.right}`);
}
const MIRROR = (chips) => chips.map((k) => { const [a, b] = k.split(',').map(Number); return `${36 - a},${b}`; });
for (const puz of PUZZLES.filter((q) => q.type === 'mirror')) {
  const given = puz.given.flatMap(([id, o, dx, dy]) => L.shift(L.transform(L.fromRows(SHAPES[id].rows), o), dx, dy));
  if (new Set(given).size !== given.length) fail(`${puz.id} given pieces overlap`);
  const want = MIRROR(given).sort().join('|');
  if (L.fromRows(puz.board).sort().join('|') !== want) fail(`${puz.id} board is not the mirror of the given half`);
}
function cellsOf(p, start) {
  const c = [];
  for (let i = 0; i < p.len; i += 1) {
    const s = (start + i) % N;
    if (p.ring !== 'out') c.push(s);
    if (p.ring !== 'in') c.push(N + s);
  }
  return c;
}
function wheelCount(puz, drop = null) {
  const rings = puz.rings === 2 ? 'both' : 'out';
  const cover = new Set();
  for (const g of puz.given) for (const c of cellsOf({ len: g.len, ring: 'out' }, g.start)) cover.add(c);
  const need = [];
  for (let s = 0; s < N; s += 1) {
    if (rings === 'both' && !cover.has(s)) need.push(s);
    if (!cover.has(N + s)) need.push(N + s);
  }
  const left = puz.pool.filter((p) => p.id !== drop).map((p) => ({ ...p, ring: p.ring || 'out', left: p.count }));
  let n = 0;
  const rec = () => {
    const t = need.find((c) => !cover.has(c));
    if (t === undefined) { n += 1; return; }
    const s = t % N;
    for (const p of left) {
      if (p.left <= 0) continue;
      for (let off = 0; off < p.len; off += 1) {
        const cs = cellsOf(p, (s - off + N) % N);
        if (!cs.includes(t) || cs.some((c) => cover.has(c) || !need.includes(c))) continue;
        cs.forEach((c) => cover.add(c));
        p.left -= 1;
        rec();
        p.left += 1;
        cs.forEach((c) => cover.delete(c));
      }
    }
  };
  rec();
  return n;
}

const rows = [];
for (const puz of PUZZLES) {
  let count = 0;
  let note = '';
  if (puz.type === 'wheel') {
    count = wheelCount(puz);
    const cells = puz.rings === 2 ? 24 : 12;
    const given = puz.given.reduce((a, g) => a + g.len, 0);
    const area = puz.pool.reduce((a, p) => a + p.len * (p.ring === 'both' ? 2 : 1) * p.count, 0);
    if (area < cells - given) fail(`${puz.id} pool too small`);
    if (!count) fail(`${puz.id} has no solution`);
    {
      const used = new Set(puz.given.flatMap((g) => cellsOf({ len: g.len, ring: 'out' }, g.start)));
      let ok = true;
      for (const sol of puz.solution) {
        const p = puz.pool.find((q) => q.id === sol.id);
        for (const c of cellsOf({ len: p.len, ring: p.ring || 'out' }, sol.start)) { if (used.has(c)) ok = false; used.add(c); }
      }
      const total = puz.rings === 2 ? 24 : 12;
      if (!ok || used.size !== total) fail(`${puz.id} stored wheel solution is wrong`);
    }
    if (puz.odd) {
      const without = wheelCount(puz, puz.odd);
      if (without) fail(`${puz.id} can be solved without ${puz.odd}`);
      else note = `${puz.odd} essential`;
    }
  } else {
    const board = L.fromRows(puz.board);
    const kinds = { ...puz.pool, ...Object.fromEntries(Object.entries(puz.spare || {}).map(([k, v]) => [k, (puz.pool[k] || 0) + v])) };
    const r = L.solve(board, pool(kinds), { limit: 3000, keep: 3000 });
    count = r.count;
    if (!count) fail(`${puz.id} has no solution`);
    // the stored solution is valid
    const seen = new Set();
    for (const [id, o, dx, dy] of puz.solution) {
      const chips = L.shift(L.transform(L.fromRows(SHAPES[id].rows), o), dx, dy);
      for (const c of chips) {
        if (seen.has(c)) fail(`${puz.id} solution overlaps`);
        seen.add(c);
      }
    }
    const want = new Set(board);
    if (seen.size !== want.size || [...seen].some((c) => !want.has(c))) fail(`${puz.id} stored solution does not fill the board`);
    const flips = r.all.every((s) => s.some((p) => p.orient >= 4));
    if ((puz.ch === 1 || puz.id === '2.1' || puz.id === '2.2') && !puz.solution.every((p) => p[1] < 4)) fail(`${puz.id} stored solution needs a flip too early`);
    if (puz.odd) {
      const without = { ...kinds };
      without[puz.odd] -= 1;
      if (without[puz.odd] <= 0) delete without[puz.odd];
      const lacks = L.solve(board, pool(without), { limit: 1 }).count;
      note = lacks ? `${puz.odd} not essential` : `${puz.odd} essential`;
    }
    if (flips) note += ' needs-flip';
    if (puz.spare && Object.keys(puz.spare).length) note += ' spares';
    // area check for exact puzzles
    const area = Object.entries(puz.pool).reduce((a, [k, n]) => a + n * L.area(L.fromRows(SHAPES[k].rows)), 0);
    if (!Object.keys(puz.spare || {}).length && area !== L.area(board)) fail(`${puz.id} area ${area} vs ${L.area(board)}`);
  }
  rows.push(`${puz.id.padEnd(4)} d${String(puz.d).padEnd(2)} ${puz.type.padEnd(6)} solutions=${count}${count >= 3000 ? '+' : ''} ${note}  ${puz.title}`);
}
console.log(rows.join('\n'));
if (PUZZLES.length < 12 || new Set(PUZZLES.map((p) => p.ch)).size < 4) fail('too few puzzles or chapters');
console.log(bad ? `${bad} problem(s)` : `OK: ${PUZZLES.length} puzzles verified`);
process.exit(bad ? 1 : 0);
