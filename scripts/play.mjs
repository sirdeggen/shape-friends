// The gate's play script: real pointer input only. It reads window.__sparkleTest to find the next step, never
// taps Home (Home leaves for the hub), and never waits on speech. Used by qa/gate.mjs:
//   export async function play({ page, shot, reload, assert, tap, drag, viewport, browser })
//   returns { solved, continued, reset }

export async function play({ page, shot, reload, assert, tap, drag }) {
  const state = () => page.evaluate(() => window.__sparkleTest.state());
  const button = (name) => page.evaluate((n) => window.__sparkleTest.button(n), name);
  const next = () => page.evaluate(() => window.__sparkleTest.next());
  const until = async (fn, arg, message, timeout = 12000) => {
    try {
      await page.waitForFunction(fn, arg, { timeout });
    } catch {
      throw new Error(`timed out: ${message}`);
    }
  };
  const tapButton = async (name, timeout = 12000) => {
    await until((n) => !!window.__sparkleTest.button(n), name, `button ${name} to appear`, timeout);
    // a screen ignores new fingers for a moment after it opens (so a double tap cannot press twice)
    await page.waitForTimeout(420);
    const b = await button(name);
    assert(b, `button ${name} is on screen`);
    await tap(b.x, b.y);
  };
  const sceneIs = (scene) => until((s) => window.__sparkleTest.state().scene === s, scene, `scene ${scene}`);

  // 1. the title shows Begin
  assert((await state()).scene === 'title', 'the game starts on the title');
  await tapButton('begin');

  // 2. the prologue: tap Next on each beat
  await sceneIs('story');
  for (let i = 0; i < 14; i += 1) {
    const s = await state();
    if (s.scene !== 'story') break;
    const b = await button('beat-next');
    if (b) await tap(b.x, b.y);
    await page.waitForTimeout(300);
  }

  // 3. the place of chapter 1: choose the first picture
  await sceneIs('place');
  await page.waitForTimeout(900); // the paper wipe has to finish before the picture is taken
  await shot('place');
  await tapButton('sheet:1.1');
  await sceneIs('puzzle');
  await page.waitForTimeout(400);

  const placeOne = async (n) => {
    const before = (await state()).placed;
    // select, then flip and turn as the hook says, then take a fresh reading for the drag
    await tap(n.select.x, n.select.y);
    await page.waitForTimeout(120);
    let cur = n;
    if (n.flip) {
      await tap(n.tools.flip.x, n.tools.flip.y);
      await page.waitForTimeout(380);
    }
    for (let t = 0; t < n.turns; t += 1) {
      await tap(n.tools.turn.x, n.tools.turn.y);
      await page.waitForTimeout(380);
    }
    if (n.flip || n.turns) {
      cur = await next();
      assert(cur, 'a next step after turning');
    }
    await drag(cur.from.x, cur.from.y, cur.to.x, cur.to.y);
    await until(([b]) => { const s = window.__sparkleTest.state(); return s.placed !== b || s.phase === 'won'; }, [before], `a piece to settle (was ${before} placed)`);
    await page.waitForTimeout(220);
  };

  const finishPuzzle = async (id) => {
    for (let i = 0; i < 40; i += 1) {
      const s = await state();
      if (s.phase === 'won') break;
      const n = await next();
      if (!n) break;
      assert(s.puzzle === id, `playing puzzle ${id}, state says ${s.puzzle}`);
      await placeOne(n);
    }
    await until(() => window.__sparkleTest.state().phase === 'won', null, `puzzle ${id} to be won`);
    await shot(`won-${id}`);
  };

  let solved = 0;
  await finishPuzzle('1.1');
  solved += 1;
  await tapButton('next');
  await until(() => window.__sparkleTest.state().puzzle === '1.2', null, 'puzzle 1.2');
  await page.waitForTimeout(500);
  await finishPuzzle('1.2');
  solved += 1;
  await tapButton('next');
  await until(() => window.__sparkleTest.state().puzzle === '1.3', null, 'puzzle 1.3');
  await page.waitForTimeout(500);

  // 6. one piece in 1.3, then a reload: Continue comes back to the same piece
  const n = await next();
  assert(n, 'a first step in 1.3');
  await placeOne(n);
  await shot('midpuzzle');
  const before = await state();
  assert(before.puzzle === '1.3' && before.placed === 1, `one piece placed in 1.3 (placed ${before.placed})`);
  await reload();
  assert((await state()).scene === 'title', 'a reload lands on the title');
  assert(await button('continue'), 'the title shows Continue after a reload');
  await tapButton('continue');
  await until(() => window.__sparkleTest.state().scene === 'puzzle', null, 'Continue to return to the puzzle');
  await page.waitForTimeout(400);
  const back = await state();
  assert(back.puzzle === '1.3' && back.placed === 1, `Continue restores 1.3 with its piece (puzzle ${back.puzzle}, placed ${back.placed})`);
  const continued = true;

  // 7. New game asks once, then starts clean
  await reload();
  await tapButton('new');
  await until(() => !!window.__sparkleTest.button('yes'), null, 'the New game question');
  await page.waitForTimeout(250);
  await shot('newgame');
  await tapButton('yes');
  await until(() => window.__sparkleTest.state().scene === 'title' && !!window.__sparkleTest.button('begin'), null, 'the title with Begin after New game');
  const end = await state();
  assert(end.solved.length === 0 && end.hasSave === false, 'New game clears the save');
  return { solved, continued, reset: true };
}
