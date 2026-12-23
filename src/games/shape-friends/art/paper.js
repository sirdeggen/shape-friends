// Cut-paper painting. Everything on screen is gouache on paper, cut with scissors, lit from the top left.
// A shape is a list of polygons ("polys": arrays of [x, y]). paintPolys paints one the same way every time:
// a paper-white cut rim, flat colour, brush streaks, grain, a top-left highlight and a thin shadow edge.
import { mulberry } from '../lattice.js';
import * as L from '../lattice.js';
import { SHAPES } from '../shapes.js';

export { mulberry };

export const PAL = {
  paper: '#FBF8F0',
  ultra: '#1F3FBF',
  deep: '#0F1F6B',
  vermilion: '#E8391D',
  lemon: '#FFD81F',
  magenta: '#E0218A',
  deepMag: '#7A1250',
  leaf: '#2FA84F',
  tangerine: '#FF8F1F',
  sky: '#8FB8FF',
  rose: '#F7B8D4',
  ink: '#1B1B2A',
  skin: '#F2D0B1',
  hair: '#E2BD5F',
  steel: '#D9DEE8',
  night: '#07104A',
};

/** Paper colour of each kind of shape, fixed so a shape is always recognised by colour as well as outline. */
export const KIND_COLOUR = {
  sq: PAL.ultra, rect2: PAL.tangerine, rect3: PAL.tangerine, bar: PAL.tangerine,
  tri: PAL.lemon, tri2: PAL.lemon, tri3: PAL.lemon,
  para: PAL.magenta, para2: PAL.magenta, trap: PAL.leaf, trap2: PAL.leaf,
  house: PAL.sky, hex: PAL.sky, arrow: PAL.sky, diamond: PAL.rose,
  ell: '#2A3A9A', ess: '#2A3A9A', tee: '#2A3A9A', wob: PAL.vermilion,
  half: PAL.ultra, third: PAL.leaf, quarter: PAL.lemon, sixth: PAL.magenta, twelfth: PAL.vermilion,
  quarterA: PAL.tangerine, quarterB: PAL.tangerine, innerFive: PAL.sky, outerThird: PAL.leaf, outerSixth: PAL.magenta, innerTwelfth: PAL.vermilion,
};
export const colourOf = (kind) => KIND_COLOUR[kind] || PAL.tangerine;
/** text colour that reads on a given paper */
export const inkOn = (hex) => ([PAL.lemon, PAL.sky, PAL.rose, PAL.paper, PAL.steel, PAL.skin, PAL.hair].includes(hex) ? PAL.ink : PAL.paper);

// ---- colour helpers ----
export function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a, b, t) {
  const x = rgb(a);
  const y = rgb(b);
  const c = x.map((v, i) => Math.round(v + (y[i] - v) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
export const lighten = (hex, t) => mix(hex, '#FFFFFF', t);
export const darken = (hex, t) => mix(hex, '#0A0F3A', t);
export const alpha = (hex, a) => {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

// ---- grain tiles (made once) ----
let tiles = null;
export function grain() {
  if (tiles) return tiles;
  const rand = mulberry(90210);
  const size = 128;
  const field = new Float32Array(size * size);
  for (const [cell, weight] of [[2, 0.2], [5, 0.35], [11, 0.45]]) {
    const g = Math.ceil(size / cell) + 1;
    const lattice = Array.from({ length: g * g }, () => rand());
    const at = (ix, iy) => lattice[(iy % g) * g + (ix % g)];
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const fx = x / cell;
        const fy = y / cell;
        const ix = Math.floor(fx);
        const iy = Math.floor(fy);
        const tx = fx - ix;
        const ty = fy - iy;
        const sx = tx * tx * (3 - 2 * tx);
        const sy = ty * ty * (3 - 2 * ty);
        const v = at(ix, iy) * (1 - sx) * (1 - sy) + at(ix + 1, iy) * sx * (1 - sy) + at(ix, iy + 1) * (1 - sx) * sy + at(ix + 1, iy + 1) * sx * sy;
        field[y * size + x] += v * weight;
      }
    }
  }
  const dark = makeCanvas(size, size);
  const light = makeCanvas(size, size);
  const dd = dark.getContext('2d').createImageData(size, size);
  const ld = light.getContext('2d').createImageData(size, size);
  for (let i = 0; i < size * size; i += 1) {
    const v = field[i] - 0.5;
    dd.data[i * 4 + 0] = 10;
    dd.data[i * 4 + 1] = 15;
    dd.data[i * 4 + 2] = 58;
    dd.data[i * 4 + 3] = Math.max(0, v) * 80;
    ld.data[i * 4 + 0] = 255;
    ld.data[i * 4 + 1] = 252;
    ld.data[i * 4 + 2] = 240;
    ld.data[i * 4 + 3] = Math.max(0, -v) * 110;
  }
  dark.getContext('2d').putImageData(dd, 0, 0);
  light.getContext('2d').putImageData(ld, 0, 0);
  // fibres of the white paper, for sheets
  const fibre = makeCanvas(256, 256);
  const fx = fibre.getContext('2d');
  fx.lineCap = 'round';
  for (let i = 0; i < 260; i += 1) {
    const x = rand() * 256;
    const y = rand() * 256;
    const a = rand() * Math.PI;
    const len = 4 + rand() * 10;
    fx.strokeStyle = `rgba(120,110,90,${0.04 + rand() * 0.05})`;
    fx.lineWidth = 0.7;
    fx.beginPath();
    fx.moveTo(x, y);
    fx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    fx.stroke();
  }
  tiles = { dark, light, fibre, patterns: new WeakMap() };
  return tiles;
}
function pattern(ctx, tile) {
  const t = grain();
  let map = t.patterns.get(ctx);
  if (!map) {
    map = new Map();
    t.patterns.set(ctx, map);
  }
  if (!map.has(tile)) map.set(tile, ctx.createPattern(t[tile], 'repeat'));
  return map.get(tile);
}

// ---- polygons ----
export function bounds(polys) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const poly of polys) {
    for (const [x, y] of poly) {
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
  }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}
export const moved = (polys, dx, dy) => polys.map((p) => p.map(([x, y]) => [x + dx, y + dy]));
export const scaled = (polys, sx, sy = sx) => polys.map((p) => p.map(([x, y]) => [x * sx, y * sy]));
export function rotated(polys, deg, ox = 0, oy = 0) {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return polys.map((p) => p.map(([x, y]) => [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c]));
}
export const rectPoly = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export function ellipsePoly(cx, cy, rx, ry, n = 48, rot = 0) {
  const out = [];
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    out.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return out;
}
export function capsulePoly(x1, y1, x2, y2, w, n = 10) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const out = [];
  for (let i = 0; i <= n; i += 1) {
    const t = a - Math.PI / 2 + (i / n) * Math.PI;
    out.push([x2 + Math.cos(t) * (w / 2), y2 + Math.sin(t) * (w / 2)]);
  }
  for (let i = 0; i <= n; i += 1) {
    const t = a + Math.PI / 2 + (i / n) * Math.PI;
    out.push([x1 + Math.cos(t) * (w / 2), y1 + Math.sin(t) * (w / 2)]);
  }
  return out;
}
/** a polygon with rounded corners (radius r), points ordered around */
export function roundedPoly(pts, r, n = 6) {
  const out = [];
  const m = pts.length;
  for (let i = 0; i < m; i += 1) {
    const p0 = pts[(i + m - 1) % m];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % m];
    const v1 = [p0[0] - p1[0], p0[1] - p1[1]];
    const v2 = [p2[0] - p1[0], p2[1] - p1[1]];
    const l1 = Math.hypot(...v1);
    const l2 = Math.hypot(...v2);
    const rr = Math.min(r, l1 / 2, l2 / 2);
    const a = [p1[0] + (v1[0] / l1) * rr, p1[1] + (v1[1] / l1) * rr];
    const b = [p1[0] + (v2[0] / l2) * rr, p1[1] + (v2[1] / l2) * rr];
    for (let k = 0; k <= n; k += 1) {
      const t = k / n;
      const x = (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * p1[0] + t * t * b[0];
      const y = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * p1[1] + t * t * b[1];
      out.push([x, y]);
    }
  }
  return out;
}
/** Catmull-Rom through points: smooth closed curves for leaves, waves and seaweed */
export function smoothPoly(pts, per = 8, closed = true, tension = 0.5) {
  const out = [];
  const n = pts.length;
  const get = (i) => (closed ? pts[((i % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const count = closed ? n : n - 1;
  for (let i = 0; i < count; i += 1) {
    const p0 = get(i - 1);
    const p1 = get(i);
    const p2 = get(i + 1);
    const p3 = get(i + 2);
    for (let k = 0; k < per; k += 1) {
      const t = k / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a, b, c, d) => tension * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

/**
 * The scissor cut: split each edge into about `step` long pieces, nudge the inner points sideways and the
 * corners a hair, and let the scissors overshoot at sharp corners. Same seed, same cut, every frame.
 */
export function cutEdge(loops, { seed = 1, unit = 1, step = 0.45, side = 0.016, corner = 0.012, over = 0.02, scale = 1 } = {}) {
  const rand = mulberry(seed);
  const r = (a) => (rand() * 2 - 1) * a * unit * scale;
  return loops.map((loop) => {
    const out = [];
    const n = loop.length;
    for (let i = 0; i < n; i += 1) {
      const p = loop[i];
      const q = loop[(i + 1) % n];
      const o = loop[(i + n - 1) % n];
      const jx = r(corner);
      const jy = r(corner);
      const cx = p[0] + jx;
      const cy = p[1] + jy;
      // overshoot on corners which turn sharply
      const ax = p[0] - o[0];
      const ay = p[1] - o[1];
      const bx = q[0] - p[0];
      const by = q[1] - p[1];
      const la = Math.hypot(ax, ay) || 1;
      const lb = Math.hypot(bx, by) || 1;
      const turn = (ax * bx + ay * by) / (la * lb);
      if (turn < 0.3) out.push([cx - (ax / la) * over * unit * 0.6, cy - (ay / la) * over * unit * 0.6]);
      out.push([cx, cy]);
      if (turn < 0.3) out.push([cx + (bx / lb) * over * unit * 0.6, cy + (by / lb) * over * unit * 0.6]);
      const len = Math.hypot(bx, by);
      const parts = Math.max(1, Math.round(len / (step * unit)));
      for (let k = 1; k < parts; k += 1) {
        const t = k / parts;
        const off = r(side);
        out.push([p[0] + bx * t + (-by / lb) * off, p[1] + by * t + (bx / lb) * off]);
      }
    }
    return out;
  });
}

export function tracePolys(ctx, polys) {
  ctx.beginPath();
  for (const poly of polys) {
    if (!poly.length) continue;
    ctx.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i += 1) ctx.lineTo(poly[i][0], poly[i][1]);
    ctx.closePath();
  }
}

/**
 * Paint polygons as gouache on cut paper.
 * opts: colour, seed, rim (px of white core), scale of texture (1 = cell 70px), strokes (brush streaks count),
 *       shadow: { dx, dy, blur, colour } drawn under, back (reverse side), flat (no highlight), alpha
 */
export function paintPolys(ctx, polys, colour, opts = {}) {
  const { seed = 1, rim = 2, shadow = null, back = false, flat = false, strokes = null, blotch = 1, speck = 3, lift = 1 } = opts;
  if (!polys.length) return;
  const b = bounds(polys);
  const rand = mulberry(seed * 7919 + 13);
  const base = back ? mix(colour, PAL.paper, 0.2) : colour; // the reverse is the same paper, a little paler, with paste streaks
  ctx.save();
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  tracePolys(ctx, polys);
  if (shadow) {
    ctx.save();
    ctx.shadowColor = shadow.colour || 'rgba(15,31,107,0.30)';
    ctx.shadowBlur = shadow.blur ?? 10;
    ctx.shadowOffsetX = shadow.dx ?? 4;
    ctx.shadowOffsetY = shadow.dy ?? 8;
    ctx.fillStyle = base;
    ctx.fill();
    ctx.restore();
  }
  // the white core of the paper shows at the cut
  if (rim > 0) {
    ctx.strokeStyle = alpha(PAL.paper, 0.9);
    ctx.lineWidth = rim * 2;
    ctx.stroke();
  }
  ctx.fillStyle = base;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // uneven pigment: a few large soft blotches
  const size = Math.max(b.w, b.h);
  const nb = Math.min(6, 2 + Math.round(size / 160)) * blotch;
  for (let i = 0; i < nb; i += 1) {
    const x = b.x0 + rand() * b.w;
    const y = b.y0 + rand() * b.h;
    const r = size * (0.25 + rand() * 0.35);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const light = rand() < 0.55;
    g.addColorStop(0, light ? 'rgba(255,252,240,0.075)' : 'rgba(10,15,58,0.06)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(b.x0 - 2, b.y0 - 2, b.w + 4, b.h + 4);
  }
  // brush streaks, mostly one direction
  const ns = strokes ?? Math.max(5, Math.min(60, Math.round((b.w * b.h) / 5200) + 5));
  const dir = ((14 + rand() * 12) * Math.PI) / 180;
  for (let i = 0; i < ns; i += 1) {
    const len = Math.min(size * (0.25 + rand() * 0.6), 300);
    const x = b.x0 + rand() * b.w - len / 2;
    const y = b.y0 + rand() * b.h;
    const w = 1.5 + rand() * Math.min(18, Math.max(2.5, size / 26));
    const bow = (rand() - 0.5) * len * 0.12;
    const calm = (size > 500 ? 0.6 : 1) * 0.55; // the brush is a faint grain, not a filter laid over every sheet
    ctx.strokeStyle = rand() < 0.7 ? `rgba(255,250,235,${(back ? 0.06 : 0.055 + rand() * 0.06) * calm})` : `rgba(10,15,58,${(0.035 + rand() * 0.05) * calm})`;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (Math.cos(dir) * len) / 2, y + (Math.sin(dir) * len) / 2 + bow, x + Math.cos(dir) * len, y + Math.sin(dir) * len);
    ctx.stroke();
  }
  // grain of the paper
  ctx.globalAlpha = (opts.alpha ?? 1) * (back ? 0.55 : 0.9);
  ctx.fillStyle = pattern(ctx, 'dark');
  ctx.fillRect(b.x0 - 2, b.y0 - 2, b.w + 4, b.h + 4);
  ctx.fillStyle = pattern(ctx, 'light');
  ctx.fillRect(b.x0 - 2, b.y0 - 2, b.w + 4, b.h + 4);
  ctx.globalAlpha = opts.alpha ?? 1;
  // dry-brush specks where the paint skipped the paper
  for (let i = 0; i < speck; i += 1) {
    const p = polys[Math.floor(rand() * polys.length)];
    if (!p.length) continue;
    const q = p[Math.floor(rand() * p.length)];
    const sx = q[0] + (b.cx - q[0]) * (0.04 + rand() * 0.12);
    const sy = q[1] + (b.cy - q[1]) * (0.04 + rand() * 0.12);
    ctx.strokeStyle = 'rgba(251,248,240,0.16)';
    ctx.lineWidth = 1 + rand() * 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.5 + rand() * Math.max(2, size / 40), rand() * 6, rand() * 6 + 1.2 + rand());
    ctx.stroke();
  }
  if (back) {
    // paste streaks on the reverse
    ctx.strokeStyle = 'rgba(251,248,240,0.30)';
    ctx.lineWidth = Math.max(1.5, size / 30);
    for (let i = 0; i < 4; i += 1) {
      const x = b.x0 + rand() * b.w;
      const y = b.y0 + rand() * b.h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + size * 0.15, y + size * 0.05, x + size * 0.3, y - size * 0.03);
      ctx.stroke();
    }
  }
  if (!flat) {
    // thin highlight on the top-left lip, thin shadow on the bottom-right lip
    tracePolys(ctx, polys);
    const g = ctx.createLinearGradient(b.x0, b.y0, b.x1, b.y1);
    g.addColorStop(0, `rgba(255,255,255,${0.5 * lift})`);
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.addColorStop(1, `rgba(10,15,58,${0.34 * lift})`);
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(1.2, rim * 0.9);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

// ---- pieces ----
const spriteCache = new Map();
/** the polygons of a lattice piece in px (cell = px of one square cell); returns { polys, w, h } */
export function piecePolys(kind, o, cell, seed = 1, { wobble = false } = {}) {
  const chips = L.transform(L.fromRows(KIND_ROWS[kind]), o);
  const loops = L.outline(chips);
  const unit = cell / 2;
  const px = loops.map((loop) => loop.map(([x, y]) => [x * unit, y * unit]));
  const polys = cutEdge(px, { seed, unit: cell, scale: wobble ? 2 : 1 });
  let w = 0;
  let h = 0;
  for (const k of chips) {
    const [cx, cy] = k.split(',').map(Number);
    w = Math.max(w, Math.floor(cx / 6) + 1);
    h = Math.max(h, Math.floor(cy / 6) + 1);
  }
  return { polys, w: w * cell, h: h * cell, cellsW: w, cellsH: h };
}
const KIND_ROWS = new Proxy({}, { get: (_, k) => SHAPES[k].rows });

export const PAD = 8;
/** A painted piece sprite (canvas). pad leaves room for the lip; shadows are CSS on the element. */
export function pieceSprite(kind, o, cell, dpr, { seed = 1, back = false, colour = null, face = null } = {}) {
  const key = `${kind}|${o}|${Math.round(cell)}|${dpr}|${seed}|${back}|${colour || ''}|${face || ''}`;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const { polys, w, h } = piecePolys(kind, o, cell, seed, { wobble: kind === 'wob' });
  const cv = makeCanvas((w + PAD * 2) * dpr, (h + PAD * 2) * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.translate(PAD, PAD);
  paintPolys(ctx, polys, colour || colourOf(kind), { seed, rim: Math.max(1.2, cell * 0.04), back });
  if (face && SHAPES[kind] && cellsOf(kind) > 1) drawFace(ctx, kind, o, cell, face);
  const out = { canvas: cv, w: w + PAD * 2, h: h + PAD * 2, pad: PAD, cw: w, ch: h };
  spriteCache.set(key, out);
  if (spriteCache.size > 600) spriteCache.delete(spriteCache.keys().next().value);
  return out;
}
export function clearSprites() {
  spriteCache.clear();
}

/** where the face of a piece sits: the incentre of its biggest part, in px */
export function incentre(kind, o, cell) {
  const chips = L.transform(L.fromRows(KIND_ROWS[kind]), o);
  const loops = L.outline(chips);
  const unit = cell / 2;
  // choose the cell of the piece with the most area, then centre of mass of the chips as fallback
  let sx = 0;
  let sy = 0;
  for (const k of chips) {
    const [cx, cy] = k.split(',').map(Number);
    sx += cx;
    sy += cy;
  }
  const mx = ((sx / chips.length) / 6) * cell;
  const my = ((sy / chips.length) / 6) * cell;
  // push inside: find the point of the polygon nearest the centre of mass that is inside by the largest margin
  const poly = loops.reduce((a, b) => (a.length >= b.length ? a : b)).map(([x, y]) => [x * unit, y * unit]);
  let best = [mx, my];
  let bestD = -1;
  const inside = (x, y) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  const dist = (x, y) => {
    let d = Infinity;
    for (let i = 0; i < poly.length; i += 1) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % poly.length];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
      d = Math.min(d, Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)));
    }
    return d;
  };
  const w = Math.max(...poly.map((p) => p[0]));
  const h = Math.max(...poly.map((p) => p[1]));
  const step = Math.max(2, cell / 14);
  for (let y = step; y < h; y += step) {
    for (let x = step; x < w; x += step) {
      if (!inside(x, y)) continue;
      const d = dist(x, y) - Math.hypot(x - mx, y - my) * 0.08;
      if (d > bestD) {
        bestD = d;
        best = [x, y];
      }
    }
  }
  return { x: best[0], y: best[1], r: Math.max(0, bestD) };
}

/** is a point (px, in the piece's own box) inside the piece? */
export function pieceHit(kind, o, cell, x, y) {
  const chips = L.transform(L.fromRows(KIND_ROWS[kind]), o);
  const loops = L.outline(chips);
  const unit = cell / 2;
  for (const loop of loops) {
    const poly = loop.map(([a, b]) => [a * unit, b * unit]);
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    if (c) return true;
  }
  return false;
}

const areaCache = new Map();
/** area of a shape in whole cells */
export function cellsOf(kind) {
  if (!areaCache.has(kind)) areaCache.set(kind, L.fromRows(SHAPES[kind].rows).length / 4);
  return areaCache.get(kind);
}

/** two dot eyes and a small mouth at the incentre; always upright. face: 'sleepy' | 'open' | 'glad' */
export function drawFace(ctx, kind, o, cell, face) {
  const inc = incentre(kind, o, cell);
  const r = Math.max(1.6, Math.min(cell * 0.085, inc.r * 0.3));
  const gap = Math.min(r * 3.3, inc.r * 0.95);
  ctx.save();
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const x = inc.x + (side * gap) / 2;
    const y = inc.y - r * 0.5;
    if (face === 'sleepy') {
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = Math.max(1, r * 0.34);
      ctx.beginPath();
      ctx.arc(x, y - r * 0.1, r * 0.8, Math.PI * 0.12, Math.PI * 0.88);
      ctx.stroke();
    } else {
      ctx.fillStyle = PAL.paper;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.arc(x + (face === 'glad' ? 0 : r * 0.12), y + r * 0.05, r * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PAL.paper;
      ctx.beginPath();
      ctx.arc(x - r * 0.15, y - r * 0.2, r * 0.17, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = Math.max(1, r * 0.3);
  ctx.beginPath();
  const my = inc.y + r * 1.45;
  if (face === 'glad') ctx.arc(inc.x, my - r * 0.55, r * 1.25, Math.PI * 0.12, Math.PI * 0.88);
  else if (face === 'open') ctx.arc(inc.x, my - r * 0.25, r * 0.85, Math.PI * 0.15, Math.PI * 0.85);
  else {
    ctx.moveTo(inc.x - r * 0.6, my);
    ctx.lineTo(inc.x + r * 0.6, my);
  }
  ctx.stroke();
  ctx.restore();
}
