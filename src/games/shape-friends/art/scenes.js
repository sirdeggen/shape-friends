// The pictures behind everything: title, five places, the wall, the studio. Each is composed for the screen
// it is painted for (landscape or portrait), so none is a stretched copy of the other.
import { Stage } from './stage.js';
import { PAL, mulberry, ellipsePoly, rectPoly, smoothPoly, roundedPoly, mix, lighten, darken, moved, cutEdge, alpha } from './paper.js';
import * as F from './forms.js';

const PENNANTS = [PAL.vermilion, PAL.lemon, PAL.magenta, PAL.leaf, PAL.tangerine, PAL.sky, PAL.paper];

/** where things go in the title: shared by the picture and by the DOM (figures, buttons) */
export function titleLayout(w, h) {
  const port = h > w;
  const u = Math.min(w, h) / 768;
  if (!port) {
    const count = [5, 7];
    const pw = Math.min(0.066 * w, 76);
    return {
      port, u,
      sun: { x: 0.77 * w, y: 0.3 * h, r: 0.065 * w },
      hillTop: 0.62 * h,
      pole: { x: 0.14 * w, y0: 0.05 * h, y1: 0.84 * h },
      strings: [
        { x0: 0.145 * w, y0: 0.075 * h, x1: 0.58 * w, y1: 0.105 * h, sag: 0.035 * h, text: 'SHAPE', pw },
        { x0: 0.145 * w, y0: 0.235 * h, x1: 0.655 * w, y1: 0.265 * h, sag: 0.04 * h, text: 'FRIENDS', pw },
      ],
      count,
      figures: { audrey: [0.335, 0.34], quad: [0.5, 0.24], tri: [0.61, 0.19], dot: [0.715, 0.17], ro: [0.885, 0.22], wobble: [0.2, 0.2] },
      feet: { audrey: 0.85, quad: 0.84, tri: 0.855, dot: 0.86, ro: 0.835, wobble: 0.85 },
    };
  }
  const phone = Math.min(w, h) < 500;
  if (phone) {
    const q5 = Math.min(112, (0.92 * w) / 5);
    const q7 = Math.min(112, (0.92 * w) / 7);
    return {
      port, u, phone,
      sun: { x: 0.76 * w, y: 0.43 * h, r: 0.07 * w },
      hillTop: 0.56 * h,
      pole: { x: 0.04 * w, y0: 0.12 * h, y1: 0.66 * h },
      strings: [
        { x0: 0.04 * w, y0: 0.14 * h, x1: 0.96 * w, y1: 0.152 * h, sag: 0.02 * h, text: 'SHAPE', pw: q5 },
        { x0: 0.04 * w, y0: 0.26 * h, x1: 0.96 * w, y1: 0.272 * h, sag: 0.02 * h, text: 'FRIENDS', pw: q7 },
      ],
      figures: { audrey: [0.21, 0.27], quad: [0.47, 0.18], tri: [0.66, 0.135], dot: [0.81, 0.12], ro: [0.92, 0.14], wobble: [0.1, 0.085] },
      feet: { audrey: 0.735, quad: 0.715, tri: 0.73, dot: 0.735, ro: 0.71, wobble: 0.73 },
    };
  }
  const pw5 = Math.min(112, (0.9 * w) / 5);
  const pw7 = Math.min(112, (0.9 * w) / 7);
  return {
    port, u,
    sun: { x: 0.8 * w, y: 0.545 * h, r: 0.07 * w },
    hillTop: 0.54 * h,
    pole: { x: 0.05 * w, y0: 0.13 * h, y1: 0.7 * h },
    strings: [
      { x0: 0.05 * w, y0: 0.15 * h, x1: 0.95 * w, y1: 0.165 * h, sag: 0.03 * h, text: 'SHAPE', pw: pw5 },
      { x0: 0.05 * w, y0: 0.30 * h, x1: 0.95 * w, y1: 0.315 * h, sag: 0.03 * h, text: 'FRIENDS', pw: pw7 },
    ],
    figures: { audrey: [0.27, 0.26], quad: [0.46, 0.2], tri: [0.62, 0.15], dot: [0.77, 0.14], ro: [0.92, 0.18], wobble: [0.1, 0.1] },
    feet: { audrey: 0.79, quad: 0.775, tri: 0.795, dot: 0.8, ro: 0.77, wobble: 0.78 },
  };
}

/** a band along a centre line, wide at the first point and narrow at the last */
function ribbon(points, widths) {
  const c = smoothPoly(points, 10, false, 0.5);
  const wv = smoothPoly(widths.map((v, i) => [i, v]), 10, false, 0.5);
  const left = [];
  const right = [];
  for (let i = 0; i < c.length; i += 1) {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(c.length - 1, i + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / d;
    const ny = (b[0] - a[0]) / d;
    const wd = (wv[Math.min(wv.length - 1, i)] || [0, 10])[1] / 2;
    left.push([c[i][0] + nx * wd, c[i][1] + ny * wd]);
    right.push([c[i][0] - nx * wd, c[i][1] - ny * wd]);
  }
  return [...left, ...right.reverse()];
}

function bunting(S, string) {
  const { x0, y0, x1, y1, sag, text, pw } = string;
  const n = text.length;
  const ctx = S.ctx;
  const at = (t) => ({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t + Math.sin(Math.PI * t) * sag });
  // the string
  ctx.save();
  ctx.strokeStyle = PAL.paper;
  ctx.lineWidth = Math.max(1.6, 2.4 * S.u);
  ctx.beginPath();
  for (let i = 0; i <= 40; i += 1) {
    const p = at(i / 40);
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.restore();
  const span = (n * pw * 1.06) / (x1 - x0);
  const start = 0.03;
  for (let i = 0; i < n; i += 1) {
    const t = Math.min(0.97, start + ((i + 0.5) / n) * Math.min(span, 0.96));
    const p = at(t);
    const colour = PENNANTS[(i + (text === 'SHAPE' ? 0 : 3)) % PENNANTS.length];
    const half = pw / 2;
    const tilt = ((i % 2 ? 1 : -1) * 2.2 + (y1 - y0) / (x1 - x0) * 40) * (Math.PI / 180);
    const tip = pw * 1.25;
    const pts = [[-half, 0], [half, 0], [half * 0.92, tip * 0.3], [0, tip], [-half * 0.92, tip * 0.3]];
    const polys = cutEdge([pts.map(([x, y]) => [p.x + x * Math.cos(tilt) - y * Math.sin(tilt), p.y + x * Math.sin(tilt) + y * Math.cos(tilt)])], { seed: 400 + i + n * 9, unit: 50, step: 0.5, side: 0.01, corner: 0.006, over: 0 });
    S.sheet(polys, colour, { sdx: 3, sdy: 6, sblur: 6, rim: 1.6, scolour: 'rgba(7,16,74,0.4)' });
    const ink = [PAL.lemon, PAL.sky, PAL.paper, PAL.rose].includes(colour) ? PAL.ink : PAL.paper;
    ctx.save();
    ctx.translate(p.x - Math.sin(tilt) * pw * 0.42, p.y + Math.cos(tilt) * pw * 0.42);
    ctx.rotate(tilt);
    S.letter(text[i], 0, 0, pw * 0.72, ink);
    ctx.restore();
  }
}

export function paintTitle(w, h, dpr) {
  const S = new Stage(w, h, dpr, 7);
  const L = titleLayout(w, h);
  const u = S.u;
  const { ctx } = S;
  S.paperField(PAL.ultra);
  // back layer: huge forms of a deeper blue, then the horizon waves
  S.form(() => F.leafForm(31, 0.55 * w, 0.8 * h), 0.9 * w, 0.46 * h, mix(PAL.ultra, PAL.deep, 0.35), { rot: 24, shadow: false, rim: 0 });
  S.form(() => F.cloverForm(17, 0.36 * Math.min(w, h)), 0.14 * w, L.port ? 0.5 * h : 0.4 * h, mix(PAL.ultra, PAL.deep, 0.28), { shadow: false, rim: 0 });
  S.form(() => F.waveBand(9, w * 1.15, 0.2 * h, 8), 0.5 * w, L.hillTop - 0.03 * h, PAL.deep, { sdy: 6, sblur: 10 });
  S.form(() => F.waveBand(21, w * 1.1, 0.16 * h, 6), 0.55 * w, L.hillTop + 0.0 * h, mix(PAL.deep, PAL.ultra, 0.35), { sdy: 5, sblur: 8 });
  // the sun with its cut rays
  const sun = F.sunForm(5, L.sun.r);
  S.form(sun.polys, L.sun.x, L.sun.y, PAL.lemon, { rim: 2 * u });
  S.disc(L.sun.x, L.sun.y, L.sun.r * 0.72, lighten(PAL.lemon, 0.28), { shadow: false, rim: 0, strokes: 4 });
  // clouds of white paper
  const cl = L.port ? [[0.2, 0.065, 0.26], [0.86, 0.33, 0.24], [0.4, 0.5, 0.3]] : [[0.18, 0.1, 0.2], [0.93, 0.5, 0.2], [0.52, 0.5, 0.22]];
  cl.forEach(([x, y, cw], i) => S.form(() => F.cloudForm(60 + i, cw * w, cw * w * 0.42), x * w, y * h, PAL.paper, { sdy: 10, rim: 1 }));
  // seaweed at the edges, tall and lobed
  const sw = (L.port ? 0.24 : 0.17) * w;
  const sh = (L.port ? 0.34 : 0.56) * h;
  S.form(() => F.seaweed(3, sw, sh), 0.07 * w, L.hillTop - sh * 0.38, PAL.magenta, {});
  S.form(() => F.seaweed(8, sw * (L.port ? 0.9 : 0.74), sh * 0.85), (L.port ? 0.94 : 0.955) * w, L.hillTop - sh * 0.3, PAL.tangerine, { sx: 1 });
  S.form(() => F.coralForm(4, 0.12 * w, 0.2 * h), 0.2 * w, L.hillTop - 0.03 * h, PAL.rose, {});
  // one small star on the cloud; the others sat on the pole's lemon cap and beside the Sound button, so they are gone
  (L.port ? [[0.5, 0.52, 22]] : [[0.52, 0.45, 26]]).forEach(([x, y, r], i) => S.form(() => F.starForm(70 + i, r * u * 1.4), x * w, y * h, PAL.lemon, { sdy: 5, sblur: 6 }));
  // the hill, a path winding up it, and leaves in the foreground
  const hillH = h - L.hillTop;
  S.form(() => F.hillForm(12, w * 1.05, hillH + 0.06 * h, 3, 0.3), 0.5 * w, L.hillTop + (hillH + 0.06 * h) / 2 - 0.0 * h, PAL.leaf, { sdy: -8, sblur: 14 });
  const crest = L.hillTop + hillH * 0.22;
  const centre = [[0.40 * w, h + 30], [0.37 * w, h - 0.09 * h], [0.5 * w, h - 0.17 * h], [0.7 * w, h - 0.2 * h], [0.84 * w, crest + 0.12 * h], [0.92 * w, crest + 0.045 * h]];
  S.sheet([ribbon(centre, [0.26 * w, 0.2 * w, 0.14 * w, 0.09 * w, 0.04 * w, 0.012 * w])], PAL.tangerine, { shadow: false, rim: 1.4 * u, strokes: 6 });
  S.form(() => F.leafForm(44, 0.2 * w, 0.34 * h), 0.02 * w, h - 0.04 * h, darken(PAL.leaf, 0.26), { rot: 28, sdy: -6, sblur: 10 });
  S.form(() => F.leafForm(46, 0.17 * w, 0.28 * h), 0.99 * w, h - 0.02 * h, darken(PAL.leaf, 0.18), { rot: -32, sdy: -6, sblur: 10 });
  S.form(() => F.leafForm(47, 0.11 * w, 0.2 * h), 0.62 * w, h + 0.01 * h, darken(PAL.leaf, 0.12), { rot: 10, sdy: -6, sblur: 10 });
  // bunting poles and strings
  const px = L.pole.x;
  S.sheet([rectPoly(px - 5 * u, L.pole.y0, 10 * u, L.pole.y1 - L.pole.y0)], PAL.paper, { sdx: 4, sdy: 6, sblur: 6, rim: 0.8 });
  S.disc(px, L.pole.y0 - 2 * u, 10 * u, PAL.lemon, { sdx: 3, sdy: 5, sblur: 5, rim: 1.2 });
  const second = L.port ? null : L.strings[1].x1;
  if (second) {
    S.sheet([rectPoly(second - 4.5 * u, L.strings[0].y1 - 18 * u, 9 * u, L.hillTop + 0.08 * h - (L.strings[0].y1 - 18 * u))], PAL.paper, { sdx: 4, sdy: 6, sblur: 6, rim: 0.8 });
    S.disc(second, L.strings[0].y1 - 18 * u, 9 * u, PAL.lemon, { sdx: 3, sdy: 5, sblur: 5, rim: 1.2 });
  }
  // the bunting is a layer of its own, so that it can sway a very little in the wind
  const B = new Stage(w, h, dpr, 7);
  L.strings.forEach((str) => bunting(B, str));
  // the lamp: warm light from the top left
  S.light(0.18 * w, 0.12 * h, 0.7 * w, 0.2);
  ctx.save();
  ctx.restore();
  return { canvas: S.canvas, bunting: B.canvas, layout: L };
}

export { mulberry, ellipsePoly, roundedPoly, moved, alpha };

/** the paint barrel Wobble peeks from behind */
export function paintBarrel(w, h, dpr) {
  const S = new Stage(w + 24, h + 24, dpr, 33);
  const pad = 12;
  const body = [[pad + w * 0.06, pad + h * 0.12], [pad + w * 0.94, pad + h * 0.12], [pad + w, pad + h * 0.94], [pad, pad + h * 0.94]];
  S.sheet([cutEdge([body], { seed: 4, unit: 40, step: 0.5, side: 0.012, corner: 0.006, over: 0 })[0]], PAL.tangerine, { sdx: 3, sdy: 6, sblur: 6, rim: 1.6 });
  S.rect(pad + 1, pad + h * 0.3, w - 2, h * 0.1, PAL.deep, { shadow: false, rim: 0.8 });
  S.rect(pad + 1, pad + h * 0.68, w - 2, h * 0.1, PAL.deep, { shadow: false, rim: 0.8 });
  S.disc(pad + w / 2, pad + h * 0.12, w * 0.44, mix(PAL.tangerine, PAL.paper, 0.2), { squash: 0.28, sdx: 2, sdy: 3, sblur: 4, rim: 1.4 });
  S.disc(pad + w / 2, pad + h * 0.12, w * 0.36, PAL.leaf, { squash: 0.22, shadow: false, rim: 0.8 });
  return { canvas: S.canvas, pad };
}
