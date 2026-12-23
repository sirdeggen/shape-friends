// The text well: the line being spoken, always shown, with the speaker's name tag and a speaker to hear it again.
import { PAL, makeCanvas, paintPolys, roundedPoly, cutEdge } from '../art/paper.js';
import { paintPaper } from '../art/ui.js';
import { NAME_OF } from '../story.js';
import { bindPress } from '../../../press.js';

const TAG_COLOUR = { narrator: PAL.deepMag, audrey: PAL.leaf, quad: PAL.ultra, tri: PAL.lemon, dot: PAL.magenta, wobble: PAL.vermilion, ro: PAL.tangerine };

function paintTag(text, colour, dpr) {
  const w = Math.ceil(text.length * 11.5 + 30);
  const h = 32;
  const cv = makeCanvas((w + 12) * dpr, (h + 12) * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.translate(6, 6);
  const poly = cutEdge([roundedPoly([[1, 1], [w - 12, 1], [w - 1, h / 2], [w - 12, h - 1], [1, h - 1]], 3)], { seed: text.length + 3, unit: 30, step: 0.7, side: 0.01, corner: 0.006, over: 0 });
  paintPolys(ctx, poly, colour, { seed: 4, rim: 1.4, shadow: { dx: 1, dy: 2, blur: 3, colour: 'rgba(15,31,107,0.3)' }, strokes: 2, blotch: 0.3, speck: 0 });
  return { cv, w, h };
}

/**
 * makeWell(app, parent, rect, { size }) -> { el, show(line), say(lines), speaker, text, clear, height }
 */
export function makeWell(app, parent, rect, { size = 24, name = 'well', zIndex = 15 } = {}) {
  const el = document.createElement('div');
  el.className = 'sf-well';
  el.style.cssText = `left:${rect.x}px;top:${rect.y}px;width:${rect.w}px;height:${rect.h}px;z-index:${zIndex};transform:rotate(-0.6deg)`;
  el.dataset.name = name;
  const bg = paintPaper(rect.w, rect.h, app.dpr, { seed: 31 });
  bg.style.cssText = `position:absolute;left:-14px;top:-14px;width:${rect.w + 28}px;height:${rect.h + 28}px;pointer-events:none`;
  const text = document.createElement('div');
  text.className = 'sf-welltext';
  text.style.fontSize = `${size}px`;
  text.style.lineHeight = '1.28';
  text.setAttribute('aria-live', 'polite');
  const sp = Math.max(64, Math.min(rect.w < 420 ? 64 : 72, rect.h - 16));
  text.style.paddingRight = `${sp + 12}px`;
  el.append(bg, text);
  const speaker = app.btn({ name: 'speaker', aria: 'Hear it again', icon: 'speaker', shape: 'circle', colour: PAL.sky, w: sp, h: sp, x: rect.w - sp - 12, y: (rect.h - sp) / 2, onPress: () => api.repeat() });
  speaker.style.zIndex = '2';
  el.append(speaker);
  parent.append(el);
  let tag = null;
  let current = null;
  const api = {
    el,
    text,
    speaker,
    get line() {
      return current;
    },
    show(line) {
      current = line;
      text.textContent = line ? line.text : '';
      tag?.remove();
      tag = null;
      if (line) {
        const who = line.tag || NAME_OF[line.who] || '';
        if (who) {
          const t = paintTag(who, TAG_COLOUR[line.who] || PAL.ultra, app.dpr);
          const d = document.createElement('div');
          d.className = 'sf-tag';
          d.style.cssText = `left:12px;top:-${t.h * 0.6}px;width:${t.w}px;height:${t.h}px;padding:0;display:flex;align-items:center;justify-content:center;font-size:15px;color:${line.who === 'tri' ? PAL.ink : PAL.paper}`;
          t.cv.style.cssText = `position:absolute;left:-6px;top:-6px;width:${t.w + 12}px;height:${t.h + 12}px`;
          const span = document.createElement('span');
          span.textContent = who;
          span.style.paddingRight = '8px';
          d.append(t.cv, span);
          el.append(d);
          tag = d;
        }
        app.say(line.text);
      }
    },
    /** speak and show lines in turn; resolves when finished or replaced */
    say(lines) {
      return app.lines.say(lines, (line) => api.show(line));
    },
    repeat() {
      if (current) app.lines.repeat(current);
    },
    clear() {
      api.show(null);
    },
    destroy() {
      el.remove();
    },
  };
  bindPress(text, () => api.repeat());
  return api;
}
