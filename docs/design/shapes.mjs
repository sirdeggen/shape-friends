// The paper shapes. rows are hex digits per cell (see lattice.mjs).
// name: the true word. say: one short sentence that is true and kind.
export const SHAPES = {
  sq:      { name: 'square',            rows: ['F'] },
  rect2:   { name: 'rectangle',         rows: ['FF'] },
  rect3:   { name: 'long rectangle',    rows: ['FFF'] },
  tri:     { name: 'small triangle',    rows: ['3'] },
  tri2:    { name: 'middle triangle',   rows: ['6C'] },
  tri3:    { name: 'big triangle',      rows: ['3F', '.3'] },
  para:    { name: 'parallelogram',     rows: ['69'] },
  para2:   { name: 'long parallelogram', rows: ['6F9'] },
  trap:    { name: 'trapezoid',         rows: ['6FC'] },
  diamond: { name: 'diamond',           rows: ['6C', '39'] },
  house:   { name: 'pentagon',          rows: ['6C', 'FF'] },
  hex:     { name: 'hexagon',           rows: ['6C', 'FF', '39'] },
  ell:     { name: 'L shape',           rows: ['F.', 'FF'] },
  wob:     { name: 'Wobble',            rows: ['.6F', '6F9'] },
  trap2:   { name: 'long trapezoid',    rows: ['3FF9'] },
  ess:     { name: 'zig-zag',           rows: ['.FF', 'FF.'] },
  tee:     { name: 'T shape',           rows: ['FFF', '.F.'] },
  arrow:   { name: 'big pentagon',      rows: ['.6C.', 'FFFF'] },
  bar:     { name: 'long bar',          rows: ['FFFF'] },
};
