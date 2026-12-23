import test from 'node:test';
import assert from 'node:assert/strict';
import { continueTarget } from '../src/games/shape-friends/scenes/title.js';
import { defaultSave, sanitize, hasSave } from '../src/games/shape-friends/save.js';

test('Continue returns to a puzzle, a rest or a place of the story', () => {
  const d = { ...defaultSave(), beats: ['P', 'c2', 'c3'], choices: { c2: 1, c4: 0 }, chapter: 3, where: { scene: 'puzzle', chapter: 3, puzzle: '3.2' } };
  assert.deepEqual(continueTarget(d), ['puzzle', { id: '3.2' }]);
  assert.deepEqual(continueTarget({ ...d, where: { scene: 'rest', chapter: 2, puzzle: null } }), ['rest', { chapter: 2 }]);
  assert.deepEqual(continueTarget({ ...d, where: { scene: 'place', chapter: 2, puzzle: null } }), ['place', { chapter: 2 }]);
});

test('a wall or studio visit never traps her away from the story', () => {
  // she cut one shape in Free play before Begin: Continue still starts the prologue
  const cut = sanitize({ v: 2, where: { scene: 'studio', chapter: 1 }, studio: [{ id: 'a', shapes: [{ poly: [[0, 0], [10, 0], [5, 9]], c: 'lemon', x: 1, y: 1, rot: 0, flip: false, s: 1 }] }] });
  assert.equal(hasSave(cut), false); // the title shows Begin, and her sheets stay
  const t = continueTarget(cut);
  assert.equal(t[0], 'story');
  assert.equal(t[1].key, 'P');
  // after the prologue with nothing solved yet, a wall visit leads back to the place, not the wall
  const afterP = { ...defaultSave(), beats: ['P'], where: { scene: 'wall', chapter: 1, puzzle: null } };
  assert.deepEqual(continueTarget(afterP), ['place', { chapter: 1 }]);
  assert.deepEqual(continueTarget({ ...afterP, where: { scene: 'studio', chapter: 1, puzzle: null } }), ['place', { chapter: 1 }]);
});

test('after the finale Continue shows the wall, and a v1 save welcomes her back through the prologue', () => {
  assert.deepEqual(continueTarget({ ...defaultSave(), beats: ['P'], finale: true, chapter: 5 }), ['wall', {}]);
  // even if the last place she stood in was the rest scene of chapter 5
  assert.deepEqual(continueTarget({ ...defaultSave(), beats: ['P'], finale: true, chapter: 5, where: { scene: 'rest', chapter: 5, puzzle: null } }), ['wall', {}]);
  const t = continueTarget({ ...defaultSave(), welcomeBack: true });
  assert.equal(t[0], 'story');
  assert.equal(t[1].welcome, true);
});

test('a reload during the arrival beats or the choice does not skip them', () => {
  const d = { ...defaultSave(), beats: ['P'], chapter: 2, where: { scene: 'place', chapter: 2, puzzle: null } };
  // the beats were never finished: they play again, then the choice, then the place
  assert.deepEqual(continueTarget(d), ['story', { key: 'c2', then: ['choice', { key: 'c2' }] }]);
  // the beats were seen but the choice was not made
  const t = continueTarget({ ...d, beats: ['P', 'c2'] });
  assert.equal(t[0], 'choice');
  assert.deepEqual(t[1].then, ['place', { chapter: 2 }]);
  // once chosen, Continue is the place
  assert.deepEqual(continueTarget({ ...d, beats: ['P', 'c2'], choices: { c2: 2, c4: 0 } }), ['place', { chapter: 2 }]);
  // later chapters only replay their own beats
  assert.deepEqual(continueTarget({ ...d, chapter: 3, beats: ['P', 'c2'], choices: { c2: 1, c4: 0 }, where: { scene: 'place', chapter: 3, puzzle: null } }), ['story', { key: 'c3', then: ['place', { chapter: 3 }] }]);
});

test('a chapter with all four pictures solved opens at its rest scene, not four solved sheets', () => {
  const solved = Object.fromEntries(['1.1', '1.2', '1.3', '1.4'].map((q) => [q, { p: [], ways: 1 }]));
  const d = { ...defaultSave(), beats: ['P'], chapter: 1, solved, where: { scene: 'place', chapter: 1, puzzle: null } };
  assert.deepEqual(continueTarget(d), ['rest', { chapter: 1 }]);
  // three of four: still the table
  const three = { ...d, solved: { '1.1': solved['1.1'], '1.2': solved['1.2'], '1.3': solved['1.3'] } };
  assert.deepEqual(continueTarget(three), ['place', { chapter: 1 }]);
});
