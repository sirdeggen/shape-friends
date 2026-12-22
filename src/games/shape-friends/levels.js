// Every picture lives in a 0..100 box. Pieces are listed back to front (that is the draw order).
// k kind, x/y centre, w/h unrotated size, c colour, r target quarter-turns clockwise,
// turn = taps needed (the piece starts at r - turn), side = tray on team levels.
const P = (id, k, x, y, w, h, c, extra = {}) => ({ id, k, x, y, w, h, c, r: 0, turn: 0, ...extra });

/** How each finished friend comes alive (each has a matching animation in game.css). */
export const ALIVE = ['hop', 'wiggle', 'sway', 'float', 'spin', 'flap', 'swim', 'twinkle', 'chug', 'prance'];

export const WORLDS = [
  { id: 1, key: 'meadow' },
  { id: 2, key: 'garden' },
  { id: 3, key: 'sky' },
  { id: 4, key: 'rainbow' },
];

export const levels = [
  // World 1, Meadow: colour-tinted outlines, slots glow on grab, no turning.
  {
    id: 1, world: 1, name: 'cupcake', outline: 'color', help: 'glow', alive: 'hop',
    faces: [{ x: 50, y: 72, s: 26 }],
    pieces: [
      P('frost', 'dome', 50, 42, 64, 34, 'pink'),
      P('cup', 'cup', 50, 72, 52, 28, 'peach'),
    ],
  },
  {
    id: 2, world: 1, name: 'ice cream', outline: 'color', help: 'glow', alive: 'wiggle',
    faces: [{ x: 50, y: 46, s: 26 }],
    pieces: [
      P('cone', 'tri', 50, 74, 34, 36, 'peach', { r: 2 }),
      P('scoop', 'circle', 50, 46, 42, 34, 'mint'),
      P('top', 'circle', 50, 24, 30, 26, 'pink'),
    ],
  },
  {
    id: 3, world: 1, name: 'caterpillar', outline: 'color', help: 'glow', alive: 'wiggle',
    faces: [{ x: 76, y: 44, s: 24 }],
    pieces: [
      P('a', 'circle', 22, 62, 24, 24, 'mint'),
      P('b', 'circle', 40, 54, 24, 24, 'lilac'),
      P('c', 'circle', 58, 58, 24, 24, 'pink'),
      P('head', 'circle', 76, 44, 30, 30, 'lemon'),
    ],
  },
  {
    id: 4, world: 1, name: 'mushroom cottage', outline: 'color', help: 'glow', alive: 'hop',
    faces: [{ x: 50, y: 40, s: 24 }],
    pieces: [
      P('stem', 'rect', 50, 66, 36, 38, 'cream'),
      P('cap', 'dome', 50, 36, 76, 40, 'rose'),
      P('window', 'heart', 50, 66, 18, 16, 'lemon'),
      P('bush', 'cloud', 50, 86, 64, 20, 'mint'),
    ],
  },
  {
    id: 5, world: 1, name: 'sailboat', outline: 'color', help: 'glow', alive: 'sway',
    faces: [{ x: 50, y: 77, s: 20 }],
    pieces: [
      P('sun', 'circle', 82, 18, 22, 22, 'lemon'),
      P('sail', 'tri', 42, 44, 34, 44, 'pink'),
      P('jib', 'tri', 66, 50, 22, 32, 'lilac'),
      P('hull', 'cup', 50, 77, 72, 22, 'peach'),
    ],
  },
  {
    id: 6, world: 1, name: 'flower', outline: 'color', help: 'glow', alive: 'sway',
    faces: [{ x: 50, y: 40, s: 22 }],
    pieces: [
      P('stem', 'rect', 50, 80, 14, 32, 'mint'),
      P('p1', 'circle', 50, 19, 26, 26, 'pink'),
      P('p2', 'circle', 71, 40, 26, 26, 'lilac'),
      P('p3', 'circle', 50, 61, 26, 26, 'peach'),
      P('p4', 'circle', 29, 40, 26, 26, 'sky'),
      P('centre', 'circle', 50, 40, 28, 28, 'lemon'),
    ],
  },
  // World 2, Garden: white outlines, so shape and size decide. Identical pieces swap freely.
  {
    id: 7, world: 2, name: 'bunny', outline: 'plain', help: 'glow', alive: 'hop',
    faces: [{ x: 50, y: 42, s: 26 }],
    pieces: [
      P('earL', 'circle', 40, 18, 14, 30, 'lilac'),
      P('earR', 'circle', 60, 18, 14, 30, 'lilac'),
      P('body', 'circle', 50, 72, 46, 38, 'cream'),
      P('head', 'circle', 50, 42, 36, 32, 'cream'),
    ],
  },
  {
    id: 8, world: 2, name: 'owl', outline: 'plain', help: 'glow', alive: 'wiggle',
    faces: [{ x: 50, y: 46, s: 30 }],
    pieces: [
      P('earL', 'tri', 34, 24, 16, 18, 'lilac'),
      P('earR', 'tri', 66, 24, 16, 18, 'lilac'),
      P('body', 'circle', 50, 56, 54, 60, 'violet'),
      P('wingL', 'drop', 24, 62, 18, 30, 'peach', { r: 2 }),
      P('wingR', 'drop', 76, 62, 18, 30, 'peach', { r: 2 }),
    ],
  },
  {
    id: 9, world: 2, name: 'rainbow', outline: 'plain', help: 'glow', alive: 'float',
    faces: [{ x: 16, y: 72, s: 16 }, { x: 84, y: 72, s: 16 }],
    pieces: [
      P('outer', 'arch', 50, 50, 84, 42, 'pink'),
      P('mid', 'arch', 50, 58, 58, 29, 'lemon'),
      P('inner', 'arch', 50, 63.5, 36, 18, 'sky'),
      P('cloudL', 'cloud', 16, 72, 28, 20, 'cream'),
      P('cloudR', 'cloud', 84, 72, 28, 20, 'cream'),
    ],
  },
  {
    id: 10, world: 2, name: 'castle', outline: 'plain', help: 'soft', alive: 'hop',
    faces: [{ x: 50, y: 66, s: 22 }],
    pieces: [
      P('towerL', 'rect', 24, 68, 18, 36, 'pink'),
      P('towerR', 'rect', 76, 68, 18, 36, 'pink'),
      P('keep', 'rect', 50, 64, 34, 44, 'cream'),
      P('roofL', 'tri', 24, 42, 24, 18, 'lilac'),
      P('roofR', 'tri', 76, 42, 24, 18, 'lilac'),
      P('roof', 'tri', 50, 30, 38, 22, 'violet'),
    ],
  },
  {
    id: 11, world: 2, name: 'kitten', outline: 'plain', help: 'soft', alive: 'wiggle',
    faces: [{ x: 50, y: 44, s: 28, mouth: false }],
    pieces: [
      P('tail', 'drop', 80, 70, 16, 30, 'peach', { r: 1 }),
      P('earL', 'tri', 34, 24, 18, 20, 'peach'),
      P('earR', 'tri', 66, 24, 18, 20, 'peach'),
      P('body', 'circle', 50, 78, 44, 28, 'peach'),
      P('head', 'circle', 50, 46, 46, 40, 'peach'),
      P('nose', 'heart', 50, 56, 16, 14, 'rose'),
    ],
  },
  {
    id: 12, world: 2, name: 'tree friends', outline: 'plain', help: 'soft', alive: 'sway', team: true,
    faces: [{ x: 50, y: 78, s: 18 }, { x: 20, y: 46, s: 18 }, { x: 80, y: 46, s: 18 }],
    pieces: [
      P('trunkL', 'rect', 20, 72, 14, 30, 'peach', { side: 'pink' }),
      P('topL', 'cloud', 20, 44, 36, 30, 'mint', { side: 'pink' }),
      P('trunkR', 'rect', 80, 72, 14, 30, 'peach', { side: 'purple' }),
      P('topR', 'cloud', 80, 44, 36, 30, 'lilac', { side: 'purple' }),
      P('house', 'rect', 50, 76, 30, 26, 'cream', { side: 'pink' }),
      P('roof', 'tri', 50, 56, 36, 18, 'rose', { side: 'purple' }),
      P('star', 'star', 14, 14, 18, 18, 'lemon', { side: 'pink' }),
      P('heart', 'heart', 86, 14, 18, 16, 'pink', { side: 'purple' }),
    ],
  },
  // World 3, Starry Sky: some pieces arrive turned. Tap to turn them.
  {
    id: 13, world: 3, name: 'magic wand', outline: 'plain', help: 'soft', alive: 'spin',
    faces: [{ x: 50, y: 30, s: 22 }],
    pieces: [
      P('stick', 'rect', 50, 72, 14, 44, 'lilac', { turn: 1 }),
      P('bow', 'heart', 50, 50, 24, 20, 'pink'),
      P('star', 'star', 50, 28, 44, 42, 'lemon'),
    ],
  },
  {
    id: 14, world: 3, name: 'balloon', outline: 'plain', help: 'soft', alive: 'float',
    faces: [{ x: 50, y: 50, s: 24 }],
    pieces: [
      P('cloud', 'cloud', 20, 74, 30, 20, 'cream'),
      P('basket', 'cup', 50, 86, 24, 16, 'peach', { turn: 2 }),
      P('balloon', 'circle', 50, 42, 58, 58, 'pink'),
      P('stripe', 'rect', 50, 30, 44, 14, 'lemon', { turn: 1 }),
    ],
  },
  {
    id: 15, world: 3, name: 'butterfly', outline: 'plain', help: 'soft', alive: 'flap',
    faces: [{ x: 50, y: 30, s: 16 }],
    pieces: [
      P('wingA', 'circle', 32, 38, 28, 38, 'pink'),
      P('wingB', 'circle', 68, 38, 28, 38, 'lilac', { turn: 1 }),
      P('wingC', 'circle', 34, 66, 24, 24, 'peach'),
      P('wingD', 'circle', 66, 66, 24, 24, 'mint'),
      P('body', 'circle', 50, 58, 16, 44, 'violet', { turn: 1 }),
      P('head', 'circle', 50, 30, 20, 20, 'violet'),
    ],
  },
  {
    id: 16, world: 3, name: 'unicorn', outline: 'plain', help: 'soft', alive: 'wiggle',
    faces: [{ x: 54, y: 62, s: 30 }],
    pieces: [
      P('maneBack', 'circle', 30, 52, 22, 36, 'pink', { turn: 1 }),
      P('maneTop', 'circle', 38, 30, 24, 24, 'lilac'),
      P('maneSide', 'circle', 78, 54, 18, 30, 'rose'),
      P('earL', 'tri', 40, 34, 14, 18, 'cream'),
      P('earR', 'tri', 68, 34, 14, 18, 'cream'),
      P('horn', 'tri', 54, 22, 14, 26, 'lemon', { turn: 2 }),
      P('head', 'circle', 54, 62, 44, 44, 'cream'),
    ],
  },
  {
    id: 17, world: 3, name: 'fish', outline: 'plain', help: 'soft', alive: 'swim',
    faces: [{ x: 40, y: 54, s: 26 }],
    pieces: [
      P('bubbleA', 'circle', 14, 28, 16, 16, 'sky'),
      P('bubbleB', 'circle', 24, 12, 16, 16, 'sky'),
      P('tail', 'tri', 80, 54, 26, 28, 'mint', { r: 3, turn: 1 }),
      P('fin', 'drop', 46, 30, 16, 20, 'lilac', { turn: 2 }),
      P('body', 'circle', 46, 56, 56, 40, 'coral'),
      P('starfish', 'star', 22, 84, 18, 18, 'lemon'),
    ],
  },
  {
    id: 18, world: 3, name: 'moon castle', outline: 'plain', help: 'soft', alive: 'twinkle', team: true,
    faces: [{ x: 50, y: 58, s: 22 }],
    pieces: [
      P('cloud', 'cloud', 50, 12, 34, 16, 'cream', { side: 'purple' }),
      P('towerL', 'rect', 22, 66, 20, 40, 'pink', { side: 'pink' }),
      P('towerR', 'rect', 78, 66, 20, 40, 'lilac', { side: 'purple' }),
      P('roofL', 'tri', 22, 38, 26, 20, 'lilac', { side: 'pink', turn: 2 }),
      P('roofR', 'tri', 78, 38, 26, 20, 'pink', { side: 'purple', turn: 2 }),
      P('keep', 'rect', 50, 68, 32, 42, 'cream', { side: 'pink' }),
      P('gate', 'dome', 50, 78, 18, 20, 'sky', { side: 'purple', turn: 2 }),
      P('star', 'star', 50, 34, 22, 22, 'lemon', { side: 'pink' }),
    ],
  },
  // World 4, Rainbow Magic: only a shadow and a picture card to copy. Help is the sparkle button.
  {
    id: 19, world: 4, name: 'cupcake deluxe', outline: 'shadow', help: 'hint', alive: 'hop',
    faces: [{ x: 50, y: 74, s: 24 }],
    pieces: [
      P('cup', 'cup', 50, 74, 54, 32, 'peach', { turn: 2 }),
      P('big', 'dome', 50, 48, 66, 32, 'pink'),
      P('small', 'dome', 50, 30, 40, 20, 'lilac'),
      P('cherry', 'circle', 50, 13, 16, 16, 'rose'),
      P('sprA', 'star', 20, 26, 16, 16, 'lemon'),
      P('sprB', 'star', 80, 26, 16, 16, 'lemon'),
    ],
  },
  {
    id: 20, world: 4, name: 'teacup bunny', outline: 'shadow', help: 'hint', alive: 'wiggle',
    faces: [{ x: 49, y: 38, s: 24 }],
    pieces: [
      P('earL', 'circle', 40, 14, 14, 26, 'lilac'),
      P('earR', 'circle', 58, 14, 14, 26, 'lilac', { turn: 1 }),
      P('head', 'circle', 49, 38, 32, 32, 'cream'),
      P('handle', 'arch', 80, 64, 26, 16, 'lemon', { r: 1, turn: 1 }),
      P('cup', 'cup', 50, 64, 54, 32, 'sky'),
      P('heart', 'heart', 50, 64, 16, 14, 'pink'),
      P('saucer', 'rect', 50, 86, 72, 14, 'mint', { turn: 1 }),
    ],
  },
  {
    id: 21, world: 4, name: 'snail', outline: 'shadow', help: 'hint', alive: 'swim',
    faces: [{ x: 80, y: 60, s: 20 }],
    pieces: [
      P('sun', 'star', 14, 16, 20, 20, 'lemon'),
      P('leafA', 'drop', 12, 76, 16, 26, 'mint'),
      P('leafB', 'drop', 90, 76, 16, 26, 'mint'),
      P('foot', 'rect', 54, 82, 70, 16, 'lemon', { turn: 1 }),
      P('head', 'circle', 80, 62, 26, 26, 'lemon'),
      P('shell', 'circle', 44, 56, 44, 44, 'pink'),
      P('swirl', 'circle', 44, 56, 22, 22, 'lilac'),
    ],
  },
  {
    id: 22, world: 4, name: 'teddy', outline: 'shadow', help: 'hint', alive: 'hop',
    faces: [{ x: 50, y: 34, s: 26 }],
    pieces: [
      P('earL', 'circle', 32, 16, 18, 18, 'coral'),
      P('earR', 'circle', 68, 16, 18, 18, 'coral'),
      P('armL', 'circle', 24, 58, 16, 30, 'peach', { turn: 1 }),
      P('armR', 'circle', 76, 58, 16, 30, 'peach', { turn: 1 }),
      P('footL', 'circle', 36, 88, 24, 16, 'coral'),
      P('footR', 'circle', 64, 88, 24, 16, 'coral'),
      P('body', 'circle', 50, 64, 44, 44, 'peach'),
      P('head', 'circle', 50, 33, 38, 38, 'peach'),
    ],
  },
  {
    id: 23, world: 4, name: 'train', outline: 'shadow', help: 'hint', alive: 'chug',
    faces: [{ x: 74, y: 52, s: 22 }],
    pieces: [
      P('smoke', 'cloud', 26, 12, 30, 18, 'cream'),
      P('chimney', 'cup', 30, 32, 18, 18, 'lemon'),
      P('boiler', 'rect', 40, 56, 44, 26, 'pink', { turn: 1 }),
      P('cab', 'rect', 74, 50, 30, 40, 'sky'),
      P('roof', 'rect', 74, 26, 38, 14, 'lilac'),
      P('catcher', 'tri', 12, 72, 16, 18, 'coral', { r: 3, turn: 1 }),
      P('wheelA', 'circle', 28, 78, 18, 18, 'violet'),
      P('wheelB', 'circle', 50, 78, 18, 18, 'violet'),
      P('wheelC', 'circle', 74, 78, 18, 18, 'violet'),
    ],
  },
  {
    id: 24, world: 4, name: 'grand unicorn', outline: 'shadow', help: 'hint', alive: 'prance', team: true,
    faces: [{ x: 70, y: 32, s: 24 }],
    pieces: [
      P('tail', 'drop', 18, 50, 18, 30, 'lilac', { r: 3, side: 'pink' }),
      P('legA', 'rect', 32, 80, 14, 24, 'cream', { side: 'pink' }),
      P('legB', 'rect', 52, 80, 14, 24, 'cream', { side: 'purple' }),
      P('body', 'circle', 42, 58, 50, 34, 'cream', { side: 'pink' }),
      P('wing', 'drop', 40, 46, 18, 30, 'sky', { r: 3, turn: 1, side: 'pink' }),
      P('mane', 'circle', 58, 34, 18, 34, 'pink', { side: 'purple' }),
      P('head', 'circle', 70, 32, 32, 30, 'cream', { side: 'purple' }),
      P('horn', 'tri', 72, 11, 14, 18, 'lemon', { turn: 2, side: 'purple' }),
      P('star', 'star', 86, 70, 18, 18, 'lemon', { side: 'purple' }),
      P('heart', 'heart', 14, 16, 18, 16, 'rose', { side: 'pink' }),
    ],
  },
];

/** The friends who march by when a world ends: that world's six, or all 24 after the last. */
export function paradeFor(levelId) {
  const level = levels.find((item) => item.id === levelId);
  if (!level) return [];
  const worldLevels = levels.filter((item) => item.world === level.world);
  if (worldLevels[worldLevels.length - 1].id !== levelId) return [];
  if (levelId === levels[levels.length - 1].id) return levels.map((item) => item.id);
  return worldLevels.map((item) => item.id);
}
