import test from 'node:test';
import assert from 'node:assert/strict';
import { simplify, polyArea, drawerShapes } from '../src/games/shape-friends/scenes/studio.js';
import { SHAPES } from '../src/games/shape-friends/shapes.js';

test('a loop drawn with a finger keeps its shape when it is simplified, even when it ends where it began', () => {
  const loop = [];
  for (let i = 0; i <= 36; i += 1) {
    const a = (i / 36) * Math.PI * 2;
    loop.push([300 + Math.cos(a) * 80, 250 + Math.sin(a) * 60]);
  }
  loop[36] = loop[0].slice();
  const s = simplify(loop, 5);
  assert.ok(s.length >= 6 && s.length <= 36, `${s.length} points`);
  assert.ok(polyArea(s) > 12000);
});

test('a short scribble is too small to cut', () => {
  const tiny = [[0, 0], [10, 2], [20, 0], [10, -2], [0, 0]];
  assert.ok(polyArea(simplify(tiny, 5)) < 1600);
});

test('the drawer holds every shape of the catalogue, a circle and a half circle', () => {
  const d = drawerShapes();
  assert.equal(d.length, Object.keys(SHAPES).length + 2);
  assert.ok(d.some((x) => x.id === 'circle') && d.some((x) => x.id === 'half'));
  for (const s of d) assert.ok(s.poly.length >= 3 && s.poly.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])), s.id);
});

test('the first sheet starts with a leaf, a circle and a half circle already cut, all inside the sheet', async () => {
  const { starterShapes } = await import('../src/games/shape-friends/scenes/studio.js');
  const s = starterShapes();
  assert.equal(s.length, 3);
  for (const sh of s) {
    assert.ok(polyArea(sh.poly) > 4000, 'a big shape');
    assert.ok(sh.x > 0 && sh.x < 600 && sh.y > 0 && sh.y < 450);
    assert.ok(sh.poly.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])));
  }
});
