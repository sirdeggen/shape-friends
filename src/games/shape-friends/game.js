import { portrait } from '../../kit/wood.js';
import { approach, clampFrame, ease } from '../../kit/motion.js';
import { bindPress } from '../../press.js';
import { createVoice } from '../../sound.js';
import {
  HAND,
  HOME,
  NEXT,
  SPARKLE,
  STAR,
  TURN,
  boardSvg,
  pictureSvg,
  pieceRadius,
  pieceSvg,
  thumbSvg,
} from './art.js';
import { createMoments } from './fx.js';
import './game.css';
import { cellCentre, cellOf, layoutFor, pickAt, toPicture, toScreen, trayScales } from './layout.js';
import { levels, paradeFor } from './levels.js';
import { madeLine, tipLine } from './lines.js';
import {
  createState,
  drop,
  hint,
  isComplete,
  needsTurn,
  openSlots,
  pieceDef,
  placedCount,
  recordWin,
  sanitizeProgress,
  serializeProgress,
  sideDone,
  startLevel,
  turn,
} from './puzzle.js';
import { createTable } from './ride.js';
import { createSounds } from './sounds.js';

const STORAGE_KEY = 'sparkle-games:shape-friends';
const IDS = levels.map((level) => level.id);
const MAX_DRAGS = 4;
const MOVE_PX = 12;
const LIFT_MS = 120;
const SOFT_GLOW_MS = 1200;
const IDLE_MS = 20000;
const TEAM_MS = 700;
const PARADE_PAD = 16;
const PARADE_GAP = 22;
const STRAY_UP_MS = 600;
const STRAY_DOWN_MS = 1200;
/** A hop shorter than this settles in place. Longer trips take the weighted path. */
const HOP_PX = 56;

function loadProgress() {
  try {
    return sanitizeProgress(JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'), IDS);
  } catch {
    return sanitizeProgress({}, IDS);
  }
}

export function mount(root, { audio, onHome }) {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  root.innerHTML = `
    <section class="screen sf" data-game="shape-friends" data-world="1" aria-label="Shape Friends">
      <div class="sf-safe" aria-hidden="true"></div>
      <div class="sf-tray sf-tray-pink" aria-hidden="true"></div>
      <div class="sf-tray sf-tray-purple" aria-hidden="true"></div>
      <div class="sf-board" aria-hidden="true"><div class="sf-board-art"></div></div>
      <div class="sf-peek" aria-hidden="true" hidden></div>
      <div class="sf-layer"></div>
      <div class="sf-picture" hidden></div>
      <div class="sf-ghost" aria-hidden="true" hidden>
        <div class="sf-ghost-piece"></div>
        <div class="sf-hand">${HAND}</div>
      </div>
      <button class="home-btn" type="button" aria-label="Home">${HOME}</button>
      <button class="sf-levels" type="button" aria-label="Levels">${STAR}<span class="sf-level-num">1</span></button>
      <button class="sf-hint" type="button" aria-label="Hint">${SPARKLE}</button>
      <button class="sf-card" type="button" aria-label="Peek" hidden></button>
      <div class="sf-yay" hidden>
        <div class="yay"><div class="sf-doll" aria-hidden="true"></div><p class="sf-name"></p></div>
        <button class="again sf-next" type="button" aria-label="Next">${NEXT}</button>
      </div>
      <div class="sf-parade" hidden></div>
      <div class="sf-picker" hidden><div class="sf-grid"></div></div>
    </section>
  `;

  const screen = root.querySelector('.screen');
  const safeProbe = screen.querySelector('.sf-safe');
  const trayEls = {
    pink: screen.querySelector('.sf-tray-pink'),
    purple: screen.querySelector('.sf-tray-purple'),
  };
  const boardEl = screen.querySelector('.sf-board');
  const boardArt = screen.querySelector('.sf-board-art');
  const peekEl = screen.querySelector('.sf-peek');
  const layer = screen.querySelector('.sf-layer');
  const picture = screen.querySelector('.sf-picture');
  const ghost = screen.querySelector('.sf-ghost');
  const ghostPiece = screen.querySelector('.sf-ghost-piece');
  const hand = screen.querySelector('.sf-hand');
  const homeBtn = screen.querySelector('.home-btn');
  const levelsBtn = screen.querySelector('.sf-levels');
  const levelNum = screen.querySelector('.sf-level-num');
  const hintBtn = screen.querySelector('.sf-hint');
  const cardBtn = screen.querySelector('.sf-card');
  const yay = screen.querySelector('.sf-yay');
  const yayText = yay.querySelector('.yay');
  const doll = yay.querySelector('.sf-doll');
  const nameEl = yay.querySelector('.sf-name');
  const nextBtn = screen.querySelector('.sf-next');
  const parade = screen.querySelector('.sf-parade');
  const picker = screen.querySelector('.sf-picker');
  const grid = screen.querySelector('.sf-grid');

  const sounds = createSounds(audio);
  const voice = createVoice({ audio, game: 'shape-friends' });
  const table = createTable();
  const visuals = new Map();
  const drags = new Map();
  const timers = new Set();
  const glowReasons = new Map();
  const glowTimers = new Map();
  const pressable = new WeakSet();
  const moments = createMoments(screen, { reduced });
  let landed = new Set();
  let near = new Set();
  let progress = loadProgress();
  let alive = true;
  let level = levels[0];
  let state = createState(level);
  let layout = null;
  let scales = {};
  let phase = 'play';
  let originX = 0;
  let originY = 0;
  let viewW = 0;
  let viewH = 0;
  let raf = 0;
  let lastT = 0;
  let zTop = 100;
  let snapNotes = [];
  let lastPlace = null;
  let cheered = new Set();
  let idleTimer = 0;
  let peekTimer = 0;
  let ghostAnims = [];
  let paradeAnims = [];
  let paradeOn = false;
  // The hub tile's finger is still down while the game mounts, so mounting counts as a press.
  let downAt = performance.now();
  let downControl = null;
  let upAt = 0;

  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      if (alive) fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function clearLater(id) {
    if (!id) return;
    clearTimeout(id);
    timers.delete(id);
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeProgress(progress)));
    } catch {
      // Private mode can block storage. The pictures still play for this visit.
    }
  }

  function markTip(tip) {
    if (progress.tips.has(tip)) return;
    progress = { ...progress, tips: new Set(progress.tips).add(tip) };
    save();
  }

  function press(el, fn, options) {
    pressable.add(el);
    bindPress(el, (event) => {
      audio.unlockFromGesture();
      stopGhost();
      fn(event);
    }, options);
  }

  function controlOf(node) {
    for (let el = node; el && el !== screen; el = el.parentNode) {
      if (pressable.has(el)) return el;
    }
    return null;
  }

  // A tap's trailing click lands on whatever is under the finger when it lifts. If that tap
  // opened or closed something, a different button may be there now: that click is not a new tap.
  function onAnyDown(event) {
    downAt = performance.now();
    downControl = controlOf(event.target);
  }

  function onAnyUp() {
    upAt = performance.now();
  }

  function onAnyClick(event) {
    const control = controlOf(event.target);
    if (!control || control === downControl) return;
    const now = performance.now();
    if (now - upAt < STRAY_UP_MS || now - downAt < STRAY_DOWN_MS) {
      event.stopPropagation();
      if (event.cancelable) event.preventDefault();
    }
  }

  function placeEl(el, rect) {
    el.style.left = `${rect.x}px`;
    el.style.top = `${rect.y}px`;
    el.style.width = `${rect.w}px`;
    el.style.height = `${rect.h}px`;
  }

  function readSafe() {
    const style = getComputedStyle(safeProbe);
    return {
      top: parseFloat(style.paddingTop) || 0,
      right: parseFloat(style.paddingRight) || 0,
      bottom: parseFloat(style.paddingBottom) || 0,
      left: parseFloat(style.paddingLeft) || 0,
    };
  }

  // ---------- pieces on screen ----------

  function buildPieces() {
    layer.replaceChildren();
    visuals.clear();
    level.pieces.forEach((p, index) => {
      const el = document.createElement('div');
      el.className = 'sf-piece';
      el.innerHTML = `<div class="sf-scale"><div class="sf-art"><div class="sf-spin">${pieceSvg(p, state.pieces[p.id].rot)}</div></div></div><i class="sf-badge">${TURN}</i>`;
      el.style.setProperty('--bob-delay', `${-((index * 0.61) % 2.6).toFixed(2)}s`);
      layer.appendChild(el);
      visuals.set(p.id, {
        id: p.id,
        def: p,
        index,
        el,
        scaleEl: el.querySelector('.sf-scale'),
        spin: el.querySelector('.sf-spin'),
        badge: el.querySelector('.sf-badge'),
        rot: state.pieces[p.id].rot,
        x: 0,
        y: 0,
        k: 1,
        kTarget: 1,
        glide: null,
        pendingDone: null,
        riding: false,
      });
    });
  }

  function sizePiece(vis) {
    const side = pieceRadius(vis.def) * 2 * layout.unit;
    vis.scaleEl.style.width = `${side}px`;
    vis.scaleEl.style.height = `${side}px`;
    vis.scaleEl.style.left = `${-side / 2}px`;
    vis.scaleEl.style.top = `${-side / 2}px`;
  }

  function isHeld(id) {
    for (const drag of drags.values()) if (drag.id === id) return true;
    return false;
  }

  function apply(vis) {
    vis.el.style.transform = `translate3d(${vis.x.toFixed(1)}px, ${vis.y.toFixed(1)}px, 0)`;
    vis.scaleEl.style.transform = `scale(${(vis.k / layout.unit).toFixed(4)})`;
    let r = Math.max(vis.def.w, vis.def.h) * 0.5 * vis.k * 0.72;
    const cur = state.pieces[vis.id];
    if (cur.where === 'tray') {
      const cell = cellOf(layout, cur);
      if (cell) r = Math.min(r, Math.min(cell.w, cell.h) / 2 - 20);
    }
    vis.badge.style.transform = `translate(${r.toFixed(1)}px, ${(-r - 4).toFixed(1)}px)`;
  }

  function restOf(id) {
    const cur = state.pieces[id];
    if (cur.where === 'tray') {
      const c = cellCentre(layout, cur);
      return { x: c.x, y: c.y, k: scales[id] };
    }
    const slot = pieceDef(level, cur.slot);
    const at = toScreen(layout, slot.x, slot.y);
    return { x: at.x, y: at.y, k: layout.unit };
  }

  function restZ(vis) {
    const cur = state.pieces[vis.id];
    vis.el.style.zIndex = String((cur.where === 'parked' ? 50 : 10) + vis.index);
  }

  function finishRide(vis, rest, done) {
    vis.riding = false;
    vis.glide = null;
    vis.pendingDone = null;
    vis.el.classList.remove('is-riding');
    vis.x = rest.x;
    vis.y = rest.y;
    vis.k = rest.k;
    vis.kTarget = rest.k;
    table.cancel(vis.id);
    apply(vis);
    if (state.pieces[vis.id].where !== 'placed') restZ(vis);
    done?.();
  }

  /**
   * Carry a piece to where it belongs. A long trip dips under its own weight
   * and settles. A short hop eases the last few pixels with a small overshoot.
   * Reduced motion, and a piece that is already there, go straight to rest.
   */
  function settle(vis, animate, dur = 260, done = null) {
    const rest = restOf(vis.id);
    table.cancel(vis.id);
    vis.glide = null;
    vis.kTarget = rest.k;
    const dist = Math.hypot(rest.x - vis.x, rest.y - vis.y);
    if (!animate || reduced || dist < 1.5) {
      finishRide(vis, rest, done);
      return;
    }
    vis.pendingDone = done ?? null;
    vis.riding = true;
    vis.el.classList.add('is-riding');
    vis.el.style.zIndex = '95';
    if (dist < HOP_PX) {
      vis.glide = {
        x0: vis.x,
        y0: vis.y,
        k0: vis.k,
        x1: rest.x,
        y1: rest.y,
        k1: rest.k,
        t0: performance.now(),
        dur: Math.min(320, Math.max(180, dur)),
      };
    } else {
      const started = table.fly(vis.id, vis.x, vis.y, rest, () => {
        if (vis.pendingDone !== done) return;
        finishRide(vis, restOf(vis.id), done);
      });
      if (!started) finishRide(vis, rest, done);
    }
    kick();
  }

  function syncPiece(vis) {
    const cur = state.pieces[vis.id];
    vis.el.classList.toggle('is-tray', cur.where === 'tray');
    vis.el.classList.toggle('is-parked', cur.where === 'parked');
    vis.el.classList.toggle('has-badge', needsTurn(level, state, vis.id));
  }

  function syncAll() {
    for (const vis of visuals.values()) syncPiece(vis);
  }

  function spinTo(vis, rot, animate) {
    if (vis.rot === rot) return;
    vis.rot = rot;
    vis.spin.innerHTML = pieceSvg(vis.def, rot);
    if (animate && !reduced) {
      vis.spin.animate([{ transform: 'rotate(-90deg)' }, { transform: 'rotate(0deg)' }], {
        duration: 220,
        easing: 'cubic-bezier(.2,.8,.2,1)',
      });
    }
  }

  function wiggle(vis) {
    if (reduced) return;
    vis.spin.animate([
      { transform: 'translateY(0) rotate(0)' },
      { transform: 'translateY(-10%) rotate(-9deg)' },
      { transform: 'translateY(0) rotate(7deg)' },
      { transform: 'translateY(-4%) rotate(-4deg)' },
      { transform: 'translateY(0) rotate(0)' },
    ], { duration: 520, easing: 'ease-out' });
  }

  function dealIn() {
    if (reduced) return;
    let n = 0;
    for (const vis of visuals.values()) {
      vis.spin.animate([
        { transform: 'scale(0)', opacity: 0 },
        { transform: 'scale(1.12)', opacity: 1, offset: 0.7 },
        { transform: 'scale(1)', opacity: 1 },
      ], { duration: 360, delay: 120 + n * 70, easing: 'ease-out', fill: 'backwards' });
      n += 1;
    }
  }

  // ---------- board and glows ----------

  /** Draw the picture so far: only pieces that have finished flying in, and never under the finished friend. */
  function renderBoard(popSlot = null) {
    if (!picture.hidden) return;
    const filled = {};
    for (const [slotId, pieceId] of Object.entries(state.filled)) {
      if (landed.has(pieceId)) filled[slotId] = pieceId;
    }
    boardArt.innerHTML = boardSvg(level, { ...state, filled });
    applyGlows();
    if (popSlot && !reduced) {
      const g = boardArt.querySelector(`[data-piece="${popSlot}"] .sf-placed`);
      g?.animate([
        { transform: 'scale(1.14)' },
        { transform: 'scale(0.95)', offset: 0.6 },
        { transform: 'scale(1)' },
      ], { duration: 300, easing: 'ease-out' });
    }
  }

  function applyGlows() {
    const on = new Set();
    for (const ids of glowReasons.values()) for (const id of ids) on.add(id);
    for (const el of boardArt.querySelectorAll('.sf-glow')) {
      el.classList.toggle('is-on', on.has(el.dataset.glow));
      el.classList.toggle('is-near', near.has(el.dataset.glow));
    }
  }

  /** Light some spots for a reason. Lighting them again for the same reason restarts its timer. */
  function addGlow(slotIds, token, ms = 0) {
    clearLater(glowTimers.get(token));
    glowTimers.delete(token);
    glowReasons.set(token, new Set(slotIds));
    applyGlows();
    if (ms) glowTimers.set(token, later(() => removeGlow(token), ms));
  }

  function removeGlow(token) {
    clearLater(glowTimers.get(token));
    glowTimers.delete(token);
    if (glowReasons.delete(token)) applyGlows();
  }

  function slotsFor(id) {
    return openSlots(level, state, id).map((slot) => slot.id);
  }

  function updateNear() {
    const next = new Set();
    if (level.help !== 'hint') {
      for (const drag of drags.values()) {
        if (!drag.moved) continue;
        const vis = visuals.get(drag.id);
        const at = toPicture(layout, vis.x, vis.y);
        const trial = drop(level, state, drag.id, at.x, at.y);
        if (trial.slot) next.add(trial.slot);
      }
    }
    if (next.size === near.size && [...next].every((id) => near.has(id))) return;
    near = next;
    applyGlows();
  }

  // ---------- layout ----------

  function relayout() {
    const rect = screen.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    originX = rect.left;
    originY = rect.top;
    viewW = rect.width;
    viewH = rect.height;
    const card = level.world === 4;
    layout = layoutFor(viewW, viewH, readSafe(), level, card);
    placeEl(boardEl, layout.board);
    placeEl(peekEl, layout.board);
    placeEl(picture, layout.board);
    placeEl(trayEls.pink, layout.trays[0]);
    placeEl(trayEls.purple, layout.trays[1]);
    placeEl(levelsBtn, layout.buttons.levels);
    placeEl(hintBtn, layout.buttons.hint);
    if (layout.card) placeEl(cardBtn, layout.card);
    placeEl(yayText, layout.win.yay);
    placeEl(nextBtn, layout.win.next);
    scales = trayScales(layout, level);
    cancelDrags();
    for (const vis of visuals.values()) {
      const pending = vis.pendingDone;
      sizePiece(vis);
      settle(vis, false);
      pending?.();
    }
    if (phase === 'won') winPose(false);
    stopGhost();
    kick();
  }

  // ---------- fingers ----------

  function localPoint(event) {
    return { x: event.clientX - originX, y: event.clientY - originY };
  }

  function endDrag(drag) {
    drags.delete(drag.pointerId);
    clearLater(drag.softTimer);
    removeGlow(`hold:${drag.pointerId}`);
    visuals.get(drag.id)?.el.classList.remove('is-held');
  }

  function cancelDrags() {
    for (const drag of [...drags.values()]) {
      endDrag(drag);
      const vis = visuals.get(drag.id);
      if (vis) settle(vis, false);
    }
    near = new Set();
  }

  function onDown(event) {
    if (event.cancelable) event.preventDefault();
    if (!alive || !layout) return;
    stopGhost();
    audio.unlockFromGesture();
    if (phase !== 'play' || drags.has(event.pointerId) || drags.size >= MAX_DRAGS) return;
    const at = localPoint(event);
    const held = new Set([...drags.values()].map((drag) => drag.id));
    const id = pickAt(layout, level, state, at.x, at.y, held);
    if (!id) return;
    try {
      layer.setPointerCapture(event.pointerId);
    } catch {
      // Some iOS builds refuse capture. Moves still arrive on the layer.
    }
    const vis = visuals.get(id);
    table.cancel(id);
    vis.glide = null;
    vis.pendingDone = null;
    vis.riding = false;
    vis.el.classList.remove('is-riding');
    const drag = {
      pointerId: event.pointerId,
      id,
      startX: at.x,
      startY: at.y,
      x: at.x,
      y: at.y,
      t0: performance.now(),
      moved: false,
      liftT0: 0,
      fromX: vis.x,
      fromY: vis.y,
      offX: vis.x - at.x,
      offY: vis.y - at.y,
      k0: vis.k,
      softTimer: 0,
    };
    drags.set(event.pointerId, drag);
    zTop += 1;
    vis.el.style.zIndex = String(zTop);
    vis.el.classList.add('is-held');
    sounds.lift();
    const token = `hold:${event.pointerId}`;
    if (level.help === 'glow') {
      addGlow(slotsFor(id), token);
    } else if (level.help === 'soft') {
      drag.softTimer = later(() => {
        if (drags.get(event.pointerId) === drag) addGlow(slotsFor(id), token);
      }, SOFT_GLOW_MS);
    }
    kick();
  }

  function onMove(event) {
    const drag = drags.get(event.pointerId);
    if (!drag) return;
    if (event.cancelable) event.preventDefault();
    const at = localPoint(event);
    drag.x = at.x;
    drag.y = at.y;
    if (!drag.moved && Math.hypot(at.x - drag.startX, at.y - drag.startY) > MOVE_PX) {
      drag.moved = true;
      drag.liftT0 = performance.now();
    }
    kick();
  }

  function updateDrag(drag, now) {
    const vis = visuals.get(drag.id);
    if (!drag.moved) {
      vis.x = drag.fromX;
      vis.y = drag.fromY;
      vis.k = drag.k0;
      apply(vis);
      return;
    }
    const t = reduced ? 1 : Math.min(1, (now - drag.liftT0) / LIFT_MS);
    const e = ease.outCubic(t);
    const tall = (state.pieces[drag.id].rot % 2 ? vis.def.w : vis.def.h) * layout.unit;
    const lift = -Math.min(26, tall * 0.18);
    vis.x = drag.x + drag.offX * (1 - e);
    vis.y = drag.y + drag.offY * (1 - e) + lift * e;
    vis.k = drag.k0 + (layout.unit - drag.k0) * e;
    apply(vis);
  }

  function onUp(event) {
    const drag = drags.get(event.pointerId);
    if (!drag) return;
    endDrag(drag);
    if (!drag.moved) {
      // A press that never moved is a tap, however long the finger stayed down.
      tapPiece(drag.id, event.pointerId, drag.t0);
    } else {
      letGo(drag);
    }
    updateNear();
  }

  function onCancel(event) {
    const drag = drags.get(event.pointerId);
    if (!drag) return;
    endDrag(drag);
    settle(visuals.get(drag.id), true, 200);
    updateNear();
  }

  layer.addEventListener('pointerdown', onDown, { passive: false });
  layer.addEventListener('pointermove', onMove, { passive: false });
  layer.addEventListener('pointerup', onUp);
  layer.addEventListener('pointercancel', onCancel);
  layer.addEventListener('lostpointercapture', onCancel);

  // ---------- rules in action ----------

  function tapPiece(id, pointerId, downAt) {
    const vis = visuals.get(id);
    const result = turn(level, state, id);
    if (result.result === 'wiggle') {
      sounds.wiggle();
      wiggle(vis);
      if (level.help !== 'hint') addGlow(slotsFor(id), `tap:${id}`, 1200);
      settle(vis, true, 140);
      return;
    }
    state = result.state;
    markTip('turn');
    sounds.turn();
    spinTo(vis, state.pieces[id].rot, true);
    if (result.result === 'placed') {
      placed(id, result.slot, pointerId, downAt, result.evicted, 240);
      return;
    }
    settle(vis, true, 140);
    syncAll();
  }

  function letGo(drag) {
    const vis = visuals.get(drag.id);
    const at = toPicture(layout, vis.x, vis.y);
    const result = drop(level, state, drag.id, at.x, at.y);
    state = result.state;
    if (result.result === 'placed') {
      placed(drag.id, result.slot, drag.pointerId, drag.t0, result.evicted);
      return;
    }
    if (result.result === 'parked') {
      sounds.park();
      settle(vis, true, 220);
    } else {
      sounds.home();
      settle(vis, true, 280, () => sounds.seat());
    }
    syncAll();
  }

  /** A piece clicked in. Two fingers that were down together and land close in time make a heart. */
  function placed(id, slotId, pointerId, downAt, evicted, landMs = 160) {
    const vis = visuals.get(id);
    const index = placedCount(state) - 1;
    snapNotes.push(index);
    markTip('drag');
    resetIdle();
    const slot = pieceDef(level, slotId);
    const at = toScreen(layout, slot.x, slot.y);
    const now = performance.now();
    if (lastPlace && lastPlace.pointerId !== pointerId && now - lastPlace.t < TEAM_MS && downAt < lastPlace.t) {
      moments.heart((at.x + lastPlace.x) / 2, (at.y + lastPlace.y) / 2);
      audio.golden();
    }
    lastPlace = { t: now, pointerId, x: at.x, y: at.y };
    for (const other of evicted) {
      if (isHeld(other)) continue;
      settle(visuals.get(other), true, 280, () => sounds.seat());
    }
    settle(vis, true, Math.max(landMs, 220), () => {
      sounds.snap(index);
      vis.el.hidden = true;
      landed.add(id);
      renderBoard(slotId);
    });
    syncAll();
    if (level.team) {
      for (const side of ['pink', 'purple']) {
        if (!cheered.has(side) && sideDone(level, state, side)) {
          cheered.add(side);
          later(() => cheerSide(side), 200);
        }
      }
    }
    if (isComplete(level, state)) complete();
  }

  function complete() {
    phase = 'won';
    clearLater(idleTimer);
    stopGhost();
    cancelDrags();
    hintBtn.hidden = true;
    cardBtn.hidden = true;
    peekEl.hidden = true;
    const win = recordWin(progress, level.id, IDS);
    progress = win.progress;
    save();
    const marchers = win.first ? paradeFor(level.id) : [];
    const notes = [...snapNotes, Math.min(9, snapNotes.length + 1)];
    // The last piece is still settling. The picture, then its little tune.
    const pictureAt = reduced ? 40 : 980;
    const tuneAt = pictureAt + (reduced ? 40 : 280);
    const afterTune = tuneAt + notes.length * 140;
    later(showPicture, pictureAt);
    later(() => sounds.tune(notes), tuneAt);
    later(() => {
      // A parade brings its own cheer, so a world's last picture is not cheered twice.
      if (!marchers.length) audio.celebrate();
    }, afterTune);
    later(() => {
      if (marchers.length) startParade(marchers);
      else showYay();
    }, Math.max(1500, afterTune + 180));
  }

  function showPicture() {
    table.clear();
    const line = madeLine(level);
    nameEl.textContent = level.name.replace(/\b\w/g, (letter) => letter.toUpperCase());
    doll.innerHTML = portrait(line.who, { id: 'sf-win-doll' });
    voice.speak(line.text, { who: line.who });
    picture.innerHTML = `<div class="sf-alive sf-alive-${level.alive}">${pictureSvg(level, state.filled, { id: 'sf-done' })}</div>`;
    picture.hidden = false;
    picture.style.transition = 'none';
    picture.style.transform = '';
    void picture.offsetWidth;
    for (const vis of visuals.values()) {
      vis.glide = null;
      vis.pendingDone = null;
      vis.riding = false;
      vis.el.hidden = true;
    }
    boardArt.innerHTML = '';
    screen.classList.add('is-won');
    winPose(true);
  }

  function winPose(animate) {
    if (!layout || picture.hidden) return;
    const from = layout.board;
    const to = layout.win.picture;
    const s = to.w / from.w;
    picture.style.transition = animate && !reduced ? '' : 'none';
    picture.style.transform = `translate(${to.x - from.x}px, ${to.y - from.y}px) scale(${s})`;
  }

  function showYay() {
    if (phase !== 'won' || !picker.hidden || paradeOn) return;
    const last = level.id === IDS[IDS.length - 1];
    nextBtn.setAttribute('aria-label', last ? 'Levels' : 'Next');
    yay.hidden = false;
  }

  function goNext() {
    if (phase !== 'won') return;
    if (level.id === IDS[IDS.length - 1]) {
      togglePicker();
      return;
    }
    showLevel(level.id + 1);
  }

  function tickleFriend() {
    if (phase !== 'won') return;
    sounds.giggle();
    const friend = picture.querySelector('.sf-alive');
    if (friend && !reduced) {
      friend.animate([
        { transform: 'scale(1)' },
        { transform: 'scale(1.08, 0.92)' },
        { transform: 'scale(0.95, 1.06)' },
        { transform: 'scale(1)' },
      ], { duration: 460, easing: 'ease-out' });
    }
  }

  // ---------- help ----------

  function resetIdle() {
    clearLater(idleTimer);
    hintBtn.classList.remove('is-pulse');
    idleTimer = later(() => {
      if (phase === 'play') hintBtn.classList.add('is-pulse');
    }, IDLE_MS);
  }

  function doHint() {
    if (phase !== 'play') return;
    resetIdle();
    const next = hint(level, state);
    if (!next) return;
    sounds.warm();
    const vis = visuals.get(next.piece);
    if (!isHeld(next.piece)) wiggle(vis);
    const slot = pieceDef(level, next.slot);
    const to = toScreen(layout, slot.x, slot.y);
    moments.bead(vis.x, vis.y, to.x, to.y);
    addGlow([next.slot], 'hint', 1800);
    if (next.turns > 0 && !reduced) {
      vis.badge.querySelector('svg')?.animate([
        { transform: 'scale(1)' },
        { transform: 'scale(1.35) rotate(40deg)' },
        { transform: 'scale(1)' },
      ], { duration: 520, iterations: 3, easing: 'ease-in-out' });
    }
  }

  function doPeek() {
    if (phase !== 'play' || level.world !== 4) return;
    markTip('peek');
    sounds.warm();
    peekEl.innerHTML = pictureSvg(level, null, { live: false, id: 'sf-peek' });
    peekEl.hidden = false;
    peekEl.classList.remove('is-on');
    void peekEl.offsetWidth;
    peekEl.classList.add('is-on');
    clearLater(peekTimer);
    peekTimer = later(() => {
      peekEl.hidden = true;
      peekEl.classList.remove('is-on');
    }, 1700);
  }

  function maybeTip() {
    const tip = { 1: 'drag', 13: 'turn', 19: 'peek' }[level.id];
    if (!tip || progress.tips.has(tip)) return;
    later(() => startGhost(tip), 1000);
  }

  /** Near the bottom edge the hand reaches down from above, so it never hangs off the screen. */
  function handFlips(y) {
    return y > viewH - 130;
  }

  function handAt(x, y, s = 1, flip = false) {
    return `translate(${(x - 42).toFixed(1)}px, ${(y - 8).toFixed(1)}px)${flip ? ' rotate(180deg)' : ''} scale(${s})`;
  }

  function startGhost(tip) {
    if (phase !== 'play' || drags.size || !picker.hidden) return;
    stopGhost();
    let from = null;
    let to = null;
    if (tip === 'drag') {
      const next = hint(level, state);
      if (!next) return;
      const vis = visuals.get(next.piece);
      const slot = pieceDef(level, next.slot);
      from = { x: vis.x, y: vis.y, k: vis.k };
      to = toScreen(layout, slot.x, slot.y);
      const side = pieceRadius(vis.def) * 2 * layout.unit;
      ghostPiece.innerHTML = pieceSvg(vis.def, state.pieces[next.piece].rot)
        .replaceAll(`sf-piece-${vis.def.id}`, 'sf-ghost');
      placeEl(ghostPiece, { x: -side / 2, y: -side / 2, w: side, h: side });
      ghostPiece.hidden = false;
      if (!reduced) {
        const k0 = from.k / layout.unit;
        const at = (x, y, s) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s})`;
        ghostAnims.push(ghostPiece.animate([
          { transform: at(from.x, from.y, k0), opacity: 0 },
          { transform: at(from.x, from.y, k0), opacity: 0, offset: 0.18 },
          { transform: at(from.x, from.y, k0 * 1.08), opacity: 0.75, offset: 0.24 },
          { transform: at(to.x, to.y, 1), opacity: 0.75, offset: 0.66 },
          { transform: at(to.x, to.y, 1), opacity: 0, offset: 0.86 },
          { transform: at(to.x, to.y, 1), opacity: 0 },
        ], { duration: 2800, iterations: 3, easing: 'ease-in-out' }));
      }
    } else if (tip === 'turn') {
      const id = level.pieces.map((p) => p.id).find((pid) => needsTurn(level, state, pid) && !isHeld(pid));
      if (!id) return;
      const vis = visuals.get(id);
      from = { x: vis.x, y: vis.y };
      ghostPiece.hidden = true;
    } else {
      if (!layout.card) return;
      from = { x: layout.card.x + layout.card.w / 2, y: layout.card.y + layout.card.h / 2 };
      ghostPiece.hidden = true;
    }
    ghost.hidden = false;
    const line = tipLine(tip);
    voice.speak(line.text, { who: line.who });
    // One way up for the whole tip, so the hand never spins between frames.
    const flip = handFlips(from.y);
    const at = (x, y, s = 1) => handAt(x, y, s, flip);
    if (reduced) {
      hand.style.transform = at(from.x, from.y);
      hand.style.opacity = '1';
      ghostPiece.hidden = true;
      later(stopGhost, 4000);
      return;
    }
    hand.style.opacity = '';
    let frames;
    if (tip === 'drag') {
      frames = [
        { transform: at(from.x, from.y), opacity: 0 },
        { transform: at(from.x, from.y), opacity: 1, offset: 0.12 },
        { transform: at(from.x, from.y, 0.86), opacity: 1, offset: 0.22 },
        { transform: at(to.x, to.y, 0.86), opacity: 1, offset: 0.66 },
        { transform: at(to.x, to.y), opacity: 1, offset: 0.76 },
        { transform: at(to.x, to.y), opacity: 0, offset: 0.9 },
        { transform: at(to.x, to.y), opacity: 0 },
      ];
    } else {
      const away = flip ? -24 : 24;
      frames = [
        { transform: at(from.x, from.y + away), opacity: 0 },
        { transform: at(from.x, from.y), opacity: 1, offset: 0.18 },
        { transform: at(from.x, from.y, 0.84), opacity: 1, offset: 0.3 },
        { transform: at(from.x, from.y), opacity: 1, offset: 0.42 },
        { transform: at(from.x, from.y, 0.84), opacity: 1, offset: 0.54 },
        { transform: at(from.x, from.y), opacity: 1, offset: 0.66 },
        { transform: at(from.x, from.y + away), opacity: 0, offset: 0.9 },
        { transform: at(from.x, from.y + away), opacity: 0 },
      ];
    }
    const anim = hand.animate(frames, { duration: 2800, iterations: 3, easing: 'ease-in-out' });
    anim.onfinish = () => stopGhost();
    ghostAnims.push(anim);
  }

  function stopGhost() {
    for (const anim of ghostAnims) anim.cancel();
    ghostAnims = [];
    ghost.hidden = true;
  }

  function cheerSide(side) {
    sounds.warm();
    const el = trayEls[side];
    el?.classList.add('is-warm');
    later(() => el?.classList.remove('is-warm'), 1100);
  }

  // ---------- the one animation loop ----------

  function frame(now) {
    raf = 0;
    if (!alive || document.hidden || !layout) return;
    const dt = lastT ? clampFrame(now - lastT) : 16;
    lastT = now;
    let busy = false;
    for (const drag of drags.values()) {
      updateDrag(drag, now);
      busy = true;
    }
    if (table.moving()) {
      table.step(dt);
      busy = true;
    }
    for (const vis of visuals.values()) {
      const glide = vis.glide;
      if (glide) {
        const t = Math.min(1, Math.max(0, (now - glide.t0) / glide.dur));
        const e = ease.outBack(t);
        vis.x = glide.x0 + (glide.x1 - glide.x0) * e;
        vis.y = glide.y0 + (glide.y1 - glide.y0) * e;
        vis.k = glide.k0 + (glide.k1 - glide.k0) * e;
        apply(vis);
        if (t >= 1) {
          const done = vis.pendingDone;
          vis.glide = null;
          finishRide(vis, { x: glide.x1, y: glide.y1, k: glide.k1 }, done);
        } else {
          busy = true;
        }
        continue;
      }
      if (!vis.riding) continue;
      const at = table.place(vis.id);
      if (at) {
        vis.x = at.x;
        vis.y = at.y;
      }
      vis.k = approach(vis.k, vis.kTarget, 7, dt);
      apply(vis);
      if (vis.riding) busy = true;
    }
    if (drags.size) updateNear();
    if (busy) raf = requestAnimationFrame(frame);
    else lastT = 0;
  }

  function kick() {
    if (!raf && alive && !document.hidden) raf = requestAnimationFrame(frame);
  }

  // ---------- parade and picker ----------

  function startParade(ids) {
    paradeOn = true;
    audio.celebrate();
    const rows = ids.length > 12 ? [ids.slice(0, 12), ids.slice(12)] : [ids];
    // March along the bottom, in the room under the friend that was just finished.
    const pic = layout.win.picture;
    const room = viewH - readSafe().bottom - PARADE_PAD - (pic.y + pic.h);
    const fit = (room - PARADE_GAP * (rows.length - 1)) / rows.length;
    const size = Math.floor(Math.min(rows.length > 1 ? 112 : 140, Math.max(84, fit)));
    parade.style.setProperty('--m', `${size}px`);
    parade.innerHTML = rows
      .map((row) => `<div class="sf-track">${row
        .map((id, i) => `<div class="sf-marcher" style="animation-delay:${(-i * 0.17).toFixed(2)}s">${thumbSvg(levels.find((item) => item.id === id))}</div>`)
        .join('')}</div>`)
      .join('');
    parade.hidden = false;
    if (reduced) {
      parade.classList.add('is-still');
      later(finishParade, 2600);
      return;
    }
    parade.classList.remove('is-still');
    const tracks = [...parade.querySelectorAll('.sf-track')];
    tracks.forEach((track, i) => {
      const width = track.scrollWidth;
      const fromX = i % 2 ? -width : viewW;
      const toX = i % 2 ? viewW : -width;
      const anim = track.animate(
        [{ transform: `translateX(${fromX}px)` }, { transform: `translateX(${toX}px)` }],
        { duration: ((viewW + width) / 260) * 1000, easing: 'linear', fill: 'both' },
      );
      if (i === 0) anim.onfinish = () => finishParade();
      paradeAnims.push(anim);
    });
  }

  function finishParade() {
    if (!paradeOn) return;
    paradeOn = false;
    for (const anim of paradeAnims) anim.cancel();
    paradeAnims = [];
    parade.hidden = true;
    parade.innerHTML = '';
    showYay();
  }

  function renderPicker() {
    grid.replaceChildren();
    for (const item of levels) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'sf-pick';
      button.dataset.world = String(item.world);
      button.dataset.level = String(item.id);
      button.setAttribute('aria-label', String(item.id));
      const done = progress.done.has(item.id);
      const locked = item.id > progress.unlocked;
      button.classList.toggle('is-done', done);
      button.classList.toggle('is-locked', locked);
      button.classList.toggle('is-now', item.id === level.id);
      if (locked) button.setAttribute('aria-disabled', 'true');
      button.innerHTML = done
        ? `${thumbSvg(item)}<span class="sf-pick-num">${item.id}</span>`
        : `${STAR}<span class="sf-pick-num">${item.id}</span>`;
      if (!locked) press(button, () => showLevel(item.id));
      grid.appendChild(button);
    }
  }

  function togglePicker() {
    if (!picker.hidden) {
      picker.hidden = true;
      if (phase === 'won') showYay();
      return;
    }
    finishParade();
    cancelDrags();
    stopGhost();
    voice.cancel();
    renderPicker();
    picker.hidden = false;
    yay.hidden = true;
  }

  // ---------- levels ----------

  function showLevel(id) {
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    glowTimers.clear();
    stopGhost();
    finishParade();
    cancelDrags();
    moments.clear();
    table.clear();
    voice.cancel();
    landed = new Set();
    glowReasons.clear();
    near = new Set();
    level = levels.find((item) => item.id === id) || levels[0];
    state = createState(level);
    phase = 'play';
    snapNotes = [];
    lastPlace = null;
    cheered = new Set();
    screen.dataset.world = String(level.world);
    screen.dataset.level = String(level.id);
    screen.classList.remove('is-won');
    levelNum.textContent = String(level.id);
    yay.hidden = true;
    picker.hidden = true;
    picture.hidden = true;
    picture.innerHTML = '';
    picture.style.transition = 'none';
    picture.style.transform = '';
    peekEl.hidden = true;
    hintBtn.hidden = false;
    cardBtn.hidden = level.world !== 4;
    cardBtn.innerHTML = level.world === 4 ? thumbSvg(level) : '';
    buildPieces();
    relayout();
    renderBoard();
    syncAll();
    dealIn();
    resetIdle();
    audio.ready();
    const tipName = { 1: 'drag', 13: 'turn', 19: 'peek' }[level.id];
    const prepared = [];
    if (tipName && !progress.tips.has(tipName)) {
      const tip = tipLine(tipName);
      prepared.push({ text: tip.text, who: tip.who });
    }
    const made = madeLine(level);
    prepared.push({ text: made.text, who: made.who });
    voice.prepare(prepared);
    maybeTip();
  }

  press(homeBtn, () => {
    if (alive) onHome();
  });
  press(levelsBtn, togglePicker);
  press(hintBtn, doHint);
  press(cardBtn, doPeek);
  press(nextBtn, goNext);
  press(picture, tickleFriend, { repeat: true });
  press(parade, finishParade);
  press(picker, (event) => {
    if (event.target === picker) togglePicker();
  });
  screen.addEventListener('pointerdown', onAnyDown, true);
  screen.addEventListener('click', onAnyClick, true);
  window.addEventListener('pointerup', onAnyUp, true);
  window.addEventListener('pointercancel', onAnyUp, true);

  const observer = new ResizeObserver(() => {
    const rect = screen.getBoundingClientRect();
    if (Math.abs(rect.width - viewW) > 0.5 || Math.abs(rect.height - viewH) > 0.5) relayout();
  });
  observer.observe(screen);

  function onVisibility() {
    if (document.hidden) {
      cancelDrags();
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastT = 0;
      return;
    }
    for (const vis of visuals.values()) {
      if (!vis.riding && !vis.glide && !vis.pendingDone) continue;
      const done = vis.pendingDone;
      settle(vis, false);
      done?.();
    }
    kick();
  }
  document.addEventListener('visibilitychange', onVisibility);

  let firstId = startLevel(progress, IDS);
  const openPicker = firstId == null;
  let devAsked = false;
  if (import.meta.env.DEV) {
    const asked = Number(new URLSearchParams(location.search).get('shapes'));
    if (IDS.includes(asked)) {
      firstId = asked;
      devAsked = true;
    }
  }
  showLevel(firstId ?? IDS[IDS.length - 1]);
  if (openPicker && !devAsked) togglePicker();

  let hooks = null;
  if (import.meta.env.DEV) {
    const placeById = (id) => {
      const cur = state.pieces[id];
      if (phase !== 'play' || !cur || cur.where === 'placed' || isHeld(id)) return false;
      const open = openSlots(level, state, id);
      const slot = open.find((item) => item.id === id) || open[0];
      if (!slot) return false;
      let result = drop(level, state, id, slot.x, slot.y);
      state = result.state;
      let guard = 0;
      while (state.pieces[id].where === 'parked' && guard < 4) {
        result = turn(level, state, id);
        state = result.state;
        guard += 1;
      }
      const vis = visuals.get(id);
      spinTo(vis, state.pieces[id].rot, false);
      if (result.result === 'placed') {
        placed(id, result.slot, -1, performance.now(), result.evicted);
        return true;
      }
      settle(vis, false);
      syncAll();
      return false;
    };
    hooks = {
      get levelId() { return level.id; },
      get phase() { return phase; },
      get state() { return state; },
      get layout() { return layout; },
      get progress() { return serializeProgress(progress); },
      show: showLevel,
      place: placeById,
      solve() {
        for (const p of level.pieces) placeById(p.id);
      },
      hint: doHint,
      peek: doPeek,
      tip: startGhost,
    };
    window.__shapes = hooks;
  }

  return {
    destroy() {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointerup', onAnyUp, true);
      window.removeEventListener('pointercancel', onAnyUp, true);
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
      stopGhost();
      for (const anim of paradeAnims) anim.cancel();
      paradeAnims = [];
      drags.clear();
      moments.clear();
      table.destroy();
      voice.cancel();
      voice.destroy();
      if (hooks && window.__shapes === hooks) delete window.__shapes;
      if (screen.isConnected) screen.remove();
    },
  };
}
