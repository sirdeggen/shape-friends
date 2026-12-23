// Small cut-paper glyphs for buttons, drawn flat in one colour. Each draws into a box of 2 x 2 around (0, 0).
import { ellipsePoly } from './paper.js';

const poly = (ctx, pts) => {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
};
const arc = (cx, cy, r, a0, a1, n = 16) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(a0 + ((a1 - a0) * i) / n) * r, cy + Math.sin(a0 + ((a1 - a0) * i) / n) * r]);
const ring = (ctx, cx, cy, r1, r2) => {
  ctx.beginPath();
  ctx.arc(cx, cy, r1, 0, Math.PI * 2);
  ctx.arc(cx, cy, r2, 0, Math.PI * 2, true);
  ctx.fill('evenodd');
};
/** a thick curved arrow: arc from a0 to a1 (clockwise when a1 > a0) with a head */
function curved(ctx, cx, cy, r, a0, a1, w) {
  const dir = a1 > a0 ? 1 : -1;
  const outer = arc(cx, cy, r + w / 2, a0, a1, 18);
  const inner = arc(cx, cy, r - w / 2, a1, a0, 18);
  poly(ctx, [...outer, ...inner]);
  const tip = [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r];
  const tx = -Math.sin(a1) * dir;
  const ty = Math.cos(a1) * dir;
  const nx = Math.cos(a1);
  const ny = Math.sin(a1);
  poly(ctx, [[tip[0] + tx * w * 1.5, tip[1] + ty * w * 1.5], [tip[0] + nx * w * 1.3, tip[1] + ny * w * 1.3], [tip[0] - nx * w * 1.3, tip[1] - ny * w * 1.3]]);
}

const ICONS = {
  home(ctx) {
    poly(ctx, [[0, -0.95], [0.95, -0.1], [0.72, -0.1], [0.72, 0.85], [-0.72, 0.85], [-0.72, -0.1], [-0.95, -0.1]]);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    poly(ctx, [[-0.2, 0.85], [-0.2, 0.2], [0.2, 0.2], [0.2, 0.85]]);
    ctx.restore();
  },
  arrow(ctx) {
    poly(ctx, [[-0.95, -0.28], [0.1, -0.28], [0.1, -0.8], [0.95, 0], [0.1, 0.8], [0.1, 0.28], [-0.95, 0.28]]);
  },
  undo(ctx) {
    curved(ctx, 0.05, 0.1, 0.62, Math.PI * 0.12, -Math.PI * 1.1, 0.34);
  },
  turn(ctx) {
    curved(ctx, 0, 0.05, 0.62, -Math.PI * 0.95, Math.PI * 0.55, 0.34);
  },
  flip(ctx) {
    poly(ctx, [[-0.95, 0], [-0.4, -0.65], [-0.4, -0.25], [0.4, -0.25], [0.4, -0.65], [0.95, 0], [0.4, 0.65], [0.4, 0.25], [-0.4, 0.25], [-0.4, 0.65]]);
  },
  fold(ctx) {
    poly(ctx, [[-0.85, -0.8], [0.05, -0.8], [0.05, 0.8], [-0.85, 0.8]]);
    ctx.save();
    ctx.globalAlpha = 0.65;
    poly(ctx, [[0.2, -0.55], [0.85, -0.8], [0.85, 0.8], [0.2, 0.55]]);
    ctx.restore();
  },
  sound(ctx) {
    poly(ctx, [[-0.95, -0.3], [-0.5, -0.3], [0, -0.8], [0, 0.8], [-0.5, 0.3], [-0.95, 0.3]]);
    ctx.lineWidth = 0.2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = ctx.fillStyle;
    for (const r of [0.45, 0.85]) {
      ctx.beginPath();
      ctx.arc(0.05, 0, r, -0.8, 0.8);
      ctx.stroke();
    }
  },
  voice(ctx) {
    poly(ctx, [[-0.9, -0.65], [0.9, -0.65], [0.9, 0.25], [0.15, 0.25], [-0.45, 0.85], [-0.4, 0.25], [-0.9, 0.25]]);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    for (const x of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.arc(x, -0.2, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
  speaker(ctx) {
    ICONS.sound(ctx);
  },
  scissors(ctx) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 0.2;
    ctx.beginPath();
    ctx.moveTo(-0.15, 0.1);
    ctx.lineTo(0.9, -0.75);
    ctx.moveTo(-0.15, -0.1);
    ctx.lineTo(0.9, 0.75);
    ctx.stroke();
    ring(ctx, -0.6, -0.5, 0.36, 0.17);
    ring(ctx, -0.6, 0.5, 0.36, 0.17);
  },
  grownups(ctx) {
    poly(ctx, ellipsePoly(-0.5, -0.55, 0.26, 0.26, 16));
    poly(ctx, [[-0.9, 0.9], [-0.8, -0.2], [-0.2, -0.2], [-0.1, 0.9]]);
    poly(ctx, ellipsePoly(0.55, -0.0, 0.2, 0.2, 16));
    poly(ctx, [[0.2, 0.9], [0.28, 0.25], [0.82, 0.25], [0.9, 0.9]]);
  },
  wall(ctx) {
    ctx.fillRect(-0.95, -0.8, 0.88, 0.7);
    ctx.fillRect(0.07, -0.8, 0.88, 0.7);
    ctx.fillRect(-0.95, 0.1, 0.55, 0.7);
    ctx.fillRect(-0.28, 0.1, 0.56, 0.7);
    ctx.fillRect(0.4, 0.1, 0.55, 0.7);
  },
  /** the table: one paper picture pegged to the line, with a small cut shape on it */
  table(ctx) {
    ctx.fillRect(-0.95, -0.55, 1.9, 0.12);
    poly(ctx, [[-0.62, -0.42], [0.62, -0.42], [0.66, 0.9], [-0.66, 0.9]]);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    poly(ctx, [[-0.34, 0.5], [0.0, -0.02], [0.34, 0.5]]);
    ctx.restore();
    poly(ctx, ellipsePoly(-0.5, -0.62, 0.17, 0.2, 10));
    poly(ctx, ellipsePoly(0.5, -0.62, 0.17, 0.2, 10));
  },
  look(ctx) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.95, 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(0, 0, 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
  close(ctx) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 0.34;
    ctx.beginPath();
    ctx.moveTo(-0.6, -0.6);
    ctx.lineTo(0.6, 0.6);
    ctx.moveTo(0.6, -0.6);
    ctx.lineTo(-0.6, 0.6);
    ctx.stroke();
  },
  tick(ctx) {
    poly(ctx, [[-0.9, 0.05], [-0.55, -0.3], [-0.2, 0.2], [0.7, -0.8], [1, -0.45], [-0.2, 0.9]]);
  },
  bin(ctx) {
    poly(ctx, [[-0.7, -0.5], [0.7, -0.5], [0.55, 0.9], [-0.55, 0.9]]);
    ctx.fillRect(-0.9, -0.75, 1.8, 0.16);
    ctx.fillRect(-0.25, -0.95, 0.5, 0.2);
  },
  copy(ctx) {
    ctx.fillRect(-0.85, -0.5, 1.1, 1.35);
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.fillRect(-0.25, -0.9, 1.1, 1.35);
    ctx.restore();
  },
  front(ctx) {
    ctx.fillRect(-0.85, -0.2, 1.1, 1.0);
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-0.25, -0.8, 1.1, 1.0);
    ctx.restore();
  },
  back(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-0.85, -0.2, 1.1, 1.0);
    ctx.restore();
    ctx.fillRect(-0.25, -0.8, 1.1, 1.0);
  },
  bigger(ctx) {
    ctx.fillRect(-0.9, -0.15, 1.8, 0.3);
    ctx.fillRect(-0.15, -0.9, 0.3, 1.8);
  },
  smaller(ctx) {
    ctx.fillRect(-0.9, -0.15, 1.8, 0.3);
  },
  shapes(ctx) {
    poly(ctx, [[-0.9, 0.2], [-0.15, 0.2], [-0.15, 0.9], [-0.9, 0.9]]);
    poly(ctx, [[0.05, 0.9], [0.5, 0.0], [0.95, 0.9]]);
    poly(ctx, ellipsePoly(-0.35, -0.5, 0.4, 0.4, 16));
  },
  colour(ctx) {
    poly(ctx, ellipsePoly(0, 0, 0.9, 0.9, 20));
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    for (const [x, y] of [[-0.35, -0.3], [0.1, -0.5], [0.45, -0.05], [-0.1, 0.1]]) {
      ctx.beginPath();
      ctx.arc(x, y, 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
  move(ctx) {
    poly(ctx, [[0, -0.95], [0.3, -0.55], [-0.3, -0.55]]);
    poly(ctx, [[0, 0.95], [0.3, 0.55], [-0.3, 0.55]]);
    poly(ctx, [[-0.95, 0], [-0.55, 0.3], [-0.55, -0.3]]);
    poly(ctx, [[0.95, 0], [0.55, 0.3], [0.55, -0.3]]);
    ctx.fillRect(-0.12, -0.6, 0.24, 1.2);
    ctx.fillRect(-0.6, -0.12, 1.2, 0.24);
  },
  new(ctx) {
    poly(ctx, [[-0.7, -0.85], [0.35, -0.85], [0.8, -0.4], [0.8, 0.85], [-0.7, 0.85]]);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    poly(ctx, [[0.2, -0.85], [0.8, -0.25], [0.2, -0.25]]);
    ctx.restore();
  },
  arrowleft(ctx) {
    ctx.scale(-1, 1);
    ICONS.arrow(ctx);
  },
  stay(ctx) {
    ICONS.look(ctx);
  },
};

/** draw an icon of a given pixel size, centred at (cx, cy), in one colour */
export function drawIcon(ctx, name, cx, cy, size, colour) {
  const fn = ICONS[name];
  if (!fn) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 2, size / 2);
  ctx.fillStyle = colour;
  fn(ctx);
  ctx.restore();
}
// the friends' faces, in their own colours, for the Help button and the doorstep
ICONS.wobbleface = (ctx) => {
  ctx.fillStyle = '#E8391D';
  poly(ctx, [[-0.95, 0.75], [-0.35, -0.75], [0.95, -0.6], [0.9, 0.8]]);
  for (const [x, y, r] of [[-0.3, 0.05, 0.27], [0.34, 0.0, 0.21]]) {
    ctx.fillStyle = '#FBF8F0';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1B1B2A';
    ctx.beginPath();
    ctx.arc(x + 0.04, y + 0.03, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#1B1B2A';
  ctx.lineWidth = 0.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0.0, 0.62, 0.22, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
};
ICONS.quadface = (ctx) => {
  ctx.fillStyle = '#1F3FBF';
  poly(ctx, [[-0.85, -0.85], [0.85, -0.85], [0.85, 0.85], [-0.85, 0.85]]);
  for (const x of [-0.36, 0.36]) {
    ctx.fillStyle = '#FBF8F0';
    ctx.beginPath();
    ctx.arc(x, -0.12, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1B1B2A';
    ctx.beginPath();
    ctx.arc(x, -0.1, 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#FFD81F';
  poly(ctx, [[0, 0.55], [-0.35, 0.35], [-0.35, 0.75]]);
  poly(ctx, [[0, 0.55], [0.35, 0.35], [0.35, 0.75]]);
};
ICONS.dotface = (ctx) => {
  ctx.fillStyle = '#E0218A';
  ctx.beginPath();
  ctx.arc(0, 0, 0.9, 0, Math.PI * 2);
  ctx.fill();
  for (const x of [-0.32, 0.32]) {
    ctx.fillStyle = '#FBF8F0';
    ctx.beginPath();
    ctx.arc(x, -0.12, 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1B1B2A';
    ctx.beginPath();
    ctx.arc(x, -0.1, 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#1B1B2A';
  ctx.lineWidth = 0.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0.2, 0.3, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
};

export const ICON_NAMES = Object.keys(ICONS);
