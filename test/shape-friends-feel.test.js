import assert from 'node:assert/strict';
import test from 'node:test';
import { pieceSvg } from '../src/games/shape-friends/art.js';
import { layoutScreen, pickAt } from '../src/games/shape-friends/layout.js';
import { levels } from '../src/games/shape-friends/levels.js';
import { LINE_PEOPLE, madeLine, tipLine } from '../src/games/shape-friends/lines.js';
import { createState } from '../src/games/shape-friends/puzzle.js';
import { createTable } from '../src/games/shape-friends/ride.js';
import { createSounds } from '../src/games/shape-friends/sounds.js';

test('a long trip dips under its weight and then rests', () => {
  const table = createTable();
  const from = { x: 120, y: 300 };
  const to = { x: 680, y: 320 };
  let rested = 0;
  assert.equal(table.fly('block', from.x, from.y, to, () => {
    rested += 1;
  }), true);
  let dip = 0;
  for (let i = 0; i < 180 && table.moving(); i += 1) {
    table.step(1000 / 60);
    const at = table.place('block');
    const t = (at.x - from.x) / (to.x - from.x);
    const line = from.y + (to.y - from.y) * Math.min(1, Math.max(0, t));
    dip = Math.max(dip, at.y - line);
  }
  assert.ok(dip > 12, `expected a bow, saw ${dip.toFixed(1)}px`);
  assert.equal(table.moving(), false);
  assert.equal(rested, 1);
  const at = table.place('block');
  assert.ok(Math.hypot(at.x - to.x, at.y - to.y) < 2, `rested at ${at.x.toFixed(1)}, ${at.y.toFixed(1)}`);

  let extra = 0;
  assert.equal(table.fly('block', to.x, to.y, { x: to.x + 0.4, y: to.y }, () => {
    extra += 1;
  }), false);
  assert.equal(extra, 0);
  table.destroy();
});

test('spoken lines are short and come from the family', () => {
  for (const tip of ['drag', 'turn', 'peek', 'other']) {
    const line = tipLine(tip);
    assert.ok(LINE_PEOPLE.includes(line.who), tip);
    assert.ok(line.text.length > 0 && line.text.length < 110, line.text);
  }
  for (const level of levels) {
    const line = madeLine(level);
    assert.ok(LINE_PEOPLE.includes(line.who), level.name);
    assert.ok(line.text.startsWith('The ') && line.text.length < 110, line.text);
  }
});

test('pieces are stained wood, not flat candy', () => {
  const svg = pieceSvg(levels[0].pieces[0], 0);
  assert.match(svg, /#5[Ee]4632/);
  assert.match(svg, /-grain/);
  assert.doesNotMatch(svg, /#ff8ec8|#ffe07a|#c9b0ff/i);
});

test('a near miss just outside a tray cell still picks that piece', () => {
  const wand = levels.find((level) => level.id === 13);
  const layout = layoutScreen(1024, 768, { top: 0, right: 0, bottom: 0, left: 0 }, wand.pieces.length, false);
  const state = createState(wand, () => 0.5);
  const piece = Object.values(state.pieces).find((item) => item.where === 'tray' && item.cell === 0 && item.tray === 'pink');
  const cell = layout.trays.find((tray) => tray.id === 'pink').cells[0];
  const x = cell.x - 10;
  const y = cell.y + cell.h / 2;
  assert.equal(pickAt(layout, wand, state, x, y), piece.id);
  assert.equal(pickAt(layout, wand, state, cell.x - 40, y), null);
});

test('the quiet knocks stay soft', () => {
  const tones = [];
  const sounds = createSounds({ context: () => null, output: () => null, tone: (tone) => tones.push(tone) });
  sounds.seat();
  sounds.warm();
  assert.ok(tones.length >= 4);
  for (const tone of tones) assert.ok(tone.freq > 0 && tone.dur > 0 && tone.gain <= 0.05);
});
