# Shape Friends: design (v2)

Binding inputs: `sparkle-studio/docs/BIBLE.md` and the shape-friends brief in `BRIEFS.md`. This file lets one engineer build the whole game without asking anything. Where it says "must", the gate or the bible requires it. Everything is chosen; nothing is left as an option.

**One line.** Audrey is the paper-cutter's helper in Shape Town. She cuts and fits painted paper into holes to finish the Festival Wall before Paper Day. Every picture needs somebody different, and the different one is always the one who is sure they do not fit.

**Look in one sentence.** Matisse cut-outs and Bauhaus: big scissor-cut gouache paper in ultramarine, vermilion, lemon, magenta and leaf green on white, with real paper thickness, soft shadows and one light from the top left.

**What it teaches (brief).** Names and properties of shapes (sides, corners, right angle), turning and flipping, composing and decomposing, tangram, symmetry, area by covering, fractions of a circle, tessellation.

**Folder of tools that already exist.** `docs/design/lattice.mjs` (the maths of the paper), `docs/design/shapes.mjs` (the shape catalogue), `docs/design/puzzles.mjs` (all 20 puzzles with stored solutions), `docs/design/verify.mjs` (re-solves everything: `node docs/design/verify.mjs`, currently prints `OK: 20 puzzles verified`). These three data/logic files are authoritative. The build **moves** them into `src/games/shape-friends/` (`lattice.js`, `shapes.js`, `puzzles.js`, plain ES modules, same content) and `docs/design/` keeps only `verify.mjs`, which then imports from `src/`. There must be one copy of the data.

---

## 1. What stays, what goes, and why

I played the live build (1024x768 and 768x1024) and read all of `src/games/shape-friends/`. It is 24 pictures made of circles, rectangles and arches, each piece snapping into a dashed slot, on a beige wooden toy look. It is calm and it works, but it fails the bible in five ways.

| Audit finding | Rule it breaks | Verdict |
|---|---|---|
| Beige paper, wooden tray, cream rounded buttons, peg-doll hand cursor. | "No beige default, no shared rounded cream buttons". | **Goes**: all of `art.js`, `game.css`, `kit/wood.js`, the fingertip hand. |
| No title scene, no story, no mural, no free play, no grown-ups note, no Continue / New game. | Structure items 1-6. | **Goes** and is replaced (sections 2, 5, 9). |
| Slots glow and snap from a long way off (`help: 'glow'`); the game decides where a piece goes. | Control of error must be in the material; the child should discover. | **Goes**: replaced by free placement where the paper itself shows error ("proud paper", section 3). `snapRadius` and `help` levels are deleted. |
| 24 unrelated pictures with no single idea per chapter; difficulty is only "more pieces". Pieces are circles, rects, arches and hearts that cannot be fitted by reasoning. | One new idea per chapter, real progression, last puzzles make an adult pause, solvability tested. | **Goes**: `levels.js`, `puzzle.js` (old). The new puzzles live on an exact paper lattice, so they are solvable and countable by script. |
| Level picker shows all 24 stars greyed out until unlocked; `unlocked` chain. | No locked-thing teasing. | **Goes**: chapters not yet reached are simply not shown. |
| Matter.js spring physics for flying pieces (`ride.js`, `kit/physics.js`). | Bundle size and complexity for no gain. | **Goes**, and `matter-js` leaves `package.json`. Motion is done with the existing small `kit/motion.js` helpers (`approach`, `ease`, `clampFrame`). |
| Team trays (two coloured trays for two players). | Nice idea, but one child plays and a grown-up sits beside her. | **Goes**. The grown-ups note suggests taking turns with the hint button instead. |
| Idle softly wiggles after 20 s, hint button, Undo missing, tap-to-turn, drag with multi-touch, stray-click guard (`onAnyDown/Up/Click`). | Good ideas. | **Stays as ideas**: reimplemented (the stray-click guard is needed because the hub tile's finger is still down when the game mounts). `src/press.js` (`bindPress`) stays untouched and every button uses it. |
| `STORAGE_KEY = 'sparkle-games:shape-friends'`, versioned payload, sanitiser that never throws, `save()` in try/catch. | Keep the key; sanitise. | **Stays** (new schema v2, section 8). |
| `createVoice` + `lines.js` pattern (short lines, `who`). | Voice rules. | **Stays**, with new narrator and speakers (section 7). |
| Home button always top-left, `onHome`. | Home rule. | **Stays**, restyled (top-left, 84 px, every screen). |
| `prefers-reduced-motion`, pause when hidden. | Bible. | **Stays**. |

**Files deleted by the build:** `art.js`, `fx.js`, `game.js`, `game.css`, `layout.js`, `levels.js`, `lines.js`, `puzzle.js`, `ride.js`, `sounds.js` (all inside `src/games/shape-friends/`), `src/kit/wood.js`, `src/kit/physics.js`, `public/fonts/fredoka-700.woff2`, `public/fonts/OFL.txt`, and the tests `kit-wood.test.js`, `kit-physics.test.js`, `shape-friends.test.js`, `shape-friends-feel.test.js`. Keep `kit/motion.js`, `kit/touch.js`, `press.js` and their tests. Remove `matter-js` from `dependencies`. Run `npm test` after adding the narrator entry in `src/voice/speakers.js` (a voice test might pin the list).

**Calm rules, applied.** No timers, scores, stars, streaks, lives, red marks, buzzers, daily anything. The only counters are things she can count herself (tiles in an area puzzle, slices in a moon). Praise names the effect ("The trapezoid is the lamp shade now"), never the child. A picture is never lost: any solved picture can be re-opened, taken apart and solved another way.

---

## 2. Story bible

### 2.1 The world and the cast

**Shape Town** is a town of paper friends. Once a year, on **Paper Day**, the whole town makes one huge picture and hangs it on the **Festival Wall**. Nobody hurries: the supper starts when the wall is full.

| Who | What they are | Colour | Voice (`who` in `speak`) | Character |
|---|---|---|---|---|
| **Audrey** | The player. Golden blonde ponytail (#E2BD5F), about five, the paper-cutter's helper, holds the big scissors. | dress leaf green | `audrey` | Curious, brave, kind. Rarely speaks. |
| **Quad** | A square. Tall, kind, a lemon bow tie, wears small round glasses. Runs the town's picture. | ultramarine | `daddy` (M4) | Calm, plain-spoken, gently funny. |
| **Tri** | A triangle. Quick, jokes, tips over when excited. | lemon | `hugh` (M1) | Impatient but warm. |
| **Dot** | A circle. Bouncy, bakes the moon cakes. | magenta | `mia` (F5) | Cheerful, curious. |
| **Ro** | A long rectangle. Builds things, never speaks, nods. | tangerine | none | Quiet, tool belt. |
| **Wobble** | An uneven pentagon: five sides, no two the same, no mirror twin. Shy. Becomes Audrey's helper (the help button is her face). | vermilion | `mommy` (F1) | Hopeful, self-doubting, funny about it. |
| Narrator | The storyteller. | | `narrator` (F3, speed 0.78) | Warm, brief. |
| Festival guests (ending only, silent) | Mommy, Daddy, Mia, Olivia, Bella, Hugh, Luke and Tristan as paper figures with the hair colours in `src/cast.js`. They arrive and clap. | | | |

Voice note: the voices are presets already in `src/voice/speakers.js`; shape friends borrow cast presets because only five non-narrator voices exist. This is deliberate and needs no edit to `CAST_VOICES`. Only one edit is allowed in that file: add the narrator entry `'shape-friends': { voice: 'F3', speed: 0.78, pitch: 1 },` to `NARRATORS`.

### 2.2 The virtue and how it shows in play (inclusion)

It is never said as a rule. It shows in four things Audrey does:

1. **Every puzzle has a "different one"**: a piece that is the only one of its kind and without which the picture cannot be finished (verified by `verify.mjs`: it prints `<piece> essential`). When she finishes, the closing line names what only that piece could do.
2. **Wobble.** She is the odd one. Wobble's shape is lopsided on purpose (eight different looks, no symmetry), so she needs turning *and* flipping, and some pictures cannot be finished without her.
3. **Two real choices, both safe and mendable** (2.5): who marches at the front, and whether the smallest slice counts. If Audrey leaves someone out, a visible gap stays in the picture and the friend waits at the doorstep. Fixing it takes one tap and is celebrated.
4. **The ending**: the empty niche in the centre of the Festival Wall is exactly Wobble-shaped. It was cut long ago and nobody knew whose it was.

### 2.3 Chapters (one place, one hour of the day, one new idea each)

| Ch | Name | Place and time | Weather | New idea | Puzzles |
|---|---|---|---|---|---|
| 1 | **Paper Day** | The Cutting Room, a rooftop studio at dawn. Lemon and pink sky, Quad's workbench, giant scissors. | clear, cool | Shapes have names, sides, corners, right angles. Paper fits a hole of its own shape. | 1.1 Little Lamp, 1.2 Sailboat, 1.3 Rocket, 1.4 Wobble's Heart |
| 2 | **Flag Street** | A bright street at noon, bunting, shadows short and blue. | hot sun, slow cut-paper clouds | A shape can **turn** and **flip** and is still the same shape. | 2.1 Bunting, 2.2 Windmill, 2.3 Lightning, 2.4 Fox Face |
| 3 | **The Plaza** | Tiled plaza with a fountain, afternoon, long warm shadows. | light breeze, drifting leaves | **Covering and counting** (area), pieces **making** bigger shapes, **tessellation** (no gaps). | 3.1 Garden, 3.2 The Big Triangle, 3.3 Wobble and Twins, 3.4 The Plaza Mosaic |
| 4 | **Moon Hill** | A hill at dusk, huge lemon moon, Dot's picnic. | still, first stars | **Fractions of a circle**: halves, thirds, quarters, sixths, twelfths. | 4.1 The Moon Cake, 4.2 Thirds and Sixths, 4.3 Two Slices Missing, 4.4 The Round Window |
| 5 | **Lantern Night** | The Festival Wall itself, night, paper lanterns lit. | clear, a few paper stars | **Symmetry** (fold and match) and the **tangram**. | 5.1 The Butterfly, 5.2 Wobble's Mask, 5.3 The Running Dog, 5.4 The Great Lantern |

Difficulty (1 = a 4-year-old can, 10 = makes an adult pause): 1.1 d1, 1.2 d2, 1.3 d2, 1.4 d3 / 2.1 d3, 2.2 d4, 2.3 d5, 2.4 d6 / 3.1 d3, 3.2 d4, 3.3 d6, 3.4 d7 / 4.1 d4, 4.2 d5, 4.3 d7, 4.4 d8 / 5.1 d5, 5.2 d7, 5.3 d8, 5.4 d10. A chapter opens with an easier puzzle than the one before it ended, then climbs. The last two puzzles (5.3, 5.4) are the adult-pause ones: 5.3 is a seven-piece tangram with exactly one solution; 5.4 has ten pieces of which eight are used (two decoys) and four solutions.

Learning check (every brief item has a named home):

| Brief item | Where |
|---|---|
| names and properties (sides, corners, right angle) | Ch 1 all; shape tag on every piece (2.5); `SHAPES[].sides/right` are measured by `verify.mjs`; the tag also shows a right-angle mark |
| rotation and flip | Ch 2 (turn from 2.1, flip from 2.3); Wobble everywhere |
| composing and decomposing | 1.x (assembling), 3.2 (big from small), 5.3 tangram |
| tangram | 5.3 (exactly the seven tangram pieces, one solution) and 5.4 |
| symmetry | 5.1, 5.2 (fold line, mirror halves); the Fold tool |
| area by covering | 3.1 (counts squares and says "N squares big"); every cover puzzle is area by covering |
| fractions of a circle | Ch 4 |
| tessellation | 3.3 ("no gaps and no overlaps is called tessellating"), 3.4, 3.1 |

### 2.4 All lines, in final wording

Rules: every line is at most 12 words; one idea a line. Each line is spoken (`voice.speak(text, { who })`) and shown as text (24 px, Andika). Tapping the text card or the speaker icon repeats it. `Audrey` lines are spoken by `audrey`; lines marked `(n)` are narrator. A line never appears twice in a row. A line that needs a variable uses `{n}` and is built in code.

**Prologue** (shown once after Begin, on the rooftop at dawn, each beat is one illustration; a big Next arrow advances; the first beat can be left by tapping Next at once).

| id | who | text |
|---|---|---|
| P1 | (n) | Every year, Shape Town makes one big picture for Paper Day. |
| P2 | (n) | It hangs on the Festival Wall. This year, the wall is empty. |
| P3 | Quad | Hello, Audrey. The paper-cutter is ill. You have the big scissors. |
| P4 | Quad | Our picture is made of friends. Let us begin. |
| P5 | (n) | Behind the paint barrel, someone small is watching. |
| P6 | Wobble | I am not a square. I am not a circle. I wobble. |
| P7 | Audrey | Hello. I am Audrey. Come and watch. |

**Shape names** (spoken when she taps a piece's name tag, or when a piece is first picked up in a puzzle; the tag shows the same text and the right-angle mark where there is one; figures verified by `shapes.mjs` + `verify.mjs`).

| shape | line |
|---|---|
| square | Square. Four equal sides and four right angles. |
| rectangle, long rectangle, long bar | Rectangle. Four sides, four right angles. |
| small / middle / big triangle | Triangle. Three sides and three corners. |
| parallelogram, long parallelogram | Parallelogram. Opposite sides run side by side. |
| trapezoid, long trapezoid | Trapezoid. Four sides, one pair side by side. |
| diamond (Studio only) | Diamond. A square standing on its corner. |
| pentagon | Pentagon. Five sides. |
| hexagon | Hexagon. Six sides. |
| L shape | L shape. Six sides, and one corner points in. |
| T shape, zig-zag | T shape. Eight sides. / Zig-zag. Eight sides. |
| tower | Tower. Seven sides. |
| Wobble | Wobble. Five sides, and no two are the same. |
| the first time any shape with a right angle is tapped | A right angle is a square corner. |

**Chapter 1: Paper Day** (place scene line on first arrival: Quad "Pick any paper picture on the table.")

| id | who | text |
|---|---|---|
| 1.1 in | Quad | This lamp has lost its paper. Fill the dark hole. |
| 1.1 out | Quad | The trapezoid is the shade. It has four sides. |
| 1.2 in | Tri | The boat needs one big sail and one small sail. |
| 1.2 out | Tri | The big triangle catches the wind. Three sides, three corners. |
| 1.3 in | Dot | The rocket needs a nose, a body, fins and a flame. |
| 1.3 out | Dot | Two middle triangles: one is the nose, one is the flame. |
| 1.4 pre | Wobble | None of your shapes fit that heart. Not like me, anyway. |
| 1.4 in | (n) | One piece is not like the others. Which one? |
| 1.4 placed Wobble | Wobble | I fit. I really, really fit! |
| 1.4 out | (n) | The heart needed Wobble. Five sides, and no two the same. |
| ch 1 rest | Quad | Look. The first bay of the wall is full. |
| ch 1 rest | Wobble | I am in the picture! |

**Chapter 2: Flag Street**

| id | who | text |
|---|---|---|
| 2 arrive | (n) | At noon, Flag Street gets ready for the parade. |
| 2 arrive | Tri | Flags march in front. Only neat shapes march in front. |
| 2 choice | (n) | Where should Wobble march? |
| 2 choice A card | | picture: Wobble in the front row. Word: **In front** |
| 2 choice B card | | picture: Wobble on the kerb. Word: **On the kerb** |
| 2 A result | Wobble | In front? Me? My knees wobble! |
| 2 B result | Wobble | That is all right. I will watch from here. |
| 2 mend (tap Wobble at the doorstep) | Audrey | Wobble, will you march with us? |
| 2 mend reply | Wobble | Yes, please! Thank you for asking again. |
| turn tip (first puzzle of ch 2 only) | Tri | Tap a shape. Then tap the turn arrow. |
| 2.1 in | Dot | The bunting needs three flags. Turn each one to fit. |
| 2.1 out | (n) | Turning does not change a shape. It changes where it points. |
| 2.2 in | Quad | Four sails, one shape. Turn each a different way. |
| 2.2 out | Quad | Each sail is a quarter turn from the next. |
| flip tip (first time 2.3) | (n) | Some shapes have a mirror twin. Tap the flip arrows. |
| 2.3 in | Tri | Make the lightning bolt for the parade flag. |
| 2.3 out | (n) | Flipping turns a shape over. It gives the mirror twin. |
| 2.4 in | Dot | The fox is our parade mascot. Fill its face. |
| 2.4 out | Wobble | I made the fox's cheek. (if Wobble is in) |
| 2.4 out (if Wobble waits) | (n) | The fox has a gap in its cheek. Someone is on the kerb. |
| ch 2 rest | Quad | The parade has begun. Listen to the flags. |

**Chapter 3: The Plaza**

| id | who | text |
|---|---|---|
| 3 arrive | (n) | In the afternoon, the plaza floor needs new tiles. |
| 3 arrive | Quad | Cover the floor with no gaps and no overlaps. |
| 3.1 in | Quad | Cover the garden. Then tap a tile to count the squares. |
| 3.1 count | (n) | One, two, three... (each tile tap says its running number) |
| 3.1 out | Quad | The garden is {n} squares big. |
| 3.1 out 2 | Quad | Big tiles cover the same space with fewer pieces. |
| 3.2 in | Tri | Make me big! Build one big triangle from smaller ones. |
| 3.2 out | Tri | Small triangles can build a big triangle. |
| 3.3 in | (n) | Wobble has mirror twins. Together they fill the space. |
| 3.3 out | (n) | Shapes that fit with no gaps tessellate. |
| 3.4 in | Dot | The mosaic needs ten pieces. Not one is the same! |
| 3.4 out | Quad | Ten different friends, one mosaic. Each was needed. |
| ch 3 rest | Dot | Water is dancing in the fountain. Come and see. |

**Chapter 4: Moon Hill**

| id | who | text |
|---|---|---|
| 4 arrive | (n) | At dusk, Dot carries moon cakes up the hill. |
| 4 arrive | Dot | A moon cake is a circle. We cut it into equal slices. |
| 4.1 in | Dot | Fill the moon. Which slices make one whole? |
| 4.1 out | Dot | A half and two quarters make one whole moon. |
| 4.1 out 2 | Dot | One quarter is left over for me! |
| 4.2 pre | Dot | This is Little Slice. She is only one twelfth. |
| 4.2 choice | (n) | Does Little Slice go in the moon? |
| 4.2 choice A card | | picture: the small wedge in the cake. Word: **In the moon** |
| 4.2 choice B card | | picture: the small wedge in the box. Word: **In the box** |
| 4.2 A result | Dot | Little Slice fits! Every slice has a name. |
| 4.2 B result | Dot | All right. She will wait in the box. |
| 4.2 mend | Audrey | Little Slice, will you come into the moon? |
| 4.2 mend reply | Dot | Yes! Now the moon can be whole. |
| 4.2 in | (n) | Make a whole moon. Each slice has its own name. |
| 4.2 out | (n) | A third is one of three equal slices. |
| 4.2 out 2 | (n) | A twelfth is one of twelve. |
| 4.3 in | Dot | The moon has two gaps. Fill each gap exactly. |
| 4.3 out | Dot | Twelve twelfths make a whole moon. |
| 4.4 in | Quad | The window has two rings. Some slices stand tall in both. |
| 4.4 out | Quad | Two rings, one window. Everyone fits. |
| ch 4 rest | (n) | The moon is up. The hill is quiet. |

**Chapter 5: Lantern Night**

| id | who | text |
|---|---|---|
| 5 arrive | (n) | Tonight the lanterns are lit. The wall must be finished. |
| 5 arrive | Quad | Fold a paper and both halves match. That is symmetry. |
| fold tip (first time 5.1) | (n) | Tap Fold to see the left half on the right. |
| 5.1 in | Quad | Butterfly wings match. Build the right half to match the left. |
| 5.1 out | Quad | The crease is a line of symmetry. Both sides match. |
| 5.2 in | Wobble | Make my mask. My shape will need to flip. |
| 5.2 out | Wobble | I flipped, and I am still me. |
| 5.3 in | Quad | A tangram has seven shapes. Use them all. |
| 5.3 in 2 | (n) | Tangrams come from China, long ago. |
| 5.3 out | (n) | Seven shapes, one dog. He is running home. |
| 5.4 in | Quad | Ten pieces, but the lantern needs only eight. |
| 5.4 out | Quad | The Great Lantern is lit. |

**Finale** (after 5.4 and its out line; the Festival Wall fills the screen at night, the centre niche is empty and Wobble-shaped).

| id | who | text |
|---|---|---|
| F1 | (n) | The wall is full, except for one gap in the middle. |
| F2 | Quad | That gap was cut long ago. Nobody knew whose it was. |
| F3 | Audrey | I think I know whose it is. |
| (play) | | Five friends wait below the wall: a square, a big triangle, a rectangle, a hexagon and Wobble. She tries them. Only Wobble fits (she needs one flip and a turn: orientation 5 of `wob` at the niche, see 5.7). Others rest proud and wobble gently; no text. |
| F4 | Wobble | It is exactly my shape. It was always mine. |
| F5 | Quad | Paper Day can begin. |
| F6 | (n) | Lanterns glow. Friends come from every street. |
| F7 | Audrey | Look what we made together. |
| end card | | **The End**, three equal pictures (section 2.6). |

If Wobble is still waiting at the doorstep when the finale starts, the finale opens with the mend scene first (Audrey: "Wobble, will you come to the wall?" Wobble: "Yes, please! Thank you for asking again.") because she is one of the five.

**Interface lines** (spoken only when the control is first used or when a grown-up long-presses it, and always shown on screen):

| where | who | text |
|---|---|---|
| New game dialog | (n) | Start a new story? Your wall will be put away. |
| New game, buttons | | picture of the wall folded away + word **Start new**; picture of the wall + word **Keep mine** |
| Natural pause (once, after about three chapters in a sitting) | Quad | I am yawning. Shall we have supper and rest? |
| Pause, buttons | | **Supper time** (goes to title), **A little more** |
| Hint 1 | Wobble | Look at this part. |
| Hint 2 | Wobble | This one goes there. |
| Hint 3 | Wobble | Let me show you. |
| Hint, lift step | Wobble | Try this one somewhere else. |
| Idle (once, after 25 s of quiet) | none | Wobble wiggles and glances at the board. No voice. |
| Studio first visit | Dot | Cut anything you like. The paper is yours. |

### 2.5 The two choices, in play terms

Both screens are a full-bleed place illustration with two **equal-weight** picture cards side by side (each 220x220 minimum, both the same size and style, no "recommended" glow, the same Bowlby One word under the picture). Neither choice ends the game, loses progress or blocks the chapter.

- **Ch 2, "Where should Wobble march?"** `A` In front, `B` On the kerb. Save field `waiting.wobble = (B)`.
- **Ch 4, "Does Little Slice go in the moon?"** `A` In the moon, `B` In the box. Save field `waiting.twelfth = (B)`.

A piece that is *waiting* is not in the tray. It sits at the **doorstep**: a small paper step beside the tray with the friend drawn on it, drooped, eyes open and looking at the board (never crying). Rules, identical for both friends:

1. Any puzzle whose pool contains that kind (`wob` for Wobble, wheel pieces whose `id` is `twelfth` or `innerTwelfth` for Little Slice) shows the piece at the doorstep instead of in the tray.
2. The puzzle cannot be finished without it, because the picture keeps an exact gap in the friend's shape. That gap is the control of error. Nothing says "wrong".
3. Tapping or dragging the doorstep friend **mends** it: the friend hops into the tray (240 ms hop, glad face), the mend lines play, `waiting.<who> = false`, and from then on it is always in the tray.
4. If a puzzle whose out line differs for a waiting friend (2.4) is finished with the friend waiting, it cannot be finished (rule 2); so only the normal out line plays after mending.
5. If she never goes back to the earlier puzzles, nothing is lost. Puzzles solved earlier keep her placements.

Chapter 1's 1.4 always has Wobble in the tray (`waiting.wobble` is `false` until the ch 2 choice is made).

### 2.6 The ending, concretely

After the finale lines, the screen holds on the lit wall for as long as she wishes. Three equal picture buttons appear at the bottom (84 px tall, same size): **Stay and look** (opens the wall), **Free play** (the studio), **Hear it again** (replays the finale lines). The title button for this save then reads **Continue** with the text "The Festival Wall" and a tiny picture of the wall. Nothing else is unlocked and nothing is promised.

**The chapter-end rest scene** (every chapter) shows the bay she just filled, large, lit by its own colour, with the friend of the chapter standing by it, and three equal buttons: **Stay and look** (opens the whole wall, section 5), **Next chapter**, **Free play**. Next chapter never starts by itself.

**Natural pause.** In memory only (`sitting.chapters`), after the third chapter completed in one page load, the rest scene of that third chapter plays Quad's yawning line once and offers **Supper time** (returns to the title) and **A little more**. It never appears again in that sitting.
