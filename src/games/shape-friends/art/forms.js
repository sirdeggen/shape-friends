// Matisse forms: big scissor-cut shapes (seaweed, leaf, coral, wave, star, clover, sun, cloud, hill).
// Each function returns polygons (px) with its top-left at about (0, 0); place them with moved().
import { mulberry, smoothPoly, ellipsePoly, capsulePoly, roundedPoly, rectPoly, cutEdge } from './paper.js';

const jitter = (polys, seed, unit = 60) => cutEdge(polys, { seed, unit, step: 0.4, side: 0.012, corner: 0.006, over: 0 });

/** a tall lobed frond, base at the bottom centre */
export function seaweed(seed, w, h) {
  const rand = mulberry(seed);
  const n = 7 + Math.floor(rand() * 5);
  const left = [];
  const right = [];
  for (let i = 0; i < n; i += 1) {
    const t = i / n;
    const taper = 0.38 + 0.62 * Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.9));
    const y = h * (t + 0.5 / n);
    const sway = Math.sin(t * 3.1 + seed) * w * 0.12;
    const lw = (w / 2) * taper * (0.62 + rand() * 0.38);
    const rw = (w / 2) * taper * (0.62 + rand() * 0.38);
    left.push([w / 2 + sway - lw, y]);
    left.push([w / 2 + sway - lw * 0.28, y + (h / n) * 0.5]);
    right.push([w / 2 + sway + rw, y + (h / n) * 0.25]);
    right.push([w / 2 + sway + rw * 0.3, y + (h / n) * 0.75]);
  }
  const pts = [[w / 2, 0], ...left, [w / 2 - w * 0.06, h], [w / 2 + w * 0.06, h], ...right.reverse()];
  return jitter([smoothPoly(pts, 7, true)], seed, w);
}

/** a leaf with a notch at the base and rounded side lobes */
export function leafForm(seed, w, h) {
  const rand = mulberry(seed);
  const lobes = 2 + Math.floor(rand() * 2);
  const half = w / 2;
  const right = [];
  const left = [];
  for (let i = 0; i < lobes; i += 1) {
    const t = (i + 0.7) / (lobes + 0.4);
    const y = h * (0.12 + t * 0.7);
    const body = Math.sin(Math.PI * (0.12 + t * 0.72)) ** 0.8;
    const r1 = half * (0.8 + rand() * 0.2) * body;
    const r2 = half * (0.8 + rand() * 0.2) * body;
    right.push([half + r1, y], [half + r1 * 0.6, y + (h / (lobes + 1)) * 0.42]);
    left.push([half - r2 * 0.6, y + (h / (lobes + 1)) * 0.42], [half - r2, y]);
  }
  const pts = [[half, 0], [half + half * 0.35, h * 0.08], ...right, [half + w * 0.1, h * 0.98], [half, h * 0.86], [half - w * 0.1, h * 0.98], ...left.reverse(), [half - half * 0.35, h * 0.08]];
  return jitter([smoothPoly(pts, 7, true)], seed, w);
}

/** coral: a trunk with round-tipped arms */
export function coralForm(seed, w, h) {
  const rand = mulberry(seed);
  const arms = 5 + Math.floor(rand() * 4);
  const polys = [capsulePoly(w / 2, h, w / 2, h * 0.55, w * 0.2)];
  for (let i = 0; i < arms; i += 1) {
    const a = -Math.PI / 2 + ((i / (arms - 1)) - 0.5) * 2.1 + (rand() - 0.5) * 0.2;
    const len = h * (0.35 + rand() * 0.5);
    const bx = w / 2 + (rand() - 0.5) * w * 0.1;
    const by = h * (0.62 + rand() * 0.2);
    polys.push(capsulePoly(bx, by, bx + Math.cos(a) * len * 0.9, by + Math.sin(a) * len, w * (0.11 + rand() * 0.06)));
  }
  return jitter(polys, seed, w);
}

/** a band whose top edge is a chain of half circles of varying size, flat at the bottom (y = h) */
export function waveBand(seed, w, h, count = 7) {
  const rand = mulberry(seed);
  const raw = Array.from({ length: count }, () => 0.6 + rand() * 0.8);
  const sum = raw.reduce((a, b) => a + b, 0);
  const pts = [[0, h]];
  let x = 0;
  const base = h * 0.45;
  for (const r of raw) {
    const dx = (r / sum) * w;
    const rx = dx / 2;
    const ry = Math.min(rx * 0.95, h * 0.55);
    for (let k = 0; k <= 12; k += 1) {
      const a = Math.PI + (k / 12) * Math.PI;
      pts.push([x + rx + Math.cos(a) * rx, base + Math.sin(a) * ry]);
    }
    x += dx;
  }
  pts.push([w, h]);
  return jitter([pts], seed, 50);
}

/** an irregular star with concave arcs between its points */
export function starForm(seed, r) {
  const rand = mulberry(seed);
  const n = 7 + Math.floor(rand() * 5);
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const a0 = ((i + (rand() - 0.5) * 0.3) / n) * Math.PI * 2;
    const a1 = (((i + 0.5)) / n) * Math.PI * 2;
    const tip = r * (0.75 + rand() * 0.25);
    pts.push([r + Math.cos(a0) * tip, r + Math.sin(a0) * tip]);
    for (const k of [0.25, 0.5, 0.75]) {
      const a = a0 + (a1 - a0) * k * 2;
      const q = Math.sin(k * Math.PI) ;
      const rr = r * (0.52 - 0.1 * q + (rand() - 0.5) * 0.04) + tip * 0;
      pts.push([r + Math.cos(a) * rr, r + Math.sin(a) * rr]);
    }
  }
  return jitter([pts], seed, r);
}

/** four overlapping circles with a notch */
export function cloverForm(seed, r) {
  const rand = mulberry(seed);
  const c = r * 0.52;
  const rr = r * 0.5;
  const polys = [
    ellipsePoly(r - c * 0.7, r - c * 0.7, rr, rr * (0.92 + rand() * 0.12)),
    ellipsePoly(r + c * 0.7, r - c * 0.7, rr * (0.92 + rand() * 0.12), rr),
    ellipsePoly(r - c * 0.7, r + c * 0.7, rr, rr * (0.9 + rand() * 0.12)),
    ellipsePoly(r + c * 0.7, r + c * 0.7, rr * (0.9 + rand() * 0.12), rr),
    ellipsePoly(r, r, rr * 0.9, rr * 0.9),
  ];
  return jitter(polys, seed, r);
}

/** a disc with triangular rays of different lengths; centre at (R, R) with R the full radius */
export function sunForm(seed, disc, rays = 14) {
  const rand = mulberry(seed);
  const R = disc * 1.75;
  const pts = [];
  const spin = rand() * 0.3;
  for (let i = 0; i < rays; i += 1) {
    const a = (i / rays) * Math.PI * 2 + spin;
    const half = (Math.PI / rays) * 0.62;
    const tip = disc * (1.3 + rand() * 0.45);
    pts.push([R + Math.cos(a - half) * disc, R + Math.sin(a - half) * disc]);
    pts.push([R + Math.cos(a) * tip, R + Math.sin(a) * tip]);
    pts.push([R + Math.cos(a + half) * disc, R + Math.sin(a + half) * disc]);
    // a few points along the disc between rays
    const next = ((i + 1) / rays) * Math.PI * 2 + spin;
    for (const k of [0.33, 0.66]) {
      const b = a + half + (next - half - (a + half)) * k;
      pts.push([R + Math.cos(b) * disc, R + Math.sin(b) * disc]);
    }
  }
  return { polys: jitter([pts], seed, disc), R };
}

/** a soft chain of circles for a cloud, size w x h */
export function cloudForm(seed, w, h) {
  const rand = mulberry(seed);
  const n = 4 + Math.floor(rand() * 2);
  const polys = [];
  for (let i = 0; i < n; i += 1) {
    const t = i / (n - 1);
    const r = h * (0.32 + 0.22 * Math.sin(Math.PI * t) + rand() * 0.1);
    polys.push(ellipsePoly(w * (0.14 + 0.72 * t), h - r * 0.95, r, r * (0.92 + rand() * 0.1)));
  }
  polys.push(rectPoly(w * 0.14, h * 0.62, w * 0.72, h * 0.36));
  return jitter(polys, seed, h);
}

/** a hill: a smooth cut curve from the left to the right edge, filled down to y = h */
export function hillForm(seed, w, h, bumps = 3, base = 0.35) {
  const rand = mulberry(seed);
  const pts = [[-20, h + 20]];
  const n = bumps * 2 + 1;
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const peak = i % 2 === 1 ? 0.15 + rand() * 0.35 : 0.5 + rand() * 0.45;
    pts.push([t * w, h * (base * (0.4 + peak))]);
  }
  pts.push([w + 20, h + 20]);
  const top = smoothPoly(pts.slice(1, -1), 10, false, 0.5);
  return jitter([[[-20, h + 20], ...top, [w + 20, h + 20]]], seed, 60);
}

/** a house block with a roof of paper: plain geometry for the streets */
export function blockForm(seed, w, h, roof = 0) {
  const pts = roof ? [[0, roof], [w / 2, 0], [w, roof], [w, h], [0, h]] : [[0, 0], [w, 0], [w, h], [0, h]];
  return jitter([pts], seed, 40);
}

export function arch(seed, w, h) {
  const pts = [[0, h]];
  for (let k = 0; k <= 24; k += 1) {
    const a = Math.PI + (k / 24) * Math.PI;
    pts.push([w / 2 + Math.cos(a) * (w / 2), w / 2 + Math.sin(a) * (w / 2)]);
  }
  pts.push([w, h]);
  pts.push([w * 0.78, h]);
  for (let k = 24; k >= 0; k -= 1) {
    const a = Math.PI + (k / 24) * Math.PI;
    pts.push([w / 2 + Math.cos(a) * (w * 0.28), w / 2 + Math.sin(a) * (w * 0.28)]);
  }
  pts.push([w * 0.22, h]);
  return jitter([pts], seed, 40);
}

export function blob(seed, w, h, n = 8) {
  const rand = mulberry(seed);
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const rr = 0.78 + rand() * 0.22;
    pts.push([w / 2 + Math.cos(a) * (w / 2) * rr, h / 2 + Math.sin(a) * (h / 2) * rr]);
  }
  return jitter([smoothPoly(pts, 8, true)], seed, 40);
}

export function paperBit(seed, s) {
  const rand = mulberry(seed);
  const n = 3 + Math.floor(rand() * 3);
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + rand() * 0.6;
    pts.push([s + Math.cos(a) * s * (0.6 + rand() * 0.4), s + Math.sin(a) * s * (0.6 + rand() * 0.4)]);
  }
  return [pts];
}

export { roundedPoly };
