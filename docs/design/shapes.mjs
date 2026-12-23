// The paper shapes. rows are hex digits per cell (see lattice.mjs).
// name: the true word. say: one short sentence that is true and kind.
export const SHAPES = {
  sq:      { name: 'square', sides: 4, right: 4,            rows: ['F'] },
  rect2:   { name: 'rectangle', sides: 4, right: 4,         rows: ['FF'] },
  rect3:   { name: 'long rectangle', sides: 4, right: 4,    rows: ['FFF'] },
  tri:     { name: 'small triangle', sides: 3, right: 1,    rows: ['3'] },
  tri2:    { name: 'middle triangle', sides: 3, right: 1,   rows: ['6C'] },
  tri3:    { name: 'big triangle', sides: 3, right: 1,      rows: ['3F', '.3'] },
  para:    { name: 'parallelogram', sides: 4, right: 0,     rows: ['69'] },
  para2:   { name: 'long parallelogram', sides: 4, right: 0, rows: ['6F9'] },
  trap:    { name: 'trapezoid', sides: 4, right: 0,         rows: ['6FC'] },
  diamond: { name: 'diamond', sides: 4, right: 4,          rows: ['6C', '39'] },
  house:   { name: 'pentagon', sides: 5, right: 3,          rows: ['6C', 'FF'] },
  hex:     { name: 'hexagon', sides: 6, right: 2,           rows: ['6C', 'FF', '39'] },
  ell:     { name: 'L shape', sides: 6, right: 6,           rows: ['F.', 'FF'] },
  wob:     { name: 'Wobble', sides: 5, right: 1,            rows: ['.6F', '6F9'] },
  trap2:   { name: 'long trapezoid', sides: 4, right: 0,    rows: ['3FF9'] },
  ess:     { name: 'zig-zag', sides: 8, right: 8,           rows: ['.FF', 'FF.'] },
  tee:     { name: 'T shape', sides: 8, right: 8,           rows: ['FFF', '.F.'] },
  arrow:   { name: 'tower', sides: 7, right: 5,      rows: ['.6C.', 'FFFF'] },
  bar:     { name: 'long bar', sides: 4, right: 4,          rows: ['FFFF'] },
};
