import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/games/shape-friends/engine.js';

const P = (id) => E.byId.get(id);

test('a piece dropped in the hole is flat; overlapping the white paper is proud', () => {
  const p = P('1.1');
  const st = E.deal(p, 0);
  const trap = st.pieces.find((q) => q.k === 'trap');
  assert.equal(E.dropCover(p, st, trap.uid, 0, 1), 'flat');
  assert.equal(E.placedCount(st), 1);
  const sq = st.pieces.find((q) => q.k === 'sq');
  assert.equal(E.dropCover(p, st, sq.uid, 0, 1), 'proud');
  assert.equal(E.placedCount(st), 1);
  assert.equal(sq.proud, true);
});

test('a piece far from the board rests on the table', () => {
  const p = P('1.1');
  const st = E.deal(p, 0);
  const a = st.pieces[0];
  assert.equal(E.dropCover(p, st, a.uid, 12, 2, { tx: 0.8, ty: 0.5 }), 'table');
  assert.equal(a.at, 'table');
  assert.equal(a.tx, 0.8);
});

test('turn and flip are exact and re-test a piece in place', () => {
  const p = P('2.3');
  const st = E.deal(p, 0);
  const a = st.pieces[0];
  const o = a.o;
  E.rotatePiece(st, a.uid, 'turn');
  E.rotatePiece(st, a.uid, 'turn');
  E.rotatePiece(st, a.uid, 'turn');
  E.rotatePiece(st, a.uid, 'turn');
  assert.equal(a.o, o);
  E.rotatePiece(st, a.uid, 'flip');
  E.rotatePiece(st, a.uid, 'flip');
  assert.equal(a.o, o);
});

test('undo reverses the last move and keeps at most 30', () => {
  const p = P('1.2');
  const st = E.deal(p, 0);
  const a = st.pieces[0];
  E.dropCover(p, st, a.uid, 20, 20, { tx: 0.5, ty: 0.5 });
  assert.equal(a.at, 'table');
  assert.ok(E.undo(st));
  assert.equal(st.pieces[0].at, 'tray');
  for (let i = 0; i < 40; i += 1) E.rotatePiece(st, a.uid, 'turn');
  assert.equal(st.undo.length, 30);
  assert.equal(E.undo({ pieces: [], undo: [] }), false);
});

test('every puzzle completes by following nextStep from an empty tray', () => {
  for (const p of E.puzzleList) {
    const st = E.deal(p, 0);
    let n = 0;
    while (!E.isComplete(p, st) && n < p.solution.length + 3) {
      const s = E.nextStep(p, st);
      assert.ok(s, `${p.id} step ${n}`);
      const pc = st.pieces.find((q) => q.uid === s.uid);
      if (s.type === 'place') {
        if (p.type === 'wheel') E.dropWheel(p, st, s.uid, (s.start + pc.len / 2) * 30, pc.ring === 'in' ? 0.3 : 0.8);
        else { pc.o = s.o; assert.equal(E.dropCover(p, st, s.uid, s.x, s.y), 'flat', p.id); }
      } else E.toTray(st, s.uid);
      n += 1;
    }
    assert.ok(E.isComplete(p, st), p.id);
    assert.ok(n <= p.solution.length + 2, `${p.id} took ${n}`);
  }
});

test('hints recover from a wrong flat piece by lifting it', () => {
  for (const id of ['1.2', '2.2', '3.2', '3.4', '5.4']) {
    const p = P(id);
    const st = E.deal(p, 0);
    // put the first piece flat in the first place it fits that is not part of the stored solution
    const a = st.pieces[0];
    const sol = p.solution.find((s) => s[0] === a.k);
    let placed = false;
    for (let o = 0; o < 8 && !placed; o += 1) {
      for (let dy = 0; dy < 8 && !placed; dy += 1) for (let dx = 0; dx < 8 && !placed; dx += 1) {
        a.o = o;
        if (sol && o === sol[1] && dx === sol[2] && dy === sol[3]) continue;
        if (E.dropCover(p, st, a.uid, dx, dy) === 'flat') placed = true;
        else a.at = 'tray';
      }
    }
    assert.ok(placed, id);
    let n = 0;
    while (!E.isComplete(p, st) && n < p.solution.length + 4) {
      const s = E.nextStep(p, st);
      assert.ok(s, id);
      const pc = st.pieces.find((q) => q.uid === s.uid);
      if (s.type === 'place') { pc.o = s.o; E.dropCover(p, st, s.uid, s.x, s.y); } else E.toTray(st, s.uid);
      n += 1;
    }
    assert.ok(E.isComplete(p, st), id);
    assert.ok(n <= p.solution.length + 3, `${id} took ${n}`);
  }
});

test('random drops never overlap flat pieces and never cover chips off the board', () => {
  const p = P('3.1');
  const st = E.deal(p, 0);
  const board = E.boardChips(p);
  let seed = 7;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 200; i += 1) {
    const a = st.pieces[Math.floor(r() * st.pieces.length)];
    if (r() < 0.3) E.rotatePiece(st, a.uid, 'turn');
    E.dropCover(p, st, a.uid, Math.floor(r() * 9) - 2, Math.floor(r() * 7) - 1);
    const flat = E.flatPieces(st);
    const total = flat.reduce((n, q) => n + E.chipsAt(q.k, q.o, q.x, q.y).length, 0);
    const covered = E.coveredBy(st);
    assert.equal(covered.size, total);
    for (const c of covered) assert.ok(board.has(c));
  }
});

test('decoys may be left over and the picture is still complete', () => {
  const p = P('5.4');
  const st = E.deal(p, 0);
  assert.equal(st.pieces.length, 10);
  for (const s of p.solution) {
    const pc = st.pieces.find((q) => q.k === s[0] && q.at === 'tray');
    pc.o = s[1];
    E.dropCover(p, st, pc.uid, s[2], s[3]);
  }
  assert.ok(E.isComplete(p, st));
  assert.equal(st.pieces.filter((q) => q.at === 'tray').length, 2);
});

test('wheel drops snap to sectors and rings', () => {
  const p = P('4.4');
  const st = E.deal(p, 0);
  const q = st.pieces.find((x) => x.k === 'innerFive');
  assert.equal(E.dropWheel(p, st, q.uid, 6 * 30 + 75, 0.3), 'flat');
  assert.equal(q.start, 6);
  const t = st.pieces.find((x) => x.k === 'outerThird');
  assert.equal(E.dropWheel(p, st, t.uid, 6 * 30 + 60, 0.3), 'proud');
  assert.equal(E.dropWheel(p, st, t.uid, 6 * 30 + 60, 0.85), 'flat');
  assert.equal(E.dropWheel(p, st, t.uid, 90, 3, { tx: 0.2, ty: 0.2 }), 'table');
});

test('a mid-puzzle state serialises and restores, and a mismatch is refused', () => {
  const p = P('1.3');
  const st = E.deal(p, 2);
  const s = p.solution[0];
  const pc = st.pieces.find((q) => q.k === s[0]);
  pc.o = s[1];
  E.dropCover(p, st, pc.uid, s[2], s[3]);
  const data = JSON.parse(JSON.stringify(E.serialize(st)));
  const back = E.restore(p, data);
  assert.equal(E.placedCount(back), 1);
  assert.deepEqual(back.pieces.map((q) => q.uid), st.pieces.map((q) => q.uid));
  data.pieces.pop();
  assert.equal(E.restore(p, data), null);
  assert.equal(E.restore(P('1.2'), E.serialize(st)), null);
});

test('waiting friends sit at the doorstep and mend into the tray', () => {
  const p = P('2.4');
  const st = E.deal(p, 0, new Set(['wob']));
  assert.equal(st.pieces.find((q) => q.k === 'wob').at, 'doorstep');
  E.mend(st, new Set(['wob']));
  assert.equal(st.pieces.find((q) => q.k === 'wob').at, 'tray');
});

test('the deal is the same for the same seed and differs by attempt', () => {
  const p = P('3.4');
  const a = E.deal(p, 1).pieces.map((q) => q.o).join();
  const b = E.deal(p, 1).pieces.map((q) => q.o).join();
  assert.equal(a, b);
  let differs = false;
  for (let i = 2; i < 8; i += 1) if (E.deal(p, i).pieces.map((q) => q.o).join() !== a) differs = true;
  assert.ok(differs);
});

test('chapter 1 deals pieces already in their solution look', () => {
  for (const id of ['1.1', '1.2', '1.3', '1.4']) {
    const p = P(id);
    const st = E.deal(p, 0);
    for (const q of st.pieces) assert.ok(p.solution.some((s) => s[0] === q.k && s[1] === q.o), `${id} ${q.k}`);
  }
});

test('undo restores the very same piece objects, so a screen never holds a stale piece', () => {
  const p = P('1.2');
  const st = E.deal(p, 0);
  const held = st.pieces.map((q) => q);
  const a = st.pieces.find((q) => q.k === 'tri3');
  const sol = p.solution.find((s) => s[0] === 'tri3');
  a.o = sol[1];
  assert.equal(E.dropCover(p, st, a.uid, sol[2], sol[3]), 'flat');
  assert.equal(a.at, 'board');
  assert.ok(E.undo(st));
  assert.equal(a.at, 'tray');
  assert.equal(a.proud, false);
  held.forEach((q, i) => assert.equal(st.pieces[i], q));
  assert.equal(E.placedCount(st), 0);
  // and the puzzle can still be finished from there
  let n = 0;
  while (!E.isComplete(p, st) && n < 12) {
    const s = E.nextStep(p, st);
    const pc = st.pieces.find((q) => q.uid === s.uid);
    pc.o = s.o;
    E.dropCover(p, st, s.uid, s.x, s.y);
    n += 1;
  }
  assert.ok(E.isComplete(p, st));
});

test('Help points at a piece she can place before it asks for the friend on the doorstep', () => {
  for (const [id, kind] of [['2.4', 'wob'], ['4.2', 'twelfth']]) {
    const p = P(id);
    const st = E.deal(p, 0, new Set([kind]));
    const first = E.nextStep(p, st);
    assert.equal(first.type, 'place', `${id}: Help places a piece first, it does not mend (got ${first.type})`);
    // following Help to the end asks for the friend only when nothing else is left, and the picture completes
    let mends = 0;
    for (let i = 0; i < p.solution.length + 4 && !E.isComplete(p, st); i += 1) {
      const s2 = E.nextStep(p, st);
      assert.ok(s2, `${id} step ${i}`);
      if (s2.type === 'mend') {
        mends += 1;
        assert.ok(E.flatPieces(st).length >= 1, `${id}: pieces were placed before the friend was asked for`);
        E.mend(st, new Set([s2.kind]));
        continue;
      }
      const pc = st.pieces.find((q) => q.uid === s2.uid);
      if (p.type === 'wheel') E.dropWheel(p, st, s2.uid, (s2.start + pc.len / 2) * 30, pc.ring === 'in' ? 0.3 : 0.8);
      else { pc.o = s2.o; E.dropCover(p, st, s2.uid, s2.x, s2.y); }
    }
    assert.equal(mends, 1, `${id}: the friend is asked in once`);
    assert.ok(E.isComplete(p, st), `${id} completes by following Help`);
  }
});
