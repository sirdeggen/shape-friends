// The white sheet of paper with a hole cut in it, and the dark base under the hole. Also the round sheet
// and the wedges of the moon, window and cake.
import * as L from '../lattice.js';
import { PAL, makeCanvas, paintPolys, cutEdge, rectPoly, tracePolys, grain, mulberry, mix, lighten, darken, alpha, ellipsePoly } from './paper.js';

function pins(ctx, w, h) {
  for (const [x, y] of [[16, 16], [w - 16, 16], [16, h - 16], [w - 16, h - 16]]) {
    ctx.save();
    ctx.shadowColor = 'rgba(15,31,107,0.4)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetX = 1.5;
    ctx.shadowOffsetY = 2.5;
    ctx.fillStyle = PAL.vermilion;
    ctx.beginPath();
    ctx.arc(x, y, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(x - 2, y - 2, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paperSheet(ctx, w, h, seed) {
  const polys = cutEdge([rectPoly(2, 2, w - 4, h - 4)], { seed, unit: 50, step: 0.8, side: 0.012, corner: 0.01, over: 0 });
  paintPolys(ctx, polys, PAL.paper, { seed, rim: 0, shadow: null, strokes: 5, blotch: 0.5, speck: 0, flat: true });
  ctx.save();
  tracePolys(ctx, polys);
  ctx.clip();
  const t = grain();
  ctx.fillStyle = ctx.createPattern(t.fibre, 'repeat');
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(w * 0.2, h * 0.1, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
  g.addColorStop(0, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(120,110,90,0.06)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** hole outline loops of a set of chips, in px, with a very small scissor cut */
export function holeLoops(chips, cell, ox, oy, seed = 3) {
  const unit = cell / 2;
  const loops = L.outline(chips).map((loop) => loop.map(([x, y]) => [ox + x * unit, oy + y * unit]));
  return cutEdge(loops, { seed, unit: cell, step: 0.5, side: 0.008, corner: 0.006, over: 0.01 });
}

/**
 * The stencil for a cover puzzle. Returns { sheet, base } canvases of size w x h (px).
 * hole: Set/array of board chips; (ox, oy) is where cell (0,0) sits inside the sheet.
 */
export function paintStencil({ w, h, dpr, cell, ox, oy, chips, guides = null, seed = 5 }) {
  const sheet = makeCanvas(w * dpr, h * dpr);
  const base = makeCanvas(w * dpr, h * dpr);
  const sx = sheet.getContext('2d');
  sx.scale(dpr, dpr);
  paperSheet(sx, w, h, seed);
  const hole = holeLoops(chips, cell, ox, oy, seed + 1);
  sx.save();
  sx.globalCompositeOperation = 'destination-out';
  tracePolys(sx, hole);
  sx.fill();
  sx.globalCompositeOperation = 'source-atop';
  sx.lineJoin = 'round';
  tracePolys(sx, hole);
  sx.strokeStyle = 'rgba(15,31,107,0.38)';
  sx.lineWidth = 5;
  sx.stroke();
  sx.strokeStyle = 'rgba(15,31,107,0.22)';
  sx.lineWidth = 9;
  sx.stroke();
  sx.restore();
  sx.save();
  sx.translate(1.2, 1.2);
  sx.globalCompositeOperation = 'destination-over';
  sx.restore();
  pins(sx, w, h);

  const bx = base.getContext('2d');
  bx.scale(dpr, dpr);
  paintPolys(bx, hole, PAL.deep, { seed: seed + 2, rim: 0, shadow: null, flat: true, strokes: 14, blotch: 1, speck: 0 });
  bx.save();
  tracePolys(bx, hole);
  bx.clip();
  bx.strokeStyle = 'rgba(255,255,255,0.09)';
  bx.lineWidth = 1;
  const board = new Set(chips);
  void board;
  for (let x = 0; x <= 12; x += 1) {
    bx.beginPath();
    bx.moveTo(ox + x * cell, oy - cell);
    bx.lineTo(ox + x * cell, oy + 14 * cell);
    bx.stroke();
  }
  for (let y = 0; y <= 14; y += 1) {
    bx.beginPath();
    bx.moveTo(ox - cell, oy + y * cell);
    bx.lineTo(ox + 12 * cell, oy + y * cell);
    bx.stroke();
  }
  if (guides) {
    bx.setLineDash([cell * 0.12, cell * 0.1]);
    bx.strokeStyle = 'rgba(251,248,240,0.5)';
    bx.lineWidth = Math.max(1.5, cell * 0.03);
    for (const loops of guides) {
      tracePolys(bx, loops.map((loop) => loop.map(([x, y]) => [ox + (x * cell) / 2, oy + (y * cell) / 2])));
      bx.stroke();
    }
  }
  bx.restore();
  return { sheet, base };
}

/** a full white sheet for mirror puzzles, with the crease down the middle at x = axis cells */
export function paintMirrorSheet({ w, h, dpr, cell, ox, oy, axis, rows, seed = 7 }) {
  const sheet = makeCanvas(w * dpr, h * dpr);
  const sx = sheet.getContext('2d');
  sx.scale(dpr, dpr);
  paperSheet(sx, w, h, seed);
  const cx = ox + axis * cell;
  const g = sx.createLinearGradient(cx - 14, 0, cx + 14, 0);
  g.addColorStop(0, 'rgba(15,31,107,0)');
  g.addColorStop(0.5, 'rgba(15,31,107,0.09)');
  g.addColorStop(1, 'rgba(15,31,107,0)');
  sx.fillStyle = g;
  sx.fillRect(cx - 14, oy - cell * 0.6, 28, rows * cell + cell * 1.2);
  sx.setLineDash([5, 6]);
  sx.strokeStyle = 'rgba(60,60,90,0.55)';
  sx.lineWidth = 1.6;
  sx.beginPath();
  sx.moveTo(cx, oy - cell * 0.6);
  sx.lineTo(cx, oy + rows * cell + cell * 0.6);
  sx.stroke();
  pins(sx, w, h);
  return { sheet };
}

/** the mirror print that a fold leaves: dashed outlines of the right half */
export function paintPrint({ w, h, dpr, cell, ox, oy, chips }) {
  const cv = makeCanvas(w * dpr, h * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  const loops = holeLoops(chips, cell, ox, oy, 9);
  ctx.setLineDash([cell * 0.14, cell * 0.1]);
  ctx.lineJoin = 'round';
  tracePolys(ctx, loops);
  ctx.fillStyle = 'rgba(31,63,191,0.07)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(31,63,191,0.6)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  return cv;
}

// ---- the round things ----
export const RING_SPLIT = 0.55;

/** radial span of a wedge as fractions of the outer radius */
export function span(piece, rings) {
  if (rings === 1) return [0, 1];
  if (piece.ring === 'in') return [0, RING_SPLIT];
  if (piece.ring === 'out') return [RING_SPLIT, 1];
  return [0, 1];
}

/** angle measured clockwise from the top: point on the circle */
export const polar = (cx, cy, r, deg) => [cx + Math.sin((deg * Math.PI) / 180) * r, cy - Math.cos((deg * Math.PI) / 180) * r];

export function sectorPoly(cx, cy, R, r0, r1, a0, a1, step = 3) {
  const pts = [];
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step));
  for (let i = 0; i <= n; i += 1) pts.push(polar(cx, cy, R * r1, a0 + ((a1 - a0) * i) / n));
  if (r0 <= 0.001) pts.push([cx, cy]);
  else for (let i = n; i >= 0; i -= 1) pts.push(polar(cx, cy, R * r0, a0 + ((a1 - a0) * i) / n));
  return pts;
}

/**
 * A wedge sprite for `len` twelfths starting at the top. Returns { canvas, ax, ay, w, h, centroid: {x, y} } where
 * (ax, ay) is the centre of the disc inside the sprite: rotate about it to place the wedge at any sector.
 */
export function wedgeSprite({ len, r0, r1, R, colour, label, dpr, seed = 1, plain = false, word = '' }) {
  const pad = 10;
  const a0 = 0;
  const a1 = len * 30;
  const cx0 = 0;
  const cy0 = 0;
  const poly0 = sectorPoly(cx0, cy0, R, r0, r1, a0, a1, 2);
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of poly0) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  // the box must also hold the wedge after any quarter turn about the centre, so rotation never clips it
  const w = x1 - x0 + pad * 2;
  const h = y1 - y0 + pad * 2;
  const cv = makeCanvas(w * dpr, h * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.translate(pad - x0, pad - y0);
  const polys = cutEdge([poly0], { seed, unit: R / 2, step: 0.4, side: 0.006, corner: 0.004, over: 0 });
  paintPolys(ctx, polys, colour, { seed, rim: Math.max(1.4, R * 0.012), strokes: 6, blotch: 0.8, speck: 2, back: false });
  const mid = (a0 + a1) / 2;
  const rc = R * (r0 + (r1 - r0) * (len > 4 || r0 === 0 ? 0.62 : 0.55));
  const [lx, ly] = polar(cx0, cy0, rc, mid);
  if (label) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate((mid * Math.PI) / 180);
    ctx.fillStyle = [PAL.lemon, PAL.sky, PAL.rose].includes(colour) ? PAL.ink : PAL.paper;
    ctx.font = `${Math.max(13, Math.min(R * 0.17, len === 1 ? R * 0.11 : R * 0.2))}px "Bowlby One", Andika, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (len === 1 && r1 - r0 < 0.6) ctx.font = `${Math.max(11, R * 0.085)}px "Bowlby One", Andika, sans-serif`;
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }
  void plain;
  return { canvas: cv, ax: pad - x0, ay: pad - y0, w, h, rc, mid, poly: poly0, word };
}

/** the round sheet: a white paper with a circular hole, and its dark base with spokes */
export function paintWheelSheet({ w, h, dpr, cx, cy, R, rings, seed = 11 }) {
  const sheet = makeCanvas(w * dpr, h * dpr);
  const base = makeCanvas(w * dpr, h * dpr);
  const sx = sheet.getContext('2d');
  sx.scale(dpr, dpr);
  paperSheet(sx, w, h, seed);
  const hole = cutEdge([ellipsePoly(cx, cy, R, R, 96)], { seed, unit: R, step: 0.1, side: 0.004, corner: 0.002, over: 0 });
  sx.save();
  sx.globalCompositeOperation = 'destination-out';
  tracePolys(sx, hole);
  sx.fill();
  sx.globalCompositeOperation = 'source-atop';
  tracePolys(sx, hole);
  sx.strokeStyle = 'rgba(15,31,107,0.38)';
  sx.lineWidth = 5;
  sx.stroke();
  sx.strokeStyle = 'rgba(15,31,107,0.22)';
  sx.lineWidth = 9;
  sx.stroke();
  sx.restore();
  pins(sx, w, h);
  const bx = base.getContext('2d');
  bx.scale(dpr, dpr);
  paintPolys(bx, hole, PAL.deep, { seed: seed + 2, rim: 0, shadow: null, flat: true, strokes: 12, blotch: 1, speck: 0 });
  bx.save();
  tracePolys(bx, hole);
  bx.clip();
  bx.strokeStyle = 'rgba(255,255,255,0.12)';
  bx.lineWidth = 1.2;
  for (let i = 0; i < 12; i += 1) {
    const [x, y] = polar(cx, cy, R, i * 30);
    bx.beginPath();
    bx.moveTo(cx, cy);
    bx.lineTo(x, y);
    bx.stroke();
  }
  if (rings === 2) {
    bx.beginPath();
    bx.arc(cx, cy, R * RING_SPLIT, 0, Math.PI * 2);
    bx.stroke();
  }
  bx.restore();
  return { sheet, base };
}
export { mulberry, mix, lighten, darken, alpha };
