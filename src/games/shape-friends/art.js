import { PALETTE, woodDefs } from '../../kit/wood.js';
import { faceHost, pieceDef } from './puzzle.js';

/**
 * Each puzzle colour is a wood stain mixed from the shelf palette.
 * The first hex is the face of the piece. The second is the edge, a step toward walnut.
 */
export const COLORS = {
  pink: [PALETTE.clay, '#A86E56'],
  rose: ['#D7A894', '#C48B76'],
  lilac: [PALETTE.sky, '#738E9C'],
  violet: [PALETTE.walnut, '#3F2E22'],
  peach: [PALETTE.ochre, '#B48C40'],
  mint: [PALETTE.sage, '#7E9170'],
  sky: ['#C5D3DB', '#9AADB6'],
  lemon: [PALETTE.oak, '#A68458'],
  cream: [PALETTE.birch, '#C4A882'],
  coral: ['#D9A08A', '#C4846C'],
};

const f = (n) => Math.round(n * 100) / 100;

function safeId(id) {
  const clean = String(id || 'sf-wood').replace(/[^a-zA-Z0-9_-]/g, '');
  return clean || 'sf-wood';
}

/** Grain, a soft walnut shadow, and a sheen that darkens toward the bottom edge. */
function sceneDefs(id) {
  const safe = safeId(id);
  return `${woodDefs(safe)}<defs><linearGradient id="${safe}-sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.48"/><stop offset="0.4" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="${PALETTE.walnut}" stop-opacity="0.22"/></linearGradient></defs>`;
}

/** A shape centred on 0,0 with an unrotated size of w by h. */
export function shapePath(kind, w, h) {
  const W = f(w / 2);
  const H = f(h / 2);
  const s = (x, y) => `${f(x * w)} ${f(y * h)}`;
  switch (kind) {
    case 'circle':
      return `M${-W} 0 A${W} ${H} 0 1 0 ${W} 0 A${W} ${H} 0 1 0 ${-W} 0Z`;
    case 'rect': {
      const r = f(Math.min(w, h) * 0.24);
      return `M${f(-W + r)} ${-H} H${f(W - r)} A${r} ${r} 0 0 1 ${W} ${f(-H + r)} V${f(H - r)} A${r} ${r} 0 0 1 ${f(W - r)} ${H} H${f(-W + r)} A${r} ${r} 0 0 1 ${-W} ${f(H - r)} V${f(-H + r)} A${r} ${r} 0 0 1 ${f(-W + r)} ${-H}Z`;
    }
    case 'tri':
      return `M0 ${-H} L${W} ${H} H${-W}Z`;
    case 'dome':
      return `M${-W} ${H} A${W} ${f(h)} 0 0 1 ${W} ${H}Z`;
    case 'cup':
      return `M${-W} ${-H} H${W} L${f(w * 0.32)} ${H} H${f(-w * 0.32)}Z`;
    case 'arch': {
      const k = 0.6;
      return `M${-W} ${H} A${W} ${f(h)} 0 0 1 ${W} ${H} H${f(W * k)} A${f(W * k)} ${f(h * k)} 0 0 0 ${f(-W * k)} ${H}Z`;
    }
    case 'heart':
      return `M${s(0, 0.5)} C${s(-0.3, 0.28)} ${s(-0.5, 0.08)} ${s(-0.5, -0.18)} C${s(-0.5, -0.42)} ${s(-0.3, -0.52)} ${s(-0.2, -0.5)} C${s(-0.1, -0.5)} ${s(-0.02, -0.42)} ${s(0, -0.3)} C${s(0.02, -0.42)} ${s(0.1, -0.5)} ${s(0.2, -0.5)} C${s(0.3, -0.52)} ${s(0.5, -0.42)} ${s(0.5, -0.18)} C${s(0.5, 0.08)} ${s(0.3, 0.28)} ${s(0, 0.5)}Z`;
    case 'star': {
      let d = '';
      for (let i = 0; i < 10; i += 1) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? 0.25 : 0.5;
        d += `${i ? 'L' : 'M'}${f(Math.cos(a) * r * w)} ${f(Math.sin(a) * r * h + h * 0.05)}`;
      }
      return `${d}Z`;
    }
    case 'drop':
      return `M${s(0, -0.5)} C${s(0.12, -0.3)} ${s(0.5, -0.05)} ${s(0.5, 0.18)} A${f(w * 0.5)} ${f(h * 0.32)} 0 0 1 ${s(-0.5, 0.18)} C${s(-0.5, -0.05)} ${s(-0.12, -0.3)} ${s(0, -0.5)}Z`;
    case 'cloud':
      return `M${s(-0.4, 0.5)} A${f(w * 0.2)} ${f(h * 0.32)} 0 0 1 ${s(-0.36, -0.04)} A${f(w * 0.24)} ${f(h * 0.42)} 0 0 1 ${s(0.06, -0.36)} A${f(w * 0.22)} ${f(h * 0.38)} 0 0 1 ${s(0.38, -0.02)} A${f(w * 0.18)} ${f(h * 0.3)} 0 0 1 ${s(0.4, 0.5)}Z`;
    default:
      throw new Error(`unknown shape ${kind}`);
  }
}

/**
 * One wooden piece at 0,0. `plain` skips filters and patterns, for the many
 * little copies in the picker. `rich` adds the walnut blur on this piece alone.
 */
export function pieceShape(p, rot = p.r || 0, color = p.c, woodId = 'sf-wood', options = {}) {
  const rich = options === true || options.rich === true;
  const plain = options.plain === true;
  const seated = options.seated === true;
  const [fill, shade] = COLORS[color] || COLORS.pink;
  const d = shapePath(p.k, p.w, p.h);
  const turn = `rotate(${(rot % 4) * 90})`;
  const gx = f(-p.w * 0.16);
  const gy = f(-p.h * 0.22);
  const shadow = seated
    ? ''
    : `<ellipse cx="0" cy="${f(p.h * 0.46)}" rx="${f(p.w * 0.32)}" ry="${f(Math.max(0.7, p.h * 0.065))}" fill="${PALETTE.walnut}" opacity="0.18"/>`;
  const edge = `<path d="${d}" fill="${shade}" transform="translate(0 ${seated ? 0.45 : 1.15})"/>`;
  const face = `<path d="${d}" fill="${fill}"/>`;
  const rim = `<path d="${d}" fill="none" stroke="${PALETTE.walnut}" stroke-width="${seated ? 0.9 : 1.25}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const gloss = `<ellipse cx="${gx}" cy="${gy}" rx="${f(Math.max(1.1, p.w * 0.13))}" ry="${f(Math.max(0.65, p.h * 0.065))}" fill="#ffffff" opacity="0.42" transform="rotate(-26 ${gx} ${gy})"/>`;
  if (plain) {
    return `<g transform="${turn}">${shadow}${edge}${face}${rim}${gloss}</g>`;
  }
  const id = safeId(woodId);
  const filter = rich ? ` filter="url(#${id}-shadow)"` : '';
  return `<g transform="${turn}">${shadow}<g${filter}>${edge}${face}<path d="${d}" fill="url(#${id}-grain)" opacity="0.9"/><path d="${d}" fill="url(#${id}-sheen)"/>${rim}${gloss}</g></g>`;
}

/** Half the side of the square box a piece is drawn in, so turning never clips it. */
export function pieceRadius(p) {
  return Math.max(p.w, p.h) / 2 + 4;
}

/**
 * A loose piece as its own little picture, centred in a square box.
 * Grain and a baked contact shadow, with no blur: these pictures bob and travel.
 */
export function pieceSvg(p, rot = p.r || 0, color = p.c) {
  const m = f(pieceRadius(p));
  const id = safeId(`sf-piece-${p.id || 'x'}`);
  return `<svg viewBox="${-m} ${-m} ${f(m * 2)} ${f(m * 2)}" aria-hidden="true">${sceneDefs(id)}${pieceShape(p, rot, color, id, { rich: false })}</svg>`;
}

function placedGroup(slot, color, attrs, woodId, options) {
  return `<g transform="translate(${slot.x} ${slot.y})"${attrs}><g class="sf-placed">${pieceShape(slot, slot.r || 0, color, woodId, options)}</g></g>`;
}

/** The carved spot where a piece belongs. Colour pictures stain the hollow. */
export function slotSvg(p, mode) {
  const d = shapePath(p.k, p.w, p.h);
  const color = mode === 'color';
  const tint = color ? COLORS[p.c][0] : PALETTE.oak;
  const wash = color ? 0.62 : 0.4;
  return `<g transform="translate(${p.x} ${p.y}) rotate(${(p.r || 0) * 90})" data-slot="${p.id}"><path d="${d}" fill="${PALETTE.walnut}" opacity="0.28"/><path d="${d}" fill="${tint}" fill-opacity="${wash}"/><path d="${d}" fill="none" stroke="${PALETTE.walnut}" stroke-width="0.85" stroke-dasharray="2.3 1.5" stroke-linejoin="round" opacity="0.78"/></g>`;
}

/** A warm rim laid over a slot. The game turns it on and off with classes. */
export function glowSvg(p) {
  const d = shapePath(p.k, p.w * 1.06, p.h * 1.06);
  return `<g transform="translate(${p.x} ${p.y}) rotate(${(p.r || 0) * 90})"><path class="sf-glow" data-glow="${p.id}" d="${d}" fill="${PALETTE.ochre}" fill-opacity="0.34" stroke="${PALETTE.ochre}" stroke-width="1.15" stroke-linejoin="round"/></g>`;
}

/** Every shape merged into one soft hollow, so no inside lines give the answer away. */
export function silhouetteSvg(level) {
  const shapes = level.pieces
    .map((p) => `<path d="${shapePath(p.k, p.w, p.h)}" transform="translate(${p.x} ${p.y}) rotate(${(p.r || 0) * 90})"/>`)
    .join('');
  return `<g class="sf-shadow" fill="${PALETTE.walnut}" stroke="${PALETTE.oak}" stroke-width="1.5" stroke-linejoin="round" opacity="0.32">${shapes}</g>`;
}

/** A friendly face in the same skin tone as the wooden dolls. Sleepy faces have closed eyes. */
export function faceSvg({ x, y, s, mouth = true }, { sleep = false, live = false } = {}) {
  const eyes = sleep
    ? '<path d="M-8.6 -2.2 Q-6 0.8 -3.4 -2.2 M3.4 -2.2 Q6 0.8 8.6 -2.2" fill="none" stroke="#5E4632" stroke-width="1.6" stroke-linecap="round"/>'
    : `<g${live ? ' class="sf-eyes"' : ''}><ellipse cx="-6" cy="-1.6" rx="2.5" ry="3.15" fill="#5E4632"/><ellipse cx="6" cy="-1.6" rx="2.5" ry="3.15" fill="#5E4632"/><circle cx="-5.2" cy="-2.7" r="0.95" fill="#fff"/><circle cx="6.8" cy="-2.7" r="0.95" fill="#fff"/></g>`;
  const smile = mouth
    ? `<path d="${sleep ? 'M-2.6 4.4 Q0 6.4 2.6 4.4' : 'M-4.2 4 Q0 8.2 4.2 4'}" fill="none" stroke="${PALETTE.walnut}" stroke-width="1.5" stroke-linecap="round"/>`
    : '';
  return `<g transform="translate(${x} ${y}) scale(${f(s / 30)})"><g class="sf-face${sleep ? ' is-sleep' : ''}"><ellipse cx="-11" cy="4.2" rx="3.6" ry="2.3" fill="${PALETTE.clay}" opacity="0.45"/><ellipse cx="11" cy="4.2" rx="3.6" ry="2.3" fill="${PALETTE.clay}" opacity="0.45"/>${eyes}${smile}</g></g>`;
}

/**
 * The picture being built: a shadow (last world) or carved spots, the pieces
 * already set down (back to front), warm rims for open spots, and sleepy faces.
 */
export function boardSvg(level, state) {
  const id = 'sf-board';
  const shadow = level.outline === 'shadow';
  let body = shadow ? silhouetteSvg(level) : '';
  let glows = '';
  for (const slot of level.pieces) {
    const pieceId = state.filled[slot.id];
    if (pieceId) {
      const piece = pieceDef(level, pieceId);
      body += placedGroup(slot, piece.c, ` data-piece="${slot.id}"`, id, { rich: false, seated: true });
    } else {
      if (!shadow) body += slotSvg(slot, level.outline);
      glows += glowSvg(slot);
    }
  }
  let faces = '';
  for (const face of level.faces || []) {
    const host = faceHost(level, face);
    if (host && state.filled[host]) faces += faceSvg(face, { sleep: true });
  }
  return `<svg viewBox="0 0 100 100" overflow="visible" aria-hidden="true">${sceneDefs(id)}${body}<g class="sf-glows">${glows}</g>${faces}</svg>`;
}

/** The finished friend. `filled` maps slot to piece so swapped twins keep their own colours. */
export function pictureSvg(level, filled = null, { live = true, id = 'sf-picture' } = {}) {
  const woodId = safeId(id);
  let body = '';
  for (const slot of level.pieces) {
    const piece = filled && filled[slot.id] ? pieceDef(level, filled[slot.id]) : slot;
    body += placedGroup(slot, piece.c, '', woodId, { rich: false, seated: true });
  }
  const faces = (level.faces || []).map((face) => faceSvg(face, { live })).join('');
  // No blur here. The finished friend is animated, and a filter would be repainted every frame.
  return `<svg viewBox="0 0 100 100" overflow="visible" aria-hidden="true">${sceneDefs(woodId)}${body}${faces}</svg>`;
}

/** A small finished picture for the picker, the parade and the peek card. */
export function thumbSvg(level) {
  let body = '';
  for (const slot of level.pieces) body += placedGroup(slot, slot.c, '', 'sf-thumb', { plain: true, seated: true });
  const faces = (level.faces || []).map((face) => faceSvg(face)).join('');
  return `<svg viewBox="-4 -4 108 108" aria-hidden="true">${body}${faces}</svg>`;
}

export const HOME = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M10 30 L32 12 L54 30" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M16 28 V50 H48 V28" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M28 50 V38 H36 V50" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>
</svg>`;

export const SPARKLE = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <path fill="#D4A857" stroke="#5E4632" stroke-width="3" stroke-linejoin="round" d="M32 8 L37.2 24.2 L54 28 L37.2 33 L32 50 L26.8 33 L10 28 L26.8 24.2 Z"/>
  <ellipse cx="27" cy="22" rx="4" ry="2.4" fill="#ffffff" opacity="0.45" transform="rotate(-28 27 22)"/>
</svg>`;

export const STAR = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <path fill="#D4A857" stroke="#5E4632" stroke-width="3" stroke-linejoin="round" d="M32 6 L38.2 22.2 L56 24.2 L42.6 35.6 L46.8 52.8 L32 43.6 L17.2 52.8 L21.4 35.6 L8 24.2 L25.8 22.2 Z"/>
</svg>`;

export const NEXT = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="32" cy="32" r="22" fill="#E6D5B8" stroke="#5E4632" stroke-width="3"/>
  <path d="M26 20 L42 32 L26 44" fill="none" stroke="#5E4632" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

/** The little round arrow that says "tap me to turn". */
export const TURN = `
<svg viewBox="0 0 48 48" aria-hidden="true">
  <circle cx="24" cy="24" r="21" fill="#F5EFE4" stroke="#5E4632" stroke-width="3"/>
  <path d="M34.4 28.6 A11.5 11.5 0 1 1 32.6 15.6" fill="none" stroke="#C98A6A" stroke-width="4" stroke-linecap="round"/>
  <path d="M26.6 12.6 L34.6 14 L33.6 22.2" fill="none" stroke="#C98A6A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

/** A wooden hand for the show-me tips, the same skin tone as the dolls. */
export const HAND = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M26 33 V11.5 a5.5 5.5 0 0 1 11 0 V27 a5 5 0 0 1 9.5 1.6 a5 5 0 0 1 9 3 V44 c0 10 -7.5 17 -17.5 17 h-3 c-6.5 0 -10.5 -2.6 -14 -7.4 L10.6 43.4 a5.4 5.4 0 0 1 8.4 -6.6 L26 43 Z" fill="#F2D0B1" stroke="#5E4632" stroke-width="3" stroke-linejoin="round"/>
  <path d="M37 27 V36 M46.5 28.6 V37" stroke="#C98A6A" stroke-width="2.4" stroke-linecap="round" opacity="0.85"/>
</svg>`;
