// window.__sparkleTest: lets a play script find what to do next. It reads; it never moves, selects or animates.
import { puzzleList, byId } from './engine.js';

export function installHook(app) {
  const visible = (el) => {
    if (!el || el.hidden) return null;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return null;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') return null;
    if (r.right < 0 || r.bottom < 0 || r.left > window.innerWidth || r.top > window.innerHeight) return null;
    return r;
  };
  const hook = {
    state() {
      const d = app.store.data;
      const i = app.info;
      return {
        scene: i.scene,
        chapter: i.chapter,
        puzzle: i.puzzle,
        kind: i.kind,
        placed: i.placed,
        total: i.total,
        phase: i.phase,
        solved: Object.keys(d.solved),
        hasSave: app.hasSave(),
        sound: d.settings.sound !== false,
        voice: d.settings.voice !== false,
        viewport: { w: window.innerWidth, h: window.innerHeight },
      };
    },
    button(name) {
      for (const el of app.el.querySelectorAll('[data-name]')) {
        if (el.dataset.name !== name) continue;
        const r = visible(el);
        if (r) return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
      }
      return null;
    },
    next() {
      return app.puzzleHook ? app.puzzleHook.next() : null;
    },
    puzzles() {
      return puzzleList.map((p) => ({ id: p.id, chapter: p.ch, kind: p.type }));
    },
    solution(id) {
      const p = byId.get(id);
      return p ? JSON.parse(JSON.stringify(p.solution)) : null;
    },
  };
  // the app itself is only reachable in development, for the studio's own checks; the hook is meant to be read-only
  if (import.meta.env?.DEV) Object.defineProperty(hook, 'app', { value: app, enumerable: false });
  app.hook = hook;
  window.__sparkleTest = hook;
}
