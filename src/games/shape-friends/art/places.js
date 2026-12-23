// The five places of the story, the wall and the studio. Each is composed for its own screen shape.
import { Stage } from './stage.js';
import { PAL, mulberry, ellipsePoly, rectPoly, smoothPoly, mix, lighten, darken, moved, cutEdge, alpha, tracePolys, grain } from './paper.js';
import * as F from './forms.js';
import { paintBay } from './bay.js';

/** where the places read what she has solved (set by the game): the bays of chapter 5's wall show her own pictures */
export const wallState = { solved: () => ({}) };

/** shared positions for the place scene (sheets on the line, figures) */
export function placeLayout(W, H, ins = { t: 0, r: 0, b: 0, l: 0 }) {
  const port = H > W;
  const small = Math.min(W, H) < 500;
  const sheet = small ? 130 : port ? 190 : 196;
  const sheets = [];
  const lines = [];
  if (!port) {
    const y = 0.22 * H;
    const xs = [0.14, 0.335, 0.53, 0.725];
    const tilts = [-3, 2, -2, 3];
    xs.forEach((fx, i) => sheets.push({ x: fx * W - sheet / 2, y: y + 22 + (i % 2) * 8, size: sheet, tilt: tilts[i] }));
    lines.push({ x0: 0.03 * W, y0: y, x1: 0.84 * W, y1: y + 6, sag: 12 });
  } else {
    // the line of text steps in above the sheets; its name tag clears the Home button
    const top = Math.max(0.17 * H, Math.max(12, ins.t) + 110 + (small ? 132 : 84) + 14);
    const rows = [top, top + sheet + 56];
    const xs = [0.29, 0.71];
    const tilts = [[-3, 2], [-2, 3]];
    rows.forEach((y, r) => {
      xs.forEach((fx, i) => sheets.push({ x: fx * W - sheet / 2, y: y + 22 + i * 6, size: sheet, tilt: tilts[r][i] }));
      lines.push({ x0: 0.03 * W, y0: y, x1: 0.97 * W, y1: y + 6, sag: 12 });
    });
  }
  const well = port ? { y: Math.max(12, ins.t) + 110, h: small ? 132 : 84 } : null;
  return {
    port, sheet, sheets, lines, well,
    audrey: port ? { x: (small ? 0.17 : 0.2) * W, footY: 0.965 * H, h: 0.26 * H } : { x: 0.14 * W, footY: 0.94 * H, h: 0.34 * H },
    friend: port ? { x: (small ? 0.5 : 0.72) * W, footY: 0.955 * H, h: (small ? 0.175 : 0.21) * H } : { x: 0.66 * W, footY: 0.93 * H, h: 0.3 * H },
    doorstep: port ? { x: 0.48 * W, footY: 0.965 * H, h: 0.11 * H } : { x: 0.46 * W, footY: 0.965 * H, h: 0.12 * H },
  };
}

function line(S, ln) {
  const { ctx } = S;
  ctx.save();
  ctx.strokeStyle = PAL.paper;
  ctx.lineWidth = Math.max(2, 3 * S.u);
  ctx.beginPath();
  for (let i = 0; i <= 40; i += 1) {
    const t = i / 40;
    const x = ln.x0 + (ln.x1 - ln.x0) * t;
    const y = ln.y0 + (ln.y1 - ln.y0) * t + Math.sin(Math.PI * t) * ln.sag;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

function stars(S, n, area, colour, size = 1) {
  const r = mulberry(S.seed * 3 + 1);
  for (let i = 0; i < n; i += 1) {
    const x = area[0] + r() * (area[2] - area[0]);
    const y = area[1] + r() * (area[3] - area[1]);
    const s = (8 + r() * 12) * S.u * size;
    S.form(() => F.starForm(300 + i, s), x, y, colour, { sdy: 3, sblur: 4, sdx: 2, rim: 0.8, strokes: 1, speck: 0 });
  }
}

/** a row of blocky houses between x0 and x1 standing on y */
function houses(S, x0, x1, base, hMin, hMax, colours, doorColour, seed, low = null) {
  const r = mulberry(seed);
  let x = x0;
  const out = [];
  while (x < x1) {
    const w = (70 + r() * 70) * S.u;
    let h = (hMin + r() * (hMax - hMin)) * S.u;
    if (low && x + w > low[0] && x < low[1]) h = Math.min(h, low[2] * S.u);
    const roof = r() < 0.55 ? 28 * S.u : 0;
    const c = colours[Math.floor(r() * colours.length)];
    const polys = moved(F.blockForm(seed + out.length, w, h, roof), x, base - h);
    S.sheet(polys, c, { sdx: 5, sdy: 8, sblur: 10, rim: 1.4 * S.u, strokes: 4, speck: 1 });
    // windows and a door
    const cols = Math.max(1, Math.floor(w / (34 * S.u)));
    for (let k = 0; k < cols; k += 1) {
      const wx = x + (w / cols) * (k + 0.5) - 8 * S.u;
      S.rect(wx, base - h + roof + 14 * S.u, 16 * S.u, 20 * S.u, PAL.lemon, { shadow: false, rim: 0.8, strokes: 1, speck: 0 });
    }
    S.rect(x + w / 2 - 9 * S.u, base - 34 * S.u, 18 * S.u, 34 * S.u, doorColour, { shadow: false, rim: 0.8, strokes: 1, speck: 0 });
    out.push({ x, w, h });
    x += w + (6 + r() * 10) * S.u;
  }
  return out;
}

/** a curved band like a jet of water: up from (x0, y0) over a peak and down to (x1, y1) */
function arcRibbon(x0, y0, x1, y1, peak, width) {
  const left = [];
  const right = [];
  const n = 18;
  const pts = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(Math.PI * t) * peak]);
  }
  for (let i = 0; i <= n; i += 1) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n, i + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / d;
    const ny = (b[0] - a[0]) / d;
    const wd = (width / 2) * Math.sin(Math.PI * (0.1 + 0.8 * (i / n)));
    left.push([pts[i][0] + nx * wd, pts[i][1] + ny * wd]);
    right.push([pts[i][0] - nx * wd, pts[i][1] - ny * wd]);
  }
  return [...left, ...right.reverse()];
}
const roundedBox = (x, y, w, h) => [[x, y], [x + w, y], [x + w * 1.2, y + h], [x - w * 0.2, y + h]];

const sun_ = (S, k = 1) => F.sunForm(8, 0.065 * Math.min(S.w, S.h * 1.2) * k).polys;

function lantern(S, x, y, r, colour) {
  // a soft glow of light through white paper
  const g = S.ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
  g.addColorStop(0, 'rgba(255,248,210,0.7)');
  g.addColorStop(1, 'rgba(255,248,210,0)');
  S.ctx.fillStyle = g;
  S.ctx.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
  S.disc(x, y, r, lighten(colour, 0.55), { sdx: 2, sdy: 4, sblur: 6, rim: 1, squash: 1.1, strokes: 1, speck: 0, scolour: 'rgba(5,5,40,0.5)' });
  S.disc(x, y + r * 0.1, r * 0.72, colour, { shadow: false, rim: 0.8, squash: 1.1, strokes: 2, speck: 0 });
  S.rect(x - r * 0.3, y - r * 1.25, r * 0.6, r * 0.28, PAL.ink, { shadow: false, rim: 0, strokes: 0, speck: 0 });
}

/**
 * Where the sun or moon goes, so that no sheet, figure or text well ever covers it.
 * mode: 'place' (four sheets hang on the line), 'story', 'rest', 'choice', or 'puzzle' (the frame covers the middle anyway).
 * k scales the light; x, y are its centre.
 */
export function lightFor(ch, mode, w, h) {
  const port = h > w;
  const y1 = { 1: 0.5, 2: 0.22, 3: 0.2, 4: 0.3, 5: 0.13 }[ch];
  if (mode === 'place') return port ? (ch >= 2 ? { x: 0.5 * w, y: (ch === 4 ? 0.125 : 0.1) * h, k: ch === 4 ? 0.5 : 0.7 } : { x: 0.5 * w, y: 0.69 * h, k: 0.72 }) : { x: 0.925 * w, y: ch === 1 ? 0.45 * h : ch === 3 ? 0.2 * h : 0.3 * h, k: ch === 4 ? 0.6 : 0.72 };
  if (mode === 'story') return port ? { x: 0.78 * w, y: ch === 1 ? 0.3 * h : 0.2 * h, k: 0.8 } : { x: (ch === 3 ? 0.3 : 0.52) * w, y: ch === 1 ? 0.5 * h : ch === 4 ? 0.3 * h : ch === 3 ? 0.15 * h : 0.26 * h, k: 0.85 };
  if (mode === 'choice') return port ? { x: 0.78 * w, y: 0.8 * h, k: 0.7 } : { x: 0.86 * w, y: ch === 2 ? 0.26 * h : 0.3 * h, k: 0.75 };
  if (mode === 'rest') return port ? { x: 0.115 * w, y: 0.2 * h, k: 0.45 } : { x: 0.6 * w, y: 0.6 * h, k: 0.62 };
  // a puzzle: the frame fills the middle, so a small sun or moon rises in the free left column
  if (mode === 'puzzle' && !port && ch !== 5) return { x: 0.1 * w, y: 0.52 * h, k: 0.42 };
  return { x: (port ? 0.7 : 0.8) * w, y: port && ch === 4 ? 0.28 * h : y1 * h, k: 1, fallback: true };
}

/** the cutting room as a close shot: white paper wall, big scissor-cut leaves and algae in ultramarine, vermilion and magenta, a lemon floor */
function cuttingRoomWhite(S, o) {
  const { w, h, u } = S;
  S.paperField(mix(PAL.paper, PAL.lemon, 0.12));
  S.form(() => F.leafForm(41, 0.46 * Math.min(w, h * 1.3), 1.0 * h), 0.04 * w, 0.4 * h, PAL.ultra, { rot: -18, rim: 1.6 * u });
  S.form(() => F.leafForm(47, 0.36 * Math.min(w, h * 1.3), 0.8 * h), 0.98 * w, 0.42 * h, PAL.vermilion, { rot: 22, rim: 1.6 * u });
  S.form(() => F.cloverForm(7, 0.3 * Math.min(w, h)), 0.5 * w, 0.2 * h, PAL.magenta, { rot: 20, sdy: 10, sblur: 14 });
  S.form(() => F.seaweed(13, 0.14 * w, 0.46 * h), 0.2 * w, 0.62 * h, PAL.leaf, {});
  S.form(() => F.starForm(19, 0.07 * Math.min(w, h)), 0.8 * w, 0.14 * h, PAL.lemon, { rot: 12 });
  S.form(() => F.hillForm(8, w * 1.1, 0.34 * h, 2, 0.2), 0.5 * w, 0.83 * h, PAL.lemon, { sdy: -6, sblur: 12 });
  S.sheet([rectPoly(-10, 0.9 * h, w + 20, 0.12 * h)], PAL.tangerine, { sdy: -5, sblur: 8, rim: 1.5 * u });
  S.sheet([rectPoly(-10, 0.9 * h, w + 20, 0.022 * h)], lighten(PAL.tangerine, 0.35), { shadow: false, rim: 0.8, strokes: 2 });
  if (!o.noLine) o.lines?.forEach((ln) => line(S, ln));
}

const PLACES = {
  1(S, o) {
    const { w, h, u } = S;
    // three looks of the same cutting room: dawn (rose), noon (sky) and a white wall of big cut-outs for the close shots
    const look = o.look || 'dawn';
    if (look === 'white') return cuttingRoomWhite(S, o);
    const field = look === 'noon' ? PAL.sky : PAL.rose;
    const sunC = look === 'noon' ? PAL.vermilion : PAL.lemon;
    S.paperField(field);
    // the half-risen sun behind the roofs, and long cut rays of dawn fanning across the sky
    const sx = S.lt.x;
    const sy = S.lt.fallback ? 0.52 * h : S.lt.y;
    for (let i = 0; i < 9; i += 1) {
      const a0 = Math.PI * (1.02 + i * 0.105);
      const a1 = a0 + 0.055;
      const len = Math.hypot(w, h) * 1.1;
      S.poly([[sx, sy], [sx + Math.cos(a0) * len, sy + Math.sin(a0) * len], [sx + Math.cos(a1) * len, sy + Math.sin(a1) * len]], i % 2 ? mix(field, PAL.paper, 0.38) : mix(field, look === 'noon' ? PAL.paper : PAL.lemon, 0.28), { shadow: false, rim: 0, strokes: 2, blotch: 0.4, speck: 0 });
    }
    const sun = F.sunForm(6, 0.1 * Math.min(w, h * 1.1) * S.lt.k);
    S.form(sun.polys, sx, sy, sunC, { rim: 2 * u });
    S.disc(sx, sy, 0.075 * Math.min(w, h * 1.1) * S.lt.k, lighten(sunC, 0.3), { shadow: false, rim: 0, strokes: 3 });
    stars(S, 8, [0.04 * w, 0.03 * h, 0.55 * w, 0.2 * h], PAL.paper, 0.8);
    // rooftops of ultramarine blocks
    houses(S, -20, w + 20, 0.72 * h, 70, 150, [PAL.ultra, PAL.deep, mix(PAL.ultra, PAL.deep, 0.5), PAL.vermilion], PAL.magenta, 21, [sx - 110 * S.lt.k * u, sx + 110 * S.lt.k * u, S.lt.fallback ? 150 : 46]);
    // the floor of the rooftop studio is lemon, the bench is tangerine
    S.form(() => F.hillForm(8, w * 1.1, 0.34 * h, 2, 0.2), 0.5 * w, 0.83 * h, PAL.lemon, { sdy: -6, sblur: 12 });
    S.sheet([rectPoly(-10, 0.9 * h, w + 20, 0.12 * h)], PAL.tangerine, { sdy: -5, sblur: 8, rim: 1.5 * u });
    S.sheet([rectPoly(-10, 0.9 * h, w + 20, 0.022 * h)], lighten(PAL.tangerine, 0.35), { shadow: false, rim: 0.8, strokes: 2 });
    // a vine of leaves up the left edge, a window of sky on the right
    for (let i = 0; i < 5; i += 1) S.form(() => F.leafForm(60 + i, 0.07 * w, 0.14 * h), (0.02 + (i % 2) * 0.03) * w, (0.82 - i * 0.14) * h, i % 2 ? PAL.leaf : darken(PAL.leaf, 0.15), { rot: i % 2 ? 40 : -40, sdy: 5, sblur: 6 });
    if (!o.noLine) o.lines?.forEach((ln) => line(S, ln));
  },
  2(S, o) {
    const { w, h, u } = S;
    S.paperField(PAL.sky);
    S.form(() => F.cloudForm(2, 0.5 * w, 0.2 * h), (S.lt.fallback ? 0.78 : 0.42) * w, 0.2 * h, PAL.paper, { sdy: 8, rim: 1 });
    S.form(() => F.cloudForm(9, 0.4 * w, 0.17 * h), 0.2 * w, 0.42 * h, PAL.paper, { sdy: 8, rim: 1 });
    // the street: houses of vermilion and ultramarine with magenta doors
    houses(S, -20, w + 20, 0.78 * h, 150, 300, [PAL.vermilion, PAL.ultra, mix(PAL.vermilion, PAL.magenta, 0.4), PAL.deep], PAL.magenta, 33);
    S.sheet([rectPoly(-10, 0.78 * h, w + 20, 0.25 * h)], mix(PAL.rose, PAL.paper, 0.35), { sdy: -6, sblur: 10 });
    S.sheet([rectPoly(-10, 0.78 * h, w + 20, 0.02 * h)], PAL.paper, { shadow: false, rim: 0.8 });
    for (let i = 0; i < 9; i += 1) S.rect((0.03 + i * 0.12) * w, 0.9 * h, 0.07 * w, 0.014 * h, PAL.paper, { shadow: false, rim: 0.6, strokes: 0 });
    // bunting across the street
    const cols = [PAL.lemon, PAL.leaf, PAL.paper, PAL.magenta];
    const n = S.port ? 8 : 14;
    const y0 = 0.1 * h;
    for (let i = 0; i < n; i += 1) {
      const t = (i + 0.5) / n;
      const x = t * w;
      const y = y0 + Math.sin(Math.PI * t) * 0.04 * h + t * 0.03 * h;
      const pw = (w / n) * 0.7;
      S.poly([[x - pw / 2, y], [x + pw / 2, y], [x, y + pw * 1.2]], cols[i % cols.length], { sdx: 3, sdy: 5, sblur: 6, rim: 1.2, strokes: 1, speck: 0 });
    }
    const ctx = S.ctx;
    ctx.save();
    ctx.strokeStyle = PAL.paper;
    ctx.lineWidth = 2.2 * u;
    ctx.beginPath();
    for (let i = 0; i <= 40; i += 1) {
      const t = i / 40;
      const px = t * w;
      const py = y0 + Math.sin(Math.PI * t) * 0.04 * h + t * 0.03 * h;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
    S.form(sun_(S, S.lt.k), S.lt.fallback ? 0.3 * w : S.lt.x, S.lt.fallback ? 0.2 * h : S.lt.y, PAL.lemon, { rim: 1.5 * u });
    if (!o.noLine) o.lines?.forEach((ln) => line(S, ln));
  },
  3(S, o) {
    const { w, h, u } = S;
    S.paperField(PAL.lemon);
    // warm arches along the back
    const n = S.port ? 3 : 5;
    for (let i = 0; i < n; i += 1) {
      const aw = (w / n) * 0.84;
      S.form(() => F.arch(40 + i, aw, 0.46 * h), ((i + 0.5) / n) * w, 0.45 * h, i % 2 ? PAL.tangerine : darken(PAL.tangerine, 0.08), { sdy: 6, sblur: 10, rim: 1.4 * u });
    }
    // tiled floor: ultramarine and white diamonds
    const fy = 0.58 * h;
    S.sheet([rectPoly(-10, fy, w + 20, h - fy + 10)], PAL.paper, { sdy: -6, sblur: 10, rim: 1.4 * u });
    const ctx = S.ctx;
    const t = 64 * u;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, fy + 4, w, h - fy);
    ctx.clip();
    for (let r = 0; r * t * 0.5 < h - fy + t; r += 1) {
      for (let c = -1; c * t < w + t; c += 1) {
        const x = c * t + (r % 2) * (t / 2);
        const y = fy + r * (t / 2);
        ctx.fillStyle = r % 2 ? PAL.ultra : mix(PAL.ultra, PAL.paper, 0.8);
        ctx.beginPath();
        ctx.moveTo(x, y - t / 2);
        ctx.lineTo(x + t / 2, y);
        ctx.lineTo(x, y + t / 2);
        ctx.lineTo(x - t / 2, y);
        ctx.closePath();
        ctx.fill();
      }
    }
    const g = grain();
    ctx.fillStyle = ctx.createPattern(g.dark, 'repeat');
    ctx.fillRect(0, fy, w, h - fy);
    ctx.fillStyle = ctx.createPattern(g.light, 'repeat');
    ctx.fillRect(0, fy, w, h - fy);
    ctx.restore();
    // the fountain: a basin, jets of paper waves
    const fx = (S.port ? 0.5 : 0.56) * w;
    const fb = 0.66 * h;
    const fr = 0.2 * Math.min(w, h * 1.3);
    S.disc(fx, fb, fr, PAL.paper, { squash: 0.3, sdy: 10, sblur: 12, rim: 1.4 });
    S.disc(fx, fb - 4, fr * 0.86, PAL.sky, { squash: 0.26, shadow: false, rim: 1 });
    S.sheet([roundedBox(fx - 0.018 * w, fb - 0.17 * h, 0.036 * w, 0.17 * h)], PAL.tangerine, { sdx: 3, sdy: 5, sblur: 6, rim: 1.2 });
    S.disc(fx, fb - 0.17 * h, 0.05 * w, PAL.paper, { squash: 0.35, sdy: 5, sblur: 6, rim: 1.2 });
    for (const [dx, peak, col] of [[-1, 0.22, PAL.sky], [0, 0.3, PAL.paper], [1, 0.22, PAL.sky], [-0.5, 0.26, PAL.paper], [0.5, 0.26, PAL.paper]]) {
      const x0 = fx;
      const y0 = fb - 0.18 * h;
      const x1 = fx + dx * fr * 0.78;
      const y1 = fb - 0.01 * h;
      S.sheet([arcRibbon(x0, y0, x1, y1, peak * h, 0.018 * w)], col, { sdx: 3, sdy: 5, sblur: 5, rim: 1, strokes: 1, speck: 0 });
    }
    // trees at the edges and long cut shadows from the low sun on the left
    const trunkW = 12 * u;
    for (const tx of [0.07, 0.94]) {
      S.sheet([rectPoly(tx * w - trunkW / 2, 0.42 * h, trunkW, 0.26 * h)], darken(PAL.tangerine, 0.25), { rim: 1, strokes: 1 });
      S.form(() => F.blob(9 + Math.floor(tx * 10), 0.2 * w, 0.28 * h, 9), tx * w, 0.4 * h, PAL.leaf, { rim: 1.4, sdy: 8, sblur: 10 });
    }
    S.castShadow([rectPoly(0.07 * w - 6, 0.5 * h, 12, 0.18 * h)], 0.68 * h, 1.7, 0.05, 'rgba(122,18,80,0.28)');
    // the low tangerine sun
    S.disc(S.lt.fallback ? 0.06 * w : S.lt.x, S.lt.fallback ? 0.2 * h : S.lt.y, 0.07 * Math.min(w, h) * S.lt.k, PAL.tangerine, { sdy: 6, sblur: 10, rim: 1.4 });
    if (!o.noLine) o.lines?.forEach((ln) => line(S, ln));
  },
  4(S, o) {
    const { w, h, u } = S;
    S.paperField(PAL.deep);
    // the dusk band: magenta and vermilion low in the sky
    S.form(() => F.waveBand(5, w * 1.1, 0.34 * h, 7), 0.5 * w, 0.62 * h, PAL.magenta, { sdy: -4, sblur: 10 });
    S.form(() => F.waveBand(6, w * 1.1, 0.22 * h, 6), 0.55 * w, 0.66 * h, PAL.vermilion, { sdy: -4, sblur: 10 });
    // the great lemon moon and its ring of ticks
    const mx = S.lt.fallback ? (S.port ? 0.62 : 0.68) * w : S.lt.x;
    const my = S.lt.fallback ? (S.port ? 0.28 : 0.3) * h : S.lt.y;
    const mr = (S.port ? 0.2 : 0.16) * w * S.lt.k;
    for (let i = 0; i < 20; i += 1) {
      const a = (i / 20) * Math.PI * 2;
      const r0 = mr * 1.12;
      const r1 = mr * 1.26;
      const da = 0.05;
      S.poly([[mx + Math.cos(a - da) * r0, my + Math.sin(a - da) * r0], [mx + Math.cos(a) * r1, my + Math.sin(a) * r1], [mx + Math.cos(a + da) * r0, my + Math.sin(a + da) * r0]], PAL.paper, { shadow: false, rim: 0.6, strokes: 0, speck: 0 });
    }
    S.disc(mx, my, mr, PAL.lemon, { sdy: 8, sblur: 12, rim: 2 * u });
    S.disc(mx - mr * 0.25, my - mr * 0.2, mr * 0.2, lighten(PAL.lemon, 0.3), { shadow: false, rim: 0, strokes: 1 });
    S.disc(mx + mr * 0.3, my + mr * 0.25, mr * 0.13, lighten(PAL.lemon, 0.22), { shadow: false, rim: 0, strokes: 1 });
    stars(S, S.port ? 12 : 16, [0.03 * w, 0.03 * h, S.port ? 0.4 * w : 0.5 * w, 0.44 * h], PAL.paper, 0.9);
    // the leaf hill and the picnic cloth
    S.form(() => F.hillForm(14, w * 1.1, 0.5 * h, 2, 0.38), 0.5 * w, 0.78 * h, PAL.leaf, { sdy: -8, sblur: 14 });
    S.form(() => F.hillForm(15, w * 1.1, 0.36 * h, 3, 0.4), 0.5 * w, 0.9 * h, darken(PAL.leaf, 0.22), { sdy: -8, sblur: 14 });
    const cx = (S.port ? 0.62 : 0.52) * w;
    const cy = (S.port ? 0.78 : 0.84) * h;
    const cw = 0.36 * w;
    const ch = 0.09 * h;
    S.poly([[cx - cw / 2 + 24 * u, cy - ch / 2], [cx + cw / 2 + 24 * u, cy - ch / 2], [cx + cw / 2 - 24 * u, cy + ch / 2], [cx - cw / 2 - 24 * u, cy + ch / 2]], PAL.vermilion, { sdy: 8, sblur: 10, rim: 1.4 });
    for (let i = 0; i < 6; i += 1) S.poly([[cx - cw / 2 + (i * 2 + 1) * cw / 12 + 20 * u, cy - ch / 2], [cx - cw / 2 + (i * 2 + 2) * cw / 12 + 20 * u, cy - ch / 2], [cx - cw / 2 + (i * 2 + 2) * cw / 12 - 20 * u, cy + ch / 2], [cx - cw / 2 + (i * 2 + 1) * cw / 12 - 20 * u, cy + ch / 2]], PAL.paper, { shadow: false, rim: 0.4, strokes: 0, speck: 0 });
    for (let i = 0; i < 3; i += 1) S.disc(cx - cw * 0.2 + i * cw * 0.2, cy - 4, 0.025 * w, PAL.tangerine, { squash: 0.8, sdy: 3, sblur: 4, rim: 1 });
    if (!o.noLine) o.lines?.forEach((ln) => line(S, ln));
  },
  5(S, o) {
    const { w, h, u } = S;
    // a clear violet field: the night is bright with lanterns, not a dark slab
    const violet = mix(PAL.magenta, PAL.ultra, 0.48);
    S.paperField(violet);
    S.sheet([rectPoly(-10, 0.62 * h, w + 20, 0.5 * h)], mix(violet, PAL.deep, 0.45), { sdy: -6, sblur: 12, rim: 0 });
    // the bays of the wall behind the figures, each lit by a warm glow and holding the pictures she has made (the real wall, not grey boxes)
    const cols = S.port ? 2 : 3;
    const rows = S.port ? 3 : 2;
    const gap = 12 * u;
    const bw = (w * 0.9 - gap * (cols - 1)) / cols;
    const bh = S.port ? h * 0.2 : h * 0.3;
    const y0 = S.port ? 0.24 * h : 0.28 * h;
    const solved = wallState.solved();
    const ctx0 = S.ctx;
    // behind a puzzle the board fills the screen: there the wall steps back and two big lanterns hang in the free left column
    const puzzleView = o.mode === 'puzzle';
    if (puzzleView) {
      lantern(S, 0.085 * w, 0.46 * h, 0.05 * Math.min(w, h * 1.3), PAL.tangerine);
      lantern(S, 0.12 * w, 0.64 * h, 0.04 * Math.min(w, h * 1.3), PAL.rose);
    }
    for (let r = 0; r < (puzzleView ? 0 : rows); r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const i = r * cols + c;
        const x = 0.05 * w + c * (bw + gap);
        const y = y0 + r * (bh + gap);
        const g = ctx0.createRadialGradient(x + bw / 2, y + bh / 2, 0, x + bw / 2, y + bh / 2, Math.max(bw, bh) * 0.75);
        g.addColorStop(0, 'rgba(255,216,31,0.55)');
        g.addColorStop(1, 'rgba(255,216,31,0)');
        ctx0.fillStyle = g;
        ctx0.fillRect(x - bw * 0.2, y - bh * 0.2, bw * 1.4, bh * 1.4);
        if (i < 5) {
          ctx0.save();
          ctx0.shadowColor = 'rgba(30,5,60,0.45)';
          ctx0.shadowBlur = 10 * u;
          ctx0.shadowOffsetY = 5 * u;
          ctx0.drawImage(paintBay(i + 1, Math.round(bw), Math.round(bh), S.dpr, solved), x, y, bw, bh);
          ctx0.restore();
        } else {
          S.rect(x, y, bw, bh, '#34489F', { sdy: 5, sblur: 8, rim: 1, strokes: 0, speck: 0, scolour: 'rgba(5,5,40,0.5)' });
        }
      }
    }
    // the quarter moon
    S.disc(0.14 * w, 0.13 * h, 0.07 * Math.min(w, h * 1.1), PAL.lemon, { sdy: 4, sblur: 8, rim: 1.4 });
    S.disc(0.14 * w + 0.03 * Math.min(w, h * 1.1), 0.13 * h - 0.01 * h, 0.065 * Math.min(w, h * 1.1), violet, { shadow: false, rim: 0, strokes: 0 });
    // strings of flat paper lanterns
    const cs = [PAL.tangerine, PAL.lemon, PAL.vermilion, PAL.sky, PAL.leaf, PAL.rose, PAL.magenta];
    const strings = S.port ? [[0.0, 0.06, 1.0, 0.16, 5], [0.0, 0.2, 1.0, 0.12, 5]] : [[0.2, 0.0, 1.0, 0.2, 7], [0.0, 0.16, 0.8, 0.04, 6]];
    strings.forEach(([x0, y0, x1, y1, n], si) => {
      const ctx = S.ctx;
      ctx.save();
      ctx.strokeStyle = PAL.paper;
      ctx.lineWidth = 2 * u;
      ctx.beginPath();
      for (let i = 0; i <= 30; i += 1) {
        const t = i / 30;
        const px = (x0 + (x1 - x0) * t) * w;
        const py = (y0 + (y1 - y0) * t) * h + Math.sin(Math.PI * t) * 0.04 * h;
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
      for (let i = 0; i < n; i += 1) {
        const t = (i + 0.5) / n;
        const px = (x0 + (x1 - x0) * t) * w;
        const py = (y0 + (y1 - y0) * t) * h + Math.sin(Math.PI * t) * 0.04 * h;
        lantern(S, px, py + 30 * u, (S.port ? 24 : 28) * u * (0.9 + 0.2 * ((i + si) % 3) / 2), cs[(i * 2 + si) % cs.length]);
      }
    });
    stars(S, 10, [0.3 * w, 0.02 * h, 0.98 * w, 0.26 * h], PAL.paper, 0.6);
    if (!o.noLine) o.lines?.forEach((ln) => line(S, ln));
  },
};

/** a place, painted for this screen. opts: { lines } washing lines to draw (place scene), { noLine } */
export function paintPlace(ch, w, h, dpr, opts = {}) {
  const S = new Stage(w, h, dpr, 100 + ch * 17);
  S.lt = lightFor(ch, opts.mode || 'puzzle', w, h);
  (PLACES[ch] || PLACES[1])(S, opts);
  S.light(0.18 * w, 0.1 * h, 0.75 * w, ch === 5 || ch === 4 ? 0.1 : 0.2);
  return { canvas: S.canvas };
}

export function paintWall(w, h, dpr) {
  // a white plaster wall with big cut-out leaves and algae in the corners and a floor of tiles: the wall of the festival is a bright place
  const S = new Stage(w, h, dpr, 77);
  const u = S.u;
  S.paperField(mix(PAL.paper, PAL.lemon, 0.22));
  S.form(() => F.leafForm(3, 0.5 * Math.min(w, h * 1.3), 0.95 * h), 0.06 * w, 0.42 * h, PAL.leaf, { rot: -24, rim: 1.6 * u, sdx: 8, sdy: 12, sblur: 16 });
  S.form(() => F.leafForm(8, 0.4 * Math.min(w, h * 1.3), 0.8 * h), 0.96 * w, 0.5 * h, PAL.magenta, { rot: 28, rim: 1.6 * u });
  S.form(() => F.seaweed(21, 0.16 * w, 0.62 * h), 0.03 * w, 0.78 * h, PAL.ultra, { rim: 1.4 * u });
  S.form(() => F.seaweed(22, 0.14 * w, 0.5 * h), 0.99 * w, 0.2 * h, PAL.vermilion, { rim: 1.4 * u, rot: 180 });
  S.form(() => F.cloverForm(5, 0.34 * Math.min(w, h)), 0.9 * w, 0.9 * h, PAL.lemon, { rot: 14 });
  if (w <= h) S.form(() => F.starForm(33, 0.07 * Math.min(w, h)), 0.5 * w, 0.045 * h, PAL.tangerine, { rot: 8 });
  if (w > h) {
    // festival bunting across the top of the wall, between Home and the toggles
    const x0 = 0.2 * w;
    const x1 = 0.8 * w;
    const n = 15;
    const cols = [PAL.lemon, PAL.leaf, PAL.paper, PAL.magenta, PAL.ultra, PAL.vermilion];
    const ctx = S.ctx;
    ctx.save();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    for (let i = 0; i <= 40; i += 1) {
      const t = i / 40;
      const px = x0 + (x1 - x0) * t;
      const py = 0.045 * h + Math.sin(Math.PI * t) * 0.035 * h;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
    for (let i = 0; i < n; i += 1) {
      const t = (i + 0.5) / n;
      const x = x0 + (x1 - x0) * t;
      const y = 0.045 * h + Math.sin(Math.PI * t) * 0.035 * h;
      const pw = ((x1 - x0) / n) * 0.74;
      S.poly([[x - pw / 2, y], [x + pw / 2, y], [x, y + pw * 1.15]], cols[i % cols.length], { sdx: 2, sdy: 4, sblur: 5, rim: 1, strokes: 1, speck: 0 });
    }
  }
  // the floor: tangerine boards under a lemon edge, where the people stand
  const fy = 0.9 * h;
  S.sheet([rectPoly(-10, fy, w + 20, h - fy + 10)], PAL.tangerine, { sdy: -5, sblur: 8, rim: 1.4 * u });
  S.sheet([rectPoly(-10, fy, w + 20, 0.018 * h)], PAL.lemon, { shadow: false, rim: 0.8, strokes: 1 });
  S.light(0.15 * w, 0.1 * h, 0.8 * w, 0.18);
  return { canvas: S.canvas };
}

export function paintStudio(w, h, dpr) {
  const S = new Stage(w, h, dpr, 88);
  S.paperField(PAL.sky);
  S.form(() => F.cloudForm(4, 0.4 * w, 0.14 * h), 0.8 * w, 0.1 * h, PAL.paper, { sdy: 6, rim: 1 });
  S.form(() => F.seaweed(9, 0.12 * w, 0.4 * h), 0.04 * w, 0.88 * h, PAL.magenta, {});
  S.form(() => F.seaweed(12, 0.1 * w, 0.34 * h), 0.97 * w, 0.9 * h, PAL.leaf, {});
  S.form(() => F.cloverForm(8, 0.28 * Math.min(w, h)), 0.88 * w, 0.2 * h, PAL.lemon, { rot: 12 });
  S.sheet([rectPoly(-10, 0.82 * h, w + 20, 0.25 * h)], PAL.tangerine, { sdy: -6, sblur: 10, rim: 1.4 });
  S.light(0.15 * w, 0.1 * h, 0.8 * w, 0.22);
  return { canvas: S.canvas };
}
export { mulberry, ellipsePoly, smoothPoly, alpha, cutEdge, tracePolys };
