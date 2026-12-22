import { FINGER, SLOP, hits } from '../../kit/touch.js';
import { canTurn, pieceDef } from './puzzle.js';

export const BTN = 84;
export const EDGE = 28;
export const PAD = 16;
export const GAP = 14;
export const CARD = 112;
export const NEXT_W = 148;
export const NEXT_H = 92;
export const YAY_W = 320;
export const YAY_H = 96;
export const MIN_CELL = 88;

const ZERO = { top: 0, right: 0, bottom: 0, left: 0 };

function trayCols(perTray) {
  if (perTray <= 3) return Math.max(1, perTray);
  return perTray === 4 ? 2 : 3;
}

/**
 * The whole screen in CSS pixels. Landscape keeps a tray down each side of a square picture;
 * portrait puts the buttons on top and both trays side by side along the bottom.
 */
export function layoutScreen(vw, vh, safe = ZERO, count = 10, card = false, trayColumns = 0) {
  const s = { ...ZERO, ...safe };
  const L = s.left + PAD;
  const R = vw - s.right - PAD;
  const T = s.top + PAD;
  const B = vh - s.bottom - PAD;
  const W = R - L;
  const H = B - T;
  const perTray = Math.max(1, Math.ceil(count / 2));
  const buttons = {
    home: { x: s.left + EDGE, y: s.top + EDGE, w: BTN, h: BTN },
    levels: { x: vw - s.right - EDGE - BTN, y: s.top + EDGE, w: BTN, h: BTN },
    hint: { x: vw - s.right - EDGE - BTN * 2 - 12, y: s.top + EDGE, w: BTN, h: BTN },
  };
  const band = s.top + EDGE + BTN + 12;

  if (vw / vh > 1.15) {
    const trayW = Math.round(Math.min(200, Math.max(150, vw * 0.15)));
    const size = Math.floor(Math.min(H, W - 2 * (trayW + GAP)));
    const board = { x: Math.round(L + (W - size) / 2), y: Math.round(T + (H - size) / 2), w: size, h: size };
    const low = vh - s.bottom - EDGE - BTN;
    buttons.hint = { x: s.left + EDGE, y: low, w: BTN, h: BTN };
    const cardRect = card ? { x: R - trayW, y: low - 6, w: trayW, h: BTN + 6 } : null;
    const top = band;
    const h = low - 12 - top;
    const rows = Math.max(3, perTray);
    const rowH = h / rows;
    const trays = ['pink', 'purple'].map((id, i) => {
      const x = i ? R - trayW : L;
      const cells = Array.from({ length: perTray }, (_, r) => ({
        x,
        y: top + (h - rowH * perTray) / 2 + rowH * r,
        w: trayW,
        h: rowH,
      }));
      return { id, x, y: top, w: trayW, h, cells };
    });
    const yay = { x: Math.round(board.x + board.w / 2 - YAY_W / 2), y: s.top + 14, w: YAY_W, h: YAY_H };
    const next = { x: Math.round(board.x + board.w / 2 - NEXT_W / 2), y: vh - s.bottom - 22 - NEXT_H - 8, w: NEXT_W, h: NEXT_H };
    const top2 = yay.y + yay.h + 6;
    const winSize = Math.floor(Math.min(board.w, next.y - 12 - top2));
    const picture = { x: Math.round(board.x + (board.w - winSize) / 2), y: Math.round(top2 + (next.y - 12 - top2 - winSize) / 2), w: winSize, h: winSize };
    return { land: true, vw, vh, board, trays, card: cardRect, buttons, unit: size / 100, win: { yay, next, picture } };
  }

  const trayH = Math.round(Math.min(270, Math.max(210, vh * 0.24)));
  const top = band;
  const size = Math.floor(Math.min(W, B - trayH - GAP - top));
  const board = { x: Math.round(L + (W - size) / 2), y: top, w: size, h: size };
  const tw = (W - GAP) / 2;
  const cols = trayColumns >= 1 ? Math.min(perTray, Math.floor(trayColumns)) : trayCols(perTray);
  const rowsN = Math.ceil(perTray / cols);
  const cardRect = card
    ? { x: Math.round(vw / 2 - CARD * 0.65), y: s.top + EDGE - 6, w: Math.round(CARD * 1.3), h: BTN + 12 }
    : null;
  const trays = ['pink', 'purple'].map((id, i) => {
    const x = i ? L + tw + GAP : L;
    const y = B - trayH;
    const cells = Array.from({ length: perTray }, (_, k) => {
      const row = Math.floor(k / cols);
      // A short last row sits in the middle of its tray.
      const inRow = Math.min(cols, perTray - row * cols);
      return {
        x: x + (tw / cols) * ((k % cols) + (cols - inRow) / 2),
        y: y + (trayH / rowsN) * row,
        w: tw / cols,
        h: trayH / rowsN,
      };
    });
    return { id, x, y, w: tw, h: trayH, cells };
  });
  const yay = { x: Math.round(vw / 2 - YAY_W / 2), y: s.top + 22, w: YAY_W, h: YAY_H };
  const trayMid = B - trayH / 2;
  const next = { x: Math.round(vw / 2 - NEXT_W / 2), y: Math.round(trayMid - NEXT_H / 2), w: NEXT_W, h: NEXT_H };
  return { land: false, vw, vh, board, trays, card: cardRect, buttons, unit: size / 100, win: { yay, next, picture: { ...board } } };
}

function smallestCell(layout) {
  return Math.min(...layout.trays.flatMap((tray) => tray.cells.map((cell) => Math.min(cell.w, cell.h))));
}

function trayScore(layout, level) {
  const scales = trayScales(layout, level);
  return level.pieces.reduce((sum, p) => sum + Math.log(scales[p.id]), 0);
}

/**
 * The layout for one picture. In portrait the trays take whichever number of columns
 * draws that picture's pieces biggest, so wide arches and long bars get wide cells.
 */
export function layoutFor(vw, vh, safe, level, card = false) {
  const count = level.pieces.length;
  let best = layoutScreen(vw, vh, safe, count, card);
  if (best.land) return best;
  let bestScore = trayScore(best, level);
  for (let cols = 1; cols <= Math.ceil(count / 2); cols += 1) {
    const layout = layoutScreen(vw, vh, safe, count, card, cols);
    if (smallestCell(layout) < MIN_CELL) continue;
    const score = trayScore(layout, level);
    if (score > bestScore + 1e-6) {
      best = layout;
      bestScore = score;
    }
  }
  return best;
}

export function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function cellOf(layout, piece) {
  const tray = layout.trays.find((item) => item.id === piece.tray);
  return tray?.cells[piece.cell] || null;
}

export function cellCentre(layout, piece) {
  const cell = cellOf(layout, piece);
  if (!cell) return { x: layout.vw / 2, y: layout.vh / 2 };
  return { x: cell.x + cell.w / 2, y: cell.y + cell.h / 2 };
}

export function toScreen(layout, x, y) {
  return { x: layout.board.x + x * layout.unit, y: layout.board.y + y * layout.unit };
}

export function toPicture(layout, px, py) {
  return { x: (px - layout.board.x) / layout.unit, y: (py - layout.board.y) / layout.unit };
}

const TRAY_PAD = 16;

/** The box a piece needs while it waits in a tray: turnable pieces reserve room to spin. */
function trayBox(level, p) {
  if (canTurn(level, p)) {
    const m = Math.max(p.w, p.h) + 3;
    return { w: m, h: m };
  }
  const side = (p.r || 0) % 2 === 1;
  return { w: (side ? p.h : p.w) + 3, h: (side ? p.w : p.h) + 3 };
}

/** How strongly tray sizes follow picture sizes: 1 keeps exact ratios, lower lifts small pieces. */
export const TRAY_SIZE_CURVE = 0.65;

function extent(p) {
  return Math.max(p.w, p.h);
}

/**
 * Pixels per picture unit for each piece while it waits in a tray. The biggest piece of each kind
 * fills its cell; smaller ones of that kind shrink less than their true ratio, so they stay easy
 * to see while a bigger piece always still looks bigger. Nothing grows past picture size.
 */
export function trayScales(layout, level) {
  let cellW = Infinity;
  let cellH = Infinity;
  for (const tray of layout.trays) {
    for (const cell of tray.cells) {
      cellW = Math.min(cellW, cell.w);
      cellH = Math.min(cellH, cell.h);
    }
  }
  const fitOf = (p) => {
    const box = trayBox(level, p);
    return Math.min((cellW - TRAY_PAD) / box.w, (cellH - TRAY_PAD) / box.h);
  };
  const kinds = new Map();
  for (const p of level.pieces) {
    const kind = kinds.get(p.k) || { base: Infinity, biggest: 0 };
    kind.base = Math.min(kind.base, fitOf(p));
    kind.biggest = Math.max(kind.biggest, extent(p));
    kinds.set(p.k, kind);
  }
  const scales = {};
  for (const p of level.pieces) {
    const kind = kinds.get(p.k);
    const lift = (kind.biggest / extent(p)) ** (1 - TRAY_SIZE_CURVE);
    scales[p.id] = Math.min(layout.unit, fitOf(p), kind.base * lift);
  }
  return scales;
}

function cellBounds(cell) {
  return { left: cell.x, top: cell.y, right: cell.x + cell.w, bottom: cell.y + cell.h };
}

/**
 * Which piece a finger at (x, y) grabs: a parked piece on the picture (a finger-sized
 * radius), or the tray cell under the finger. A near miss just outside a cell still
 * counts, and the closer cell wins when two are that close. Held pieces are skipped.
 */
export function pickAt(layout, level, state, x, y, held = new Set()) {
  // A finger on a tray cell always gets that piece. Slop must not steal it
  // for a neighbour, and a held cell stays empty rather than grabbing the next one.
  let trayHit = null;
  let trayD = Infinity;
  let covered = false;
  for (const piece of Object.values(state.pieces)) {
    if (piece.where !== 'tray') continue;
    const cell = cellOf(layout, piece);
    if (!cell) continue;
    const inside = x >= cell.x && x <= cell.x + cell.w && y >= cell.y && y <= cell.y + cell.h;
    if (inside) {
      if (held.has(piece.id)) covered = true;
      else return piece.id;
      continue;
    }
    if (held.has(piece.id)) continue;
    if (!hits(cellBounds(cell), x, y, SLOP)) continue;
    const d = Math.hypot(x - (cell.x + cell.w / 2), y - (cell.y + cell.h / 2));
    if (d < trayD) {
      trayHit = piece.id;
      trayD = d;
    }
  }
  if (covered) return null;

  let parked = null;
  let parkedD = Infinity;
  for (const piece of Object.values(state.pieces)) {
    if (piece.where !== 'parked' || held.has(piece.id)) continue;
    const slot = pieceDef(level, piece.slot);
    const p = pieceDef(level, piece.id);
    const centre = toScreen(layout, slot.x, slot.y);
    const radius = Math.max(FINGER / 2, 0.5 * Math.max(p.w, p.h) * layout.unit) + SLOP;
    const d = Math.hypot(x - centre.x, y - centre.y);
    if (d <= radius && d < parkedD) {
      parked = piece.id;
      parkedD = d;
    }
  }
  if (parked && trayHit) return parkedD <= trayD ? parked : trayHit;
  return parked || trayHit;
}
