// The white sheet of paper with a hole cut in it, and the dark base under the hole. Also the round sheet
// and the wedges of the moon, window and cake.
import * as L from '../lattice.js';
import * as F from './forms.js';
import { PAL, makeCanvas, paintPolys, cutEdge, rectPoly, tracePolys, grain, mulberry, mix, lighten, darken, alpha, ellipsePoly } from './paper.js';

const HOLE = '#34489F';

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

/** the sheet is printed with a few big pale cut-paper shapes in the colours of the chapter, so the margins around the hole are not bare */
function printMotif(ctx, w, h, seed, tones) {
  if (!tones) return;
  const u = Math.min(w, h);
  const put = (polys, colour, a) => {
    ctx.save();
    ctx.fillStyle = alpha(colour, a);
    tracePolys(ctx, polys);
    ctx.fill();
    ctx.restore();
  };
  const at = (polys, x, y) => polys.map((p) => p.map(([px, py]) => [px + x, py + y]));
  put([ellipsePoly(w * 0.1, h * 0.09, u * 0.2, u * 0.2, 48)], tones[0], 0.2);
  put([ellipsePoly(w * 0.1, h * 0.09, u * 0.12, u * 0.12, 48)], tones[0], 0.18);
  const leaf = F.leafForm(seed + 3, u * 0.3, u * 0.36);
  put(at(leaf, w * 0.72, h * 0.7), tones[1], 0.2);
  const star = F.starForm(seed + 5, u * 0.07);
  put(at(star, w * 0.9, h * 0.08), tones[1], 0.24);
  const r = mulberry(seed + 9);
  for (let i = 0; i < 7; i += 1) put([ellipsePoly(w * (0.06 + i * 0.045), h * 0.93 - (i % 2) * u * 0.02, u * 0.016, u * 0.016, 12)], tones[(i + 1) % 2], 0.28 + r() * 0.05);
}

function paperSheet(ctx, w, h, seed, tones = null) {
  const polys = cutEdge([rectPoly(2, 2, w - 4, h - 4)], { seed, unit: 50, step: 0.8, side: 0.012, corner: 0.01, over: 0 });
  paintPolys(ctx, polys, PAL.paper, { seed, rim: 0, shadow: null, strokes: 5, blotch: 0.5, speck: 0, flat: true });
  ctx.save();
  tracePolys(ctx, polys);
  ctx.clip();
  const t = grain();
  ctx.fillStyle = ctx.createPattern(t.fibre, 'repeat');
  ctx.fillRect(0, 0, w, h);
  printMotif(ctx, w, h, seed, tones);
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
export function paintStencil({ w, h, dpr, cell, ox, oy, chips, guides = null, seed = 5, tones = null }) {
  const sheet = makeCanvas(w * dpr, h * dpr);
  const base = makeCanvas(w * dpr, h * dpr);
  const sx = sheet.getContext('2d');
  sx.scale(dpr, dpr);
  paperSheet(sx, w, h, seed, tones);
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
  // the hole shows a mid-tone shadow of the chapter's ink (not a dark slab): flat paper, a soft inner shadow under its top-left lip
  paintPolys(bx, hole, HOLE, { seed: seed + 2, rim: 0, shadow: null, flat: true, strokes: 0, blotch: 0.5, speck: 0 });
  bx.save();
  tracePolys(bx, hole);
  bx.clip();
  bx.translate(5, 6);
  tracePolys(bx, hole);
  bx.translate(-5, -6);
  bx.lineJoin = 'round';
  bx.strokeStyle = 'rgba(8,18,80,0.45)';
  bx.lineWidth = 10;
  bx.stroke();
  bx.restore();
  bx.save();
  tracePolys(bx, hole);
  bx.clip();
  bx.strokeStyle = 'rgba(255,255,255,0.1)';
  bx.lineWidth = 1;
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
export function paintMirrorSheet({ w, h, dpr, cell, ox, oy, axis, rows, seed = 7, tones = null }) {
  const sheet = makeCanvas(w * dpr, h * dpr);
  const sx = sheet.getContext('2d');
  sx.scale(dpr, dpr);
  paperSheet(sx, w, h, seed, tones);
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
export function wedgeSprite({ len, r0, r1, R, colour, label, dpr, seed = 1, word = '' }) {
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
  // the face sits nearer the middle than the name tag, which is at the rim
  const rc = R * (r0 + (r1 - r0) * (r0 === 0 ? (r1 < 1 ? 0.36 : 0.62) : len > 4 ? 0.5 : 0.4));
  const [lx, ly] = polar(cx0, cy0, rc, mid);
  if (label) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate((mid * Math.PI) / 180);
    ctx.fillStyle = [PAL.lemon, PAL.sky, PAL.rose].includes(colour) ? PAL.ink : PAL.paper;
    ctx.font = `${Math.max(15, Math.min(R * 0.17, len === 1 ? R * 0.11 : R * 0.2))}px "Bowlby One", Andika, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (len === 1 && r1 - r0 < 0.6) ctx.font = `${Math.max(15, R * 0.085)}px "Bowlby One", Andika, sans-serif`;
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }
  return { canvas: cv, ax: pad - x0, ay: pad - y0, w, h, rc, mid, poly: poly0, word, r0, r1 };
}

/**
 * The face of a slice, on a canvas of its own: it is laid over the slice and turned back by the slice's turn, so it is always upright.
 * mood: 'sleepy' (in the tray), 'open' (in the window), 'glad' (the picture is done). e is the eye radius in px.
 */
export function wedgeFace(e, mood, dpr) {
  const w = e * 6;
  const h = e * 5;
  const cv = makeCanvas(w * dpr, h * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.translate(w / 2, h * 0.4);
  const gap = e * 1.7;
  ctx.lineCap = 'round';
  for (const sx of [-1, 1]) {
    if (mood === 'sleepy') {
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = Math.max(1, e * 0.3);
      ctx.beginPath();
      ctx.arc(sx * gap, -e * 0.3, e * 0.8, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
    } else {
      ctx.fillStyle = PAL.paper;
      ctx.beginPath();
      ctx.arc(sx * gap, 0, e, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.arc(sx * gap, e * 0.05, e * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PAL.paper;
      ctx.beginPath();
      ctx.arc(sx * gap - e * 0.18, -e * 0.2, e * 0.17, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = Math.max(1, e * 0.32);
  ctx.beginPath();
  if (mood === 'glad') ctx.arc(0, e * 0.9, e * 1.3, Math.PI * 0.08, Math.PI * 0.92);
  else if (mood === 'sleepy') ctx.arc(0, e * 1.0, e * 0.7, Math.PI * 0.2, Math.PI * 0.8); // a tiny smile: a loose slice is resting, not sad
  else ctx.arc(0, e * 1.1, e * 0.95, Math.PI * 0.12, Math.PI * 0.88);
  ctx.stroke();
  if (mood === 'glad') {
    ctx.fillStyle = 'rgba(247,184,212,0.85)';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sx * e * 3, e * 1.3, e * 0.6, e * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  cv.style.cssText = `width:${w}px;height:${h}px`;
  return cv;
}

/** the round sheet: a white paper with a circular hole, and its dark base with spokes */
export function paintWheelSheet({ w, h, dpr, cx, cy, R, rings, seed = 11, tones = null }) {
  const sheet = makeCanvas(w * dpr, h * dpr);
  const base = makeCanvas(w * dpr, h * dpr);
  const sx = sheet.getContext('2d');
  sx.scale(dpr, dpr);
  paperSheet(sx, w, h, seed, tones);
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
  paintPolys(bx, hole, HOLE, { seed: seed + 2, rim: 0, shadow: null, flat: true, strokes: 0, blotch: 0.5, speck: 0 });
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
