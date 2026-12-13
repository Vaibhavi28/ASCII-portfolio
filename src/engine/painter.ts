// Draws a Grid on a 2D canvas.
// Full and half blocks become filled rectangles, shade blocks become
// see-through rectangles, and any other character is drawn as text.
//
// Sizing: the canvas covers the whole screen. Cells are a whole number of
// device pixels wide so edges stay crisp. When the grid is bigger than the
// screen it is cropped, and the crop is placed so a focus area (by default
// the fire and tent) always stays fully in view.

import { clamp, toCss, type Color } from './color';
import { NONE, type Grid } from './grid';

// A rectangle of grid cells that cropping must never cut off.
// col1 and row1 are exclusive, like array slices.
export interface FocusArea {
  col0: number;
  col1: number;
  row0: number;
  row1: number;
}

export interface PainterOptions {
  // Canvas background, shown behind empty cells and outside the grid.
  background: Color;
  focus?: FocusArea;
  // Cell height divided by cell width.
  cellAspect?: number;
}

// The fire and tent area of the 120 by 44 campsite.
export const DEFAULT_FOCUS: FocusArea = { col0: 50, col1: 80, row0: 26, row1: 44 };

const DEFAULT_ASPECT = 1.7;
const FONT_STACK = 'ui-monospace, Menlo, Consolas, monospace';

// Fixed-size cache of CSS colour strings, keyed by packed colour.
// Ramps make many slightly different colours, so an unbounded map would
// keep growing. Each slot holds one colour; a clash just replaces it.
const CACHE_SIZE = 4096;

class CssColorCache {
  private readonly keys = new Int32Array(CACHE_SIZE).fill(NONE);
  private readonly values = new Array<string>(CACHE_SIZE).fill('');

  get(c: Color): string {
    const slot = (c ^ (c >>> 12)) & (CACHE_SIZE - 1);
    if (this.keys[slot] !== c) {
      this.keys[slot] = c;
      this.values[slot] = toCss(c);
    }
    return this.values[slot] ?? '';
  }
}

// Places a strip of `size` pixels inside a view of `view` pixels.
// Bigger than the view: centre the focus point, but never pull a grid edge
// inside the view. Smaller than the view: use the given fallback offset.
function placeAxis(view: number, size: number, focusPx: number, fallback: number): number {
  if (size <= view) return fallback;
  return Math.round(clamp(view / 2 - focusPx, view - size, 0));
}

export class Painter {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly background: Color;
  private readonly focus: FocusArea;
  private readonly aspect: number;
  private readonly colors = new CssColorCache();

  // Layout in device pixels, worked out by resize().
  private width = 0;
  private height = 0;
  private cellW = 1;
  private cellH = 1;
  private offsetX = 0;
  private offsetY = 0;
  private sizedCols = 0;
  private sizedRows = 0;

  private constructor(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    options: PainterOptions,
  ) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.background = options.background;
    this.focus = options.focus ?? DEFAULT_FOCUS;
    this.aspect = options.cellAspect ?? DEFAULT_ASPECT;
  }

  // Returns null when the browser cannot give a 2D canvas.
  static create(canvas: HTMLCanvasElement, options: PainterOptions): Painter | null {
    const ctx = canvas.getContext('2d', { alpha: false });
    return ctx ? new Painter(canvas, ctx, options) : null;
  }

  // Matches the canvas to its on-screen size and works out the cell layout.
  // Safe to call often: it does nothing when the size has not changed.
  resize(grid: Grid): void {
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const height = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (
      width === this.width &&
      height === this.height &&
      grid.cols === this.sizedCols &&
      grid.rows === this.sizedRows
    ) {
      return;
    }
    this.sizedCols = grid.cols;
    this.sizedRows = grid.rows;

    this.width = width;
    this.height = height;
    // Setting the size also clears the canvas and resets its state.
    this.canvas.width = width;
    this.canvas.height = height;

    const { cols, rows } = grid;
    const aspect = this.aspect;

    // Smallest whole-pixel cell that makes the grid cover the screen.
    let cellW = Math.ceil(Math.max(width / cols, height / (rows * aspect)));
    while (Math.round(cellW * aspect) * rows < height) cellW++;

    // Never so big that the focus area gets cropped.
    const f = this.focus;
    const focusCols = Math.max(1, f.col1 - f.col0);
    const focusRows = Math.max(1, f.row1 - f.row0);
    const maxForWidth = Math.floor(width / focusCols);
    const maxForHeight = Math.floor(height / (focusRows * aspect));
    cellW = Math.max(1, Math.min(cellW, maxForWidth, maxForHeight));
    const cellH = Math.max(1, Math.round(cellW * aspect));

    const gridW = cols * cellW;
    const gridH = rows * cellH;
    const focusX = ((f.col0 + f.col1) / 2) * cellW;
    const focusY = ((f.row0 + f.row1) / 2) * cellH;
    // If the grid ends up smaller than the screen (only on extreme shapes),
    // centre it across and keep it on the bottom so the ground meets the edge.
    this.offsetX = placeAxis(width, gridW, focusX, Math.round((width - gridW) / 2));
    this.offsetY = placeAxis(height, gridH, focusY, height - gridH);
    this.cellW = cellW;
    this.cellH = cellH;

    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${Math.max(1, Math.round(cellH * 0.9))}px ${FONT_STACK}`;
  }

  paint(grid: Grid): void {
    this.resize(grid);
    const { ctx, cellW, cellH, offsetX, offsetY, colors } = this;
    const { cols, rows, ch, fg, bg } = grid;

    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.get(this.background);
    ctx.fillRect(0, 0, this.width, this.height);
    let current = this.background;

    // Only draw cells that are on screen.
    const c0 = Math.max(0, Math.floor(-offsetX / cellW));
    const c1 = Math.min(cols, Math.ceil((this.width - offsetX) / cellW));
    const r0 = Math.max(0, Math.floor(-offsetY / cellH));
    const r1 = Math.min(rows, Math.ceil((this.height - offsetY) / cellH));

    const halfW = cellW >> 1;
    const halfH = cellH >> 1;

    for (let y = r0; y < r1; y++) {
      const py = offsetY + y * cellH;
      for (let x = c0; x < c1; x++) {
        const i = y * cols + x;
        const px = offsetX + x * cellW;
        const b = bg[i] ?? NONE;
        const f = fg[i] ?? NONE;

        if (b !== NONE) {
          if (b !== current) {
            ctx.fillStyle = colors.get(b);
            current = b;
          }
          ctx.fillRect(px, py, cellW, cellH);
        }
        if (f === NONE) continue;
        if (f !== current) {
          ctx.fillStyle = colors.get(f);
          current = f;
        }

        switch (ch[i]) {
          case '█':
            ctx.fillRect(px, py, cellW, cellH);
            break;
          case '▀':
            ctx.fillRect(px, py, cellW, halfH);
            break;
          case '▄':
            ctx.fillRect(px, py + halfH, cellW, cellH - halfH);
            break;
          case '▌':
            ctx.fillRect(px, py, halfW, cellH);
            break;
          case '▐':
            ctx.fillRect(px + halfW, py, cellW - halfW, cellH);
            break;
          case '▓':
            ctx.globalAlpha = 0.82;
            ctx.fillRect(px, py, cellW, cellH);
            ctx.globalAlpha = 1;
            break;
          case '▒':
            ctx.globalAlpha = 0.5;
            ctx.fillRect(px, py, cellW, cellH);
            ctx.globalAlpha = 1;
            break;
          case ' ':
          case undefined:
            break;
          default:
            ctx.fillText(ch[i] ?? ' ', px + cellW / 2, py + cellH / 2);
        }
      }
    }
  }
}
