// Buttons, wells and frames, all cut paper. Every button is a real <button>; its picture is a painted canvas
// behind a word, so the label stays sharp, readable by a screen reader, and measured against its shape.
import { PAL, paintPolys, makeCanvas, ellipsePoly, roundedPoly, cutEdge, mulberry, inkOn, darken, lighten, mix } from './paper.js';
import { drawIcon } from './icons.js';
import { bindPress } from '../../../press.js';

const SHAPES = {
  house: (w, h) => roundedPoly([[w / 2, 1], [w - 1, h * 0.3], [w - 1, h - 1], [1, h - 1], [1, h * 0.3]], 5),
  tab: (w, h) => roundedPoly([[1, 1], [w - h * 0.4, 1], [w - 1, h / 2], [w - h * 0.4, h - 1], [1, h - 1]], 5),
  circle: (w, h) => ellipsePoly(w / 2, h / 2, w / 2 - 1, h / 2 - 1, 44),
  rect: (w, h) => roundedPoly([[1, 1], [w - 1, 1], [w - 1, h - 1], [1, h - 1]], 4),
  trap: (w, h) => roundedPoly([[w * 0.1, 1], [w * 0.9, 1], [w - 1, h - 1], [1, h - 1]], 4),
  para: (w, h) => roundedPoly([[w * 0.16, 1], [w - 1, 1], [w * 0.84, h - 1], [1, h - 1]], 4),
  hex: (w, h) => roundedPoly([[w * 0.22, 1], [w * 0.78, 1], [w - 1, h / 2], [w * 0.78, h - 1], [w * 0.22, h - 1], [1, h / 2]], 5),
  sun: (w, h) => {
    const pts = [];
    for (let i = 0; i < 28; i += 1) {
      const a = (i / 28) * Math.PI * 2;
      const r = i % 2 ? 0.86 : 1;
      pts.push([w / 2 + Math.cos(a) * (w / 2 - 1) * r, h / 2 + Math.sin(a) * (h / 2 - 1) * r]);
    }
    return pts;
  },
  tag: (w, h) => roundedPoly([[1, 1], [w - h * 0.35, 1], [w - 1, h / 2], [w - h * 0.35, h - 1], [1, h - 1]], 3),
};

let ID = 0;

function paintShape(w, h, dpr, shape, colour, seed) {
  const cv = makeCanvas((w + 12) * dpr, (h + 12) * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.translate(6, 6);
  const base = (SHAPES[shape] || SHAPES.rect)(w, h);
  const polys = cutEdge([base], { seed, unit: Math.min(w, h), step: 0.5, side: 0.012, corner: 0.006, over: 0 });
  paintPolys(ctx, polys, colour, { seed, rim: 2.4, strokes: 5, blotch: 0.8, speck: 2 });
  return { cv, ctx };
}

/**
 * options: name (test hook), label, aria, icon, shape, colour, w, h, font ('text' | 'display'), size (px), repeat,
 * onPress, x, y (absolute left/top), iconSize, layout ('stack' | 'row'), className
 */
export function makeButton(app, o) {
  const w = o.w;
  const h = o.h;
  const dpr = app.dpr;
  const colour = o.colour || PAL.ultra;
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `pb ${o.className || ''}`;
  el.style.width = `${w}px`;
  el.style.height = `${h}px`;
  if (o.x != null) el.style.left = `${o.x}px`;
  if (o.y != null) el.style.top = `${o.y}px`;
  const label = o.label || '';
  el.setAttribute('aria-label', o.aria || label || o.name || 'button');
  if (o.name) el.dataset.name = o.name;
  ID += 1;
  const { cv, ctx } = paintShape(w, h, dpr, o.shape || 'rect', colour, ID * 7 + 3);
  cv.className = 'pb-bg';
  cv.style.width = `${w + 12}px`;
  cv.style.height = `${h + 12}px`;
  cv.setAttribute('aria-hidden', 'true');
  const ink = o.ink || inkOn(colour);
  if (o.icon) {
    const sz = o.iconSize || Math.round(Math.min(w, h) * (label ? 0.4 : 0.55));
    const tmp = makeCanvas(sz * 2 * dpr, sz * 2 * dpr);
    const tctx = tmp.getContext('2d');
    tctx.scale(dpr, dpr);
    drawIcon(tctx, o.icon, sz, sz, sz, ink);
    let ix = 6 + w / 2;
    let iy = 6 + (label ? h * (o.shape === 'sun' || o.shape === 'hex' ? 0.34 : 0.33) : h / 2);
    if (o.shape === 'house') iy = 6 + h * 0.4;
    if (o.layout === 'row') {
      ix = 6 + w - h * 0.55 - (o.iconPad || 0);
      iy = 6 + h / 2;
    }
    ctx.drawImage(tmp, ix - sz, iy - sz, sz * 2, sz * 2);
  }
  el.append(cv);
  if (label) {
    const span = document.createElement('span');
    span.className = `pb-label ${o.font === 'display' ? 'disp' : ''}`;
    span.textContent = label;
    span.style.color = ink;
    const size = o.size || (o.font === 'display' ? 22 : 17);
    span.style.fontSize = `${size}px`;
    if (o.layout === 'row') {
      const right = h * 0.55 + sizeOf(o) * 0.5 + (o.iconPad || 0);
      if (o.sub) {
        span.style.left = '0';
        span.style.right = `${right}px`;
        span.style.top = `${h * 0.17}px`;
        span.style.height = `${size + 4}px`;
        span.style.justifyContent = 'center';
        const sub = document.createElement('span');
        sub.className = 'pb-sub';
        sub.textContent = o.sub;
        sub.style.color = ink;
        sub.style.left = '0';
        sub.style.right = `${right}px`;
        sub.style.top = `${h * 0.17 + size + 10}px`;
        el.append(span, sub);
      } else {
        span.style.left = '0';
        span.style.right = `${right}px`;
        span.style.top = '0';
        span.style.bottom = '0';
        span.style.justifyContent = 'center';
        span.style.paddingLeft = '8px';
        el.append(span);
      }
    } else {
      span.style.left = '0';
      span.style.right = '0';
      if (o.wrap) {
        // a long name goes onto two lines, centred, rather than being shortened
        span.style.whiteSpace = 'normal';
        span.style.padding = '0 3px';
        span.style.lineHeight = '1.05';
      }
      const round = o.shape === 'sun' || o.shape === 'hex' || o.shape === 'circle';
      span.style.bottom = o.shape === 'house' ? '5px' : `${o.labelBottom ?? (round ? Math.max(9, h * 0.2) : Math.max(5, h * 0.07))}px`;
      span.style.justifyContent = 'center';
      el.append(span);
    }
  }
  if (o.onPress) bindPress(el, (e) => o.onPress(e), { repeat: !!o.repeat });
  return el;
}
const sizeOf = (o) => o.iconSize || Math.round(Math.min(o.w, o.h) * 0.4);

/** a text well: a sheet of paper, cut edge, slightly tilted */
export function paintPaper(w, h, dpr, { seed = 5, colour = PAL.paper, shadow = true, rim = 1.4 } = {}) {
  const pad = 14;
  const cv = makeCanvas((w + pad * 2) * dpr, (h + pad * 2) * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.translate(pad, pad);
  const base = roundedPoly([[1, 1], [w - 1, 1], [w - 1, h - 1], [1, h - 1]], 3);
  const polys = cutEdge([base], { seed, unit: 40, step: 0.8, side: 0.02, corner: 0.012, over: 0 });
  paintPolys(ctx, polys, colour, { seed, rim, shadow: shadow ? { dx: 3, dy: 6, blur: 8, colour: 'rgba(15,31,107,0.3)' } : null, strokes: 3, blotch: 0.4, speck: 0 });
  return cv;
}

/** a frame of two layered strips (lemon outside, ultramarine inside) with magenta corner triangles */
export function paintFrame(w, h, dpr, { outer = 24, inner = 14, seed = 9 } = {}) {
  const pad = 12;
  const cv = makeCanvas((w + pad * 2) * dpr, (h + pad * 2) * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.translate(pad, pad);
  const rand = mulberry(seed);
  const strips = (inset, t, colour, sd) => {
    const cut = (pts) => cutEdge([pts], { seed: sd + Math.floor(rand() * 1000), unit: 30, step: 0.9, side: 0.02, corner: 0.01, over: 0 });
    const x0 = inset;
    const y0 = inset;
    const x1 = w - inset;
    const y1 = h - inset;
    const list = [
      [[x0, y0], [x1 - t, y0], [x1 - 2 * t, y0 + t], [x0 + t, y0 + t]],
      [[x1, y0], [x1, y1 - t], [x1 - t, y1 - 2 * t], [x1 - t, y0 + t]],
      [[x1, y1], [x0 + t, y1], [x0 + 2 * t, y1 - t], [x1 - t, y1 - t]],
      [[x0, y1], [x0, y0 + t], [x0 + t, y0 + 2 * t], [x0 + t, y1 - t]],
    ];
    list.forEach((pts, i) => paintPolys(ctx, cut(pts), i % 2 ? darken(colour, 0.06) : colour, { seed: sd + i, rim: 1, shadow: { dx: 2, dy: 4, blur: 5, colour: 'rgba(7,16,74,0.35)' }, strokes: 3, blotch: 0.4, speck: 0 }));
  };
  strips(0, outer, PAL.lemon, 100);
  strips(outer * 0.62, inner, PAL.ultra, 200);
  const c = outer * 1.15;
  [[0, 0, 1, 1], [w, 0, -1, 1], [w, h, -1, -1], [0, h, 1, -1]].forEach(([x, y, sx, sy], i) => {
    paintPolys(ctx, [[[x, y], [x + sx * c, y], [x, y + sy * c]]], PAL.magenta, { seed: 300 + i, rim: 1, shadow: { dx: 2, dy: 3, blur: 4, colour: 'rgba(7,16,74,0.35)' }, strokes: 1, blotch: 0.3, speck: 0 });
  });
  return cv;
}

export const colourOf = { mix, lighten };
