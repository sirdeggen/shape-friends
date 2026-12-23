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
  const X = (x) => g.ox + x * g.cell;
  const Y = (y) => g.oy + y * g.cell;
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
