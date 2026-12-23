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
| (play) | | Five friends wait below the wall: a square, a big triangle, a rectangle, a hexagon and Wobble. She tries them. Only Wobble fits (she needs one flip and a turn: orientation 5 of `wob` at the niche, section 5.1). Others rest proud and wobble gently; no text. |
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

---

## 3. Core interaction

### 3.1 The material (read `docs/design/lattice.mjs` first)

Everything is cut from the **paper lattice**: a square grid whose cells are cut by both diagonals into four *chips* (N, E, S, W). A shape is a set of chips. That is why a square, a half-square triangle, a parallelogram, a trapezoid and a tangram all share one grid, why pieces turn in quarter-turns and flip exactly, and why every puzzle is solvable and countable by `solve()`. One cell is the unit of area (a half-square triangle is half a cell). The wheel puzzles (ch 4) use a second, circular lattice: 12 sectors, one or two rings.

The picture sits in a **white sheet of paper with a hole cut out of it** (the *stencil*). The hole's bottom is a dark ultramarine base (#0F1F6B) with a faint pencil grid of the cells. Pieces are loose painted paper.

### 3.2 Gestures (all with pointer events; one code path)

| Gesture | Effect |
|---|---|
| **Drag** a piece | It lifts (scale 1.0 to the board scale, shadow grows), follows the finger with a 4 px dead zone, and is dropped where released. Dragging starts at 8 px of movement. Up to 2 pieces can be held at once (two fingers). |
| **Tap** a piece | Selects it (it rises a little, floating tools appear). Tap again, or tap empty table, to deselect. |
| **Tap the board while a piece is selected** | "Tap-tap": the selected piece moves so its centre is where she tapped, then is placed by the same rule as a drop. |
| **Turn** (tool, or double-tap the piece, or a second finger tapping while one piece is held) | A quarter turn clockwise (200 ms, slight overshoot). Hidden in chapter 1 (nothing needs turning). |
| **Flip** (tool) | Turns the piece over like a pancake: horizontal scale animates 1 to -1 in 260 ms, edge-on at the middle; the back of the paper is a lighter tint of the same colour with a small paste-streak, so she sees it is the reverse side. Appears from puzzle 2.3 on (and in all later puzzles and the Studio). |
| **Undo** | Reverts the last 30 moves (moves, turns, flips, hint pickups). Always visible in the puzzle screen. |
| **Take back** | Dragging a flat-placed piece out of the hole is always allowed. |

Pieces have a hit area of at least 64x64 px (padding added invisibly if the drawn piece is smaller). Tools are 72 px discs with the word under the icon (15 px Andika 700).

### 3.3 Where a piece rests: the control of error is the paper

When a piece is dropped:

1. If its centre is more than 0.75 cell outside the board's bounding box, it **rests on the table** (the cloth around the board): flat, free position, small shadow. Pieces start in the tray and may be put anywhere on the table.
2. Otherwise its top-left chip position **snaps to the nearest lattice offset** (whole cells, exactly the `dx, dy` of `placements()`). There is no snap to the "right" place: she must find it.
3. Let `open` be the hole's chips not already covered by a flat piece. If **every chip of the piece is in `open`**, the piece is **flat**: it drops into the hole (120 ms), shadow collapses to a 1 px line, a soft "tock" plays, its sleepy face opens its eyes, and it stays.
4. Otherwise it is **proud**: it overhangs the white paper or lies on another piece. It rests 6 px up and to the left of its snapped position, its shadow is wide (blur 10 px, offset 8 px), and it rocks +-1.2 degrees every 2.4 s. The parts overlapping the white sheet keep the full colour; the parts sitting on another piece are shown with a 1.5 px white edge so she can see "two papers here". A soft paper rustle plays. **Nothing flashes, nothing is red, nothing is said.** A proud piece stays where she left it until she picks it up again (she is never snapped back).
5. A flat piece that is picked up and moved away leaves the hole dark again: gaps are visible as dark ultramarine. That is how she sees what is still missing.

**Exactly filling the hole is the only winning condition.** The game never checks which solution she used: any exact cover wins. Spare pieces (decoys) may be left over.

### 3.4 Wheel puzzles (chapter 4)

The disc is a stencil with a round hole, twelve faint spokes and (in 4.4) a second ring. Wedges (called by their fraction: half, third, quarter, sixth, twelfth, each with its fraction on the paper: ½ ⅓ ¼ ⅙ and 1/12) are loose. Dropping a wedge over the disc snaps its start sector to the nearest 30 degrees by the drop point's angle and rotates it there automatically (no turn tool). A wedge is flat if all its sectors (and rings) are free, otherwise proud. In 4.4 the ring is chosen by distance from the centre; a "tall" piece (both rings) accepts any radius. In 4.3 two sixths are already pasted down (fixed, they cannot be moved).

### 3.5 Mirror puzzles (5.1, 5.2)

A six-column picture with a crease down the middle (a dotted pencil line and a faint fold shadow). The left half is already pasted and fixed. The right half is plain white paper: **there is no visible hole**. The only cue is the paper itself (proud when wrong). The **Fold** tool (always on the dock in these puzzles, never a hint and never counted) folds the left half over the crease in 700 ms, leaving its mirror outline on the right as a faint dashed paper print for 6 s, then fades it; she can fold again whenever she likes. In 5.1 the first Fold is offered by Quad's fold tip line. Win: the right half's mirror silhouette is exactly covered.

### 3.6 Feedback summary

| Event | Visual | Sound (section 7) |
|---|---|---|
| Pick up | lift, shadow grows, tiny wobble | paper lift (soft noise tick) |
| Drop on table | flat, small shadow | soft pat |
| Flat | tock, eyes open, a 2-chip sparkle of white paper dust (6 dots, 400 ms, none with reduced motion) | tock + the piece's note |
| Proud | rocks gently, wide shadow | paper rustle |
| Turn / flip | animation as above | slide snip / flip flutter |
| Complete | paste sweep, sheet lifts away, pieces blink glad | brush + arpeggio |
| Hint | glow, wiggle or hand (3.7) | a soft chime |

### 3.7 Hint ladder (Wobble's face button, labelled **Help**, 84 px)

Hints never cost anything and never change the score because there is none. Each press moves up one rung for the *same target*; placing any piece resets to rung 1. The target is computed by `hintFor(state)`:

1. Take the set `F` of flat pieces and the open chips. `solve` the open chips with the remaining pieces (cached by a key of sorted flat placements). If a completion exists, the target is the remaining placement whose lowest chip (reading order) comes first.
2. If no completion exists (a flat piece blocks), find, among all solutions of the *whole* board, the one agreeing with the most flat pieces; the target becomes **lift**: the first flat piece that disagrees.
3. Mirror puzzles: if she has never used Fold in this puzzle, rung 1 is "press Fold" (the Fold tool pulses) before anything else.

Rungs: **1 Look here**: the target region pulses in the hole (a soft lemon edge breathing for 3 s) and Wobble says "Look at this part." **2 A partial step**: the piece that goes there wiggles in the tray and, if it needs turning or flipping, its turn / flip tool pulses; Wobble says "This one goes there." **3 Show me**: a paper hand (cut-out mitten, not a fingertip emoji) carries that piece to the right place in the right orientation over 1.4 s and lets go; the piece becomes flat; Wobble says "Let me show you." For a lift target the rungs are: the piece pulses; Wobble says "Try this one somewhere else."; the hand lifts it back to the tray (rung 3).

**Idle:** after 25 s without input in a puzzle, Wobble wiggles once (400 ms) and glances at the board. At most twice per puzzle, no voice, and never again until the next puzzle. (If Wobble waits at the doorstep, Quad's face is the help button and Quad does the wiggle.)

### 3.8 Piece faces and names

Every piece larger than 1 cell has two dot eyes and a small mouth (upright always; the face does not rotate with the piece), drawn at the piece's incentre. In the tray and on the table the eyes are closed (sleepy arcs); when flat they open; when the picture is done they glance at each other. One-cell pieces and half-cell triangles have no face. Each piece also has a **name tag**: a small paper label that appears under the piece in the tray when selected: the shape name, the number of sides, and a tiny right-angle mark if it has one. Tapping the speaker on the tag, or the piece's name card, speaks the shape's line from 2.4.

### 3.9 Start state of the pieces

`deal(puzzle, seed)`: pieces are listed by area, biggest first, and placed in the tray; then they are given a start orientation:

| Where | Start orientation |
|---|---|
| Chapter 1 | exactly the orientation they have in the stored solution (nothing to turn) |
| 2.1, 2.2 | the solution orientation plus 1 to 3 quarter-turns (never flipped) |
| 2.3 onward (cover puzzles) | the solution orientation plus 0 to 3 quarter-turns, and flipped for 50 % of chiral pieces (`looks > 4` or parallelograms) |
| 3.1 to 3.4 | as 2.3 onward |
| Mirror, wheel | wheel pieces are always upright wedges; mirror pieces as 2.3 onward |

`seed` is `hash(puzzleId + attempt)`; `attempt` increases each time she presses **Another way**. The seed is saved so a reload deals the same tray.

The hole shows **guide lines** only in chapter 1: the inner boundaries between the pieces of the stored solution as faint white dashes (this is the "matching" step). From chapter 2 on there are no lines: only the silhouette.

### 3.10 The screens that carry the puzzle

Section 6.4 gives the layouts. The puzzle screen has: Home (top-left, 84 px, always), the title of the puzzle in the frame, **Undo** (↶), **Help** (Wobble), the floating **Turn** / **Flip** tools, the **Fold** tool (mirror only), the **Sound** and **Voice** toggles in the small corner cluster, and when solved: **Next**, **Another way** (only if `solutions > 1`) and **Back to the table**.

---

## 4. The puzzles

All 20 are in `docs/design/puzzles.mjs` (appendix A has every board, pool and stored solution in full). `node docs/design/verify.mjs` re-solves each one with the real solver and checks: stored solution valid and exact; pool area equals board area (cover puzzles without decoys); the "different one" is essential (the puzzle is unsolvable without it); mirror boards are exact mirrors of the given half; wheel solutions are valid; shape names agree with measured sides and right angles; Wobble has eight different looks; chapter 1 and 2.1/2.2 stored solutions need no flip.

**Rule for the data.** `[shape, orient, dx, dy]`: `orient` 0-3 is that many clockwise quarter-turns of the shape as written in `shapes.mjs`, 4-7 is the same after a flip first; `dx, dy` are the cell offset of the turned shape's top-left cell inside the board's rows. Board rows are hex digits, one per cell: N=1, E=2, S=4, W=8 chips, so `F` is a whole cell, `3` the upper-right half, `6` lower-right, `C` lower-left, `9` upper-left, `.` empty.

### 4.1 The list

"Solutions" is what `solve()` counts (identical pieces are interchangeable, so a swap of two identical pieces is not another solution). For wheel puzzles it counts every turn of the whole disc as a different arrangement.

| Id | Title | d | The one new idea | Pieces (count) | Solutions | The different one | Notes |
|---|---|---|---|---|---|---|---|
| 1.1 | Little Lamp | 1 | A shape fits its own hole; names | trapezoid, long rectangle x2, square | 1 | trapezoid | guide lines on; no turning |
| 1.2 | Sailboat | 2 | Triangles of different sizes | small triangle, big triangle, trapezoid, long rectangle, rectangle | 2 | big triangle | |
| 1.3 | Rocket | 2 | Same shape used twice in different places | middle triangle x2, rectangle x2, small triangle x2 | 2 | middle triangle (nose and flame) | the two middle triangles are the same kind, so there is one stored arrangement |
| 1.4 | Wobble's Heart | 3 | The shape nobody expected | small triangle, parallelogram, hexagon, Wobble, middle triangle | 4 | Wobble | Wobble is always in the tray here |
| 2.1 | Bunting | 3 | Turning | long rectangle x2, middle triangle x3 | 1 | middle triangle (point-down) | start state: triangles turned |
| 2.2 | Windmill | 4 | Four turns of one shape | big triangle x4, rectangle | 1 | rectangle (the post) | |
| 2.3 | Lightning | 5 | Flipping (the mirror twin) | long parallelogram x4 | 1 | long parallelogram (the flipped ones) | needs a flip: every solution flips two |
| 2.4 | Fox Face | 6 | Turn and flip together | middle triangle x2, Wobble, trapezoid, long rectangle, small triangle, big triangle, L shape, parallelogram | 2 | Wobble | |
| 3.1 | Garden | 3 | Covering and counting; area | square x6, rectangle x4 | 751 | rectangle | prints "N squares big"; counting mode (5.3) |
| 3.2 | The Big Triangle | 4 | Small shapes make a big one | big triangle x3, middle triangle, small triangle x2 | 16 | big triangle | decompose |
| 3.3 | Wobble and Twins | 6 | Tessellating: no gaps, no overlaps | Wobble x3 | 1 | Wobble | needs a flip: one of the three twins is turned over |
| 3.4 | The Plaza Mosaic | 7 | Ten different pieces fill a plaza | Wobble, long parallelogram, small triangle, rectangle, parallelogram, zig-zag, trapezoid, middle triangle, big triangle, long bar | 8 | zig-zag | a pond (a 2x1 hole) inside the plaza |
| 4.1 | The Moon Cake | 4 | Halves and quarters | half, quarter x3 (one is spare) | 12 | half | rotations of the whole disc are the 12 |
| 4.2 | Thirds and Sixths | 5 | Many pieces, many wholes | third x2, sixth x2, half, twelfth x2 | 222 | twelfth | the choice scene is before this puzzle |
| 4.3 | Two Slices Missing | 7 | Fill gaps exactly | third x2, quarter, sixth, twelfth x2 (two sixths pasted, gaps of 5 and 3) | 6 | twelfth | extra pieces are spare |
| 4.4 | The Round Window | 8 | Two rings: tall pieces fill both | tall quarter x2, inner five-twelfths, outer third, outer sixth, inner twelfth | 96 | inner twelfth | 8 arrangements, each in 12 turns |
| 5.1 | The Butterfly | 5 | Symmetry: the mirror half | middle triangle, rectangle, square, big triangle | 4 | big triangle | Fold tool |
| 5.2 | Wobble's Mask | 7 | Mirror of a lopsided shape needs a flip | Wobble, parallelogram, small triangle, rectangle, middle triangle | 1 | Wobble | needs a flip |
| 5.3 | The Running Dog | 8 | The tangram | big triangle x2, middle triangle, small triangle x2, square, parallelogram | 1 | parallelogram | exactly the seven tangram pieces |
| 5.4 | The Great Lantern | 10 | Choose which pieces; decoys | middle triangle x2, Wobble, tower, small triangle, long rectangle, hexagon, big triangle; decoys: square, zig-zag | 4 | Wobble | ten pieces, eight used |

Distinct difficulty reasons: 2.3 and 3.3 and 5.2 cannot be solved by turning alone (flip is essential); 3.4 and 5.4 have many nearly-fitting pieces; 5.3 is the classic seven-piece tangram with exactly one solution; 4.3 and 4.4 are packing problems with exact gaps. She can solve any of them in more than one order, and puzzles with `solutions > 1` offer **Another way**.

### 4.2 Pictures and alive state

Each puzzle's picture is the union of its stored solution; the colours are fixed by shape kind (section 6.2), so a shape is recognised by colour as well as outline (never colour alone: the tag and outline carry the name). Titles in the mural are small paper labels in Andika 700, 17 px. The "alive" moment after completion: each piece makes one slow breathing bob (4 px, 1.6 s, staggered 80 ms), then everything holds still.

### 4.3 Solvability tests (see section 9)

`test/puzzles.test.js` imports `src/games/shape-friends/puzzles.js` and runs everything `verify.mjs` does, plus: `hintFor` repeated from an empty board finishes every puzzle in at most (pieces + 2) steps; a random drag sequence never reaches an impossible state (proud placements never change `open`).

---

## 5. What she builds, how it is kept, how she visits it

### 5.1 The Festival Wall

The wall is the picture that she builds with every solved picture. It has **six cells**: five **bays** (one per chapter, each holding the four pictures of that chapter in a 2x2 block) and one **niche** in the centre that stays empty until the finale. Her own solution of each puzzle is drawn on the wall exactly as she placed it (the pieces with their real colours, orientations and positions), not the stored solution. If a puzzle has several solutions, the one she last completed is shown.

- **Landscape (1024x768):** three columns by two rows. Top: bay 1, bay 2, bay 3. Bottom: bay 4, the niche, bay 5. The wall frame is two layered cut strips (lemon outer, ultramarine inner, corner triangles in magenta) 28 px wide.
- **Portrait (768x1024):** two columns by three rows: bay 1, bay 2 / bay 3, bay 4 / bay 5, niche.
- Each bay's cell is a coloured paper field (ch1 lemon, ch2 sky, ch3 leaf, ch4 deep ultramarine, ch5 magenta-deep #7A1250). Unsolved panels are plain white sheets with a faint pencil crease and nothing else (no silhouette, no lock, no number).
- **Visiting.** Tapping a bay zooms it (400 ms) to full screen at 2x2 large panels. Tapping a panel opens a sheet with the picture, its name tag, **Look**, **Another way** (replays that puzzle with a fresh tray; the old solution stays until she finishes the new one) and **Back**. Home is always top-left.
- **Where she can visit:** from the title (**Continue** goes to the last place she was; a small **Wall** button beside it goes straight to the wall), from every rest scene (**Stay and look**), and from the chapter place scene (a small **Wall** button).
- **The niche** is a stencil of Wobble: `wob` orientation 5 (rows `6F / F9 / 9.`), drawn as a dark hole in the centre cell with a faint dashed outline and nothing else until the finale. After the finale it holds Wobble's paper, face open, smiling, and glows warm.
- A **mended** friend (section 2.5) leaves a mark: until she is mended, a puzzle whose pool needed her has a hole of her exact shape in the bay's picture; once mended, the picture is finished. No text.

### 5.2 Free play: the cut-paper studio (from the title, available from the start)

An open-ended cut-paper studio on one white sheet (a 4:3 rectangle in a frame). Sheets are saved automatically.

| Tool | Behaviour |
|---|---|
| **Scissors** | Draw a closed loop with a finger; releasing closes the loop. The loop is simplified (Ramer-Douglas-Peucker, tolerance 5 px, at most 48 points), smoothed with a 3-point average and given the scissor-cut jitter of section 6.3. It becomes a paper shape in the current paper colour. Loops with an area under 1600 px^2 do nothing but a soft snip sound. Self-crossing loops are closed by the stroke's start and end points and are still accepted (even-odd fill). The snip sound is two short clicks. |
| **Shapes** | A drawer with every shape of the catalogue as it was cut in the game (same names and colours, plus a plain circle and a half circle). Tap to add one at the sheet centre (cell 72 px). |
| **Move / turn / size** | Drag to move; two fingers pinch and twist for size and rotation; buttons give turn 90 degrees, flip, bigger and smaller (+-15 %), and are 72 px each. |
| **Colour** | Eight paper swatches (ultramarine, vermilion, lemon, magenta, leaf, tangerine, sky, white) plus ink for faces. Picking a colour recolours the selected shape or sets the colour for the next cut. |
| **Layers** | Front, Back (move one step), **Copy**, **Bin** (removes the selected shape; Undo restores it). |
| **Undo** | 20 steps. |
| **New sheet / Sheets** | A strip along the edge shows saved sheets as small thumbnails (up to 12); tapping one opens it. The twelfth sheet replaces the oldest after one confirm dialog with a picture. |

A sheet holds at most 60 shapes (the Scissors tool then says "The sheet is full." with a soft snip). The studio is also reachable from every rest scene. The first time she opens it, Dot says "Cut anything you like. The paper is yours."

### 5.3 Counting mode (3.1 only)

After 3.1 is solved, tapping any tile in the finished picture counts out loud: each tap says the next number ("One", "Two", ...) and the tile gets a small number badge; whole-cell squares count 1, rectangles count their cells in order (each tile says the count of squares it covers: a rectangle says "Two, three" when it covers squares 2 and 3). This is for area: it ends with "The garden is {n} squares big."
