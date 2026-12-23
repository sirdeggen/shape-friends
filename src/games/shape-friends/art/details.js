// What a finished picture is, said in paper: a few cut details which name it (a lamp's light, a fox's nose), and a pale
// lemon halo behind it. The halo is flat paper, never confetti. Used on the puzzle's win, the table, the wall and the bays.
import { PAL, paintPolys, ellipsePoly, lighten, mix, roundedPoly } from './paper.js';
import { polar } from './sheet.js';

const flat = (ctx, poly, colour, o = {}) => paintPolys(ctx, [poly], colour, { seed: o.seed || 3, rim: o.rim ?? 0.8, shadow: o.shadow ?? null, flat: o.flat ?? false, strokes: o.strokes ?? 1, blotch: 0.3, speck: 0 });
const ring = (cx, cy, r1, r2, n = 48) => {
  // a ring as one polygon: the outer loop, closed, then the inner loop backwards, closed (so there is no notch)
  const a = ellipsePoly(cx, cy, r1, r1, n);
  const b = ellipsePoly(cx, cy, r2, r2, n).reverse();
  return [...a, a[0], ...b, b[0]];
};

/** a strip pointing out from (cx, cy): from r0 to r1 at angle a (degrees from up), w wide */
function ray(cx, cy, r0, r1, a, w) {
  const p0 = polar(cx, cy, r0, a);
  const p1 = polar(cx, cy, r1, a);
  const dx = Math.cos((a * Math.PI) / 180);
  const dy = Math.sin((a * Math.PI) / 180);
  return [[p0[0] + dx * w / 2, p0[1] + dy * w / 2], [p1[0] + dx * w / 5, p1[1] + dy * w / 5], [p1[0] - dx * w / 5, p1[1] - dy * w / 5], [p0[0] - dx * w / 2, p0[1] - dy * w / 2]];
}

/** the board in cells: g = { ox, oy, cell, w, h } (w and h in cells). Light behind, details in front. */
const COVER = {
  '1.1': {
    back: (ctx, g, X, Y) => {
      for (let i = 0; i < 9; i += 1) flat(ctx, ray(X(1.5), Y(1.6), g.cell * 1.9, g.cell * 2.7, -80 + i * 20, g.cell * 0.34), PAL.lemon, { rim: 0.5, seed: i });
    },
    center: [1.5, 1.6], radius: 1.9,
  },
  '5.4': {
    back: (ctx, g, X, Y) => {
      for (let i = 0; i < 14; i += 1) flat(ctx, ray(X(2), Y(3.2), g.cell * 3.3, g.cell * 4.3, i * (360 / 14), g.cell * 0.4), PAL.lemon, { rim: 0.5, seed: i });
    },
    front: (ctx, g, X, Y) => {
      const c = g.cell;
      flat(ctx, roundedPoly([[X(1.55), Y(-0.28)], [X(2.45), Y(-0.28)], [X(2.4), Y(0.05)], [X(1.6), Y(0.05)]], 3), PAL.ink, { rim: 0, flat: true });
      flat(ctx, ring(X(2), Y(-0.62), c * 0.3, c * 0.19, 24), PAL.ink, { rim: 0, flat: true });
      // a tassel under the lantern
      flat(ctx, [[X(2) - 2, Y(7)], [X(2) + 2, Y(7)], [X(2) + 2, Y(7.35)], [X(2) - 2, Y(7.35)]], PAL.ink, { rim: 0, flat: true });
      flat(ctx, [[X(2), Y(7.3)], [X(2) + c * 0.22, Y(7.85)], [X(2) - c * 0.22, Y(7.85)]], PAL.vermilion, { rim: 0.6, seed: 9 });
    },
    center: [2, 3.2], radius: 3.3,
  },
  '2.4': {
    front: (ctx, g, X, Y) => {
      const c = g.cell;
      flat(ctx, roundedPoly([[X(2.72), Y(4.2)], [X(3.28), Y(4.2)], [X(3), Y(4.62)]], 3), PAL.ink, { rim: 0, flat: true });
      ctx.save();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = Math.max(1.4, c * 0.03);
      ctx.lineCap = 'round';
      for (const [s, y0] of [[-1, 3.5], [-1, 3.8], [1, 3.5], [1, 3.8]]) {
        ctx.beginPath();
        ctx.moveTo(X(3 + s * 0.55), Y(y0));
        ctx.lineTo(X(3 + s * 1.5), Y(y0 + (y0 > 3.6 ? 0.22 : -0.12)));
        ctx.stroke();
      }
      ctx.restore();
    },
    center: [3, 2.5], radius: 3.6,
  },
};

// the Garden: a flower on every covered tile, and stepping stones through the gap in the hedge
COVER['3.1'] = {
  front: (ctx, g, X, Y) => {
    const c = g.cell;
    const petals = [PAL.rose, PAL.lemon, PAL.paper, PAL.tangerine, PAL.rose, PAL.paper];
    for (let cy = 0; cy < 3; cy += 1) {
      for (let cx = 0; cx < 5; cx += 1) {
        if (cx === 2 && cy === 2) continue;
        const k = cx * 3 + cy;
        const fx = X(cx + 0.27);
        const fy = Y(cy + 0.3);
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2 + k;
          flat(ctx, ellipsePoly(fx + Math.cos(a) * c * 0.085, fy + Math.sin(a) * c * 0.085, c * 0.07, c * 0.04, 10, a), petals[(k + i) % petals.length], { rim: 0.3, seed: k + i });
        }
        flat(ctx, ellipsePoly(fx, fy, c * 0.05, c * 0.05, 10), k % 2 ? PAL.vermilion : PAL.ink, { rim: 0.2, seed: k });
      }
    }
    flat(ctx, ellipsePoly(X(2.5), Y(2.3), c * 0.22, c * 0.13, 14), PAL.paper, { rim: 0.5, seed: 3 });
    flat(ctx, ellipsePoly(X(2.5), Y(2.72), c * 0.22, c * 0.13, 14), PAL.paper, { rim: 0.5, seed: 4 });
  },
  center: [2.5, 1.5], radius: 3.1,
};


// ---- the other pictures say what they are, too: a pole and a cord, a hub and the grass, a cloud, a flag, a tile floor, a fountain, wings and feelers ----
const star5 = (cx, cy, r) => Array.from({ length: 10 }, (_, i) => [cx + Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.42 : r), cy - Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.42 : r)]);
const stroke = (ctx, pts, colour, w, dash = null) => {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.restore();
};
const bar = (x0, y0, x1, y1, w) => {
  const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
  const dx = (Math.cos(a) * w) / 2;
  const dy = (Math.sin(a) * w) / 2;
  return [[x0 + dx, y0 + dy], [x1 + dx, y1 + dy], [x1 - dx, y1 - dy], [x0 - dx, y0 - dy]];
};

COVER['1.2'] = {
  front: (ctx, g, X, Y) => {
    const c = g.cell;
    // paper waves under the boat
    for (let i = -1; i < 6; i += 1) flat(ctx, [...Array.from({ length: 9 }, (_, k) => [X(i + 0.5) + Math.cos(Math.PI + (k / 8) * Math.PI) * c * 0.5, Y(4.12) + Math.sin(Math.PI + (k / 8) * Math.PI) * c * -0.22]), [X(i + 1), Y(4.5)], [X(i), Y(4.5)]], i % 2 ? PAL.sky : mix(PAL.sky, PAL.ultra, 0.35), { rim: 0.5, seed: i + 5 });
  },
  center: [2.5, 1.9], radius: 3.2,
};
COVER['1.3'] = {
  front: (ctx, g, X, Y) => {
    const c = g.cell;
    flat(ctx, star5(X(-0.17), Y(0.7), c * 0.17), PAL.lemon, { rim: 0.4, seed: 4 });
    flat(ctx, star5(X(4.17), Y(1.5), c * 0.14), PAL.paper, { rim: 0.4, seed: 5 });
    flat(ctx, star5(X(4.16), Y(0.3), c * 0.17), PAL.lemon, { rim: 0.4, seed: 6 });
    for (const [x, y, r] of [[2, 4.12, 0.2], [1.5, 4.18, 0.15], [2.5, 4.18, 0.16]]) flat(ctx, ellipsePoly(X(x), Y(y), c * r, c * r * 0.8, 14), PAL.paper, { rim: 0.5, seed: Math.round(x * 7) });
  },
  center: [2, 1.9], radius: 3.1,
};
COVER['2.1'] = {
  front: (ctx, g, X, Y) => {
    const c = g.cell;
    // two poles and the cord the bunting hangs from
    for (const x of [-0.2, 6.2]) flat(ctx, bar(X(x), Y(-0.26), X(x), Y(2.35), c * 0.1), PAL.ink, { rim: 0, flat: true });
    stroke(ctx, Array.from({ length: 13 }, (_, i) => [X(-0.2 + (6.4 * i) / 12), Y(-0.2 + Math.sin((Math.PI * i) / 12) * 0.1)]), PAL.ink, Math.max(1.5, c * 0.03));
  },
  center: [3, 1], radius: 3.6,
};
COVER['2.2'] = {
  front: (ctx, g, X, Y) => {
    const c = g.cell;
    flat(ctx, ellipsePoly(X(2), Y(2), c * 0.2, c * 0.2, 16), PAL.vermilion, { rim: 0.5, seed: 4 });
    flat(ctx, ellipsePoly(X(2), Y(2), c * 0.08, c * 0.08, 10), PAL.paper, { rim: 0.2, seed: 5 });
    // grass at the foot of the pole
    for (let i = -3; i <= 3; i += 1) flat(ctx, [[X(2 + i * 0.3) - c * 0.05, Y(6.05)], [X(2 + i * 0.3) + (i % 2 ? c * 0.05 : -c * 0.05), Y(5.6 - (i % 2) * 0.12)], [X(2 + i * 0.3) + c * 0.07, Y(6.05)]], PAL.leaf, { rim: 0.3, seed: i + 9 });
    flat(ctx, bar(X(0.6), Y(6.06), X(3.4), Y(6.06), c * 0.07), PAL.leaf, { rim: 0, flat: true });
  },
  center: [2, 2.4], radius: 3.6,
};
COVER['2.3'] = {
  front: (ctx, g, X, Y) => {
    const c = g.cell;
    // a storm cloud over the bolt
    for (const [x, y, rx, ry] of [[1.1, -0.1, 0.75, 0.2], [2.1, -0.16, 0.95, 0.24], [3.0, -0.09, 0.7, 0.19]]) flat(ctx, ellipsePoly(X(x), Y(y), c * rx, c * ry, 22), PAL.steel, { rim: 0.6, seed: Math.round(x * 5), shadow: { dx: 1, dy: 2, blur: 3, colour: 'rgba(7,16,74,0.3)' } });
  },
  center: [2, 2], radius: 3.2,
};
COVER['3.2'] = {
  front: (ctx, g, X, Y) => {
    const c = g.cell;
    // a flag on the top corner
    flat(ctx, bar(X(3.45), Y(0.04), X(3.45), Y(1.1), c * 0.07), PAL.ink, { rim: 0, flat: true });
    flat(ctx, [[X(3.45), Y(0.04)], [X(3.95), Y(0.26)], [X(3.45), Y(0.48)]], PAL.magenta, { rim: 0.4, seed: 7 });
  },
  center: [2.2, 1.8], radius: 3.4,
};
COVER['3.3'] = {
  front: (ctx, g, X, Y) => {
    const c = g.cell;
    // a floor of tiles under the three: shapes which fit with no gaps tile a floor
    for (let i = -1; i < 5; i += 1) flat(ctx, [[X(i * 0.9 + 0.2), Y(5.06)], [X(i * 0.9 + 1.0), Y(5.06)], [X(i * 0.9 + 1.0), Y(5.28)], [X(i * 0.9 + 0.2), Y(5.28)]], i % 2 ? PAL.sky : PAL.leaf, { rim: 0.4, seed: i + 30 });
  },
  center: [2, 2.4], radius: 3.4,
};
COVER['3.4'] = {
  front: (ctx, g, X, Y) => {
    const c = g.cell;
    // the fountain where the mosaic has its gap
    flat(ctx, ellipsePoly(X(3), Y(2.6), c * 0.95, c * 0.5, 28), PAL.paper, { rim: 0.8, seed: 3, shadow: { dx: 1, dy: 3, blur: 4, colour: 'rgba(7,16,74,0.35)' } });
    flat(ctx, ellipsePoly(X(3), Y(2.58), c * 0.78, c * 0.38, 28), PAL.sky, { rim: 0.4, seed: 4 });
    flat(ctx, bar(X(3), Y(2.55), X(3), Y(1.9), c * 0.1), PAL.paper, { rim: 0.3, seed: 5 });
    for (const dx of [-0.34, 0, 0.34]) flat(ctx, ellipsePoly(X(3 + dx), Y(1.85 + Math.abs(dx) * 0.7), c * 0.09, c * 0.12, 10), PAL.sky, { rim: 0.3, seed: Math.round(dx * 9) + 9 });
  },
  center: [3, 2], radius: 4.1,
};
COVER['5.1'] = {
  front: (ctx, g, X, Y) => {
    const c = g.cell;
    // the body down the crease, and two feelers
    flat(ctx, roundedPoly([[X(3) - c * 0.1, Y(0.05)], [X(3) + c * 0.1, Y(0.05)], [X(3) + c * 0.08, Y(3)], [X(3) - c * 0.08, Y(3)]], c * 0.08), PAL.ink, { rim: 0, flat: true });
    for (const s of [-1, 1]) {
      stroke(ctx, [[X(3), Y(0.05)], [X(3 + s * 0.16), Y(-0.17)], [X(3 + s * 0.38), Y(-0.27)]], PAL.ink, Math.max(1.5, c * 0.035));
      flat(ctx, ellipsePoly(X(3 + s * 0.38), Y(-0.28), c * 0.05, c * 0.05, 8), PAL.ink, { rim: 0, flat: true });
    }
  },
  center: [3, 1.5], radius: 3.6,
};
COVER['5.2'] = {
  front: (ctx, g, X, Y) => {
    const c = g.cell;
    // two stars at the top corners of the mask
    flat(ctx, star5(X(-0.14), Y(0.3), c * 0.17), PAL.lemon, { rim: 0.4, seed: 12 });
    flat(ctx, star5(X(6.14), Y(0.3), c * 0.17), PAL.lemon, { rim: 0.4, seed: 13 });
  },
  center: [3, 2], radius: 4,
};
COVER['5.3'] = {
  front: (ctx, g, X, Y) => {
    const c = g.cell;
    // speed lines behind him: he is running home
    for (const [y, x0, x1] of [[1.35, 0.2, 1.3], [1.85, 0.2, 1.05], [2.35, 0.2, 0.8]]) stroke(ctx, [[X(x0), Y(y)], [X(x1), Y(y)]], PAL.ultra, Math.max(2, c * 0.07));
  },
  center: [3, 2], radius: 3.6,
};

const WHEEL = {
  '4.1': {
    front: (ctx, c) => {
      flat(ctx, ring(c.cx, c.cy, c.R * 1.055, c.R * 0.995), PAL.lemon, { rim: 0.6, seed: 5 });
      // seed and sugar along the golden rim, like a moon cake, clear of the faces and the names
      for (let i = 0; i < 18; i += 1) {
        const a = i * 20 + (i % 2) * 6;
        const r = c.R * 1.025;
        const [x, y] = polar(c.cx, c.cy, r, a);
        flat(ctx, ellipsePoly(x, y, c.R * 0.026, c.R * 0.045, 8, (a * Math.PI) / 180), i % 2 ? PAL.paper : PAL.tangerine, { rim: 0.3, seed: i });
      }
    },
  },
  // twelve small ticks round the moon: it is cut in twelve
  '4.2': {
    front: (ctx, c) => {
      for (let i = 0; i < 12; i += 1) {
        const [x0, y0] = polar(c.cx, c.cy, c.R * 1.012, i * 30);
        const [x1, y1] = polar(c.cx, c.cy, c.R * 1.05, i * 30);
        stroke(ctx, [[x0, y0], [x1, y1]], i % 3 === 0 ? PAL.vermilion : PAL.lemon, Math.max(3, c.R * 0.03));
      }
    },
  },
  // a moon over a hill: three stars and a ground line
  '4.3': {
    front: (ctx, c) => {
      for (const [a, r, k] of [[45, 1.28, 0.09], [135, 1.28, 0.07], [225, 1.28, 0.09], [315, 1.28, 0.07]]) {
        const [x, y] = polar(c.cx, c.cy, c.R * r, a);
        flat(ctx, star5(x, y, c.R * k), PAL.lemon, { rim: 0.4, seed: Math.round(a) + 90 });
      }
    },
  },
  '4.4': {
    front: (ctx, c) => {
      // the window frame sits just outside the glass, on the paper, with a rivet at each quarter
      flat(ctx, ring(c.cx, c.cy, c.R * 1.05, c.R * 0.995), PAL.paper, { rim: 0.8, seed: 6, shadow: { dx: 1, dy: 2, blur: 3, colour: 'rgba(7,16,74,0.35)' } });
      for (const a of [0, 90, 180, 270]) {
        const [x, y] = polar(c.cx, c.cy, c.R * 1.022, a);
        flat(ctx, ellipsePoly(x, y, c.R * 0.018, c.R * 0.018, 10), PAL.vermilion, { rim: 0.3, seed: a });
      }
    },
  },
};

const halo = (ctx, cx, cy, r) => {
  flat(ctx, ellipsePoly(cx, cy, r, r, 56), lighten(PAL.lemon, 0.55), { rim: 0, flat: true });
  flat(ctx, ring(cx, cy, r, r * 0.93, 56), PAL.lemon, { rim: 0.6, seed: 2 });
};

/** details of a cover or wheel picture. layer: 'back' (the light) or 'front' (what names it). g: { ox, oy, cell, w, h } or { cx, cy, R } */
export function paintDetails(ctx, puzzle, g, layer) {
  if (puzzle.type === 'wheel') {
    // the round pictures have their own rim, so no halo
    if (layer === 'front') WHEEL[puzzle.id]?.front?.(ctx, g);
    return;
  }
  // details never leave the sheet: a point outside is pulled back to its edge
  const X = (x) => (g.W ? Math.max(7, Math.min(g.W - 7, g.ox + x * g.cell)) : g.ox + x * g.cell);
  const Y = (y) => (g.H ? Math.max(7, Math.min(g.H - 7, g.oy + y * g.cell)) : g.oy + y * g.cell);
  const d = COVER[puzzle.id];
  if (layer === 'back') {
    const c = d?.center || [g.w / 2, g.h / 2];
    let r = (d?.radius || Math.hypot(g.w, g.h) * 0.46) * g.cell;
    // the halo stays whole inside the sheet
    if (g.W) r = Math.min(r, X(c[0]) - 6, g.W - X(c[0]) - 6, Y(c[1]) - 6, g.H - Y(c[1]) - 6);
    halo(ctx, X(c[0]), Y(c[1]), r);
    d?.back?.(ctx, g, X, Y);
  } else d?.front?.(ctx, g, X, Y);
}
export { mix };
