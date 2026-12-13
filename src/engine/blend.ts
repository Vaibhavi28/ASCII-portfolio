// Blends two grids of the same size into a third, cell by cell.
// Used to crossfade between two seasons. Nothing pops: when the two cells
// hold different characters, the outgoing one fades into the cell's colour
// before the incoming one fades out of it.

import { mix, type Color } from './color';
import { NONE, type Grid } from './grid';

const SOLID = '█';

// The colour a cell shows behind its character: a solid block's own colour,
// otherwise its background, or the canvas colour when it has none.
function surface(char: string, fg: number, bg: number, empty: Color): Color {
  if (char === SOLID && fg !== NONE) return fg;
  return bg !== NONE ? bg : empty;
}

// Mixes two cell colours where either may be empty.
function mixCell(a: number, b: number, k: number, empty: Color): number {
  if (a === NONE && b === NONE) return NONE;
  return mix(a === NONE ? empty : a, b === NONE ? empty : b, k);
}

// Writes the blend of a and b into out: k = 0 gives a, k = 1 gives b.
// All three grids must be the same size. empty is the canvas colour, used
// where a cell has no colour of its own.
export function blendGrids(out: Grid, a: Grid, b: Grid, k: number, empty: Color): void {
  const size = out.cols * out.rows;
  if (a.cols * a.rows !== size || b.cols * b.rows !== size) return;
  const { ch, fg, bg } = out;
  for (let i = 0; i < size; i++) {
    const ca = a.ch[i] ?? ' ';
    const cb = b.ch[i] ?? ' ';
    const fa = a.fg[i] ?? NONE;
    const fb = b.fg[i] ?? NONE;
    const ba = a.bg[i] ?? NONE;
    const bb = b.bg[i] ?? NONE;

    if (ca === cb) {
      // Same character: just mix the colours.
      ch[i] = ca;
      fg[i] = mixCell(fa, fb, k, empty);
      bg[i] = mixCell(ba, bb, k, empty);
    } else if (ca === SOLID) {
      // B's character fades in over A's solid block.
      ch[i] = cb;
      fg[i] = mix(fa === NONE ? empty : fa, fb === NONE ? surface(cb, fb, bb, empty) : fb, k);
      bg[i] = mix(fa === NONE ? empty : fa, surface(cb, fb, bb, empty), k);
    } else if (cb === SOLID) {
      // A's character fades out into B's solid block.
      ch[i] = ca;
      fg[i] = mix(fa === NONE ? surface(ca, fa, ba, empty) : fa, fb === NONE ? empty : fb, k);
      bg[i] = mix(surface(ca, fa, ba, empty), fb === NONE ? empty : fb, k);
    } else {
      // Two different characters: A fades into the shared background,
      // then B fades out of it. The swap happens when the cell is plain.
      const sa = surface(ca, fa, ba, empty);
      const sb = surface(cb, fb, bb, empty);
      const middle = mix(sa, sb, k);
      bg[i] = middle;
      if (k < 0.5) {
        ch[i] = ca;
        fg[i] = mix(fa === NONE ? sa : fa, middle, k * 2);
      } else {
        ch[i] = cb;
        fg[i] = mix(middle, fb === NONE ? sb : fb, (k - 0.5) * 2);
      }
    }
  }
}
