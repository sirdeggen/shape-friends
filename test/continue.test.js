import test from 'node:test';
import assert from 'node:assert/strict';
import { continueTarget } from '../src/games/shape-friends/scenes/title.js';
import { defaultSave, sanitize, hasSave } from '../src/games/shape-friends/save.js';

test('Continue returns to a puzzle, a rest or a place of the story', () => {
  const d = { ...defaultSave(), beats: ['P'], chapter: 3, where: { scene: 'puzzle', chapter: 3, puzzle: '3.2' } };
  assert.deepEqual(continueTarget(d), ['puzzle', { id: '3.2' }]);
  assert.deepEqual(continueTarget({ ...d, where: { scene: 'rest', chapter: 2, puzzle: null } }), ['rest', { chapter: 2 }]);
  assert.deepEqual(continueTarget({ ...d, where: { scene: 'place', chapter: 2, puzzle: null } }), ['place', { chapter: 2 }]);
});

test('a wall or studio visit never traps her away from the story', () => {
  // she cut one shape in Free play before Begin: Continue still starts the prologue
  const cut = sanitize({ v: 2, where: { scene: 'studio', chapter: 1 }, studio: [{ id: 'a', shapes: [{ poly: [[0, 0], [10, 0], [5, 9]], c: 'lemon', x: 1, y: 1, rot: 0, flip: false, s: 1 }] }] });
  assert.equal(hasSave(cut), true);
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
  const t = continueTarget({ ...defaultSave(), welcomeBack: true });
  assert.equal(t[0], 'story');
  assert.equal(t[1].welcome, true);
});
