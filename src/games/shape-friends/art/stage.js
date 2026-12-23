// A Stage paints one full-bleed picture: a colour field, then layers of big cut-paper forms, each with the
// shadow of a real sheet lying on the one below it. The light is at the top left.
import { PAL, paintPolys, makeCanvas, moved, scaled, rotated, bounds, mulberry, alpha, ellipsePoly, rectPoly, cutEdge } from './paper.js';

export class Stage {
  constructor(w, h, dpr, seed = 1) {
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.u = Math.min(w, h) / 768;
    this.port = h > w;
    this.canvas = makeCanvas(w * dpr, h * dpr);
    this.ctx = this.canvas.getContext('2d');
    this.ctx.scale(dpr, dpr);
    this.rand = mulberry(seed);
    this.seed = seed;
    this.n = 0;
  }

  field(colour) {
    this.ctx.fillStyle = colour;
    this.ctx.fillRect(0, 0, this.w, this.h);
  }

  /** gradient-free paper field with the grain of the sheet, for backgrounds */
  paperField(colour) {
    this.n += 1;
    paintPolys(this.ctx, [rectPoly(-4, -4, this.w + 8, this.h + 8)], colour, { seed: this.seed + this.n, rim: 0, shadow: null, flat: true, strokes: 40, blotch: 2.4, speck: 0 });
  }

  /** paint polys (already placed) as one sheet */
  sheet(polys, colour, o = {}) {
    this.n += 1;
    const u = this.u;
    const sh = o.shadow === false ? null : { dx: (o.sdx ?? 8) * u, dy: (o.sdy ?? 14) * u, blur: (o.sblur ?? 16) * u, colour: o.scolour || 'rgba(15,31,107,0.24)' };
    paintPolys(this.ctx, polys, colour, {
      seed: this.seed * 13 + this.n,
      rim: o.rim ?? Math.max(1.2, 2 * u),
      shadow: sh,
      strokes: o.strokes,
      blotch: o.blotch ?? 1.2,
      speck: o.speck ?? 4,
      flat: o.flat,
      lift: o.lift ?? 1,
      back: o.back,
      alpha: o.alpha,
    });
  }

  /** a form from forms.js: build at origin, then scale, turn and place. x, y is the centre of its bounds. */
  form(make, x, y, colour, o = {}) {
    let polys = make;
    if (typeof make === 'function') polys = make();
    const b = bounds(polys);
    polys = moved(polys, -b.cx, -b.cy);
    if (o.sx || o.sy) polys = scaled(polys, o.sx ?? 1, o.sy ?? o.sx ?? 1);
    if (o.rot) polys = rotated(polys, o.rot);
    polys = moved(polys, x, y);
    this.sheet(polys, colour, o);
    return polys;
  }

  /** a soft pool of light, white or tinted, for the lamp at the top left */
  light(cx, cy, r, a = 0.2, colour = '255,255,255') {
    const g = this.ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(${colour},${a})`);
    g.addColorStop(1, `rgba(${colour},0)`);
    this.ctx.fillStyle = g;
    this.ctx.fillRect(0, 0, this.w, this.h);
  }

  /** a flat paper dot or ellipse */
  disc(x, y, r, colour, o = {}) {
    const polys = cutEdge([ellipsePoly(x, y, r, r * (o.squash ?? 1), 44)], { seed: this.seed + this.n + 5, unit: r, step: 0.5, side: 0.01, corner: 0.004, over: 0 });
    this.sheet(polys, colour, o);
    return polys;
  }

  poly(points, colour, o = {}) {
    const polys = cutEdge([points], { seed: this.seed + this.n + 9, unit: 60 * this.u, step: 0.5, side: 0.012, corner: 0.006, over: 0 });
    this.sheet(polys, colour, o);
    return polys;
  }

  rect(x, y, w, h, colour, o = {}) {
    return this.poly(rectPoly(x, y, w, h), colour, o);
  }

  /** a cut shadow lying on the ground: a skewed copy of some polys in a dark tint */
  castShadow(polys, baseY, skew, squash, colour = 'rgba(122,18,80,0.32)') {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = colour;
    ctx.beginPath();
    for (const p of polys) {
      p.forEach(([x, y], i) => {
        const nx = x + (baseY - y) * skew;
        const ny = baseY + (baseY - y) * squash;
        if (i) ctx.lineTo(nx, ny);
        else ctx.moveTo(nx, ny);
      });
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  }

  /** text lettered onto paper, flat */
  letter(text, x, y, size, colour, font = '"Bowlby One"') {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = `${size}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colour;
    ctx.fillText(text, x, y);
    ctx.restore();
  }
}
export { alpha, PAL };
