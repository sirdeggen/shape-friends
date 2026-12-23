// The cut-paper studio: free play from the start. Cut a loop with a finger, or take a shape from the drawer;
// move it, turn it, size it, colour it, layer it. Sheets are saved by themselves.
import * as L from '../lattice.js';
import { SHAPES } from '../shapes.js';
import { PAL, makeCanvas, paintPolys, cutEdge, KIND_COLOUR } from '../art/paper.js';
import { paintStudio } from '../art/places.js';
import { paintFrame } from '../art/ui.js';
import { makeFigure } from '../art/figure.js';
import { pictureDialog, openCard } from './overlays.js';
import { miniWall } from '../art/mini.js';
import { LINES, nameLine, shapeName } from '../story.js';
import { PAPER_COLOURS, MAX_STUDIO_SHEETS } from '../save.js';

const SWATCH = { ultramarine: PAL.ultra, vermilion: PAL.vermilion, lemon: PAL.lemon, magenta: PAL.magenta, leaf: PAL.leaf, tangerine: PAL.tangerine, sky: PAL.sky, white: PAL.paper, ink: PAL.ink };
const SHEET_W = 600;
const SHEET_H = 450;
const MAX_SHAPES = 60;
const MAX_SHEETS = MAX_STUDIO_SHEETS;

// ---- geometry helpers ----
export function simplify(points, tol) {
  if (points.length < 3) return points.slice();
  const keep = new Array(points.length).fill(false);
  keep[0] = true;
  keep[points.length - 1] = true;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let best = -1;
    let bd = 0;
    const [x1, y1] = points[a];
    const [x2, y2] = points[b];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    for (let i = a + 1; i < b; i += 1) {
      // a closed loop has the same first and last point: measure from that point instead
      const d = len < 1e-6 ? Math.hypot(points[i][0] - x1, points[i][1] - y1) : Math.abs((points[i][0] - x1) * dy - (points[i][1] - y1) * dx) / len;
      if (d > bd) {
        bd = d;
        best = i;
      }
    }
    if (best >= 0 && bd > tol) {
      keep[best] = true;
      stack.push([a, best], [best, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}
export function polyArea(p) {
  let a = 0;
  for (let i = 0; i < p.length; i += 1) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % p.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
}
const smooth3 = (p) => p.map((q, i) => {
  const a = p[(i + p.length - 1) % p.length];
  const b = p[(i + 1) % p.length];
  return [(a[0] + q[0] * 2 + b[0]) / 4, (a[1] + q[1] * 2 + b[1]) / 4];
});
function inside(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const centred = (poly) => {
  let x = 0;
  let y = 0;
  poly.forEach(([a, b]) => { x += a; y += b; });
  x /= poly.length;
  y /= poly.length;
  return { poly: poly.map(([a, b]) => [a - x, b - y]), cx: x, cy: y };
};

/** the shapes of the drawer: every shape of the catalogue, a circle and a half circle */
export function drawerShapes() {
  const list = Object.keys(SHAPES).map((k) => {
    const loops = L.outline(L.fromRows(SHAPES[k].rows));
    const big = loops.reduce((a, b) => (a.length >= b.length ? a : b));
    const { poly } = centred(big.map(([x, y]) => [x * 36, y * 36]));
    return { id: k, name: SHAPES[k].name, poly, c: Object.keys(SWATCH).find((n) => SWATCH[n] === KIND_COLOUR[k]) || 'ultramarine', kind: k };
  });
  const circle = Array.from({ length: 36 }, (_, i) => [Math.cos((i / 36) * Math.PI * 2) * 64, Math.sin((i / 36) * Math.PI * 2) * 64]);
  const half = [...Array.from({ length: 19 }, (_, i) => [Math.cos(Math.PI + (i / 18) * Math.PI) * 72, Math.sin(Math.PI + (i / 18) * Math.PI) * 72 + 36])];
  list.push({ id: 'circle', name: 'circle', poly: circle, c: 'magenta', kind: null }, { id: 'half', name: 'half circle', poly: centred(half).poly, c: 'lemon', kind: null });
  return list;
}

/**
 * The first sheet she ever opens is not a blank rectangle: a big leaf, a circle and a half circle are already cut
 * and lie on it, ready to move, turn and colour. (Later sheets start empty.)
 */
export function starterShapes() {
  const n = 22;
  const leaf = [];
  for (let i = 0; i <= n; i += 1) leaf.push([-82 + (164 * i) / n, -40 * Math.sin((Math.PI * i) / n) ** 0.85]);
  for (let i = n - 1; i > 0; i -= 1) leaf.push([-82 + (164 * i) / n, 40 * Math.sin((Math.PI * i) / n) ** 0.85]);
  const circle = Array.from({ length: 36 }, (_, i) => [Math.cos((i / 36) * Math.PI * 2) * 52, Math.sin((i / 36) * Math.PI * 2) * 52]);
  const half = centred(Array.from({ length: 19 }, (_, i) => [Math.cos(Math.PI + (i / 18) * Math.PI) * 66, Math.sin(Math.PI + (i / 18) * Math.PI) * 66])).poly;
  const r = (poly) => poly.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
  return [
    { poly: r(leaf), c: 'leaf', x: SHEET_W * 0.3, y: SHEET_H * 0.55, rot: 330, flip: false, s: 1 },
    { poly: r(circle), c: 'magenta', x: SHEET_W * 0.68, y: SHEET_H * 0.34, rot: 0, flip: false, s: 1 },
    { poly: r(half), c: 'vermilion', x: SHEET_W * 0.7, y: SHEET_H * 0.74, rot: 0, flip: false, s: 1 },
  ];
}

export function enter(app, params) {
  const data = app.store.data;
  const { w, h, u } = app;
  const port = h > w;
  const phone = Math.min(w, h) < 500;
  const root = document.createElement('div');
  root.className = 'sf-scene';
  app.stage.append(root);
  app.info.scene = 'studio';
  app.info.puzzle = null;
  app.info.kind = null;
  app.info.phase = 'play';
  const bg = paintStudio(w, h, app.dpr).canvas;
  bg.className = 'sf-bg';
  bg.style.cssText = `width:${w}px;height:${h}px`;
  root.append(bg);
  app.chrome(root);
  const m = Math.max(12, app.ins.l);
  const mr = Math.max(12, app.ins.r);
  const mb = Math.max(12, app.ins.b);
  const back = params.back || ['title', {}];

  // ---- layout ----
  const big = phone ? 64 : 72;
  const sheetScale = port ? Math.min((w - 2 * m - 56) / SHEET_W, 1.2) : Math.min(1.5, (w - 112 - m - 268) / SHEET_W, (h - 100 - 100 - mb) / SHEET_H);
  const sw = Math.round(SHEET_W * sheetScale);
  const sh = Math.round(SHEET_H * sheetScale);
  const sx = port ? Math.round((w - sw) / 2) : m + 100;
  const sy = port ? Math.max(140, app.ins.t + 128) : Math.max(100, app.ins.t + 92);
  const sc = sw / SHEET_W;
  const fr = paintFrame(sw + 56, sh + 56, app.dpr, { outer: 22, inner: 11, seed: 41 });
  fr.style.cssText = `position:absolute;left:${sx - 40}px;top:${sy - 40}px;width:${sw + 80}px;height:${sh + 80}px;pointer-events:none;z-index:1`;
  root.append(fr);

  // ---- the sheet and its shapes ----
  let idx = Math.min(params.index ?? data.studio.length - 1, MAX_SHEETS - 1);
  let sheet = data.studio[idx] || { id: Math.random().toString(36).slice(2, 10), shapes: data.studio.length ? [] : starterShapes() };
  let sel = -1;
  let colour = 'ultramarine';
  let tool = 'cut';
  let undo = [];
  const sprites = new Map();
  const canvas = makeCanvas(sw * app.dpr, sh * app.dpr);
  const ctx = canvas.getContext('2d');
  canvas.className = 'sf-studio-sheet';
  canvas.style.cssText = `position:absolute;left:${sx}px;top:${sy}px;width:${sw}px;height:${sh}px;z-index:2;touch-action:none;filter:drop-shadow(3px 6px 8px rgba(15,31,107,0.35))`;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'The paper sheet');
  canvas.dataset.name = 'sheet';
  root.append(canvas);
  const overlay = makeCanvas(sw * app.dpr, sh * app.dpr);
  const octx = overlay.getContext('2d');
  overlay.style.cssText = `position:absolute;left:${sx}px;top:${sy}px;width:${sw}px;height:${sh}px;z-index:3;pointer-events:none`;
  root.append(overlay);

  function spriteFor(shape) {
    const q = Math.max(0.25, Math.round(shape.s * 4) / 4);
    const key = `${JSON.stringify(shape.poly)}|${shape.c}|${q}|${shape.flip}`;
    if (sprites.has(key)) return sprites.get(key);
    const polys = [shape.poly.map(([x, y]) => [x * q, y * q])];
    const b = polys[0].reduce((a, [x, y]) => ({ x0: Math.min(a.x0, x), y0: Math.min(a.y0, y), x1: Math.max(a.x1, x), y1: Math.max(a.y1, y) }), { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
    const pad = 10;
    const cw = Math.ceil(b.x1 - b.x0 + pad * 2);
    const ch = Math.ceil(b.y1 - b.y0 + pad * 2);
    const cv = makeCanvas(cw * sc * app.dpr, ch * sc * app.dpr);
    const c = cv.getContext('2d');
    c.scale(sc * app.dpr, sc * app.dpr);
    c.translate(pad - b.x0, pad - b.y0);
    const cut = cutEdge(polys, { seed: 5 + shape.poly.length, unit: 72 * q, step: 0.45, side: 0.016, corner: 0.01, over: 0 });
    const col = SWATCH[shape.c] || PAL.ultra;
    paintPolys(c, cut, col, { seed: 9 + shape.poly.length, rim: Math.max(1.2, 3 * q), strokes: 4, blotch: 0.7, speck: 1 });
    const sp = { cv, ox: pad - b.x0, oy: pad - b.y0, q };
    sprites.set(key, sp);
    if (sprites.size > 200) sprites.delete(sprites.keys().next().value);
    return sp;
  }
  function paintSheet() {
    ctx.setTransform(app.dpr, 0, 0, app.dpr, 0, 0);
    ctx.clearRect(0, 0, sw, sh);
    ctx.fillStyle = PAL.paper;
    ctx.fillRect(0, 0, sw, sh);
    // a little grain of paper
    ctx.fillStyle = 'rgba(120,110,90,0.035)';
    for (let i = 0; i < 160; i += 1) ctx.fillRect(((i * 97) % sw), ((i * 53) % sh), 5, 1);
    sheet.shapes.forEach((s, i) => {
      const sp = spriteFor(s);
      ctx.save();
      ctx.translate(s.x * sc, s.y * sc);
      ctx.rotate((s.rot * Math.PI) / 180);
      ctx.scale(s.flip ? -1 : 1, 1);
      ctx.scale(s.s / sp.q, s.s / sp.q);
      ctx.shadowColor = 'rgba(15,31,107,0.3)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 1.5;
      ctx.shadowOffsetY = 3;
      ctx.drawImage(sp.cv, -sp.ox * sc, -sp.oy * sc, sp.cv.width / app.dpr, sp.cv.height / app.dpr);
      ctx.restore();
      if (i === sel) {
        ctx.save();
        ctx.translate(s.x * sc, s.y * sc);
        ctx.rotate((s.rot * Math.PI) / 180);
        ctx.scale((s.flip ? -1 : 1) * s.s * sc, s.s * sc);
        ctx.setLineDash([6 / (s.s * sc), 5 / (s.s * sc)]);
        ctx.strokeStyle = PAL.lemon;
        ctx.lineWidth = 3 / (s.s * sc);
        ctx.beginPath();
        s.poly.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
    });
  }
  const toLocal = (s, px, py) => {
    // screen px (client) -> shape local coords
    const x = (px - sx) / sc - s.x;
    const y = (py - sy) / sc - s.y;
    const a = (-s.rot * Math.PI) / 180;
    let lx = (x * Math.cos(a) - y * Math.sin(a)) / s.s;
    const ly = (x * Math.sin(a) + y * Math.cos(a)) / s.s;
    if (s.flip) lx = -lx;
    return [lx, ly];
  };
  function hit(px, py) {
    for (let i = sheet.shapes.length - 1; i >= 0; i -= 1) {
      const s = sheet.shapes[i];
      const [lx, ly] = toLocal(s, px, py);
      if (inside(s.poly, lx, ly)) return i;
    }
    // a small shape still has a generous hit
    for (let i = sheet.shapes.length - 1; i >= 0; i -= 1) {
      const s = sheet.shapes[i];
      if (Math.hypot((px - sx) / sc - s.x, (py - sy) / sc - s.y) < 30) return i;
    }
    return -1;
  }
  const snapshot = () => {
    undo.push(JSON.stringify(sheet.shapes));
    if (undo.length > 20) undo.shift();
  };
  function save() {
    if (!sheet.shapes.length && !data.studio.includes(sheet)) return;
    app.store.soon((d) => {
      if (idx < 0 || idx >= d.studio.length) {
        if (d.studio.length >= MAX_SHEETS) d.studio.shift();
        d.studio.push(sheet);
        idx = d.studio.length - 1;
      } else d.studio[idx] = sheet;
    });
    drawStrip();
  }
  const change = (fn) => {
    snapshot();
    fn();
    paintSheet();
    save();
  };

  // ---- gestures on the sheet ----
  const pointers = new Map();
  let cutting = null;
  let drag = null;
  let pinch = null;
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && sel >= 0) {
      const [a, b] = [...pointers.values()];
      const s = sheet.shapes[sel];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x), s: s.s, rot: s.rot, snap: JSON.stringify(sheet.shapes) };
      drag = null;
      cutting = null;
      return;
    }
    const i = hit(e.clientX, e.clientY);
    if (i >= 0) {
      sel = i;
      const s = sheet.shapes[i];
      drag = { dx: s.x - (e.clientX - sx) / sc, dy: s.y - (e.clientY - sy) / sc, moved: false, snap: JSON.stringify(sheet.shapes) };
      paintSheet();
      syncTools();
    } else if (tool === 'cut') {
      sel = -1;
      cutting = { pts: [[e.clientX, e.clientY]] };
      paintSheet();
      syncTools();
    } else {
      sel = -1;
      paintSheet();
      syncTools();
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size >= 2 && sel >= 0) {
      const [a, b] = [...pointers.values()];
      const s = sheet.shapes[sel];
      s.s = Math.max(0.2, Math.min(4, pinch.s * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.d)));
      s.rot = (((pinch.rot + ((Math.atan2(b.y - a.y, b.x - a.x) - pinch.ang) * 180) / Math.PI) % 360) + 360) % 360;
      paintSheet();
      return;
    }
    if (cutting) {
      const last = cutting.pts[cutting.pts.length - 1];
      if (Math.hypot(e.clientX - last[0], e.clientY - last[1]) < 3) return;
      cutting.pts.push([e.clientX, e.clientY]);
      octx.setTransform(app.dpr, 0, 0, app.dpr, 0, 0);
      octx.clearRect(0, 0, sw, sh);
      octx.strokeStyle = PAL.ink;
      octx.lineWidth = 2.4;
      octx.lineCap = 'round';
      octx.setLineDash([2, 6]);
      octx.beginPath();
      cutting.pts.forEach(([x, y], i) => (i ? octx.lineTo(x - sx, y - sy) : octx.moveTo(x - sx, y - sy)));
      octx.stroke();
      return;
    }
    if (drag && sel >= 0) {
      const s = sheet.shapes[sel];
      const nx = (e.clientX - sx) / sc + drag.dx;
      const ny = (e.clientY - sy) / sc + drag.dy;
      if (!drag.moved && Math.hypot(nx - s.x, ny - s.y) < 4) return;
      drag.moved = true;
      s.x = Math.max(0, Math.min(SHEET_W, nx));
      s.y = Math.max(0, Math.min(SHEET_H, ny));
      paintSheet();
    }
  });
  const end = (e) => {
    pointers.delete(e.pointerId);
    if (pinch) {
      if (pointers.size < 2) {
        undo.push(pinch.snap);
        pinch = null;
        save();
      }
      return;
    }
    if (cutting) {
      const pts = cutting.pts;
      cutting = null;
      octx.setTransform(app.dpr, 0, 0, app.dpr, 0, 0);
      octx.clearRect(0, 0, sw, sh);
      finishCut(pts);
      return;
    }
    if (drag) {
      if (drag.moved) {
        undo.push(drag.snap);
        if (undo.length > 20) undo.shift();
        save();
      }
      drag = null;
    }
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  function finishCut(raw) {
    app.sounds.snip();
    if (raw.length < 4) return;
    let pts = simplify(raw, 5);
    if (pts.length < 3) return;
    if (pts.length > 48) pts = simplify(raw, 9).slice(0, 48);
    pts = smooth3(pts);
    if (polyArea(pts) < 1600) return;
    if (sheet.shapes.length >= MAX_SHAPES) {
      well.say([LINES.FULL]);
      return;
    }
    const { poly } = centred(pts.map(([x, y]) => [(x - sx) / sc, (y - sy) / sc]));
    snapshot();
    const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
    const my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    sheet.shapes.push({ poly: poly.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]), c: colour, x: (mx - sx) / sc, y: (my - sy) / sc, rot: 0, flip: false, s: 1 });
    sel = sheet.shapes.length - 1;
    paintSheet();
    syncTools();
    save();
  }

  function addFromDrawer(d) {
    if (sheet.shapes.length >= MAX_SHAPES) {
      well.say([LINES.FULL]);
      return;
    }
    app.sounds.snip();
    snapshot();
    sheet.shapes.push({ poly: d.poly.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]), c: d.kind ? d.c : colour, x: SHEET_W / 2 + (sheet.shapes.length % 5) * 14, y: SHEET_H / 2 + (sheet.shapes.length % 5) * 12, rot: 0, flip: false, s: 1 });
    sel = sheet.shapes.length - 1;
    paintSheet();
    syncTools();
    save();
    if (d.kind) {
      app.lines.say([{ who: 'narrator', text: nameLine(d.kind), tag: shapeName(d.kind) }], (l) => well.show(l));
    }
  }

  // ---- buttons ----
  const put = (b, z = 20) => {
    b.style.zIndex = String(z);
    root.append(b);
    return b;
  };
  const B = {};
  const mk = (name, o) => {
    B[name] = put(app.btn({ name, w: big, h: big, ...o }));
    return B[name];
  };
  let y = Math.max(12, app.ins.t) + 96;
  const tools = [
    ['cut', 'Cut', 'scissors', 'hex', PAL.magenta, () => { tool = 'cut'; syncTools(); }],
    ['shapes', 'Shapes', 'shapes', 'rect', PAL.deep, () => openDrawer()],
    ['move', 'Move', 'move', 'para', PAL.ultra, () => { tool = 'move'; syncTools(); }],
    ['undo', 'Undo', 'undo', 'trap', PAL.tangerine, () => doUndo(), true],
    ['new', 'New', 'new', 'rect', PAL.leaf, () => newSheet()],
  ];
  const acts = [
    ['turn', 'Turn', 'turn', 'circle', PAL.magenta, () => withSel((s) => { s.rot = (s.rot + 90) % 360; }), true],
    ['flip', 'Flip', 'flip', 'para', PAL.leaf, () => withSel((s) => { s.flip = !s.flip; s.rot = (360 - s.rot) % 360; }), true],
    ['bigger', 'Bigger', 'bigger', 'rect', PAL.sky, () => withSel((s) => { s.s = Math.min(4, s.s * 1.15); }), true],
    ['smaller', 'Smaller', 'smaller', 'rect', PAL.sky, () => withSel((s) => { s.s = Math.max(0.2, s.s / 1.15); }), true],
    ['front', 'Front', 'front', 'rect', PAL.vermilion, () => layer(1)],
    ['back', 'Back', 'back', 'rect', PAL.deepMag, () => layer(-1)],
    ['copy', 'Copy', 'copy', 'rect', PAL.lemon, () => copy()],
    ['bin', 'Bin', 'bin', 'trap', PAL.deepMag, () => bin()],
  ];
  const place = (list, x0, y0, perRow, gap = 8, step = big + gap) => list.forEach(([name, label, icon, shape, col, fn, rep], i) => {
    const b = mk(name, { label, icon, shape, colour: col, repeat: !!rep, onPress: fn, x: x0 + (i % perRow) * step, y: y0 + Math.floor(i / perRow) * step, size: 15 });
    b.dataset.sel = ['turn', 'flip', 'bigger', 'smaller', 'front', 'back', 'copy', 'bin'].includes(name) ? '1' : '';
  });
  const swatches = [];
  const mkSwatch = (name, x0, y0) => {
    const b = app.btn({ name: `colour:${name}`, aria: `Paper colour ${name}`, shape: 'circle', colour: SWATCH[name], w: 64, h: 64, x: x0, y: y0, ink: name === 'ink' ? PAL.paper : PAL.ink, onPress: () => pickColour(name) });
    b.style.zIndex = '20';
    root.append(b);
    swatches.push(b);
  };
  if (!port) {
    place(tools, m, y, 1, 10);
    // Turn and Flip and the rest are spaced apart; the paper colours are a drawer of pots in the right column
    place(acts, sx - 4, sy + sh + 28, 8, 6, big + 10);
    PAPER_COLOURS.forEach((name, i) => mkSwatch(name, sx + sw + 48 + (i % 3) * 74, sy + Math.floor(i / 3) * 74));
  } else if (!phone) {
    const rowY = sy + sh + 24;
    place(tools, Math.max(m, (w - (5 * big + 4 * 8)) / 2), rowY, 5, 8);
    place(acts, Math.max(m, (w - (8 * big + 7 * 6)) / 2), rowY + big + 12, 8, 6, big + 6);
    const swY = rowY + 2 * (big + 12) + 8;
    const total = PAPER_COLOURS.length * 66;
    PAPER_COLOURS.forEach((name, i) => mkSwatch(name, Math.max(m, (w - total) / 2) + i * 66, swY));
  } else {
    // a phone: rows which fit 366 px
    let ry = sy + sh + 14;
    place(tools, m, ry, 5, 8);
    ry += big + 8;
    place(acts, m, ry, 4, 8);
    ry += 2 * (big + 8) - 2;
    PAPER_COLOURS.forEach((name, i) => mkSwatch(name, m + (i % 5) * 70, ry + Math.floor(i / 5) * 68));
  }

  function syncTools() {
    for (const k of ['cut', 'move']) B[k].style.transform = tool === k ? 'translateY(-3px) scale(1.06)' : '';
    for (const b of Object.values(B)) if (b.dataset.sel === '1') b.classList.toggle('dim', sel < 0);
    swatches.forEach((b, i) => { b.style.transform = PAPER_COLOURS[i] === colour ? 'translateY(-4px) scale(1.12)' : ''; });
  }
  function withSel(fn) {
    if (sel < 0 || !sheet.shapes[sel]) {
      B.turn.classList.remove('pulse');
      return;
    }
    change(() => fn(sheet.shapes[sel]));
    app.sounds.turn();
  }
  function layer(d) {
    if (sel < 0) return;
    change(() => {
      const j = Math.max(0, Math.min(sheet.shapes.length - 1, sel + d));
      const [s] = sheet.shapes.splice(sel, 1);
      sheet.shapes.splice(j, 0, s);
      sel = j;
    });
  }
  function copy() {
    if (sel < 0 || sheet.shapes.length >= MAX_SHAPES) return;
    change(() => {
      const s = JSON.parse(JSON.stringify(sheet.shapes[sel]));
      s.x = Math.min(SHEET_W, s.x + 24);
      s.y = Math.min(SHEET_H, s.y + 24);
      sheet.shapes.push(s);
      sel = sheet.shapes.length - 1;
    });
    app.sounds.snip();
  }
  function bin() {
    if (sel < 0) return;
    change(() => {
      sheet.shapes.splice(sel, 1);
      sel = -1;
    });
    app.sounds.pat();
    syncTools();
  }
  function doUndo() {
    const last = undo.pop();
    if (!last) return;
    sheet.shapes = JSON.parse(last);
    sel = -1;
    paintSheet();
    syncTools();
    save();
    app.sounds.pat();
  }
  function pickColour(name) {
    colour = name;
    if (sel >= 0 && sheet.shapes[sel]) change(() => { sheet.shapes[sel].c = name; });
    app.sounds.pat();
    syncTools();
  }

  // ---- the drawer of shapes ----
  // the drawer says the same words as the puzzles (a wrong name taught here would undo the right one taught there)
  function openDrawer() {
    const items = drawerShapes();
    const cols = phone ? 3 : port ? 5 : 7;
    const rows = Math.ceil(items.length / cols);
    const cell = phone ? 112 : 128; // across
    const cellY = phone ? 94 : 112; // down
    const tw = cell - 8;
    const th = cellY - 8;
    const cw = cols * cell + 50;
    const chh = rows * cellY + 130;
    const c = openCard(app, root, { w: cw, h: chh, name: 'drawer', scroll: true });
    c.dim.style.zIndex = '40';
    c.el.style.zIndex = '41';
    c.x.style.zIndex = '43';
    c.body.style.padding = '18px 30px';
    const title = document.createElement('h2');
    title.textContent = 'Shapes';
    c.body.append(title);
    const made = [];
    const cardTop = (h - Math.min(chh, h - 24)) / 2;
    items.forEach((d, i) => {
      const x = (w - cw) / 2 + 25 + (i % cols) * cell + 2;
      const yy = cardTop + 100 + Math.floor(i / cols) * cellY;
      const b = app.btn({ name: `drawer:${d.id}`, label: d.name, shape: 'rect', colour: PAL.paper, w: tw, h: th, x, y: yy, size: 15, wrap: true, labelBottom: 6, onPress: () => { addFromDrawer(d); close(); } });
      const mini = makeCanvas(70 * app.dpr, 44 * app.dpr);
      const mc = mini.getContext('2d');
      mc.scale(app.dpr, app.dpr);
      const xs = d.poly.map((p) => p[0]);
      const ys = d.poly.map((p) => p[1]);
      const sc2 = Math.min(60 / (Math.max(...xs) - Math.min(...xs) || 1), 34 / (Math.max(...ys) - Math.min(...ys) || 1));
      const poly = [d.poly.map(([px, py]) => [35 + px * sc2, 22 + py * sc2])];
      paintPolys(mc, poly, SWATCH[d.c] || PAL.ultra, { seed: i + 3, rim: 1, shadow: null, strokes: 1, blotch: 0.2, speck: 0 });
      mini.style.cssText = `position:absolute;left:${6 + (tw - 70) / 2}px;top:${phone ? 4 : 8}px;width:70px;height:44px;pointer-events:none`;
      b.append(mini);
      b.style.zIndex = '42';
      root.append(b);
      made.push(b);
    });
    const close = () => {
      made.forEach((b) => b.remove());
      c.close();
      app.info.scene = 'studio';
    };
    c.dim.addEventListener('pointerdown', () => made.forEach((b) => b.remove()));
    c.x.addEventListener('pointerdown', () => made.forEach((b) => b.remove()));
  }

  // ---- sheets ----
  const strip = document.createElement('div');
  strip.className = 'sf-layer';
  strip.style.zIndex = '12';
  root.append(strip);
  const thumbW = phone ? 64 : port ? 88 : 66;
  const thumbH = Math.round(thumbW * 0.75);
  // sheets are shown a page at a time, newest page first: none is ever thrown away to make room
  const slots = Math.floor((w - 2 * m + 10) / (thumbW + 10));
  const PAGE = port ? Math.max(3, slots - 2) : 6; // in a row, the last two places are for Older and Newer; in the column two rows keep the buttons above Dot
  let page = 0;
  function drawStrip() {
    strip.textContent = '';
    const sheets = data.studio.slice();
    if (!sheets.includes(sheet) && sheet.shapes.length) sheets.push(sheet);
    const pages = Math.max(1, Math.ceil(sheets.length / PAGE));
    page = Math.max(0, Math.min(page, pages - 1));
    const end = sheets.length - page * PAGE;
    const first = Math.max(0, end - PAGE);
    const per = phone ? 99 : port ? PAGE : 3;
    const x0 = port ? m : sx + sw + 48;
    const y0 = port ? (phone ? h - mb - 68 : h - mb - (thumbH + 12)) : sy + 3 * 74 + 18;
    sheets.slice(first, end).forEach((s, k) => {
      const i = first + k;
      const b = app.btn({ name: `studio-sheet:${i}`, aria: `Sheet ${i + 1}`, shape: 'rect', colour: PAL.paper, w: Math.max(64, thumbW), h: Math.max(64, thumbH), x: x0 + (k % per) * (thumbW + 10), y: y0 + Math.floor(k / per) * (Math.max(64, thumbH) + 10), onPress: () => openSheet(i) });
      const t = makeCanvas(thumbW * app.dpr, thumbH * app.dpr);
      const tc = t.getContext('2d');
      tc.scale(app.dpr, app.dpr);
      const k2 = thumbW / SHEET_W;
      tc.fillStyle = PAL.paper;
      tc.fillRect(0, 0, thumbW, thumbH);
      for (const s2 of s.shapes) {
        tc.save();
        tc.translate(s2.x * k2, s2.y * k2);
        tc.rotate((s2.rot * Math.PI) / 180);
        tc.scale((s2.flip ? -1 : 1) * s2.s * k2, s2.s * k2);
        tc.fillStyle = SWATCH[s2.c] || PAL.ultra;
        tc.beginPath();
        s2.poly.forEach(([px, py], j) => (j ? tc.lineTo(px, py) : tc.moveTo(px, py)));
        tc.closePath();
        tc.fill();
        tc.restore();
      }
      t.style.cssText = `position:absolute;left:0;top:${(Math.max(64, thumbH) - thumbH) / 2}px;width:${thumbW}px;height:${thumbH}px;pointer-events:none;outline:${s === sheet ? `3px solid ${PAL.lemon}` : 'none'}`;
      b.append(t);
      b.style.zIndex = '12';
      strip.append(b);
    });
    if (pages > 1) {
      const rows = port ? 1 : Math.ceil((end - first) / per);
      const py = port ? y0 : y0 + rows * (Math.max(64, thumbH) + 10);
      const step = thumbW + 10;
      for (const [j, [name, icon, label, dir, ok]] of [['studio-older', 'arrowleft', 'Older', 1, page < pages - 1], ['studio-newer', 'arrow', 'Newer', -1, page > 0]].entries()) {
        const bw2 = port ? Math.max(64, thumbW) : 72;
        const pb = app.btn({ name, label, icon, shape: 'rect', colour: PAL.sky, w: bw2, h: 66, x: port ? x0 + (PAGE + j) * step : x0 + j * 80, y: py, size: 15, onPress: () => { page += dir; drawStrip(); } });
        pb.style.zIndex = '12';
        if (!ok) pb.classList.add('dim');
        strip.append(pb);
      }
    }
  }
  function openSheet(i) {
    if (data.studio[i] === sheet) return;
    app.store.flush();
    idx = i;
    sheet = data.studio[i];
    sel = -1;
    undo = [];
    paintSheet();
    syncTools();
    drawStrip();
  }
  function newSheet() {
    const fresh = () => {
      app.store.flush();
      sheet = { id: Math.random().toString(36).slice(2, 10), shapes: [] };
      idx = -1;
      sel = -1;
      undo = [];
      paintSheet();
      syncTools();
      drawStrip();
    };
    if (data.studio.length >= MAX_SHEETS && sheet.shapes.length) {
      pictureDialog(app, root, {
        line: { who: 'narrator', text: 'The shelf is full. Your oldest sheet will be put away.' },
        options: [
          { name: 'yes', word: 'New sheet', picture: miniWall(200, 150, app.dpr, { filled: 6 }), onPress: () => { data.studio.shift(); fresh(); } },
          { name: 'keep', word: 'Keep going', picture: miniWall(200, 150, app.dpr, { filled: 3 }), onPress: () => {} },
        ],
      });
      return;
    }
    if (sheet.shapes.length && !data.studio.includes(sheet)) save();
    fresh();
  }

  // ---- Dot, and a word ----
  // Dot stands at the bottom right in landscape; in portrait she peeks over the row of sheets at the right edge, and on a phone only her words show
  const dotH = Math.min(port ? 0.1 * h : 0.25 * h, 200);
  const dot = makeFigure(app, 'dot', dotH, { pose: 'idle', x: port ? w - mr - 40 : w - mr - 70, footY: port ? h - mb - 74 + 0.04 * h : h - 4, anim: 'sf-bounce' });
  if (phone) dot.el.style.display = 'none';
  dot.el.style.zIndex = '6';
  root.append(dot.el);
  function sayFirst() {
    if (!data.tips.includes('studio')) {
      app.save((d) => { d.tips.push('studio'); });
      app.lines.say([LINES.STUDIO], () => {});
      dotSay(LINES.STUDIO.text);
    }
  }
  const bubble = document.createElement('div');
  bubble.className = 'sf-bubble';
  bubble.setAttribute('aria-live', 'polite');
  // in portrait Dot's bubble sits at the top, beside Home and Back: at the bottom it covered the tools
  bubble.style.cssText = port
    ? `right:${mr + 10}px;top:${Math.max(12, app.ins.t) + 6}px;z-index:30;display:none;max-width:${Math.max(150, w - (m + 96 + 84 + 16) - mr - 10)}px`
    : `right:${mr + 10}px;bottom:${Math.min(0.25 * h, 200) + 14}px;z-index:30;display:none;max-width:${Math.min(320, w - 40)}px`;
  root.append(bubble);
  function dotSay(text) {
    bubble.textContent = text;
    bubble.style.display = '';
    app.after(() => { bubble.style.display = 'none'; }, 6000);
  }
  // the back button sits beside Home
  const backBtn = app.btn({ name: 'back', label: 'Back', icon: 'arrowleft', shape: 'para', colour: PAL.sky, w: 84, h: 72, x: m + 96, y: Math.max(12, app.ins.t), onPress: () => { app.store.flush(); app.go(back[0], back[1]); } });
  put(backBtn);
  // what Dot says is shown in her bubble and spoken
  const well = {
    say: (lines) => {
      dotSay(lines[0].text);
      return app.lines.say(lines, () => {});
    },
    show: (line) => line && dotSay(line.text),
  };
  paintSheet();
  syncTools();
  drawStrip();
  app.after(sayFirst, 600);
  app.setAmbient('title');
  return {
    exit() {
      app.store.flush();
      dot.destroy();
      root.remove();
    },
  };
}
