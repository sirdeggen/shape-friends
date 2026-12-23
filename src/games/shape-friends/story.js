// The words and the shape of the story. Every line is at most 12 words and is both spoken and shown.
// who: 'narrator' or a cast id for the voice; 'quad', 'tri', 'dot', 'wobble' borrow cast voices (see VOICE_OF).
import { SHAPES } from './shapes.js';

export const VOICE_OF = { narrator: 'narrator', audrey: 'audrey', quad: 'daddy', tri: 'hugh', dot: 'mia', wobble: 'mommy', ro: 'narrator' };
export const NAME_OF = { narrator: 'Storyteller', audrey: 'Audrey', quad: 'Quad', tri: 'Tri', dot: 'Dot', wobble: 'Wobble', ro: 'Ro' };

export const CHAPTERS = [
  { n: 1, name: 'Paper Day', place: 'The Cutting Room', friend: 'quad', puzzles: ['1.1', '1.2', '1.3', '1.4'], field: '#FFD81F' },
  { n: 2, name: 'Flag Street', place: 'Flag Street', friend: 'tri', puzzles: ['2.1', '2.2', '2.3', '2.4'], field: '#8FB8FF' },
  { n: 3, name: 'The Plaza', place: 'The Plaza', friend: 'dot', puzzles: ['3.1', '3.2', '3.3', '3.4'], field: '#2FA84F' },
  { n: 4, name: 'Moon Hill', place: 'Moon Hill', friend: 'dot', puzzles: ['4.1', '4.2', '4.3', '4.4'], field: '#0F1F6B' },
  { n: 5, name: 'Lantern Night', place: 'Lantern Night', friend: 'quad', puzzles: ['5.1', '5.2', '5.3', '5.4'], field: '#7A1250' },
];
export const chapterOf = (puzzleId) => Number(puzzleId[0]);
export const PUZZLE_IDS = CHAPTERS.flatMap((c) => c.puzzles);

const L = (who, text) => ({ who, text });

/** Every one-off line. Ids are stable. */
export const LINES = {
  COUNT_TIP: L('quad', 'Tap a tile to count the squares.'),
  P0: L('narrator', 'Shape Town has been rebuilt. Come and see.'),
  P1: L('narrator', 'Every year, Shape Town makes one big picture for Paper Day.'),
  P2: L('narrator', 'It hangs on the Festival Wall. This year, the wall is empty.'),
  P3: L('quad', 'Hello, Audrey. The paper-cutter is ill. You have the big scissors.'),
  P4: L('quad', 'Our picture is made of friends. Let us begin.'),
  P5: L('narrator', 'Behind the paint barrel, someone small is watching.'),
  P6: L('wobble', 'I am not a square. I am not a circle. I wobble.'),
  P7: L('audrey', 'Hello. I am Audrey. Come and watch.'),

  C1_PLACE: L('quad', 'Pick any paper picture on the table.'),

  C2_A: L('narrator', 'At noon, Flag Street gets ready for the parade.'),
  C2_B: L('tri', 'Flags march in front. Only neat shapes march in front.'),
  C2_Q: L('narrator', 'Where should Wobble march?'),
  C2_RA: L('wobble', 'In front? Me? My knees wobble!'),
  C2_RB: L('wobble', 'That is all right. I will watch from here.'),
  MEND_WOBBLE: L('audrey', 'Wobble, will you march with us?'),
  MEND_WOBBLE_R: L('wobble', 'Yes, please! Thank you for asking again.'),
  TURN_TIP: L('tri', 'Tap a shape. Then tap the turn arrow.'),
  FLIP_TIP: L('narrator', 'Some shapes have a mirror twin. Tap the flip arrows.'),

  C3_A: L('narrator', 'In the afternoon, the plaza floor needs new tiles.'),
  C3_B: L('quad', 'Cover the floor with no gaps and no overlaps.'),

  C4_A: L('narrator', 'At dusk, Dot carries moon cakes up the hill.'),
  C4_B: L('dot', 'A moon cake is a circle. We cut it into equal slices.'),
  C4_PRE: L('dot', 'This is Little Slice. She is only one twelfth.'),
  C4_Q: L('narrator', 'Does Little Slice go in the moon?'),
  C4_RA: L('dot', 'Little Slice fits! Every slice has a name.'),
  C4_RB: L('dot', 'All right. She will wait in the box.'),
  MEND_SLICE: L('audrey', 'Little Slice, will you come into the moon?'),
  MEND_SLICE_R: L('dot', 'Yes! Now the moon can be whole.'),

  C5_A: L('narrator', 'Tonight the lanterns are lit. The wall must be finished.'),
  C5_B: L('quad', 'Fold a paper and both halves match. That is symmetry.'),
  FOLD_TIP: L('narrator', 'Tap Fold to see the left half on the right.'),

  F1: L('narrator', 'The wall is full, except for one gap in the middle.'),
  F2: L('quad', 'That gap was cut long ago. Nobody knew whose it was.'),
  F3: L('audrey', 'I think I know whose it is.'),
  F4: L('wobble', 'It is exactly my shape. It was always mine.'),
  F5: L('quad', 'Paper Day can begin.'),
  F6: L('narrator', 'Lanterns glow. Friends come from every street.'),
  F7: L('audrey', 'Look what we made together.'),
  F_MEND: L('audrey', 'Wobble, will you come to the wall?'),

  NEW_Q: L('narrator', 'Start a new story? The wall is put away. Your cut-outs stay.'),
  PAUSE: L('quad', 'I am yawning. Shall we have supper and rest?'),
  HINT1: L('wobble', 'Look at this part.'),
  HINT2: L('wobble', 'This one goes there.'),
  HINT3: L('wobble', 'Let me show you.'),
  F_NOTSHAPE: L('quad', 'That one has its own place. Who fits this gap?'),
  HINT_MEND: L('quad', 'Someone is waiting on the step.'),
  HINT_MEND2: L('quad', 'Tap them, and ask them in.'),
  HINT_LIFT: L('wobble', 'Try this one somewhere else.'),
  STUDIO: L('dot', 'Cut anything you like. The paper is yours.'),
  FULL: L('narrator', 'The sheet is full.'),
  REST_1A: L('quad', 'Look. The first bay of the wall is full.'),
  REST_1B: L('quad', 'Wobble is in the picture!'),
  REST_2: L('quad', 'The parade has begun. Listen to the flags.'),
  REST_3: L('dot', 'Water is dancing in the fountain. Come and see.'),
  REST_4: L('narrator', 'The moon is up. The hill is quiet.'),
  REST_5: L('quad', 'The Great Lantern is lit.'),
  W_FIT: L('wobble', 'I fit. I really, really fit!'),
};

/** Story beats: one illustration each. show[0] is the picture's main figure unless `who` is another. */
const B = (id, place, show, extra = {}) => ({ id, place, show, ...LINES[id], ...extra });
export const BEATS = {
  // each beat of the prologue is its own picture: a different place or light, a different distance from the people
  // look: which cutting room (dawn, noon, white); ms/os: height of the main and other figure as a fraction of the screen; mx/ox: where they stand
  P: [
    B('P1', 2, ['quad', 'audrey'], { mood: 'idle', ms: 0.5, mx: 0.27, os: 0.4, ox: 0.68 }),
    B('P2', 1, ['audrey', 'quad'], { mood: 'idle', wall: true }),
    B('P3', 1, ['quad', 'audrey'], { look: 'noon', ms: 0.54, mx: 0.28, os: 0.34, ox: 0.78 }),
    B('P4', 1, ['quad', 'audrey'], { ms: 0.42, mx: 0.28, os: 0.42, ox: 0.76 }),
    B('P5', 1, ['audrey', 'wobble'], { look: 'white', peek: true, mood: 'thinking', ms: 0.56, mx: 0.26, os: 0.34, ox: 0.74 }),
    B('P6', 1, ['wobble', 'audrey'], { look: 'white', peek: true, ms: 0.5, mx: 0.46, os: 0.3, ox: 0.84 }),
    B('P7', 1, ['audrey', 'wobble'], { look: 'noon', mood: 'glad', ms: 0.58, mx: 0.3, os: 0.34, ox: 0.72 }),
  ],
  c2: [B('C2_A', 2, ['tri', 'audrey']), B('C2_B', 2, ['tri', 'audrey'])],
  c3: [B('C3_A', 3, ['quad', 'audrey']), B('C3_B', 3, ['quad', 'audrey'])],
  c4: [B('C4_A', 4, ['dot', 'audrey']), B('C4_B', 4, ['dot', 'audrey'], { mood: 'offer' })],
  c5: [B('C5_A', 5, ['quad', 'audrey']), B('C5_B', 5, ['quad', 'audrey'])],
  F: [
    B('F1', 5, ['audrey'], { wall: true }),
    B('F2', 5, ['quad', 'audrey'], { wall: true }),
    B('F3', 5, ['audrey', 'wobble'], { wall: true, mood: 'thinking' }),
  ],
  F2: [
    B('F4', 5, ['wobble', 'audrey'], { wall: true, mood: 'glad' }),
    B('F5', 5, ['quad', 'audrey'], { wall: true }),
    B('F6', 5, ['audrey', 'dot'], { wall: true, mood: 'glad', guests: true }),
    B('F7', 5, ['audrey', 'quad'], { wall: true, mood: 'cheer', guests: true }),
  ],
};
export const BEAT_ORDER = ['P', 'c2', 'c3', 'c4', 'c5', 'F', 'F2'];
export const BEAT_KEYS = ['P', 'F', 'c2', 'c3', 'c4', 'c5'];

/** Lines on entering and leaving each puzzle. */
export const PUZ = {
  '1.1': { in: [L('quad', 'This lamp has lost its paper. Fill the dark hole.')], out: [L('quad', 'The trapezoid is the shade. It has four sides.')] },
  '1.2': { in: [L('tri', 'The boat needs one big sail and one small sail.')], out: [L('tri', 'The big triangle catches the wind. Three sides, three corners.')] },
  '1.3': { in: [L('dot', 'The rocket needs a nose, a body, fins and a flame.')], out: [L('dot', 'Two middle triangles: one is the nose, one is the flame.')] },
  '1.4': { in: [L('wobble', 'None of your shapes fit that heart. Not like me, anyway.'), L('narrator', 'One piece is not like the others. Which one?')], out: [L('narrator', 'The heart needed Wobble. Five sides, and lopsided.')] },
  '2.1': { in: [L('dot', 'The bunting needs three flags. Turn each one to fit.')], out: [L('narrator', 'Turning does not change a shape. It changes where it points.'), L('dot', 'Only the triangles could be the flags.')] },
  '2.2': { in: [L('quad', 'Four sails, one shape. Turn each a different way.')], out: [L('quad', 'Each sail is a quarter turn from the next.'), L('quad', 'Only the rectangle could be the pole.')] },
  '2.3': { in: [L('tri', 'Make the lightning bolt for the parade flag.')], out: [L('narrator', 'Flipping turns a shape over. It gives the mirror twin.'), L('tri', 'Two turned, two flipped: one bolt.')] },
  '2.4': { in: [L('dot', 'The fox is our parade mascot. Fill its face.')], out: [L('wobble', "I made the fox's cheek.")] },
  '3.1': { in: [L('quad', 'Cover the garden. Then tap a tile to count the squares.')], out: [L('quad', 'The garden is {n} squares big.'), L('quad', 'Big tiles cover the same space with fewer pieces.')] },
  '3.2': { in: [L('tri', 'Make me big! Build one big triangle from smaller ones.')], out: [L('tri', 'Small triangles can build a big triangle.'), L('tri', 'The three big triangles made its corners.')] },
  '3.3': { in: [L('narrator', 'Wobble has mirror twins. Together they fill the space.')], out: [L('narrator', 'Shapes that fit with no gaps tessellate.')] },
  '3.4': { in: [L('dot', 'The mosaic needs ten pieces. Not one is the same!')], out: [L('quad', 'Ten different friends, one mosaic. Each was needed.')] },
  '4.1': { in: [L('dot', 'Fill the moon. Which slices make one whole?')], out: [L('dot', 'A half and two quarters make one whole moon.'), L('dot', 'A quarter and a third are left for me!')] },
  '4.2': { in: [L('narrator', 'Make a whole moon. Each slice has its own name.')], out: [L('narrator', 'A third is one of three equal slices.'), L('narrator', 'A twelfth is one of twelve.'), L('narrator', 'The quarter stays in the box this time.')] },
  '4.3': { in: [L('dot', 'The moon has two gaps. Fill each gap exactly.')], out: [L('dot', 'Two, four, one, two, three make twelve twelfths.'), L('dot', 'Twelve twelfths: one whole moon.')] },
  '4.4': { in: [L('quad', 'The window has two rings. Some slices stand tall in both.'), L('quad', 'Each ring is cut in twelve. Count each ring on its own.')], out: [L('quad', 'Two rings, one window. Everyone fits.'), L('quad', 'The smallest slice finished the inner ring.')] },
  '5.1': { in: [L('quad', 'Butterfly wings match. Build the right half to match the left.')], out: [L('quad', 'The crease is a line of symmetry. Both sides match.')] },
  '5.2': { in: [L('wobble', 'Make my mask. My shape will need to flip.')], out: [L('wobble', 'I flipped, and I am still me.')] },
  '5.3': { in: [L('quad', 'A tangram has seven shapes. Use them all.'), L('narrator', 'Tangrams come from China, long ago.')], out: [L('narrator', 'Seven shapes, one dog. He is running home.')] },
  '5.4': { in: [L('quad', 'Ten pieces, but the lantern needs only eight.')], out: [L('quad', 'The Great Lantern is lit.')] },
};
/** Pictures whose closing line already says who the different piece was (or whose line does it in a better way). */
const ODD_SAID = new Set(['2.4', '3.1', '3.4', '5.2']);
const ODD_TEMPLATES = ['The {name} was needed here.', 'Nobody else could be the {name}.', 'This picture needed the {name}.'];
/**
 * The closing line which names the piece that was different from the rest, so that "everyone is needed" is
 * something she hears about the picture she has just made. Null when the picture's own lines say it already.
 */
export function oddLine(puzzle) {
  if (!puzzle.odd || ODD_SAID.has(puzzle.id)) return null;
  const name = shapeName(puzzle.odd);
  const said = (PUZ[puzzle.id]?.out || []).map((l) => l.text).join(' ').toLowerCase();
  const word = name.toLowerCase().replace(/ (shape)$/, '');
  if (said.includes(word) || said.includes(word.split(' ').pop())) return null;
  const t = ODD_TEMPLATES[(puzzle.id.charCodeAt(0) + puzzle.id.charCodeAt(2)) % ODD_TEMPLATES.length];
  const text = t.replace('{name}', name);
  return { who: 'narrator', text: text[0].toUpperCase() + text.slice(1) };
}
export const REST = {
  1: [LINES.REST_1A, LINES.REST_1B],
  2: [LINES.REST_2],
  3: [LINES.REST_3],
  4: [LINES.REST_4],
  5: [LINES.REST_5],
};

/** One short, true line per shape, spoken when its name tag is tapped. */
export const SHAPE_LINES = {
  sq: 'Square. Four equal sides and four right angles.',
  rect2: 'Rectangle. Four sides, four right angles.',
  rect3: 'Rectangle. Four sides, four right angles.',
  bar: 'Rectangle. Four sides, four right angles.',
  tri: 'Triangle. Three sides and three corners.',
  tri2: 'Triangle. Three sides and three corners.',
  tri3: 'Triangle. Three sides and three corners.',
  para: 'Parallelogram. Opposite sides are parallel: they never meet.',
  para2: 'Parallelogram. Opposite sides are parallel: they never meet.',
  trap: 'Trapezoid. Four sides, and one pair of parallel sides.',
  trap2: 'Trapezoid. Four sides, and one pair of parallel sides.',
  diamond: 'Diamond. A square turned onto its corner. Same shape.',
  house: 'Pentagon. Five sides.',
  hex: 'Hexagon. Six sides.',
  ell: 'L shape. Six sides, and one corner points in.',
  tee: 'T shape. Eight sides.',
  ess: 'Zig-zag. Eight sides.',
  arrow: 'Tower. Seven sides.',
  wob: 'Wobble. Five sides and no line of symmetry.',
};
export const RIGHT_ANGLE_LINE = 'A right angle is a square corner.';
/** the fraction word for a wheel piece id */
export const WHEEL_NAMES = {
  half: ['half', '1/2'], third: ['third', '1/3'], quarter: ['quarter', '1/4'], sixth: ['sixth', '1/6'], twelfth: ['twelfth', '1/12'],
  quarterA: ['quarter', '1/4'], quarterB: ['quarter', '1/4'], innerFive: ['five twelfths', '5/12 inner'], outerThird: ['third', '1/3 outer'], outerSixth: ['sixth', '1/6 outer'], innerTwelfth: ['twelfth', '1/12 inner'],
};
export const WHEEL_LINES = {
  half: 'Half. Two halves make a whole.',
  third: 'A third is one of three equal slices.',
  quarter: 'A quarter is one of four equal slices.',
  sixth: 'A sixth is one of six equal slices.',
  twelfth: 'A twelfth is one of twelve.',
  innerFive: 'Five twelfths of the inner ring.',
  outerThird: 'A third of the outer ring.',
  outerSixth: 'A sixth of the outer ring.',
  innerTwelfth: 'A twelfth of the inner ring.',
};
export function nameLine(kind) {
  if (SHAPE_LINES[kind]) return SHAPE_LINES[kind];
  const base = kind.replace(/^(quarter)[AB]$/, '$1').replace(/^outer(Third|Sixth)$/, (_, a) => a.toLowerCase()).replace(/^inner(Twelfth)$/, 'twelfth');
  return WHEEL_LINES[kind] || WHEEL_LINES[base] || '';
}
export const shapeName = (kind) => (SHAPES[kind] ? SHAPES[kind].name : (WHEEL_NAMES[kind] || [kind])[0]);

export const UI = {
  grownups: {
    teaches: 'Names and parts of shapes (sides, corners, right angles), turning and flipping, building big shapes from small ones, symmetry, covering a space and counting its area, tiling with no gaps, and fractions of a circle.',
    talk: 'How can you tell a shape will fit before you try it?',
    away: 'Cut a square of paper along a diagonal. How many different shapes can you make with the two triangles?',
    credits: 'Drawn and coded for Audrey. Fonts: Bowlby One and Andika, SIL Open Font License.',
  },
};

/** The line for a puzzle, with {n} filled in. */
export function fill(text, vars = {}) {
  return text.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}
export function puzzleLines(id, which, vars = {}) {
  const entry = PUZ[id];
  if (!entry) return [];
  return entry[which].map((l) => ({ ...l, text: fill(l.text, vars) }));
}

export function everyLine() {
  const all = [...Object.values(LINES)];
  for (const e of Object.values(PUZ)) all.push(...e.in, ...e.out);
  for (const list of Object.values(REST)) all.push(...list);
  return all;
}
