// A finished picture, drawn small: the pieces exactly as she placed them. Used on the sheets, the wall and the rest scene.
import * as E from '../engine.js';
import { pieceSprite, paintPolys, colourOf, makeCanvas, PAL } from './paper.js';
import { sectorPoly, span } from './sheet.js';
import { paintDetails } from './details.js';

/** draw puzzle `puzzle` with placements `p` into box {x, y, w, h} of ctx (css px) */
export function drawPicture(ctx, puzzle, p, box, dpr, { shadow = true, flat = null } = {}) {
  if (puzzle.type === 'wheel') {
    const R = Math.min(box.w, box.h) / 2 - 2;
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const pieces = [
      ...puzzle.given.map((g) => ({ k: 'sixth', len: g.len, start: g.start, ring: 'out' })),
      ...p.map((e) => {
        const def = puzzle.pool.find((q) => q.id === e.id);
        return { k: e.id, len: def.len, start: e.start, ring: def.ring || 'out' };
      }),
    ];
    for (const pc of pieces) {
      const [r0, r1] = span(pc, puzzle.rings);
      const poly = sectorPoly(cx, cy, R, r0, r1, pc.start * 30, (pc.start + pc.len) * 30, 4);
      paintPolys(ctx, [poly], flat || colourOf(pc.k), { seed: pc.start + 3, rim: Math.max(0.8, R * 0.012), shadow: null, strokes: 2, blotch: 0.4, speck: 0 });
    }
    if (!flat) paintDetails(ctx, puzzle, { cx, cy, R }, 'front');
    return;
  }
  const size = E.boardSize(puzzle);
  const cell = Math.max(6, Math.floor(Math.min(box.w / size.w, box.h / size.h)));
  const ox = box.x + (box.w - size.w * cell) / 2;
  const oy = box.y + (box.h - size.h * cell) / 2;
  const all = [...(puzzle.given || []), ...p];
  all.forEach(([k, o, dx, dy], i) => {
    const sp = pieceSprite(k, o, cell, dpr, flat ? { seed: i + 3, colour: flat } : { seed: i + 3, face: cell > 26 ? 'glad' : null });
    ctx.save();
    if (shadow) {
      ctx.shadowColor = 'rgba(15,31,107,0.3)';
      ctx.shadowBlur = 2;
      ctx.shadowOffsetY = 1.5;
    }
    ctx.drawImage(sp.canvas, ox + dx * cell - sp.pad, oy + dy * cell - sp.pad, sp.w, sp.h);
    ctx.restore();
  });
  if (!flat) paintDetails(ctx, puzzle, { ox, oy, cell, w: size.w, h: size.h }, 'front');
}

/** a canvas with the picture on it */
export function pictureCanvas(puzzle, p, w, h, dpr) {
  const cv = makeCanvas(w * dpr, h * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  drawPicture(ctx, puzzle, p, { x: 0, y: 0, w, h }, dpr);
  cv.style.cssText = `width:${w}px;height:${h}px`;
  return cv;
}
export { PAL };

/** a picture not yet made: the cut-paper silhouette of what the pieces will make, in one flat colour and without faces */
export function silhouetteCanvas(puzzle, w, h, dpr, colour) {
  const cv = makeCanvas(w * dpr, h * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  drawPicture(ctx, puzzle, puzzle.solution, { x: 0, y: 0, w, h }, dpr, { flat: colour });
  cv.style.cssText = `width:${w}px;height:${h}px`;
  return cv;
}
