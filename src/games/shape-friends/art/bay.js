// One bay of the Festival Wall: a coloured field of paper with four white sheets on it, each holding the picture
// she made (exactly as she placed the pieces) or plain white paper with a faint crease.
import * as E from '../engine.js';
import { PAL, makeCanvas, paintPolys, cutEdge, rectPoly, mix, mulberry } from './paper.js';
import { drawPicture } from './thumb.js';
import { CHAPTERS } from '../story.js';

export const BAY_FIELD = { 1: PAL.lemon, 2: PAL.sky, 3: PAL.leaf, 4: PAL.deep, 5: PAL.deepMag };

export function bayLayout(w, h) {
  const m = Math.min(w, h) * 0.06;
  const g = Math.min(w, h) * 0.05;
  const pw = (w - 2 * m - g) / 2;
  const ph = (h - 2 * m - g) / 2;
  return [0, 1, 2, 3].map((i) => ({ x: m + (i % 2) * (pw + g), y: m + Math.floor(i / 2) * (ph + g), w: pw, h: ph }));
}

export function paintBay(ch, w, h, dpr, solved, { seed = 1 } = {}) {
  const cv = makeCanvas(w * dpr, h * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  const field = BAY_FIELD[ch];
  paintPolys(ctx, cutEdge([rectPoly(1, 1, w - 2, h - 2)], { seed: seed + ch, unit: 60, step: 0.8, side: 0.01, corner: 0.006, over: 0 }), field, { seed: seed + ch, rim: 1.5, shadow: { dx: 3, dy: 6, blur: 8, colour: 'rgba(7,16,74,0.4)' }, strokes: 8, blotch: 1, speck: 2 });
  const rects = bayLayout(w, h);
  CHAPTERS[ch - 1].puzzles.forEach((id, i) => {
    const r = rects[i];
    paintPolys(ctx, cutEdge([rectPoly(r.x, r.y, r.w, r.h)], { seed: i + 4, unit: 40, step: 0.8, side: 0.012, corner: 0.008, over: 0 }), PAL.paper, { seed: i + 9, rim: 1, shadow: { dx: 2, dy: 4, blur: 5, colour: 'rgba(7,16,74,0.35)' }, strokes: 2, blotch: 0.3, speck: 0 });
    if (solved[id]) {
      drawPicture(ctx, E.byId.get(id), solved[id].p, { x: r.x + r.w * 0.08, y: r.y + r.h * 0.08, w: r.w * 0.84, h: r.h * 0.84 }, dpr);
    } else {
      // a faint pencil crease and nothing else
      const rand = mulberry(i + 21);
      ctx.strokeStyle = 'rgba(100,100,130,0.18)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(r.x + r.w * 0.5 + (rand() - 0.5) * 6, r.y + 6);
      ctx.lineTo(r.x + r.w * 0.5 + (rand() - 0.5) * 6, r.y + r.h - 6);
      ctx.stroke();
    }
  });
  cv.style.cssText = `width:${w}px;height:${h}px;display:block`;
  return cv;
}
export { mix };
