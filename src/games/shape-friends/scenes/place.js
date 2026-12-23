// A chapter's place: four paper pictures hang on a line. She picks any, in any order.
import * as E from '../engine.js';
import { PAL, mix } from '../art/paper.js';
import { paintPlace, placeLayout } from '../art/places.js';
import { makeFigure } from '../art/figure.js';
import { pictureCanvas, silhouetteCanvas } from '../art/thumb.js';
import { CHAPTERS, LINES } from '../story.js';
import { makeWell } from './well.js';

/** begin a chapter: its arrival beats (once), the choice in chapter 2, then the place */
export function startChapter(app, n) {
  const d = app.store.data;
  app.save((s) => {
    s.chapter = Math.max(s.chapter, n);
    s.where = { scene: 'place', chapter: n, puzzle: null };
  });
  if (n === 1) return app.go('place', { chapter: 1 });
  const key = `c${n}`;
  const then = n === 2 && d.choices.c2 === 0 ? ['choice', { key: 'c2' }] : ['place', { chapter: n }];
  if (!d.beats.includes(key)) return app.go('story', { key, then });
  return app.go(then[0], then[1]);
}

const SILHOUETTE = [PAL.ultra, PAL.vermilion, PAL.leaf, PAL.magenta];

export function enter(app, params) {
  const ch = Math.max(1, Math.min(5, params.chapter || 1));
  const chapter = CHAPTERS[ch - 1];
  const data = app.store.data;
  const { w, h } = app;
  const root = document.createElement('div');
  root.className = 'sf-scene';
  app.stage.append(root);
  app.info.scene = 'place';
  app.info.chapter = ch;
  app.info.puzzle = null;
  app.info.kind = null;
  app.info.phase = 'play';
  app.save((s) => { s.where = { scene: 'place', chapter: ch, puzzle: null }; s.chapter = Math.max(s.chapter, ch); });
  const P = placeLayout(w, h, app.ins);
  const bg = paintPlace(ch, w, h, app.dpr, { lines: P.lines, mode: 'place' }).canvas;
  bg.className = 'sf-bg';
  bg.style.cssText = `width:${w}px;height:${h}px`;
  root.append(bg);
  app.chrome(root);

  // the four sheets on the line
  const done = new Set(Object.keys(data.solved));
  const firstOpen = chapter.puzzles.find((q) => !done.has(q));
  const small = Math.min(w, h) < 500;
  chapter.puzzles.forEach((pid, i) => {
    const s = P.sheets[i];
    const puzzle = E.byId.get(pid);
    const el = app.btn({ name: `sheet:${pid}`, aria: `${puzzle.title}, picture ${i + 1}${done.has(pid) ? ', finished' : ''}`, shape: 'rect', colour: PAL.paper, w: s.size, h: s.size, x: s.x, y: s.y, onPress: () => openPuzzle(pid) });
    el.classList.add('sf-sheet');
    el.style.transform = `rotate(${s.tilt}deg)`;
    el.style.zIndex = '5';
    // the picture she made, or plain white paper
    const holder = document.createElement('div');
    holder.style.cssText = `position:absolute;left:${s.size * 0.08}px;top:${s.size * 0.08}px;width:${s.size * 0.84}px;height:${s.size * 0.84}px;pointer-events:none`;
    if (done.has(pid)) holder.append(pictureCanvas(puzzle, data.solved[pid].p, s.size * 0.84, s.size * 0.84, app.dpr));
    else holder.append(silhouetteCanvas(puzzle, s.size * 0.84, s.size * 0.84, app.dpr, mix(SILHOUETTE[i], PAL.paper, 0.3)));
    el.append(holder);
    const num = document.createElement('span');
    num.className = 'sf-sheetnum';
    num.textContent = pid;
    num.style.fontSize = small ? '18px' : '22px';
    el.append(num);
    // clothes pegs
    for (const px of [0.2, 0.8]) {
      const peg = document.createElement('i');
      peg.className = 'sf-peg';
      peg.style.left = `${px * 100}%`;
      el.append(peg);
    }
    if (pid === firstOpen) el.classList.add('sf-next');
    root.append(el);
  });

  // people
  const audrey = makeFigure(app, 'audrey', P.audrey.h, { pose: 'idle', x: P.audrey.x, footY: P.audrey.footY, anim: 'sf-breathe' });
  const friendId = chapter.friend;
  const friend = makeFigure(app, friendId, P.friend.h, { pose: friendId === 'quad' ? 'wave' : 'idle', x: P.friend.x, footY: P.friend.footY, anim: friendId === 'dot' ? 'sf-bounce' : 'sf-breathe', delay: 0.5 });
  root.append(audrey.el, friend.el);
  // Ro, who builds things and never speaks, keeps the bench in the Cutting Room and the plaza
  const ro = ch === 1 || ch === 3 ? makeFigure(app, 'ro', P.friend.h * 0.78, { pose: 'idle', x: (P.port ? (small ? 0.3 : 0.35) : 0.32) * w, footY: P.friend.footY - 0.012 * h, anim: 'sf-breathe', delay: 0.9 }) : null;
  if (ro) root.append(ro.el);
  let wob = null;
  if (data.waiting.wobble) {
    wob = makeFigure(app, 'wobble', P.doorstep.h, { pose: 'waiting', x: P.doorstep.x, footY: P.doorstep.footY });
    wob.el.dataset.name = 'wobble-door';
    wob.el.style.pointerEvents = 'auto';
    wob.el.style.touchAction = 'none';
    wob.el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      app.save((s) => { s.waiting.wobble = false; });
      app.sounds.mend(523.25);
      wob.set('mended');
      wob.hop();
      well.say([LINES.MEND_WOBBLE, LINES.MEND_WOBBLE_R]);
      app.after(() => wob.destroy(), 900);
    });
    root.append(wob.el);
  }
  // the text well: a line when she arrives
  const ww = P.port ? w - 48 : Math.min(0.5 * w, 520);
  // a line on arrival, at the top where it covers neither figure, and it steps aside once said
  const wh = P.port ? P.well.h : 120;
  const wy = P.port ? P.well.y : Math.max(12, app.ins.t) + 4;
  const well = makeWell(app, root, { x: (w - ww) / 2, y: wy, w: ww, h: wh }, { size: 24, name: 'well', zIndex: 15 });
  well.el.style.opacity = '0';
  well.el.style.pointerEvents = 'none';
  well.el.style.transition = 'opacity .4s';
  const origSay = well.say;
  well.say = (lines) => {
    well.el.style.opacity = '1';
    well.el.style.pointerEvents = '';
    return origSay(lines).then((r) => {
      well.el.style.opacity = '0';
      well.el.style.pointerEvents = 'none';
      return r;
    });
  };
  if (ch === 1 && !app.session.placeSaid) {
    app.session.placeSaid = true;
    app.after(() => well.say([LINES.C1_PLACE]), 500);
  }

  // small buttons
  const mr = Math.max(12, app.ins.r);
  const mb = Math.max(12, app.ins.b);
  // on a phone Free play sits in the top bar beside Home and Wall alone in the bottom corner, so that neither covers a pair of feet
  const bw = small ? 84 : 96;
  const bh = small ? 84 : 92;
  const wallBtn = app.btn({ name: 'wall', label: 'Wall', icon: 'wall', shape: 'rect', colour: PAL.deepMag, w: bw, h: bh, x: w - mr - bw, y: h - mb - bh, onPress: () => app.go('wall', { back: ['place', { chapter: ch }] }) });
  const freeBtn = small
    ? app.btn({ name: 'free', label: 'Free play', icon: 'scissors', shape: 'rect', colour: PAL.magenta, w: 98, h: 76, x: Math.max(12, app.ins.l) + 84 + 8, y: Math.max(12, app.ins.t) + 4, size: 15, onPress: () => app.go('studio', { back: ['place', { chapter: ch }] }) })
    : app.btn({ name: 'free', label: 'Free play', icon: 'scissors', shape: 'hex', colour: PAL.magenta, w: 124, h: 98, x: w - mr - 96 - 8 - 124, y: h - mb - 98, onPress: () => app.go('studio', { back: ['place', { chapter: ch }] }) });
  [wallBtn, freeBtn].forEach((b) => { b.style.zIndex = '20'; root.append(b); });
  // all four pictures are done: a plain way on, to the quiet scene which shows what she made
  if (chapter.puzzles.every((q) => done.has(q))) {
    const ow = small ? 132 : 156;
    const oh = 96;
    // in portrait it sits where the line of text stood (the line has stepped aside by then); in landscape between Ro and the friend
    // on a phone it stands above Wall, in the free corner; on a tablet in portrait where the line of text stood
    const ox = small ? w - mr - ow : P.port ? (w - ow) / 2 : 0.5 * w - ow / 2 - 40;
    const oy = small ? h - mb - bh - 10 - oh : P.port ? P.well.y + (P.well.h - oh) / 2 : h - mb - oh;
    const onward = app.btn({ name: 'rest', label: 'All done', aria: 'All four pictures are done. Go on', icon: 'arrow', font: 'display', size: 19, shape: 'rect', colour: PAL.leaf, w: ow, h: oh, x: Math.max(12, ox), y: oy, onPress: () => { app.sounds.pat(); app.go('rest', { chapter: ch }); } });
    onward.style.zIndex = '21';
    onward.classList.add('sf-next');
    root.append(onward);
  }

  function openPuzzle(pid) {
    app.sounds.pat();
    if (pid === '4.2' && data.choices.c4 === 0 && !data.solved['4.2']) {
      app.go('choice', { key: 'c4', then: ['puzzle', { id: '4.2' }] });
      return;
    }
    // a finished picture is looked at, unless she left it halfway through another way
    app.go('puzzle', { id: pid, ...(done.has(pid) && data.current?.id !== pid ? { view: true } : {}) });
  }

  app.setAmbient(ch);
  return {
    exit() {
      audrey.destroy();
      friend.destroy();
      ro?.destroy();
      wob?.destroy();
      well.destroy();
      root.remove();
    },
  };
}
