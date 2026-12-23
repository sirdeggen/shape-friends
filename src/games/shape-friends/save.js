// Saving. loadSave never throws and never writes; every write is in try/catch so the game still plays
// when storage is blocked. The key is a string literal here on purpose (the gate greps for it).
import { byId, validSolution, restore } from './engine.js';
import { BEAT_KEYS, PUZZLE_IDS } from './story.js';

export const KEY = 'sparkle-games:shape-friends';
export const VERSION = 2;
export const SCENES = ['title', 'story', 'place', 'puzzle', 'rest', 'wall', 'studio'];
export const MAX_STUDIO_SHEETS = 36;
export const TIPS = ['turn', 'flip', 'fold', 'names', 'right', 'studio'];
export const PAPER_COLOURS = ['ultramarine', 'vermilion', 'lemon', 'magenta', 'leaf', 'tangerine', 'sky', 'white', 'ink'];
const LIMIT = 200 * 1024;

export function defaultSave() {
  return {
    v: VERSION,
    chapter: 1,
    where: { scene: 'title', chapter: 1, puzzle: null },
    beats: [],
    solved: {},
    current: null,
    waiting: { wobble: false, twelfth: false },
    choices: { c2: 0, c4: 0 },
    settings: { sound: true, voice: true },
    studio: [],
    finale: false,
    tips: [],
    welcomeBack: false,
  };
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);
const num = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
const fixedSet = (v, allowed, max = 12) => {
  if (!Array.isArray(v)) return [];
  const out = [];
  for (const e of v) if (typeof e === 'string' && allowed.includes(e) && !out.includes(e) && out.length < max) out.push(e);
  return out;
};

function sanitizeCurrent(c) {
  if (!isObj(c) || typeof c.id !== 'string') return null;
  const puzzle = byId.get(c.id);
  if (!puzzle || !Array.isArray(c.pieces) || c.pieces.length > 14) return null;
  const pieces = [];
  for (const p of c.pieces) {
    if (!isObj(p) || typeof p.k !== 'string' || p.k.length > 24) return null;
    pieces.push({
      k: p.k,
      i: int(p.i, 0, 12, 0),
      o: int(p.o, 0, 7, 0),
      at: ['tray', 'table', 'board', 'doorstep'].includes(p.at) ? p.at : 'tray',
      x: int(p.x, -20, 40, 0),
      y: int(p.y, -20, 40, 0),
      tx: num(p.tx, 0, 1, 0),
      ty: num(p.ty, 0, 1, 0),
      proud: p.proud === true,
      start: Number.isInteger(p.start) && p.start >= 0 && p.start < 12 ? p.start : null,
      rin: ['in', 'out', 'both'].includes(p.rin) ? p.rin : undefined,
    });
  }
  const cleaned = { id: c.id, attempt: int(c.attempt, 0, 999, 0), folded: c.folded === true, rung: 0, pieces };
  // the pieces must match the puzzle's pool, or the puzzle starts again
  return restore(puzzle, cleaned) ? cleaned : null;
}

function sanitizeSheet(s) {
  if (!isObj(s) || !Array.isArray(s.shapes)) return null;
  const shapes = [];
  for (const sh of s.shapes.slice(0, 60)) {
    if (!isObj(sh) || !Array.isArray(sh.poly)) continue;
    const poly = [];
    for (const pt of sh.poly.slice(0, 48)) {
      if (!Array.isArray(pt) || pt.length !== 2) continue;
      const x = num(pt[0], -2000, 2000, NaN);
      const y = num(pt[1], -2000, 2000, NaN);
      if (Number.isFinite(x) && Number.isFinite(y)) poly.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
    }
    if (poly.length < 3) continue;
    shapes.push({
      poly,
      c: PAPER_COLOURS.includes(sh.c) ? sh.c : 'ultramarine',
      x: num(sh.x, -2000, 2000, 0),
      y: num(sh.y, -2000, 2000, 0),
      rot: num(sh.rot, 0, 359, 0),
      flip: sh.flip === true,
      s: num(sh.s, 0.2, 4, 1),
    });
  }
  return { id: typeof s.id === 'string' ? s.id.slice(0, 24) : String(Math.random()).slice(2, 10), shapes };
}

/** Make any value into a safe v2 payload. Unknown keys are dropped. */
export function sanitize(raw) {
  const d = defaultSave();
  if (!isObj(raw)) return d;
  d.chapter = int(raw.chapter, 1, 5, 1);
  if (isObj(raw.where)) {
    const scene = SCENES.includes(raw.where.scene) ? raw.where.scene : 'place';
    d.where = {
      scene,
      chapter: int(raw.where.chapter, 1, 5, d.chapter),
      puzzle: typeof raw.where.puzzle === 'string' && byId.has(raw.where.puzzle) ? raw.where.puzzle : null,
    };
    if (scene === 'puzzle' && !d.where.puzzle) d.where.scene = 'place';
  }
  d.beats = fixedSet(raw.beats, BEAT_KEYS);
  d.tips = fixedSet(raw.tips, TIPS);
  if (isObj(raw.solved)) {
    for (const id of PUZZLE_IDS) {
      const e = raw.solved[id];
      if (!isObj(e)) continue;
      if (validSolution(byId.get(id), e.p)) d.solved[id] = { p: e.p.map((q) => (Array.isArray(q) ? q.slice() : { id: q.id, start: q.start })), ways: int(e.ways, 1, 99, 1) };
    }
  }
  d.current = sanitizeCurrent(raw.current);
  if (isObj(raw.waiting)) d.waiting = { wobble: raw.waiting.wobble === true, twelfth: raw.waiting.twelfth === true };
  if (isObj(raw.choices)) d.choices = { c2: int(raw.choices.c2, 0, 2, 0), c4: int(raw.choices.c4, 0, 2, 0) };
  if (isObj(raw.settings)) d.settings = { sound: raw.settings.sound !== false, voice: raw.settings.voice !== false };
  if (Array.isArray(raw.studio)) d.studio = raw.studio.slice(0, MAX_STUDIO_SHEETS).map(sanitizeSheet).filter(Boolean);
  d.finale = raw.finale === true;
  d.welcomeBack = raw.welcomeBack === true;
  // furthest chapter reached can never be behind what she has solved
  for (const id of Object.keys(d.solved)) d.chapter = Math.max(d.chapter, Number(id[0]));
  // a payload that is too large keeps the newest studio sheets only
  while (d.studio.length && JSON.stringify(d).length > LIMIT) d.studio.shift();
  if (JSON.stringify(d).length > LIMIT) return { ...defaultSave(), chapter: d.chapter, solved: d.solved, settings: d.settings };
  return d;
}

/** A payload read from storage text. v1 becomes a welcome back; anything unreadable is no save. */
export function parseSave(text) {
  let raw = null;
  try {
    raw = JSON.parse(text);
  } catch {
    raw = null;
  }
  if (!isObj(raw)) return defaultSave();
  const v1 = raw.v === 1 || (raw.v === undefined && Array.isArray(raw.done));
  if (v1) return { ...defaultSave(), welcomeBack: true };
  if (raw.v !== VERSION) return defaultSave();
  return sanitize(raw);
}

export function loadSave(storage = globalThis.localStorage) {
  let text = null;
  try {
    text = storage ? storage.getItem(KEY) : null;
  } catch {
    text = null;
  }
  return text ? parseSave(text) : defaultSave();
}

export function hasSave(d) {
  return d.chapter > 1 || Object.keys(d.solved).length > 0 || d.beats.length > 0 || d.current !== null || d.welcomeBack === true;
}

/**
 * The live save. change(fn) edits it and writes at once (a reload right after a move keeps it);
 * soon() is for drawing, written after 250 ms; flush() on pagehide.
 */
export function createStore(storage = globalThis.localStorage) {
  let data = loadSave(storage);
  let timer = 0;
  let dirty = false;
  const write = () => {
    timer = 0;
    try {
      if (storage) storage.setItem(KEY, JSON.stringify(data));
      dirty = false;
    } catch {
      dirty = true; // try again at the next change
    }
  };
  return {
    get data() {
      return data;
    },
    has: () => hasSave(data),
    change(fn) {
      fn(data);
      if (timer) clearTimeout(timer);
      write();
    },
    soon(fn) {
      fn(data);
      dirty = true;
      if (!timer) timer = setTimeout(write, 250);
    },
    flush() {
      if (timer) clearTimeout(timer);
      if (dirty || timer) write();
    },
    /** New game: a fresh story that keeps the settings and her Free play sheets (a picture is never lost). */
    reset() {
      const { settings, studio } = data;
      data = { ...defaultSave(), settings, studio };
      if (timer) clearTimeout(timer);
      try {
        if (storage) storage.setItem(KEY, JSON.stringify(data));
      } catch {
        // storage may be blocked
      }
    },
  };
}
