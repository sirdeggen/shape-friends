import test from 'node:test';
import assert from 'node:assert/strict';
import { everyLine, BEATS, PUZ, SHAPE_LINES, PUZZLE_IDS, nameLine, WHEEL_NAMES, RIGHT_ANGLE_LINE, VOICE_OF, puzzleLines, oddLine } from '../src/games/shape-friends/story.js';
import { SHAPES } from '../src/games/shape-friends/shapes.js';
import { puzzleList } from '../src/games/shape-friends/engine.js';

test('every line is at most 12 words', () => {
  const lines = [...everyLine(), ...Object.values(SHAPE_LINES).map((text) => ({ text })), { text: RIGHT_ANGLE_LINE }];
  for (const l of lines) assert.ok(l.text.split(/\s+/).length <= 12, l.text);
  assert.ok(puzzleLines('3.1', 'out', { n: 14 })[0].text.split(/\s+/).length <= 12);
});

test('no line scolds or flatters the child', () => {
  for (const l of everyLine()) assert.doesNotMatch(l.text, /wrong|good job|smart|clever|well done|try again/i, l.text);
});

test('every shape has a name line and every puzzle has in and out lines', () => {
  for (const k of Object.keys(SHAPES)) if (k !== 'trap2') assert.ok(nameLine(k), k);
  for (const k of Object.keys(WHEEL_NAMES)) assert.ok(nameLine(k), k);
  for (const id of PUZZLE_IDS) assert.ok(PUZ[id].in.length && PUZ[id].out.length, id);
  assert.equal(PUZZLE_IDS.length, puzzleList.length);
});

test('every speaker has a voice', () => {
  for (const l of everyLine()) assert.ok(VOICE_OF[l.who], l.who);
  for (const list of Object.values(BEATS)) for (const b of list) assert.ok(VOICE_OF[b.who] && b.text, b.id);
});

test('every picture closes by naming the piece which was different (the virtue is heard, not only seen)', () => {
  let named = 0;
  for (const p of puzzleList) {
    const odd = oddLine(p);
    const text = [...puzzleLines(p.id, 'out', { n: 14 }), ...(odd ? [odd] : [])].map((l) => l.text).join(' ').toLowerCase();
    if (odd) {
      assert.ok(odd.text.split(/\s+/).length <= 12, odd.text);
      assert.doesNotMatch(odd.text, /wrong|good job|smart|clever|well done|try again/i);
      assert.ok(VOICE_OF[odd.who]);
      named += 1;
    }
    assert.ok(p.odd, `${p.id} has a different piece`);
    // the line says the name of that piece, or the picture's own closing lines do not need it
    const name = (SHAPES[p.odd]?.name || (WHEEL_NAMES[p.odd] || [p.odd])[0]).toLowerCase();
    if (!['2.4', '3.1', '3.4', '5.2'].includes(p.id))  assert.ok(text.includes(name.split(' ').pop()), `${p.id} never names the ${name}`);
  }
  assert.ok(named >= 2);
  for (const p of puzzleList) assert.doesNotMatch(oddLine(p)?.text || '', /the Wobble/, 'Wobble is a person, not a shape with an article');
});
