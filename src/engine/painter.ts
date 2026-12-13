// Draws a Grid on a 2D canvas.
// Full and half blocks become filled rectangles, shade blocks become
// see-through rectangles, and any other character is drawn as text.
//
// The canvas covers the whole screen at device-pixel resolution. Cell size
// and position come from a Layout (see layout.ts); cells are a whole number
// of device pixels so edges stay crisp.

import { toCss, type Color } from './color';
import { NONE, type Grid } from './grid';
import type { Layout } from './layout';

export interface PainterOptions {
  // Canvas background, shown behind empty cells.
  background: Color;
}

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

export class Painter {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly background: Color;
  private readonly colors = new CssColorCache();

  // Canvas size in device pixels.
  width = 0;
  height = 0;

  private cellW = 1;
  private cellH = 1;
  private offsetX = 0;
  private offsetY = 0;

  private constructor(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    options: PainterOptions,
  ) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.background = options.background;
  }

  // Returns null when the browser cannot give a 2D canvas.
  static create(canvas: HTMLCanvasElement, options: PainterOptions): Painter | null {
    const ctx = canvas.getContext('2d', { alpha: false });
    return ctx ? new Painter(canvas, ctx, options) : null;
  }

  // Matches the canvas to its on-screen size in device pixels.
  // Returns true when the size changed (which also clears the canvas).
  measure(): boolean {
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const height = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (width === this.width && height === this.height) return false;
    this.width = width;
    this.height = height;
    this.canvas.width = width;
    this.canvas.height = height;
    this.applyFont();
    return true;
  }

  // Uses the cell size and position from a layout.
  setLayout(layout: Layout): void {
    this.cellW = layout.cellW;
    this.cellH = layout.cellH;
    this.offsetX = layout.offsetX;
    this.offsetY = layout.offsetY;
    this.applyFont();
  }

  // Resizing the canvas resets its drawing state, so this runs after both.
  private applyFont(): void {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${Math.max(1, Math.round(this.cellH * 0.9))}px ${FONT_STACK}`;
  }

  paint(grid: Grid): void {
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
