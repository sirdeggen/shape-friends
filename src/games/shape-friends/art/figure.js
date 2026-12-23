// A living figure on screen: one canvas that is redrawn only when its pose, blink or gaze changes.
import { folk } from './folk.js';

/**
 * makeFigure(app, id, height, { pose, x, footY, anim, delay, guest, keepIn }) -> { el, set(pose), say(), destroy() }
 * x is the horizontal centre of the feet, footY is the y of the feet, both in scene px.
 */
export function makeFigure(app, id, height, o = {}) {
  const el = document.createElement('div');
  el.className = 'sf-fig';
  let pose = o.pose || 'idle';
  let blink = false;
  let look = [0, 0];
  let extra = o.extra || {};
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  el.append(cv);
  let box = null;
  const draw = () => {
    const f = folk(id === 'guest' ? 'guest' : id, height, app.dpr, { pose, blink, look, id: o.guest, ...extra });
    if (!box || cv.width !== f.canvas.width || cv.height !== f.canvas.height) {
      cv.width = f.canvas.width;
      cv.height = f.canvas.height;
      cv.style.width = `${f.w}px`;
      cv.style.height = `${f.h}px`;
      box = f;
    }
    cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
    cv.getContext('2d').drawImage(f.canvas, 0, 0);
    el.style.width = `${f.w}px`;
    el.style.height = `${f.h}px`;
    if (o.x != null) {
      let left = o.x - f.footX;
      // keepIn: [min, max] of the box on screen; a figure never stands half out of the picture or under a button
      if (o.keepIn) left = Math.max(o.keepIn[0], Math.min(o.keepIn[1] - f.w, left));
      el.style.left = `${left}px`;
    }
    if (o.footY != null) el.style.top = `${o.footY - f.footY}px`;
    el.style.transformOrigin = `${f.footX}px ${f.footY}px`;
    box = f;
  };
  draw();
  if (o.anim) {
    el.classList.add(o.anim);
    if (o.delay) el.style.animationDelay = `${o.delay}s`;
  }
  const timers = new Set();
  const later = (fn, ms) => {
    const t = setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    timers.add(t);
  };
  let alive = true;
  const nextBlink = () => {
    later(() => {
      if (!alive) return;
      if (!document.hidden && !app.reduced) {
        blink = true;
        draw();
        later(() => {
          blink = false;
          if (alive) draw();
        }, 120);
      }
      nextBlink();
    }, 3500 + Math.random() * 1500);
  };
  nextBlink();
  let lastLook = 0;
  const unlook = app.onPointer((x, y) => {
    if (!alive || o.noLook) return;
    const now = performance.now();
    if (now - lastLook < 140) return;
    const r = el.getBoundingClientRect();
    const sx = x - (r.left + r.width / 2);
    const sy = y - (r.top + r.height * 0.4);
    const q = [Math.max(-1, Math.min(1, Math.round(sx / 160))), Math.max(-1, Math.min(1, Math.round(sy / 160)))];
    if (q[0] !== look[0] || q[1] !== look[1]) {
      look = q;
      lastLook = now;
      draw();
    }
  });
  return {
    el,
    get pose() {
      return pose;
    },
    set(next, more) {
      if (next === pose && !more) return;
      pose = next;
      if (more) extra = { ...extra, ...more };
      draw();
    },
    wiggle() {
      el.classList.remove('sf-wiggle');
      void el.offsetWidth;
      el.classList.add('sf-wiggle');
    },
    hop() {
      el.classList.remove('sf-hop');
      void el.offsetWidth;
      el.classList.add('sf-hop');
    },
    get box() {
      return box;
    },
    destroy() {
      alive = false;
      unlook();
      for (const t of timers) clearTimeout(t);
      timers.clear();
      el.remove();
    },
  };
}
