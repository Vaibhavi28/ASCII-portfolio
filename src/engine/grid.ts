// The character grid: a mosaic of cells, each with a character,
// a foreground colour and a background colour.
// Scene layers paint into it every frame; the painter draws it on a canvas.
//
// The grid can change size when the screen does. Layers draw in scene
// coordinates; the origin turns them into grid cells, so a layer does not
// need to know how big the screen is.

import type { Color } from './color';

// Marks a cell colour as empty.
export const NONE = -1;

export interface GridOptions {
  cols: number;
  rows: number;
}

function checkSize(cols: number, rows: number): void {
  if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < 1 || rows < 1) {
    throw new Error('Grid size must be whole numbers above 0');
  }
}

export class Grid {
  cols: number;
  rows: number;
  // Grid column of scene x = 0, and grid row of scene y = 0.
  originX = 0;
  originY = 0;
  // Buffers are made on setup and on resize, and reused every frame.
  ch: string[];
  fg: Int32Array;
  bg: Int32Array;

  constructor({ cols, rows }: GridOptions) {
    checkSize(cols, rows);
    this.cols = cols;
    this.rows = rows;
    const size = cols * rows;
    this.ch = new Array<string>(size).fill(' ');
    this.fg = new Int32Array(size).fill(NONE);
    this.bg = new Int32Array(size).fill(NONE);
  }

  // Changes the grid size. Only call this when the screen size changes.
  resize(cols: number, rows: number): void {
    checkSize(cols, rows);
    if (cols === this.cols && rows === this.rows) return;
    this.cols = cols;
    this.rows = rows;
    const size = cols * rows;
    this.ch = new Array<string>(size).fill(' ');
    this.fg = new Int32Array(size).fill(NONE);
    this.bg = new Int32Array(size).fill(NONE);
  }

  setOrigin(x: number, y: number): void {
    this.originX = Math.round(x);
    this.originY = Math.round(y);
  }

  // Empties every cell. Call at the start of each frame.
  clear(): void {
    this.ch.fill(' ');
    this.fg.fill(NONE);
    this.bg.fill(NONE);
  }

  // Cell index for a scene position, or -1 when it is off the grid.
  index(x: number, y: number): number {
    const cx = Math.round(x) + this.originX;
    const cy = Math.round(y) + this.originY;
    if (cx < 0 || cy < 0 || cx >= this.cols || cy >= this.rows) return -1;
    return cy * this.cols + cx;
  }

  // Puts a character at a scene position. Positions are rounded; off-grid
  // ones are ignored. When no background is given and a non-block character
  // lands on a solid block (█ or ▓), the block's colour becomes the new
  // background, so the character looks like it sits on top of the block.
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
