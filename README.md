# Shape Friends

A calm picture game for one child and one grown-up, made as a standalone iPad web app (a home-screen PWA).

Audrey is the paper-cutter's helper in Shape Town. Paper Day is coming and the Festival Wall is empty. She cuts and fits painted paper into the holes of white sheets, and every picture needs somebody different. The different one is always the friend who is sure they do not fit: a lopsided pentagon called Wobble.

It looks like Matisse cut-outs on a Bauhaus table: big scissor-cut gouache paper in ultramarine, vermilion, lemon, magenta and leaf green on white, with real paper edges and one soft light from the top left. Everything is drawn in code (canvas 2D); there are no pictures to download.

## How it plays

- **Title.** Begin, or Continue with a line saying where she was, and New game (asked once, with pictures and a voice). A long press on the picture, or the Grown-ups button, opens a note for adults.
- **Five chapters**, each with its own place, hour and weather, and one new idea: names and corners, turning and flipping, covering and tiling, fractions of a circle, symmetry and the tangram. Twenty puzzles in all, easy to hard, and the last two make an adult pause.
- **The paper is the control of error.** A piece that fits the hole drops in flat with a soft tock. One that does not rests proud, rocking a little, with its shadow wide. Nothing is red, nothing buzzes, nothing is scored.
- **Two real choices**, both safe and mendable: who marches in front, and whether the smallest slice goes in the moon. A friend left waiting sits on the doorstep until she asks again.
- **The Festival Wall** gathers every finished picture exactly as she placed the pieces. The empty niche in the middle turns out to be Wobble-shaped.
- **Free play**: a cut-paper studio from the start. Cut a loop with a finger or take a shape from the drawer, then move, turn, flip, size, recolour and layer it. Sheets are saved by themselves.
- **Help** is graded and costs nothing: look here, this one goes there, let me show you.
- Every line is spoken and written. Voice and sound can be switched off and the game is fully playable silent. Nothing starts by itself: each chapter ends at a quiet scene with three equal choices.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # node --test: lattice, puzzles, engine, hints, save, story, layout, sound, studio
npm run build      # vite build, then stamps the service worker
npm run icons      # redraws public/icons and the apple touch icon
npm run verify    # re-solves all 20 puzzles and checks the design rules
```

The design, the story and every puzzle are written down in `docs/DESIGN.md`.

### How it is built

`src/games/shape-friends/`

- `lattice.js`, `shapes.js`, `puzzles.js`: the paper lattice (a square grid cut by both diagonals into four chips), the 19 shapes, and the 20 puzzles with stored solutions. One copy of the data.
- `engine.js`: the pure rules (flat or proud, turn, flip, undo, wheel wedges, hints, restore). No DOM.
- `save.js`: the v2 save with a sanitiser that never throws and a v1 migration.
- `story.js`: every line, at most 12 words each.
- `art/`: paper painting (`paper.js`), Matisse forms, the folk, the places, buttons and icons, the cut details of a finished picture (`details.js`) and a Free play sheet drawn small (`sheetthumb.js`).
- `scenes/`: title, story beats, place, choice, puzzle, rest, wall, studio, and the overlays.

### Test hook and play script

`window.__sparkleTest` lets a script find what to do next: `state()`, `button(name)`, `next()`, `puzzles()`, `solution(id)`. It only reads. `scripts/play.mjs` uses it to play with real pointer input: it finishes 1.1 and 1.2, reloads in the middle of 1.3 and checks Continue, then checks New game. Run it through the gate in the studio repo: `node qa/gate.mjs shape-friends`.

## Credits

Drawn and coded for Audrey. Fonts: Bowlby One and Andika (SIL Open Font License, copies in `public/fonts`). The voices are made by a computer (Supertonic 3).
