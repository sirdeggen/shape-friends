// Cards that lie over a scene: the grown-ups note and the picture dialogs.
import { PAL } from '../art/paper.js';
import { paintPaper, paintFrame } from '../art/ui.js';
import { UI, LINES } from '../story.js';
import { VOICE_CREDIT } from '../../../sound.js';

/** a paper card in the middle of a dimmed scene. Returns { el, body, close } */
export function openCard(app, parent, { w, h, onClose, closeable = true, name = 'card', scroll = false }) {
  const dim = document.createElement('div');
  dim.className = 'sf-dim';
  dim.dataset.name = `${name}-dim`;
  dim.style.zIndex = '30';
  const cw = Math.min(w, app.w - 24);
  const ch = Math.min(h, app.h - 24);
  const card = document.createElement('div');
  card.className = 'sf-card';
  card.style.cssText = `left:${(app.w - cw) / 2}px;top:${(app.h - ch) / 2}px;width:${cw}px;height:${ch}px;z-index:31`;
  card.setAttribute('role', 'dialog');
  const cv = paintPaper(cw, ch, app.dpr, { seed: 21 });
  cv.style.width = `${cw + 28}px`;
  cv.style.height = `${ch + 28}px`;
  const body = document.createElement('div');
  body.className = 'sf-card-body';
  body.style.cssText = `width:${cw}px;height:${ch}px;${scroll ? 'overflow-y:auto;touch-action:pan-y;' : ''}`;
  // the same strip frame as the picture board, so a card is part of this world and not a pop-up
  const fr = paintFrame(cw - 8, ch - 8, app.dpr, { outer: 15, inner: 9, seed: 55 });
  fr.style.cssText = `position:absolute;left:-8px;top:-8px;width:${cw + 16}px;height:${ch + 16}px;pointer-events:none`;
  card.append(cv, fr, body);
  parent.append(dim, card);
  const prev = app.info.scene;
  const close = () => {
    dim.remove();
    card.remove();
    app.info.scene = prev;
    onClose?.();
  };
  if (closeable) {
    const x = app.btn({ name: 'close', label: 'Close', icon: 'close', shape: 'circle', colour: PAL.vermilion, w: 84, h: 84, x: (app.w + cw) / 2 - 84 - 8, y: (app.h - ch) / 2 + 8, onPress: () => wrapped() });
    x.style.zIndex = '32';
    parent.append(x);
    const old = close;
    const wrapped = () => {
      x.remove();
      old();
    };
    dim.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      wrapped();
    });
    return { el: card, body, close: wrapped, dim, x };
  }
  return { el: card, body, close, dim };
}

export function grownups(app, parent, onClose) {
  app.info.scene = 'grownups';
  const g = UI.grownups;
  // four short labelled strips of paper, not one wall of text
  const strip = (label, text) => `<section><h3>${label}</h3><p>${text}</p></section>`;
  const html = `
    <h2>For grown-ups</h2>
    <div class="sf-gu">
      ${strip('What this teaches', g.teaches)}
      ${strip('Something to talk about', g.talk)}
      ${strip('Away from the screen', g.away)}
      ${strip('Credits', `${g.credits} ${VOICE_CREDIT}`)}
    </div>`;
  // touch scrolling is switched off app-wide, so on a phone the note is set a little smaller to fit whole
  const fontSize = Math.min(app.w, app.h) < 500 ? '18px' : app.h < 700 ? '22px' : '24px';
  const h2Size = Math.min(app.w, app.h) < 500 ? '24px' : '30px';
  const h3Size = Math.min(app.w, app.h) < 500 ? '15px' : '18px';
  const cw = Math.min(app.w > app.h ? 860 : 700, app.w - 24);
  // the card is as tall as its text, no taller
  const probe = document.createElement('div');
  probe.className = 'sf-card-body';
  probe.style.cssText = `position:absolute;visibility:hidden;width:${cw}px;box-sizing:border-box;padding:${Math.min(app.w, app.h) < 500 ? '26px 24px' : '34px 36px'};font-size:${fontSize}`;
  probe.innerHTML = html;
  probe.querySelector('h2').style.cssText = `font-size:${h2Size};margin-right:90px`;
  probe.querySelectorAll('h3').forEach((e) => { e.style.fontSize = h3Size; });
  parent.append(probe);
  const need = probe.offsetHeight + 8;
  probe.remove();
  // it never reaches the buttons along the bottom of the title
  const c = openCard(app, parent, { w: cw, h: Math.min(need, Math.round(app.h * (Math.min(app.w, app.h) < 500 ? 0.9 : 0.8))), onClose, name: 'grownups', scroll: true });
  c.body.innerHTML = html;
  c.body.style.padding = Math.min(app.w, app.h) < 500 ? '26px 24px' : '34px 36px';
  c.body.style.boxSizing = 'border-box';
  c.body.style.fontSize = fontSize;
  const h2 = c.body.querySelector('h2');
  h2.style.fontSize = h2Size;
  h2.style.marginRight = '90px';
  c.body.querySelectorAll('h3').forEach((e) => { e.style.fontSize = h3Size; });
  return c;
}

/**
 * A question with a picture and a word on each of two equal buttons.
 * options: [{ name, word, picture (canvas), onPress }]
 */
export function pictureDialog(app, parent, { line, options, onClose }) {
  const prev = app.info.scene;
  const cw = Math.min(700, app.w - 24);
  // the card is as tall as its question and its two pictures, with nothing floating between them
  const probe = document.createElement('p');
  probe.style.cssText = `position:absolute;visibility:hidden;width:${cw - 64}px;font-size:26px;margin:0;line-height:1.35;text-align:center`;
  probe.textContent = line.text;
  parent.append(probe);
  const qh = probe.offsetHeight;
  probe.remove();
  const cardH = Math.min(app.w, app.h) < 500 ? 250 : 280;
  const ch = Math.min(app.h - 24, 36 + qh + 22 + cardH + 36);
  const c = openCard(app, parent, { w: cw, h: ch, closeable: false, onClose, name: 'dialog' });
  app.info.scene = prev;
  c.body.style.padding = '36px 32px';
  const p = document.createElement('p');
  p.style.cssText = 'font-size:26px;margin:0;text-align:center;line-height:1.35';
  p.textContent = line.text;
  c.body.append(p);
  const left = (app.w - cw) / 2;
  const top = (app.h - ch) / 2;
  const bw = Math.min(270, Math.floor((cw - 56) / 2));
  const gap = Math.max(10, Math.min(40, cw - 2 * bw - 40));
  const x0 = left + (cw - 2 * bw - gap) / 2;
  const made = options.map((o, i) => {
    const b = app.btn({ name: o.name, label: o.word, font: 'display', size: bw < 200 ? 21 : 28, shape: 'rect', colour: o.colour || PAL.paper, w: bw, h: cardH, x: x0 + i * (bw + gap), y: top + ch - cardH - 36, labelBottom: 18, onPress: () => {
      close();
      o.onPress();
    } });
    if (o.picture) {
      o.picture.style.cssText = `position:absolute;left:10px;top:12px;width:${bw - 20}px;height:${Math.round((bw - 20) * 0.75)}px;pointer-events:none`;
      b.append(o.picture);
    }
    b.style.zIndex = '32';
    parent.append(b);
    return b;
  });
  function close() {
    made.forEach((b) => b.remove());
    c.close();
  }
  app.lines.say([line], () => {});
  return { ...c, close };
}
export { LINES };
