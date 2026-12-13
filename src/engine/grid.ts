// The character grid: a fixed mosaic of cells, each with a character,
// a foreground colour and a background colour.
// Scene layers paint into it every frame; the painter draws it on a canvas.

import type { Color } from './color';

// Marks a cell colour as empty.
export const NONE = -1;

export interface GridOptions {
  cols: number;
  rows: number;
}

export class Grid {
  readonly cols: number;
  readonly rows: number;
  // Buffers are made once and reused every frame.
  readonly ch: string[];
  readonly fg: Int32Array;
  readonly bg: Int32Array;

  constructor({ cols, rows }: GridOptions) {
    if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < 1 || rows < 1) {
      throw new Error('Grid size must be whole numbers above 0');
    }
    this.cols = cols;
    this.rows = rows;
    const size = cols * rows;
    this.ch = new Array<string>(size).fill(' ');
    this.fg = new Int32Array(size).fill(NONE);
    this.bg = new Int32Array(size).fill(NONE);
  }

  // Empties every cell. Call at the start of each frame.
  clear(): void {
    this.ch.fill(' ');
    this.fg.fill(NONE);
    this.bg.fill(NONE);
  }

  // Cell index for a column and row, or -1 when it is off the grid.
  index(x: number, y: number): number {
    const cx = Math.round(x);
    const cy = Math.round(y);
    if (cx < 0 || cy < 0 || cx >= this.cols || cy >= this.rows) return -1;
    return cy * this.cols + cx;
  }

  // Puts a character in a cell. Positions are rounded; off-grid ones are ignored.
  // When no background is given and a non-block character lands on a solid
  // block (█ or ▓), the block's colour becomes the new background, so the
  // character looks like it sits on top of the block.
  set(x: number, y: number, char: string, fg: Color, bg?: Color): void {
    const i = this.index(x, y);
    if (i < 0) return;
    if (bg !== undefined) {
      this.bg[i] = bg;
    } else if (char !== '█') {
      const under = this.ch[i];
      if (under === '█' || under === '▓') this.bg[i] = this.fg[i] ?? NONE;
    }
    this.ch[i] = char;
    this.fg[i] = fg;
  }
}
