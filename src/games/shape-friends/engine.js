// The pure rules of the paper: no DOM, no storage. A piece is flat when every chip of it lies in
// the open part of the hole; otherwise it rests proud. That one rule is the control of error.
import * as L from './lattice.js';
import { SHAPES } from './shapes.js';
import { PUZZLES } from './puzzles.js';

export const N = 12; // sectors of a wheel
export const puzzleList = PUZZLES;
/** The last piece of the story: the gap in the wall is exactly Wobble-shaped, and only a piece that fills it alone fits. */
export const FINALE = {
  id: 'F', ch: 5, title: 'The Gap in the Wall', d: 3, type: 'cover', whole: true,
  board: ['6F', 'F9', '9.'], pool: { sq: 1, tri3: 1, rect2: 1, hex: 1, wob: 1 }, spare: {},
  solution: [['wob', 5, 0, 0]], odd: 'wob',
};
export const byId = new Map([...PUZZLES, FINALE].map((p) => [p.id, p]));

export function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ---- shapes ----
const baseCache = new Map();
export function baseChips(kind) {
  if (!baseCache.has(kind)) baseCache.set(kind, L.fromRows(SHAPES[kind].rows));
  return baseCache.get(kind);
}
const lookCache = new Map();
export function lookChips(kind, o) {
  const id = `${kind}/${o}`;
  if (!lookCache.has(id)) lookCache.set(id, L.transform(baseChips(kind), o));
  return lookCache.get(id);
}
export function chipsAt(kind, o, dx, dy) {
  return L.shift(lookChips(kind, o), dx, dy);
}
/** width and height in cells of a look */
export function lookBox(kind, o) {
  let w = 0;
  let h = 0;
  for (const k of lookChips(kind, o)) {
    const [cx, cy] = k.split(',').map(Number);
    w = Math.max(w, Math.floor(cx / 6) + 1);
    h = Math.max(h, Math.floor(cy / 6) + 1);
  }
  return { w, h };
}
export const turnOrient = (o) => (o & 4) | ((o + 1) & 3);
export const flipOrient = (o) => ((o & 4) ^ 4) | ((4 - (o & 3)) & 3);
const chiralCache = new Map();
export function isChiral(kind) {
  if (!chiralCache.has(kind)) {
    const turns = new Set([0, 1, 2, 3].map((o) => lookChips(kind, o).join('|')));
    chiralCache.set(kind, [4, 5, 6, 7].some((o) => !turns.has(lookChips(kind, o).join('|'))));
  }
  return chiralCache.get(kind);
}
export const sameLook = (kind, a, b) => lookChips(kind, a).join('|') === lookChips(kind, b).join('|');

// ---- puzzle facts ----
export function boardChips(puzzle) {
  return new Set(L.fromRows(puzzle.board));
}
export function boardSize(puzzle) {
  const rows = puzzle.board;
  return { w: Math.max(...rows.map((r) => r.length)), h: rows.length };
}
export function givenChips(puzzle) {
  return (puzzle.given || []).flatMap(([k, o, dx, dy]) => chipsAt(k, o, dx, dy));
}
/** [{ k, count, spare }] for cover and mirror puzzles */
export function poolKinds(puzzle) {
  const out = Object.entries(puzzle.pool).map(([k, count]) => ({ k, count, spare: 0 }));
  for (const [k, n] of Object.entries(puzzle.spare || {})) {
    const e = out.find((o) => o.k === k);
    if (e) e.spare += n;
    else out.push({ k, count: 0, spare: n });
  }
  return out;
}
const poolForSolver = (kinds) => kinds.filter((p) => p.count > 0).map((p) => ({ id: p.k, rows: SHAPES[p.k].rows, count: p.count }));

// ---- wheel ----
export function wheelCells(piece, start, ring) {
  const rg = ring || piece.ring || 'out';
  const out = [];
  for (let i = 0; i < piece.len; i += 1) {
    const s = (start + i) % N;
    if (rg !== 'out') out.push(s);
    if (rg !== 'in') out.push(N + s);
  }
  return out;
}
export function wheelNeed(puzzle) {
  const fixed = new Set();
  for (const g of puzzle.given) for (const c of wheelCells({ len: g.len, ring: 'out' }, g.start, 'out')) fixed.add(c);
  const need = [];
  for (let s = 0; s < N; s += 1) {
    if (puzzle.rings === 2 && !fixed.has(s)) need.push(s);
    if (!fixed.has(N + s)) need.push(N + s);
  }
  return { fixed, need };
}
const wheelPool = (puzzle) => puzzle.pool.map((p) => ({ ...p, ring: p.ring || 'out' }));

/** completes the open cells of a wheel; returns [{ id, start }] or null. flat: [{ id, start }] already down */
export function wheelCompletion(puzzle, flat, { avoid = null } = {}) {
  const { fixed, need } = wheelNeed(puzzle);
  const cover = new Set(fixed);
  const left = wheelPool(puzzle).map((p) => ({ ...p, left: p.count }));
  for (const f of flat) {
    const p = left.find((q) => q.id === f.id);
    if (!p) return null;
    p.left -= 1;
    for (const c of wheelCells(p, f.start)) cover.add(c);
  }
  const out = [];
  const rec = () => {
    const t = need.find((c) => !cover.has(c));
    if (t === undefined) return true;
    const s = t % N;
    for (const p of left) {
      if (p.left <= 0) continue;
      for (let off = 0; off < p.len; off += 1) {
        const start = (s - off + N) % N;
        const cs = wheelCells(p, start);
        if (!cs.includes(t) || cs.some((c) => cover.has(c) || !need.includes(c))) continue;
        if (avoid && avoid(p, start)) continue;
        cs.forEach((c) => cover.add(c));
        p.left -= 1;
        out.push({ id: p.id, start });
        if (rec()) return true;
        out.pop();
        p.left += 1;
        cs.forEach((c) => cover.delete(c));
      }
    }
    return false;
  };
  return rec() ? out.slice() : null;
}

// ---- dealing ----
function rng(seed) {
  return L.mulberry(seed);
}

/**
 * A fresh state. waiting: Set of kinds that wait at the doorstep instead of the tray.
 * Pieces are listed biggest first; the seed decides the start looks, so a reload deals the same tray.
 */
export function deal(puzzle, attempt = 0, waiting = new Set()) {
  const seed = hash(puzzle.id + ':' + attempt);
  const rand = rng(seed);
  const pieces = [];
  if (puzzle.type === 'wheel') {
    for (const p of puzzle.pool) {
      for (let i = 0; i < p.count; i += 1) {
        pieces.push({ uid: `${p.id}#${i}`, k: p.id, i, len: p.len, ring: p.ring || 'out', o: 0, at: waiting.has(p.id) ? 'doorstep' : 'tray', start: null, x: 0, y: 0, tx: 0, ty: 0, proud: false, rin: p.ring || 'out' });
      }
    }
    pieces.sort((a, b) => b.len - a.len);
  } else {
    const sol = puzzle.solution.slice();
    const kinds = poolKinds(puzzle);
    const list = [];
    for (const { k, count, spare } of kinds) {
      const mine = sol.filter((s) => s[0] === k);
      for (let i = 0; i < count + spare; i += 1) {
        const solved = mine[i] ? mine[i][1] : Math.floor(rand() * 8);
        list.push({ k, i, solved, decoy: i >= count });
      }
    }
    list.sort((a, b) => L.area(baseChips(b.k)) - L.area(baseChips(a.k)) || a.k.localeCompare(b.k) || a.i - b.i);
    for (const e of list) {
      let o = puzzle.id === 'F' ? 0 : e.solved;
      const early = puzzle.ch === 1 || puzzle.id === 'F';
      if (!early) {
        const quarter = puzzle.id === '2.1' || puzzle.id === '2.2';
        if (!quarter && isChiral(e.k) && rand() < 0.5) o = flipOrient(o);
        const turns = quarter ? 1 + Math.floor(rand() * 3) : Math.floor(rand() * 4);
        for (let t = 0; t < turns; t += 1) o = turnOrient(o);
      }
      pieces.push({ uid: `${e.k}#${e.i}`, k: e.k, i: e.i, o, at: waiting.has(e.k) ? 'doorstep' : 'tray', x: 0, y: 0, tx: 0, ty: 0, proud: false, decoy: e.decoy });
    }
  }
  return { id: puzzle.id, kind: puzzle.type === 'wheel' ? 'wheel' : puzzle.type, attempt, seed, pieces, folded: false, rung: 0, hinted: false, undo: [] };
}

// ---- reading a state ----
export const isFlat = (p) => p.at === 'board' && !p.proud;
export const flatPieces = (state) => state.pieces.filter(isFlat);
export function coveredBy(state, skipUid = null) {
  const cov = new Set();
  for (const p of state.pieces) {
    if (!isFlat(p) || p.uid === skipUid) continue;
    for (const c of chipsAt(p.k, p.o, p.x, p.y)) cov.add(c);
  }
  return cov;
}
export function wheelCovered(puzzle, state, skipUid = null) {
  const cov = new Set(wheelNeed(puzzle).fixed);
  for (const p of state.pieces) {
    if (!isFlat(p) || p.uid === skipUid) continue;
    for (const c of wheelCells(p, p.start, p.rin)) cov.add(c);
  }
  return cov;
}
export function isComplete(puzzle, state) {
  if (puzzle.type === 'wheel') {
    const cov = wheelCovered(puzzle, state);
    return wheelNeed(puzzle).need.every((c) => cov.has(c));
  }
  const cov = coveredBy(state);
  for (const c of boardChips(puzzle)) if (!cov.has(c)) return false;
  return true;
}
export const placedCount = (state) => flatPieces(state).length;
/** how many pieces a solution needs (decoys excluded) */
export const totalNeeded = (puzzle) => (puzzle.type === 'wheel' ? puzzle.solution.length : puzzle.solution.length);

// ---- moves ----
function push(state) {
  state.undo.push(JSON.stringify(state.pieces));
  if (state.undo.length > 30) state.undo.shift();
}
export function undo(state) {
  const last = state.undo.pop();
  if (!last) return false;
  // put the saved fields back into the same piece objects, so a screen holding a piece still holds the right one
  const byUid = new Map(state.pieces.map((p) => [p.uid, p]));
  for (const saved of JSON.parse(last)) {
    const p = byUid.get(saved.uid);
    if (!p) continue;
    for (const k of Object.keys(p)) delete p[k];
    Object.assign(p, saved);
  }
  return true;
}
const find = (state, uid) => state.pieces.find((p) => p.uid === uid);

/**
 * Drop a cover or mirror piece with its top-left corner at (x, y) cells. Returns 'flat', 'proud' or 'table'.
 * Table drops record tx, ty (fractions of the screen) given in `table`.
 */
export function dropCover(puzzle, state, uid, x, y, table = null) {
  const p = find(state, uid);
  if (!p) return null;
  push(state);
  return settle(puzzle, state, p, x, y, table);
}

function settle(puzzle, state, p, x, y, table = null) {
  const { w, h } = lookBox(p.k, p.o);
  const size = boardSize(puzzle);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const out = cx < -0.75 || cy < -0.75 || cx > size.w + 0.75 || cy > size.h + 0.75;
  if (out) {
    p.at = 'table';
    p.proud = false;
    if (table) {
      p.tx = table.tx;
      p.ty = table.ty;
    }
    return 'table';
  }
  const dx = Math.round(x);
  const dy = Math.round(y);
  const open = new Set(boardChips(puzzle));
  for (const c of coveredBy(state, p.uid)) open.delete(c);
  const chips = chipsAt(p.k, p.o, dx, dy);
  p.at = 'board';
  p.x = dx;
  p.y = dy;
  p.proud = !chips.every((c) => open.has(c)) || (puzzle.whole === true && chips.length !== open.size);
  return p.proud ? 'proud' : 'flat';
}

/** Turn or flip a piece where it lies: a piece on the board is re-tested at once. */
export function turnInPlace(puzzle, state, uid, how) {
  const p = find(state, uid);
  if (!p) return null;
  push(state);
  const before = lookBox(p.k, p.o);
  p.o = how === 'flip' ? flipOrient(p.o) : turnOrient(p.o);
  if (p.at !== 'board') return p.at;
  const after = lookBox(p.k, p.o);
  return settle(puzzle, state, p, p.x + before.w / 2 - after.w / 2, p.y + before.h / 2 - after.h / 2);
}

export function rotatePiece(state, uid, how) {
  const p = find(state, uid);
  if (!p) return;
  push(state);
  p.o = how === 'flip' ? flipOrient(p.o) : turnOrient(p.o);
}

/** Drop a wheel wedge at polar position (angle degrees clockwise from the top, radius as a fraction of the disc). */
export function dropWheel(puzzle, state, uid, angle, radius, table = null) {
  const p = find(state, uid);
  if (!p) return null;
  push(state);
  if (radius > 1.35) {
    p.at = 'table';
    p.proud = false;
    p.start = null;
    if (table) {
      p.tx = table.tx;
      p.ty = table.ty;
    }
    return 'table';
  }
  const start = (((Math.round(angle / 30 - p.len / 2) % N) + N) % N);
  let ring = p.ring;
  if (puzzle.rings === 2 && p.ring !== 'both') ring = radius < 0.55 ? 'in' : 'out';
  p.rin = ring;
  p.start = start;
  p.at = 'board';
  const cov = wheelCovered(puzzle, state, uid);
  const { need } = wheelNeed(puzzle);
  const cells = wheelCells(p, start, ring);
  const wrongRing = puzzle.rings === 2 && p.ring !== 'both' && ring !== p.ring;
  p.proud = wrongRing || !cells.every((c) => need.includes(c) && !cov.has(c));
  return p.proud ? 'proud' : 'flat';
}

export function toTray(state, uid) {
  const p = find(state, uid);
  if (!p) return;
  push(state);
  p.at = 'tray';
  p.proud = false;
  p.start = p.start == null ? null : null;
}

/** The friend at the doorstep hops into the tray. */
export function mend(state, kinds) {
  for (const p of state.pieces) if (p.at === 'doorstep' && kinds.has(p.k)) p.at = 'tray';
}

// ---- hints ----
const solveCache = new Map();
function cachedSolve(key, fn) {
  if (!solveCache.has(key)) {
    if (solveCache.size > 400) solveCache.clear();
    solveCache.set(key, fn());
  }
  return solveCache.get(key);
}

/**
 * The next step toward the stored kind of solution that agrees with the flat pieces.
 * { type: 'place', uid, k, o, x, y } | { type: 'lift', uid } | { type: 'mend', kind } | null
 * For wheels: { type: 'place', uid, k, start, ring }.
 */
export function nextStep(puzzle, state) {
  const loose = (kind) => state.pieces.filter((q) => q.k === kind && !isFlat(q));
  const pickLoose = (kind) => {
    const list = loose(kind);
    return list.find((q) => q.at === 'table') || list.find((q) => q.at === 'tray') || list.find((q) => q.at === 'board') || list[0];
  };
  if (puzzle.type === 'wheel') {
    const flat = flatPieces(state).map((p) => ({ id: p.k, start: p.start }));
    const key = `${puzzle.id}|${flat.map((f) => `${f.id}${f.start}`).sort().join(',')}`;
    const comp = cachedSolve(key, () => wheelCompletion(puzzle, flat));
    if (comp && comp.length) {
      const sorted = comp.slice().sort((a, b) => a.start - b.start);
      // Help points at a piece she can place before it asks her to fetch the friend on the doorstep
      let mend = null;
      for (const step of sorted) {
        const pc = pickLoose(step.id);
        if (!pc) continue;
        if (pc.at === 'doorstep') {
          mend = mend || { type: 'mend', kind: step.id };
          continue;
        }
        return { type: 'place', uid: pc.uid, k: pc.k, start: step.start, ring: pc.ring };
      }
      if (mend) return mend;
    }
    if (comp && !comp.length) return null;
    // a flat wedge blocks: take away the first one that cannot be part of any completion
    for (const f of flatPieces(state)) {
      const rest = flat.filter((g) => !(g.id === f.k && g.start === f.start));
      if (wheelCompletion(puzzle, rest)) return { type: 'lift', uid: f.uid };
    }
    const f = flatPieces(state)[0];
    return f ? { type: 'lift', uid: f.uid } : null;
  }
  const board = boardChips(puzzle);
  const cov = coveredBy(state);
  const open = new Set([...board].filter((c) => !cov.has(c)));
  if (!open.size) return null;
  const left = new Map();
  for (const { k, count, spare } of poolKinds(puzzle)) left.set(k, count + spare);
  for (const p of flatPieces(state)) left.set(p.k, (left.get(p.k) || 0) - 1);
  const pool = [...left.entries()].filter(([, n]) => n > 0).map(([k, n]) => ({ id: k, rows: SHAPES[k].rows, count: n }));
  const key = `${puzzle.id}|${[...open].sort().join('')}|${pool.map((q) => q.id + q.count).join(',')}`;
  const found = cachedSolve(key, () => L.solve([...open], pool, { limit: 1 }));
  if (found.first && found.first.length) {
    // lowest chip first, reading order
    const lowest = (s) => {
      let best = [1e9, 1e9];
      for (const c of chipsAt(s.id, s.orient, s.dx, s.dy)) {
        const [a, b] = c.split(',').map(Number);
        if (b < best[1] || (b === best[1] && a < best[0])) best = [a, b];
      }
      return best;
    };
    const ordered = found.first.slice().sort((a, b) => lowest(a)[1] - lowest(b)[1] || lowest(a)[0] - lowest(b)[0]);
    let mend = null;
    for (const s of ordered) {
      const pc = pickLoose(s.id);
      if (!pc) continue;
      if (pc.at === 'doorstep') {
        mend = mend || { type: 'mend', kind: s.id };
        continue;
      }
      return { type: 'place', uid: pc.uid, k: s.id, o: s.orient, x: s.dx, y: s.dy };
    }
    if (mend) return mend;
  }
  // a flat piece blocks: find the whole-board solution that agrees with the most flat pieces
  const kinds = poolKinds(puzzle);
  const all = cachedSolve(`${puzzle.id}|all`, () => L.solve([...board], poolForSolver(kinds), { limit: 3000, keep: 3000 }));
  const flats = flatPieces(state);
  const sig = (id, chips) => `${id}|${chips.slice().sort().join('')}`;
  const flatSigs = flats.map((f) => sig(f.k, chipsAt(f.k, f.o, f.x, f.y)));
  let best = null;
  let bestScore = -1;
  for (const sol of all.all) {
    const sigs = new Set(sol.map((s) => sig(s.id, chipsAt(s.id, s.orient, s.dx, s.dy))));
    const score = flatSigs.filter((s) => sigs.has(s)).length;
    if (score > bestScore) {
      bestScore = score;
      best = sigs;
    }
  }
  if (best) {
    const bad = flats.find((f) => !best.has(sig(f.k, chipsAt(f.k, f.o, f.x, f.y))));
    if (bad) return { type: 'lift', uid: bad.uid };
  }
  return flats.length ? { type: 'lift', uid: flats[flats.length - 1].uid } : null;
}

// ---- save and restore of a state ----
export function serialize(state) {
  return {
    id: state.id,
    attempt: state.attempt,
    folded: state.folded,
    rung: state.rung,
    pieces: state.pieces.map((p) => ({ k: p.k, i: p.i, o: p.o, at: p.at, x: p.x, y: p.y, tx: round2(p.tx), ty: round2(p.ty), proud: p.proud, start: p.start ?? null, rin: p.rin })),
  };
}
const round2 = (n) => Math.round(n * 100) / 100;

/** Rebuild a state from saved data; returns null when it does not match the puzzle. */
export function restore(puzzle, saved, waiting = new Set()) {
  if (!saved || saved.id !== puzzle.id) return null;
  const fresh = deal(puzzle, Number.isInteger(saved.attempt) ? saved.attempt : 0, waiting);
  if (!Array.isArray(saved.pieces) || saved.pieces.length !== fresh.pieces.length) return null;
  const used = new Set();
  for (const sp of saved.pieces) {
    const p = fresh.pieces.find((q) => q.k === sp.k && q.i === sp.i);
    if (!p || used.has(p.uid)) return null;
    used.add(p.uid);
    if (puzzle.type !== 'wheel') {
      if (!Number.isInteger(sp.o) || sp.o < 0 || sp.o > 7) return null;
      p.o = sp.o;
    }
    if (!['tray', 'table', 'board', 'doorstep'].includes(sp.at)) return null;
    p.at = sp.at === 'doorstep' && !waiting.has(p.k) ? 'tray' : sp.at;
    if (waiting.has(p.k)) p.at = 'doorstep';
    const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : 0);
    p.x = Number.isInteger(sp.x) ? Math.max(-20, Math.min(40, sp.x)) : 0;
    p.y = Number.isInteger(sp.y) ? Math.max(-20, Math.min(40, sp.y)) : 0;
    p.tx = num(sp.tx, 0, 1);
    p.ty = num(sp.ty, 0, 1);
    p.proud = sp.proud === true;
    if (puzzle.type === 'wheel') {
      p.start = Number.isInteger(sp.start) && sp.start >= 0 && sp.start < N ? sp.start : null;
      p.rin = ['in', 'out', 'both'].includes(sp.rin) ? sp.rin : p.ring;
      if (p.at === 'board' && p.start == null) p.at = 'tray';
    }
  }
  // flat pieces must not overlap and must lie in the hole; anything else goes back to the tray
  const flats = fresh.pieces.filter((p) => p.at === 'board' && !p.proud);
  if (puzzle.type === 'wheel') {
    const { need, fixed } = wheelNeed(puzzle);
    const seen = new Set(fixed);
    for (const p of flats) {
      const cells = wheelCells(p, p.start, p.rin);
      if (cells.every((c) => need.includes(c) && !seen.has(c))) cells.forEach((c) => seen.add(c));
      else {
        p.at = 'tray';
        p.proud = false;
      }
    }
  } else {
    const board = boardChips(puzzle);
    const seen = new Set();
    for (const p of flats) {
      const chips = chipsAt(p.k, p.o, p.x, p.y);
      if (chips.every((c) => board.has(c) && !seen.has(c))) chips.forEach((c) => seen.add(c));
      else {
        p.at = 'tray';
        p.proud = false;
      }
    }
  }
  fresh.folded = saved.folded === true;
  fresh.rung = 0;
  return fresh;
}

/** Validate a solved picture: pieces [[k,o,dx,dy]] or wheel [{id,start}] against the puzzle. */
export function validSolution(puzzle, p) {
  if (!Array.isArray(p) || p.length > 14 || p.length < 1) return false;
  if (puzzle.type === 'wheel') {
    const { need, fixed } = wheelNeed(puzzle);
    const seen = new Set(fixed);
    const left = new Map(puzzle.pool.map((q) => [q.id, q.count]));
    for (const e of p) {
      if (!e || typeof e.id !== 'string' || !Number.isInteger(e.start) || e.start < 0 || e.start >= N) return false;
      const def = puzzle.pool.find((q) => q.id === e.id);
      if (!def || !left.get(e.id)) return false;
      left.set(e.id, left.get(e.id) - 1);
      for (const c of wheelCells(def, e.start, def.ring || 'out')) {
        if (seen.has(c) || !need.includes(c)) return false;
        seen.add(c);
      }
    }
    return need.every((c) => seen.has(c));
  }
  const board = boardChips(puzzle);
  const left = new Map(poolKinds(puzzle).map((q) => [q.k, q.count + q.spare]));
  const seen = new Set();
  for (const e of p) {
    if (!Array.isArray(e) || e.length !== 4) return false;
    const [k, o, dx, dy] = e;
    if (typeof k !== 'string' || !SHAPES[k] || !left.get(k)) return false;
    if (!Number.isInteger(o) || o < 0 || o > 7 || !Number.isInteger(dx) || !Number.isInteger(dy)) return false;
    left.set(k, left.get(k) - 1);
    for (const c of chipsAt(k, o, dx, dy)) {
      if (!board.has(c) || seen.has(c)) return false;
      seen.add(c);
    }
  }
  return seen.size === board.size;
}

/** What a finished picture records: her own placements. */
export function solutionOf(puzzle, state) {
  if (puzzle.type === 'wheel') return flatPieces(state).map((p) => ({ id: p.k, start: p.start }));
  return flatPieces(state).map((p) => [p.k, p.o, p.x, p.y]);
}

/** every solution of a cover puzzle, for the tests and "another way" */
export function allSolutions(puzzle, limit = 3000) {
  return L.solve([...boardChips(puzzle)], poolForSolver(poolKinds(puzzle)), { limit, keep: limit });
}
