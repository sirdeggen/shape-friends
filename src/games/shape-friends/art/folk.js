// The folk of Shape Town, cut from paper. Every part is its own sheet (own shadow, own rim), so the overlaps
// show real layers. Units: a figure is about 100 tall, feet at y = 0, x = 0 in the middle, y grows downward.
import { PAL, paintPolys, makeCanvas, ellipsePoly, capsulePoly, roundedPoly, smoothPoly, cutEdge, rotated, moved, mix, darken, piecePolys, incentre } from './paper.js';
import { CAST, SKIN } from '../../../cast.js';

const SPAN = { x0: -66, x1: 66, y0: -128, y1: 8 };
// in this game's own gouache Audrey's golden blonde is a clearer, warmer gold; skin a touch more peach, so the face is not a pale mask
const AUDREY_HAIR = mix(CAST.audrey.hair, PAL.lemon, 0.42);
const AUDREY_SKIN = mix(SKIN, PAL.tangerine, 0.1);

class Pen {
  constructor(ctx, s, ox, oy, seed) {
    this.ctx = ctx;
    this.s = s;
    this.ox = ox;
    this.oy = oy;
    this.seed = seed;
    this.n = 0;
    this.tilt = 0;
    this.pivot = [0, 0];
  }

  px(polys) {
    let q = polys;
    if (this.tilt) q = rotated(polys, this.tilt, this.pivot[0], this.pivot[1]);
    return q.map((p) => p.map(([x, y]) => [this.ox + x * this.s, this.oy + y * this.s]));
  }

  /** paint one sheet of paper */
  part(polys, colour, { rim = 0.7, shadow = true, back = false, cut = true, strokes = null, lift = 1 } = {}) {
    this.n += 1;
    let p = polys;
    if (cut) p = cutEdge(polys, { seed: this.seed * 31 + this.n, unit: 14, step: 0.5, side: 0.012, corner: 0.006, over: 0 });
    paintPolys(this.ctx, this.px(p), colour, {
      seed: this.seed + this.n,
      rim: Math.max(0.8, rim * this.s),
      shadow: shadow ? { dx: 1.1 * this.s, dy: 1.9 * this.s, blur: 2.2 * this.s, colour: 'rgba(15,31,107,0.32)' } : null,
      back,
      strokes: strokes ?? 4,
      blotch: 0.6,
      speck: 1,
      lift,
    });
  }

  dot(x, y, r, colour, o = {}) {
    this.part([ellipsePoly(x, y, r, r, 20)], colour, { rim: 0.2, shadow: false, cut: false, ...o });
  }

  ink(polys, colour = PAL.ink) {
    paintFlat(this.ctx, this.px(polys), colour);
  }

  line(pts, w, colour = PAL.ink) {
    const c = this.ctx;
    c.save();
    c.strokeStyle = colour;
    c.lineWidth = w * this.s;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    const q = this.px([pts])[0];
    c.moveTo(q[0][0], q[0][1]);
    for (let i = 1; i < q.length; i += 1) c.lineTo(q[i][0], q[i][1]);
    c.stroke();
    c.restore();
  }
}

function paintFlat(ctx, polys, colour) {
  ctx.save();
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (const poly of polys) {
    ctx.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i += 1) ctx.lineTo(poly[i][0], poly[i][1]);
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}

const strip = (x1, y1, x2, y2, w) => capsulePoly(x1, y1, x2, y2, w, 6);
const arcPts = (cx, cy, r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(a0 + ((a1 - a0) * i) / n) * r, cy + Math.sin(a0 + ((a1 - a0) * i) / n) * r]);

/** an arm as two strips; angles from straight down, positive outward; side -1 left, +1 right */
function arm(pen, sx, sy, side, a1, a2, len1, len2, w, colour, handColour = colour, handR = 4.2, extra = null) {
  const d1 = (a1 * Math.PI) / 180;
  const ex = sx + side * Math.sin(d1) * len1;
  const ey = sy + Math.cos(d1) * len1;
  const d2 = (a2 * Math.PI) / 180;
  const hx = ex + side * Math.sin(d2) * len2;
  const hy = ey + Math.cos(d2) * len2;
  pen.part([strip(sx, sy, ex, ey, w)], colour, { rim: 0.35, strokes: 2 });
  pen.part([strip(ex, ey, hx, hy, w * 0.94)], colour, { rim: 0.35, strokes: 2 });
  if (extra?.cuff) {
    // a band at the wrist, so the sleeve is seen to end there
    const t = 0.78;
    pen.part([strip(ex + (hx - ex) * t, ey + (hy - ey) * t, hx, hy, w * 0.98)], extra.cuff, { rim: 0.2, strokes: 0, shadow: false, cut: false });
  }
  pen.part([ellipsePoly(hx, hy, handR, handR * 0.95, 16)], handColour, { rim: 0.35, strokes: 1 });
  if (extra?.thumb) {
    // a thumb, on the inner side of the hand and pointing along the forearm
    const ang = Math.atan2(hy - ey, hx - ex);
    const tx = hx - side * handR * 0.45 + Math.cos(ang) * handR * 0.3;
    const ty = hy + Math.sin(ang) * handR * 0.3 - handR * 0.1;
    pen.part([ellipsePoly(tx - side * handR * 0.55, ty, handR * 0.42, handR * 0.72, 10, ang - Math.PI / 2 + side * 0.5)], handColour, { rim: 0.2, strokes: 0, shadow: false, cut: false });
  }
  return [hx, hy];
}

/** eyes and mouth; size is the eye white radius */
function face(pen, cx, cy, o = {}) {
  const { gap = 11, r = 3.6, mood = 'idle', look = [0, 0], blink = false, eyeY = 0, mouthY = 9, mouthW = 5, uneven = false, cheeks = true, noMouth = false, glasses = false } = o;
  const sleepy = mood === 'sleepy';
  for (const side of [-1, 1]) {
    const rr = uneven ? (side < 0 ? r * 1.25 : r * 0.9) : r;
    const x = cx + (side * gap) / 2;
    const y = cy + eyeY + (uneven && side > 0 ? 1.2 : 0);
    if (blink || sleepy) {
      pen.line(arcPts(x, y + 0.5, rr * 0.9, Math.PI * 0.1, Math.PI * 0.9, 6), 0.9);
    } else {
      pen.part([ellipsePoly(x, y, rr, rr * 1.04, 18)], PAL.paper, { rim: 0, shadow: false, cut: false, strokes: 0, lift: 0 });
      const px = x + look[0] * rr * 0.42;
      const py = y + look[1] * rr * 0.42 + (mood === 'thinking' ? -rr * 0.25 : 0);
      pen.ink([ellipsePoly(px, py, rr * 0.55, rr * 0.55, 14)]);
      pen.ink([ellipsePoly(px - rr * 0.18, py - rr * 0.2, rr * 0.17, rr * 0.17, 8)], PAL.paper);
    }
    if (cheeks && (mood === 'glad' || mood === 'cheer')) pen.ink([ellipsePoly(x + side * 1.2, y + rr * 1.9, rr * 0.8, rr * 0.55, 10)], mix(PAL.rose, PAL.skin, 0.1));
  }
  if (noMouth) return;
  const my = cy + mouthY;
  if (mood === 'glad' || mood === 'cheer') {
    // a wide smile with a small open crescent, not a black D
    const bowl = arcPts(cx, my - 0.6, mouthW, 0, Math.PI, 10).map(([x, y]) => [x, my - 0.6 + (y - (my - 0.6)) * 0.55]);
    pen.ink([[[cx - mouthW, my - 0.6], ...bowl.reverse(), [cx + mouthW, my - 0.6]]], PAL.ink);
    pen.ink([ellipsePoly(cx, my + mouthW * 0.38, mouthW * 0.42, mouthW * 0.2, 8)], PAL.vermilion);
  } else if (mood === 'yawn') {
    pen.ink([ellipsePoly(cx, my + 1, mouthW * 0.55, mouthW * 0.8, 12)]);
  } else if (mood === 'thinking') {
    pen.line([[cx - mouthW * 0.8, my + 1.2], [cx - mouthW * 0.2, my + 0.9], [cx + mouthW * 0.4, my + 0.2], [cx + mouthW * 0.95, my - 0.8]], 1.1);
  } else if (mood === 'unsure') {
    pen.line(arcPts(cx, my + mouthW * 0.9, mouthW * 0.9, Math.PI * 1.15, Math.PI * 1.85, 8), 0.9);
  } else if (mood === 'shy') {
    pen.line(arcPts(cx, my - 1, mouthW * 0.6, Math.PI * 0.2, Math.PI * 0.8, 6), 0.9);
  } else {
    pen.line(arcPts(cx, my - mouthW * 0.5, mouthW, Math.PI * 0.18, Math.PI * 0.82, 8), 0.9);
  }
}

// ---- Audrey ----
const AUDREY_POSES = {
  idle: { l: [10, 6], r: [10, 6], mood: 'idle', scissors: 'down' },
  glad: { l: [48, 36], r: [52, 40], mood: 'glad', scissors: 'down', hop: 5 },
  thinking: { l: [8, 4], r: [34, -142], mood: 'thinking', scissors: 'none', tilt: -3.5 },
  carry: { l: [10, 6], r: [128, 164], mood: 'idle', scissors: 'none' },
  cheer: { l: [150, 168], r: [146, 164], mood: 'cheer', scissors: 'none', hop: 8 },
  snip: { l: [10, 6], r: [112, 150], mood: 'glad', scissors: 'snip' },
  shy: { l: [30, -30], r: [30, -30], mood: 'shy', scissors: 'none' },
  raised: { l: [10, 6], r: [132, 168], mood: 'glad', scissors: 'raised' },
};

function drawScissors(pen, hx, hy, mode, open = 0.28) {
  // the big scissors: two steel blades, two vermilion rings, held at the pivot
  const dirs = { down: 190, raised: -22, snip: -28, none: 0 };
  const base = ((dirs[mode] ?? 0) * Math.PI) / 180;
  const half = open * (mode === 'snip' ? 1 : 0.55);
  const blade = (side) => {
    const a = base + side * half;
    const dx = Math.sin(a);
    const dy = -Math.cos(a);
    const tipx = hx + dx * 23;
    const tipy = hy + dy * 23;
    const nx = -dy * 2.4;
    const ny = dx * 2.4;
    const rx = hx - dx * 6;
    const ry = hy - dy * 6;
    pen.part([ringPoly(rx, ry, 3.8, 2.0)], PAL.vermilion, { rim: 0.25, cut: false, strokes: 0 });
    pen.part([[[hx + nx, hy + ny], [tipx, tipy], [hx - nx * 0.4, hy - ny * 0.4]]], PAL.steel, { rim: 0.3, cut: false, strokes: 1 });
  };
  blade(-1);
  blade(1);
  pen.dot(hx, hy, 1.6, PAL.ink);
}

function drawAudrey(pen, o) {
  const pose = AUDREY_POSES[o.pose] || AUDREY_POSES.idle;
  const hop = pose.hop || 0;
  const skin = AUDREY_SKIN;
  // ordinary, covering clothes: a blue long-sleeved top, a green pinafore to the knee, navy leggings, red shoes
  const TOP = PAL.ultra;
  const LEGS = PAL.deep;
  pen.tilt = pose.tilt || 0;
  pen.pivot = [0, -40];
  const Y = -hop;
  const shy = o.pose === 'shy';
  // the ponytail is one scissor-cut shape behind her head, tied high with the bow
  const sway = o.sway || 0;
  const tail = smoothPoly([[5, -96], [17, -103], [30, -97], [38, -82 + sway], [36, -64 + sway * 1.5], [30, -58 + sway * 1.5], [27, -72 + sway], [22, -84], [12, -89]], 7, true);
  pen.part([tail.map(([x, y]) => [x, y + Y])], AUDREY_HAIR, { rim: 0.5, strokes: 6 });
  // leggings and shoes
  for (const s of [-1, 1]) {
    pen.part([strip(s * 6.5, -24 + Y * 0.2, s * 6.8, -5, 6.6)], LEGS, { rim: 0.3, strokes: 1 });
    pen.part([ellipsePoly(s * 8.4, -2.8, 8.4, 4, 16)], PAL.vermilion, { rim: 0.35, strokes: 2 });
  }
  const sh = [[-12, -60 + Y], [12, -60 + Y]];
  const armL = pose.l;
  const armR = pose.r;
  const swing = o.swing || 0;
  const hands = { cuff: PAL.paper, thumb: true };
  // the left arm (screen left) first, joined to the shoulder by a round sleeve cap
  const lh = arm(pen, sh[0][0], sh[0][1], -1, armL[0] + swing, armL[1] + swing, 12, 11, 6, TOP, skin, 5.1, hands);
  pen.dot(sh[0][0], sh[0][1] + 1, 5.0, TOP, { rim: 0.3 });
  // the top, then the pinafore over it: bib, two straps, a skirt to the knee
  pen.part([roundedPoly([[-13, -65 + Y], [13, -65 + Y], [15, -30 + Y * 0.3], [-15, -30 + Y * 0.3]], 2.4)], TOP, { rim: 0.4, strokes: 3 });
  pen.part([roundedPoly([[-11, -54 + Y], [11, -54 + Y], [24.5, -17 + Y * 0.3], [-24.5, -17 + Y * 0.3]], 2.2)], PAL.leaf, { rim: 0.5, strokes: 5 });
  for (const s of [-1, 1]) pen.part([strip(s * 7.4, -53 + Y, s * 8.2, -64 + Y, 3.4)], PAL.leaf, { rim: 0.2, strokes: 0, shadow: false, cut: false });
  // hem band, a pocket and buttons
  pen.part([roundedPoly([[-24, -22 + Y * 0.3], [24, -22 + Y * 0.3], [24.5, -17 + Y * 0.3], [-24.5, -17 + Y * 0.3]], 0.6)], PAL.magenta, { rim: 0.2, shadow: false, strokes: 0, cut: false });
  pen.part([roundedPoly([[3, -38 + Y * 0.4], [11, -38 + Y * 0.4], [11, -29 + Y * 0.3], [3, -29 + Y * 0.3]], 1.4)], PAL.tangerine, { rim: 0.25, shadow: false, strokes: 0, cut: false });
  pen.dot(-2.5, -50 + Y * 0.5, 1.4, PAL.paper);
  pen.dot(2.5, -50 + Y * 0.5, 1.4, PAL.paper);
  // collar
  pen.part([roundedPoly([[-7.5, -65 + Y], [7.5, -65 + Y], [0, -57 + Y]], 1.2)], PAL.paper, { rim: 0.2, shadow: false, strokes: 0, cut: false });
  const rh = arm(pen, sh[1][0], sh[1][1], 1, armR[0] - swing, armR[1] - swing, 12, 11, 6, TOP, skin, 5.1, hands);
  pen.dot(sh[1][0], sh[1][1] + 1, 5.0, TOP, { rim: 0.3 });
  if (pose.scissors !== 'none') {
    const hand = pose.scissors === 'down' ? [lh[0], lh[1]] : rh;
    drawScissors(pen, hand[0], hand[1], pose.scissors === 'down' ? 'down' : pose.scissors, o.snip ? 0.5 : 0.28);
  }
  // head: a round face with a short neck, the hair a cap with one smooth swept fringe
  const hy = -78 + Y;
  // a short neck, then the face; two small ears at the sides, a soft blush
  pen.part([roundedPoly([[-5.2, hy + 10], [5.2, hy + 10], [5.6, -62 + Y], [-5.6, -62 + Y]], 1.4)], mix(skin, PAL.tangerine, 0.12), { rim: 0.2, shadow: false, strokes: 0, cut: false });
  for (const sd of [-1, 1]) pen.part([ellipsePoly(sd * 15.1, hy + 2.4, 2.9, 3.6, 12)], skin, { rim: 0.3, shadow: false, strokes: 0, cut: false });
  pen.part([ellipsePoly(0, hy, 15, 15.5, 36)], skin, { rim: 0.5, strokes: 1 });
  const crown = arcPts(0, hy + 1, 16.6, Math.PI, Math.PI * 2, 14).map(([x, y]) => [x, y - 0.4]);
  const fringe = smoothPoly([[16.6, hy + 1], [15.4, hy - 5], [9.5, hy - 9.2], [1.5, hy - 8.4], [-6.5, hy - 5.2], [-12.5, hy - 1.6], [-16.6, hy + 1]], 6, false);
  pen.part([[...crown, ...fringe]], AUDREY_HAIR, { rim: 0, strokes: 5, cut: false });
  // two short side locks that frame the cheeks
  pen.part([[[-16.2, hy - 1], [-17.4, hy + 9], [-13.2, hy + 11], [-14, hy + 1]], [[16.2, hy - 1], [17.4, hy + 9], [13.2, hy + 11], [14, hy + 1]]], AUDREY_HAIR, { rim: 0, strokes: 2, shadow: false });
  // the bow
  const bx = 10.5;
  const by = -92.5 + Y;
  pen.part([[[bx, by], [bx + 9, by - 5.5], [bx + 9, by + 5.5]], [[bx, by], [bx - 7.5, by - 6], [bx - 7.5, by + 5]]], PAL.magenta, { rim: 0.3, strokes: 1 });
  pen.dot(bx, by, 2.2, darken(PAL.magenta, 0.2), { shadow: false });
  face(pen, 0, hy + 3, { gap: 11.5, r: 3.5, mood: pose.mood, look: o.look || [0, 0], blink: o.blink, mouthY: 8.2, mouthW: pose.mood === 'glad' || pose.mood === 'cheer' ? 5.2 : 4.6 });
  // a soft blush on every face of hers
  if (!shy) pen.ink([ellipsePoly(-8.6, hy + 9.2, 2.4, 1.5, 8), ellipsePoly(8.6, hy + 9.2, 2.4, 1.5, 8)], mix(PAL.rose, skin, 0.35));
  if (shy) pen.ink([ellipsePoly(-7.5, hy + 8, 2.4, 1.5, 8), ellipsePoly(7.5, hy + 8, 2.4, 1.5, 8)], mix(PAL.rose, PAL.skin, 0.1));
}

// ---- the friends ----
function drawQuad(pen, o) {
  const pose = o.pose || 'idle';
  const arms = { idle: [[18, 8], [18, 8]], glad: [[148, 170], [150, 170]], thinking: [[16, 6], [40, -150]], yawn: [[16, 6], [150, 172]], wave: [[18, 8], [126, 150]] }[pose] || [[18, 8], [18, 8]];
  const mood = { idle: 'idle', glad: 'glad', thinking: 'thinking', yawn: 'yawn', wave: 'idle' }[pose] || 'idle';
  const hop = pose === 'glad' ? 4 : 0;
  const Y = -hop;
  for (const s of [-1, 1]) {
    pen.part([strip(s * 17, -16 + Y, s * 18, -4, 6.5)], PAL.deep, { rim: 0.3, strokes: 1 });
    pen.part([ellipsePoly(s * 20, -2.8, 8.5, 4, 16)], PAL.ink, { rim: 0.3, strokes: 1 });
  }
  arm(pen, -40, -50 + Y, -1, arms[0][0], arms[0][1], 14, 13, 6.5, PAL.deep, PAL.skin, 4.8);
  pen.part([roundedPoly([[-40, -96 + Y], [40, -96 + Y], [40, -16 + Y * 0.3], [-40, -16 + Y * 0.3]], 3)], PAL.ultra, { rim: 0.8, strokes: 10 });
  arm(pen, 40, -50 + Y, 1, arms[1][0], arms[1][1], 14, 13, 6.5, PAL.deep, PAL.skin, 4.8);
  // spectacles
  for (const s of [-1, 1]) {
    const x = s * 14;
    const y = -68 + Y;
    pen.part([ellipsePoly(x, y, 10.5, 10.5, 24)], PAL.paper, { rim: 0, shadow: false, cut: false, strokes: 0, lift: 0 });
    const px = x + (o.look ? o.look[0] * 2.6 : 0) + (pose === 'thinking' ? 1.4 : 0);
    const py = y + (o.look ? o.look[1] * 2.6 : 0) + (pose === 'thinking' ? -2.6 : 0);
    if (o.blink) pen.line(arcPts(x, y + 1, 6, Math.PI * 0.1, Math.PI * 0.9, 6), 1);
    else {
      pen.ink([ellipsePoly(px, py, 4.1, 4.1, 14)]);
      pen.ink([ellipsePoly(px - 1.3, py - 1.5, 1.2, 1.2, 8)], PAL.paper);
    }
    pen.ink([ringPoly(x, y, 10.5, 8.7)], PAL.ink);
  }
  pen.ink([[[-4, -69 + Y], [4, -69 + Y], [4, -67.6 + Y], [-4, -67.6 + Y]]], PAL.ink);
  // mouth
  const my = -48 + Y;
  if (mood === 'glad') pen.ink([[[-6.5, my], ...arcPts(0, my, 6.5, 0, Math.PI, 10), [6.5, my]]]);
  else if (mood === 'yawn') pen.ink([ellipsePoly(0, my + 2, 5, 7.5, 12)]);
  else if (mood === 'thinking') pen.line([[-6, my + 2], [6, my - 1]], 1.2);
  else pen.line(arcPts(0, my - 4, 8, Math.PI * 0.18, Math.PI * 0.82, 8), 1.2);
  // bow tie
  const ty = -32 + Y;
  pen.part([[[0, ty], [-15, ty - 8], [-15, ty + 8]], [[0, ty], [15, ty - 8], [15, ty + 8]]], PAL.lemon, { rim: 0.4, strokes: 2 });
  pen.part([roundedPoly([[-3.2, ty - 4], [3.2, ty - 4], [3.2, ty + 4], [-3.2, ty + 4]], 1)], darken(PAL.lemon, 0.18), { rim: 0.2, strokes: 0, cut: false });
}
const ringPoly = (cx, cy, r1, r2) => {
  // a thin ring as one polygon (outer then inner reversed) for flat ink
  const a = ellipsePoly(cx, cy, r1, r1, 28);
  const b = ellipsePoly(cx, cy, r2, r2, 28).reverse();
  return [...a, a[0], ...b, b[0]];
};

function drawTri(pen, o) {
  const pose = o.pose || 'idle';
  const tip = pose === 'oops' ? 12 : 6;
  pen.tilt = tip;
  pen.pivot = [0, -2];
  const mood = pose === 'glad' ? 'glad' : pose === 'talk' ? 'glad' : pose === 'oops' ? 'unsure' : 'idle';
  const arms = pose === 'glad' ? [[140, 160], [140, 160]] : pose === 'oops' ? [[110, 130], [110, 130]] : [[24, 10], [24, 10]];
  for (const s of [-1, 1]) {
    pen.part([strip(s * 14, -22, s * 15, -5, 6)], PAL.deep, { rim: 0.3, strokes: 1 });
    pen.part([ellipsePoly(s * 17, -2.8, 8, 3.8, 16)], PAL.ultra, { rim: 0.3, strokes: 1 });
  }
  arm(pen, -31, -42, -1, arms[0][0], arms[0][1], 11, 10, 5.6, PAL.ultra, PAL.skin, 4.2);
  pen.part([roundedPoly([[0, -104], [47, -18], [-47, -18]], 3.5)], PAL.lemon, { rim: 0.8, strokes: 8 });
  arm(pen, 31, -42, 1, arms[1][0], arms[1][1], 11, 10, 5.6, PAL.ultra, PAL.skin, 4.2);
  // cap and pompom
  pen.part([roundedPoly([[0, -112], [11, -91], [-11, -91]], 1.2)], PAL.ultra, { rim: 0.4, strokes: 2 });
  pen.part([roundedPoly([[-13, -92], [13, -92], [13, -88.5], [-13, -88.5]], 1)], PAL.paper, { rim: 0.2, strokes: 0, shadow: false });
  pen.dot(0, -113, 2.6, PAL.vermilion);
  face(pen, 0, -58, { gap: 17, r: 5.2, mood, look: o.look || [0, 0], blink: o.blink, mouthY: 14, mouthW: 6.5 });
}

function drawDot(pen, o) {
  const pose = o.pose || 'idle';
  const hop = o.bounce || 0;
  const Y = -hop;
  const mood = pose === 'glad' ? 'glad' : pose === 'sleepy' ? 'sleepy' : 'idle';
  const arms = pose === 'glad' ? [[140, 150], [140, 150]] : pose === 'offer' ? [[40, 10], [92, 82]] : [[44, 26], [44, 26]];
  for (const s of [-1, 1]) {
    pen.part([strip(s * 14, -18 + Y * 0.3, s * 15, -5, 6.5)], darken(PAL.magenta, 0.3), { rim: 0.3, strokes: 1 });
    pen.part([ellipsePoly(s * 17, -2.8, 8.5, 4, 16)], PAL.ultra, { rim: 0.3, strokes: 1 });
  }
  arm(pen, -37, -56 + Y, -1, arms[0][0], arms[0][1], 10, 9, 6.2, PAL.magenta, PAL.skin, 4.2);
  pen.part([ellipsePoly(0, -58 + Y, 42, 41, 44)], PAL.magenta, { rim: 0.8, strokes: 9 });
  const rh = arm(pen, 37, -56 + Y, 1, arms[1][0], arms[1][1], 10, 9, 6.2, PAL.magenta, PAL.skin, 4.2);
  if (pose === 'offer') {
    // a slice of moon cake held out
    const sl = [[rh[0] - 2, rh[1] + 3], ...Array.from({ length: 9 }, (_, i) => [rh[0] - 2 + Math.cos(-0.1 - (i / 8) * 0.85 - 0.4) * 17, rh[1] + 3 + Math.sin(-0.1 - (i / 8) * 0.85 - 0.4) * 17])];
    pen.part([sl], PAL.lemon, { rim: 0.4, strokes: 2 });
  }
  // the daisy
  const dx = -22;
  const dy = -92 + Y;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    pen.part([ellipsePoly(dx + Math.cos(a) * 7, dy + Math.sin(a) * 7, 5.4, 3.2, 12, a)], PAL.tangerine, { rim: 0.25, strokes: 0, shadow: false, cut: false });
  }
  pen.dot(dx, dy, 3.4, PAL.lemon, { rim: 0.3 });
  face(pen, 0, -60 + Y, { gap: 24, r: 5.8, mood, look: o.look || [0, 0], blink: o.blink, mouthY: 15, mouthW: 8 });
  pen.ink([ellipsePoly(-24, -50 + Y, 5.5, 3.6, 10), ellipsePoly(24, -50 + Y, 5.5, 3.6, 10)], mix(PAL.rose, PAL.magenta, 0.35));
}

function drawRo(pen, o) {
  const pose = o.pose || 'idle';
  const nod = pose === 'nod' ? 1 : 0;
  const arms = pose === 'carry' ? [[100, 150], [100, 150]] : [[12, 6], [12, 6]];
  for (const s of [-1, 1]) {
    pen.part([strip(s * 9, -20, s * 9.5, -4, 6)], PAL.deep, { rim: 0.3, strokes: 1 });
    pen.part([ellipsePoly(s * 11, -2.8, 8, 3.8, 16)], PAL.ink, { rim: 0.3, strokes: 1 });
  }
  arm(pen, -22, -78, -1, arms[0][0], arms[0][1], 17, 15, 6.4, PAL.tangerine, PAL.skin, 4.4);
  pen.part([roundedPoly([[-22, -100 + nod], [22, -100 + nod], [22, -18], [-22, -18]], 3)], PAL.tangerine, { rim: 0.8, strokes: 8 });
  arm(pen, 22, -78, 1, arms[1][0], arms[1][1], 17, 15, 6.4, PAL.tangerine, PAL.skin, 4.4);
  pen.part([[[-22, -52], [22, -52], [22, -42], [-22, -42]]], PAL.leaf, { rim: 0.3, strokes: 2, cut: false });
  pen.part([roundedPoly([[-19, -42], [-8, -42], [-8, -30], [-19, -30]], 1.5), roundedPoly([[7, -42], [18, -42], [18, -32], [7, -32]], 1.5)], darken(PAL.leaf, 0.22), { rim: 0.3, strokes: 0, shadow: false });
  pen.part([ellipsePoly(0, -47, 4.2, 4.2, 14)], PAL.paper, { rim: 0.2, strokes: 0 });
  // eyes only, and a plain line for a mouth
  for (const s of [-1, 1]) {
    if (o.blink) pen.line(arcPts(s * 8, -84 + nod, 3.4, Math.PI * 0.1, Math.PI * 0.9, 6), 1);
    else {
      pen.part([ellipsePoly(s * 8, -84 + nod, 4.6, 4.8, 14)], PAL.paper, { rim: 0, shadow: false, cut: false, strokes: 0, lift: 0 });
      pen.ink([ellipsePoly(s * 8 + (o.look ? o.look[0] * 1.6 : 0), -83.4 + nod, 2.5, 2.5, 10)]);
    }
  }
  pen.line(arcPts(0, -75.5 + nod, 6, Math.PI * 0.2, Math.PI * 0.8, 6), 1.1);
}

/** Wobble: the real lopsided pentagon of the lattice, with feet, arms and an unsure face */
export function wobbleBody(h = 70) {
  const cell = h / 2;
  const { polys, w } = piecePolys('wob', 0, cell, 3, { wobble: true });
  return { polys: moved(polys, -w / 2, -h - 6), w, h };
}

function drawWobble(pen, o) {
  const pose = o.pose || 'idle';
  const body = wobbleBody(72);
  const hop = pose === 'glad' || pose === 'mended' ? 8 : 0;
  const Y = -hop;
  const mood = { glad: 'glad', mended: 'glad', shy: 'shy', thinking: 'thinking', waiting: 'unsure', peek: 'unsure', idle: 'unsure' }[pose] || 'unsure';
  pen.tilt = pose === 'waiting' ? 7 : o.wobble || 0;
  pen.pivot = [0, -4];
  const arms = pose === 'mended' ? [[150, 168], [150, 168]] : pose === 'glad' ? [[120, 130], [120, 130]] : pose === 'waiting' ? [[44, -30], [44, -30]] : pose === 'shy' ? [[30, -20], [30, -20]] : [[14, 6], [14, 6]];
  for (const s of [-1, 1]) {
    pen.part([strip(s * 17, -10 + Y, s * 18, -4, 6)], PAL.deep, { rim: 0.3, strokes: 1 });
    pen.part([ellipsePoly(s * 20 - 2, -2.6, 8, 3.8, 16)], PAL.ink, { rim: 0.3, strokes: 1 });
  }
  arm(pen, -44, -18 + Y, -1, arms[0][0], arms[0][1], 11, 10, 6, PAL.vermilion, PAL.skin, 4.3);
  pen.part(moved(body.polys, 0, Y), PAL.vermilion, { rim: 0.9, strokes: 8, cut: false });
  arm(pen, 52, -52 + Y, 1, arms[1][0], arms[1][1], 11, 10, 6, PAL.vermilion, PAL.skin, 4.3);
  const inc = incentre('wob', 0, 36);
  face(pen, inc.x - 54, inc.y - 78 + Y - 2, { gap: 24, r: 5.8, mood, look: pose === 'waiting' ? [0.4, 0.2] : o.look || [0, 0], blink: o.blink, uneven: true, mouthY: 15, mouthW: 5.5, eyeY: -1 });
  pen.ink([ellipsePoly(inc.x - 54 - 17, inc.y - 78 + Y + 8, 4.4, 3, 10), ellipsePoly(inc.x - 54 + 17, inc.y - 78 + Y + 8, 4.4, 3, 10)], mix(PAL.rose, PAL.vermilion, 0.2));
}

// ---- guests at the festival ----
function drawGuest(pen, o) {
  const c = CAST[o.id] || CAST.mommy;
  const kid = !c.grownUp;
  const s = kid ? 0.82 : 1;
  const dress = { mommy: PAL.magenta, daddy: PAL.ultra, mia: PAL.tangerine, olivia: PAL.sky, bella: PAL.leaf, hugh: PAL.vermilion, luke: PAL.deep, tristan: PAL.lemon }[c.id] || PAL.sky;
  const clap = o.pose === 'clap' ? (o.clap || 0) : 0;
  const Y = 0;
  const k = (v) => v * s;
  for (const side of [-1, 1]) {
    // everyone's legs are covered: trousers or leggings in a darker shade of the clothes
    pen.part([strip(side * k(6), k(-26), side * k(6.5), -4, k(6.4))], darken(dress, 0.3), { rim: 0.3, strokes: 1 });
    pen.part([ellipsePoly(side * k(8), -2.6, k(8), k(3.8), 16)], PAL.ink, { rim: 0.3, strokes: 1 });
  }
  const sx = k(12.5);
  const lift = 48 + clap * 40;
  arm(pen, -sx, k(-60), -1, 20 + lift * 0.2, 14 + lift * 0.4, k(12), k(11), k(5.8), dress, SKIN, k(4.2));
  const body = c.grownUp && c.id === 'daddy' ? roundedPoly([[-k(15), k(-64)], [k(15), k(-64)], [k(17), k(-24)], [-k(17), k(-24)]], 2) : roundedPoly([[-k(12.5), k(-63)], [k(12.5), k(-63)], [k(23), k(-22)], [-k(23), k(-22)]], 2.2);
  pen.part([body], dress, { rim: 0.5, strokes: 4 });
  arm(pen, sx, k(-60), 1, 20 + lift * 0.2, 14 + lift * 0.4, k(12), k(11), k(5.8), dress, SKIN, k(4.2));
  const hy = k(-78);
  pen.part([ellipsePoly(0, hy, k(15), k(15.5), 30)], SKIN, { rim: 0.5, strokes: 1 });
  const hair = c.hair;
  const style = c.style;
  const cap = [];
  for (let i = 0; i <= 14; i += 1) {
    const a = Math.PI + (i / 14) * Math.PI;
    cap.push([Math.cos(a) * k(16.4), hy + Math.sin(a) * k(17)]);
  }
  if (style === 'long') pen.part([[[-k(16.5), hy - k(8)], [-k(18), hy + k(18)], [-k(8), hy + k(14)], [-k(10), hy]], [[k(16.5), hy - k(8)], [k(18), hy + k(18)], [k(8), hy + k(14)], [k(10), hy]]], hair, { rim: 0.4, strokes: 4 });
  pen.part([[...cap, [k(16), hy - k(3)], [k(5), hy - k(6)], [-k(6), hy - k(4)], [-k(16), hy - k(4)]]], hair, { rim: 0.4, strokes: 4 });
  if (style === 'bun') pen.dot(0, hy - k(19), k(6.5), hair, { rim: 0.4 });
  if (style === 'swept') pen.part([[[k(-16), hy - k(6)], [k(4), hy - k(20)], [k(18), hy - k(8)], [k(6), hy - k(10)]]], hair, { rim: 0.3, strokes: 2 });
  face(pen, 0, hy + k(3), { gap: k(11.5), r: k(3.5), mood: 'glad', blink: o.blink, mouthY: k(8), mouthW: k(4.2) });
}

const DRAW = { audrey: drawAudrey, quad: drawQuad, tri: drawTri, dot: drawDot, ro: drawRo, wobble: drawWobble, guest: drawGuest };
export const FOLK_POSES = {
  audrey: Object.keys(AUDREY_POSES),
  quad: ['idle', 'glad', 'thinking', 'yawn', 'wave'],
  tri: ['idle', 'glad', 'oops', 'talk'],
  dot: ['idle', 'glad', 'sleepy', 'offer'],
  ro: ['idle', 'nod', 'carry'],
  wobble: ['idle', 'peek', 'shy', 'glad', 'thinking', 'waiting', 'mended'],
  guest: ['idle', 'clap'],
};

/**
 * A figure as a canvas of the given height in CSS px. o: { pose, blink, look:[x,y], id (guest), seed }
 * Returns { canvas, w, h, footX, footY } with the feet at (footX, footY) in CSS px of the canvas box.
 */
export function folk(id, height, dpr, o = {}) {
  const s = height / 100;
  const w = (SPAN.x1 - SPAN.x0) * s;
  const h = (SPAN.y1 - SPAN.y0) * s;
  const cv = makeCanvas(w * dpr, h * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  const seed = o.seed || ({ audrey: 11, quad: 23, tri: 37, dot: 41, ro: 53, wobble: 67, guest: 71 }[id] || 5);
  const pen = new Pen(ctx, s, -SPAN.x0 * s, -SPAN.y0 * s, seed);
  (DRAW[id] || drawGuest)(pen, o);
  return { canvas: cv, w, h, footX: -SPAN.x0 * s, footY: -SPAN.y0 * s };
}
