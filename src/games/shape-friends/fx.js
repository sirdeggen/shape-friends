// One wooden bead at a time. Hints and the two-finger hello used to be a
// canvas full of stars. A single bead travels on the compositor and then leaves.

import { PALETTE, bead } from '../../kit/wood.js';

const HEART = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <ellipse cx="32" cy="56" rx="14" ry="4" fill="${PALETTE.walnut}" opacity="0.18"/>
  <path d="M32 50 C20 40 8 32 8 22 C8 14 14 8 22 8 C26 8 30 11 32 16 C34 11 38 8 42 8 C50 8 56 14 56 22 C56 32 44 40 32 50Z" fill="${PALETTE.clay}" stroke="${PALETTE.walnut}" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="22" cy="18" rx="6" ry="3.5" fill="#ffffff" opacity="0.4"/>
</svg>`;

/**
 * Quiet picture moments on `host` (the game screen). Reduced motion shows nothing.
 * clear() drops whatever is still traveling.
 */
export function createMoments(host, { reduced = false } = {}) {
  let node = null;
  let anim = null;

  function clear() {
    anim?.cancel?.();
    anim = null;
    node?.remove();
    node = null;
  }

  function spawn(html) {
    clear();
    if (reduced || !host?.appendChild) return null;
    const el = document.createElement('div');
    el.className = 'sf-moment';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = html;
    host.appendChild(el);
    node = el;
    return el;
  }

  return {
    clear,
    /** A bead dips along the way to the spot, then fades. */
    bead(x0, y0, x1, y1) {
      const el = spawn(bead({ r: 14, fill: PALETTE.ochre, id: 'sf-hint-bead' }));
      if (!el?.animate) return;
      const dip = Math.min(72, Math.hypot(x1 - x0, y1 - y0) * 0.16 + 10);
      const midX = (x0 + x1) / 2;
      const midY = (y0 + y1) / 2 + dip;
      anim = el.animate([
        { transform: `translate(${x0}px, ${y0}px) scale(0.72)`, opacity: 0 },
        { transform: `translate(${midX}px, ${midY}px) scale(1)`, opacity: 1, offset: 0.46 },
        { transform: `translate(${x1}px, ${y1 + 6}px) scale(0.9)`, opacity: 1, offset: 0.78 },
        { transform: `translate(${x1}px, ${y1}px) scale(0.84)`, opacity: 0 },
      ], { duration: 980, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
      anim.onfinish = () => clear();
    },
    /** One heart rises when two pieces are set down together. */
    heart(x, y) {
      const el = spawn(HEART);
      if (!el?.animate) return;
      anim = el.animate([
        { transform: `translate(${x}px, ${y}px) scale(0.55)`, opacity: 0 },
        { transform: `translate(${x}px, ${y - 26}px) scale(1)`, opacity: 1, offset: 0.32 },
        { transform: `translate(${x}px, ${y - 78}px) scale(0.92)`, opacity: 0 },
      ], { duration: 880, easing: 'ease-out', fill: 'forwards' });
      anim.onfinish = () => clear();
    },
  };
}
