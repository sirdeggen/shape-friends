// A story beat: one illustration, one speaker, one line, and a big arrow to go on.
import { PAL } from '../art/paper.js';
import { paintPlace } from '../art/places.js';
import { makeFigure } from '../art/figure.js';
import { makeWell } from './well.js';
import { BEATS, LINES } from '../story.js';
import { buildWall } from './wall.js';
import { paintBarrel } from '../art/scenes.js';

export function enter(app, params) {
  const key = params.key;
  let list = BEATS[key] || BEATS.P;
  if (key === 'P' && params.welcome) list = [{ id: 'P0', place: 1, show: ['audrey', 'quad'], ...LINES.P0 }, ...list];
  const root = document.createElement('div');
  root.className = 'sf-scene';
  app.stage.append(root);
  app.info.scene = 'story';
  app.info.puzzle = null;
  app.info.kind = null;
  app.info.phase = 'play';
  const { w, h } = app;
  const alive = { v: true };
  let i = params.i || 0;
  const bgs = new Map();
  let figs = [];
  let barrels = [];
  let well = null;
  const bgHolder = document.createElement('div');
  bgHolder.style.cssText = 'position:absolute;inset:0';
  root.append(bgHolder);
  app.chrome(root);
  const next = app.btn({ name: 'beat-next', label: 'Next', font: 'display', size: 26, icon: 'arrow', layout: 'row', shape: 'tab', colour: PAL.vermilion, w: 200, h: 84, x: w - Math.max(14, app.ins.r) - 200, y: h - Math.max(14, app.ins.b) - 84, repeat: true, onPress: () => advance() });
  next.style.zIndex = '25';
  root.append(next);
  let timer = 0;

  function show() {
    const beat = list[i];
    app.info.chapter = beat.place;
    figs.forEach((f) => f.destroy());
    figs = [];
    barrels.forEach((b) => b.remove());
    barrels = [];
    bgHolder.textContent = '';
    if (beat.wall) {
      // the Festival Wall itself, with its niche filled from the moment Wobble is named
      // the wall hangs above a floor of its own, where the people stand and the line is read: nothing covers the niche
      const floorH = h > w ? (Math.min(w, h) < 500 ? 178 : 150) + 96 + 40 : 176;
      buildWall(app, bgHolder, { finale: ['F4', 'F5', 'F6', 'F7'].includes(beat.id), interactive: false, extraBottom: floorH });
    } else {
      const bgKey = `${beat.place}${beat.look || ''}`;
      if (!bgs.has(bgKey)) {
        const cv = paintPlace(beat.place, w, h, app.dpr, { noLine: true, mode: 'story', look: beat.look }).canvas;
        cv.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px`;
        bgs.set(bgKey, cv);
      }
      bgHolder.append(bgs.get(bgKey));
    }
    // the speaker large on one side, a listener smaller on the other
    const [main, other] = beat.show;
    const portrait = h > w;
    const onWall = !!beat.wall;
    const small = Math.min(w, h) < 500;
    // in portrait the wall's floor holds the line with the speaker standing beside it, and the guests along the bottom, left of Next
    const figW = small ? 0 : 124; // on a tablet in portrait the speaker stands beside the line; on a phone the line is full width and she stands left of Next
    const wellBottom = h - Math.max(24, app.ins.b + 8) - 96;
    // in portrait the people stand on the line of text's upper edge, never behind it
    const phoneWell = small ? (beat.wall ? 178 : 210) : 150;
    const wellTop = h - phoneWell - Math.max(24, app.ins.b + 8) - 96;
    const feet = onWall ? (portrait ? (small ? h - Math.max(14, app.ins.b + 6) : wellBottom - 4) : h - Math.max(24, app.ins.b + 20)) : portrait ? Math.min(0.67 * h, wellTop - 10) : 0.76 * h;
    // a beat may set its own composition (ms, mx, os, ox); in portrait the people are drawn a little smaller
    const pk = portrait ? 0.74 : 1;
    const speakerHRaw = onWall ? (portrait ? (small ? 0.12 : 0.14) * h : 0.27 * h) : beat.ms ? beat.ms * pk * h : (portrait ? 0.34 : 0.44) * h;
    // in portrait the speaker never takes more than 0.6 of the width, so that the listener stands beside and not behind
    const speakerH = onWall ? speakerHRaw : Math.min(speakerHRaw, feet - Math.max(app.ins.t, 12) - 96, portrait && other ? 0.5 * w : 1e9);
    const speakerX = onWall ? (portrait ? (small ? 48 : 24 + figW / 2 - 6) : 0.125 * w) : beat.mx ? (portrait ? 0.27 : beat.mx) * w : main === 'audrey' ? (portrait ? 0.3 * w : 0.24 * w) : (portrait ? 0.34 * w : 0.28 * w);
    const poseOf = (id, isMain) => {
      if (id === 'audrey') return beat.mood === 'glad' ? 'glad' : beat.mood === 'cheer' ? 'cheer' : beat.mood === 'thinking' ? 'thinking' : beat.mood === 'shy' ? 'shy' : 'idle';
      if (id === 'wobble') return beat.peek ? 'peek' : beat.mood === 'glad' ? 'glad' : isMain ? 'shy' : 'idle';
      if (id === 'dot') return beat.mood === 'offer' ? 'offer' : beat.mood === 'glad' ? 'glad' : 'idle';
      if (id === 'quad') return 'idle';
      return 'idle';
    };
    const peekers = [];
    // Next stands at the bottom right: a figure on the floor of the wall keeps clear of it and of the screen's edges
    const nextLeft = w - Math.max(14, app.ins.r) - 200;
    const add = (id, x, ht, isMain) => {
      if (id === 'wobble' && beat.peek) peekers.push({ x, ht });
      const f = makeFigure(app, id, ht, { pose: poseOf(id, isMain), x, footY: feet, anim: id === 'dot' ? 'sf-bounce' : 'sf-breathe', keepIn: [8, onWall && !isMain ? nextLeft - 8 : w - 8] });
      f.el.style.zIndex = '6';
      root.append(f.el);
      figs.push(f);
    };
    if (other && !beat.guests) add(other, onWall ? (portrait ? (small ? 118 : w - 60) : 0.72 * w) : beat.ox ? (portrait ? 0.8 : beat.ox) * w : portrait ? 0.76 * w : 0.74 * w, onWall ? (portrait ? (small ? 0.1 : 0.16) : 0.22) * h : beat.os ? beat.os * pk * h : (portrait ? 0.24 : 0.32) * h, false);
    if (beat.guests) {
      ['mommy', 'daddy', 'mia', 'olivia'].forEach((g, k) => {
        const gy = portrait ? h - Math.max(14, app.ins.b + 6) : 0.97 * h;
        const gh = portrait ? (small ? 0.075 : 0.095) * h : 0.17 * h;
        const f = makeFigure(app, 'guest', gh, { pose: 'clap', guest: g, x: portrait ? (small ? 84 + k * 27 : 36 + k * 74) : (0.64 + k * 0.045) * w, footY: gy - (k % 2) * 0.008 * h, anim: 'sf-breathe', delay: k * 0.3 });
        f.el.style.zIndex = '5';
        root.append(f.el);
        figs.push(f);
      });
    }
    add(main, speakerX, speakerH, true);
    // Wobble watches from behind the paint barrel
    for (const pk of peekers) {
      const bw = 0.34 * pk.ht;
      const bh = 0.42 * pk.ht;
      const bar = paintBarrel(bw, bh, app.dpr);
      bar.canvas.style.cssText = `position:absolute;pointer-events:none;z-index:7;width:${bw + 24}px;height:${bh + 24}px;left:${pk.x - bw * 0.5 - 0.2 * pk.ht - 12}px;top:${feet - bh + 6 - 12}px`;
      root.append(bar.canvas);
      barrels.push(bar.canvas);
    }
    well?.destroy();
    const phone = Math.min(w, h) < 500;
    const wh = phone ? (beat.wall ? 178 : 210) : 150;
    const ww = portrait ? w - 48 : beat.wall ? Math.min(0.36 * w, w - 440) : Math.min(0.62 * w, w - 440);
    const rect = { x: portrait ? 24 + (beat.wall ? figW : 0) : Math.max(24, app.ins.l + 24) + (beat.wall ? 0.19 * w : 0), y: h - wh - Math.max(24, app.ins.b + 8) - (portrait ? 96 : 0), w: beat.wall && portrait ? w - 48 - figW : ww, h: wh };
    well = makeWell(app, root, rect, { size: phone ? 24 : 26, name: 'beat-text', zIndex: 20 });
    well.show(beat);
    app.lines.say([beat], () => {});
    app.sounds.pat();
    if (i + 1 < list.length) app.lines.prepare([list[i + 1]]);
  }

  let finished = false;
  function advance() {
    if (finished) return;
    app.lines.cancel();
    if (i + 1 < list.length) {
      i += 1;
      params.i = i;
      show();
      return;
    }
    finish();
  }
  function finish() {
    if (finished) return;
    finished = true;
    if (key === 'F' || key === 'F2') {
      app.save((d) => { if (!d.beats.includes('F')) d.beats.push('F'); });
    } else if (BEATS[key]) {
      app.save((d) => {
        if (!d.beats.includes(key)) d.beats.push(key);
        if (key === 'P') d.welcomeBack = false;
      });
    }
    const [scene, p] = params.then || ['place', { chapter: 1 }];
    app.go(scene, p);
  }
  show();
  app.setAmbient(list[0].place);
  return {
    exit() {
      alive.v = false;
      clearTimeout(timer);
      figs.forEach((f) => f.destroy());
      well?.destroy();
      root.remove();
    },
  };
}
