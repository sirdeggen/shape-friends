import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');

function create(w, h) {
  return { w, h, data: new Uint8ClampedArray(w * h * 4) };
}

function blend(img, x, y, r, g, b, a) {
  if (a <= 0 || x < 0 || y < 0 || x >= img.w || y >= img.h) return;
  const i = (y * img.w + x) * 4;
  const sa = a / 255;
  const da = img.data[i + 3] / 255;
  const out = sa + da * (1 - sa);
  if (out <= 0) return;
  img.data[i] = (r * sa + img.data[i] * da * (1 - sa)) / out;
  img.data[i + 1] = (g * sa + img.data[i + 1] * da * (1 - sa)) / out;
  img.data[i + 2] = (b * sa + img.data[i + 2] * da * (1 - sa)) / out;
  img.data[i + 3] = out * 255;
}

// Cut paper on ultramarine: the colours of the game (see docs/DESIGN.md, section 6).
const PAPER = [251, 248, 240, 255];
const ULTRA = [31, 63, 191, 255];
const DEEP_SHADOW = [15, 31, 107, 90];
const LEMON = [255, 216, 31, 255];
const MAGENTA = [224, 33, 138, 255];
const LEAF = [47, 168, 79, 255];
const VERMILION = [232, 57, 29, 255];
const INK = [27, 27, 42, 255];

function fillSolid(img, color) {
  const [r, g, b, a] = color;
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = r;
    img.data[i + 1] = g;
    img.data[i + 2] = b;
    img.data[i + 3] = a;
  }
}

function fillCircle(img, cx, cy, rad, color) {
  const [r, g, b, a] = color;
  const y0 = Math.max(0, Math.floor(cy - rad - 1));
  const y1 = Math.min(img.h - 1, Math.ceil(cy + rad + 1));
  const x0 = Math.max(0, Math.floor(cx - rad - 1));
  const x1 = Math.min(img.w - 1, Math.ceil(cx + rad + 1));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      const cov = Math.max(0, Math.min(1, rad + 0.75 - d));
      if (cov > 0) blend(img, x, y, r, g, b, a * cov);
    }
  }
}

function fillEllipse(img, cx, cy, rx, ry, color, rot = 0) {
  const [r, g, b, a] = color;
  const pad = Math.max(rx, ry) + 2;
  const y0 = Math.max(0, Math.floor(cy - pad));
  const y1 = Math.min(img.h - 1, Math.ceil(cy + pad));
  const x0 = Math.max(0, Math.floor(cx - pad));
  const x1 = Math.min(img.w - 1, Math.ceil(cx + pad));
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const lx = dx * cos + dy * sin;
      const ly = -dx * sin + dy * cos;
      const d = Math.hypot(lx / rx, ly / ry);
      const cov = Math.max(0, Math.min(1, 1.08 - d));
      if (cov > 0) blend(img, x, y, r, g, b, a * cov * 0.92 + (d < 1 ? a * 0.08 : 0));
    }
  }
}

function pointInPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
    const xi = pts[i][0];
    const yi = pts[i][1];
    const xj = pts[j][0];
    const yj = pts[j][1];
    const intersect = (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.00001) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function fillPoly(img, pts, color) {
  const [r, g, b, a] = color;
  let minX = img.w;
  let minY = img.h;
  let maxX = 0;
  let maxY = 0;
  for (const [x, y] of pts) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  const x0 = Math.max(0, Math.floor(minX));
  const y0 = Math.max(0, Math.floor(minY));
  const x1 = Math.min(img.w - 1, Math.ceil(maxX));
  const y1 = Math.min(img.h - 1, Math.ceil(maxY));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      let hits = 0;
      for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
        if (pointInPoly(x + ox, y + oy, pts)) hits += 1;
      }
      if (hits) blend(img, x, y, r, g, b, a * (hits / 4));
    }
  }
}

// the picture is drawn in a 512 box, then scaled into the image
function drawScene(img, pad) {
  const span = img.w - pad * 2;
  const k = span / 512;
  const X = (n) => pad + n * k;
  const wob = [[52, 58], [100, 40], [128, 84], [96, 116], [40, 100]].map(([x, y]) => [(x - 84) * 2.84 + 230, (y - 78) * 2.84 + 270]);
  const sun = [360, 150, 92];
  const tri = [[60, 440], [200, 300], [200, 440]];
  const bar = [[300, 330], [460, 330], [460, 440], [300, 440]];
  const sc = (pts, dx = 0, dy = 0, f = 1, c = [230, 270]) => pts.map(([x, y]) => [X(c[0] + (x - c[0]) * f + dx), X(c[1] + (y - c[1]) * f + dy)]);
  // shadows first: the same shapes pushed down and to the right
  fillCircle(img, X(sun[0] + 8), X(sun[1] + 14), sun[2] * k, DEEP_SHADOW);
  fillPoly(img, sc(tri, 8, 14), DEEP_SHADOW);
  fillPoly(img, sc(bar, 8, 14), DEEP_SHADOW);
  fillPoly(img, sc(wob, 8, 14), DEEP_SHADOW);
  fillCircle(img, X(sun[0]), X(sun[1]), sun[2] * k, LEMON);
  fillPoly(img, sc(tri), MAGENTA);
  fillPoly(img, sc(bar), LEAF);
  // Wobble with a paper-white rim, eyes of two sizes and a small unsure mouth
  fillPoly(img, sc(wob, 0, 0, 1.075), PAPER);
  fillPoly(img, sc(wob), VERMILION);
  const eye = (x, y, r1, r2) => {
    fillCircle(img, X(x), X(y), r1 * k, PAPER);
    fillCircle(img, X(x + 2), X(y + 2), r2 * k, INK);
  };
  eye(196, 262, 25, 12.5);
  eye(274, 258, 19, 9.5);
  const mouth = [];
  for (let i = 0; i <= 12; i += 1) {
    const a = Math.PI * (0.2 + (i / 12) * 0.6);
    mouth.push([X(232 + Math.cos(a) * 36), X(326 + Math.sin(a) * 26)]);
  }
  for (let i = 12; i >= 0; i -= 1) {
    const a = Math.PI * (0.2 + (i / 12) * 0.6);
    mouth.push([X(232 + Math.cos(a) * 36), X(326 + Math.sin(a) * 26 + 10)]);
  }
  fillPoly(img, mouth, INK);
}

function render(size, maskable) {
  const img = create(size, size);
  fillSolid(img, ULTRA);
  drawScene(img, maskable ? size * 0.1 : 0);
  return img;
}

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const name = Buffer.from(type);
  const body = Buffer.concat([name, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, name, data, crc]);
}

function encodePNG(img) {
  const stride = img.w * 4 + 1;
  const raw = Buffer.alloc(stride * img.h);
  for (let y = 0; y < img.h; y += 1) {
    raw[y * stride] = 0;
    Buffer.from(img.data.buffer, img.data.byteOffset + y * img.w * 4, img.w * 4).copy(raw, y * stride + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(img.w, 0);
  ihdr.writeUInt32BE(img.h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const outputs = [
  ['public/apple-touch-icon.png', 180, false],
  ['public/icons/icon-192.png', 192, false],
  ['public/icons/icon-512.png', 512, false],
  ['public/icons/icon-maskable-512.png', 512, true],
];

for (const [file, size, maskable] of outputs) {
  const png = encodePNG(render(size, maskable));
  const dest = path.join(root, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, png);
  console.log(file, png.length);
}
