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
  app.chrome(root);
  const port = h > w;
  const friendId = key === 'c2' ? 'wobble' : 'dot';
  const phone = Math.min(w, h) < 500;
  // Wobble (or Dot) stands whole, at about a third of the screen, never cut by the edge
  const friend = makeFigure(app, friendId, (port ? 0.26 : 0.34) * h, { pose: key === 'c2' ? 'shy' : 'offer', x: port ? 0.2 * w : 0.125 * w, footY: port ? 0.93 * h : 0.9 * h, anim: friendId === 'dot' ? 'sf-bounce' : 'sf-breathe', keepIn: [10, w - 10] });
  friend.el.style.zIndex = '4';
  root.append(friend.el);

  const q = key === 'c2' ? LINES.C2_Q : LINES.C4_Q;
  const ww = port ? w - 48 : Math.min(0.58 * w, 600);
  // the question sits on the floor of the picture on a tablet in landscape (off the bunting); at the top in portrait
  const wellY = port ? Math.max(app.ins.t, 12) + 100 : h - Math.max(app.ins.b, 12) - 124;
  const wellX = port ? (w - ww) / 2 : Math.max(0.27 * w, (w - ww) / 2);
  const well = makeWell(app, root, { x: wellX, y: wellY, w: ww, h: phone ? 150 : 112 }, { size: phone ? 24 : 26, name: 'question', zIndex: 20 });
  well.show(q);
  app.lines.say([q], () => {});

  // two equal cards, big enough to read at a glance: a large picture and one word
  const gap = phone ? 14 : 32;
  const cw = phone ? Math.floor((w - 2 * Math.max(12, app.ins.l) - gap) / 2) : port ? 300 : 300;
  const chh = phone ? 250 : 300;
  const pw = cw - 28;
  const ph = Math.round(pw * 0.75);
  const cards = key === 'c2'
    ? [['A', 'In front', miniMarch(pw, ph, app.dpr, { front: true })], ['B', 'At the side', miniMarch(pw, ph, app.dpr, { front: false })]]
    : [['A', 'In the moon', miniSlice(pw, ph, app.dpr, { inside: true })], ['B', 'In the box', miniSlice(pw, ph, app.dpr, { inside: false })]];
  const top = port ? Math.max(0.36 * h, Math.max(app.ins.t, 12) + (phone ? 270 : 230)) : Math.max(Math.max(app.ins.t, 12) + 96, (wellY - chh) / 2 + 30);
  const left = port ? (w - (2 * cw + gap)) / 2 : Math.min(w - (2 * cw + gap) - 36, Math.max(0.3 * w, (w - (2 * cw + gap)) / 2 + 0.1 * w));
  let chosen = false;
  cards.forEach(([name, word, pic], i) => {
    const x = left + i * (cw + gap);
    const y = top;
    const b = app.btn({ name: `card:${name}`, label: word, font: 'display', size: phone ? 20 : 26, shape: 'rect', colour: PAL.paper, w: cw, h: chh, x, y, labelBottom: 16, onPress: () => choose(i) });
    pic.style.cssText = `position:absolute;left:20px;top:18px;width:${pw}px;height:${Math.round(pw * 0.75)}px;pointer-events:none`;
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
