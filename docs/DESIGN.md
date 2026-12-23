# Shape Friends: design (v2)

Binding inputs: `sparkle-studio/docs/BIBLE.md` and the shape-friends brief in `BRIEFS.md`. This file lets one engineer build the whole game without asking anything. Where it says "must", the gate or the bible requires it. Everything is chosen; nothing is left as an option.

**Build notes.** Where this file and the finished game differ, Appendix B (at the end) says how, and why. It is the last word.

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
| **Audrey** | The player. Golden blonde ponytail (cast.js `#E2BD5F`, drawn in this game as a clearer gold, `#EFC942`), about five, the paper-cutter's helper, holds the big scissors. | pinafore leaf green over a blue long-sleeved top, navy leggings | `audrey` | Curious, brave, kind. Rarely speaks. |
| **Quad** | A square. Tall, kind, a lemon bow tie, wears small round glasses. Runs the town's picture. | ultramarine | `daddy` (M4) | Calm, plain-spoken, gently funny. |
| **Tri** | A triangle. Quick, jokes, tips over when excited. | lemon | `hugh` (M1) | Impatient but warm. |
| **Dot** | A circle. Bouncy, bakes the moon cakes. | magenta | `mia` (F5) | Cheerful, curious. |
| **Ro** | A long rectangle. Builds things, never speaks, nods. | tangerine | none | Quiet, tool belt. |
| **Wobble** | A lopsided pentagon: five sides and no line of symmetry (so she needs turning and flipping). Shy. Becomes Audrey's helper (the help button is her face). | vermilion | `mommy` (F1) | Hopeful, self-doubting, funny about it. |
| Narrator | The storyteller. | | `narrator` (F3, speed 0.78) | Warm, brief. |
| Festival guests (ending only, silent) | Mommy, Daddy, Mia, Olivia, Bella, Hugh, Luke and Tristan as paper figures with the hair colours in `src/cast.js`. They arrive and clap. | | | |

Voice note: the voices are presets already in `src/voice/speakers.js`; shape friends borrow cast presets because only five non-narrator voices exist. This is deliberate and needs no edit to `CAST_VOICES`. Only one edit is allowed in that file: add the narrator entry `'shape-friends': { voice: 'F3', speed: 0.78, pitch: 1 },` to `NARRATORS`.

### 2.2 The virtue and how it shows in play (inclusion)

It is never said as a rule. It shows in four things Audrey does:

1. **Every puzzle names a "different one"** (data field `odd`): the piece with the most unusual shape in that picture, never a plain one. Pool areas are exact, so no piece can be left out (only the decoys in 5.4 can), and `verify.mjs` checks that the picture cannot be finished without the different one's kind (it prints `<piece> essential`). When she finishes, the closing line names what that piece did.
2. **Wobble.** She is the odd one. Wobble's shape is lopsided on purpose (eight different looks, no symmetry), so she needs turning *and* flipping, and some pictures cannot be finished without her.
3. **Two real choices, both safe and mendable** (2.5): who marches at the front, and whether the smallest slice counts. If Audrey leaves someone out, a visible gap stays in the picture and the friend waits at the doorstep. Fixing it takes one tap and is celebrated.
4. **The ending**: the empty niche in the centre of the Festival Wall is exactly Wobble-shaped. It was cut long ago and nobody knew whose it was.

### 2.3 Chapters (one place, one hour of the day, one new idea each)

| Ch | Name | Place and time | Weather | New idea | Puzzles |
|---|---|---|---|---|---|
| 1 | **Paper Day** | The Cutting Room, a rooftop studio at dawn. Lemon and pink sky, Quad's workbench, giant scissors. | clear, cool | Shapes have names, sides, corners, right angles. Paper fits a hole of its own shape. | 1.1 Little Lamp, 1.2 Sailboat, 1.3 Rocket, 1.4 Wobble's Heart |
| 2 | **Flag Street** | A bright street at noon, bunting, shadows short and blue. | hot sun, slow cut-paper clouds | A shape can **turn** and **flip** and is still the same shape. | 2.1 Bunting, 2.2 Windmill, 2.3 Lightning, 2.4 Fox Face |
| 3 | **The Plaza** | Tiled plaza with a fountain, afternoon, long warm shadows. | light breeze, drifting leaves | **Covering and counting** (area), pieces **making** bigger shapes, **tessellation** (no gaps). | 3.1 Garden, 3.2 The Big Triangle, 3.3 Wobble and Twins, 3.4 The Plaza Mosaic |
| 4 | **Moon Hill** | A hill at dusk, huge lemon moon, Dot's picnic. | still, first stars | **Fractions of a circle**: halves, thirds, quarters, sixths, twelfths. | 4.1 The Moon Cake, 4.2 Halves, Thirds and Twelfths, 4.3 Two Slices Missing, 4.4 The Round Window |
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
| parallelogram, long parallelogram | Parallelogram. Opposite sides are parallel: they never meet. |
| trapezoid, long trapezoid | Trapezoid. Four sides, and one pair of parallel sides. |
| diamond (Studio only) | Diamond. A square turned onto its corner. Same shape. |
| pentagon | Pentagon. Five sides. |
| hexagon | Hexagon. Six sides. |
| L shape | L shape. Six sides, and one corner points in. |
| T shape, zig-zag | T shape. Eight sides. / Zig-zag. Eight sides. |
| tower | Tower. Seven sides. |
| Wobble | Wobble. Five sides and no line of symmetry. |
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
| 1.4 out | (n) | The heart needed Wobble. Five sides, and lopsided. |
| ch 1 rest | Quad | Look. The first bay of the wall is full. |
| ch 1 rest | Quad | Wobble is in the picture! |

**Chapter 2: Flag Street**

| id | who | text |
|---|---|---|
| 2 arrive | (n) | At noon, Flag Street gets ready for the parade. |
| 2 arrive | Tri | Flags march in front. Only neat shapes march in front. |
| 2 choice | (n) | Where should Wobble march? |
| 2 choice A card | | picture: Wobble in the front row. Word: **In front** |
| 2 choice B card | | picture: Wobble sitting at the side. Word: **At the side** |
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
| (play) | | Five friends wait below the wall: a square, a big triangle, a rectangle, a hexagon and Wobble. She tries them. **Finale-only rule:** the niche accepts a piece only if that single piece fills it exactly; anything else rests proud and wobbles gently, even if it would fit flat in part of the niche (a square or the big triangle would). Only Wobble fits (she needs a flip and a turn: orientation 5 of `wob`, section 5.1, from a tray orientation of 0). No text. |
| F4 | Wobble | It is exactly my shape. It was always mine. |
| F5 | Quad | Paper Day can begin. |
| F6 | (n) | Lanterns glow. Friends come from every street. |
| F7 | Audrey | Look what we made together. |
| end card | | **The End**, three equal pictures (section 2.6). |

If Wobble is still waiting at the doorstep when the finale starts, the finale opens with the mend scene first (Audrey: "Wobble, will you come to the wall?" Wobble: "Yes, please! Thank you for asking again.") because she is one of the five.

**Interface lines** (spoken only when the control is first used or when a grown-up long-presses it, and always shown on screen):

| where | who | text |
|---|---|---|
| New game dialog | (n) | Start a new story? The wall is put away. Your cut-outs stay. |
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

- **Ch 2, "Where should Wobble march?"** `A` In front, `B` At the side. Save field `waiting.wobble = (B)`.
- **Ch 4, "Does Little Slice go in the moon?"** `A` In the moon, `B` In the box. Save field `waiting.twelfth = (B)`.

A piece that is *waiting* is not in the tray. It sits at the **doorstep**: a small paper step beside the tray with the friend drawn on it, drooped, eyes open and looking at the board (never crying). Rules, identical for both friends:

1. In any puzzle whose pool contains that kind (`wob` for Wobble, wheel pieces whose `id` is `twelfth` or `innerTwelfth` for Little Slice), **all copies of that kind** wait together at the doorstep (3.3 has three Wobbles: they wait as one stack with a count badge) instead of being in the tray.
2. The puzzle cannot be finished without them (`verify.mjs` proves that each of these kinds is essential in every puzzle where it is used), so the hole keeps an exact gap in their shape. That gap is the control of error. Nothing says "wrong".
3. Tapping or dragging the doorstep friend **mends** it: the friend hops into the tray (240 ms hop, glad face), the mend lines play, `waiting.<who> = false`, and from then on it is always in the tray.
4. While a friend waits, the Help button shows Quad's face (Dot's for Little Slice) and the same friend does the idle wiggle.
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

The picture sits in a **white sheet of paper with a hole cut out of it** (the *stencil*). The hole's bottom is a flat mid-tone ultramarine (`#34489F`) with a soft inner shadow under its top-left lip and a faint pencil grid of the cells (Appendix B 50). Pieces are loose painted paper.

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

**A friend on the doorstep:** Help prefers a piece she can place; when only the friend is left, the rungs are 1 "Someone is waiting on the step." (the doorstep glows), 2 "Tap them, and ask them in.", 3 the friend is asked in for her.

**Idle:** after 25 s without input in a puzzle, Wobble wiggles once (400 ms) and glances at the board. At most twice per puzzle, no voice, and never again until the next puzzle. (If Wobble waits at the doorstep, Quad's face is the help button and Quad does the wiggle.)

### 3.8 Piece faces, names and accessibility

The text card is an `aria-live="polite"` region (it holds the line currently spoken). Every control is a `<button>` whose `aria-label` is its visible word; pieces are `div`s with `role="img"` and an `aria-label` like "square, in the tray" / "square, in the hole" / "square, resting proud" (updated live); the board has an `aria-label` with the puzzle name and "3 of 5 pieces placed".

#### Faces and names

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

Section 6.4 gives the layouts. The puzzle screen has: Home (top-left, 84 px, always), **Table** (a paper tab, 72 px: back to the place scene with the sheets; always visible, the picture in progress is saved), the title of the puzzle in the frame, **Undo** (↶), **Help** (Wobble), the floating **Turn** / **Flip** tools, the **Fold** tool (mirror only), the **Sound** and **Voice** toggles in the small corner cluster, and when solved: **Next**, **Another way** (only if `solutions > 1`) and **Back to the table**.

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
| 2.3 | Lightning | 5 | Flipping (the mirror twin) | long parallelogram x4 | 1 | long parallelogram (the flipped ones) | needs a flip: every solution flips at least one piece |
| 2.4 | Fox Face | 6 | Turn and flip together | middle triangle x2, Wobble, trapezoid, long rectangle, small triangle, big triangle, L shape, parallelogram | 2 | Wobble | |
| 3.1 | Garden | 3 | Covering and counting; area | square x6, rectangle x4 | 751 | rectangle | prints "N squares big"; counting mode (section 5.3) |
| 3.2 | The Big Triangle | 4 | Small shapes make a big one | big triangle x3, middle triangle, small triangle x2 | 16 | big triangle | decompose |
| 3.3 | Wobble and Twins | 6 | Tessellating: no gaps, no overlaps | Wobble x3 | 1 | Wobble | needs a flip: at least one twin is turned over |
| 3.4 | The Plaza Mosaic | 7 | Ten different pieces fill a plaza | Wobble, long parallelogram, small triangle, rectangle, parallelogram, zig-zag, trapezoid, middle triangle, big triangle, long bar | 8 | zig-zag | a pond (a 2x1 hole) inside the plaza |
| 4.1 | The Moon Cake | 4 | Halves and quarters | half, quarter x3 (one is spare) | 12 | half | rotations of the whole disc are the 12 |
| 4.2 | Halves, Thirds and Twelfths | 5 | Different slices make one whole; the little ones are needed | half, third, quarter, twelfth x2 (the quarter is spare) | 36 | twelfth | the choice scene is before this puzzle; without the twelfths no combination makes 12 |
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

The wall is the picture that she builds with every solved picture. It has up to **six cells**: five **bays** (one per chapter, each holding the four pictures of that chapter in a 2x2 block) and one **niche** in the centre that stays empty until the finale. Her own solution of each puzzle is drawn on the wall exactly as she placed it (the pieces with their real colours, orientations and positions), not the stored solution. If a puzzle has several solutions, the one she last completed is shown.

- **Landscape (1024x768):** three columns by two rows. Top: bay 1, bay 2, bay 3. Bottom: bay 4, the niche, bay 5. The wall frame is two layered cut strips (lemon outer, ultramarine inner, corner triangles in magenta) 28 px wide.
- **Portrait (768x1024):** two columns by three rows: bay 1, bay 2 / bay 3, bay 4 / bay 5, niche.
- Each bay's cell is a coloured paper field (ch1 lemon, ch2 sky, ch3 leaf, ch4 deep ultramarine, ch5 magenta-deep #7A1250). Unsolved panels are plain white sheets with a faint pencil crease and nothing else (no silhouette, no lock, no number). Only the bays of chapters she has reached are drawn (plus the niche), larger as there are fewer, so the wall grows with her; no blank bays (see Appendix B, item 36).
- **Visiting.** Tapping a bay zooms it (400 ms) to full screen at 2x2 large panels. Tapping a panel opens a sheet with the picture, its name tag, **Look**, **Another way** (replays that puzzle with a fresh tray; the old solution stays until she finishes the new one) and **Back**. Home is always top-left.
- **Where she can visit:** from the title (**Continue** goes to the last place she was; a small **Wall** button beside it goes straight to the wall), from every rest scene (**Stay and look**), and from the chapter place scene (a small **Wall** button).
- **The niche** is a stencil of Wobble: `wob` orientation 5 (rows `6F / F9 / 9.`), drawn as a dark hole in the centre cell with a faint dashed outline and nothing else until the finale. After the finale it holds Wobble's paper, face open, smiling, and glows warm.
- While Wobble waits (section 2.5) she sits drooped beside the niche; tapping her mends (the same one-tap mend as at the doorstep). A waiting friend never changes a solved picture: a puzzle cannot be solved while its friend waits.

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
| **New sheet / Sheets** | A strip along the edge shows saved sheets as small thumbnails (up to 36, a page at a time with Older and Newer buttons); tapping one opens it. A new sheet never replaces one; only when all 36 places are full does the oldest go, after one confirm dialog with a picture. |

A sheet holds at most 60 shapes (the Scissors tool then says "The sheet is full." with a soft snip). The studio is also reachable from every rest scene. The first time she opens it, Dot says "Cut anything you like. The paper is yours."

### 5.3 Counting mode (3.1 only)

After 3.1 is solved, tapping any tile in the finished picture counts out loud: each tap says the next number ("One", "Two", ...) and the tile gets a small number badge; whole-cell squares count 1, rectangles count their cells in order (each tile says the count of squares it covers: a rectangle says "Two, three" when it covers squares 2 and 3). This is for area: it ends with "The garden is {n} squares big."

---

## 6. Art spec

The whole game looks like cut paper lit from the top left: **flat painted shapes with real paper edges and honest shadows**. Nothing is drawn with outlines or gradients inside a shape; depth comes from the paper rim, the grain, the shadow under each sheet and the overlap of big forms. No emoji, no beige, no wood, no peg people. No external requests: all art is drawn in code (canvas 2D for sprites and backgrounds, SVG only for icons and the tiny hub tile).

### 6.1 Palette (exact)

| Name | Hex | Use |
|---|---|---|
| Paper | `#FBF8F0` | sheets, text cards, rims |
| Ultramarine | `#1F3FBF` | Quad, squares, primary scene blue, Home button |
| Deep ultramarine (night) | `#0F1F6B` | night sky, shadows tint (the hole's base is the lighter `#34489F`) |
| Vermilion | `#E8391D` | Wobble, primary buttons (Begin, Next), Wobble's frame |
| Lemon | `#FFD81F` | Tri, sun and moon, Help button, bow tie |
| Magenta | `#E0218A` | Dot, parallelograms, ch 5 accents |
| Deep magenta | `#7A1250` | ch 5 wall bay |
| Leaf green | `#2FA84F` | Audrey's dress, trapezoids, hills |
| Tangerine | `#FF8F1F` | Ro, rectangles |
| Sky | `#8FB8FF` | pentagons, hexagons, towers, ch 2 sky |
| Rose | `#F7B8D4` | diamonds, cheeks (at 50 %), dawn |
| Ink | `#1B1B2A` | eyes, mouths, small marks, text on light |
| Skin | `#F2D0B1` | all people (src/cast.js `SKIN`) |
| Audrey's hair | `#E2BD5F` | golden blonde (src/cast.js; this game mixes it toward lemon for its gouache) |
| Steel | `#D9DEE8` | scissor blades |

Piece colour by **shape kind** (fixed, so a shape is always the same colour): `sq` ultramarine; `rect2`, `rect3`, `bar` tangerine; `tri`, `tri2`, `tri3` lemon; `para`, `para2` magenta; `trap`, `trap2` leaf green; `house`, `hex`, `arrow` sky; `diamond` rose; `ell`, `ess`, `tee` deep ultramarine `#2A3A9A` lightened by the grain; `wob` vermilion (only Wobble is vermilion among pieces). Wheel wedges by fraction: half ultramarine, third leaf, quarter lemon, sixth magenta, twelfth vermilion, tall pieces tangerine. Text on lemon, sky and rose is ink; text on every other colour is paper.

**White stays dominant.** Every scene keeps at least 15 % of its area in paper white (clouds, sheets, wells, frames' rims), including the night chapters, which are lit by flat cut-paper moons, stars and lanterns, not by glow effects. The palette is the five brief colours on white plus ink, skin and four supporting tints (deep ultramarine, tangerine, sky, rose) and deep magenta for ch 5.

### 6.2 Type

Two families, both from `@fontsource`, Latin subset, OFL:

- Display: **Bowlby One** (`@fontsource/bowlby-one` 5.3.1). File `files/bowlby-one-latin-400-normal.woff2` -> `public/fonts/bowlby-one-400.woff2`. Used for the title, banner letters, puzzle titles, big button words (22 to 56 px).
- Text: **Andika** (`@fontsource/andika` 5.3.1). Files `files/andika-latin-400-normal.woff2` -> `public/fonts/andika-400.woff2`, `files/andika-latin-700-normal.woff2` -> `public/fonts/andika-700.woff2`. Story and instruction text 400, 26 px / 1.35 (never below 24); control labels 700, 17 px (never below 15); name tags 700, 17 px.

How to get them (bible rule: `npm pack` in a temp folder, never a runtime dependency): `cd $(mktemp -d) && npm pack @fontsource/bowlby-one @fontsource/andika && for f in *.tgz; do mkdir x-$f && tar xzf $f -C x-$f; done` then copy the three woff2 files and each package's `LICENSE` to `public/fonts/OFL-BowlbyOne.txt` and `public/fonts/OFL-Andika.txt`. Delete `public/fonts/fredoka-700.woff2` and `public/fonts/OFL.txt`. In `public/sw.js` replace the REQUIRED line `'/fonts/fredoka-700.woff2'` by the three new paths (all must exist in `dist`; the gate's offline step fails otherwise). `@font-face` with `font-display: swap`; preload the two used on the title (`bowlby-one-400` and `andika-400`) in `index.html`. Remove every other Fredoka reference.

### 6.3 Rendering technique (concrete recipes)

All art is made by one small module `art/paper.js`. Never CSS filters on large areas (slow on iPad).

**Cut edge** (`cutPath(loops, seed, cell)`). Take a shape's outline loops (from `lattice.outline`, in half-cell units; one half-cell unit is `cell / 2` px). For each edge: split into segments of about 0.45 cell; displace each inner split point perpendicular to the edge by a seeded random value in [-0.016, 0.016] cell; displace each corner by [-0.012, 0.012] cell in x and y; at every convex corner draw a tiny overshoot (0.02 cell) as if the scissors had gone a hair past. `seed = hash(shapeId + puzzleId + instance)` so a piece is the same on every frame and in every scene (thumbnails in the wall use the same seed, drawn smaller). Wobble: the same, but jitter doubled and a slow breathing of 1.5 % scale (3.2 s).

**Gouache texture** (`makeGrain(seed)` once at boot): a 128x128 tile of value noise (three octaves with cell sizes 2, 5 and 11 px, weights 0.2, 0.35, 0.45), normalised to mean 0, stored as a `CanvasPattern`; a second 256x256 tile of 18 soft brush streaks (long thin strokes, 140 to 230 px long, 6 to 12 px wide, alpha 0.07, angle 18 degrees, slight curve).

**Painted piece sprite** (`paintPiece(kind, orient, cell, dpr)` returns an offscreen canvas, cached by key): 1. fill the cut path with the kind colour; 2. clip to the path; 3. draw the grain tile with `globalCompositeOperation = 'multiply'`, alpha 0.16; draw the streak tile with `'screen'`, alpha 0.10 (lighter streaks); 4. add 2 to 4 dry-brush edge specks inside the rim: small paper-white arcs, alpha 0.10; 5. the **cut rim**: stroke the path with width `0.07 cell` in Paper `#FBF8F0` at alpha 0.55 with the clip still active (only the inner half shows: the white core of painted paper); 6. a **thin top-left highlight**: stroke the same path offset (-0.5 px, -0.5 px) with white alpha 0.25, clipped to the left and top edges (use a linear gradient mask from the top-left corner). Reverse side (flipped): same kind colour mixed 35 % with Paper, grain 0.10, and a 4-stroke paste streak in Paper at alpha 0.2.

**Shadow** (done in CSS `filter: drop-shadow` on the single sprite element, never on groups): resting loose piece `drop-shadow(1.5px 3px 4px rgba(15,31,107,0.32))`; held `drop-shadow(5px 12px 14px rgba(15,31,107,0.30))`; proud `drop-shadow(3px 8px 10px rgba(15,31,107,0.30))`; flat in hole `drop-shadow(0.5px 1px 1px rgba(15,31,107,0.35))`. Night scenes use `rgba(5,5,40,0.5)`. Shadow offset direction is always (+x, +y): the light is at the top left, `L = (-0.45, -0.89)`.

**The stencil sheet** (`paintSheet(loops, size, seed)`): a Paper rectangle with a few fibres (about 350 strokes, length 5 to 14 px, random angle, `rgba(120,110,90,0.05)`) and a 2 % low-frequency mottle; cut the hole with `destination-out` using the cut path; then draw the hole's inner edge: stroke the hole path with width 3 px in `rgba(15,31,107,0.35)` clipped to the sheet (the paper thickness) and a white 1 px lip on the lower-right edges; then draw the base underneath on another canvas: Deep ultramarine with the grain at alpha 0.10 and the cell grid in `rgba(255,255,255,0.08)` 1 px lines. The sheet gets a drop shadow `drop-shadow(4px 8px 10px rgba(15,31,107,0.35))` on the board layer. The sheet's four corners have tiny pushpins (circles r 6 vermilion with a white dot highlight).

**Frames and wells.** A frame around the board: two layered cut strips, outer lemon (24 px), inner ultramarine (14 px), each strip drawn as a loop of four slightly irregular strips (each strip's ends are cut at 45 degrees and overlap the neighbour, so you can see strip over strip), corner triangles in magenta (28 px). The text well (instruction card): a Paper rectangle with a scissor-cut jittered edge, 2 deg tilt, shadow as a resting piece, text ink on it.

**Characters** (`art/folk.js`): each is a set of cut-paper parts painted by the same `paintPiece` pipeline (each part is its own sprite with shadow: head, body, arms, legs, hair, props), so overlaps show real paper layering. Parts are positioned in a unit box 100 units tall; scale by the screen's character height. States are swapped parts (eyes, mouth, arm pose) plus a small transform per part; no skeleton.

**Matisse forms** (`art/forms.js`, `form(type, seed, w, h)` returns loops): `seaweed` (a spine of 7 to 11 lobes of alternating width, each lobe a rounded cubic curve with a notch), `leaf` (two arcs with a notch at the base and 2 to 3 side lobes), `coral` (5 to 8 arms of different lengths ending in round tips), `wave` (a band whose top edge is a chain of 6 to 9 half-circles of varying radius), `star` (7 to 11 irregular points with concave arcs), `clover` (four overlapping circles with a notch), `sun` (a circle with 12 to 16 short triangular rays of different lengths). Forms are big (25 to 60 % of the screen's short side), overlap each other and the screen edges, and are painted with `paintForm` (the same gouache recipe, rim at 0.04 cell).

**Light, depth and atmosphere** in every scene: a background colour field; a back layer of one or two huge forms in a slightly darker/lighter tone of the field; a middle layer of 2 to 4 forms in the chapter accents; the foreground figures and the table; a soft light patch from the top left (a radial gradient in white at alpha 0.20 from `(18 %, 12 %)`, radius 70 % of the width); under each large form a shadow offset `(+10, +16) px` blur 18 px at alpha 0.22; slow drifting paper bits (6 small shapes, 4 px/s, rotation 6 degrees/s, wrapped; off for reduced motion). Pause the loop when `document.hidden`.

### 6.4 Characters (designs, sizes, states)

| Character | Construction (unit box 100 tall) | States |
|---|---|---|
| **Audrey** (always the same girl) | **Clothes (binding, see Appendix B 30): a blue long-sleeved top with white cuffs, a leaf-green pinafore to the knee with a magenta hem, navy leggings, red shoes; no bare arms or legs.**  Head: circle r 15 skin at (0,-78). Hair: golden `#E2BD5F` cap (a half disc over the top, with two small side locks and a fringe cut) plus a **ponytail**: a long teardrop from the crown (9,-92) swinging out to (34,-66), tied with a magenta bow of two small triangles. Dress: leaf-green trapezoid (top 26, bottom 44 wide, 40 tall) with a paper-white collar triangle. Arms: tangerine-free skin strips 7 wide, mitten hands r 5. Legs: skin strips 7 wide, shoes ultramarine ovals. A 5- to 6-year-old's proportions (head 1/5 of her height). Props: the big scissors (two vermilion ring handles, steel blades, 38 long). | idle (breathing 1.5 %, 3.2 s, scissors at side), glad (arms up, big smile, hop 8 px), thinking (hand on chin, eyes up-left, head tilt 4 degrees), carry (one arm up holding a piece), cheer (jump, both arms up), snip (scissors open and close once), shy (hands behind her back) |
| **Quad** | Square 100x100 ultramarine, lemon bow tie, round ink spectacles, arms and legs as strips. | idle, glad, thinking, yawn (O mouth, one arm up) |
| **Tri** | Isosceles triangle 100 tall, lemon, leans 6 degrees, a tiny ultramarine cap, feet as ovals. | idle, glad, oops (tips 12 degrees then rights itself), talk |
| **Dot** | Circle r 50 magenta, a tangerine daisy in her hair (six petals), stubby arms, bounces. | idle (bounce 6 px, 1.1 s), glad, sleepy, offer (holds a moon slice) |
| **Ro** | Rectangle 60x150 tangerine, leaf-green tool belt, a paper-white tape measure; no mouth (drawn as a straight small line), nods. | idle, nod, carry |
| **Wobble** | The real `wob` shape (orientation 0, scaled to 120 tall), vermilion, jitter doubled; eyes uneven (one r 7, one r 5), a small unsure mouth, cheeks rose at 50 %, wobbles 2 degrees. | peek (only an edge and one eye behind the barrel), shy (eyes down), glad (hop 12 px, white dust), thinking, waiting (leans 8 degrees toward the board, hands folded), mended (arms up) |
| Festival guests | Simple paper figures in the style of Audrey: a head, hair in the `cast.js` colour and style (`mommy` long, `daddy` short, `mia` long black, `olivia` bun pale blonde, `bella` long chestnut, `hugh` short auburn, `luke` swept dark brown, `tristan` short sandy), dress or trousers in the palette; 70 to 90 units tall (the children are smaller than the grown-ups). They clap (arms move together 3 times). | idle, clap |

**Faces** (all friends): eye white circle r 6, pupil r 3.2 ink, a small white highlight r 1; mouth a 2.5 px ink stroke arc. Glad: wide arc and rose cheek circles at alpha 0.5. Sleepy: two ink arcs for eyes. Blink every 3.5 to 5 s for 120 ms. Pupils follow the active finger gently (max 2 px).

**Sizes.** Audrey is **at least 25 % of the screen height** wherever the board allows: title 30 %, story beats 42 %, place scene 32 %, puzzle landscape 34 % (left column), puzzle portrait 29 %, rest scene 36 %, phone (390x844 portrait) 14 % with the same pose. Friends 18 to 28 %.

### 6.5 Buttons, frames, motion

**Buttons** are cut paper shapes, each role its own shape, never a rounded cream pill. Every button has a Paper rim (3 px), the resting-piece shadow, and a press state (shadow shrinks, shape moves 2 px, a quiet tock). Icon on top, **word under it** (Andika 700, 17 px, or Bowlby One 22 px on the big ones). Minimum 72 px, main actions 84 px.

| Button | Shape and colour | Icon + word |
|---|---|---|
| Home | house-shaped pentagon, ultramarine, 84 | white house + **Home** |
| Begin / Continue / Next | long arrow-tab (rectangle with a pointed end), vermilion, 84 high, 220 to 300 wide | paper arrow + **Begin** / **Continue** / **Next** |
| New game | rectangle, ultramarine | picture of a folded page + **New game** |
| Help | circle, lemon | Wobble's face (or Quad's when she waits) + **Help** |
| Undo | trapezoid, tangerine | curved arrow + **Undo** |
| Turn | circle, magenta | clockwise arrow + **Turn** |
| Flip | parallelogram, leaf | double arrow + **Flip** |
| Fold | square, sky | a page folding + **Fold** |
| Sound / Voice | small square, sky; a slash across and paler paper when off (the word stays **Sound** / **Voice**, never "Off") | speaker / speech bubble + **Sound** / **Voice** |
| Grown-ups | circle, lemon, 96 | a small grown-up and child + **Grown-ups** |
| Free play | hexagon, magenta, 96 | scissors + **Free play** |
| Wall | rectangle, deep magenta, 96 | a mini wall + **Wall** |
| Stay and look / Next chapter / Free play (rest scene) | three equal 220x120 paper cards with pictures | picture + word |
| Choice cards | two equal 220x220 cards | picture + word |

Label fit rule (the bible's repeated defect): every label is measured against its button at every viewport in the test (section 9); if it does not fit, the button grows before the type shrinks.

**Motion list** (all with a reduced-motion variant: durations at most 120 ms, no loops, no drift):

| Motion | Duration and easing |
|---|---|
| piece lift | 120 ms ease-out |
| piece drop to flat | 120 ms ease-in with a 1 px settle |
| proud rock | +-1.2 degrees, 2.4 s sine loop |
| turn | 200 ms with 6 % overshoot |
| flip | 260 ms, scaleX 1 to -1 |
| hop into tray (mend) | 240 ms arc, 18 px high |
| completion | paste sweep 900 ms; sheet lifts away 700 ms (up 110 %, slight tilt); pieces blink 300 ms |
| character breathing | 3.2 s sine, 1.5 % |
| Dot's bounce | 1.1 s, 6 px |
| wiggle (hint, idle) | 400 ms, +-3 degrees, 2 cycles |
| paper wipe between scenes | 650 ms: two cut strips (vermilion then ultramarine) slide across with a 120 ms offset, covering then revealing |
| hint hand | 1.4 s eased path with a 200 ms lift and a 200 ms set-down |
| scene zoom (wall bay) | 400 ms ease-in-out |

### 6.6 Compositions of every scene (landscape 1024x768 and portrait 768x1024; percentages are of the viewport; "H" is the Home button)

**Title.** *Landscape:* ultramarine sky field; a huge lemon sun with 14 cut rays at (72 %, 22 %), radius 11 %; a leaf-green hill (cut curve) fills the bottom 38 % with a tangerine path; Matisse seaweed forms in magenta and tangerine frame the left and right edges behind the figures; two white cloud forms at (18 %, 8 %) and (88 %, 40 %). **The game name is lettered into the picture** as two lines of bunting: pennants strung between a lamp pole at (14 %, 6 %) and the pole at (94 %, 12 %), clear of Home (x < 100 px); the upper string carries S H A P E (five pennants, 72x88 each) across x 15 to 54 %, y 10 to 20 %; the lower string carries F R I E N D S (seven pennants) across x 15 to 64 %, y 25 to 36 %; letters in Bowlby One 52 px paper on pennants of ultramarine, vermilion, lemon, magenta, leaf, tangerine, sky in turn; the sun at 72 % is never covered. Figures on the hill: Audrey at x 30 % (feet at y 87 %, height 30 %, scissors raised), Quad at 46 % (24 %), Tri tipping at 57 % (19 %), Dot at 68 % (17 %), Ro at 84 % (22 %), Wobble peeking from behind a paint barrel at x 9 %, y 82 % (height 13 %). Buttons: bottom row, centre: with no save **Begin** (260x84); with a save **Continue** (260x84, under the word a 17 px line "Chapter 2: Flag Street") and **New game** (200x84); Home top-left (84), Sound and Voice top-right (72 each), Grown-ups bottom-left (96), Free play and Wall bottom-right (96 each; Wall only with a save). *Portrait:* Home top-left and Sound and Voice top-right occupy y 8 to 96 px (under 13 %), so the **bunting starts below them**: the two lines span the width at y 14 to 25 % and 27 to 38 %, pennants sized `min(112, 90 % of width / count)`; sun at (82 %, 42 %), radius 9 %, behind the hill's far edge and never covered; hill from 56 %; figures at y 52 to 88 % (heads never above 52 %): Audrey x 26 % (height 26 %), Quad 44 %, Tri 60 %, Dot 74 %, Ro and Wobble hidden behind the foreground form; buttons in two rows: row A at y 80 to 89 % (**Continue** 260x84 and **New game** 200x84 side by side, or **Begin** alone), row B at y 90 to 99 % (Grown-ups, Free play and Wall, 96 each, spaced evenly).

**Story beat** (prologue, finale beats, choices). *Landscape:* the scene's place illustration full bleed; speaker figure large on one side (the speaker's height 44 %, Audrey 42 % when she speaks); a Paper text well (26 px) in the lower third, width 58 %, with the speaker's name tag on its top-left corner; Next arrow-tab 84 px at the bottom-right; the speaker icon (replay) 72 px at the well's right. Nothing covers the faces or the sun/moon. *Portrait:* figure upper half; well in the lower third full width minus 48 px; Next at the bottom-right.

**Place** (chapter hub). *Landscape:* full-bleed place (section 6.7). Four paper **sheets** hang on a washing line across y 22 to 62 %, each 170x170, x at 20, 40, 60, 80 %, tilted by -3, 2, -2, 3 degrees, clothes-peg dots on the line; each shows her finished picture (or plain white paper) and the puzzle number (Bowlby One 22 px) in a corner; the next unsolved sheet breathes gently (1.5 %); she may choose any sheet in any order (Montessori: self-chosen). Audrey stands lower-left (x 14 %, height 32 %); the chapter's friend stands lower-right (height 28 %); Wobble at the doorstep (small, drooped) when she waits. Buttons: Home top-left, **Wall** (small, bottom-right), **Free play** (small), Sound and Voice top-right. *Portrait:* two columns of two sheets (190x190) y 18 to 58 %; figures in the lower third.

**Puzzle.** *Landscape:* left column x 0 to 200 (Home y 16, Table y 108, Undo y 204, Help y 300; Audrey at the bottom y 490 to 752, height 262 px, which is 34 %); the board frame x 212 to 812, y 16 to 752, inside it the title tab (Bowlby One 22 px, top, 44 px high) and the stencil sheet (560x640); the tray at x 824 to 1008, y 16 to 556 as a **paper envelope** (a cut paper pocket in tangerine tint with a flap) holding the loose pieces; under the tray the doorstep (a small paper step, y 566 to 650), then Sound and Voice (72 each, y 660 to 748); the floating tools appear above the selected piece. The table cloth is the scene's colour field, so loose pieces and Audrey sit on the chapter's place. After completion: Next (84) bottom-right of the board, Another way and Back to the table at the bottom-left of the board. *Portrait:* top bar y 12 to 96 (Home 84 and Table 72 left, title centre, Undo 72 and Help 84 right); board frame y 106 to 676 (720x570, the stencil sheet 680x520 inside); tray y 690 to 1012 (720x322), Audrey in its left 170 px (height 300, 29 %), pieces fill the rest; Sound and Voice sit in the tray header at its right (72 each). *Phone 390x844:* top bar 64 px with 72 px buttons overlapping the safe areas (the title hides), board frame 366x430, tray 366x280, Audrey at the left of the tray 90 px wide; pieces draw at least 28 px on their short side with 64 px hit areas.

**Choice.** *Landscape:* the place illustration blurred by a soft paper veil (a 40 % Paper layer); the friend in question at the left (height 40 %); the question in a text well above; two equal cards side by side at the centre, 220x220 each with 40 px between. *Portrait:* well on top, the cards stacked vertically (220x220), the friend behind them at the left.

**Rest** (chapter end). *Landscape:* the bay just finished at full height in the centre-left (2x2 pictures, each 190 px) on a spotlight of the bay colour; the chapter's friend and Audrey glad at the right; the three equal choice cards in a row at the bottom (220x120 each, y 82 to 98 %). *Portrait:* the bay 540 px wide at the top; figures beside it; cards in a row at the bottom (3x 220 wide, wrapped if needed to 2 + 1).

**Wall.** *Landscape:* the six cells (section 5.1) in the wall frame, each cell 304x300; Audrey small at the lower-left over the frame (height 14 %) to keep the wall visible; Home top-left. *Portrait:* two columns by three rows, each cell 340x300.

**Studio.** *Landscape:* the sheet (4:3 rectangle 600x450) at the centre-left inside the strip frame; left column: tools (Scissors, Shapes, Move, Colour, Layers) as 72 px buttons; right column: the sheets strip (thumbnails 90x68); bottom: colour swatches (8, 56 px with 72 px hit area), Undo, Copy, Bin; Dot peeks from a corner (height 22 %); Home top-left. *Portrait:* the sheet 720x540 on top; the tool row below; colours and sheets in two rows.

**Grown-ups note** (long-press the title for 1.2 s, or the Grown-ups button): a Paper card in the strip frame, four short labelled strips of paper (two by two on a tablet, in a column on a phone), as tall as its text and never taller than 80 % of the screen, so it stops above the title's buttons. *Wording (exact):* **What this teaches.** Shape names and parts, turning and flipping, symmetry, area, tiling and fractions of a circle. **Something to talk about.** How can you tell a shape will fit before you try it? **Away from the screen.** Cut a square along a diagonal. How many shapes can two triangles make? **Credits.** Drawn and coded for Audrey. Fonts: Bowlby One and Andika (SIL Open Font License). The voices are made by a computer (Supertonic 3). Close button 84 px, top-right of the card, and tap outside.

**New game dialog:** a Paper card centred, text (26 px), two equal buttons (picture + word), as in section 2.4. It appears once and only if a save exists.

### 6.7 The five places and the wall: backgrounds

| Scene | Field colour | Back forms | Middle forms | Light | Atmosphere |
|---|---|---|---|---|---|
| Title | ultramarine `#1F3FBF` | big deep-ultramarine waves along the horizon | magenta seaweed left, tangerine seaweed right, leaf hill | lemon sun with rays | two paper clouds, bunting swaying 1.5 degrees |
| 1 Cutting Room (dawn) | rose `#F7B8D4` over lemon at the bottom | pale lemon sun half-risen behind rooftops (ultramarine blocks) | the workbench (tangerine), a paint barrel, a window of sky, a vine of leaf forms | the half sun at (80 %, 52 %) | a few cream paper stars fading |
| 2 Flag Street (noon) | sky `#8FB8FF` | white huge cloud forms | street of vermilion and ultramarine house blocks with magenta doors, bunting of lemon and leaf pennants across | lemon sun at the top centre-left at (30 %, 10 %) | clouds slide at 3 px/s |
| 3 The Plaza (afternoon) | lemon `#FFD81F` | warm tangerine arches | tiled floor of ultramarine and white diamonds, a fountain of paper waves in sky and white, leaf trees | tangerine low sun at the left, long cut shadows (dark rose) | leaves drift down |
| 4 Moon Hill (dusk) | deep ultramarine `#0F1F6B` | magenta and vermilion dusk band | a leaf hill, a picnic cloth, Dot's cakes | huge lemon moon at (68 %, 28 %), radius 16 % with a ring of 20 small ticks | first paper stars fade in; a slow shooting paper dot every 40 s |
| 5 Lantern Night | a clear violet (magenta mixed with ultramarine) over a darker violet floor | the bays of the wall, each lit by a warm glow and holding the pictures she has solved (behind a puzzle, two big lanterns instead) | flat cut-paper lanterns of every colour on strings (each a paper shade over a flat lighter disc, no gradient glow) | a lemon moon quarter at (14 %, 12 %) | lanterns sway 1.5 degrees |
| Wall | white plaster (paper with a touch of lemon) | the wall cells in their frame, big cut-out leaves and algae in green, magenta, ultramarine and vermilion at the edges, festival bunting above in landscape, a tangerine floor | frame strips | a soft light from the top-left | none |
| Studio | sky | white sheet | strip frame | a gentle lamp from the top-left | none |

### 6.8 The icon and the hub tile

**App icon (512x512, `scripts/make-icons.mjs` must draw this and nothing of the old wooden style):** ultramarine `#1F3FBF` square; a lemon circle (sun) r 92 at (360, 150); a magenta right triangle with vertices (60, 440), (200, 300), (200, 440); a leaf-green rectangle (300, 330) to (460, 440) tilted 0; Wobble large and centred, vermilion (the `wob` pentagon scaled so its width is 250, placed at centre (230, 270)) with a paper-white 8 px rim and two eyes (white r 22, ink r 11, the left a little larger) and a small mouth; a drop shadow of the shapes offset (8, 14) in deep ultramarine at alpha 0.35. Maskable version: the same inside the central 80 %, background filled to the edges. `favicon.svg`: the same simplified to five shapes. `public/apple-touch-icon.png` regenerated at 180x180.

**Hub tile `meta.icon`** (160x150 SVG, no external refs): a deep ultramarine rectangle (0,0,160,150) fills the tile; lemon circle (118, 36) r 22; leaf-green rectangle (14, 104, 70, 34); vermilion Wobble at the centre (`points="52,58 100,40 128,84 96,116 40,100"`) with a white 3 px stroke and two eyes (cx 70 and 90, cy 76, r 5 white with r 2.4 ink); magenta triangle (110, 138, 142, 138, 142, 106). `meta.hue` becomes `#1F3FBF` and `meta.name` becomes `Shape Friends` (it is now "Shapes").

**Manifest and metadata:** `theme_color` and `<meta name="theme-color">` `#1F3FBF`; `background_color` `#1F3FBF`; the inline `html, body { background }` in `index.html` `#1F3FBF`; `short_name` "Shape Friends"; `description` "Cut-paper shapes, a festival wall and a lopsided friend. A calm picture game for one child and one grown-up."; README rewritten (what it is, how to play, `npm run dev`, `npm test`, `npm run build`, `node docs/design/verify.mjs`).

---

## 7. Sound spec

Everything goes through `withMix(audio, (ctx, dest, time) => ...)` from `src/sound.js`; nothing touches `src/audio.js`. Sounds are synthesized, quiet (peak gain at most 0.05 for effects, 0.012 for the ambient bed), and have one character: **paper and wooden marimba**. A global polyphony cap of 14 voices (like the old `MAX_BELLS`); build nodes only once the context is running; the first press calls `audio.unlockFromGesture()`. Two switches, both saved and both visible: **Sound** (effects and ambient) and **Voice** (spoken lines). With both off the game is fully playable; every line is also on screen.

**Piece note.** Each piece, when it goes flat, plays one marimba note chosen by its number of sides on a C major pentatonic scale: 3 sides G4 (392.00 Hz), 4 sides A4 (440.00), 5 sides C5 (523.25), 6 sides D5 (587.33), 7 sides E5 (659.25), 8 sides G5 (783.99). Wheel wedges by fraction: half C4 (261.63), third E4 (329.63), quarter G4, sixth A4, twelfth C5, tall pieces D5. Marimba = sine at f gain 0.040 decay 0.5 s + sine at 4f gain 0.006 decay 0.12 s + triangle at f/2 gain 0.014 decay 0.3 s, all with a 4 ms attack.

| Sound | Recipe |
|---|---|
| Tock (flat) | sine 196 Hz sliding to 130 Hz over 90 ms, gain 0.05; plus 20 ms noise lowpass 900 Hz, gain 0.035; plus the piece note |
| Lift | 40 ms noise bandpass 2.2 kHz Q 1, gain 0.02 |
| Table pat | 30 ms noise lowpass 500 Hz, gain 0.03 |
| Proud rustle | 250 ms noise, bandpass sliding 600 to 3200 Hz, gain 0.025 with a 30 Hz tremolo; no pitched note |
| Snip (Studio scissors, hint hand, one-cell pieces) | two clicks 30 ms apart: 15 ms noise highpass 3 kHz, gain 0.03, and a triangle 1.9 kHz 20 ms |
| Turn | sine 520 to 780 Hz over 120 ms, gain 0.02 |
| Flip | six noise pulses of 12 ms, 20 ms apart, lowpass 2 kHz, gain 0.02 |
| Paste sweep | 1.2 s noise through a lowpass sliding 400 to 1800 to 600 Hz, gain 0.02 |
| Choice card tap | a bell: sines at f, 2.4 f, 5.4 f, gains 0.03, 0.01, 0.004, decays 0.6, 0.3, 0.15 s |
| Mend hop | a quick rising pair of notes (the friend's note, then a fifth above) 80 ms apart |
| Completion | five marimba notes of the chapter's pentagon at 0.28 s spacing (degrees 1 3 5 8 10 of the scale), then a held triangle chord (three voices, root, fifth, octave) for 1.6 s at gain 0.018 |
| Wall visit | one soft chord on the bay's chapter key |
| Wobble's flip at the niche | the completion arpeggio plus a warm pad |

**Ambient bed** (only with Sound on, fades in 600 ms, out 400 ms on every scene change, stops when hidden): a sparse random marimba on the chapter pentagon at gain 0.010, two to three notes per bar, scheduled 0.5 s ahead on the audio clock. Ch 1 dawn: C pentatonic from C4, 72 bpm. Ch 2 noon: G pentatonic from G4, 84 bpm, a soft clap (noise bandpass 1.5 kHz) on the offbeat at gain 0.008. Ch 3 plaza: F pentatonic from F4, 66 bpm, plus a fountain (noise lowpass 3 kHz, gain 0.005). Ch 4 moon: D minor pentatonic from D4, 54 bpm, long notes. Ch 5 night: A pentatonic from A3, 60 bpm, with music-box ticks (sine 2.6 kHz, 20 ms). Title: C pentatonic, 66 bpm. Never a buzzer, a descending "wrong" sound or a sad sound.

**Voice.** Lines (section 2.4) via `voice.speak(text, { who })`. The line queue speaks one line at a time, cancels on scene change and on Home, never speaks over a line (a new one waits until the previous ends or she taps Next). `voice.prepare([...texts])` is called when a scene mounts, with that scene's lines, so they are ready. The narrator entry is added to `NARRATORS`. The voice credit line is in the Grown-ups note.

---

## 8. Save schema and migration

Key: `'sparkle-games:shape-friends'`, written as a **string literal** in `src/games/shape-friends/save.js` (the gate greps `src/games/shape-friends/**/*.js` for `'sparkle-...'` literals to find the key for its broken-save probe; do not build the key from pieces).

```js
{
  v: 2,
  chapter: 1,            // furthest chapter reached, 1..5
  where: { scene: 'place', chapter: 1, puzzle: null }, // scene: 'title'|'story'|'place'|'puzzle'|'rest'|'wall'|'studio'
  beats: [],             // story beats seen: 'P','F','c2','c3','c4','c5' (a fixed set of strings)
  solved: {              // by puzzle id; her own placements
    '1.1': { p: [['trap', 0, 0, 1]], ways: 1 }
  },                     // cover/mirror: [shape, orient 0-7, dx, dy]; wheel: [{ id, start }]
  current: null,         // or { id, attempt, folded, pieces: [...], rung }
  waiting: { wobble: false, twelfth: false },
  choices: { c2: 0, c4: 0 }, // 0 not asked, 1 A, 2 B
  settings: { sound: true, voice: true },
  studio: [],            // up to 36 sheets: { id, shapes: [{ poly: [[x,y]...], c, x, y, rot, flip, s }] }
  finale: false,
  tips: [],              // 'turn','flip','fold','names','right','studio'
  welcomeBack: false     // true once after migrating from v1
}
```

`current.pieces` is one entry per pool piece instance: `{ k, i, o, at, x, y, proud }` where `k` is the shape kind (or wheel id), `i` the instance index among identical kinds, `o` the orientation 0 to 7, `at` one of `'tray'`, `'table'`, `'board'`, `'doorstep'`, `x, y` the board cell offset (for `'board'`) or normalised table coordinates 0 to 1 (for `'table'`), `proud` a boolean. For wheel puzzles the entry is `{ k, i, start, ring }` with `start` 0 to 11 or `null`. Mirror: the fixed left half is not saved (it is in the data); `folded` is saved. The seed of the deal is `hash(id + attempt)`, so the tray order is not stored.

**Load (`loadSave()`)** never throws and never writes. Steps: read with `try { JSON.parse(localStorage.getItem(KEY)) } catch { null }`; if the value is not a plain object, return the default; call `sanitize`. **`sanitize(raw)` type-checks every field** (the gate injects `{"v":2,"chapter":"zz","done":7,"progress":null}` and truncated JSON, and the tag `v` cannot be trusted):

- `chapter`: integer clamped to 1..5, otherwise 1. `where`: scene must be in the allowed set, otherwise `place` or `title`.
- `beats`, `tips`: arrays; keep only strings from the fixed sets; at most 12 entries; no duplicates.
- `solved`: only keys that are known puzzle ids (20); each `p` is replayed through `lattice`/`wheel` against the puzzle's board: every placement's shape exists, `orient` is an integer 0..7, offsets are integers, every chip lies on the board and none overlaps, and the cells covered equal the board exactly (decoys allowed for 5.4); anything invalid drops that entry only. `ways` integer 1..99.
- `current`: valid only if `id` is a known puzzle and every piece is a pool member whose counts match the pool; positions integers or numbers in 0..1; otherwise `null`. A board-resting set that is not a valid non-overlapping set is dropped to the tray.
- `waiting`, `choices`, `settings`, `finale`, `welcomeBack`: coerced to booleans or the 0/1/2 set.
- `studio`: at most 36 sheets, 60 shapes per sheet, 48 points per shape, every coordinate a finite number clamped to -2000..2000, colour in the nine-colour set, `rot` 0..359, `s` 0.2..4.
- The whole payload over 200 KB keeps only `v`, `chapter`, `solved`, `settings`.
- Extra keys are discarded.

**Migration.** The old (v1) payload is `{ v: 1, unlocked, done: [ids 1..24], tips: [...] }` (an object without `v` that has a `done` array is also v1). Its 24 pictures do not exist any more, so no picture can carry over. A v1 save becomes the default v2 save with `welcomeBack: true` and `chapter: 1`; title shows **Continue** (the player had progress), Continue goes through the prologue with one extra first line (narrator: "Shape Town has been rebuilt. Come and see.") and then to chapter 1. Nothing is written until her first autosave; after that the key holds v2. A saved `v` that is not 1 or 2 (for example 99), or JSON that fails to parse, is the same as **no save**: title shows **Begin**; the first autosave overwrites it.

**Autosave** (`save.js`): writes **synchronously** after every flat placement, pick-up, turn, flip, solved picture, choice, mend, settings change and scene change (so a reload right after a placement keeps it); only Studio drawing edits are debounced to 250 ms; everything is flushed on `pagehide` and `visibilitychange`. `localStorage` writes are in `try/catch`; on failure the game continues in memory and tries again on the next change (the gate's "storage throws" probe: the game must still play and the title still render).

**`hasSave`** (drives Begin versus Continue, and `state().hasSave`) is true when any of these holds after sanitising: `chapter > 1`, `solved` has an entry, `beats` is not empty, `current` is not null, `welcomeBack` is true, or `studio` has a sheet. The default save and a save that sanitises to the default have `hasSave === false`, so the gate's junk payloads show **Begin**.

**Continue** returns to `where` (a puzzle in progress restores exactly the dealt tray and the placed pieces). **New game** (after the picture dialog) replaces the save with the default, keeping `settings` only, and lands on the **title** with **Begin** (not in the prologue).

---

## 9. Module plan, test hook, `play.mjs` and test plan

### 9.1 Modules (`src/games/shape-friends/`)

| File | Responsibility |
|---|---|
| `game.js` | `mount(root, { audio, onHome })`: builds the DOM root, the scene router, the paper-wipe transition, the main loop (one `requestAnimationFrame`, paused when hidden), `unmount`. Keeps the string `'sparkle-games:shape-friends'` out (it lives in `save.js`). |
| `lattice.js`, `shapes.js`, `puzzles.js` | Moved from `docs/design/` unchanged (ESM). |
| `wheel.js` | Wheel lattice: `cellsOf`, `solveWheel`, `snapStart(angle)`. |
| `engine.js` | Pure state: `deal(puzzle, seed)`, `drop(state, pieceId, pos)` returns flat/proud/table, `turn`, `flip`, `openChips`, `isComplete`, `undoStack`, `serialize/restore`. |
| `hint.js` | `hintFor(puzzle, state)` with a solution cache and `nextStep` for the test hook. |
| `story.js` | Chapter table, every line of section 2.4 as data (`{ id, who, text }`), shape lines, `lineFor(puzzleId, 'in'|'out', state)`. |
| `save.js` | `KEY`, `defaultSave`, `sanitize`, `migrate`, `loadSave`, `scheduleSave`, `flushSave`. |
| `scenes/` | `title.js`, `story.js` (beat player), `place.js`, `choice.js`, `puzzle.js` (all three kinds), `rest.js`, `wall.js`, `studio.js`, `grownups.js`, `dialog.js`. Each exports `enter(ctx, params)` and returns `exit()`. |
| `art/paper.js` | `cutPath`, `makeGrain`, `paintPiece`, `paintSheet`, `paintForm`, caches. |
| `art/forms.js`, `art/folk.js`, `art/scenes.js` (backgrounds of 6.7), `art/ui.js` (buttons, frames, tabs, wells), `art/icons.js` (small SVG icons for buttons) | |
| `layout.js` | `layoutFor(vw, vh, safe, puzzle, scene)` returns all rectangles (board, tray, columns, buttons) for landscape, portrait and phone; `trayPack(pieces, rect)` shelf packing; the measurement used by the tests. |
| `sound.js` | `createSounds(audio)` with the recipes of section 7 and `ambient(chapter)`. |
| `voice.js` | A thin queue around `createVoice` (one at a time, cancel, prepare). |
| `testhook.js` | `window.__sparkleTest` (9.3). |
| `meta.js` | The new icon and hue (6.8). |

Reuse unchanged: `src/press.js`, `src/kit/motion.js`, `src/kit/touch.js`, `src/cast.js`. Do **not** touch `public/voice/**`, `src/voice/**` (except the one narrator entry), `src/audio.js`, `src/gesture.js`, `src/guards.js`, `src/pwa.js`, `src/sound.js`, `vercel.json`.

Bundle: no new runtime dependency (Matter.js is removed); expected JS about 150 kB (gzip 50 kB), far below 900 kB.

### 9.2 Build order (each bullet is one or more real commits; commit as you go, never batch)

1. Move `lattice`/`shapes`/`puzzles`/`verify` into `src/` and `test/` with tests; remove the old game files and `matter-js`; the build must still compile at each commit (stub `mount` until step 5).
2. Fonts and licence files, `sw.js` REQUIRED, `index.html` colours, manifest, `save.js` with sanitize/migrate tests.
3. `art/paper.js`: draw one piece; screenshot it; **look-and-improve round 1** (edge jitter, grain strength, rim).
4. Backgrounds and forms for the title; characters (Audrey first, with all seven states, one commit per state); **round 2** on the title composition at 1024x768, 768x1024, 1366x1024, 744x1133 and 390x844.
5. Puzzle screen with the 1.1 hole: tray, drag, flat and proud; then turn, flip, undo, hint ladder, faces; **round 3** on proudness and shadows.
6. Story beats and lines (every line a commit-sized data change is fine), the place scenes (five), the choice scenes, the rest scene, the wall, the niche.
7. Wheel and mirror puzzle kinds, the Fold tool, the doorstep and mend.
8. Studio, Grown-ups, New game dialog, natural pause, finale.
9. Sound and ambient; voice queue; `testhook.js` and `scripts/play.mjs`; icons and README; **round 4** (full pass of every scene in both orientations, text fit, labels); gate; fix.

At least four full look-and-improve rounds are required (rounds 1 to 4 above) with screenshots read each time; do not skip them.

### 9.3 `window.__sparkleTest` (read-only; must not change play)

```js
window.__sparkleTest = {
  state() -> {
    scene: 'title'|'story'|'place'|'choice'|'puzzle'|'rest'|'wall'|'studio'|'grownups',
    chapter, puzzle: '1.1'|null, kind: 'cover'|'mirror'|'wheel'|null,
    placed, total,            // flat pieces and pieces still needed
    phase: 'play'|'won',
    solved: ['1.1', ...], hasSave, sound, voice,
    viewport: { w, h }
  },
  button(name) -> { x, y, w, h } | null,
    // centre-based screen pixels of: begin, continue, new, yes, keep, home, help, undo, next, another, back,
    // turn, flip, fold, table, wall, free, grownups, beat-next, sheet:<id>, card:A, card:B, stay, nextchapter
  next() -> { piece, from: {x,y}, to: {x,y}, turns, flip, tools: { turn: {x,y}, flip: {x,y} } } | null,
    // the next step of the stored solution consistent with the flat pieces; screen centres; from is the piece's
    // current centre, to is the centre where it must be dropped (already corrected for its final orientation)
  puzzles() -> [{ id, chapter, kind }],
  solution(id) -> the stored solution,
};
```
`next()` uses the same `hintFor` rung 3 logic without drawing anything. It must not select, move or animate anything. `button` returns `null` when the control is not on screen.

### 9.4 `scripts/play.mjs` (the gate contract: `export async function play({ page, shot, reload, assert, tap, drag, viewport, browser })` returns `{ solved, continued, reset }`)

Real pointer input only (`tap` = mouse down, 40 ms, up; `drag` = 12 steps). Flow, with `await page.waitForTimeout(...)` only where an animation must end (at most 700 ms):

1. `assert(state().scene === 'title')`; `shot('title')` happens in the gate. Tap **Begin** (`button('begin')`).
2. While `scene === 'story'`: tap `beat-next`. (The first tap is accepted at once; beats never wait for the voice. Tap the beat's Next, never the text.)
3. In `place`: tap `sheet:1.1`.
4. Puzzle loop (at most 40 iterations): `n = next()`; if none, break. Select by tapping `n.from`; for `n.turns` times tap `n.tools.turn`; if `n.flip` tap `n.tools.flip`; then `drag(n.from.x, n.from.y, n.to.x, n.to.y)`. After each drag wait 250 ms and `assert(state().placed` grew by one, or the picture is complete`)`. When `state().phase === 'won'`, `shot('won-1.1')`, `solved += 1`, tap `next` (this goes to the next puzzle of the chapter, never to the next chapter).
5. Repeat for `1.2` (puzzles flow 1.1 to 1.2 by `next`). `solved` must be at least 2.
6. In 1.3 (reached by `next` from 1.2) place exactly one piece, `shot('midpuzzle')`, `reload()`. Assert `state().scene === 'title'` and `button('continue')` is not null. Tap it; `assert(state().puzzle === '1.3' && state().placed === 1)`; `continued = true`.
7. `reload()` again (this reaches the title without leaving the page; **never tap Home in the script**: Home calls `onHome`, which navigates to the hub URL and would trip the gate's external-request check). Tap **New game** (`button('new')`); assert the dialog is shown (`button('yes')` is not null); `shot('newgame')`; tap `yes`; assert `state().scene === 'title'`, `state().solved.length === 0`, `state().hasSave === false` and `button('begin')` is shown; `reset = true`.
8. Return `{ solved, continued, reset }`. Every `assert` message names what was expected. The whole run takes under 80 seconds per cell (the gate has four cells and six minutes).

The script must run without voice (the gate aborts `.onnx` and `.wasm`): the game must never wait for speech to finish before accepting input.

### 9.5 Tests (`npm test` = `node --test`)

| File | What it proves |
|---|---|
| `test/lattice.test.js` | quarter-turn four times is identity; flip twice is identity; orientations dedupe; `placements` count; outline/properties for the catalogue (this is the old `verify.mjs` check) |
| `test/puzzles.test.js` | all 20 puzzles: stored solution valid and exact, solution counts equal the table in 4.1, "different one" essential, mirror halves exact, wheel solutions valid, chapters 1 and 2.1/2.2 solutions need no flip, Wobble has eight looks |
| `test/engine.test.js` | flat/proud rule, turn/flip, undo, completion, decoys, mirror and wheel drops, serialise/restore a mid-puzzle state |
| `test/hint.test.js` | from an empty tray and from random wrong flat placements, repeated `hintFor` finishes every puzzle in at most pieces + 3 steps; rung 3 target is always flat |
| `test/save.test.js` | `sanitize` on: `{}`, null, arrays, the gate's junk payloads (`{"v":2,"chapter":"zz","done":7,"progress":null}`), truncated JSON, `v: 99`, v1 payloads, oversized studio data, solved entries with overlapping chips; storage that throws on get and on set; v1 migrates to `welcomeBack`; the key literal is in `save.js` |
| `test/story.test.js` | every line has at most 12 words; no line contains "wrong", "good job", "smart" or "clever"; every shape has a name line; every puzzle has `in` and `out` |
| `test/layout.test.js` | for 1024x768, 768x1024, 1366x1024, 744x1133, 390x844: every control rectangle is at least 64 (72 for tools, 84 for main) and inside the safe area, none overlaps another, board and tray do not overlap, no scrolling extent |
| `test/sound.test.js` | the recipes use only `withMix`; peak gains are within the limits of section 7; polyphony cap |
| existing | `press.test.js`, `kit-motion.test.js`, `kit-touch.test.js`, the voice tests stay green |

Beyond node, the engineer runs (and reads the screenshots of) the gate and a browser script of their own (kept in `sparkle-studio/qa/tmp/shape-friends/`, not in the repo) that opens every scene at the five viewports and measures: every label's text width against its button, the longest line of the game (the longest is F1 and the 5.3 line) in every text well at every viewport, that no text overlaps art, and that Audrey is at least the heights of 6.4. Before finishing check the bible's "repeated defects" list one by one.

### 9.6 Gate notes (from reading `qa/gate.mjs`)

- The gate finds the storage key by grepping `src/games/shape-friends/**/*.js` for string literals that start with `sparkle-`; `save.js` must hold the literal.
- It fails if the page scrolls: use `100dvh`, `overflow: hidden`, and `overscroll-behavior: none` on the root.
- It warns on every visible `button`, `[role=button]` or `a[href]` smaller than 60 px: pieces are not buttons (they are `div`s with pointer handlers and `role="img"` plus a descriptive `aria-label`); every control is a `<button>` of at least 64 px.
- It fails on any external request and on any 4xx/5xx: no CDN fonts, no missing icons.
- The offline step needs the service worker to activate: every REQUIRED path must exist in `dist` (the three font files).
- The gate does not look wrong to me; I could not find a defect in it.

---

## Appendix A. Every puzzle in full

See section 4 for the format. Titles, difficulties and counts match `node docs/design/verify.mjs`.

#### 1.1 Little Lamp (difficulty 1, cover)

- board: `.F. / 6FC / FFF / FFF`
- pool: `{"trap":1,"rect3":2,"sq":1}`
- stored solution: `[["sq",0,1,0],["trap",0,0,1],["rect3",0,0,2],["rect3",0,0,3]]`
- different one: `trap`

#### 1.2 Sailboat (difficulty 2, cover)

- board: `..C.. / .6FC. / .3F9. / FFFFF`
- pool: `{"tri":1,"tri3":1,"trap":1,"rect3":1,"rect2":1}`
- stored solution: `[["tri3",2,2,0],["tri",1,1,1],["trap",2,1,2],["rect3",0,0,3],["rect2",0,3,3]]`
- different one: `tri3`

#### 1.3 Rocket (difficulty 2, cover)

- board: `.6C. / .FF. / 6FFC / .39.`
- pool: `{"tri2":2,"rect2":2,"tri":2}`
- stored solution: `[["tri2",0,1,0],["rect2",0,1,1],["rect2",0,1,2],["tri",1,0,2],["tri",2,3,2],["tri2",2,1,3]]`
- different one: `tri2`

#### 1.4 Wobble's Heart (difficulty 3, cover)

- board: `6C6C / FFFF / 3FF9 / .39.`
- pool: `{"tri":1,"para":1,"hex":1,"wob":1,"tri2":1}`
- stored solution: `[["tri",1,0,0],["para",1,1,0],["hex",0,2,0],["wob",3,0,1],["tri2",1,2,2]]`
- different one: `wob`

#### 2.1 Bunting (difficulty 3, cover)

- board: `FFFFFF / 393939`
- pool: `{"rect3":2,"tri2":3}`
- stored solution: `[["rect3",0,0,0],["rect3",0,3,0],["tri2",2,0,1],["tri2",2,2,1],["tri2",2,4,1]]`
- different one: `tri2`

#### 2.2 Windmill (difficulty 4, cover)

- board: `3F.6 / .36F / F9C. / 9.FC / ..F. / ..F.`
- pool: `{"tri3":4,"rect2":1}`
- stored solution: `[["tri3",0,0,0],["tri3",1,2,0],["tri3",3,0,2],["tri3",2,2,2],["rect2",1,2,4]]`
- different one: `rect2`

#### 2.3 Lightning (difficulty 5, cover)

- board: `.3FC / 6F9. / .3FC / 6F9.`
- pool: `{"para2":4}`
- stored solution: `[["para2",4,1,0],["para2",0,0,1],["para2",4,1,2],["para2",0,0,3]]`
- different one: `para2`

#### 2.4 Fox Face (difficulty 6, cover)

- board: `6C..6C / FFFFFF / 3FFFF9 / .3FF9. / ..39..`
- pool: `{"tri2":2,"wob":1,"trap":1,"rect3":1,"tri":1,"tri3":1,"ell":1,"para":1}`
- stored solution: `[["tri2",0,0,0],["wob",7,3,0],["trap",1,5,0],["rect3",0,0,1],["tri",3,3,1],["tri3",0,0,2],["ell",0,2,2],["para",5,4,2],["tri2",2,2,4]]`
- different one: `wob`

#### 3.1 Garden (difficulty 3, cover)

- board: `FFFFF / FFFFF / FF.FF`
- pool: `{"sq":6,"rect2":4}`
- stored solution: `[["sq",0,0,0],["sq",0,1,0],["sq",0,2,0],["sq",0,3,0],["sq",0,4,0],["sq",0,0,1],["rect2",0,1,1],["rect2",0,3,1],["rect2",0,0,2],["rect2",0,3,2]]`
- different one: `rect2`

#### 3.2 The Big Triangle (difficulty 4, cover)

- board: `3FFF / .3FF / ..3F / ...3`
- pool: `{"tri3":3,"tri2":1,"tri":2}`
- stored solution: `[["tri3",0,0,0],["tri3",0,2,0],["tri3",2,2,0],["tri2",2,2,2],["tri",1,3,2],["tri",0,3,3]]`
- different one: `tri3`

#### 3.3 Wobble and Twins (difficulty 6, cover)

- board: `.FC. / FFFC / FF.. / FF.. / 3F..`
- pool: `{"wob":3}`
- stored solution: `[["wob",4,1,0],["wob",3,0,1],["wob",1,0,2]]`
- different one: `wob`

#### 3.4 The Plaza Mosaic (difficulty 7, cover)

- board: `FFFFFF / FFFFFF / FF..FF / FFFFFF`
- pool: `{"wob":1,"para2":1,"tri":1,"rect2":1,"para":1,"ess":1,"trap":1,"tri2":1,"tri3":1,"bar":1}`
- stored solution: `[["wob",6,0,0],["para2",4,2,0],["tri",0,4,0],["rect2",1,5,0],["para",1,0,0],["ess",4,3,1],["trap",1,0,1],["tri2",1,1,1],["tri3",1,0,2],["bar",0,2,3]]`
- different one: `ess`

#### 4.1 The Moon Cake (difficulty 4, wheel)

- rings: 1; fixed arcs: `[]`
- pool (len = twelfths of the circle): `[{"id":"half","len":6,"count":1},{"id":"quarter","len":3,"count":3},{"id":"third","len":4,"count":1}]`
- stored solution: `[{"id":"half","start":0},{"id":"quarter","start":6},{"id":"quarter","start":9}]`
- different one: `half`

#### 4.2 Halves, Thirds and Twelfths (difficulty 5, wheel)

- rings: 1; fixed arcs: `[]`
- pool (len = twelfths of the circle): `[{"id":"half","len":6,"count":1},{"id":"third","len":4,"count":1},{"id":"quarter","len":3,"count":1},{"id":"twelfth","len":1,"count":2}]`
- stored solution: `[{"id":"half","start":0},{"id":"third","start":6},{"id":"twelfth","start":10},{"id":"twelfth","start":11}]`
- different one: `twelfth`

#### 4.3 Two Slices Missing (difficulty 7, wheel)

- rings: 1; fixed arcs: `[{"len":2,"start":0},{"len":2,"start":7}]`
- pool (len = twelfths of the circle): `[{"id":"half","len":6,"count":1},{"id":"third","len":4,"count":2},{"id":"quarter","len":3,"count":1},{"id":"sixth","len":2,"count":1},{"id":"twelfth","len":1,"count":2}]`
- stored solution: `[{"id":"third","start":2},{"id":"twelfth","start":6},{"id":"quarter","start":9}]`
- different one: `twelfth`

#### 4.4 The Round Window (difficulty 8, wheel)

- rings: 2; fixed arcs: `[]`
- pool (len = twelfths of the circle): `[{"id":"quarterA","ring":"both","len":3,"count":1},{"id":"quarterB","ring":"both","len":3,"count":1},{"id":"innerFive","ring":"in","len":5,"count":1},{"id":"outerThird","ring":"out","len":4,"count":1},{"id":"outerSixth","ring":"out","len":2,"count":1},{"id":"innerTwelfth","ring":"in","len":1,"count":1}]`
- stored solution: `[{"id":"quarterA","start":0},{"id":"quarterB","start":3},{"id":"innerFive","start":6},{"id":"outerThird","start":6},{"id":"outerSixth","start":10},{"id":"innerTwelfth","start":11}]`
- different one: `innerTwelfth`

#### 5.1 The Butterfly (difficulty 5, mirror)

- fixed left half (placements in the full 6-wide picture): `[["tri2",3,1,1],["rect2",1,2,1],["sq",0,2,0],["tri3",3,0,1]]`
- right-half board: `...F.. / ...FFF / ...F93`
- pool: `{"tri2":1,"rect2":1,"sq":1,"tri3":1}`
- stored solution: `[["rect2",1,3,0],["tri3",0,4,1],["tri2",1,4,1],["sq",0,3,2]]`
- different one: `tri3`

#### 5.2 Wobble's Mask (difficulty 7, mirror)

- fixed left half (placements in the full 6-wide picture): `[["wob",0,0,0],["para",4,1,2],["tri",1,2,1],["rect2",0,1,3],["tri2",3,0,2]]`
- right-half board: `...FC. / ...FFC / ...69C / ...FF9`
- pool: `{"wob":1,"para":1,"tri":1,"rect2":1,"tri2":1}`
- stored solution: `[["wob",4,3,0],["tri",2,3,1],["para",0,3,2],["tri2",1,5,2],["rect2",0,3,3]]`
- different one: `wob`

#### 5.3 The Running Dog (difficulty 8, cover)

- board: `...66C / ..6F9. / .6F9.. / 693F..`
- pool: `{"tri3":2,"tri2":1,"tri":2,"sq":1,"para":1}`
- stored solution: `[["tri",1,3,0],["tri2",0,4,0],["tri3",3,3,1],["tri3",1,1,1],["para",0,0,3],["tri",0,2,3],["sq",0,3,3]]`
- different one: `para`

#### 5.4 The Great Lantern (difficulty 10, cover)

- board: `.6C. / 6FFC / FFFF / FFFF / FFFF / 3FF9 / .39.`
- pool: `{"tri2":2,"wob":1,"arrow":1,"tri":1,"rect3":1,"hex":1,"tri3":1}` plus decoys `{"sq":1,"ess":1}`
- stored solution: `[["tri2",0,1,0],["wob",5,0,1],["arrow",3,1,1],["tri",2,3,1],["rect3",1,3,2],["hex",0,0,3],["tri3",3,2,5],["tri2",3,1,5]]`
- different one: `wob`

### Shape catalogue (`shapes.mjs`)

| id | name | sides | right angles | rows |
|---|---|---|---|---|
| sq | square | 4 | 4 | `F` |
| rect2 | rectangle | 4 | 4 | `FF` |
| rect3 | long rectangle | 4 | 4 | `FFF` |
| tri | small triangle | 3 | 1 | `3` |
| tri2 | middle triangle | 3 | 1 | `6C` |
| tri3 | big triangle | 3 | 1 | `3F / .3` |
| para | parallelogram | 4 | 0 | `69` |
| para2 | long parallelogram | 4 | 0 | `6F9` |
| trap | trapezoid | 4 | 0 | `6FC` |
| diamond | diamond | 4 | 4 | `6C / 39` |
| house | pentagon | 5 | 3 | `6C / FF` |
| hex | hexagon | 6 | 2 | `6C / FF / 39` |
| ell | L shape | 6 | 6 | `F. / FF` |
| wob | Wobble | 5 | 1 | `.6F / 6F9` |
| trap2 | long trapezoid | 4 | 0 | `3FF9` |
| ess | zig-zag | 8 | 8 | `.FF / FF.` |
| tee | T shape | 8 | 8 | `FFF / .F.` |
| arrow | tower | 7 | 5 | `.6C. / FFFF` |
| bar | long bar | 4 | 4 | `FFFF` |


---

## Appendix B. Where the build differs from the plan, and why

Building the game from this file showed a few flaws in the plan. Each is fixed in the game, and written down here.

1. **No floating tools.** Section 3.2 had Turn and Flip float above the selected piece. A floating control moves with the piece, so a small child (and a play script) cannot know where to press, and it can cover the very piece being turned. Turn, Flip and Fold are fixed buttons in a dock: the left column in landscape, the top bar in portrait, a strip above the tray on a phone. They are dimmed until a piece is selected. A double tap on a piece still turns it.
2. **The puzzle screen has a text well.** Section 6.6 gave the puzzle screen no place for the spoken line, yet every line must also be shown. The board column now ends with a paper well (118 px in landscape, 104 in portrait, 156 on a phone) with the speaker's name tag and a speaker button. Selecting a piece shows its shape line there (name tag: the shape's name). The frame, sheet and cell sizes in section 6.6 shrink to fit.
3. **Sound, Voice and the dock in portrait.** The 768x1024 plan put Sound and Voice in the tray header, which took tray room. They sit in the top bar beside Undo and Help (buttons 64 px, Home and Help 84), and on a 390 px phone they join the tools on their own strip between the well and the tray.
4. **The play script's `next()` returns more.** Besides `from` and `to` it returns `select` (a point inside the piece as it looks now), `turns`, `flip` and `tools`. `from` is a point inside the piece as it will look after turning, at the piece's present centre, and `to` is the matching drop point; the grab point is kept while dragging. Order: flip first, then the quarter turns. A reading from the middle of the piece would fall outside a big triangle or an L shape.
5. **The tray never re-packs.** A piece which leaves the tray leaves a gap, and returns to its own slot (also on Undo). Slots come from the piece sizes at the first deal, so a reload gives the same tray, and nothing moves under a finger.
6. **The finale is a puzzle** (id `F`, `FINALE` in `engine.js`). The gap is the Wobble-shaped hole `6F / F9 / 9.`, the five friends are its pool, and the rule "only a piece which fills it alone fits" is the flag `whole`, which makes a piece proud unless its chips equal all the open chips. Wobble starts in the tray as orientation 0, so she needs a flip and a turn (orientation 5). It uses the same screen, hints and doorstep as every puzzle. When Wobble still waits, the screen opens with Audrey's line to her and the doorstep.
7. **Save size.** Section 8 said a payload over 200 KB keeps only `v`, `chapter`, `solved` and `settings`. That would throw away a child's studio sheets after her own legal use. The sanitiser now drops the oldest studio sheets until the payload is under 200 KB, and falls back to the short form only if it is still too big.
8. **Pieces shown from the back.** A flipped piece (orientation 4 to 7) is shown pale with paste streaks while it is loose, and face-up once it is flat in the hole. This keeps the finished picture in the colour of each shape.
9. **Wheel pieces.** Slices keep upright fraction tags (1/2 1/3 1/4 1/6 1/12 5/12, all written the same way in the display font, so no glyph is thinner than another) laid over the paper, counter-turned so they always read the right way up. A slice in the tray stands with its middle line pointing up.
10. **Studio labels.** (Changed in round 3, note 49: the drawer now uses the full true names, on two lines where they are long, at 15 px.) The full name and its line are spoken when the shape is added. The Scissors button reads "Cut" in the tool column.
11. **The doorstep in portrait** is a small paper step at the right end of the tray's top edge, not beside the tray.
12. **Counting in 3.1.** After 3.1 is solved, tapping a tile counts the squares it covers out loud and puts a number badge on it (section 5.3); the final line then says how big the garden is.
13. **Continue only returns to the story.** Section 8 let `where` hold `wall` and `studio`. A shape cut in Free play before Begin then hid Begin, and Continue led back to the studio for ever. Now `where` records only a puzzle, a place or a rest scene; the wall and the studio are side trips and never decide where Continue goes (`continueTarget`, tested).
14. **Undo puts the saved fields back into the same piece objects**, so a screen that holds a piece never holds a stale copy. New game also forgets the puzzle in hand.
15. **The sun and the moon have a place of their own** (`lightFor` in `art/places.js`), chosen for each use of a place: right of the four sheets in the place scene, between the figures in a story beat, below the well in the rest scene, in the free left column in a puzzle. No sheet, figure or text well covers it. The four sheets hang in the left three quarters of the line in landscape for the same reason.
16. **A spoken line stays up long enough to read**, at least `1.8 s + 48 ms a character`, even when speech ends at once or cannot start (as under the gate, where the voice model is blocked).
17. **The prologue and finale beats paint the real wall** behind them (`buildWall`), with the niche empty until Wobble is named. The End banner sits above the wall, and the wall shrinks to leave room for three equal buttons below it.
18. **The test hook** exposes `app` only in development builds. In a production build it has `state`, `button`, `next`, `puzzles` and `solution`, and reads only.
19. **The doorstep in portrait** keeps a corner of the tray (the pieces make room for it while a friend waits), because the 104 px well above the tray would otherwise hide it.
20. **The rest scene in portrait** puts the bay at the top, Audrey beside the text at 27 % of the screen height (the spec's 25 % rule) and the friend next to her; on a phone the figures stand beside the bay.
21. **Same-place trips are one trip.** `app.go` ignores a second request for the place it is already heading to, so a double tap on the last Next cannot replace the screen under the following tap.
22. **Continue replays a chapter's arrival** (its beats, and the chapter 2 choice) if a reload cut them short; otherwise Wobble's choice could be skipped for good.
23. **The place scene's first line sits at the top** and steps aside once it is said, so it covers neither Audrey nor a friend. The yawning pause line is Quad's, so Quad stands there when it plays, whoever the chapter's friend is.
24. **`src/kit/motion.js` and `src/kit/touch.js` are deleted** with their tests: the new game uses CSS and the Web Animations API for motion and `press.js` for taps, so nothing imports them (section 1 said to keep them).

### Round 2: what the two reviews changed

25. **New game keeps her Free play sheets** (`reset()` keeps `settings` and `studio`), and a save with only studio sheets is not a story save (`hasSave` ignores them), so the title shows Begin and her cut-paper work is never in the way or lost. The dialog says so: "The wall is put away. Your cut-outs stay."
26. **A finished chapter has a way on.** When all four pictures of the chapter are solved the table shows an **All done** button (name `rest`) which opens the rest scene, and Continue from a finished chapter's table opens the rest scene directly. After the ending Continue always opens the wall, even if she last stood in chapter 5's rest scene.
27. **Help for a friend on the doorstep** has its own ladder: Quad says who waits ("Someone is waiting on the step."), then how ("Tap them, and ask them in."), then asks them in for her (mending is a kind act, not a loss). `nextStep` returns a piece she can place before it returns `mend`, so Help stays useful while other pieces remain.
28. **Every picture can be played again.** The won screen always has *Again* (labelled *Another way* when the picture has several solutions). On a phone the three won buttons are Next (wide) and two short ones, *Again* and *Table*, so that no label crosses its frame.
29. **Sound and Voice keep their words** when off (a diagonal strike and paler paper show the state, the label never reads "Off"). A tool which cannot be used yet is paler paper, not a ghost. Table has its own icon (a pegged sheet); the grid is only the Wall.
30. **Audrey's clothes (bible rule).** Blue long-sleeved top with white cuffs, a green pinafore to the knee, navy leggings, red shoes; a smooth swept fringe and one ponytail; shoulders joined by a round sleeve cap; thumbs. The open smile is a wide crescent, not a black D. Guests wear sleeves and trousers in the colour of their clothes. Tri's arms are blue so that they read against the yellow body; Ro smiles; Quad has a `wave` pose.
31. **Audrey's size.** Title (phone) 27 %, wall about 20 to 24 %, the rest scene on a phone 19 %, the portrait puzzle stands beside the tray, not inside it, the phone puzzle 17.5 %.
32. **The table shows what each picture will be**: an unsolved sheet is the flat silhouette of its pieces in one pale colour (`silhouetteCanvas`, no faces); a solved sheet is the picture in full colour. In portrait and on a phone the line of text sits above the sheets and clear of Home (`placeLayout().well`).
33. **A finished picture is named in paper** (`art/details.js`): a pale lemon halo behind it and a few cut details, wiped in from the left after the sheet lifts: the lamp's rays, the fox's nose and whiskers, the lantern's rays, cap and tassel, a moon cake's golden rim and sprinkles, the window's frame and rivets, the garden's flowers and stepping stones. The same details show on the table, the wall and the bays. Round pictures have a rim, not a halo.
34. **Wheel slices have faces** (`wedgeFace`, asleep in the tray, open in the window, glad when done), kept upright by the same counter-turn as the fraction tag. The fraction (½, ⅓, 5/12) is on a small paper tag at the rim of its slice, not across the paper. The tray of a wheel puzzle is 70 px wider so that its slices are bigger.
35. **The puzzle screen's paper**: the sheet is printed with pale cut-paper shapes in the chapter's colours, so the margins around the hole are not bare; the tray is a pale pocket with one cut strip under each row of pieces; tray pieces grow up to the size of the board's pieces; the portrait tray starts where Audrey's box ends.
36. **The wall grows with her.** Only the bays of chapters she has reached hang on it (larger, because there are fewer), with the niche; there are no blank bays. In landscape the frame sits to the right and Audrey stands in the left margin; in portrait she stands below it; on a phone the frame is high and she stands under it.
37. **The finale beats** hang the wall above a floor of their own (`extraBottom`) where the people stand and the line is read, so nothing covers Wobble's niche. In landscape the speaker stands left of the line and the guests right of it; on a tablet in portrait the speaker stands beside the line and the guests along the bottom; on a phone the line is full width and the speaker and guests stand left of Next. The End banner sits between Home and the toggles at every width. A single quiet line ("That one has its own place. Who fits this gap?") is said once if another shape rests in the niche (the only picture with the `whole` rule).
38. **Free play** has the paper colours as a drawer of pots in the right column, a larger sheet and a larger Dot; Turn and Flip are 10 px apart; Home is clear of the frame in portrait. Sheets are shown a page at a time (up to 36).
39. **Cards** use the board's strip frame, are as tall as their text (the grown-ups note and the picture dialogs are measured first), and the two New game pictures differ (an empty folded wall, a full wall).
40. **Wording.** "On the kerb" became "At the side"; a parallelogram's sides are parallel ("they never meet"); the diamond is "a square turned onto its corner. Same shape."; 4.4 adds "Each ring is cut in twelve."
41. **Small motion.** A landing piece presses down (140 ms swell and a dropping shadow). The title's bunting is a layer of its own and sways half a degree. Fold in the mirror puzzles is blue and shows its print for three seconds the first time.
42. **Not done, with reasons.** (a) The clouds do not drift: they are part of one painted background, and splitting each into its own layer was not worth the frames it costs (only the bunting sways). (b) Sound and Voice were not merged into one Settings button: both are 64 px targets with words, and one tap is simpler for her than two. (c) The tools were not moved under the board; the left column stays (in round 3 the strip of paper behind them went: the buttons are loose cut paper on the scenery). (d) The title shows her growth only in Wobble's face (unsure, shy, glad) and not as a small mural: there is no spare room for a framed mural on the hill at 390 px. (e) The picture fills the sheet as far as the frame allows (a 0.32 cell margin, cells up to 128 px) but a wide board in a tall sheet still has paper above and below it; that paper is printed with the chapter's pale shapes.

Measured, not guessed: every label was measured against its button at 1024x768, 768x1024, 1366x1024, 744x1133 and 390x844 (a script visits every scene), as were the text wells, the controls' sizes, overlaps and the page's scroll extent.

### Round 3: what the second two reviews changed

43. **Start guard.** `src/ready.js` and its test are in (copied from the studio's shared folder); `main.js` starts the game with `whenStyled(() => mount(...))`, and the stage is watched by the same `ResizeObserver` as the root.
44. **The Help wiggle** turns a piece with the CSS `rotate` property, not `transform`, so it no longer replaces the translate which positions the piece (it used to jump to the top-left corner for 0.8 s).
45. **A piece never rests under a control.** After a drop on the table `underControl` tests the piece against Sound, Voice, Turn, Flip, Undo, Help, Home, Table, Next and the well; if it overlaps one, the piece returns to its own slot in the tray. The whole piece, not only its middle, stays on the screen. An empty tap puts the chosen piece down only on the sheet or in the tray; anywhere else it lets go of it (3.2 said "tap empty table to deselect").
46. **A friend alone on the step is pointed out.** When nothing is in the tray and someone waits (3.3 with Wobble), the step glows (white, then ultramarine, so it shows on any ground), wiggles, and the friend hops. In landscape the doorstep is 118 px high and its friend 92 px.
47. **The virtue is heard and seen.** Every picture closes with a line which names the piece that was different (`oddLine`, with hand-written lines for 2.1 to 2.3, 3.2 and 4.4; 1.1 to 1.4, 2.4, 3.4, 5.2 and the wheel pictures already said it). The piece also steps forward in a lemon light. 3.1 tells the size of the garden only when she has counted it.
48. **Chapter 4.** Wheel ring slices say which ring they belong to (5/12 inner, 1/3 outer, 1/6 outer, 1/12 inner), so the tags do not add up to more than a whole; the lines say "of the inner ring". Loose slices rest with a tiny smile (a frown read as "wrong"). Tags are 15 px or more. 4.1 has a third in the box as well as a quarter, so which pieces make a whole is a real question; 4.3 has a half in the box (too big for either gap) and counts "two, four, one, two, three" aloud; 4.2 says why a quarter stays. Chance still solves 4.1 and 4.3 quickly; this is the same trade as 1.1 (the idea is the lesson, not the difficulty).
49. **Words.** The Free play drawer uses the puzzles' own shape names, on two lines where they are long. "That one has its own place. Who fits this gap?" replaces the only "not right" line. Quad, not Wobble, says "Wobble is in the picture!" in the rest scene of chapter 1 (Quad is the one standing there). The very first picture shows a paper hand once after six quiet seconds.
50. **Art.** The puzzle's hole is a flat mid-tone with a soft inner shadow, not a dark slab with streaks; the brush streak is a faint grain everywhere. The tools are loose paper (no cream card); the tray strips are plain white; the back of a flipped piece is paler by 20 %, not 38 %. A tall picture gets a frame of its own shape in portrait and on a phone, and the place shows beside it. The phone has a shorter well and a bigger tray.
51. **The Wall** hangs on white plaster with big cut-out leaves, algae and a floor (`paintWall`); the niche is lit from the start. Wall beats keep every figure on the screen (`keepIn`) and clear of Next. Her newest Free play sheet hangs beside Audrey in a small frame (`art/sheetthumb.js`) and opens Free play.
52. **The prologue** is seven different pictures: the street under bunting, the empty wall, a noon and a dawn cutting room, and a white wall of big cut-outs for the close shots (`look` and `ms/mx/os/ox` of a beat).
53. **Chapter 5's night** is a clear violet with white-lit lanterns; the bays behind the figures are her own pictures (`wallState`). Behind a puzzle it steps back to two big lanterns.
54. **The choice scene** is at full colour with two 300 px cards, the question on the floor, Wobble (or Dot) whole.
55. **Audrey:** a clearer golden hair (`#EFC942`, a local mix, `cast.js` is untouched), warmer skin and blush, ears, a short neck, mitten hands, scissors at two thirds of their length, a longer thinking mouth.
56. **Finished pictures say what they are** in paper: poles and a cord (2.1), a hub and grass (2.2), a storm cloud (2.3), a flag (3.2), a tile floor (3.3), a fountain (3.4), waves (1.2), feelers and a body (5.1), stars (1.3, 4.3, 5.2), speed lines (5.3), twelve ticks (4.2). Details stay on the sheet (a point outside is pulled to the sheet's edge).
57. **Grown-ups** is four short labelled strips (two by two on a tablet) and stops above the title's buttons; the New game dialog has 270 px cards with 28 px words.
58. **Place:** the four sheets are 196 px and spread across the line, with the sun clear on the right; on a phone Free play is in the top bar, Wall alone in the corner, All done above it.
59. **Free play** opens on a sheet with a leaf, a circle and a half circle already cut. Dot's bubble is at the top in portrait.
60. **Left alone, with reasons.** (a) The "Studio Turn is anticlockwise" finding is wrong: `rot + 90` on a canvas is clockwise, the same as the puzzle's Turn, and the shape is drawn rotated before it is mirrored, so a flipped piece also turns clockwise on screen. (b) "button('home'), button('sound') and button('voice') return null in the puzzle" is wrong: they are named and found at every size (checked in the page); the close button of a card did stay in the DOM, and now does not. (c) The 'look at this part' hint was already a lemon fill with a 5 px stroke. (d) Tray pieces keep their bright paper colour; a flipped piece is the one paler thing, because the pale back is the cue that it needs Flip. (e) The portrait board is not made taller by taking height from Audrey's row: she must stay a quarter of the height, so a tall picture gets a narrower frame instead.
