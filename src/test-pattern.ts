// Temporary Phase 1 test pattern for checking the grid engine.
// The campsite scene replaces it in Phase 2; delete this file then.
//
// It shows: a textured sky gradient, a moving block, every block character,
// text characters sitting on blocks, a checkerboard for crisp edges, and an
// outline of the focus area that cropping must never cut off.

import { hexToColor, mix, ramp } from './engine/color';
import type { Grid } from './engine/grid';
import { fbm } from './engine/noise';
import { DEFAULT_FOCUS } from './engine/painter';

// Colours and ramps are made once, at setup.
const SKY = ramp(['#03050b', '#0a1226', '#1a2a48', '#2c3f5c']);
const GROUND = ramp(['#0e140f', '#1b2a1c', '#2a3b26']);
const EMBER = ramp(['#5a1e0a', '#c4561c', '#f2b04a']);
const GREY = hexToColor('#dee2e6');
const CYAN = hexToColor('#78d2e6');
const DIM = hexToColor('#3c4046');
const CHECK_A = hexToColor('#1c2230');
const CHECK_B = hexToColor('#3a4660');

const BLOCKS = ['█', '▓', '▒', '▀', '▄', '▌', '▐'] as const;
const MARKS = ['*', '.', '+', '~', '#', '@'] as const;

export function drawTestPattern(grid: Grid, t: number): void {
  const { cols, rows } = grid;
  const horizon = Math.floor(rows * 0.75);

  // Sky gradient with slowly drifting texture.
  for (let y = 0; y < horizon; y++) {
    for (let x = 0; x < cols; x++) {
      const n = fbm(x * 0.05 + t * 0.05, y * 0.2, 3, 2) - 0.5;
      grid.set(x, y, '█', SKY(y / horizon + n * 0.2));
    }
  }

  // Ground band below the horizon.
  for (let y = horizon; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      grid.set(x, y, '█', GROUND(fbm(x * 0.1, y * 0.4, 2, 5)));
    }
  }

  // A row of every block character, glowing warm.
  for (let i = 0; i < BLOCKS.length; i++) {
    const x = 4 + i * 3;
    grid.set(x, 3, BLOCKS[i] ?? '█', EMBER(0.4 + 0.6 * (i / BLOCKS.length)));
  }

  // Text characters on top of blocks: they should keep the block's colour
  // as their background instead of showing the canvas behind them.
  for (let i = 0; i < MARKS.length; i++) {
    grid.set(4 + i * 3, 6, MARKS[i] ?? '*', GREY);
  }
  grid.set(4, 8, 'g', CYAN);
  grid.set(5, 8, 'r', CYAN);
  grid.set(6, 8, 'i', CYAN);
  grid.set(7, 8, 'd', CYAN);

  // Checkerboard in the top right: every edge should be sharp with no gaps.
  for (let y = 2; y < 8; y++) {
    for (let x = cols - 14; x < cols - 2; x++) {
      grid.set(x, y, '█', (x + y) % 2 === 0 ? CHECK_A : CHECK_B);
    }
  }

  // Outline of the focus area (the future fire and tent).
  const f = DEFAULT_FOCUS;
  for (let x = f.col0; x < f.col1; x++) {
    grid.set(x, f.row0, '▀', DIM);
    grid.set(x, f.row1 - 1, '▄', DIM);
  }
  for (let y = f.row0; y < f.row1; y++) {
    grid.set(f.col0, y, '▌', DIM);
    grid.set(f.col1 - 1, y, '▐', DIM);
  }

  // A moving block with a fading trail, bobbing along the horizon.
  const speed = 10;
  const head = (t * speed) % cols;
  for (let k = 0; k < 8; k++) {
    const x = Math.floor(head - k + cols) % cols;
    const y = horizon - 3 + Math.round(Math.sin((x / cols) * Math.PI * 4) * 2);
    grid.set(x, y, k === 0 ? '█' : '▓', mix(EMBER(1), SKY(0.3), k / 8));
  }
  // A spark riding on the moving block.
  const hx = Math.floor(head);
  const hy = horizon - 3 + Math.round(Math.sin((hx / cols) * Math.PI * 4) * 2);
  grid.set(hx, hy, '*', GREY);
}
