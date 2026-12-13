// Entry point for the page.
// Sets up the ASCII backdrop canvas behind the content.
// For Phase 1 it draws a test pattern; the campsite scene replaces it in Phase 2.

import { hexToColor } from './engine/color';
import { Grid } from './engine/grid';
import { createLoop } from './engine/loop';
import { Painter } from './engine/painter';
import { drawTestPattern } from './test-pattern';

const NIGHT_SKY = hexToColor('#03050b');

function startBackdrop(): void {
  const canvas = document.createElement('canvas');
  canvas.className = 'ascii-canvas';
  // Decoration only, so screen readers skip it.
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  const painter = Painter.create(canvas, { background: NIGHT_SKY });
  if (!painter) {
    // No 2D canvas: keep the plain dark background.
    canvas.remove();
    return;
  }

  // Phones get a lower frame rate (and fewer columns in Phase 5).
  const isPhone = window.matchMedia('(pointer: coarse)').matches;
  const grid = new Grid({ cols: 120, rows: 44 });
  let shown = false;

  const loop = createLoop({
    maxFps: isPhone ? 12 : 20,
    onFrame: (elapsed) => {
      grid.clear();
      drawTestPattern(grid, elapsed);
      painter.paint(grid);
      if (!shown) {
        shown = true;
        canvas.classList.add('is-ready');
      }
    },
  });

  // Redraw straight away when the canvas changes size or the pixel ratio
  // changes (zoom, or moving to another screen), even while paused.
  const repaint = (): void => painter.paint(grid);
  new ResizeObserver(repaint).observe(canvas);
  watchPixelRatio(repaint);

  loop.start();
}

// Calls back whenever devicePixelRatio changes. A media query only matches
// one ratio, so it is set up again for the new ratio after each change.
function watchPixelRatio(onChange: () => void): void {
  const query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
  query.addEventListener(
    'change',
    () => {
      onChange();
      watchPixelRatio(onChange);
    },
    { once: true },
  );
}

startBackdrop();
