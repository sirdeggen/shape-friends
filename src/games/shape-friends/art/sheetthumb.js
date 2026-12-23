// A Free play sheet drawn small: the shapes she cut, in the paper colours she chose. Used by the studio's shelf and by the Wall.
import { PAL, makeCanvas } from './paper.js';

export const SWATCH = { ultramarine: PAL.ultra, vermilion: PAL.vermilion, lemon: PAL.lemon, magenta: PAL.magenta, leaf: PAL.leaf, tangerine: PAL.tangerine, sky: PAL.sky, white: PAL.paper, ink: PAL.ink };
export const SHEET_W = 600;
export const SHEET_H = 450;

/** a canvas (w x h css px) with the sheet's shapes on white paper */
export function sheetThumb(sheet, w, h, dpr) {
  const t = makeCanvas(w * dpr, h * dpr);
  const tc = t.getContext('2d');
  tc.scale(dpr, dpr);
  const k = w / SHEET_W;
  tc.fillStyle = PAL.paper;
  tc.fillRect(0, 0, w, h);
  for (const s of sheet.shapes) {
    tc.save();
    tc.translate(s.x * k, s.y * k);
    tc.rotate((s.rot * Math.PI) / 180);
    tc.scale((s.flip ? -1 : 1) * s.s * k, s.s * k);
    tc.fillStyle = SWATCH[s.c] || PAL.ultra;
    tc.beginPath();
    s.poly.forEach(([px, py], j) => (j ? tc.lineTo(px, py) : tc.moveTo(px, py)));
    tc.closePath();
    tc.fill();
    tc.restore();
  }
  return t;
}
