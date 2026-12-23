// The shell: one root, a scene router with a paper wipe, the services every scene uses, the test hook.
import './game.css';
import { hushPointers } from '../../press.js';
import { createStore, hasSave } from './save.js';
import { createSounds } from './sound.js';
import { createLines } from './voice.js';
import { makeButton } from './art/ui.js';
import { PAL, clearSprites } from './art/paper.js';
import { installHook } from './testhook.js';
import * as title from './scenes/title.js';
import * as story from './scenes/story.js';
import * as place from './scenes/place.js';
import * as choice from './scenes/choice.js';
import * as puzzle from './scenes/puzzle.js';
import * as rest from './scenes/rest.js';
import * as wall from './scenes/wall.js';
import * as studio from './scenes/studio.js';

const SCENES = { title, story, place, choice, puzzle, rest, wall, studio };

export function mount(root, { audio, onHome = () => {} } = {}) {
  const el = document.createElement('div');
  el.className = 'sf';
  const stage = document.createElement('div');
  stage.className = 'sf-stage';
  stage.style.cssText = 'position:absolute;inset:0';
  const wipe = document.createElement('div');
  wipe.className = 'sf-wipe';
  wipe.innerHTML = '<div class="sf-strip a"></div><div class="sf-strip b"></div>';
  const live = document.createElement('div');
  live.className = 'sf-sr';
  live.setAttribute('aria-live', 'polite');
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  el.append(stage, wipe, live, probe);
  root.append(el);
  hushPointers(450);

  const store = createStore();
  const reducedQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const app = {
    el,
    stage,
    audio,
    store,
    onHome,
    dpr: Math.min(2, window.devicePixelRatio || 1),
    reduced: reducedQuery.matches,
    w: 0,
    h: 0,
    u: 1,
    port: false,
    ins: { t: 0, r: 0, b: 0, l: 0 },
    info: { scene: 'title', chapter: 1, puzzle: null, kind: null, placed: 0, total: 0, phase: 'play' },
    session: { chapters: 0, paused: false },
    scene: null,
    sceneName: null,
    params: null,
    timers: new Set(),
    alive: true,
    busy: false,
    pending: null,
  };
  app.sounds = createSounds(audio, store.data.settings);
  app.lines = createLines(audio, store.data.settings);
  if (app.reduced) el.classList.add('calm');

  // ---- helpers shared by scenes ----
  app.after = (fn, ms) => {
    const t = setTimeout(() => {
      app.timers.delete(t);
      if (app.alive) fn();
    }, ms);
    app.timers.add(t);
    return t;
  };
  app.clear = (t) => {
    clearTimeout(t);
    app.timers.delete(t);
  };
  const pointerFns = new Set();
  app.onPointer = (fn) => {
    pointerFns.add(fn);
    return () => pointerFns.delete(fn);
  };
  el.addEventListener('pointermove', (e) => pointerFns.forEach((fn) => fn(e.clientX, e.clientY)), { passive: true });
  app.btn = (o) => makeButton(app, o);
  app.say = (text) => {
    live.textContent = text;
  };
  app.save = (fn) => store.change(fn);
  app.hasSave = () => hasSave(store.data);

  function measure() {
    const r = el.getBoundingClientRect();
    app.w = Math.round(r.width) || window.innerWidth;
    app.h = Math.round(r.height) || window.innerHeight;
    const cs = getComputedStyle(probe);
    app.ins = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
    app.port = app.h > app.w;
    app.u = Math.min(app.w, app.h) / 768;
    app.phone = Math.min(app.w, app.h) < 500;
  }

  /** the Home button and the Sound and Voice toggles, the same corners everywhere */
  app.chrome = (parent, { home = true, toggles = true } = {}) => {
    const out = {};
    const m = Math.max(12, app.ins.l);
    const y = Math.max(12, app.ins.t);
    if (home) {
      out.home = app.btn({ name: 'home', label: 'Home', icon: 'home', shape: 'house', colour: PAL.ultra, w: 84, h: 84, x: m, y, onPress: () => {
        app.lines.cancel();
        store.flush();
        onHome();
      } });
      parent.append(out.home);
    }
    if (toggles) {
      const rx = app.w - Math.max(12, app.ins.r) - 72;
      const make = (kind, x) => app.btn({ name: kind, label: kind === 'sound' ? 'Sound' : 'Voice', icon: kind, shape: 'rect', colour: PAL.sky, w: 72, h: 72, x, y, onPress: () => {
        app.save((d) => { d.settings[kind] = !d.settings[kind]; });
        sync();
        if (kind === 'sound') {
          app.sounds.stopAmbient();
          if (store.data.settings.sound) {
            app.sounds.bell(523.25);
            app.resumeAmbient();
          }
        } else if (!store.data.settings.voice) app.lines.cancel();
      } });
      out.sound = make('sound', rx - 84);
      out.voice = make('voice', rx);
      const sync = () => {
        for (const kind of ['sound', 'voice']) {
          const on = store.data.settings[kind] !== false;
          const b = out[kind];
          b.classList.toggle('pb-off', !on);
          b.setAttribute('aria-pressed', String(on));
          b.setAttribute('aria-label', `${kind === 'sound' ? 'Sound' : 'Voice'} ${on ? 'on' : 'off'}`);
          const lab = b.querySelector('.pb-label');
          if (lab) lab.textContent = on ? (kind === 'sound' ? 'Sound' : 'Voice') : 'Off';
        }
      };
      sync();
      parent.append(out.sound, out.voice);
    }
    return out;
  };

  app.ambientKey = null;
  app.setAmbient = (key) => {
    app.ambientKey = key;
    if (!document.hidden) app.sounds.ambient(key);
  };
  app.resumeAmbient = () => {
    if (app.ambientKey != null && store.data.settings.sound) app.sounds.ambient(app.ambientKey);
  };

  // ---- the paper wipe ----
  const strips = [...wipe.querySelectorAll('.sf-strip')];
  const slide = (from, to, ms, delay = 0) => Promise.all(strips.map((s, i) => {
    const a = s.animate([{ transform: `translateX(${from}%) skewX(-6deg)` }, { transform: `translateX(${to}%) skewX(-6deg)` }], { duration: ms, delay: i * delay, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' });
    return a.finished.catch(() => {});
  }));
  async function wipeIn() {
    if (app.reduced || !el.animate) return;
    await slide(0, 108, 300, 110);
  }
  async function wipeOut() {
    if (app.reduced || !el.animate) return;
    await slide(108, 250, 300, 110);
    strips.forEach((s) => {
      s.getAnimations().forEach((a) => a.cancel());
      s.style.transform = 'translateX(0) skewX(-6deg)';
    });
  }

  // ---- scenes ----
  function mountScene(name, params) {
    measure();
    clearSprites();
    app.sceneName = name;
    app.params = params;
    app.info.scene = name;
    hushPointers(250);
    app.scene = SCENES[name].enter(app, params || {});
  }
  function unmountScene() {
    app.lines.cancel();
    if (app.scene && app.scene.exit) app.scene.exit();
    app.scene = null;
    app.timers.forEach((t) => clearTimeout(t));
    app.timers.clear();
    stage.textContent = '';
  }
  app.go = async (name, params = {}, { quick = false } = {}) => {
    if (!app.alive) return;
    const wanted = `${name}${JSON.stringify(params)}`;
    // the same place asked for twice in a row (a double tap on Next) is one journey
    if (app.busy && (app.heading === wanted || (app.pending && `${app.pending[0]}${JSON.stringify(app.pending[1])}` === wanted))) return;
    if (app.busy) {
      app.pending = [name, params, quick];
      return;
    }
    app.heading = wanted;
    app.busy = true;
    try {
      if (!quick) await wipeIn();
      unmountScene();
      mountScene(name, params);
      if (!quick) await wipeOut();
    } finally {
      app.busy = false;
    }
    if (app.pending) {
      const [n, p, q] = app.pending;
      app.pending = null;
      app.go(n, p, { quick: q });
    }
  };
  app.relayout = () => {
    if (!app.sceneName || app.busy) return;
    const before = `${app.w}x${app.h}`;
    measure();
    if (before === `${app.w}x${app.h}`) return;
    unmountScene();
    mountScene(app.sceneName, app.params);
  };

  let resizeTimer = 0;
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => app.relayout(), 140);
  }) : null;
  ro?.observe(el);
  const onVis = () => {
    el.classList.toggle('paused', document.hidden);
    if (document.hidden) {
      app.sounds.stopAmbient();
      app.lines.cancel();
    } else app.resumeAmbient();
  };
  const onHide = () => store.flush();
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', onHide);
  document.addEventListener('visibilitychange', onHide);

  installHook(app);

  // ---- begin ----
  measure();
  mountScene('title', {});

  return {
    destroy() {
      app.alive = false;
      ro?.disconnect();
      clearTimeout(resizeTimer);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onHide);
      unmountScene();
      store.flush();
      app.sounds.destroy();
      app.lines.destroy();
      if (window.__sparkleTest && window.__sparkleTest === app.hook) delete window.__sparkleTest;
      el.remove();
    },
  };
}
