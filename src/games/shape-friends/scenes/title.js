// The title: a living picture with the name lettered into the bunting, and big picture buttons.
import { PAL } from '../art/paper.js';
import { titleLayout, paintTitle, paintBarrel } from '../art/scenes.js';
import { makeFigure } from '../art/figure.js';
import { CHAPTERS, LINES } from '../story.js';
import { grownups, pictureDialog } from './overlays.js';
import { miniWall } from '../art/mini.js';

export function chapterLabel(d) {
  if (d.finale) return 'The Festival Wall';
  const ch = CHAPTERS[Math.max(0, Math.min(4, (d.where?.chapter || d.chapter || 1) - 1))];
  return `Chapter ${ch.n}: ${ch.name}`;
}

/**
 * Where Continue goes. Only a place in the story brings her back (a puzzle, a place, a rest); the wall and the studio
 * are side trips, so they never decide: otherwise one cut shape in Free play would hide Begin and trap her there.
 */
export function continueTarget(d) {
  const w = d.where || {};
  if (d.finale && d.beats.includes('P')) return ['wall', {}];
  if (w.scene === 'puzzle' && w.puzzle) return ['puzzle', { id: w.puzzle }];
  if (w.scene === 'rest') return ['rest', { chapter: w.chapter || d.chapter }];
  if (d.welcomeBack || !d.beats.includes('P')) return ['story', { key: 'P', then: ['place', { chapter: 1 }], welcome: d.welcomeBack }];
  if (d.finale) return ['wall', {}];
  const n = w.scene === 'place' ? w.chapter || d.chapter : d.chapter;
  // every picture of the chapter is done: her place is the quiet scene at its end, not four solved sheets
  if (w.scene === 'place' && n >= 1 && n <= 5 && CHAPTERS[n - 1].puzzles.every((q) => d.solved[q]) && (n === 1 || d.beats.includes(`c${n}`))) return ['rest', { chapter: n }];
  // a place she has not been welcomed to yet (she reloaded during the arrival beats or the choice) starts with them
  const choose = n >= 2 && d.choices.c2 === 0;
  const afterBeats = choose ? ['choice', { key: 'c2' }] : ['place', { chapter: n }];
  if (n >= 2 && !d.beats.includes(`c${n}`)) return ['story', { key: `c${n}`, then: afterBeats }];
  if (choose) return ['choice', { key: 'c2', then: ['place', { chapter: n }] }];
  return ['place', { chapter: n }];
}

export function enter(app) {
  const { w, h } = app;
  const d = app.store.data;
  const L = titleLayout(w, h);
  const root = document.createElement('div');
  root.className = 'sf-scene';
  app.stage.append(root);
  app.info.scene = 'title';
  app.info.puzzle = null;
  app.info.kind = null;
  app.info.phase = 'play';
  app.info.placed = 0;
  app.info.total = 0;
  const alive = { v: true };

  const h1 = document.createElement('h1');
  h1.className = 'sf-sr';
  h1.textContent = 'Shape Friends';
  root.append(h1);

  // the picture, painted once the fonts have arrived so the bunting letters are the right ones
  const bg = document.createElement('div');
  bg.className = 'sf-bg';
  bg.style.cssText = `width:${w}px;height:${h}px;background:#1F3FBF`;
  root.append(bg);
  const paint = () => {
    if (!alive.v) return;
    const { canvas, bunting } = paintTitle(w, h, app.dpr);
    canvas.style.cssText = `width:${w}px;height:${h}px;display:block`;
    // the pennants hang from the left pole and move half a degree, slowly (not at all with reduced motion)
    bunting.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px;transform-origin:${L.pole.x}px ${L.pole.y0}px;animation:sf-sway 7s ease-in-out infinite;pointer-events:none`;
    bg.textContent = '';
    bg.append(canvas, bunting);
  };
  const fontsReady = document.fonts?.load ? Promise.race([document.fonts.load('52px "Bowlby One"'), new Promise((r) => setTimeout(r, 900))]) : Promise.resolve();
  const timer = setTimeout(() => fontsReady.then(() => { paint(); document.fonts?.ready?.then(() => {}); }), 0);

  // the folk
  const figs = [];
  const order = L.phone ? ['audrey', 'quad', 'tri', 'dot', 'ro', 'wobble'] : ['wobble', 'audrey', 'quad', 'tri', 'dot', 'ro'];
  const anims = { audrey: 'sf-breathe', quad: 'sf-breathe', tri: 'sf-wobble', dot: 'sf-bounce', ro: 'sf-breathe', wobble: 'sf-wobble' };
  // Wobble grows with her: unsure at first, shy and smiling once half the pictures are made, glad once the wall is full
  const solvedN = Object.keys(d.solved).length;
  const poses = { audrey: 'raised', quad: 'idle', tri: 'idle', dot: 'idle', ro: 'idle', wobble: d.finale ? 'glad' : solvedN >= 10 ? 'shy' : 'peek' };
  order.forEach((id, i) => {
    const [fx, fh] = L.figures[id];
    const f = makeFigure(app, id, fh * h, { pose: poses[id], x: fx * w, footY: L.feet[id] * h, anim: anims[id], delay: i * 0.4 });
    root.append(f.el);
    figs.push(f);
  });
  // the barrel in front of Wobble
  if (!L.port) {
    const bw = 0.058 * w;
    const bh = 0.085 * h;
    const bar = paintBarrel(bw, bh, app.dpr);
    bar.canvas.style.cssText = `position:absolute;pointer-events:none;width:${bw + 24}px;height:${bh + 24}px;left:${L.figures.wobble[0] * w - bw * 1.05 - 12}px;top:${L.feet.wobble * h - bh + 4 - 12}px`;
    root.append(bar.canvas);
  } else {
    const bw = 0.12 * w;
    const bh = 0.07 * h;
    const bar = paintBarrel(bw, bh, app.dpr);
    bar.canvas.style.cssText = `position:absolute;pointer-events:none;width:${bw + 24}px;height:${bh + 24}px;left:${L.figures.wobble[0] * w - bw * 0.8 - 12}px;top:${L.feet.wobble * h - bh + 4 - 12}px`;
    root.append(bar.canvas);
  }

  // buttons
  const m = Math.max(12, app.ins.l);
  const mr = Math.max(12, app.ins.r);
  const mb = Math.max(14, app.ins.b);
  app.chrome(root);
  const hasSave = app.hasSave();
  const rowH = 84;
  const smallH = 92;
  const narrow = w < 520;
  const rowB = h - mb - smallH;
  const newH = narrow ? 72 : rowH;
  const rowN = rowB - newH - 12; // New game, when it sits under Continue
  const rowA = narrow ? (hasSave ? rowN - rowH - 10 : rowB - rowH - 14) : L.port ? rowB - rowH - 14 : h - mb - rowH;
  const go = (name, params) => {
    app.sounds.pat();
    app.go(name, params);
  };
  const put = (b) => { root.append(b); return b; };
  if (!hasSave) {
    put(app.btn({ name: 'begin', label: 'Begin', font: 'display', size: 30, icon: 'arrow', layout: 'row', shape: 'tab', colour: PAL.vermilion, w: 260, h: rowH, x: (w - 260) / 2, y: rowA, onPress: () => {
      app.save((s) => { s.where = { scene: 'story', chapter: 1, puzzle: null }; });
      go('story', { key: 'P', then: ['place', { chapter: 1 }] });
    } }));
  } else {
    const total = narrow ? 260 : 260 + 24 + 200;
    const x0 = (w - total) / 2;
    put(app.btn({ name: 'continue', label: 'Continue', sub: chapterLabel(d), font: 'display', size: 28, icon: 'arrow', layout: 'row', shape: 'tab', colour: PAL.vermilion, w: 260, h: rowH, x: x0, y: rowA, onPress: () => {
      const [name, params] = continueTarget(app.store.data);
      go(name, params);
    } }));
    put(app.btn({ name: 'new', label: 'New game', icon: 'new', layout: 'row', shape: 'rect', colour: PAL.ultra, w: 200, h: newH, x: narrow ? (w - 200) / 2 : x0 + 284, y: narrow ? rowN : rowA, size: 20, iconPad: 4, onPress: () => {
      pictureDialog(app, root, {
        line: LINES.NEW_Q,
        options: [
          { name: 'yes', word: 'Start new', picture: miniWall(200, 150, app.dpr, { folded: true, filled: 0 }), onPress: () => {
            app.store.reset();
            app.puz = null;
            app.session.placeSaid = false;
            app.go('title', {}, { quick: true });
          } },
          { name: 'keep', word: 'Keep mine', picture: miniWall(200, 150, app.dpr, { filled: 6, niche: true }), onPress: () => {} },
        ],
      });
    } }));
  }
  const gx = m;
  put(app.btn({ name: 'grownups', label: 'Grown-ups', icon: 'grownups', shape: 'sun', colour: PAL.lemon, w: 136, h: smallH + 12, x: gx, y: rowB - 10, size: 17, onPress: () => grownups(app, root, () => {}) }));
  const fx = w - mr - 112;
  put(app.btn({ name: 'free', label: 'Free play', icon: 'scissors', shape: 'hex', colour: PAL.magenta, w: 124, h: smallH + 6, x: fx - 12, y: rowB - 6, onPress: () => go('studio', {}) }));
  if (hasSave) put(app.btn({ name: 'wall', label: 'Wall', icon: 'wall', shape: 'rect', colour: PAL.deepMag, w: 104, h: smallH, x: fx - 116, y: rowB, onPress: () => go('wall', {}) }));

  // a long press on the picture opens the grown-ups note
  let press = 0;
  let pressAt = null;
  root.addEventListener('pointerdown', (e) => {
    pressAt = [e.clientX, e.clientY];
    clearTimeout(press);
    press = setTimeout(() => grownups(app, root, () => {}), 1200);
  });
  const cancel = (e) => {
    if (e.type === 'pointermove' && pressAt && Math.hypot(e.clientX - pressAt[0], e.clientY - pressAt[1]) < 12) return;
    clearTimeout(press);
  };
  root.addEventListener('pointerup', cancel);
  root.addEventListener('pointercancel', cancel);
  root.addEventListener('pointermove', cancel);

  app.setAmbient('title');
  return {
    exit() {
      alive.v = false;
      clearTimeout(timer);
      clearTimeout(press);
      figs.forEach((f) => f.destroy());
      app.sounds.stopAmbient();
      root.remove();
    },
  };
}
