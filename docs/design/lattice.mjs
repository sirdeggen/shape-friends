// The paper lattice. One cell of paper is cut by both diagonals into four chips:
// N (top), E (right), S (bottom), W (left). A shape is a set of chips; a hex digit per cell
// writes it down: N=1, E=2, S=4, W=8. F is a whole cell, 3 is the upper-right half,
// 6 lower-right, C lower-left, 9 upper-left. "." is an empty cell.
// Pieces turn in quarter-turns and may flip, so every move maps chips to chips exactly.

const CENTRES = { 1: [3, 1], 2: [5, 3], 4: [3, 5], 8: [1, 3] };
const BIT_OF = new Map([['3,1', 1], ['5,3', 2], ['3,5', 4], ['1,3', 8]]);

export const key = (cx, cy) => `${cx},${cy}`;
const parse = (k) => k.split(',').map(Number);

/** rows of hex digits -> chip keys */
export function fromRows(rows) {
  const out = [];
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const m = ch === '.' ? 0 : parseInt(ch, 16);
      for (const bit of [1, 2, 4, 8]) if (m & bit) out.push(key(6 * x + CENTRES[bit][0], 6 * y + CENTRES[bit][1]));
    });
  });
  return out;
}

/** chip keys -> rows of hex digits (cells from 0,0 to the max) */
export function toRows(chips) {
  let maxX = 0;
  let maxY = 0;
  const cells = new Map();
  for (const k of chips) {
    const [cx, cy] = parse(k);
    const x = Math.floor(cx / 6);
    const y = Math.floor(cy / 6);
    const bit = BIT_OF.get(key(cx - 6 * x, cy - 6 * y));
    cells.set(`${x},${y}`, (cells.get(`${x},${y}`) || 0) | bit);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  const rows = [];
  for (let y = 0; y <= maxY; y += 1) {
    let r = '';
    for (let x = 0; x <= maxX; x += 1) {
      const m = cells.get(`${x},${y}`) || 0;
      r += m ? m.toString(16).toUpperCase() : '.';
    }
    rows.push(r);
  }
  return rows;
}

const rot = ([cx, cy]) => [-cy, cx];
const flip = ([cx, cy]) => [-cx, cy];

function normalise(points) {
  let minX = Infinity;
  let minY = Infinity;
  for (const [x, y] of points) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
  }
  const sx = Math.floor(minX / 6) * 6;
  const sy = Math.floor(minY / 6) * 6;
  return points.map(([x, y]) => key(x - sx, y - sy)).sort();
}

/** The distinct looks of a shape: orient 0..3 are quarter-turns, 4..7 the same after a flip. */
export function orientations(chips) {
  const base = chips.map(parse);
  const seen = new Map();
  for (let f = 0; f < 2; f += 1) {
    let pts = f ? base.map(flip) : base;
    for (let r = 0; r < 4; r += 1) {
      const k = normalise(pts).join('|');
      if (!seen.has(k)) seen.set(k, { orient: f * 4 + r, chips: normalise(pts) });
      pts = pts.map(rot);
    }
  }
  return [...seen.values()];
}

export function transform(chips, orient) {
  let pts = chips.map(parse);
  if (orient >= 4) pts = pts.map(flip);
  for (let r = 0; r < orient % 4; r += 1) pts = pts.map(rot);
  return normalise(pts);
}

export const shift = (chips, dx, dy) => chips.map((k) => { const [x, y] = parse(k); return key(x + 6 * dx, y + 6 * dy); });
export const area = (chips) => chips.length / 4;

/** How many of the 8 moves give a different look: 8 means no symmetry at all. */
export const looks = (chips) => orientations(chips).length;

// ---- outline (for drawing and for sides / corners / right angles)
function chipTriangle(k) {
  const [cx, cy] = parse(k);
  const x = Math.floor(cx / 6);
  const y = Math.floor(cy / 6);
  const bit = BIT_OF.get(key(cx - 6 * x, cy - 6 * y));
  const X = 2 * x;
  const Y = 2 * y;
  const tri = {
    1: [[X, Y], [X + 2, Y], [X + 1, Y + 1]],
    2: [[X + 2, Y], [X + 2, Y + 2], [X + 1, Y + 1]],
    4: [[X + 2, Y + 2], [X, Y + 2], [X + 1, Y + 1]],
    8: [[X, Y + 2], [X, Y], [X + 1, Y + 1]],
  };
  return tri[bit];
}

/** Closed outlines (arrays of [x, y] in half-cell units, colinear points removed). */
export function outline(chips) {
  const edges = new Map();
  const add = (a, b) => {
    const rev = `${b}>${a}`;
    if (edges.has(rev)) edges.delete(rev);
    else edges.set(`${a}>${b}`, [a, b]);
  };
  for (const k of chips) {
    const t = chipTriangle(k);
    for (let i = 0; i < 3; i += 1) add(t[i].join(','), t[(i + 1) % 3].join(','));
  }
  const next = new Map();
  for (const [a, b] of edges.values()) {
    if (!next.has(a)) next.set(a, []);
    next.get(a).push(b);
  }
  const loops = [];
  const used = new Set();
  for (const [a0, b0] of edges.values()) {
    const id = `${a0}>${b0}`;
    if (used.has(id)) continue;
    const loop = [a0];
    let a = a0;
    let b = b0;
    while (true) {
      used.add(`${a}>${b}`);
      if (b === a0) break;
      loop.push(b);
      const options = next.get(b).filter((c) => !used.has(`${b}>${c}`));
      // at a pinch point take the sharpest left turn so loops stay simple
      a = b;
      b = options[0];
      if (!b) break;
    }
    loops.push(loop.map((p) => p.split(',').map(Number)));
  }
  return loops.map((loop) => {
    const pts = [];
    const n = loop.length;
    for (let i = 0; i < n; i += 1) {
      const p = loop[(i + n - 1) % n];
      const c = loop[i];
      const q = loop[(i + 1) % n];
      const cross = (c[0] - p[0]) * (q[1] - c[1]) - (c[1] - p[1]) * (q[0] - c[0]);
      if (cross !== 0) pts.push(c);
    }
    return pts;
  });
}

/** sides, corners, right angles and inward corners of the outer outline */
export function properties(chips) {
  const loops = outline(chips);
  const outer = loops.reduce((a, b) => (Math.abs(sa(a)) > Math.abs(sa(b)) ? a : b));
  const n = outer.length;
  let right = 0;
  let reflex = 0;
  const sign = sa(outer) > 0 ? 1 : -1;
  for (let i = 0; i < n; i += 1) {
    const p = outer[(i + n - 1) % n];
    const c = outer[i];
    const q = outer[(i + 1) % n];
    const ax = c[0] - p[0];
    const ay = c[1] - p[1];
    const bx = q[0] - c[0];
    const by = q[1] - c[1];
    if (ax * bx + ay * by === 0) right += 1;
    if ((ax * by - ay * bx) * sign < 0) reflex += 1;
  }
  return { sides: n, corners: n, right, reflex, holes: loops.length - 1 };
}
function sa(loop) {
  let s = 0;
  for (let i = 0; i < loop.length; i += 1) {
    const a = loop[i];
    const b = loop[(i + 1) % loop.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}

// ---- placing and solving
/** every way to lay `shape` flat on `board` (a Set of chip keys): [{orient, dx, dy, chips}] */
export function placements(chips, board) {
  const out = [];
  const boardArr = [...board];
  for (const o of orientations(chips)) {
    const first = parse(o.chips[0]);
    const seenAt = new Set();
    for (const target of boardArr) {
      const [tx, ty] = parse(target);
      const dx = Math.round((tx - first[0]) / 6);
      const dy = Math.round((ty - first[1]) / 6);
      if (dx * 6 + first[0] !== tx || dy * 6 + first[1] !== ty) continue;
      const id = `${dx},${dy}`;
      if (seenAt.has(id)) continue;
      seenAt.add(id);
      const moved = shift(o.chips, dx, dy);
      if (moved.every((k) => board.has(k))) out.push({ orient: o.orient, dx, dy, chips: moved });
    }
  }
  return out;
}

/**
 * Exact cover with a multiset of kinds. pool: [{id, rows, count}]. Returns {count, first, all}.
 * Solutions are sets of (kind, chips); identical kinds are interchangeable. `limit` stops counting.
 */
export function solve(boardChips, pool, { limit = 1000, keep = 0, forbid = null } = {}) {
  const board = new Set(boardChips);
  const order = [...board].sort((a, b) => {
    const [ax, ay] = parse(a);
    const [bx, by] = parse(b);
    return ay - by || ax - bx;
  });
  const kinds = pool.map((p) => ({ ...p, chips: fromRows(p.rows), left: p.count, plc: null }));
  for (const kd of kinds) kd.plc = placements(kd.chips, board);
  const byChip = new Map(order.map((k) => [k, []]));
  kinds.forEach((kd, ki) => kd.plc.forEach((pl) => {
    for (const c of pl.chips) byChip.get(c).push({ ki, pl });
  }));
  const covered = new Set();
  const stack = [];
  let count = 0;
  let first = null;
  const all = [];
  const nodes = { n: 0 };
  function rec(from) {
    if (count >= limit) return;
    let i = from;
    while (i < order.length && covered.has(order[i])) i += 1;
    if (i === order.length) {
      count += 1;
      const sol = stack.map((s) => ({ id: kinds[s.ki].id, orient: s.pl.orient, dx: s.pl.dx, dy: s.pl.dy }));
      if (!first) first = sol;
      if (all.length < keep) all.push(sol);
      return;
    }
    const target = order[i];
    for (const { ki, pl } of byChip.get(target)) {
      const kd = kinds[ki];
      if (kd.left <= 0) continue;
      if (forbid && forbid(kd, pl)) continue;
      // the first chip of the cover must be the lowest uncovered chip of the piece
      if (pl.chips.some((c) => covered.has(c))) continue;
      kd.left -= 1;
      pl.chips.forEach((c) => covered.add(c));
      stack.push({ ki, pl });
      rec(i + 1);
      stack.pop();
      pl.chips.forEach((c) => covered.delete(c));
      kd.left += 1;
      nodes.n += 1;
    }
  }
  rec(0);
  return { count, first, all, capped: count >= limit };
}

/** Random tiling of a board with kinds from a catalogue (seeded), for finding piece sets. */
export function randomTiling(boardChips, catalogue, budget, rng, maxNodes = 20000) {
  const board = new Set(boardChips);
  const order = [...board].sort((a, b) => {
    const [ax, ay] = parse(a);
    const [bx, by] = parse(b);
    return ay - by || ax - bx;
  });
  const cache = new Map();
  const plFor = (id) => {
    if (!cache.has(id)) cache.set(id, placements(fromRows(catalogue[id].rows), board));
    return cache.get(id);
  };
  const left = { ...budget };
  const covered = new Set();
  const out = [];
  let nodes = 0;
  const ids = Object.keys(budget);
  const index = new Map();
  for (const id of ids) {
    for (const pl of plFor(id)) {
      for (const c of pl.chips) {
        if (!index.has(c)) index.set(c, []);
        index.get(c).push({ id, pl });
      }
    }
  }
  function rec(from) {
    nodes += 1;
    if (nodes > maxNodes) return false;
    let i = from;
    while (i < order.length && covered.has(order[i])) i += 1;
    if (i === order.length) return true;
    const opts = (index.get(order[i]) || []).filter(({ id, pl }) => left[id] > 0 && !pl.chips.some((c) => covered.has(c)));
    for (let j = opts.length - 1; j > 0; j -= 1) {
      const r = Math.floor(rng() * (j + 1));
      [opts[j], opts[r]] = [opts[r], opts[j]];
    }
    for (const { id, pl } of opts) {
      left[id] -= 1;
      pl.chips.forEach((c) => covered.add(c));
      out.push({ id, ...pl });
      if (rec(i + 1)) return true;
      out.pop();
      pl.chips.forEach((c) => covered.delete(c));
      left[id] += 1;
    }
    return false;
  }
  return rec(0) ? out : null;
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
