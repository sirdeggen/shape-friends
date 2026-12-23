// The puzzle screen: a white sheet with a hole, loose paper in a tray, and the paper itself as the control of
// error. A piece is flat when it fits the hole exactly, proud when it does not. Nothing is ever red or wrong.
import * as E from '../engine.js';
import * as L from '../lattice.js';
import { SHAPES } from '../shapes.js';
import { PAL, makeCanvas, pieceSprite, pieceHit, incentre, colourOf, paintPolys, cutEdge, roundedPoly, mix, PAD, tracePolys } from '../art/paper.js';
import { paintFrame } from '../art/ui.js';
import { paintPlace } from '../art/places.js';
import { paintStencil, paintMirrorSheet, paintPrint, paintWheelSheet, wedgeSprite, span, polar, holeLoops, wedgeFace } from '../art/sheet.js';
import { makeFigure } from '../art/figure.js';
import { puzzleLayout, trayPack } from '../layout.js';
import { paintDetails } from '../art/details.js';
import { makeWell } from './well.js';
import { CHAPTERS, oddLine, puzzleLines, LINES, nameLine, shapeName, RIGHT_ANGLE_LINE, WHEEL_NAMES } from '../story.js';
import { SIDE_NOTE, wheelNote } from '../sound.js';

const MIN_DRAG = 8;
const seedOf = (uid, id) => (E.hash(uid + id) % 900) + 1;

/** the fewest button presses from one look to another: { flip, turns, cost } (flip first, then turns) */
export function planTurns(kind, from, to) {
  let best = null;
  for (let o = 0; o < 8; o += 1) {
    if (!E.sameLook(kind, o, to)) continue;
    const flip = (o & 4) !== (from & 4);
    let r0 = from & 3;
    if (flip) r0 = (4 - r0) & 3;
    const turns = ((o & 3) - r0 + 4) & 3;
    const cost = (flip ? 1 : 0) + turns;
    if (!best || cost < best.cost) best = { flip, turns, cost };
  }
  return best;
}

export function waitingKinds(data, puzzle) {
  const set = new Set();
  if (data.waiting.wobble) set.add('wob');
  if (data.waiting.twelfth && puzzle.type === 'wheel') {
    set.add('twelfth');
    set.add('innerTwelfth');
  }
  return set;
}

function placeSolution(st, pz, p) {
  if (pz.type === 'wheel') {
    for (const e of p) {
      const pc = st.pieces.find((q) => q.k === e.id && q.at !== 'board');
      if (pc) Object.assign(pc, { at: 'board', start: e.start, rin: pc.ring, proud: false });
    }
  } else {
    for (const [k, o, dx, dy] of p) {
      const pc = st.pieces.find((q) => q.k === k && q.at !== 'board');
      if (pc) Object.assign(pc, { at: 'board', o, x: dx, y: dy, proud: false });
    }
  }
}

export function enter(app, params) {
  const puzzle = E.byId.get(params.id) || E.byId.get('1.1');
  const id = puzzle.id;
  if (id === '4.2' && app.store.data.choices.c4 === 0 && !app.store.data.solved['4.2']) {
    app.go('choice', { key: 'c4', then: ['puzzle', { id: '4.2' }] });
    return { exit() {} };
  }
  const isFinale = id === 'F';
  const ch = puzzle.ch;
  const chapter = CHAPTERS[ch - 1];
  const kind = puzzle.type;
  const wheel = kind === 'wheel';
  const mirror = kind === 'mirror';
  const store = app.store;
  const data = store.data;
  const W = app.w;
  const H = app.h;
  const dpr = app.dpr;
  const root = document.createElement('div');
  root.className = 'sf-scene sf-puzzle';
  app.stage.append(root);
  const alive = { v: true };
  const timers = new Set();
  const later = (fn, ms) => {
    const t = setTimeout(() => {
      timers.delete(t);
      if (alive.v) fn();
    }, ms);
    timers.add(t);
    return t;
  };

  // ---- state: reuse, restore, show the finished picture, or deal ----
  const waiting = waitingKinds(data, puzzle);
  const solved = data.solved[id];
  const wantFresh = !!params.fresh;
  const freshAttempt = params.attempt;
  delete params.fresh;
  delete params.attempt;
  let state = null;
  let viewOnly = false;
  if (params.view && solved) {
    viewOnly = true;
  } else if (app.puz && app.puz.id === id && !wantFresh) {
    state = app.puz;
  } else if (!wantFresh && data.current && data.current.id === id) {
    state = E.restore(puzzle, data.current, waiting);
  } else if (!wantFresh && solved && !data.current) {
    viewOnly = true;
  }
  if (viewOnly) {
    state = E.deal(puzzle, 0, new Set());
    placeSolution(state, puzzle, solved.p);
  }
  if (!state) {
    const attempt = wantFresh ? (freshAttempt ?? ((data.current && data.current.id === id ? data.current.attempt : (app.puz?.attempt ?? 0)) + 1)) : 0;
    state = E.deal(puzzle, attempt, waiting);
  }
  app.puz = viewOnly ? null : state;
  const dealt = E.deal(puzzle, state.attempt, waiting); // the geometry of the tray never changes

  // ---- layout ----
  const size = wheel ? { w: 5, h: 5 } : E.boardSize(puzzle);
  const Ly = puzzleLayout(W, H, app.ins, size, { door: waiting.size > 0, wheel, pieces: dealt.pieces.length });
  const cell = Ly.cell;
  const mode = Ly.mode;
  const board = wheel ? null : E.boardChips(puzzle);
  const sh = Ly.sheet;
  const R = wheel ? Math.floor((Math.min(sh.w, sh.h) / 2) * 0.94) : 0;
  const disc = wheel ? { cx: sh.x + sh.w / 2, cy: sh.y + sh.h / 2 } : null;
  const origin = Ly.origin;
  const needsTurn = ch >= 2 && !wheel;
  const needsFlip = !wheel && (ch > 2 || id === '2.3' || id === '2.4');

  app.info.puzzle = id;
  app.info.chapter = ch;
  app.info.kind = kind;
  app.info.scene = 'puzzle';
  app.info.phase = viewOnly ? 'won' : 'play';
  app.info.total = puzzle.solution.length;

  // ---- background, frame, mat, sheet ----
  const bgCv = paintPlace(ch, W, H, dpr, { noLine: true, mode: 'puzzle' }).canvas;
  bgCv.className = 'sf-bg';
  bgCv.style.cssText = `width:${W}px;height:${H}px;z-index:0`;
  root.append(bgCv);
  const pos = (cv, r, z, extra = '') => {
    cv.style.cssText = `position:absolute;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;z-index:${z};pointer-events:none;${extra}`;
    root.append(cv);
    return cv;
  };
  const fr = paintFrame(Ly.frame.w, Ly.frame.h, dpr, { seed: 5 + ch });
  fr.style.cssText = `position:absolute;left:${Ly.frame.x - 12}px;top:${Ly.frame.y - 12}px;width:${Ly.frame.w + 24}px;height:${Ly.frame.h + 24}px;z-index:1;pointer-events:none`;
  root.append(fr);
  const mat = makeCanvas(sh.w * dpr, sh.h * dpr);
  {
    const c = mat.getContext('2d');
    c.scale(dpr, dpr);
    c.fillStyle = ['#FFF1A8', '#D4E4FF', '#CFEBD6', '#CCD3F7', '#F2C9DD'][ch - 1];
    c.fillRect(0, 0, sh.w, sh.h);
  }
  pos(mat, sh, 2);
  const tab = document.createElement('div');
  tab.className = 'sf-tabtitle';
  tab.style.cssText = `left:${Ly.tab.x}px;top:${Ly.frame.y - 6}px;width:${Ly.tab.w}px;height:${mode === 'phone' ? 34 : 44}px;z-index:9`;
  tab.textContent = puzzle.title;
  tab.dataset.name = 'title';
  root.append(tab);
  tab.style.fontSize = `${Math.max(16, Math.min(22, Math.floor(((Ly.tab.w - 20) / Math.max(10, puzzle.title.length)) * 1.55)))}px`;

  const ox = origin.x - sh.x;
  const oy = origin.y - sh.y;
  const tones = [[PAL.tangerine, PAL.magenta], [PAL.ultra, PAL.vermilion], [PAL.leaf, PAL.lemon], [PAL.magenta, PAL.ultra], [PAL.vermilion, PAL.ultra]][ch - 1];
  let sheetCv;
  let baseCv = null;
  let printCv = null;
  if (kind === 'cover') {
    const guides = ch === 1 ? puzzle.solution.map(([k, o, dx, dy]) => L.outline(E.chipsAt(k, o, dx, dy))) : null;
    const st = paintStencil({ w: sh.w, h: sh.h, dpr, cell, ox, oy, chips: [...board], guides, seed: 5 + ch, tones });
    baseCv = st.base;
    sheetCv = st.sheet;
    pos(baseCv, sh, 3);
  } else if (mirror) {
    sheetCv = paintMirrorSheet({ w: sh.w, h: sh.h, dpr, cell, ox, oy, axis: puzzle.axis, rows: puzzle.board.length, seed: 9, tones }).sheet;
    printCv = paintPrint({ w: sh.w, h: sh.h, dpr, cell, ox, oy, chips: [...board] });
  } else {
    const ws = paintWheelSheet({ w: sh.w, h: sh.h, dpr, cx: disc.cx - sh.x, cy: disc.cy - sh.y, R, rings: puzzle.rings, seed: 11, tones });
    baseCv = ws.base;
    sheetCv = ws.sheet;
    pos(baseCv, sh, 3);
  }
  const sheetEl = pos(sheetCv, sh, mirror ? 3 : 5, 'filter:drop-shadow(4px 8px 10px rgba(15,31,107,0.35));transform-origin:50% 0');
  if (printCv) pos(printCv, sh, 6, 'opacity:0;transition:opacity .5s');

  // ---- layers ----
  const mkLayer = (z) => {
    const l = document.createElement('div');
    l.className = 'sf-layer';
    l.style.zIndex = String(z);
    return l;
  };
  const layerFlat = mkLayer(4);
  const layerHint = mkLayer(9);
  const layerTop = mkLayer(10);
  root.append(layerFlat, layerHint, layerTop);

  // ---- Audrey ----
  const audrey = makeFigure(app, 'audrey', Ly.audrey.h, { pose: 'idle', x: Ly.audrey.x, footY: Ly.audrey.footY, anim: 'sf-breathe' });
  audrey.el.style.zIndex = '8';
  root.append(audrey.el);
  let audreyTimer = 0;
  let lastInput = performance.now();
  const idleSince = () => performance.now() - lastInput;
  const audreyDo = (pose, ms = 1800) => {
    audrey.set(pose);
    clearTimeout(audreyTimer);
    audreyTimer = later(() => audrey.set(idleSince() > 12000 ? 'thinking' : 'idle'), ms);
  };

  // ---- the text well ----
  const well = makeWell(app, root, Ly.well, { size: 24, name: 'well' });

  // ---- chrome ----
  const chrome = {};
  const put = (b, z = 20) => {
    b.style.zIndex = String(z);
    root.append(b);
    return b;
  };
  const bt = Ly.buttons;
  const place = (name, o) => put(app.btn({ name, x: bt[name].x, y: bt[name].y, w: bt[name].w, h: bt[name].h, ...o }));
  chrome.home = place('home', { label: 'Home', icon: 'home', shape: 'house', colour: PAL.ultra, onPress: () => {
    app.lines.cancel();
    store.flush();
    app.onHome();
  } });
  chrome.table = place('table', { label: 'Table', aria: 'Back to the table', icon: 'table', shape: 'para', colour: PAL.deepMag, onPress: () => leave() });
  chrome.undo = place('undo', { label: 'Undo', icon: 'undo', shape: 'trap', colour: PAL.tangerine, repeat: true, onPress: () => doUndo() });
  const waitingFriend = () => state.pieces.some((p) => p.at === 'doorstep');
  const helpIcon = () => (waitingFriend() ? (wheel ? 'dotface' : 'quadface') : 'wobbleface');
  const makeHelp = () => place('help', { label: 'Help', icon: helpIcon(), shape: 'circle', colour: PAL.lemon, onPress: () => doHint() });
  chrome.help = makeHelp();
  if (needsTurn) chrome.turn = place('turn', { label: 'Turn', icon: 'turn', shape: 'circle', colour: PAL.magenta, repeat: true, onPress: () => doTool('turn') });
  if (needsFlip) chrome.flip = place('flip', { label: 'Flip', icon: 'flip', shape: 'para', colour: PAL.leaf, repeat: true, onPress: () => doTool('flip') });
  if (mirror) chrome.fold = place('fold', { label: 'Fold', icon: 'fold', shape: 'rect', colour: PAL.ultra, onPress: () => doFold() });
  chrome.sound = place('sound', { label: 'Sound', icon: 'sound', shape: 'rect', colour: PAL.sky, onPress: () => toggleSetting('sound') });
  chrome.voice = place('voice', { label: 'Voice', icon: 'voice', shape: 'rect', colour: PAL.sky, onPress: () => toggleSetting('voice') });
  function syncToggles() {
    for (const k of ['sound', 'voice']) {
      const on = data.settings[k] !== false;
      chrome[k].classList.toggle('pb-off', !on);
      chrome[k].setAttribute('aria-label', `${k === 'sound' ? 'Sound' : 'Voice'} ${on ? 'on' : 'off'}`);
    }
  }
  function toggleSetting(k) {
    app.save((d) => { d.settings[k] = !d.settings[k]; });
    syncToggles();
    if (k === 'sound') {
      app.sounds.stopAmbient();
      if (data.settings.sound) {
        app.sounds.bell(523.25);
        app.resumeAmbient();
      }
    } else if (!data.settings.voice) app.lines.cancel();
  }
  syncToggles();
  for (const k of ['turn', 'flip']) chrome[k]?.classList.add('dim');

  // ---- piece views ----
  const views = new Map();
  let zTop = 20;
  let sel = null;
  const held = new Map();

  const pack = (() => {
    const boxes = dealt.pieces.map((p) => {
      if (wheel) {
        // the bounding box of the wedge standing upright (its middle line pointing up), in quarter-radii
        const [r0, r1] = span(p, puzzle.rings);
        const mid = p.len * 15;
        const pts = [];
        const n = Math.max(4, p.len * 4);
        for (let i = 0; i <= n; i += 1) {
          const a = ((i / n) * p.len * 30 - mid);
          pts.push(polar(0, 0, R * r1, a));
          pts.push(polar(0, 0, R * r0, a));
        }
        const xs = pts.map((q) => q[0]);
        const ys = pts.map((q) => q[1]);
        return { w: (Math.max(...xs) - Math.min(...xs)) / (R / 4) + 0.3, h: (Math.max(...ys) - Math.min(...ys)) / (R / 4) + 0.3 };
      }
      const b = E.lookBox(p.k, p.o);
      return { w: b.w, h: b.h, m: needsTurn ? Math.max(b.w, b.h) : b.w };
    });
    const rect = { w: Ly.piecesRect.w, h: Ly.piecesRect.h };
    return trayPack(boxes, rect, { gap: mode === 'phone' ? 6 : 10, max: wheel ? R * 0.2 : cell, min: 8 });
  })();
  // ---- the tray: a paper pocket, with a cut strip of paper under each row of pieces ----
  // in portrait Audrey stands beside the tray on the floor, not inside it: the paper begins where her box ends
  const tx0 = mode === 'land' ? 0 : Math.max(0, (Ly.audreyBox || 0) - 6);
  const trayCv = makeCanvas((Ly.tray.w - tx0 + 24) * dpr, (Ly.tray.h + 24) * dpr);
  {
    const c = trayCv.getContext('2d');
    c.scale(dpr, dpr);
    c.translate(12, 12);
    const tw = Ly.tray.w - tx0;
    const th = Ly.tray.h;
    const cut = (pts, seed) => cutEdge([roundedPoly(pts, 6)], { seed, unit: 40, step: 0.8, side: 0.01, corner: 0.006, over: 0 });
    const pale = (hex) => mix(hex, PAL.paper, 0.62);
    // one plain white strip under every row: pieces of any colour read on it, and no pastel competes with them
    const tones = [PAL.paper, PAL.paper];
    paintPolys(c, cut([[1, 14], [tw - 1, 14], [tw - 1, th - 1], [1, th - 1]], 17), mix(PAL.tangerine, PAL.paper, 0.78), { seed: 3, rim: 1.6, shadow: { dx: 3, dy: 6, blur: 8, colour: 'rgba(15,31,107,0.3)' }, strokes: 4, blotch: 0.6, speck: 0 });
    // one strip for every row of the packed pieces
    const rowsY = new Map();
    for (const q of pack.slots) {
      const key = Math.round(q.y);
      const r = rowsY.get(key) || { y0: q.y, y1: q.y + q.h };
      r.y0 = Math.min(r.y0, q.y);
      r.y1 = Math.max(r.y1, q.y + q.h);
      rowsY.set(key, r);
    }
    const offY = Ly.piecesRect.y - Ly.tray.y;
    [...rowsY.values()].sort((m, n) => m.y0 - n.y0).forEach((r, i) => {
      const y0 = Math.max(44, offY + r.y0 - 10);
      const y1 = Math.min(th - 8, offY + r.y1 + 10);
      const inset = 7 + (i % 2) * 8;
      const strip = cutEdge([roundedPoly([[inset, y0], [tw - 9 - (i % 2) * 4, y0 + (i % 2 ? 2 : -1)], [tw - 9 - (i % 2) * 4, y1], [inset, y1 + 1]], 3)], { seed: 30 + i, unit: 40, step: 0.8, side: 0.01, corner: 0.006, over: 0 });
      paintPolys(c, strip, tones[i % 2], { seed: 40 + i, rim: 1, shadow: { dx: 1, dy: 3, blur: 3, colour: 'rgba(15,31,107,0.22)' }, strokes: 3, blotch: 0.5, speck: 0 });
    });
    paintPolys(c, cutEdge([[[1, 0], [tw - 1, 0], [tw - 1, 34], [tw / 2, 44], [1, 34]]], { seed: 19, unit: 40, step: 0.8, side: 0.01, corner: 0.006, over: 0 }), PAL.tangerine, { seed: 5, rim: 1.6, shadow: { dx: 2, dy: 4, blur: 5, colour: 'rgba(15,31,107,0.3)' }, strokes: 3, blotch: 0.5, speck: 0 });
  }
  trayCv.style.cssText = `position:absolute;left:${Ly.tray.x + tx0 - 12}px;top:${Ly.tray.y - 12}px;width:${Ly.tray.w - tx0 + 24}px;height:${Ly.tray.h + 24}px;z-index:7;pointer-events:none`;
  root.append(trayCv);

  const slotIndex = new Map(dealt.pieces.map((p, i) => [p.uid, i]));
  const traySc = wheel ? pack.scale / (R / 4) : pack.scale / cell;
  const slotCentre = (uid) => {
    const s = pack.slots[slotIndex.get(uid)];
    return { x: Ly.piecesRect.x + s.x + s.w / 2, y: Ly.piecesRect.y + s.y + s.h / 2 };
  };

  function wheelSprite(p, len) {
    const [r0, r1] = span(p, puzzle.rings);
    const label = (WHEEL_NAMES[p.k] || ['', ''])[1];
    return wedgeSprite({ len: len || p.len, r0, r1, R, colour: colourOf(p.k), label: '', dpr, seed: seedOf(p.uid, id), word: label });
  }

  function makeView(p, { fixed = false, fixedLen = 0, register = true } = {}) {
    const el = document.createElement('div');
    el.className = 'sf-piece loose';
    const inner = document.createElement('div');
    inner.className = 'sf-pinner';
    const cv = document.createElement('canvas');
    inner.append(cv);
    el.append(inner);
    el.setAttribute('role', 'img');
    const v = { p, el, inner, cv, cx: 0, cy: 0, sc: 1, rot: 0, key: '', fixed, fixedLen, z: 0, face: 'sleepy', lay: null, w: 0, h: 0 };
    if (register) views.set(p.uid, v);
    return v;
  }

  function draw(v) {
    const p = v.p;
    let sp;
    let key;
    if (wheel) {
      if (!v.sprite) v.sprite = wheelSprite(p, v.fixedLen);
      sp = v.sprite;
      key = `w${v.face}`;
    } else {
      const flat = E.isFlat(p) || v.fixed;
      sp = pieceSprite(p.k, p.o, cell, dpr, { seed: seedOf(p.uid, id), back: p.o >= 4 && !flat, face: v.face });
      key = `${p.k}${p.o}${flat}${v.face}`;
    }
    if (v.key === key) return;
    v.key = key;
    v.w = sp.w;
    v.h = sp.h;
    v.cv.width = sp.canvas.width;
    v.cv.height = sp.canvas.height;
    v.cv.style.width = `${sp.w}px`;
    v.cv.style.height = `${sp.h}px`;
    const c = v.cv.getContext('2d');
    c.clearRect(0, 0, v.cv.width, v.cv.height);
    c.drawImage(sp.canvas, 0, 0);
    v.el.style.width = `${sp.w}px`;
    v.el.style.height = `${sp.h}px`;
    if (wheel) {
      Object.assign(v, { ax: sp.ax, ay: sp.ay, rc: sp.rc, mid: sp.mid });
      v.el.style.transformOrigin = `${sp.ax}px ${sp.ay}px`;
      if (!v.lab && sp.word) {
        v.lab = document.createElement('div');
        v.lab.className = 'sf-wlabel';
        v.lab.textContent = sp.word;
        v.lab.dataset.full = sp.word;
        v.lab.dataset.short = sp.word.split(' ')[0];
        // the fraction is on a small paper tag at the outer edge of its slice, clear of the face
        v.lab.style.fontSize = `${Math.max(15, Math.min(R * 0.085, p.len === 1 ? R * 0.06 : R * 0.085))}px`;
        // a wide slice in the inner ring keeps its tag toward one end of its rim, clear of its face
        const wideInner = p.len >= 5 && sp.r0 === 0 && sp.r1 < 1;
        const rt = R * Math.max(0.2, sp.r1 - (wideInner ? 0.15 : p.len === 1 ? 0.09 : 0.11));
        const ta = sp.mid + (wideInner ? 40 : 0);
        v.lab.style.left = `${sp.ax + Math.sin((ta * Math.PI) / 180) * rt}px`;
        v.lab.style.top = `${sp.ay - Math.cos((ta * Math.PI) / 180) * rt}px`;
        v.el.append(v.lab);
      }
      // the slice's face: its own canvas, kept upright by apply()
      {
        const chord = 2 * sp.rc * Math.sin(((p.len * 30) / 2) * (Math.PI / 180));
        const ringed = sp.r1 < 1 || (sp.r0 ?? 0) > 0; // a piece in one ring of the window has less room for its face
        const e = Math.max(3, Math.min(R * 0.05, chord * 0.1, R * (sp.r1 - (sp.r0 ?? 0)) * (sp.r0 === 0 && sp.r1 < 1 ? 0.06 : ringed ? 0.075 : 0.1)));
        v.fc?.remove();
        v.fc = wedgeFace(e, v.face === 'glad' ? 'glad' : v.face === 'sleepy' ? 'sleepy' : 'open', dpr);
        v.fc.className = 'sf-wface';
        v.fc.style.left = `${sp.ax + Math.sin((sp.mid * Math.PI) / 180) * sp.rc}px`;
        v.fc.style.top = `${sp.ay - Math.cos((sp.mid * Math.PI) / 180) * sp.rc}px`;
        v.el.append(v.fc);
        if (v.lab) v.el.append(v.lab);
        apply(v, 0);
      }
    } else v.el.style.transformOrigin = '50% 50%';
  }

  function apply(v, ms = 0) {
    v.el.style.transition = ms ? `transform ${ms}ms cubic-bezier(.3,.9,.4,1)` : 'none';
    const tx = wheel ? v.cx - v.ax : v.cx - v.w / 2;
    const ty = wheel ? v.cy - v.ay : v.cy - v.h / 2;
    v.el.style.transform = `translate(${tx}px, ${ty}px) rotate(${v.rot}deg) scale(${v.sc})`;
    if (v.lab) {
      // the tag never shrinks with a slice resting small in the tray: it is counter-scaled to stay at least 15 px on the screen, and in the tray it
      // says only the fraction (the ring is named once the slice is in the window)
      const small = v.sc < 0.8;
      const txt = small ? v.lab.dataset.short : v.lab.dataset.full;
      if (v.lab.textContent !== txt) v.lab.textContent = txt;
      const fs = parseFloat(v.lab.style.fontSize) || 15;
      const k = Math.max(1, 15.3 / (fs * v.sc));
      // two thin slices of one kind stand side by side in the tray: the second one's tag sits lower, so the two never touch
      const twin = small && v.p.len === 1 ? dealt.pieces.filter((q) => q.k === v.p.k).findIndex((q) => q.uid === v.p.uid) % 2 : 0;
      v.lab.style.transform = `translate(-50%, calc(-50% + ${twin ? 30 : 0}px)) rotate(${-v.rot}deg) scale(${k})`;
    }
    if (v.fc) v.fc.style.transform = `translate(-50%, -50%) rotate(${-v.rot}deg)`;
  }

  function layerOf(v, lay) {
    if (v.lay === lay) return;
    v.lay = lay;
    (lay === 'flat' ? layerFlat : layerTop).append(v.el);
  }
  const boardCentre = (p) => {
    const b = E.lookBox(p.k, p.o);
    return { x: origin.x + (p.x + b.w / 2) * cell, y: origin.y + (p.y + b.h / 2) * cell };
  };
  const classes = (v, cls) => {
    v.el.className = `sf-piece ${cls}${sel === v.p.uid ? ' sel' : ''}${v.fixed ? ' fixed' : ''}`;
  };

  /** put a view where the state says it belongs */
  function settle(v, ms = 0) {
    const p = v.p;
    const flat = E.isFlat(p) || v.fixed;
    v.face = flat ? (app.info.phase === 'won' ? 'glad' : 'open') : 'sleepy';
    draw(v);
    const where = p.at === 'doorstep' ? 'waiting at the doorstep' : flat ? 'in the hole' : p.proud ? 'resting proud' : p.at === 'table' ? 'on the table' : 'in the tray';
    v.el.setAttribute('aria-label', `${wheel ? `${shapeName(p.k)} slice` : shapeName(p.k)}, ${where}`);
    if (p.at === 'doorstep') {
      v.el.style.display = 'none';
      return;
    }
    v.el.style.display = '';
    let lay = 'top';
    let cls = 'loose';
    if (wheel) {
      if (p.at === 'tray') {
        const c = slotCentre(p.uid);
        Object.assign(v, { sc: traySc, rot: -v.mid, cx: c.x });
        v.cy = c.y + v.rc * v.sc;
      } else if (p.at === 'table') {
        Object.assign(v, { sc: 1, rot: -v.mid, cx: p.tx * W, cy: p.ty * H + v.rc });
      } else {
        Object.assign(v, { sc: 1, rot: p.start * 30, cx: disc.cx - (p.proud ? 5 : 0), cy: disc.cy - (p.proud ? 7 : 0) });
        lay = p.proud ? 'top' : 'flat';
        cls = p.proud ? 'proud' : 'flat';
      }
    } else {
      v.rot = 0;
      if (p.at === 'tray') {
        // a piece turned in its slot may be longer one way than the other: keep it inside the tray
        const c = slotCentre(p.uid);
        const b = E.lookBox(p.k, p.o);
        const hw = (b.w * cell * traySc) / 2;
        const hh = (b.h * cell * traySc) / 2;
        const r = Ly.piecesRect;
        const clamp = (v2, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v2)));
        Object.assign(v, { sc: traySc, cx: clamp(c.x, r.x + hw, r.x + r.w - hw), cy: clamp(c.y, r.y + hh, r.y + r.h - hh) });
      } else if (p.at === 'table') {
        Object.assign(v, { sc: 1, cx: p.tx * W, cy: p.ty * H });
      } else {
        const c = boardCentre(p);
        Object.assign(v, { sc: 1, cx: c.x - (p.proud ? 6 : 0), cy: c.y - (p.proud ? 6 : 0) });
        lay = p.proud ? 'top' : 'flat';
        cls = p.proud ? 'proud' : 'flat';
      }
    }
    layerOf(v, lay);
    classes(v, cls);
    if (lay === 'top') {
      if (!v.z) {
        zTop += 1;
        v.z = zTop;
      }
      v.el.style.zIndex = String(v.z);
    } else v.el.style.zIndex = '';
    apply(v, ms);
  }
  const resettle = (v, ms = 0) => {
    v.z = 0;
    v.lay = null;
    v.key = '';
    settle(v, ms);
  };

  for (const p of state.pieces) {
    const v = makeView(p);
    settle(v);
  }
  // pasted down already: the left half of a mirror, the fixed arcs of a wheel
  const fixedViews = [];
  if (mirror) {
    puzzle.given.forEach(([k, o, dx, dy], i) => {
      const p = { uid: `fixed${i}`, k, i: 0, o, at: 'board', x: dx, y: dy, proud: false, tx: 0, ty: 0 };
      const v = makeView(p, { fixed: true, register: false });
      v.face = 'open';
      draw(v);
      const c = boardCentre(p);
      Object.assign(v, { cx: c.x, cy: c.y });
      layerOf(v, 'flat');
      classes(v, 'flat');
      apply(v);
      fixedViews.push(v);
    });
  }
  if (wheel) {
    puzzle.given.forEach((g, i) => {
      const p = { uid: `fixed${i}`, k: 'sixth', i: 0, o: 0, len: g.len, ring: 'out', at: 'board', start: g.start, proud: false, rin: 'out', tx: 0, ty: 0 };
      const v = makeView(p, { fixed: true, fixedLen: g.len, register: false });
      draw(v);
      Object.assign(v, { cx: disc.cx, cy: disc.cy, rot: g.start * 30 });
      layerOf(v, 'flat');
      classes(v, 'flat');
      apply(v);
      fixedViews.push(v);
    });
  }

  // ---- the doorstep: a friend who waits ----
  let doorFig = null;
  const doorEl = document.createElement('div');
  doorEl.className = 'sf-door';
  doorEl.dataset.name = 'doorstep';
  root.append(doorEl);
  function buildDoorstep() {
    doorEl.textContent = '';
    doorFig?.destroy();
    doorFig = null;
    const wait = waitingFriend();
    doorEl.style.display = wait ? '' : 'none';
    if (!wait) return;
    const r = Ly.doorstep;
    doorEl.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;z-index:12;touch-action:none`;
    const step = makeCanvas((r.w + 12) * dpr, (r.h * 0.4 + 12) * dpr);
    const c = step.getContext('2d');
    c.scale(dpr, dpr);
    c.translate(6, 6);
    paintPolys(c, cutEdge([roundedPoly([[2, 4], [r.w - 2, 4], [r.w - 2, r.h * 0.4 - 2], [2, r.h * 0.4 - 2]], 4)], { seed: 8, unit: 40, step: 0.8, side: 0.01, corner: 0.006, over: 0 }), PAL.paper, { seed: 9, rim: 1.2, shadow: { dx: 2, dy: 3, blur: 4, colour: 'rgba(15,31,107,0.3)' }, strokes: 2, blotch: 0.3, speck: 0 });
    step.style.cssText = `position:absolute;left:-6px;bottom:-6px;width:${r.w + 12}px;height:${r.h * 0.4 + 12}px`;
    doorEl.append(step);
    const figH = mode === 'land' ? 92 : wheel ? 66 : 62;
    doorFig = makeFigure(app, wheel ? 'dot' : 'wobble', figH, { pose: wheel ? 'sleepy' : 'waiting', x: r.w / 2, footY: r.h * 0.6 + 8 });
    doorEl.append(doorFig.el);
    const n = state.pieces.filter((p) => p.at === 'doorstep').length;
    if (n > 1) {
      const b = document.createElement('div');
      b.className = 'sf-badge';
      b.textContent = `×${n}`;
      doorEl.append(b);
    }
  }
  buildDoorstep();
  doorEl.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (waitingFriend()) doMend();
  });

  // ---- helpers over the state ----
  const inRect = (x, y, r, pad = 0) => x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
  const viewList = () => [...views.values()];
  function sync() {
    app.info.placed = E.placedCount(state);
    app.info.total = puzzle.solution.length;
    syncAsk();
  }
  // an empty tray and a friend on the step: a paper card in the tray says what to do (and is a second way to do it)
  let askBtn = null;
  function syncAsk() {
    const show = waitingFriend() && !state.pieces.some((p) => p.at === 'tray' || p.at === 'table') && app.info.phase !== 'won';
    if (show && !askBtn) {
      const r = Ly.piecesRect;
      const w0 = Math.min(170, r.w - 8);
      const h0 = 100;
      askBtn = app.btn({ name: 'askin', label: 'Ask them in', aria: 'Ask the friend on the step to come in', icon: 'arrow', font: 'display', size: 17, shape: 'rect', colour: PAL.leaf, w: w0, h: h0, x: r.x + (r.w - w0) / 2, y: r.y + Math.min(r.h / 2 - h0 / 2, 120), onPress: () => doMend() });
      askBtn.style.zIndex = '13';
      root.append(askBtn);
    } else if (!show && askBtn) {
      askBtn.remove();
      askBtn = null;
    }
  }
  function persist() {
    if (viewOnly) return;
    app.save((d) => {
      d.where = { scene: 'puzzle', chapter: ch, puzzle: id };
      d.chapter = Math.max(d.chapter, ch);
      if (app.info.phase !== 'won') d.current = E.serialize(state);
    });
  }
  const clamp01 = (n) => Math.max(0.02, Math.min(0.98, n));

  // ---- hit testing ----
  function centroidOf(v) {
    const a = ((v.rot + v.mid) * Math.PI) / 180;
    return { x: v.cx + Math.sin(a) * v.rc * v.sc, y: v.cy - Math.cos(a) * v.rc * v.sc };
  }
  function insideView(v, x, y) {
    const p = v.p;
    if (wheel) {
      const dx = (x - v.cx) / v.sc;
      const dy = (y - v.cy) / v.sc;
      const r = Math.hypot(dx, dy);
      const [r0, r1] = span(p, puzzle.rings);
      if (r < R * r0 - 2 || r > R * r1 + 2) return false;
      let a = (Math.atan2(dx, -dy) * 180) / Math.PI - v.rot;
      a = ((a % 360) + 360) % 360;
      return a <= p.len * 30 + 1 || a >= 359;
    }
    const lx = (x - (v.cx - (v.w * v.sc) / 2)) / v.sc - PAD;
    const ly = (y - (v.cy - (v.h * v.sc) / 2)) / v.sc - PAD;
    return pieceHit(p.k, p.o, cell, lx, ly);
  }
  function hitView(x, y) {
    if (app.info.phase === 'won') return null;
    const list = viewList().filter((v) => v.p.at !== 'doorstep');
    list.sort((a, b) => (b.lay === 'top' ? b.z : 0) - (a.lay === 'top' ? a.z : 0));
    for (const v of list) if (insideView(v, x, y)) return v;
    // forgiving: a 68 px square round the middle of a small piece
    let best = null;
    let bd = 1e9;
    for (const v of list) {
      const c = wheel ? centroidOf(v) : { x: v.cx, y: v.cy };
      const d = Math.hypot(x - c.x, y - c.y);
      if (Math.abs(x - c.x) <= 34 && Math.abs(y - c.y) <= 34 && d < bd) {
        bd = d;
        best = v;
      }
    }
    return best;
  }
  function grabPoint(v) {
    if (wheel) return centroidOf(v);
    const inc = incentre(v.p.k, v.p.o, cell);
    const b = E.lookBox(v.p.k, v.p.o);
    return { x: v.cx + (inc.x - (b.w * cell) / 2) * v.sc, y: v.cy + (inc.y - (b.h * cell) / 2) * v.sc };
  }

  // ---- selection and the name of a shape ----
  const told = new Set();
  let lastInstruction = null;
  function restoreLine(ms = 600) {
    if (alive.v && lastInstruction) later(() => { if (app.info.phase !== 'won') well.show(lastInstruction); }, ms);
  }
  function announceShape(p) {
    const text = nameLine(p.k);
    if (!text) return;
    const line = { who: 'narrator', text, tag: shapeName(p.k) };
    well.show(line);
    if (told.has(p.k)) {
      restoreLine(3800);
      return;
    }
    told.add(p.k);
    const lines = [line];
    if (!wheel && SHAPES[p.k].right > 0 && !data.tips.includes('right')) {
      app.save((d) => { d.tips.push('right'); });
      lines.push({ who: 'narrator', text: RIGHT_ANGLE_LINE, tag: 'Right angle' });
    }
    app.lines.say(lines, (l) => well.show(l)).then(() => restoreLine());
  }
  function select(uid, quiet = false) {
    sel = uid;
    for (const v of viewList()) v.el.classList.toggle('sel', v.p.uid === sel);
    for (const k of ['turn', 'flip']) chrome[k]?.classList.toggle('dim', !sel);
    if (sel && views.has(sel)) {
      const v = views.get(sel);
      zTop += 1;
      v.z = zTop;
      if (v.lay === 'top') v.el.style.zIndex = String(zTop);
      if (!quiet) announceShape(v.p);
    }
  }

  // ---- gestures ----
  root.addEventListener('pointerdown', onDown);
  root.addEventListener('pointermove', onMove);
  root.addEventListener('pointerup', onUp);
  root.addEventListener('pointercancel', onUp);
  let lastTap = { uid: null, t: 0 };

  function onDown(e) {
    if (app.info.phase === 'won') {
      if (id === '3.1') countTap(e.clientX, e.clientY);
      return;
    }
    lastInput = performance.now();
    const v = hitView(e.clientX, e.clientY);
    if (!v || v.fixed) {
      held.set(e.pointerId, { v: null, startX: e.clientX, startY: e.clientY, moved: false });
      return;
    }
    try { root.setPointerCapture(e.pointerId); } catch { /* not every pointer can be captured */ }
    held.set(e.pointerId, { v, startX: e.clientX, startY: e.clientY, gx: v.cx - e.clientX, gy: v.cy - e.clientY, moved: false, wasSel: sel === v.p.uid });
  }
  function onMove(e) {
    const h = held.get(e.pointerId);
    if (!h || !h.v) return;
    const x = e.clientX;
    const y = e.clientY;
    if (!h.moved) {
      if (Math.hypot(x - h.startX, y - h.startY) < MIN_DRAG) return;
      h.moved = true;
      beginDrag(h, x, y);
    }
    h.v.cx = x + h.gx;
    h.v.cy = y + h.gy;
    apply(h.v);
  }
  function beginDrag(h, x, y) {
    const v = h.v;
    select(v.p.uid);
    app.sounds.lift();
    audreyDo('carry', 60000);
    if (wheel) {
      v.sc = 1;
      v.rot = -v.mid;
      h.gx = 0;
      h.gy = v.rc;
    } else {
      const k = 1 / v.sc;
      h.gx *= k;
      h.gy *= k;
      v.sc = 1;
    }
    layerOf(v, 'top');
    zTop += 1;
    v.z = zTop;
    v.el.style.zIndex = String(zTop);
    v.face = 'sleepy';
    v.key = '';
    draw(v);
    classes(v, 'held');
    v.el.classList.add('sel');
    v.cx = x + h.gx;
    v.cy = y + h.gy;
    apply(v, 90);
    later(() => { if (held.size) apply(v); }, 100);
  }
  function onUp(e) {
    const h = held.get(e.pointerId);
    held.delete(e.pointerId);
    lastInput = performance.now();
    if (!h) return;
    const x = e.clientX;
    const y = e.clientY;
    if (!h.v) {
      // an empty tap puts the chosen piece down only on the sheet or in the tray; anywhere else it just lets go of it
      if (!h.moved && sel && views.has(sel) && (inRect(x, y, Ly.sheet) || inRect(x, y, Ly.tray))) tapPlace(x, y);
      else if (!h.moved) select(null);
      return;
    }
    const v = h.v;
    if (!h.moved) {
      const now = performance.now();
      if (lastTap.uid === v.p.uid && now - lastTap.t < 350 && needsTurn) {
        lastTap = { uid: null, t: 0 };
        select(v.p.uid);
        doTool('turn');
        return;
      }
      lastTap = { uid: v.p.uid, t: now };
      if (sel === v.p.uid && h.wasSel) select(null);
      else select(v.p.uid);
      return;
    }
    dropView(v, x, y);
  }
  function tapPlace(x, y) {
    if (app.info.phase === 'won') return;
    const v = views.get(sel);
    if (!v) return;
    v.sc = 1;
    if (wheel) {
      v.rot = -v.mid;
      v.cx = x;
      v.cy = y + v.rc;
    } else {
      v.cx = x;
      v.cy = y;
    }
    dropView(v, x, y);
  }
  function dropView(v, x, y) {
    const p = v.p;
    let result;
    audreyDo('idle', 100);
    if (inRect(x, y, Ly.tray, 6) && !inRect(x, y, Ly.frame)) {
      E.toTray(state, p.uid);
      result = 'tray';
    } else if (wheel) {
      const c = { x: v.cx, y: v.cy - v.rc };
      const dx = c.x - disc.cx;
      const dy = c.y - disc.cy;
      const ang = (((Math.atan2(dx, -dy) * 180) / Math.PI) % 360 + 360) % 360;
      result = E.dropWheel(puzzle, state, p.uid, ang, Math.hypot(dx, dy) / R, { tx: clamp01(c.x / W), ty: clamp01(c.y / H) });
    } else {
      const b = E.lookBox(p.k, p.o);
      result = E.dropCover(puzzle, state, p.uid, (v.cx - origin.x) / cell - b.w / 2, (v.cy - origin.y) / cell - b.h / 2, { tx: clamp01(v.cx / W), ty: clamp01(v.cy / H) });
    }
    if (result === 'table') {
      keepOnTable(v, p);
      // a piece left under a button could not be picked up again: it goes back to its place in the tray instead
      if (underControl(p)) {
        E.toTray(state, p.uid);
        state.undo.pop(); // this bounce is part of the drop: one Undo takes back the whole drop, and never leaves the piece under the button
        result = 'tray';
      }
    }
    resettle(v, result === 'flat' ? 120 : 160);
    afterDrop(result, v);
  }
  function keepOnTable(v, p) {
    // the whole piece stays on the screen, not only its middle
    const hw = wheel ? R * 0.3 : (v.w * v.sc) / 2;
    const hh = wheel ? R * 0.3 : (v.h * v.sc) / 2;
    p.tx = Math.max(Ly.m.l + hw, Math.min(W - Ly.m.r - hw, p.tx * W)) / W;
    p.ty = Math.max(Ly.m.t + hh, Math.min(H - Ly.m.b - hh, p.ty * H)) / H;
  }
  /** true when a piece resting on the table would lie over a button, the line of text or the title tab */
  function underControl(p) {
    const v = views.get(p.uid);
    const cx = p.tx * W;
    const cy = p.ty * H;
    const hw = (wheel ? R * 0.22 : (v.w * v.sc) / 2) * 0.7;
    const hh = (wheel ? R * 0.22 : (v.h * v.sc) / 2) * 0.7;
    const boxes = [Ly.well, ...Object.keys(chrome).map((k) => Ly.buttons[k]).filter(Boolean)];
    return boxes.some((r) => cx + hw > r.x && cx - hw < r.x + r.w && cy + hh > r.y && cy - hh < r.y + r.h);
  }
  function afterDrop(result, v) {
    const p = v.p;
    if (result === 'flat') {
      app.sounds.tock(wheel ? wheelNote(p.k) : SIDE_NOTE[SHAPES[p.k].sides] || 440);
      dust(v);
      // the paper presses down: a short swell and a dropping shadow
      if (!app.reduced) v.cv.animate?.([{ transform: 'scale(1.06)', filter: 'drop-shadow(0 7px 5px rgba(15,31,107,0.4))' }, { transform: 'scale(1)', filter: 'drop-shadow(0 0 0 rgba(15,31,107,0))' }], { duration: 140, easing: 'ease-out' });
      audreyDo('glad', 900);
      if (p.k === 'wob' && id === '1.4' && !told.has('wobfit')) {
        told.add('wobfit');
        app.lines.say([LINES.W_FIT], (l) => well.show(l)).then(() => restoreLine());
      }
    } else if (result === 'proud') {
      app.sounds.rustle();
      // the wall's niche is the one picture which takes a single whole piece: a quiet word, once, if another shape rests in it
      if (isFinale && puzzle.whole && p.k !== 'wob' && !told.has('notshape')) {
        told.add('notshape');
        app.lines.say([LINES.F_NOTSHAPE], (l) => well.show(l)).then(() => restoreLine());
      }
    } else app.sounds.pat();
    sync();
    refreshFaces();
    persist();
    if (E.isComplete(puzzle, state)) win();
  }
  function refreshFaces() {
    for (const v of viewList()) {
      if (v.p.at === 'board' || v.p.at === 'tray') {
        const f = E.isFlat(v.p) ? 'open' : 'sleepy';
        if (v.face !== f && ![...held.values()].some((h) => h.v === v)) {
          v.face = f;
          v.key = '';
          draw(v);
        }
      }
    }
  }
  function dust(v) {
    if (app.reduced) return;
    for (let i = 0; i < 6; i += 1) {
      const d = document.createElement('div');
      d.className = 'sf-dust';
      const a = (i / 6) * Math.PI * 2;
      d.style.cssText = `left:${v.cx}px;top:${v.cy}px;z-index:12`;
      d.animate?.([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 0.9 }, { transform: `translate(calc(-50% + ${Math.cos(a) * 26}px), calc(-50% + ${Math.sin(a) * 22}px)) scale(0.2)`, opacity: 0 }], { duration: 400, easing: 'ease-out' }).finished.then(() => d.remove(), () => d.remove());
      root.append(d);
    }
  }

  // ---- tools ----
  function pulse(name) {
    const b = chrome[name];
    if (!b) return;
    b.classList.remove('pulse');
    void b.offsetWidth;
    b.classList.add('pulse');
  }
  function doTool(which) {
    lastInput = performance.now();
    if (app.info.phase === 'won' || wheel) return;
    if (!sel || !views.has(sel)) {
      pulse(which);
      return;
    }
    const v = views.get(sel);
    if (v.fixed) return;
    E.turnInPlace(puzzle, state, v.p.uid, which);
    if (which === 'turn') app.sounds.turn();
    else app.sounds.flip();
    const anim = which === 'turn' ? [{ transform: 'rotate(0deg)' }, { transform: 'rotate(96deg)' }, { transform: 'rotate(90deg)' }] : [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0.02)' }];
    const dur = which === 'turn' ? 200 : 130;
    const run = v.inner.animate && !app.reduced ? v.inner.animate(anim, { duration: dur, easing: 'ease-in-out', fill: 'forwards' }) : null;
    const finish = () => {
      if (!alive.v) return;
      v.inner.getAnimations().forEach((a) => a.cancel());
      v.key = '';
      settle(v, 0);
      if (which === 'flip' && v.inner.animate && !app.reduced) v.inner.animate([{ transform: 'scaleX(0.02)' }, { transform: 'scaleX(1)' }], { duration: 130, easing: 'ease-in-out' });
    };
    if (run) run.finished.then(finish, finish);
    else finish();
    sync();
    refreshFaces();
    persist();
    if (E.isComplete(puzzle, state)) later(win, 200);
  }
  function doUndo() {
    lastInput = performance.now();
    if (app.info.phase === 'won') return;
    if (E.undo(state)) {
      for (const v of viewList()) resettle(v, 180);
      app.sounds.pat();
      select(null);
      sync();
      persist();
    } else pulse('undo');
  }

  // ---- the fold of the mirror puzzles ----
  let foldTimer = 0;
  function doFold() {
    lastInput = performance.now();
    if (!mirror || app.info.phase === 'won') return;
    state.folded = true;
    if (!data.tips.includes('fold')) app.save((d) => { d.tips.push('fold'); });
    persist();
    app.sounds.flip();
    const crease = origin.x + puzzle.axis * cell;
    const ghost = document.createElement('div');
    ghost.className = 'sf-layer';
    ghost.style.cssText = `z-index:11;transform-origin:${crease}px 0`;
    for (const v of fixedViews) {
      const c = v.el.cloneNode(true);
      c.style.zIndex = '';
      ghost.append(c);
    }
    root.append(ghost);
    clearTimeout(foldTimer);
    const anim = ghost.animate && !app.reduced ? ghost.animate([{ transform: 'scaleX(1)', opacity: 1 }, { transform: 'scaleX(-1)', opacity: 0.6 }], { duration: 700, easing: 'ease-in-out', fill: 'forwards' }) : null;
    const done = () => {
      ghost.remove();
      printCv.style.opacity = '1';
      foldTimer = later(() => { printCv.style.opacity = '0'; }, 6000);
    };
    if (anim) anim.finished.then(done, done);
    else done();
    chrome.fold.classList.remove('pulse');
  }

  // ---- hints: look here, a partial step, show me ----
  let hintKey = null;
  let hintRung = 0;
  let foldNudged = false; // the first Help in a mirror puzzle points at Fold; after that the ladder goes on
  let hintLayer = null;
  const clearHint = () => {
    hintLayer?.remove();
    hintLayer = null;
  };
  function hintLine(text) {
    const friend = waitingFriend() ? (wheel ? 'dot' : 'quad') : 'wobble';
    const l = { who: friend, text, tag: waitingFriend() ? (wheel ? 'Dot' : 'Quad') : 'Wobble' };
    app.lines.say([l], (x) => well.show(x)).then(() => restoreLine());
  }
  function wiggle(el) {
    el.classList.remove('sf-wiggle');
    void el.offsetWidth;
    el.classList.add('sf-wiggle');
  }
  function doHint() {
    lastInput = performance.now();
    if (app.info.phase === 'won') return;
    if (mirror && !state.folded && !foldNudged) {
      foldNudged = true;
      pulse('fold');
      app.lines.say([LINES.FOLD_TIP], (l) => well.show(l)).then(() => restoreLine());
      return;
    }
    const step = E.nextStep(puzzle, state);
    if (!step) return;
    const key = JSON.stringify(step);
    hintRung = hintKey === key ? Math.min(3, hintRung + 1) : 1;
    hintKey = key;
    runHint(step, hintRung);
  }
  function runHint(step, rung) {
    clearHint();
    hintLayer = document.createElement('div');
    hintLayer.className = 'sf-layer';
    hintLayer.style.zIndex = '9';
    root.append(hintLayer);
    app.sounds.bell(660);
    if (step.type === 'mend') {
      // a friend waits on the step: say so, then show her the way in, then ask them in for her (asking is a kind act)
      doorEl.classList.add('sf-callout');
      later(() => doorEl.classList.remove('sf-callout'), 3200);
      wiggle(doorEl);
      doorFig?.hop();
      if (rung === 1) hintLine(LINES.HINT_MEND.text);
      else if (rung === 2) hintLine(LINES.HINT_MEND2.text);
      else {
        hintKey = null;
        hintRung = 0;
        later(doMend, 500);
      }
      return;
    }
    if (step.type === 'lift') {
      const v = views.get(step.uid);
      hintLine(rung === 1 ? LINES.HINT1.text : LINES.HINT_LIFT.text);
      wiggle(v.el);
      if (rung === 3) {
        later(() => {
          E.toTray(state, step.uid);
          resettle(v, 800);
          sync();
          refreshFaces();
          persist();
          hintKey = null;
        }, 300);
      }
      return;
    }
    const v = views.get(step.uid);
    const plan = wheel ? null : planTurns(step.k, v.p.o, step.o);
    if (rung === 1) {
      hintLine(LINES.HINT1.text);
      showTarget(step);
    } else if (rung === 2) {
      select(step.uid, true);
      hintLine(LINES.HINT2.text);
      showTarget(step);
      wiggle(v.el);
      if (plan && plan.flip) pulse('flip');
      else if (plan && plan.turns) pulse('turn');
    } else {
      hintLine(LINES.HINT3.text);
      showTarget(step);
      handPlace(v, step, plan);
    }
  }
  function targetPolys(step) {
    if (wheel) {
      const p = views.get(step.uid).p;
      const [r0, r1] = span(p, puzzle.rings);
      const a0 = step.start * 30;
      const a1 = a0 + p.len * 30;
      const pts = [];
      const n = Math.max(3, p.len * 6);
      for (let i = 0; i <= n; i += 1) pts.push(polar(disc.cx, disc.cy, R * r1, a0 + ((a1 - a0) * i) / n));
      if (r0 <= 0.001) pts.push([disc.cx, disc.cy]);
      else for (let i = n; i >= 0; i -= 1) pts.push(polar(disc.cx, disc.cy, R * r0, a0 + ((a1 - a0) * i) / n));
      return [pts];
    }
    return holeLoops(E.chipsAt(step.k, step.o, step.x, step.y), cell, origin.x, origin.y, 4);
  }
  function showTarget(step) {
    const cv = makeCanvas(W * dpr, H * dpr);
    const c = cv.getContext('2d');
    c.scale(dpr, dpr);
    c.lineJoin = 'round';
    tracePolys(c, targetPolys(step));
    c.fillStyle = 'rgba(255,216,31,0.28)';
    c.fill();
    c.strokeStyle = PAL.lemon;
    c.lineWidth = 5;
    c.stroke();
    cv.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;animation:sf-breath 1s ease-in-out 3`;
    hintLayer.append(cv);
    later(clearHint, 3200);
  }
  function handPlace(v, step, plan) {
    const p = v.p;
    const hand = document.createElement('div');
    const hc = makeCanvas(60 * dpr, 70 * dpr);
    {
      const c = hc.getContext('2d');
      c.scale(dpr, dpr);
      paintPolys(c, cutEdge([roundedPoly([[14, 18], [42, 18], [46, 46], [30, 60], [12, 46]], 8)], { seed: 4, unit: 30, step: 0.5, side: 0.01, corner: 0.006, over: 0 }), PAL.skin, { seed: 5, rim: 1, shadow: { dx: 1, dy: 3, blur: 3, colour: 'rgba(15,31,107,0.3)' }, strokes: 1, blotch: 0.2, speck: 0 });
      paintPolys(c, [roundedPoly([[6, 24], [20, 26], [18, 40], [4, 36]], 4)], PAL.skin, { seed: 6, rim: 1, shadow: null, strokes: 0, blotch: 0, speck: 0 });
      paintPolys(c, [[[12, 4], [44, 4], [44, 18], [12, 18]]], PAL.leaf, { seed: 7, rim: 1, shadow: null, strokes: 1, blotch: 0.2, speck: 0 });
    }
    hc.style.cssText = 'width:60px;height:70px;display:block';
    hand.append(hc);
    hand.style.cssText = 'position:absolute;left:0;top:0;z-index:30;pointer-events:none;transition:transform 1.4s cubic-bezier(.4,0,.2,1)';
    root.append(hand);
    const g0 = grabPoint(v);
    hand.style.transform = `translate(${g0.x - 30}px, ${g0.y - 14}px)`;
    let steps = 0;
    const doStep = (how) => {
      steps += 1;
      later(() => {
        E.rotatePiece(state, p.uid, how);
        v.key = '';
        settle(v, 0);
      }, 300 * steps);
    };
    if (plan) {
      if (plan.flip) doStep('flip');
      for (let i = 0; i < plan.turns; i += 1) doStep('turn');
    }
    later(() => {
      layerOf(v, 'top');
      zTop += 1;
      v.z = zTop;
      v.el.style.zIndex = String(zTop);
      classes(v, 'held');
      let aim;
      if (wheel) {
        const mid = (step.start + p.len / 2) * 30;
        const rr = p.ring === 'in' ? 0.28 : puzzle.rings === 2 && p.ring === 'out' ? 0.78 : 0.62;
        const c = polar(disc.cx, disc.cy, R * rr, mid);
        aim = { x: c[0], y: c[1] };
        Object.assign(v, { sc: 1, rot: -v.mid, cx: c[0], cy: c[1] + v.rc });
        hand.style.transform = `translate(${c[0] - 30}px, ${c[1] - 14}px)`;
      } else {
        const b = E.lookBox(step.k, step.o);
        const inc = incentre(step.k, step.o, cell);
        aim = { x: origin.x + (step.x + b.w / 2) * cell, y: origin.y + (step.y + b.h / 2) * cell };
        Object.assign(v, { sc: 1, cx: aim.x, cy: aim.y });
        hand.style.transform = `translate(${aim.x + inc.x - (b.w * cell) / 2 - 30}px, ${aim.y + inc.y - (b.h * cell) / 2 - 14}px)`;
      }
      apply(v, 1400);
      later(() => {
        hand.remove();
        dropView(v, aim.x, aim.y);
        clearHint();
        hintKey = null;
        hintRung = 0;
      }, 1450);
    }, 300 * (steps + 1));
  }

  // ---- the friend at the doorstep comes in ----
  function doMend() {
    const kinds = new Set(state.pieces.filter((p) => p.at === 'doorstep').map((p) => p.k));
    if (!kinds.size) return;
    const wob = kinds.has('wob');
    E.mend(state, kinds);
    for (const k of kinds) waiting.delete(k);
    app.save((d) => {
      if (wob) d.waiting.wobble = false;
      else d.waiting.twelfth = false;
    });
    app.sounds.mend(wob ? 523.25 : 440);
    doorFig?.hop();
    well.say(wob ? [isFinale ? LINES.F_MEND : LINES.MEND_WOBBLE, LINES.MEND_WOBBLE_R] : [LINES.MEND_SLICE, LINES.MEND_SLICE_R]).then(() => restoreLine());
    for (const v of viewList()) if (kinds.has(v.p.k)) resettle(v, 260);
    buildDoorstep();
    chrome.help.remove();
    chrome.help = makeHelp();
    sync();
    persist();
  }

  // ---- counting the garden: area by covering ----
  const NUMBERS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen'];
  let counted = 0;
  const badges = new Set();
  function countTap(x, y) {
    const v = viewList().find((q) => E.isFlat(q.p) && insideView(q, x, y));
    if (!v || badges.has(v.p.uid)) return;
    badges.add(v.p.uid);
    const cells = E.chipsAt(v.p.k, v.p.o, v.p.x, v.p.y).length / 4;
    const nums = Array.from({ length: cells }, (_, i) => counted + i + 1);
    counted += cells;
    const b = document.createElement('div');
    b.className = 'sf-count';
    b.textContent = nums.join(', ');
    b.style.cssText = `left:${v.cx}px;top:${v.cy + 6}px;z-index:14`;
    root.append(b);
    app.sounds.note(392 + counted * 22);
    const text = nums.map((n) => NUMBERS[n - 1]).join(', ');
    const total = board.size / 4;
    const lines = [{ who: 'quad', text, tag: 'Counting' }];
    if (counted >= total) lines.push(...puzzleLines(id, 'out', { n: total }));
    app.lines.say(lines, (l) => well.show(l));
  }

  // ---- finishing ----
  function win() {
    if (app.info.phase === 'won') return;
    app.info.phase = 'won';
    sync();
    select(null);
    clearHint();
    held.clear();
    app.sounds.complete(ch);
    clearTimeout(audreyTimer);
    audrey.set('cheer');
    audrey.hop();
    audreyTimer = later(() => audrey.set('glad'), 3200);
    if (isFinale) {
      app.save((d) => {
        d.finale = true;
        d.current = null;
        d.where = { scene: 'wall', chapter: 5, puzzle: null };
      });
      app.puz = null;
      for (const v of viewList()) {
        if (E.isFlat(v.p)) {
          v.face = 'glad';
          v.key = '';
          draw(v);
          v.el.style.animation = 'sf-bob 1.6s ease-in-out 1';
        }
      }
      sheetEl.style.visibility = 'hidden';
      trayCv.style.opacity = '0';
      app.sounds.finale();
      later(() => app.go('story', { key: 'F2', then: ['wall', { ending: true }] }), app.reduced ? 400 : 2200);
      return;
    }
    const recorded = E.solutionOf(puzzle, state);
    const prev = data.solved[id];
    const same = prev && JSON.stringify(prev.p) === JSON.stringify(recorded);
    app.save((d) => {
      d.solved[id] = { p: recorded, ways: Math.min(99, (prev?.ways || 0) + (same ? 0 : 1)) };
      d.chapter = Math.max(d.chapter, ch);
      d.current = null;
      d.where = { scene: 'puzzle', chapter: ch, puzzle: id };
    });
    app.puz = null;
    const sweep = document.createElement('div');
    sweep.className = 'sf-sweep';
    sweep.style.cssText = `left:${sh.x}px;top:${sh.y}px;width:${sh.w}px;height:${sh.h}px;z-index:11`;
    root.append(sweep);
    sweep.animate?.([{ transform: 'translateX(-100%)' }, { transform: 'translateX(110%)' }], { duration: app.reduced ? 100 : 900, easing: 'ease-in-out' }).finished.then(() => sweep.remove(), () => sweep.remove());
    later(() => {
      const lift = sheetEl.animate?.([{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-115%) rotate(-3deg)' }], { duration: app.reduced ? 100 : 700, easing: 'ease-in', fill: 'forwards' });
      const hide = () => { sheetEl.style.visibility = 'hidden'; };
      if (lift) lift.finished.then(hide, hide);
      else hide();
    }, app.reduced ? 50 : 800);
    let i = 0;
    for (const v of viewList()) {
      if (E.isFlat(v.p)) {
        v.face = 'glad';
        v.key = '';
        draw(v);
        v.el.style.animation = `sf-bob 1.6s ease-in-out ${i * 80}ms 1`;
        i += 1;
      } else {
        v.el.style.transition = 'opacity .5s';
        v.el.style.opacity = '0';
        v.el.style.pointerEvents = 'none';
      }
    }
    if (printCv) printCv.style.opacity = '0';
    winArt(false);
    well.say(winLines());
    oddForward(true);
    trayCv.style.transition = 'opacity .5s';
    trayCv.style.opacity = '0';
    later(showWinButtons, app.reduced ? 100 : 1500);
  }

  /** what is said when the picture is done: the picture's own lines, and the name of the piece which was different */
  function winLines() {
    const n = (board ? board.size : 0) / 4;
    // the garden's size is told when she has counted it, so the answer is never given before the question
    const own = id === '3.1' ? [LINES.COUNT_TIP] : puzzleLines(id, 'out', { n });
    const odd = oddLine(puzzle);
    return odd ? [...own, odd] : own;
  }
  /** the piece which was not like the others steps forward in a little light (the virtue: every puzzle needs somebody different) */
  function oddForward(animate) {
    if (!puzzle.odd || new Set(state.pieces.map((q) => q.k)).size < 2) return;
    for (const v of viewList()) {
      if (v.p.k !== puzzle.odd || !E.isFlat(v.p)) continue;
      const glow = 'drop-shadow(0 0 10px #FFD81F) drop-shadow(0 0 3px #FBF8F0)';
      if (!animate || app.reduced) {
        v.el.style.filter = glow;
        continue;
      }
      later(() => {
        v.el.style.transition = 'filter .6s';
        v.el.style.filter = glow;
        if (!wheel) v.inner.animate?.([{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-7px) scale(1.06)' }, { transform: 'translateY(0) scale(1.03)' }], { duration: 900, easing: 'ease-in-out', fill: 'forwards' });
      }, 1100);
    }
  }

  /** the pale halo behind a finished picture and the cut details which name it, wiped in from the left like a sheet of paper */
  function winArt(instant) {
    const make = (layer, z) => {
      const cv = makeCanvas(sh.w * dpr, sh.h * dpr);
      const c = cv.getContext('2d');
      c.scale(dpr, dpr);
      paintDetails(c, puzzle, wheel ? { cx: disc.cx - sh.x, cy: disc.cy - sh.y, R } : { ox, oy, cell, w: size.w, h: size.h, W: sh.w, H: sh.h }, layer);
      pos(cv, sh, z, instant ? '' : 'opacity:0');
      return cv;
    };
    const layers = [make('back', 3), make('front', 12)];
    if (instant) return;
    later(() => {
      for (const cv of layers) {
        cv.style.opacity = '1';
        cv.animate?.([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: app.reduced ? 80 : 800, easing: 'ease-in-out' });
      }
    }, app.reduced ? 60 : 1000);
  }

  function showWinButtons() {
    const idx = chapter.puzzles.indexOf(id);
    const done = new Set(Object.keys(data.solved));
    const allDone = chapter.puzzles.every((q) => done.has(q));
    let nextId = null;
    for (let k = 1; k <= 3; k += 1) {
      const cand = chapter.puzzles[(idx + k) % 4];
      if (!done.has(cand)) {
        nextId = cand;
        break;
      }
    }
    const goNext = () => (nextId && !allDone ? app.go('puzzle', { id: nextId }) : app.go('rest', { chapter: ch }));
    const col = mode === 'land';
    const phone = mode === 'phone';
    const aw = Ly.audreyBox || 0;
    const many = wheel || E.allSolutions(puzzle, 3).count > 1;
    // on a phone the two small buttons get short words, so that no label crosses its frame
    const bw = col ? Math.min(Ly.tray.w, 220) : phone ? Math.floor((Ly.tray.w - aw - 34) / 2) : Math.min(196, (Ly.tray.w - aw - 40) / 3);
    const items = [
      { name: 'next', label: 'Next', font: 'display', size: 26, icon: 'arrow', layout: 'row', shape: 'tab', colour: PAL.vermilion, w: phone ? bw * 2 + 8 : bw, h: phone ? 70 : 84, onPress: goNext },
      { name: 'another', label: phone || !many ? 'Again' : 'Another way', aria: many ? 'Another way' : 'Play this picture again', shape: 'rect', colour: PAL.leaf, icon: 'turn', w: bw, h: phone ? 66 : 84, onPress: () => app.go('puzzle', { id, fresh: true }) },
      { name: 'back', label: phone ? 'Table' : 'Back to the table', aria: 'Back to the table', shape: 'rect', colour: PAL.sky, icon: 'table', w: bw, h: phone ? 66 : 84, size: bw < 200 ? 15 : 17, onPress: () => leave() },
    ];
    items.forEach((o, i) => {
      let x = col ? Ly.tray.x + (Ly.tray.w - bw) / 2 : Ly.tray.x + aw + 12 + i * (bw + 8);
      let y = col ? Ly.tray.y + 30 + i * 100 : Ly.tray.y + Ly.tray.h / 2 - 42;
      if (phone) {
        x = Ly.tray.x + aw + 10 + (i === 0 ? 0 : (i - 1) * (bw + 8));
        y = i === 0 ? Ly.tray.y + 8 : Ly.tray.y + 8 + 70 + 8;
      }
      const b = put(app.btn({ ...o, x, y }), 22);
      b.animate?.([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 300, delay: i * 90, fill: 'backwards' });
    });
  }
  function leave() {
    app.lines.cancel();
    store.flush();
    app.go('place', { chapter: ch });
  }

  // ---- a finished picture, seen again ----
  if (viewOnly) {
    winArt(true);
    sheetEl.style.visibility = 'hidden';
    trayCv.style.opacity = '0';
    for (const v of viewList()) {
      if (E.isFlat(v.p)) {
        v.face = 'open';
        v.key = '';
        draw(v);
      } else v.el.style.display = 'none';
    }
    audrey.set('glad');
    showWinButtons();
    oddForward(false);
    well.show(winLines()[0]);
  }
  sync();

  // ---- opening lines, tips and idle ----
  function opening() {
    if (viewOnly) return;
    const lines = isFinale ? (waitingFriend() ? [LINES.F_MEND] : []) : puzzleLines(id, 'in');
    if (isFinale && !lines.length) {
      well.el.style.opacity = '0';
      return;
    }
    if (id === '2.1' && !data.tips.includes('turn')) {
      lines.push(LINES.TURN_TIP);
      app.save((d) => { d.tips.push('turn'); });
    }
    if (id === '2.3' && !data.tips.includes('flip')) {
      lines.push(LINES.FLIP_TIP);
      app.save((d) => { d.tips.push('flip'); });
    }
    if (mirror && !state.folded && !data.tips.includes('fold')) {
      lines.push(LINES.FOLD_TIP);
      chrome.fold.classList.add('pulse');
      // she sees at once what Fold does: the faint print of the left half shows on the right for three seconds
      if (printCv) {
        printCv.style.opacity = '0.55';
        later(() => { if (!state.folded) printCv.style.opacity = '0'; }, 3200);
      }
    }
    lastInstruction = lines[lines.length - 1];
    app.lines.prepare([...lines, ...puzzleLines(id, 'out', { n: 14 })]);
    // nothing in the tray and a friend on the step (3.3, 2.4...): the step itself says where to look
    if (!state.pieces.some((p) => p.at === 'tray' || p.at === 'table') && waitingFriend() && !E.placedCount(state)) {
      later(() => {
        doorEl.classList.add('sf-callout');
        wiggle(doorEl);
        doorFig?.hop();
        later(() => doorEl.classList.remove('sf-callout'), 5200);
      }, 1600);
    }
    if (E.placedCount(state)) {
      well.show(lastInstruction);
      return;
    }
    well.say(lines);
  }
  later(opening, 350);
  let wiggles = 0;
  let shown = !(id === '1.1' && !data.solved['1.1'] && !viewOnly && !E.placedCount(state));
  const idleTimer = setInterval(() => {
    if (!alive.v || document.hidden || app.info.phase === 'won') return;
    // the very first picture: if nothing has moved for six seconds, a paper hand shows once how a piece goes in (no sound, no words)
    if (!shown && idleSince() > 6000 && !held.size) {
      shown = true;
      const step = E.nextStep(puzzle, state);
      const v = step && step.uid ? views.get(step.uid) : null;
      if (v && step.type === 'place') {
        lastInput = performance.now();
        handPlace(v, step, null);
      }
      return;
    }
    if (idleSince() > 25000 && wiggles < 2) {
      wiggles += 1;
      lastInput = performance.now();
      pulse('help');
      audrey.set('thinking');
    }
  }, 2000);
  app.setAmbient(ch);
  persist();

  // ---- the hook for the play script ----
  const centre = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const base = () => app.el.getBoundingClientRect();
  app.puzzleHook = {
    next() {
      if (app.info.phase === 'won') return null;
      const step = E.nextStep(puzzle, state);
      if (!step) return null;
      const tools = { turn: chrome.turn ? centre(chrome.turn) : null, flip: chrome.flip ? centre(chrome.flip) : null };
      const off = base();
      const shift = (pt) => ({ x: pt.x + off.left, y: pt.y + off.top });
      if (step.type === 'mend') return { type: 'mend', piece: step.kind, select: centre(doorEl), from: centre(doorEl), to: null, turns: 0, flip: false, tools };
      const v = views.get(step.uid);
      if (step.type === 'lift') {
        const g = shift(grabPoint(v));
        const c = slotCentre(step.uid);
        return { type: 'lift', piece: step.uid, select: g, from: g, to: shift({ x: c.x + (grabPoint(v).x - v.cx), y: c.y + (grabPoint(v).y - v.cy) }), turns: 0, flip: false, tools };
      }
      if (wheel) {
        const g = shift(centroidOf(v));
        const mid = (step.start + v.p.len / 2) * 30;
        const rr = v.p.ring === 'in' ? 0.28 : puzzle.rings === 2 && v.p.ring === 'out' ? 0.78 : 0.62;
        const to = polar(disc.cx, disc.cy, R * rr, mid);
        return { type: 'place', piece: step.uid, select: g, from: g, to: shift({ x: to[0], y: to[1] }), turns: 0, flip: false, tools };
      }
      const cur = incentre(v.p.k, v.p.o, cell);
      const bc = E.lookBox(v.p.k, v.p.o);
      const select = shift({ x: v.cx + (cur.x - (bc.w * cell) / 2) * v.sc, y: v.cy + (cur.y - (bc.h * cell) / 2) * v.sc });
      const plan = planTurns(step.k, v.p.o, step.o);
      const inc = incentre(step.k, step.o, cell);
      const b = E.lookBox(step.k, step.o);
      const offs = { x: inc.x - (b.w * cell) / 2, y: inc.y - (b.h * cell) / 2 };
      const from = shift({ x: v.cx + offs.x * v.sc, y: v.cy + offs.y * v.sc });
      const tc = { x: origin.x + (step.x + b.w / 2) * cell, y: origin.y + (step.y + b.h / 2) * cell };
      return { type: 'place', piece: step.uid, select, from, to: shift({ x: tc.x + offs.x, y: tc.y + offs.y }), turns: plan ? plan.turns : 0, flip: plan ? plan.flip : false, tools };
    },
  };

  return {
    exit() {
      alive.v = false;
      timers.forEach((t) => clearTimeout(t));
      clearInterval(idleTimer);
      clearTimeout(audreyTimer);
      clearTimeout(foldTimer);
      audrey.destroy();
      doorFig?.destroy();
      app.puzzleHook = null;
      if (app.info.phase !== 'won' && !viewOnly) persist();
      root.remove();
    },
  };
}
