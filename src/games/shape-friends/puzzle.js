export const KINDS = ['circle', 'rect', 'tri', 'dome', 'cup', 'arch', 'heart', 'star', 'drop', 'cloud'];
export const COLOR_KEYS = ['pink', 'rose', 'lilac', 'violet', 'peach', 'mint', 'sky', 'lemon', 'cream', 'coral'];
export const TRAYS = ['pink', 'purple'];
export const TIPS = ['drag', 'turn', 'peek'];
export const OUTLINES = ['color', 'plain', 'shadow'];
export const HELPS = ['glow', 'soft', 'hint'];
export const SIZE_SLACK = 2;
export const NO_TURN = new Set(['star', 'cloud']);
export const MAX_PIECES = 10;
/** A turnable circle or rect needs sides this different, or a turn is too small to see. */
export const TURN_CLEAR = 8;

const mod = (n, m) => ((n % m) + m) % m;

/** How many quarter-turns bring a piece back to the same look: 1, 2 or 4. */
export function period(p) {
  if (p.k === 'circle' || p.k === 'rect') return Math.abs(p.w - p.h) <= SIZE_SLACK ? 1 : 2;
  return 4;
}

export function canTurn(level, p) {
  return level.world >= 3 && !NO_TURN.has(p.k) && period(p) > 1;
}

/** Could this piece fill that slot (ignoring which way round it is)? */
export function sameShape(a, slot, level) {
  if (a.k !== slot.k) return false;
  if (Math.abs(a.w - slot.w) > SIZE_SLACK || Math.abs(a.h - slot.h) > SIZE_SLACK) return false;
  if (level.outline === 'color' && a.c !== slot.c) return false;
  return true;
}

export function turnFits(p, rot, slot) {
  return mod(rot - (slot.r || 0), period(p)) === 0;
}

/** How close (in picture units) a piece centre must land to click into a slot. */
export function snapRadius(level, slot) {
  const f = level.help === 'glow' ? 0.75 : level.help === 'soft' ? 0.62 : 0.5;
  return Math.max(10, Math.min(slot.w, slot.h) * f + 4);
}

export function pieceDef(level, id) {
  return level.pieces.find((p) => p.id === id) || null;
}

/** Deal the pieces into the two trays. Big pieces first, alternating trays, then shuffled per tray. */
export function createState(level, random = Math.random) {
  const trays = { pink: [], purple: [] };
  const order = [...level.pieces].sort((a, b) => b.w * b.h - a.w * a.h);
  for (const p of order) {
    let tray = p.side;
    if (!TRAYS.includes(tray)) tray = trays.pink.length <= trays.purple.length ? 'pink' : 'purple';
    trays[tray].push(p.id);
  }
  const pieces = {};
  for (const tray of TRAYS) {
    const ids = trays[tray];
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    ids.forEach((id, cell) => {
      const p = pieceDef(level, id);
      pieces[id] = {
        id,
        rot: mod((p.r || 0) - (p.turn || 0), 4),
        where: 'tray',
        slot: null,
        tray,
        cell,
      };
    });
  }
  return { pieces, filled: {} };
}

export function trayCounts(state) {
  const counts = { pink: 0, purple: 0 };
  for (const piece of Object.values(state.pieces)) counts[piece.tray] += 1;
  return counts;
}

/** Which piece (if any) is sitting on a slot waiting to be turned. */
export function parkedOn(state, slotId) {
  for (const piece of Object.values(state.pieces)) {
    if (piece.where === 'parked' && piece.slot === slotId) return piece.id;
  }
  return null;
}

/** Empty slots this piece has the right shape (and, on colour pictures, colour) for. */
export function openSlots(level, state, pieceId) {
  const piece = pieceDef(level, pieceId);
  if (!piece) return [];
  return level.pieces.filter((slot) => !state.filled[slot.id] && sameShape(piece, slot, level));
}

function setPiece(state, id, patch) {
  return { ...state, pieces: { ...state.pieces, [id]: { ...state.pieces[id], ...patch } } };
}

function fill(state, pieceId, slotId) {
  let next = setPiece(state, pieceId, { where: 'placed', slot: slotId });
  next = { ...next, filled: { ...next.filled, [slotId]: pieceId } };
  const evicted = [];
  for (const piece of Object.values(next.pieces)) {
    if (piece.id !== pieceId && piece.where === 'parked' && piece.slot === slotId) evicted.push(piece.id);
  }
  for (const id of evicted) next = setPiece(next, id, { where: 'tray', slot: null });
  return { state: next, evicted };
}

/**
 * Let go of a piece with its centre at (x, y) in picture units.
 * 'placed' clicks it in, 'parked' rests it on its slot to be turned, 'home' floats it back to its tray.
 */
export function drop(level, state, pieceId, x, y) {
  const piece = pieceDef(level, pieceId);
  const cur = state.pieces[pieceId];
  if (!piece || !cur || cur.where === 'placed') return { state, result: 'none', slot: null, evicted: [] };
  let best = null;
  let bestD = Infinity;
  let bestFits = false;
  for (const slot of openSlots(level, state, pieceId)) {
    const fits = turnFits(piece, cur.rot, slot);
    if (!fits) {
      if (!canTurn(level, piece)) continue;
      const other = parkedOn(state, slot.id);
      if (other && other !== pieceId) continue;
    }
    const d = Math.hypot(slot.x - x, slot.y - y);
    if (d <= snapRadius(level, slot) && d < bestD) {
      best = slot;
      bestD = d;
      bestFits = fits;
    }
  }
  if (!best) {
    return { state: setPiece(state, pieceId, { where: 'tray', slot: null }), result: 'home', slot: null, evicted: [] };
  }
  if (bestFits) {
    const filled = fill(state, pieceId, best.id);
    return { state: filled.state, result: 'placed', slot: best.id, evicted: filled.evicted };
  }
  return {
    state: setPiece(state, pieceId, { where: 'parked', slot: best.id }),
    result: 'parked',
    slot: best.id,
    evicted: [],
  };
}

/** A tap turns a piece a quarter clockwise. A parked piece clicks in once it is the right way round. */
export function turn(level, state, pieceId) {
  const piece = pieceDef(level, pieceId);
  const cur = state.pieces[pieceId];
  if (!piece || !cur || cur.where === 'placed' || !canTurn(level, piece)) {
    return { state, result: 'wiggle', slot: null, evicted: [] };
  }
  const rot = mod(cur.rot + 1, 4);
  const next = setPiece(state, pieceId, { rot });
  if (cur.where === 'parked') {
    const slot = pieceDef(level, cur.slot);
    if (slot && !next.filled[slot.id] && turnFits(piece, rot, slot)) {
      const filled = fill(next, pieceId, slot.id);
      return { state: filled.state, result: 'placed', slot: slot.id, evicted: filled.evicted };
    }
  }
  return { state: next, result: 'turned', slot: cur.slot, evicted: [] };
}

/** True while a piece is the wrong way round for every slot it could go in (shows the turn badge). */
export function needsTurn(level, state, pieceId) {
  const piece = pieceDef(level, pieceId);
  const cur = state.pieces[pieceId];
  if (!piece || !cur || cur.where === 'placed' || !canTurn(level, piece)) return false;
  if (cur.where === 'parked') {
    const slot = pieceDef(level, cur.slot);
    return Boolean(slot) && !turnFits(piece, cur.rot, slot);
  }
  const open = openSlots(level, state, pieceId);
  return open.length > 0 && !open.some((slot) => turnFits(piece, cur.rot, slot));
}

export function placedCount(state) {
  return Object.keys(state.filled).length;
}

export function isComplete(level, state) {
  return level.pieces.every((p) => state.filled[p.id]);
}

/** On team pictures: has every piece from this tray clicked in? */
export function sideDone(level, state, side) {
  const mine = level.pieces.filter((p) => p.side === side);
  return mine.length > 0 && mine.every((p) => state.pieces[p.id].where === 'placed');
}

/** The next helpful move: a parked piece first, then the backmost piece that still has a spot. */
export function hint(level, state) {
  for (const p of level.pieces) {
    const cur = state.pieces[p.id];
    if (cur.where !== 'parked') continue;
    const slot = pieceDef(level, cur.slot);
    return { piece: p.id, slot: slot.id, turns: mod((slot.r || 0) - cur.rot, period(p)) };
  }
  for (const p of level.pieces) {
    const cur = state.pieces[p.id];
    if (cur.where !== 'tray') continue;
    const open = openSlots(level, state, p.id);
    if (!open.length) continue;
    const slot = open.find((s) => s.id === p.id && (turnFits(p, cur.rot, s) || canTurn(level, p)))
      || open.find((s) => turnFits(p, cur.rot, s))
      || open.find(() => canTurn(level, p));
    if (!slot) continue;
    return { piece: p.id, slot: slot.id, turns: mod((slot.r || 0) - cur.rot, period(p)) };
  }
  return null;
}

/** The rotated bounding box of a piece. */
export function footprint(p, rot = p.r || 0) {
  const side = mod(rot, 2) === 1;
  const w = side ? p.h : p.w;
  const h = side ? p.w : p.h;
  return { x: p.x - w / 2, y: p.y - h / 2, w, h };
}

/** The frontmost piece under a face, so its sleepy face can show once that piece is in. */
export function faceHost(level, face) {
  for (let i = level.pieces.length - 1; i >= 0; i -= 1) {
    const p = level.pieces[i];
    const box = footprint(p);
    if (p.k === 'circle') {
      const dx = (face.x - p.x) / (box.w / 2);
      const dy = (face.y - p.y) / (box.h / 2);
      if (dx * dx + dy * dy <= 1) return p.id;
    } else if (face.x >= box.x && face.x <= box.x + box.w && face.y >= box.y && face.y <= box.y + box.h) {
      return p.id;
    }
  }
  return null;
}

/** Authoring checks. Returns a list of problems; an empty list means the level is good. */
export function levelIssues(level) {
  const issues = [];
  const say = (text) => issues.push(`level ${level.id}: ${text}`);
  if (!OUTLINES.includes(level.outline)) say(`unknown outline ${level.outline}`);
  if (!HELPS.includes(level.help)) say(`unknown help ${level.help}`);
  if (!Array.isArray(level.pieces) || level.pieces.length < 2) {
    say('needs at least two pieces');
    return issues;
  }
  if (level.pieces.length > MAX_PIECES) say('too many pieces');
  const ids = new Set();
  for (const p of level.pieces) {
    if (ids.has(p.id)) say(`duplicate id ${p.id}`);
    ids.add(p.id);
    if (!KINDS.includes(p.k)) say(`${p.id} unknown kind ${p.k}`);
    if (!COLOR_KEYS.includes(p.c)) say(`${p.id} unknown colour ${p.c}`);
    for (const key of ['x', 'y', 'w', 'h']) {
      if (!Number.isFinite(p[key])) say(`${p.id} bad ${key}`);
    }
    if (Math.min(p.w, p.h) < 14) say(`${p.id} too small`);
    if (![0, 1, 2, 3].includes(p.r)) say(`${p.id} bad r`);
    if (![0, 1, 2, 3].includes(p.turn)) say(`${p.id} bad turn`);
    const box = footprint(p);
    if (box.x < 0 || box.y < 0 || box.x + box.w > 100 || box.y + box.h > 100) say(`${p.id} leaves the picture`);
    if (canTurn(level, p) && period(p) === 2 && Math.abs(p.w - p.h) < TURN_CLEAR) {
      say(`${p.id} looks almost the same turned`);
    }
    if (p.turn) {
      if (level.world < 3) say(`${p.id} turns before world 3`);
      if (NO_TURN.has(p.k)) say(`${p.id} is a ${p.k} and cannot turn`);
      if (p.turn % period(p) === 0) say(`${p.id} turn does nothing`);
    }
    if (level.team) {
      if (!TRAYS.includes(p.side)) say(`${p.id} needs a side`);
    } else if (p.side !== undefined) {
      say(`${p.id} has a side on a solo level`);
    }
  }
  for (let i = 0; i < level.pieces.length; i += 1) {
    for (let j = i + 1; j < level.pieces.length; j += 1) {
      const a = level.pieces[i];
      const b = level.pieces[j];
      if (!sameShape(a, b, level)) continue;
      if (a.w !== b.w || a.h !== b.h) say(`${a.id} and ${b.id} are nearly but not exactly the same`);
      if (!canTurn(level, a) && !turnFits(a, a.r, b)) say(`${a.id} and ${b.id} match but face different ways`);
    }
  }
  if (level.team) {
    const pink = level.pieces.filter((p) => p.side === 'pink').length;
    const purple = level.pieces.filter((p) => p.side === 'purple').length;
    if (pink < 3 || pink > 6 || purple < 3 || purple > 6) say('team sides need 3 to 6 pieces each');
    if (Math.abs(pink - purple) > 1) say('team sides are uneven');
  }
  for (const face of level.faces || []) {
    if (!(face.x > 0 && face.x < 100 && face.y > 0 && face.y < 100 && face.s > 0)) say('face outside the picture');
  }
  return issues;
}

/** Read saved progress defensively: unknown ids and junk are dropped, numbers are clamped. */
export function sanitizeProgress(raw, ids) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const known = new Set(ids);
  const done = new Set((Array.isArray(src.done) ? src.done : []).filter((id) => known.has(id)));
  const tips = new Set((Array.isArray(src.tips) ? src.tips : []).filter((tip) => TIPS.includes(tip)));
  const maxDone = [...done].reduce((max, id) => Math.max(max, id), 0);
  const last = ids.length ? Math.max(...ids) : 1;
  const first = ids.length ? Math.min(...ids) : 1;
  const asked = Number(src.unlocked);
  let unlocked = Number.isFinite(asked) ? Math.floor(asked) : first;
  unlocked = Math.min(last, Math.max(first, unlocked, maxDone + 1));
  return { unlocked, done, tips };
}

export function serializeProgress(progress) {
  return {
    v: 1,
    unlocked: progress.unlocked,
    done: [...progress.done].sort((a, b) => a - b),
    tips: [...progress.tips],
  };
}

/** The lowest unlocked picture not yet finished, or null when everything is done (open the picker). */
export function startLevel(progress, ids) {
  const sorted = [...ids].sort((a, b) => a - b);
  for (const id of sorted) {
    if (id > progress.unlocked) break;
    if (!progress.done.has(id)) return id;
  }
  return null;
}

/** Remember a finished picture. `first` is true the first time it is finished. */
export function recordWin(progress, id, ids) {
  const first = !progress.done.has(id);
  const done = new Set(progress.done);
  done.add(id);
  const last = Math.max(...ids);
  const unlocked = Math.min(last, Math.max(progress.unlocked, id + 1));
  return { progress: { ...progress, done, unlocked }, first };
}
