// Where everything goes on the puzzle screen, for landscape, portrait and phone. Pure maths, tested at five sizes.
import { boardSize, lookBox } from './engine.js';

export const mode = (W, H) => (Math.min(W, H) < 500 ? 'phone' : H > W ? 'port' : 'land');

const rect = (x, y, w, h) => ({ x, y, w, h });

/**
 * ins: safe-area insets { t, r, b, l }. size: { w, h } of the board in cells.
 * Returns every rectangle the puzzle screen needs.
 */
export function puzzleLayout(W, H, ins, size, opts = {}) {
  const door = !!opts.door; // a friend waits: portrait keeps a corner of the tray for the doorstep
  const md = mode(W, H);
  const m = { l: Math.max(12, ins.l), t: Math.max(12, ins.t), r: Math.max(12, ins.r), b: Math.max(12, ins.b) };
  const L = { mode: md, W, H, m };
  const big = md === 'phone' ? 64 : 84;
  const med = md === 'land' ? 72 : 64;
  L.sizes = { big, med };
  const wellH = md === 'phone' ? 140 : md === 'port' ? 104 : 118;
  const fpad = md === 'phone' ? 18 : 30; // paper inside the frame strips
  if (md === 'land') {
    const leftW = 200;
    let trayW = (W >= 1200 ? 220 : 184) + (opts.wheel ? 70 : 0); // slices are bigger than shapes, so their tray is wider
    // a long picture needs less width than height: when many pieces share the tray it takes the spare width, so that they stay big enough to grab
    if ((opts.pieces || 0) >= 8 && !opts.wheel) {
      const fh0 = H - m.t - m.b - wellH - 10;
      const cell0 = Math.max(20, Math.min(Math.floor((fh0 - fpad * 2 - 38) / (size.h + 0.64)), 128));
      const needW = Math.ceil((size.w + 0.64) * cell0 + fpad * 2);
      const spare = W - (m.l + leftW + 8) - trayW - m.r - 12 - Math.max(needW, 400);
      trayW += Math.max(0, Math.min(64, spare));
    }
    const fx = m.l + leftW + 8;
    const fw = W - fx - trayW - m.r - 12;
    const fh = H - m.t - m.b - wellH - 10;
    L.frame = rect(fx, m.t, fw, fh);
    L.well = rect(fx, m.t + fh + 10, fw, wellH);
    // with no friend on the step the tray runs down to Sound and Voice; with one, it leaves the doorstep room under it
    L.tray = rect(W - m.r - trayW, m.t, trayW, Math.max(300, door ? H - m.t - m.b - 200 : H - m.t - m.b - med - 10));
    L.doorstep = rect(L.tray.x, L.tray.y + L.tray.h + 6, trayW, 118);
    L.piecesRect = rect(L.tray.x + 10, L.tray.y + 44, L.tray.w - 20, L.tray.h - 54);
    const ty = H - m.b - med;
    L.buttons = {
      home: rect(m.l, m.t, big, big),
      table: rect(m.l + big + 12, m.t, med, med),
      undo: rect(m.l, m.t + big + 12, med, med),
      help: rect(m.l + med + 12, m.t + big + 12, big, big),
      turn: rect(m.l, m.t + big + med + 30, med, med),
      flip: rect(m.l + med + 12, m.t + big + med + 30, med, med),
      fold: rect(m.l, m.t + big + 2 * med + 42, med, med),
      sound: rect(L.tray.x, ty, med, med),
      voice: rect(L.tray.x + med + 12, ty, med, med),
    };
    L.audrey = { x: m.l + leftW / 2 - 6, footY: H - m.b - 4, h: Math.min(0.34 * H, H - (m.t + big + 2 * med + 42 + med) - 70) };
  } else {
    const top = m.t;
    const barH = big;
    const frameY = top + barH + (md === 'phone' ? 16 : 8);
    const phone = md === 'phone';
    const strip = phone ? med + 8 : 0; // sound, voice and the tools get their own strip on a phone
    const trayH = phone ? Math.round(H * 0.27) : Math.round(H * 0.285);
    const wh = phone ? 132 : wellH;
    const fh = H - frameY - wh - 8 - strip - trayH - m.b - (phone ? 8 : 16);
    L.frame = rect(m.l, frameY, W - m.l - m.r, fh);
    L.well = rect(m.l, frameY + fh + 8, W - m.l - m.r, wh);
    const stripY = L.well.y + wh + 6;
    const trayY = phone ? stripY + med + 6 : L.well.y + wh + 8;
    L.tray = rect(m.l, trayY, W - m.l - m.r, H - m.b - trayY);
    const aw = phone ? 90 : 170;
    L.audreyBox = aw;
    const reserve = door ? 112 : 0;
    L.piecesRect = rect(L.tray.x + aw + 4, L.tray.y + 8, L.tray.w - aw - 14 - reserve, L.tray.h - 16);
    L.doorstep = rect(L.tray.x + L.tray.w - 110, L.tray.y + 10, 104, 84);
    const row = {};
    row.home = rect(m.l, top, big, big);
    row.table = rect(m.l + big + 10, top, med, med);
    row.help = rect(W - m.r - big, top, big, big);
    row.undo = rect(W - m.r - big - 10 - med, top, med, med);
    if (phone) {
      row.turn = rect(m.l, stripY, med, med);
      row.flip = rect(row.turn.x + med + 8, stripY, med, med);
      row.fold = rect(row.flip.x + med + 8, stripY, med, med);
      row.voice = rect(W - m.r - med, stripY, med, med);
      row.sound = rect(row.voice.x - 8 - med, stripY, med, med);
    } else {
      row.voice = rect(row.undo.x - 10 - med, top, med, med);
      row.sound = rect(row.voice.x - 10 - med, top, med, med);
      row.turn = rect(row.table.x + med + 10, top, med, med);
      row.flip = rect(row.turn.x + med + 10, top, med, med);
      row.fold = rect(row.flip.x + med + 10, top, med, med);
    }
    L.buttons = row;
    L.audrey = { x: L.tray.x + aw / 2, footY: L.tray.y + L.tray.h - 4, h: phone ? Math.min(0.175 * H, 150) : Math.min(0.29 * H, L.tray.h - 6) };
  }
  // the sheet of white paper inside the frame, with room for the title tab on top
  const tabH = md === 'phone' ? 36 : 44;
  const tabW = md === 'phone' ? 300 : 380;
  L.sheet = rect(L.frame.x + fpad, L.frame.y + fpad + tabH - 6, L.frame.w - fpad * 2, L.frame.h - fpad * 2 - tabH + 6);
  L.tab = rect(L.frame.x + L.frame.w / 2 - tabW / 2, L.frame.y + 2, tabW, tabH);
  const maxCell = opts.maxCell || (md === 'phone' ? 80 : 128);
  const pad = 0.32; // the picture fills most of the sheet
  L.cell = Math.max(20, Math.floor(Math.min(L.sheet.w / (size.w + pad * 2), L.sheet.h / (size.h + pad * 2), maxCell)));
  if (md !== 'land') {
    // a tall picture does not sit in a wide box with bare paper at both sides: the frame takes the picture's own shape
    // and the place shows beside it
    const want = Math.ceil((size.w + pad * 2) * L.cell + fpad * 2);
    const fw = Math.max(Math.min(L.frame.w, 400), Math.min(L.frame.w, want));
    if (fw < L.frame.w) {
      L.frame = rect(Math.round(L.frame.x + (L.frame.w - fw) / 2), L.frame.y, fw, L.frame.h);
      L.sheet = rect(L.frame.x + fpad, L.frame.y + fpad + tabH - 6, L.frame.w - fpad * 2, L.frame.h - fpad * 2 - tabH + 6);
      L.tab = rect(L.frame.x + L.frame.w / 2 - tabW / 2, L.frame.y + 2, tabW, tabH);
    }
  }
  L.origin = {
    x: Math.round(L.sheet.x + (L.sheet.w - size.w * L.cell) / 2),
    y: Math.round(L.sheet.y + (L.sheet.h - size.h * L.cell) / 2),
  };
  return L;
}

/**
 * Shelf-pack boxes (in cells) into a rectangle at the largest scale that fits.
 * boxes: [{ w, h }] in cells. Returns { scale, slots: [{ x, y, w, h }] } with slots in px relative to rect.
 */
export function trayPack(boxes, rect, { gap = 8, max = 60, min = 14 } = {}) {
  const fit = (s) => {
    const slots = [];
    let x = 0;
    let y = 0;
    let rowH = 0;
    for (const b of boxes) {
      const w = b.w * s;
      const h = b.h * s;
      // a piece which can be turned must fit the tray's width on its longest side too
      if ((b.m ?? b.w) * s > rect.w) return null;
      if (x + w > rect.w && x > 0) {
        x = 0;
        y += rowH + gap;
        rowH = 0;
      }
      slots.push({ x, y, w, h });
      x += w + gap;
      rowH = Math.max(rowH, h);
    }
    return y + rowH <= rect.h ? slots : null;
  };
  for (let s = max; s >= min; s -= 0.5) {
    const slots = fit(s);
    if (slots) {
      // centre the packed block inside the rect
      const bottom = Math.max(...slots.map((q) => q.y + q.h), 0);
      const dy = Math.max(0, (rect.h - bottom) / 2);
      const rows = new Map();
      slots.forEach((q) => rows.set(q.y, Math.max(rows.get(q.y) || 0, q.x + q.w)));
      const placed = slots.map((q) => ({ ...q, x: q.x + (rect.w - rows.get(q.y)) / 2, y: q.y + dy }));
      return { scale: s, slots: placed };
    }
  }
  const slots = fit(min) || boxes.map((b, i) => ({ x: 0, y: i * 8, w: b.w * min, h: b.h * min }));
  return { scale: min, slots };
}

export const boxOf = (kind, o) => lookBox(kind, o);
export { boardSize };
