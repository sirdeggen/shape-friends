import test from 'node:test';
import assert from 'node:assert/strict';
import { puzzleLayout, trayPack, mode } from '../src/games/shape-friends/layout.js';
import { wallLayout } from '../src/games/shape-friends/scenes/wall.js';
import { puzzleList, boardSize } from '../src/games/shape-friends/engine.js';
import { placeLayout } from '../src/games/shape-friends/art/places.js';
import { titleLayout } from '../src/games/shape-friends/art/scenes.js';

const SIZES = [[1024, 768], [768, 1024], [1366, 1024], [744, 1133], [390, 844]];
const NO_INS = { t: 0, r: 0, b: 0, l: 0 };
const overlap = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;
const inside = (r, W, H) => r.x >= 0 && r.y >= 0 && r.x + r.w <= W && r.y + r.h <= H;
const sizesOfBoards = [...new Set(puzzleList.filter((p) => p.type !== 'wheel').map((p) => JSON.stringify(boardSize(p))))].map((j) => JSON.parse(j)).concat([{ w: 5, h: 5 }]);

test('the puzzle screen fits at every size: controls big enough, inside, apart', () => {
  for (const [W, H] of SIZES) {
    for (const size of sizesOfBoards) {
      for (const [ins, door] of [[NO_INS, false], [{ t: 24, r: 0, b: 20, l: 0 }, true]]) {
        const L = puzzleLayout(W, H, ins, size, { door });
        const tag = `${W}x${H} board ${size.w}x${size.h}`;
        for (const [name, r] of Object.entries(L.buttons)) {
          assert.ok(r.w >= 64 && r.h >= 64, `${tag} ${name} is ${r.w}x${r.h}`);
          assert.ok(inside(r, W, H), `${tag} ${name} leaves the screen`);
        }
        const names = Object.keys(L.buttons);
        for (let i = 0; i < names.length; i += 1) {
          for (let j = i + 1; j < names.length; j += 1) assert.ok(!overlap(L.buttons[names[i]], L.buttons[names[j]]), `${tag} ${names[i]} overlaps ${names[j]}`);
        }
        for (const area of ['frame', 'well', 'tray', 'sheet']) assert.ok(inside(L[area], W, H), `${tag} ${area} leaves the screen`);
        assert.ok(!overlap(L.frame, L.tray), `${tag} board and tray overlap`);
        assert.ok(!overlap(L.frame, L.well) && !overlap(L.well, L.tray), `${tag} the well overlaps`);
        for (const [name, r] of Object.entries(L.buttons)) {
          for (const area of ['frame', 'well', 'tray']) assert.ok(!overlap(r, L[area]), `${tag} ${name} sits on the ${area}`);
        }
        if (door) {
          assert.ok(inside(L.doorstep, W, H), `${tag} doorstep leaves the screen`);
          assert.ok(!overlap(L.doorstep, L.piecesRect), `${tag} the doorstep sits on the pieces`);
          assert.ok(!overlap(L.doorstep, L.well) && !overlap(L.doorstep, L.frame), `${tag} the doorstep sits on the well or the frame`);
        }
        assert.ok(L.cell >= 20, `${tag} cell ${L.cell}`);
        assert.ok(L.origin.x >= L.sheet.x && L.origin.x + size.w * L.cell <= L.sheet.x + L.sheet.w + 1, `${tag} board is wider than its sheet`);
        assert.ok(L.origin.y >= L.sheet.y && L.origin.y + size.h * L.cell <= L.sheet.y + L.sheet.h + 1, `${tag} board is taller than its sheet`);
      }
    }
  }
});

test('modes are told apart by size', () => {
  assert.equal(mode(1024, 768), 'land');
  assert.equal(mode(768, 1024), 'port');
  assert.equal(mode(390, 844), 'phone');
  assert.equal(mode(1366, 1024), 'land');
  assert.equal(mode(744, 1133), 'port');
});

test('the tray packs every piece inside its rectangle, apart from each other', () => {
  for (const rect of [{ w: 164, h: 480 }, { w: 540, h: 250 }, { w: 270, h: 160 }]) {
    const boxes = [{ w: 4, h: 1 }, { w: 3, h: 2 }, { w: 2, h: 2 }, { w: 2, h: 1 }, { w: 1, h: 1 }, { w: 1, h: 2 }, { w: 3, h: 1 }];
    const pack = trayPack(boxes, rect);
    pack.slots.forEach((s, i) => {
      assert.ok(s.x >= -0.5 && s.y >= -0.5 && s.x + s.w <= rect.w + 0.5 && s.y + s.h <= rect.h + 0.5, `slot ${i} in ${rect.w}x${rect.h}`);
      for (let j = i + 1; j < pack.slots.length; j += 1) assert.ok(!overlap(s, pack.slots[j]), `slots ${i} and ${j} overlap`);
    });
  }
});

test('a piece which can turn still fits the tray on its longest side', () => {
  const rect = { w: 164, h: 480 };
  const pack = trayPack([{ w: 1, h: 4, m: 4 }, { w: 2, h: 2, m: 2 }, { w: 3, h: 1, m: 3 }], rect);
  assert.ok(pack.scale * 4 <= rect.w + 0.01, `scale ${pack.scale}`);
});

test('the wall: six cells inside the screen and apart, at every size', () => {
  for (const [W, H] of SIZES) {
    const L = wallLayout(W, H, NO_INS);
    assert.equal(L.cells.length, 6);
    assert.equal(L.cells.filter((c) => c.who === 'niche').length, 1);
    L.cells.forEach((c, i) => {
      assert.ok(inside(c, W, H), `${W}x${H} cell ${c.who}`);
      for (let j = i + 1; j < L.cells.length; j += 1) assert.ok(!overlap(c, L.cells[j]), `${W}x${H} ${c.who} overlaps ${L.cells[j].who}`);
    });
    assert.ok(L.cs >= 60, `${W}x${H} cells are ${L.cs}`);
  }
});

test('the wall grows with the chapters: only the bays she has reached, and the niche, each whole on the screen', () => {
  for (const [W, H] of SIZES) {
    for (let reached = 1; reached <= 5; reached += 1) {
      const L = wallLayout(W, H, NO_INS, 0, 0, reached);
      assert.equal(L.cells.length, reached + 1, `${W}x${H} reached ${reached}`);
      assert.deepEqual(L.cells.filter((c) => c.who !== 'niche').map((c) => c.who), Array.from({ length: reached }, (_, i) => i + 1));
      L.cells.forEach((c, i) => {
        assert.ok(inside(c, W, H), `${W}x${H} reached ${reached} cell ${c.who}`);
        for (let j = i + 1; j < L.cells.length; j += 1) assert.ok(!overlap(c, L.cells[j]), `${W}x${H} ${c.who} overlaps ${L.cells[j].who}`);
      });
      assert.ok(L.cs >= 60);
    }
  }
});

test('the place keeps its four sheets on screen and apart', () => {
  for (const [W, H] of SIZES) {
    const P = placeLayout(W, H);
    assert.equal(P.sheets.length, 4);
    P.sheets.forEach((s, i) => {
      assert.ok(s.x >= 0 && s.x + s.size <= W && s.y >= 0 && s.y + s.size <= H, `${W}x${H} sheet ${i}`);
      for (let j = i + 1; j < 4; j += 1) assert.ok(!overlap({ x: s.x, y: s.y, w: s.size, h: s.size }, { x: P.sheets[j].x, y: P.sheets[j].y, w: P.sheets[j].size, h: P.sheets[j].size }), `${W}x${H} sheets ${i} and ${j}`);
    });
  }
});

test('the title bunting hangs above the hill and the figures are sized sanely', () => {
  for (const [W, H] of SIZES) {
    const L = titleLayout(W, H);
    assert.ok(L.strings.every((s) => s.x0 >= 0 && s.x1 <= W), `${W}x${H} strings`);
    // the pennants of both lines hang above the hill and clear of the corner buttons (Home is 84 px)
    for (const s of L.strings) assert.ok(s.y0 + s.pw * 1.25 < L.hillTop && s.x0 >= 0, `${W}x${H} bunting`);
    assert.ok(L.strings.every((s) => s.x0 > 4), 'no pennant under Home');
    for (const [id, [x, hgt]] of Object.entries(L.figures)) assert.ok(x > 0 && x < 1 && hgt > 0 && hgt < 0.5, `${W}x${H} ${id}`);
  }
});

test('a crowded tray takes the spare width of a tall picture and the picture does not shrink', () => {
  for (const [W, H] of [[1024, 768], [1366, 1024]]) {
    const size = { w: 4, h: 7 };
    const few = puzzleLayout(W, H, NO_INS, size, { pieces: 5 });
    const many = puzzleLayout(W, H, NO_INS, size, { pieces: 10 });
    assert.ok(many.tray.w >= few.tray.w, `${W}x${H} tray`);
    assert.equal(many.cell, few.cell, `${W}x${H} the picture keeps its size`);
    assert.ok(!overlap(many.frame, many.tray) && inside(many.tray, W, H), `${W}x${H} tray apart and inside`);
  }
});

test('a tall picture in portrait and on a phone gets a frame of its own width, centred, with its sheet inside', () => {
  for (const [W, H] of [[768, 1024], [744, 1133], [390, 844]]) {
    const tall = puzzleLayout(W, H, NO_INS, { w: 4, h: 7 }, {});
    const wide = puzzleLayout(W, H, NO_INS, { w: 6, h: 4 }, {});
    assert.ok(tall.frame.w <= wide.frame.w, `${W}x${H}`);
    assert.ok(Math.abs(tall.frame.x + tall.frame.w / 2 - W / 2) <= 2, `${W}x${H} centred`);
    assert.ok(tall.frame.w >= Math.min(400, W - 24), `${W}x${H} wide enough for the title tab`);
    assert.ok(tall.sheet.x >= tall.frame.x && tall.sheet.x + tall.sheet.w <= tall.frame.x + tall.frame.w, `${W}x${H} sheet inside frame`);
    assert.ok(tall.tab.x >= tall.frame.x - 1 && tall.tab.x + tall.tab.w <= tall.frame.x + tall.frame.w + 1, `${W}x${H} tab on the frame`);
  }
});

test('tray pieces stay big enough to grab (px per cell, measured for every cover and mirror picture)', async () => {
  const { deal, lookBox } = await import('../src/games/shape-friends/engine.js');
  // the smallest tray scale which the build reaches; a change which lowers it must say why
  const FLOOR = { '1024x768': 38, '768x1024': 44, '390x844': 24 };
  for (const [W, H] of [[1024, 768], [768, 1024], [390, 844]]) {
    for (const p of puzzleList.filter((q) => q.type !== 'wheel' && q.id !== 'F')) {
      const d = deal(p, 0, new Set());
      const L = puzzleLayout(W, H, NO_INS, boardSize(p), { pieces: d.pieces.length });
      const turn = Number(p.id[0]) >= 2;
      const boxes = d.pieces.map((q) => { const b = lookBox(q.k, q.o); return { w: b.w, h: b.h, m: turn ? Math.max(b.w, b.h) : b.w }; });
      const pk = trayPack(boxes, { w: L.piecesRect.w, h: L.piecesRect.h }, { gap: W < 500 ? 6 : 10, max: L.cell, min: 8 });
      assert.ok(pk.scale >= Math.min(FLOOR[`${W}x${H}`], L.cell), `${p.id} at ${W}x${H}: tray scale ${pk.scale}`);
      // and no two pieces of the tray touch
      for (let i = 0; i < pk.slots.length; i += 1) for (let j = i + 1; j < pk.slots.length; j += 1) assert.ok(!overlap(pk.slots[i], pk.slots[j]), `${p.id} at ${W}x${H}: tray slots ${i} and ${j} touch`);
    }
  }
});
