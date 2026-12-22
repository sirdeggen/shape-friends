import { meta } from './shape-friends/meta.js';

export const games = [
  { ...meta, load: () => import('./shape-friends/game.js') },
];
