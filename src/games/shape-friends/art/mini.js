// Little pictures for cards and dialogs: the wall, a folded wall, and a sheet in a box, drawn the same way as everything else.
import { PAL, makeCanvas, paintPolys, rectPoly, cutEdge, roundedPoly, darken, mix } from './paper.js';
import { CHAPTERS } from '../story.js';

const FIELDS = [PAL.lemon, PAL.sky, PAL.leaf, PAL.deep, PAL.deepMag, PAL.paper];

function sheet(ctx, x, y, w, h, colour, seed, shadow = true) {
  const polys = cutEdge([rectPoly(x, y, w, h)], { seed, unit: 30, step: 0.8, side: 0.02, corner: 0.01, over: 0 });
  paintPolys(ctx, polys, colour, { seed, rim: 1.2, shadow: shadow ? { dx: 1.5, dy: 3, blur: 4, colour: 'rgba(15,31,107,0.3)' } : null, strokes: 2, blotch: 0.4, speck: 0 });
}

/** the wall in miniature; opts.folded shows it put away, opts.filled how many bays are coloured */
export function miniWall(w, h, dpr, { folded = false, filled = 5, niche = false } = {}) {
  const cv = makeCanvas(w * dpr, h * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  const cols = 3;
  const rows = 2;
  const gw = (w - 8) / cols;
  const gh = (h - 8) / rows;
  let n = 0;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const i = r * cols + c;
      const isNiche = i === 4;
      const colour = isNiche ? PAL.deep : FIELDS[i > 4 ? 4 : i];
      sheet(ctx, 4 + c * gw + 2, 4 + r * gh + 2, gw - 4, gh - 4, isNiche && !niche ? PAL.deep : (n < filled || isNiche ? colour : PAL.paper), 10 + i);
      n += isNiche ? 0 : 1;
    }
  }
  if (folded) {
    // the wall folded away: a big paper flap lies over the lower right
    const polys = cutEdge([[[w * 0.3, h + 4], [w + 4, h * 0.25], [w + 4, h + 4]]], { seed: 77, unit: 30, step: 0.8, side: 0.01, corner: 0.01, over: 0 });
    paintPolys(ctx, polys, mix(PAL.paper, PAL.sky, 0.25), { seed: 5, rim: 1.2, shadow: { dx: -2, dy: -3, blur: 6, colour: 'rgba(15,31,107,0.35)' }, strokes: 2, blotch: 0.3, speck: 0 });
  }
  return cv;
}

/** a paper moon slice goes in or stays in the box */
export function miniSlice(w, h, dpr, { inside = true, fraction = 12 } = {}) {
  const cv = makeCanvas(w * dpr, h * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  const r = Math.min(w, h) * 0.38;
  const cx = inside ? w / 2 : w * 0.3;
  const cy = h / 2;
  const disc = [];
  for (let i = 0; i < 48; i += 1) disc.push([cx + Math.cos((i / 48) * Math.PI * 2) * r, cy + Math.sin((i / 48) * Math.PI * 2) * r]);
  if (inside) {
    paintPolys(ctx, [disc], PAL.lemon, { seed: 3, rim: 1.4, shadow: { dx: 2, dy: 4, blur: 5, colour: 'rgba(15,31,107,0.3)' }, strokes: 3, blotch: 0.4, speck: 0 });
    const a0 = -Math.PI / 2 - Math.PI / fraction;
    const wedge = [[cx, cy]];
    for (let i = 0; i <= 8; i += 1) wedge.push([cx + Math.cos(a0 + (i / 8) * ((Math.PI * 2) / fraction)) * r, cy + Math.sin(a0 + (i / 8) * ((Math.PI * 2) / fraction)) * r]);
    paintPolys(ctx, [wedge], PAL.vermilion, { seed: 4, rim: 1, shadow: null, strokes: 1, blotch: 0.2, speck: 0 });
  } else {
    const gap = [[cx, cy]];
    paintPolys(ctx, [disc], PAL.lemon, { seed: 3, rim: 1.4, shadow: { dx: 2, dy: 4, blur: 5, colour: 'rgba(15,31,107,0.3)' }, strokes: 3, blotch: 0.4, speck: 0 });
    // a cut gap in the cake, the slice waits in a box on the right
    const a0 = -Math.PI / 2 - Math.PI / fraction;
    for (let i = 0; i <= 8; i += 1) gap.push([cx + Math.cos(a0 + (i / 8) * ((Math.PI * 2) / fraction)) * r, cy + Math.sin(a0 + (i / 8) * ((Math.PI * 2) / fraction)) * r]);
    paintPolys(ctx, [gap], PAL.deep, { seed: 4, rim: 0, shadow: null, strokes: 0, blotch: 0, speck: 0, flat: true });
    const bx = w * 0.62;
    const box = roundedPoly([[bx, h * 0.5], [w - 6, h * 0.5], [w - 8, h - 8], [bx + 2, h - 8]], 3);
    paintPolys(ctx, [box], PAL.tangerine, { seed: 6, rim: 1, shadow: { dx: 1, dy: 3, blur: 4, colour: 'rgba(15,31,107,0.3)' }, strokes: 2, blotch: 0.3, speck: 0 });
    const wedge = [[bx + (w - bx) * 0.45, h * 0.52]];
    for (let i = 0; i <= 8; i += 1) wedge.push([bx + (w - bx) * 0.45 + Math.cos(a0 + (i / 8) * ((Math.PI * 2) / fraction) + 0.0) * r * 0.55, h * 0.52 + 0 + Math.sin(a0 + (i / 8) * ((Math.PI * 2) / fraction)) * r * 0.55 + r * 0.55]);
    paintPolys(ctx, [wedge], PAL.vermilion, { seed: 7, rim: 1, shadow: null, strokes: 1, blotch: 0.2, speck: 0 });
  }
  return cv;
}
export { CHAPTERS, darken };
