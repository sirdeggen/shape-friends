// A real choice, both ways safe: two equal cards, no glow, no recommended side. Either can be mended later.
import { PAL } from '../art/paper.js';
import { paintPlace } from '../art/places.js';
import { makeFigure } from '../art/figure.js';
import { makeWell } from './well.js';
import { LINES } from '../story.js';
import { miniMarch, miniSlice } from '../art/mini.js';

export function enter(app, params) {
  const key = params.key === 'c4' ? 'c4' : 'c2';
  const ch = key === 'c2' ? 2 : 4;
  const root = document.createElement('div');
  root.className = 'sf-scene';
  app.stage.append(root);
  app.info.scene = 'choice';
  app.info.chapter = ch;
  app.info.puzzle = null;
  app.info.kind = null;
  app.info.phase = 'play';
  const { w, h } = app;
  const bg = paintPlace(ch, w, h, app.dpr, { noLine: true, mode: 'choice' }).canvas;
  bg.className = 'sf-bg';
  bg.style.cssText = `width:${w}px;height:${h}px`;
  root.append(bg);
  const veil = document.createElement('div');
  veil.style.cssText = 'position:absolute;inset:0;background:rgba(251,248,240,0.4)';
  root.append(veil);
  app.chrome(root);
  const port = h > w;
  const friendId = key === 'c2' ? 'wobble' : 'dot';
  const friend = makeFigure(app, friendId, (port ? 0.26 : 0.4) * h, { pose: key === 'c2' ? 'shy' : 'offer', x: port ? 0.2 * w : 0.17 * w, footY: port ? 0.93 * h : 0.9 * h, anim: friendId === 'dot' ? 'sf-bounce' : 'sf-breathe' });
  friend.el.style.zIndex = '4';
  root.append(friend.el);

  const q = key === 'c2' ? LINES.C2_Q : LINES.C4_Q;
  const ww = port ? w - 48 : Math.min(0.62 * w, 640);
  const well = makeWell(app, root, { x: (w - ww) / 2, y: Math.max(app.ins.t, 12) + (port ? 100 : 20), w: ww, h: w < 500 ? 150 : 112 }, { size: w < 500 ? 24 : 26, name: 'question', zIndex: 20 });
  well.show(q);
  app.lines.say([q], () => {});

  const cw = 220;
  const gap = 40;
  const cards = key === 'c2'
    ? [['A', 'In front', miniMarch(200, 150, app.dpr, { front: true })], ['B', 'At the side', miniMarch(200, 150, app.dpr, { front: false })]]
    : [['A', 'In the moon', miniSlice(200, 150, app.dpr, { inside: true })], ['B', 'In the box', miniSlice(200, 150, app.dpr, { inside: false })]];
  const top = port ? Math.max(0.34 * h, Math.max(app.ins.t, 12) + (w < 500 ? 280 : 100)) : (h - 220) / 2 + 40;
  const left = port ? (w - cw) / 2 : Math.max((w - (2 * cw + gap)) / 2, Math.min(0.62 * w - cw - gap / 2, w - (2 * cw + gap) - 24));
  let chosen = false;
  cards.forEach(([name, word, pic], i) => {
    const x = port ? left : left + i * (cw + gap);
    const y = port ? top + i * (220 + 24) : top;
    const b = app.btn({ name: `card:${name}`, label: word, font: 'display', size: 22, shape: 'rect', colour: PAL.paper, w: cw, h: 220, x, y, labelBottom: 14, onPress: () => choose(i) });
    pic.style.cssText = 'position:absolute;left:22px;top:16px;width:176px;height:132px;pointer-events:none';
    b.append(pic);
    b.style.zIndex = '22';
    b.dataset.card = name;
    root.append(b);
  });

  function choose(i) {
    if (chosen) return;
    chosen = true;
    app.sounds.bell(i ? 440 : 523.25);
    app.save((d) => {
      if (key === 'c2') {
        d.choices.c2 = i + 1;
        d.waiting.wobble = i === 1;
      } else {
        d.choices.c4 = i + 1;
        d.waiting.twelfth = i === 1;
      }
    });
    root.querySelectorAll('.pb[data-card]').forEach((el) => { el.style.pointerEvents = 'none'; el.style.opacity = '0.55'; });
    const line = key === 'c2' ? (i ? LINES.C2_RB : LINES.C2_RA) : (i ? LINES.C4_RB : LINES.C4_RA);
    friend.set(i ? 'waiting' : 'glad');
    if (i === 0) friend.hop();
    well.show(line);
    app.lines.say([line], () => {}).then(() => {
      app.after(go, 500);
    });
    // never wait on the voice: go on after a reading time at most
    app.after(go, 4200);
  }
  let went = false;
  function go() {
    if (went) return;
    went = true;
    const [scene, p] = params.then || ['place', { chapter: ch }];
    app.go(scene, p);
  }
  app.setAmbient(ch);
  return {
    exit() {
      friend.destroy();
      well.destroy();
      root.remove();
    },
  };
}
