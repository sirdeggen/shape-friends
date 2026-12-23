// The quiet scene at the end of a chapter: the bay she just filled, and three equal choices. Nothing starts by itself.
import { PAL } from '../art/paper.js';
import { paintPlace } from '../art/places.js';
import { makeFigure } from '../art/figure.js';
import { paintBay, BAY_FIELD } from '../art/bay.js';
import { makeWell } from './well.js';
import { CHAPTERS, REST, LINES } from '../story.js';
import { startChapter } from './place.js';

export function enter(app, params) {
  const ch = Math.max(1, Math.min(5, params.chapter || 1));
  const chapter = CHAPTERS[ch - 1];
  const data = app.store.data;
  const { w, h } = app;
  const port = h > w;
  const root = document.createElement('div');
  root.className = 'sf-scene';
  app.stage.append(root);
  app.info.scene = 'rest';
  app.info.chapter = ch;
  app.info.puzzle = null;
  app.info.kind = null;
  app.info.phase = 'play';
  app.save((d) => { d.where = { scene: 'rest', chapter: ch, puzzle: null }; d.chapter = Math.max(d.chapter, ch); });
  const bg = paintPlace(ch, w, h, app.dpr, { noLine: true, mode: 'rest' }).canvas;
  bg.className = 'sf-bg';
  bg.style.cssText = `width:${w}px;height:${h}px`;
  root.append(bg);
  app.chrome(root);

  // the bay, on a spotlight of its own colour
  const phone = Math.min(w, h) < 500;
  const bay = phone ? Math.min(250, w * 0.64) : port ? Math.min(w - 48, 520, h * 0.42) : Math.min(h * 0.62, w * 0.48);
  const bx = phone ? 12 : port ? (w - bay) / 2 : Math.max(36, w * 0.06);
  const by = phone ? 100 : port ? 112 : Math.max(104, h * 0.1);
  const spot = document.createElement('div');
  const f = BAY_FIELD[ch];
  spot.style.cssText = `position:absolute;left:${bx - bay * 0.35}px;top:${by - bay * 0.3}px;width:${bay * 1.7}px;height:${bay * 1.6}px;border-radius:50%;background:radial-gradient(closest-side, ${f}66, ${f}00);pointer-events:none`;
  root.append(spot);
  const cv = paintBay(ch, bay, bay, app.dpr, data.solved);
  cv.style.cssText += `;position:absolute;left:${bx}px;top:${by}px;filter:drop-shadow(0 8px 14px rgba(7,16,74,0.4))`;
  root.append(cv);

  // the friend of the chapter and Audrey, glad
  const friendId = chapter.friend;
  const feet = phone ? by + bay : port ? by + bay + 0.26 * h : 0.8 * h;
  const tallFeet = 0.83 * h; // a tablet in portrait: the figures stand beside the line, Audrey at more than a quarter of the height
  const aud = makeFigure(app, 'audrey', phone ? 0.19 * h : (port ? 0.27 : 0.36) * h, { pose: 'glad', x: phone ? w - 88 : port ? 0.2 * w : 0.7 * w, footY: phone ? feet : port ? tallFeet : 0.8 * h, anim: 'sf-breathe' });
  const friendSpot = { height: phone ? 0.12 * h : (port ? 0.18 : 0.3) * h, x: phone ? w - 46 : port ? 0.86 * w : 0.88 * w, footY: phone ? feet : port ? tallFeet : 0.8 * h };
  const makeFriend = (id, pose) => makeFigure(app, id, friendSpot.height, { pose, x: friendSpot.x, footY: friendSpot.footY, anim: id === 'dot' ? 'sf-bounce' : 'sf-breathe', delay: 0.4 });
  let fr = makeFriend(friendId, 'glad');
  root.append(aud.el, fr.el);

  // the line
  const ww = port ? w - 48 : Math.min(w - bx - bay - 60, 480);
  const wrect = port ? (phone ? { x: 12, y: by + bay + 12, w: w - 24, h: 130 } : { x: 0.38 * w, y: by + bay + 14, w: w - 24 - 0.38 * w, h: 104 }) : { x: bx + bay + 28, y: by + 6, w: ww, h: 120 };
  const well = makeWell(app, root, wrect, { size: 24, name: 'well', zIndex: 20 });
  const lines = REST[ch] || [];
  const intro = () => app.lines.say(lines, (l) => well.show(l));

  // three equal cards
  const gap = 14;
  const cols = w >= 3 * 200 + 2 * gap + 40 ? 3 : 2;
  const cw = Math.min(220, Math.floor((w - 2 * 14 - (cols - 1) * gap) / cols));
  const chh = 120;
  const cards = [
    { name: 'stay', label: 'Stay and look', icon: 'look', colour: PAL.sky, onPress: () => app.go('wall', { back: ['rest', { chapter: ch }] }) },
    { name: 'nextchapter', label: ch === 5 ? (data.finale ? 'Look at the wall' : 'The wall') : 'Next chapter', icon: ch === 5 && data.finale ? 'look' : 'arrow', colour: PAL.leaf, onPress: () => (ch === 5 ? (data.finale ? app.go('wall', {}) : app.go('story', { key: 'F', then: ['puzzle', { id: 'F' }] })) : startChapter(app, ch + 1)) },
    { name: 'free', label: 'Free play', icon: 'scissors', colour: PAL.magenta, onPress: () => app.go('studio', { back: ['rest', { chapter: ch }] }) },
  ];
  const mb = Math.max(18, app.ins.b + 8);
  const rowsN = Math.ceil(cards.length / cols);
  const placed = [];
  cards.forEach((c, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const inRow = row === rowsN - 1 ? cards.length - row * cols : cols;
    const rowW = inRow * cw + (inRow - 1) * gap;
    const x = (w - rowW) / 2 + col * (cw + gap);
    const y = h - mb - chh - (rowsN - 1 - row) * (chh + 12);
    const b = app.btn({ name: c.name, label: c.label, icon: c.icon, font: 'display', size: cw < 200 ? 18 : 20, shape: 'rect', colour: c.colour, w: cw, h: chh, x, y, onPress: c.onPress });
    b.style.zIndex = '22';
    placed.push(b);
    root.append(b);
  });

  // a natural pause, once, after about three chapters in one sitting
  app.session.counted = app.session.counted || new Set();
  if (!app.session.counted.has(ch)) {
    app.session.counted.add(ch);
    app.session.chapters += 1;
  }
  let pauseUi = [];
  if (app.session.chapters >= 3 && !app.session.pauseShown) {
    app.session.pauseShown = true;
    // the yawning line is Quad's, so Quad is the one on screen
    if (friendId !== 'quad') {
      fr.destroy();
      fr = makeFriend('quad', 'yawn');
      root.append(fr.el);
    } else fr.set('yawn');
    well.show(LINES.PAUSE);
    app.lines.say([LINES.PAUSE], () => {});
    placed.forEach((b) => { b.hidden = true; });
    const supper = app.btn({ name: 'supper', label: 'Supper time', icon: 'home', font: 'display', size: 20, shape: 'rect', colour: PAL.vermilion, w: cw, h: chh, x: w / 2 - cw - gap / 2, y: h - mb - chh, onPress: () => app.go('title', {}) });
    const more = app.btn({ name: 'more', label: 'A little more', icon: 'arrow', font: 'display', size: 20, shape: 'rect', colour: PAL.leaf, w: cw, h: chh, x: w / 2 + gap / 2, y: h - mb - chh, onPress: () => {
      pauseUi.forEach((b) => b.remove());
      placed.forEach((b) => { b.hidden = false; });
      if (friendId !== 'quad') {
        fr.destroy();
        fr = makeFriend(friendId, 'glad');
        root.append(fr.el);
      } else fr.set('glad');
      well.show(lines[0]);
    } });
    [supper, more].forEach((b) => { b.style.zIndex = '26'; root.append(b); });
    pauseUi = [supper, more];
  } else {
    app.after(intro, 500);
  }
  app.setAmbient(ch);
  app.sounds.chord(ch);
  return {
    exit() {
      aud.destroy();
      fr.destroy();
      well.destroy();
      root.remove();
    },
  };
}
