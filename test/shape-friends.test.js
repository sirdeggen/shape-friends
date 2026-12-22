import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COLORS,
  boardSvg,
  faceSvg,
  pictureSvg,
  pieceSvg,
  shapePath,
  thumbSvg,
} from '../src/games/shape-friends/art.js';
import {
  BTN,
  MIN_CELL,
  layoutFor,
  layoutScreen,
  overlaps,
  pickAt,
  toScreen,
  trayScales,
} from '../src/games/shape-friends/layout.js';
import { readFileSync } from 'node:fs';
import { ALIVE, WORLDS, levels, paradeFor } from '../src/games/shape-friends/levels.js';
import { meta } from '../src/games/shape-friends/meta.js';
import { PENTA, createSounds } from '../src/games/shape-friends/sounds.js';
import {
  COLOR_KEYS,
  KINDS,
  canTurn,
  createState,
  drop,
  faceHost,
  hint,
  isComplete,
  levelIssues,
  needsTurn,
  openSlots,
  period,
  pieceDef,
  recordWin,
  sanitizeProgress,
  serializeProgress,
  sideDone,
  startLevel,
  trayCounts,
  turn,
} from '../src/games/shape-friends/puzzle.js';

function rng(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

const IDS = levels.map((level) => level.id);
const byId = (id) => levels.find((level) => level.id === id);

/** Drop a piece at its own slot, then tap until it clicks in. */
function placeHome(level, state, id) {
  const slot = pieceDef(level, id);
  let next = drop(level, state, id, slot.x, slot.y).state;
  let guard = 0;
  while (next.pieces[id].where === 'parked' && guard < 4) {
    next = turn(level, next, id).state;
    guard += 1;
  }
  return next;
}

test('there are 24 pictures in four worlds of six', () => {
  assert.equal(levels.length, 24);
  assert.deepEqual(IDS, Array.from({ length: 24 }, (_, i) => i + 1));
  assert.deepEqual(WORLDS.map((world) => world.id), [1, 2, 3, 4]);
  const outline = { 1: 'color', 2: 'plain', 3: 'plain', 4: 'shadow' };
  for (const level of levels) {
    assert.equal(level.world, Math.ceil(level.id / 6), `level ${level.id}`);
    assert.equal(level.outline, outline[level.world], `level ${level.id}`);
    assert.ok(level.pieces.length <= 10, `level ${level.id}`);
    if (level.world === 1 || level.id <= 9) assert.equal(level.help, 'glow', `level ${level.id}`);
    else if (level.world === 4) assert.equal(level.help, 'hint', `level ${level.id}`);
    else assert.equal(level.help, 'soft', `level ${level.id}`);
  }
  assert.equal(levels[0].pieces.length, 2);
  assert.deepEqual(levels.filter((level) => level.team).map((level) => level.id), [12, 18, 24]);
});

test('every level passes the authoring checks', () => {
  for (const level of levels) assert.deepEqual(levelIssues(level), [], `level ${level.id}`);
});

test('the authoring checks catch broken pictures', () => {
  const bad = {
    id: 99,
    world: 1,
    outline: 'color',
    help: 'glow',
    faces: [{ x: 120, y: 50, s: 20 }],
    pieces: [
      { id: 'a', k: 'blob', x: 50, y: 50, w: 20, h: 20, c: 'pink', r: 0, turn: 0 },
      { id: 'a', k: 'circle', x: 95, y: 50, w: 20, h: 10, c: 'navy', r: 0, turn: 1 },
    ],
  };
  const issues = levelIssues(bad).join('\n');
  assert.match(issues, /duplicate id a/);
  assert.match(issues, /unknown kind blob/);
  assert.match(issues, /unknown colour navy/);
  assert.match(issues, /too small/);
  assert.match(issues, /leaves the picture/);
  assert.match(issues, /turns before world 3/);
  assert.match(issues, /face outside/);
});

test('the authoring checks catch confusing pieces and unfair teams', () => {
  const plain = (world, pieces, extra = {}) => ({ id: 98, world, outline: 'plain', help: 'soft', faces: [], pieces, ...extra });
  const P = (id, k, x, y, w, h, more = {}) => ({ id, k, x, y, w, h, c: 'pink', r: 0, turn: 0, ...more });
  const said = (level) => levelIssues(level).join('\n');
  assert.match(said(plain(2, [P('a', 'circle', 30, 50, 16, 16), P('b', 'circle', 70, 50, 16, 18)])), /a and b are nearly but not exactly the same/);
  assert.match(said(plain(2, [P('a', 'tri', 30, 50, 20, 20), P('b', 'tri', 70, 50, 20, 20, { r: 2 })])), /a and b match but face different ways/);
  assert.equal(said(plain(3, [P('a', 'tri', 30, 50, 20, 20), P('b', 'tri', 70, 50, 20, 20, { r: 2 })])), '');
  const turny = said(plain(3, [
    P('star', 'star', 20, 20, 20, 20, { turn: 1 }),
    P('square', 'rect', 50, 20, 20, 20, { turn: 1 }),
    P('stick', 'rect', 80, 30, 14, 40, { turn: 2 }),
    P('egg', 'circle', 30, 70, 30, 34),
    P('ball', 'circle', 70, 70, 30, 30),
  ]));
  assert.match(turny, /star is a star and cannot turn/);
  assert.match(turny, /square turn does nothing/);
  assert.match(turny, /stick turn does nothing/);
  assert.match(turny, /egg looks almost the same turned/);
  assert.doesNotMatch(turny, /ball/);
  assert.doesNotMatch(said(plain(2, [P('egg', 'circle', 30, 70, 30, 34), P('ball', 'circle', 70, 70, 20, 20)])), /egg/);
  const many = Array.from({ length: 11 }, (_, i) => P(`p${i}`, 'circle', 8 + i * 8, 50, 14, 14 + i * 3));
  assert.match(said(plain(2, many)), /too many pieces/);
  assert.match(said(plain(2, [P('a', 'circle', 30, 50, 20, 20, { side: 'pink' }), P('b', 'rect', 70, 50, 20, 30)])), /a has a side on a solo level/);
  const side = (id, tray, x) => P(id, 'circle', x, 50, 14, 14 + x / 5, { side: tray });
  const lopsided = said(plain(2, [
    side('a', 'pink', 10), side('b', 'pink', 25), side('c', 'pink', 40), side('d', 'pink', 55), side('e', 'pink', 70),
    side('f', 'purple', 85), P('g', 'rect', 50, 85, 20, 14),
  ], { team: true }));
  assert.match(lopsided, /g needs a side/);
  assert.match(lopsided, /team sides need 3 to 6 pieces each/);
  assert.match(lopsided, /team sides are uneven/);
  assert.match(said(plain(2, [P('a', 'circle', 50, 50, 20, 20)])), /needs at least two pieces/);
  const odd = said(plain(2, [P('a', 'circle', 30, 50, 20, 20), P('b', 'rect', 70, 50, 20, 30)], { outline: 'ink', help: 'shout' }));
  assert.match(odd, /unknown outline ink/);
  assert.match(odd, /unknown help shout/);
});

test('no picture starts finished, and every piece dropped on its own spot finishes it', () => {
  for (const level of levels) {
    let state = createState(level, rng(level.id));
    assert.equal(isComplete(level, state), false, `level ${level.id}`);
    for (const p of level.pieces) state = placeHome(level, state, p.id);
    assert.ok(isComplete(level, state), `level ${level.id}`);
  }
});

test('following the sparkle hint always finishes a picture', () => {
  for (const level of levels) {
    for (const seed of [1, 7, 42]) {
      let state = createState(level, rng(seed * level.id));
      let taps = 0;
      let steps = 0;
      while (!isComplete(level, state) && steps < 60) {
        const h = hint(level, state);
        assert.ok(h, `level ${level.id} hint gave up`);
        const slot = pieceDef(level, h.slot);
        if (state.pieces[h.piece].where === 'parked') {
          state = turn(level, state, h.piece).state;
          taps += 1;
        } else {
          const result = drop(level, state, h.piece, slot.x + 2, slot.y - 2);
          assert.equal(result.result, h.turns ? 'parked' : 'placed', `level ${level.id} ${h.piece}`);
          state = result.state;
        }
        steps += 1;
      }
      assert.ok(isComplete(level, state), `level ${level.id} never finished`);
      const needed = level.pieces.reduce((sum, p) => sum + (p.turn % period(p)), 0);
      assert.equal(taps, needed, `level ${level.id} taps`);
      assert.equal(hint(level, state), null);
    }
  }
});

test('a drop far from any spot floats home and changes nothing', () => {
  for (const level of levels) {
    const state = createState(level, rng(3));
    for (const p of level.pieces) {
      const result = drop(level, state, p.id, -60, 160);
      assert.equal(result.result, 'home');
      assert.deepEqual(result.state.filled, {});
      assert.equal(result.state.pieces[p.id].where, 'tray');
      assert.equal(result.state.pieces[p.id].rot, state.pieces[p.id].rot);
    }
  }
});

test('identical twins can take each other\'s spot', () => {
  const bunny = byId(7);
  const result = drop(bunny, createState(bunny, rng(1)), 'earL', 60, 18);
  assert.equal(result.result, 'placed');
  assert.equal(result.slot, 'earR');
  const train = byId(23);
  let state = createState(train, rng(2));
  state = drop(train, state, 'wheelC', 28, 78).state;
  state = drop(train, state, 'wheelA', 50, 78).state;
  state = drop(train, state, 'wheelB', 74, 78).state;
  assert.equal(state.filled.wheelA, 'wheelC');
  assert.equal(state.filled.wheelB, 'wheelA');
  assert.equal(state.filled.wheelC, 'wheelB');
});

test('colour pictures keep colours apart', () => {
  const caterpillar = byId(3);
  const state = createState(caterpillar, rng(1));
  assert.equal(drop(caterpillar, state, 'c', 22, 62).result, 'home');
  assert.equal(drop(caterpillar, state, 'a', 22, 62).result, 'placed');
  assert.deepEqual(openSlots(caterpillar, state, 'c').map((slot) => slot.id), ['c']);
});

test('a turned piece parks on its spot and one tap clicks it in', () => {
  const wand = byId(13);
  let state = createState(wand, rng(1));
  assert.equal(needsTurn(wand, state, 'stick'), true);
  const parked = drop(wand, state, 'stick', 50, 72);
  assert.equal(parked.result, 'parked');
  state = parked.state;
  assert.equal(needsTurn(wand, state, 'stick'), true);
  const tapped = turn(wand, state, 'stick');
  assert.equal(tapped.result, 'placed');
  assert.equal(tapped.state.filled.stick, 'stick');
  assert.equal(needsTurn(wand, tapped.state, 'stick'), false);
});

test('stars, clouds, round circles and early worlds never turn', () => {
  const wand = byId(13);
  const state = createState(wand, rng(1));
  const star = turn(wand, state, 'star');
  assert.equal(star.result, 'wiggle');
  assert.equal(star.state, state);
  const train = byId(23);
  const trainState = createState(train, rng(1));
  assert.equal(turn(train, trainState, 'wheelA').result, 'wiggle');
  assert.equal(turn(train, trainState, 'smoke').result, 'wiggle');
  const owl = byId(8);
  const owlState = createState(owl, rng(1));
  assert.equal(turn(owl, owlState, 'wingL').result, 'wiggle');
  assert.equal(canTurn(owl, pieceDef(owl, 'wingL')), false);
  assert.equal(canTurn(wand, pieceDef(wand, 'stick')), true);
});

test('turning a tray piece round and round comes back to where it began', () => {
  const unicorn = byId(16);
  let state = createState(unicorn, rng(1));
  const start = state.pieces.horn.rot;
  for (let i = 0; i < 4; i += 1) {
    const result = turn(unicorn, state, 'horn');
    assert.equal(result.result, 'turned');
    state = result.state;
  }
  assert.equal(state.pieces.horn.rot, start);
  assert.equal(state.pieces.horn.where, 'tray');
});

test('a twin clicking into a spot sends the piece parked there home', () => {
  const teddy = byId(22);
  let state = createState(teddy, rng(1));
  state = drop(teddy, state, 'armL', 76, 58).state;
  assert.equal(state.pieces.armL.where, 'parked');
  assert.equal(state.pieces.armL.slot, 'armR');
  state = turn(teddy, state, 'armR').state;
  const result = drop(teddy, state, 'armR', 76, 58);
  assert.equal(result.result, 'placed');
  assert.deepEqual(result.evicted, ['armL']);
  assert.equal(result.state.pieces.armL.where, 'tray');
});

test('only one piece waits on a spot at a time', () => {
  const teddy = byId(22);
  let state = createState(teddy, rng(1));
  state = drop(teddy, state, 'armL', 24, 58).state;
  assert.equal(state.pieces.armL.where, 'parked');
  const second = drop(teddy, state, 'armR', 24, 58);
  assert.notEqual(second.slot, 'armL');
});

test('trays are dealt fairly and team pieces go to their own side', () => {
  for (const level of levels) {
    const state = createState(level, rng(level.id));
    const counts = trayCounts(state);
    assert.ok(Math.abs(counts.pink - counts.purple) <= 1, `level ${level.id}`);
    for (const tray of ['pink', 'purple']) {
      const cells = Object.values(state.pieces).filter((piece) => piece.tray === tray).map((piece) => piece.cell);
      assert.deepEqual([...cells].sort((a, b) => a - b), cells.map((_, i) => i), `level ${level.id} ${tray}`);
    }
    if (level.team) {
      for (const p of level.pieces) assert.equal(state.pieces[p.id].tray, p.side, `level ${level.id} ${p.id}`);
    }
  }
  const a = JSON.stringify(createState(byId(23), rng(9)));
  const b = JSON.stringify(createState(byId(23), rng(9)));
  assert.equal(a, b);
});

test('a team side cheers once all of its own pieces are in', () => {
  const trees = byId(12);
  let state = createState(trees, rng(1));
  for (const p of trees.pieces.filter((item) => item.side === 'pink')) state = placeHome(trees, state, p.id);
  assert.equal(sideDone(trees, state, 'pink'), true);
  assert.equal(sideDone(trees, state, 'purple'), false);
});

test('every face sits on a piece', () => {
  for (const level of levels) {
    for (const face of level.faces) assert.ok(faceHost(level, face), `level ${level.id}`);
  }
});

const VIEWS = [
  [1024, 768], [768, 1024], [1366, 1024], [1024, 1366], [1133, 744], [744, 1133],
  [1180, 820], [820, 1180], [1080, 810], [810, 1080],
];
const SAFES = [
  { top: 0, right: 0, bottom: 0, left: 0 },
  { top: 24, right: 0, bottom: 20, left: 0 },
];

test('the screen layout fits every iPad with big targets and no overlaps', () => {
  for (const [vw, vh] of VIEWS) {
    for (const safe of SAFES) {
      for (let count = 2; count <= 10; count += 1) {
        for (const card of [false, true]) {
          const where = `${vw}x${vh} top ${safe.top} n ${count} card ${card}`;
          const layout = layoutScreen(vw, vh, safe, count, card);
          const rects = [layout.board, ...layout.trays, ...Object.values(layout.buttons)];
          if (card) rects.push(layout.card);
          for (const rect of rects) {
            assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.w <= vw + 0.5 && rect.y + rect.h <= vh + 0.5, where);
          }
          for (let i = 0; i < rects.length; i += 1) {
            for (let j = i + 1; j < rects.length; j += 1) assert.ok(!overlaps(rects[i], rects[j]), `${where} ${i}-${j}`);
          }
          const cells = layout.trays.flatMap((tray) => tray.cells);
          assert.equal(cells.length, 2 * Math.ceil(count / 2));
          for (const cell of cells) assert.ok(Math.min(cell.w, cell.h) >= 88, `${where} cell`);
          assert.ok(14 * layout.unit >= 80, `${where} unit`);
          for (const button of Object.values(layout.buttons)) assert.equal(button.w, BTN);
          if (card) assert.ok(layout.card.h >= 80, where);
          const { yay, next, picture } = layout.win;
          for (const rect of [yay, next, picture]) {
            assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.w <= vw && rect.y + rect.h <= vh, `${where} win`);
          }
          assert.ok(!overlaps(yay, picture) && !overlaps(next, picture) && !overlaps(yay, next), `${where} win overlap`);
          assert.ok(!overlaps(yay, layout.buttons.home) && !overlaps(yay, layout.buttons.levels), `${where} yay`);
          assert.ok(picture.w >= layout.board.w * 0.65, `${where} win picture`);
        }
      }
    }
  }
});

test('each picture\'s trays keep big cells inside the tray, and portrait trays pick roomy columns', () => {
  for (const [vw, vh] of VIEWS) {
    for (const safe of SAFES) {
      for (const level of levels) {
        const where = `${vw}x${vh} top ${safe.top} level ${level.id}`;
        const layout = layoutFor(vw, vh, safe, level, level.world === 4);
        const plain = layoutScreen(vw, vh, safe, level.pieces.length, level.world === 4);
        assert.deepEqual(layout.board, plain.board, where);
        if (layout.land) assert.deepEqual(layout.trays, plain.trays, where);
        for (const tray of layout.trays) {
          assert.equal(tray.cells.length, Math.ceil(level.pieces.length / 2), where);
          tray.cells.forEach((cell, i) => {
            assert.ok(Math.min(cell.w, cell.h) >= MIN_CELL, `${where} cell`);
            assert.ok(cell.x >= tray.x - 0.01 && cell.x + cell.w <= tray.x + tray.w + 0.01, `${where} cell x`);
            assert.ok(cell.y >= tray.y - 0.01 && cell.y + cell.h <= tray.y + tray.h + 0.01, `${where} cell y`);
            const inset = { x: cell.x + 0.01, y: cell.y + 0.01, w: cell.w - 0.02, h: cell.h - 0.02 };
            for (const other of tray.cells.slice(i + 1)) assert.ok(!overlaps(inset, other), `${where} cells overlap`);
          });
        }
      }
    }
  }
  const rainbow = byId(9);
  const layout = layoutFor(768, 1024, SAFES[0], rainbow);
  const inner = pieceDef(rainbow, 'inner');
  assert.ok(Math.min(inner.w, inner.h) * trayScales(layout, rainbow).inner >= 40, 'the small arch is easy to see');
  const tall = layout.trays[0];
  assert.ok(tall.cells[2].x > tall.cells[0].x, 'a short last row sits in the middle');
});

test('pieces fit their tray cells and a bigger piece of a kind always looks bigger', () => {
  for (const [vw, vh] of VIEWS) {
    for (const safe of SAFES) {
      for (const level of levels) {
        const layout = layoutFor(vw, vh, safe, level, level.world === 4);
        const scales = trayScales(layout, level);
        const cells = layout.trays.flatMap((tray) => tray.cells);
        const cellW = Math.min(...cells.map((cell) => cell.w));
        const cellH = Math.min(...cells.map((cell) => cell.h));
        for (const p of level.pieces) {
          const k = scales[p.id];
          const where = `${vw}x${vh} level ${level.id} ${p.id}`;
          assert.ok(k > 0 && k <= layout.unit + 1e-9, where);
          const turns = canTurn(level, p);
          const w = turns ? Math.max(p.w, p.h) : p.r % 2 ? p.h : p.w;
          const h = turns ? Math.max(p.w, p.h) : p.r % 2 ? p.w : p.h;
          assert.ok(w * k <= cellW - 12 && h * k <= cellH - 12, where);
          assert.ok(Math.max(p.w, p.h) * k >= 24, `${where} is too tiny to see`);
          for (const q of level.pieces) {
            if (q.k !== p.k || Math.max(q.w, q.h) <= Math.max(p.w, p.h)) continue;
            assert.ok(Math.max(q.w, q.h) * scales[q.id] >= Math.max(p.w, p.h) * k, `${where} vs ${q.id}`);
          }
        }
      }
    }
  }
});

test('a finger picks the piece in the tray cell under it, or a parked piece', () => {
  const wand = byId(13);
  const layout = layoutScreen(1024, 768, SAFES[0], wand.pieces.length, false);
  let state = createState(wand, rng(5));
  for (const piece of Object.values(state.pieces)) {
    const cell = layout.trays.find((tray) => tray.id === piece.tray).cells[piece.cell];
    assert.equal(pickAt(layout, wand, state, cell.x + 4, cell.y + cell.h - 4), piece.id);
    assert.equal(pickAt(layout, wand, state, cell.x + 4, cell.y + 4, new Set([piece.id])), null);
  }
  assert.equal(pickAt(layout, wand, state, layout.board.x + 10, layout.board.y + 10), null);
  state = drop(wand, state, 'stick', 50, 72).state;
  const spot = toScreen(layout, 50, 72);
  assert.equal(pickAt(layout, wand, state, spot.x + 30, spot.y), 'stick');
});

test('saved progress is sanitized and clamped', () => {
  const clean = sanitizeProgress('nope', IDS);
  assert.equal(clean.unlocked, 1);
  assert.equal(clean.done.size, 0);
  assert.equal(clean.tips.size, 0);
  const junk = sanitizeProgress({ unlocked: 50, done: [3, 99, 'x', null, 3], tips: ['drag', 'fly', 7] }, IDS);
  assert.equal(junk.unlocked, 24);
  assert.deepEqual([...junk.done], [3]);
  assert.deepEqual([...junk.tips], ['drag']);
  const behind = sanitizeProgress({ unlocked: 2, done: [1, 2, 3, 4] }, IDS);
  assert.equal(behind.unlocked, 5);
  assert.equal(sanitizeProgress({ unlocked: -4 }, IDS).unlocked, 1);
  assert.equal(sanitizeProgress({ unlocked: 'many' }, IDS).unlocked, 1);
  assert.equal(sanitizeProgress([1, 2], IDS).unlocked, 1);
  assert.equal(sanitizeProgress(null, IDS).unlocked, 1);
  const round = sanitizeProgress(JSON.parse(JSON.stringify(serializeProgress(behind))), IDS);
  assert.deepEqual([...round.done], [1, 2, 3, 4]);
  assert.equal(serializeProgress(behind).v, 1);
});

test('play starts at the first unfinished picture, or the picker when all are done', () => {
  assert.equal(startLevel(sanitizeProgress({}, IDS), IDS), 1);
  assert.equal(startLevel(sanitizeProgress({ done: [1, 2, 4] }, IDS), IDS), 3);
  assert.equal(startLevel(sanitizeProgress({ done: IDS }, IDS), IDS), null);
  let progress = sanitizeProgress({}, IDS);
  const first = recordWin(progress, 1, IDS);
  assert.equal(first.first, true);
  assert.equal(first.progress.unlocked, 2);
  progress = first.progress;
  assert.equal(recordWin(progress, 1, IDS).first, false);
  assert.equal(recordWin(sanitizeProgress({ unlocked: 24 }, IDS), 24, IDS).progress.unlocked, 24);
});

test('worlds end with a parade of their friends, and the last one with everyone', () => {
  assert.deepEqual(paradeFor(6), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(paradeFor(12), [7, 8, 9, 10, 11, 12]);
  assert.deepEqual(paradeFor(18), [13, 14, 15, 16, 17, 18]);
  assert.equal(paradeFor(24).length, 24);
  assert.deepEqual(paradeFor(5), []);
});

test('artwork is clean for every shape and picture', () => {
  for (const key of COLOR_KEYS) assert.ok(COLORS[key], key);
  for (const kind of KINDS) {
    const d = shapePath(kind, 30, 20);
    assert.doesNotMatch(d, /NaN|undefined|Infinity/, kind);
    const svg = pieceSvg({ k: kind, w: 30, h: 20, c: 'pink', r: 0 }, 1);
    assert.match(svg, /^<svg/);
    assert.doesNotMatch(svg, /NaN|undefined/);
  }
  for (const level of levels) {
    const state = createState(level, rng(level.id));
    let half = state;
    for (const p of level.pieces.slice(0, Math.ceil(level.pieces.length / 2))) half = placeHome(level, half, p.id);
    for (const svg of [boardSvg(level, state), boardSvg(level, half), pictureSvg(level, half.filled), thumbSvg(level)]) {
      assert.match(svg, /^<svg/);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/, `level ${level.id}`);
      assert.doesNotMatch(svg, /bluey|gabby|disney|hello kitty|pokemon|peppa/i);
    }
    if (level.outline === 'shadow') assert.match(boardSvg(level, state), /sf-shadow/);
    else assert.match(boardSvg(level, state), /data-slot=/);
  }
  assert.match(faceSvg({ x: 50, y: 50, s: 20 }, { live: true }), /sf-eyes/);
  assert.match(faceSvg({ x: 50, y: 50, s: 20 }, { sleep: true }), /is-sleep/);
  assert.equal(meta.id, 'shape-friends');
  assert.match(meta.icon, /viewBox="0 0 160 150"/);
});

test('a swapped twin keeps its own colour in the finished picture', () => {
  const castle = byId(18);
  let state = createState(castle, rng(1));
  state = drop(castle, state, 'towerL', 78, 66).state;
  state = drop(castle, state, 'towerR', 22, 66).state;
  assert.equal(state.filled.towerR, 'towerL');
  const svg = pictureSvg(castle, state.filled);
  const [pink] = COLORS.pink;
  const [lilac] = COLORS.lilac;
  const right = svg.indexOf('translate(78 66)');
  const left = svg.indexOf('translate(22 66)');
  assert.ok(svg.indexOf(pink, right) < svg.indexOf(lilac, right));
  assert.ok(svg.indexOf(lilac, left) < svg.indexOf(pink, left));
});

test('every friend comes alive with an animation the stylesheet knows', () => {
  const css = readFileSync(new URL('../src/games/shape-friends/game.css', import.meta.url), 'utf8');
  for (const name of ALIVE) assert.match(css, new RegExp(`\\.sf-alive-${name}\\b`), name);
  for (const level of levels) assert.ok(ALIVE.includes(level.alive), `level ${level.id} ${level.alive}`);
});

function fakeMix() {
  const made = [];
  const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {}, value: 0 });
  const node = (kind) => {
    const n = { kind, frequency: param(), gain: param(), type: '', buffer: null, to: [] };
    n.connect = (other) => n.to.push(other);
    n.start = () => {};
    n.stop = () => {};
    made.push(n);
    return n;
  };
  const out = { kind: 'shared-output' };
  const ctx = {
    currentTime: 0,
    sampleRate: 8000,
    createOscillator: () => node('osc'),
    createGain: () => node('gain'),
    createBiquadFilter: () => node('filter'),
    createBufferSource: () => node('source'),
    createBuffer: (channels, length) => ({ getChannelData: () => new Float32Array(length) }),
  };
  return { made, out, ctx };
}

test('sounds stay silent before audio is unlocked and never make their own context', () => {
  const tones = [];
  const sounds = createSounds({ context: () => null, output: () => null, tone: (t) => tones.push(t) });
  assert.doesNotThrow(() => {
    sounds.snap(3);
    sounds.tune([0, 1, 2]);
    sounds.lift();
    sounds.home();
    sounds.park();
    sounds.turn();
    sounds.wiggle();
    sounds.giggle();
    sounds.seat();
    sounds.warm();
  });
  assert.ok(tones.length > 0);
  for (const t of tones) assert.ok(t.freq > 0 && t.dur > 0 && t.gain <= 0.05);
  assert.equal(PENTA.length, 10);
});

test('bell notes are wired into the shared mix', () => {
  const { made, out, ctx } = fakeMix();
  const sounds = createSounds({ context: () => ctx, output: () => out, tone() {} });
  sounds.snap(0);
  sounds.snap(42);
  const gains = made.filter((n) => n.kind === 'gain');
  assert.ok(gains.length >= 6);
  for (const gain of gains) assert.deepEqual(gain.to, [out]);
  for (const osc of made.filter((n) => n.kind === 'osc')) assert.equal(osc.to.length, 1);
});
