// Entry point for the page.
// Sets up the ASCII campsite backdrop behind the content.
// Until Phase 3 adds seasons on scroll, production always shows spring.

import { hexToColor } from './engine/color';
import { Grid } from './engine/grid';
import { createLoop } from './engine/loop';
import { computeLayout } from './engine/layout';
import { Painter } from './engine/painter';
import { COLS, LANDSCAPE_FIT, PORTRAIT_FIT, ROWS, drawCampsite } from './scene/campsite';
import { SPRING, type SeasonSettings } from './scene/seasons';
import type { SeasonSwitch } from './dev/season-switch';

const NIGHT_SKY = hexToColor('#03050b');
const LAYOUT_OPTIONS = { cellAspect: 1.7, maxCols: 400, maxRows: 220 };

function startBackdrop(): void {
  const canvas = document.createElement('canvas');
  canvas.className = 'ascii-canvas';
  // Decoration only, so screen readers skip it.
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  const created = Painter.create(canvas, { background: NIGHT_SKY });
  if (!created) {
    // No 2D canvas: keep the plain dark background.
    canvas.remove();
    return;
  }
  const painter: Painter = created;

  // Phones get a lower frame rate (and fewer particles in Phase 5).
  const isPhone = window.matchMedia('(pointer: coarse)').matches;
  const grid = new Grid({ cols: COLS, rows: ROWS });
  let season: SeasonSettings = SPRING;
  // Set only by the dev switch, to freeze time for comparisons.
  let fixedTime: number | null = null;
  let devSwitch: SeasonSwitch | null = null;
  let shown = false;
  let lastTime = 0;

  function drawFrame(t: number): void {
    lastTime = t;
    const wind = drawCampsite(grid, t, season);
    painter.paint(grid);
    devSwitch?.onFrame(t, season, wind);
  }

  // Fits the scene to the canvas: wide screens fit the whole scene, tall
  // screens fit the fire, tent and trees. The grid then grows to fill the
  // screen. Only does work when the canvas size actually changed.
  function relayout(): void {
    if (!painter.measure()) return;
    const fit = painter.height > painter.width ? PORTRAIT_FIT : LANDSCAPE_FIT;
    const layout = computeLayout(painter.width, painter.height, fit, LAYOUT_OPTIONS);
    grid.resize(layout.cols, layout.rows);
    grid.setOrigin(layout.originX, layout.originY);
    painter.setLayout(layout);
    // Resizing clears the canvas, so draw a fresh frame straight away,
    // even while paused.
    drawFrame(lastTime);
  }

  const loop = createLoop({
    maxFps: isPhone ? 12 : 20,
    onFrame: (elapsed) => {
      drawFrame(fixedTime ?? elapsed);
      if (!shown) {
        shown = true;
        canvas.classList.add('is-ready');
      }
    },
  });

  // Vite replaces import.meta.env.DEV with false in the production build,
  // so this block and the whole dev module are left out of it.
  if (import.meta.env.DEV) {
    void import('./dev/season-switch').then(({ mountSeasonSwitch }) => {
      devSwitch = mountSeasonSwitch({
        setSeason: (s) => {
          season = s;
        },
        setFixedTime: (t) => {
          fixedTime = t;
        },
      });
    });
  }

  // Lay out again when the canvas changes size or the pixel ratio changes
  // (zoom, or moving to another screen).
  relayout();
  new ResizeObserver(relayout).observe(canvas);
  watchPixelRatio(relayout);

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
