// The Festival Wall: five bays, one for each chapter, and one niche in the middle which waits for the last piece.
import * as E from '../engine.js';
import { PAL, makeCanvas, paintPolys, cutEdge, rectPoly, mix } from '../art/paper.js';
import { paintWall } from '../art/places.js';
import { paintFrame } from '../art/ui.js';
import { paintBay, bayLayout, BAY_FIELD } from '../art/bay.js';
import { pictureCanvas } from '../art/thumb.js';
import { makeFigure } from '../art/figure.js';
import { holeLoops } from '../art/sheet.js';
import { CHAPTERS, LINES } from '../story.js';
import { openCard } from './overlays.js';
import { makeWell } from './well.js';
import { sheetThumb } from '../art/sheetthumb.js';

export function wallLayout(W, H, ins, extraBottom = 0, extraLeft = 0, reached = 5) {
  const port = H > W;
  const phone = Math.min(W, H) < 500;
  const pad = Math.max(16, ins.l, ins.r);
  const top = Math.max(106, ins.t + 94);
  const bottom = Math.max(18, ins.b + 8) + extraBottom;
  const gap = 14;
  const fr = 40;
  // only the bays she has reached hang on the wall, with the niche: so the wall grows as she does
  const n = reached + 1;
  const cols = port ? (n <= 2 ? 1 : 2) : n <= 3 ? n : n === 4 ? 2 : 3;
  const rows = Math.ceil(n / cols);
  const cs = Math.floor(Math.min((W - 2 * pad - extraLeft - 2 * fr - (cols - 1) * gap) / cols, (H - top - bottom - 2 * fr - (rows - 1) * gap) / rows));
  const ww = cols * cs + (cols - 1) * gap + 2 * fr;
  const wh = rows * cs + (rows - 1) * gap + 2 * fr;
  const x0 = Math.round(extraLeft + (W - extraLeft - ww) / 2);
  // on a phone the frame stays high, so that Audrey has the floor below it
  const y0 = Math.round(phone ? top - 6 : top + (H - top - bottom - wh) / 2);
  // bays 1..5 and the niche, in reading order of the picture
  const order = reached < 5 ? [...Array.from({ length: reached }, (_, i) => i + 1), 'niche'] : port ? [1, 2, 3, 4, 5, 'niche'] : [1, 2, 3, 4, 'niche', 5];
  const cells = order.map((who, i) => ({ who, x: x0 + fr + (i % cols) * (cs + gap), y: y0 + fr + Math.floor(i / cols) * (cs + gap), w: cs, h: cs }));
  return { port, frame: { x: x0, y: y0, w: ww, h: wh }, cells, cs };
}

function paintNiche(w, h, dpr, { filled = false, seed = 4 } = {}) {
  const cv = makeCanvas(w * dpr, h * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  paintPolys(ctx, cutEdge([rectPoly(1, 1, w - 2, h - 2)], { seed, unit: 60, step: 0.8, side: 0.01, corner: 0.006, over: 0 }), '#34489F', { seed, rim: 1.5, shadow: { dx: 3, dy: 6, blur: 8, colour: 'rgba(7,16,74,0.4)' }, strokes: 4, blotch: 0.6, speck: 0 });
  const cell = Math.floor(Math.min(w, h) * 0.26);
  const ox = (w - 3 * cell) / 2;
  const oy = (h - 3 * cell) / 2;
  const chips = E.chipsAt('wob', 5, 0, 0);
  const loops = holeLoops(chips, cell, ox, oy, 6);
  if (filled) {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.6);
    g.addColorStop(0, 'rgba(255,216,31,0.55)');
    g.addColorStop(1, 'rgba(255,216,31,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    paintPolys(ctx, loops, PAL.vermilion, { seed: 9, rim: 2, shadow: { dx: 1, dy: 2, blur: 3, colour: 'rgba(7,16,74,0.4)' }, strokes: 5, blotch: 0.6, speck: 1 });
    for (const [dx, dy, r] of [[0.8, 1.2, 0.16], [1.55, 1.15, 0.12]]) {
      ctx.fillStyle = PAL.paper;
      ctx.beginPath();
      ctx.arc(ox + dx * cell, oy + dy * cell, r * cell, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.arc(ox + dx * cell + 1, oy + dy * cell, r * cell * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ox + 1.15 * cell, oy + 1.5 * cell, 0.3 * cell, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  } else {
    // the niche is lit from the start: a warm pool of light waits on the empty shape
    paintPolys(ctx, loops, '#22337F', { seed: 8, rim: 0, shadow: null, flat: true, strokes: 0, blotch: 0.4, speck: 0 });
    const g = ctx.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, w * 0.62);
    g.addColorStop(0, 'rgba(255,216,31,0.45)');
    g.addColorStop(1, 'rgba(255,216,31,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(251,248,240,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const l of loops) {
      l.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
    }
    ctx.stroke();
    ctx.restore();
  }
  cv.style.cssText = `width:${w}px;height:${h}px;display:block`;
  return cv;
}

/** The wall itself: the field, the frame, five bays and the niche. Returns the layout and the bay buttons. */
export function buildWall(app, root, { finale = false, extraBottom = 0, extraLeft = 0, interactive = true, zoom = () => {} } = {}) {
  const data = app.store.data;
  // only the chapters she has reached show a bay; at the end the whole wall is there
  const reached = finale || data.finale ? 5 : Math.max(1, data.chapter);
  const { w, h } = app;
  const bg = paintWall(w, h, app.dpr).canvas;
  bg.className = 'sf-bg';
  bg.style.cssText = `width:${w}px;height:${h}px`;
  root.append(bg);
  const Lw = wallLayout(w, h, app.ins, extraBottom, extraLeft, reached);
  const frame = paintFrame(Lw.frame.w, Lw.frame.h, app.dpr, { outer: 28, inner: 14, seed: 33 });
  frame.style.cssText = `position:absolute;left:${Lw.frame.x - 12}px;top:${Lw.frame.y - 12}px;width:${Lw.frame.w + 24}px;height:${Lw.frame.h + 24}px;pointer-events:none`;
  const inner = document.createElement('div');
  inner.style.cssText = `position:absolute;left:${Lw.frame.x + 14}px;top:${Lw.frame.y + 14}px;width:${Lw.frame.w - 28}px;height:${Lw.frame.h - 28}px;background:${mix(PAL.deep, PAL.ultra, 0.25)}`;
  root.append(inner, frame);
  for (const c of Lw.cells) {
    if (c.who === 'niche') {
      const cv = paintNiche(c.w, c.h, app.dpr, { filled: finale });
      cv.style.cssText += `;position:absolute;left:${c.x}px;top:${c.y}px;pointer-events:none`;
      root.append(cv);
      continue;
    }
    const cv = paintBay(c.who, c.w, c.h, app.dpr, data.solved);
    if (!interactive) {
      cv.style.cssText += `;position:absolute;left:${c.x}px;top:${c.y}px;pointer-events:none`;
      root.append(cv);
      continue;
    }
    const el = app.btn({ name: `bay:${c.who}`, aria: `Bay ${c.who}, ${CHAPTERS[c.who - 1].name}`, shape: 'rect', colour: BAY_FIELD[c.who], w: c.w, h: c.h, x: c.x, y: c.y, onPress: () => zoom(c.who) });
    el.firstChild.remove();
    cv.style.cssText += ';position:absolute;left:0;top:0;pointer-events:none';
    el.append(cv);
    el.style.filter = 'none';
    el.style.zIndex = '4';
    root.append(el);
  }
  return Lw;
}

export function enter(app, params) {
  const data = app.store.data;
  const { w, h } = app;
  const root = document.createElement('div');
  root.className = 'sf-scene';
  app.stage.append(root);
  app.info.scene = 'wall';
  app.info.puzzle = null;
  app.info.kind = null;
  app.info.phase = 'play';
  const finaleDone = data.finale || !!params.ending;
  const land = w > h;
  const phoneW = Math.min(w, h) < 500;
  const audH = land ? Math.min(0.24 * h, 190) : phoneW ? 0.2 * h : 0.19 * h;
  // Audrey keeps watch on the floor beside or below the wall, at about a fifth of the screen height
  const Lw = buildWall(app, root, { finale: finaleDone, extraBottom: (params.ending ? 112 : 0) + (!land && !phoneW ? 150 : 0), extraLeft: land ? 150 : 0, zoom: (n) => zoom(n) });
  app.chrome(root);
  const m = Math.max(12, app.ins.l);
  const back = params.back || ['title', {}];
  const backBtn = app.btn({ name: 'back', label: 'Back', icon: 'arrowleft', shape: 'para', colour: PAL.sky, w: 84, h: 72, x: m + 96, y: Math.max(12, app.ins.t), onPress: () => app.go(back[0], back[1]) });
  root.append(backBtn);
  const aud = makeFigure(app, 'audrey', audH, { pose: finaleDone ? 'cheer' : 'idle', x: land ? 78 : phoneW ? 0.2 * w : 0.15 * w, footY: h - Math.max(8, app.ins.b + 4) - (params.ending && !land ? 96 : 0), anim: 'sf-breathe' });
  aud.el.style.zIndex = '12';
  root.append(aud.el);
  // her newest cut-out from Free play hangs on the wall too, in a small frame beside Audrey: what she makes freely is part of the world
  const cut = [...data.studio].reverse().find((sh) => sh.shapes?.length);
  if (cut && !params.ending) {
    const fw = phoneW ? 128 : land ? 126 : 150;
    const fh = Math.round(fw * 0.75);
    const mb = Math.max(12, app.ins.b);
    const fx = land ? 12 + Math.max(0, app.ins.l) : w - Math.max(12, app.ins.r) - fw - 14;
    const fy = land ? Math.max(176, app.ins.t + 160) : h - mb - fh - 34;
    const hang = app.btn({ name: 'cutout', aria: 'Your newest cut-out. Open Free play', shape: 'rect', colour: PAL.paper, w: fw + 20, h: fh + 20, x: fx, y: fy, onPress: () => app.go('studio', { back: ['wall', {}] }) });
    hang.firstChild.remove();
    const fr = paintFrame(fw, fh, app.dpr, { outer: 9, inner: 6, seed: 61 });
    fr.style.cssText = `position:absolute;left:-12px;top:-12px;width:${fw + 24 + 20}px;height:${fh + 24 + 20}px;pointer-events:none`;
    const th = sheetThumb(cut, fw - 4, fh - 4, app.dpr);
    th.style.cssText = `position:absolute;left:12px;top:12px;width:${fw - 4}px;height:${fh - 4}px;pointer-events:none`;
    hang.append(th, fr);
    hang.style.zIndex = '12';
    hang.style.filter = 'drop-shadow(2px 5px 5px rgba(15,31,107,0.35))';
    root.append(hang);
  }
  let wob = null;
  const niche = Lw.cells.find((c) => c.who === 'niche');
  if (data.waiting.wobble && !finaleDone) {
    wob = makeFigure(app, 'wobble', 72, { pose: 'waiting', x: niche.x + niche.w * 0.5, footY: niche.y + niche.h + 2 });
    wob.el.dataset.name = 'wobble-door';
    wob.el.style.zIndex = '12';
    wob.el.style.pointerEvents = 'auto';
    wob.el.style.touchAction = 'none';
    wob.el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      app.save((s) => { s.waiting.wobble = false; });
      app.sounds.mend(523.25);
      wob.set('mended');
      wob.hop();
      app.lines.say([LINES.MEND_WOBBLE, LINES.MEND_WOBBLE_R], () => {});
    });
    root.append(wob.el);
  }

  // ---- zooming into a bay ----
  let zoomEl = null;
  function closeZoom() {
    zoomEl?.remove();
    zoomEl = null;
    app.info.scene = 'wall';
  }
  function zoom(n) {
    app.sounds.chord(n);
    app.info.scene = 'wall';
    closeZoom();
    const size = Math.min(w - 40, h - 130);
    const x = (w - size) / 2;
    const y = Math.max(104, (h - size) / 2 + 40);
    const layer = document.createElement('div');
    layer.className = 'sf-zoom';
    layer.style.cssText = 'position:absolute;inset:0;z-index:30';
    const dim = document.createElement('div');
    dim.className = 'sf-dim';
    layer.append(dim);
    const cv = paintBay(n, size, size, app.dpr, data.solved, { seed: 3 });
    cv.style.cssText += `;position:absolute;left:${x}px;top:${y}px;filter:drop-shadow(0 10px 18px rgba(7,16,74,0.5))`;
    layer.append(cv);
    const rects = bayLayout(size, size);
    CHAPTERS[n - 1].puzzles.forEach((pid, i) => {
      const r = rects[i];
      const done = !!data.solved[pid];
      const b = app.btn({ name: `panel:${pid}`, aria: done ? `${E.byId.get(pid).title}, finished` : `Picture ${pid}, not made yet`, shape: 'rect', colour: PAL.paper, w: r.w, h: r.h, x: x + r.x, y: y + r.y, onPress: () => (done ? sheet(pid) : app.sounds.pat()) });
      b.style.opacity = '0';
      b.style.filter = 'none';
      b.style.zIndex = '2';
      layer.append(b);
    });
    const close = app.btn({ name: 'zoomback', label: 'Wall', icon: 'wall', shape: 'rect', colour: PAL.deepMag, w: 84, h: 84, x: w - Math.max(12, app.ins.r) - 84, y: h - Math.max(12, app.ins.b) - 84, onPress: closeZoom });
    close.style.zIndex = '3';
    layer.append(close);
    root.append(layer);
    zoomEl = layer;
    app.info.scene = 'wall';
    layer.animate?.([{ opacity: 0, transform: 'scale(0.92)' }, { opacity: 1, transform: 'scale(1)' }], { duration: app.reduced ? 80 : 400, easing: 'ease-in-out' });
  }
  function sheet(pid) {
    const puzzle = E.byId.get(pid);
    const sw = Math.min(520, w - 24);
    const shh = 560;
    const c = openCard(app, root, { w: sw, h: shh, name: 'sheet' });
    c.dim.style.zIndex = '40';
    c.el.style.zIndex = '41';
    c.x?.remove();
    c.body.style.padding = '20px 24px';
    const pic = pictureCanvas(puzzle, data.solved[pid].p, sw - 80, 250, app.dpr);
    pic.style.display = 'block';
    pic.style.margin = '0 auto';
    const tag = document.createElement('h2');
    tag.style.cssText = 'font-size:24px;text-align:center;margin:6px 0 14px';
    tag.textContent = `${pid}  ${puzzle.title}`;
    c.body.append(pic, tag);
    const mk = (name, label, icon, colour, fn, x) => {
      const bw = Math.min(150, (sw - 60) / 3);
      const b = app.btn({ name, label, icon, shape: 'rect', colour, w: bw, h: 100, x: (w - sw) / 2 + 20 + x * (bw + 10), y: (h - shh) / 2 + shh - 124, size: 15, onPress: fn });
      b.style.zIndex = '42';
      root.append(b);
      return b;
    };
    const btns = [
      mk('look', 'Look', 'look', PAL.sky, () => { cleanup(); app.go('puzzle', { id: pid, view: true }); }, 0),
      mk('another', 'Another way', 'turn', PAL.leaf, () => { cleanup(); app.go('puzzle', { id: pid, fresh: true }); }, 1),
      mk('sheetback', 'Back', 'close', PAL.vermilion, () => { cleanup(); }, 2),
    ];
    const cleanup = () => {
      btns.forEach((b) => b.remove());
      c.close();
      app.info.scene = 'wall';
    };
    c.dim.addEventListener('pointerdown', () => btns.forEach((b) => b.remove()));
  }

  if (params.ending) {
    // the ending: three equal pictures and nothing else, no promise of more
    // the banner sits between Home and the toggles, whatever the width
    const gapL = Math.max(12, app.ins.l) + 84 + 12;
    const gapR = w - Math.max(12, app.ins.r) - 72 - 84 - 12;
    const bw0 = Math.min(420, gapR - gapL);
    const narrow = bw0 < 240;
    const card = makeWell(app, root, { x: gapL + (gapR - gapL - bw0) / 2, y: Math.max(12, app.ins.t) + (narrow ? 8 : 4), w: bw0, h: narrow ? 68 : 84 }, { size: narrow ? 24 : 30, name: 'end', zIndex: 25 });
    card.show({ who: 'narrator', text: 'The End', tag: 'Shape Friends' });
    if (narrow) card.el.querySelectorAll('.sf-tag').forEach((t) => t.remove());
    card.text.style.fontFamily = "'Bowlby One', Andika, sans-serif";
    card.text.style.justifyContent = 'center';
    card.text.style.fontSize = narrow ? '24px' : '32px';
    card.text.style.paddingTop = '0';
    card.text.style.paddingBottom = '0';
    card.speaker.style.display = 'none';
    card.text.style.paddingRight = '0';
    const bw = Math.min(210, (w - 60) / 3);
    const y = h - 100 - Math.max(12, app.ins.b);
    const items = [
      { name: 'stay', label: 'Stay and look', icon: 'look', colour: PAL.sky, onPress: () => { card.destroy(); items.forEach((i2) => i2.el.remove()); } },
      { name: 'free', label: 'Free play', icon: 'scissors', colour: PAL.magenta, onPress: () => app.go('studio', { back: ['wall', {}] }) },
      { name: 'again', label: 'Hear it again', icon: 'speaker', colour: PAL.leaf, onPress: () => app.go('story', { key: 'F2', then: ['wall', { ending: true }] }) },
    ];
    items.forEach((it, i) => {
      it.el = app.btn({ ...it, shape: 'rect', w: bw, h: 84, size: 15, x: (w - (3 * bw + 20)) / 2 + i * (bw + 10), y, font: 'text' });
      it.el.style.zIndex = '26';
      root.append(it.el);
    });
    app.sounds.finale();
    aud.hop();
  }
  app.setAmbient(5);
  return {
    exit() {
      aud.destroy();
      wob?.destroy();
      root.remove();
    },
  };
}
