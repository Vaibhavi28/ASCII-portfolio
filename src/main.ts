// Entry point for the page.
// Sets up the ASCII campsite backdrop behind the content. The scene starts
// on the visitor's current season and moves through the seasons on a
// timer, blending calmly from one to the next.

import { blendGrids } from './engine/blend';
import { hexToColor, lerp, mix, toCss, type Color } from './engine/color';
import { Grid } from './engine/grid';
import { createLoop } from './engine/loop';
import { computeLayout } from './engine/layout';
import { Painter } from './engine/painter';
import {
  COLS,
  LANDSCAPE_FIT,
  PORTRAIT_FIT,
  ROWS,
  campsiteStatus,
  drawCampsite,
  type Motion,
  type Wind,
} from './scene/campsite';
import { SEASONS, SEASON_NAMES, type SeasonSettings } from './scene/seasons';
import { createSeasonClock, seasonFromDate } from './seasons/clock';
import {
  SEASON_COUNT,
  easeSeason,
  followWind,
  splitSeason,
  type SeasonPair,
} from './seasons/value';
import { dimSceneAfterIntro } from './ui/dim-scene';
import type { SeasonSwitch } from './dev/season-switch';

const NIGHT_SKY = hexToColor('#03050b');
const LAYOUT_OPTIONS = { cellAspect: 1.7, maxCols: 400, maxRows: 220 };
// Blend amounts this close to 0 or 1 draw just one season.
const BLEND_EDGE = 0.001;
// Longest time step for easing, so a paused tab resumes smoothly.
const MAX_STEP = 0.1;
// Seconds between status line updates. Its numbers drift slowly, so twice a
// second is plenty and keeps page work low.
const STATUS_INTERVAL = 0.5;

function seasonAt(index: number): SeasonSettings {
  return SEASONS[SEASON_NAMES[index % SEASON_COUNT] ?? 'spring'];
}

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
  dimSceneAfterIntro(canvas);

  // Bottom-left status line. Decoration only (screen readers skip it); the
  // text is set with textContent and only when it changes.
  const statusLine = document.createElement('div');
  statusLine.className = 'status-line';
  statusLine.setAttribute('aria-hidden', 'true');
  document.body.append(statusLine);
  let statusText = '';
  let statusAt = -Infinity;

  // Phones get a lower frame rate (and fewer particles in Phase 5).
  const isPhone = window.matchMedia('(pointer: coarse)').matches;
  // The painted grid, plus one for each of the two seasons being blended.
  const grid = new Grid({ cols: COLS, rows: ROWS });
  const gridA = new Grid({ cols: COLS, rows: ROWS });
  const gridB = new Grid({ cols: COLS, rows: ROWS });
  const grids = [grid, gridA, gridB];

  const clock = createSeasonClock(seasonFromDate(new Date()));
  const pair: SeasonPair = { from: 0, to: 1, amount: 0 };
  // Wind and fire strength in use. They follow the season, but more slowly
  // than the colours, so flying things stay within their speed limits.
  const motion: Motion = { windStrength: 1, fireStrength: 1 };
  let seasonValue = 0;
  let started = false;
  let shownAccent: Color = -1;

  // Set only by the dev switch: a forced season, and frozen time.
  let forced: SeasonSettings | null = null;
  let fixedTime: number | null = null;
  let devSwitch: SeasonSwitch | null = null;

  let shown = false;
  let lastTime = 0;
  let lastElapsed = -1;

  // Works out the season for this frame, draws it (blending two seasons
  // when between them), and updates the accent colour.
  function drawFrame(t: number, dt: number): void {
    lastTime = t;

    // Forced seasons (dev only) ease in too, so they stay calm.
    const target = forced ? SEASON_NAMES.indexOf(forced.name) : clock.advance(dt);
    seasonValue = started ? easeSeason(seasonValue, target, dt) : target;
    splitSeason(seasonValue, pair);
    const a = seasonAt(pair.from);
    const b = seasonAt(pair.to);
    const k = pair.amount;

    const wantWind = lerp(a.windStrength, b.windStrength, k);
    const wantFire = lerp(a.fireStrength, b.fireStrength, k);
    if (started) {
      motion.windStrength = followWind(motion.windStrength, wantWind, dt);
      motion.fireStrength = followWind(motion.fireStrength, wantFire, dt);
    } else {
      motion.windStrength = wantWind;
      motion.fireStrength = wantFire;
    }
    started = true;

    let wind: Readonly<Wind>;
    if (k < BLEND_EDGE) {
      wind = drawCampsite(grid, t, a, motion);
    } else if (k > 1 - BLEND_EDGE) {
      wind = drawCampsite(grid, t, b, motion);
    } else {
      drawCampsite(gridA, t, a, motion);
      wind = drawCampsite(gridB, t, b, motion);
      blendGrids(grid, gridA, gridB, k, NIGHT_SKY);
    }
    painter.paint(grid);

    // The accent follows the blend. setProperty works under a strict CSP,
    // unlike writing a style attribute.
    const accent = mix(a.accent, b.accent, k);
    if (accent !== shownAccent) {
      shownAccent = accent;
      document.documentElement.style.setProperty('--accent', toCss(accent));
    }

    // Time can also run backwards here (a fixed dev time), so check both ways.
    if (Math.abs(t - statusAt) >= STATUS_INTERVAL || dt === 0) {
      statusAt = t;
      const text = campsiteStatus(t, k < 0.5 ? a : b, wind);
      if (text !== statusText) {
        statusText = text;
        statusLine.textContent = text;
      }
    }

    devSwitch?.onFrame(seasonValue, clock.phase());
  }

  // Fits the scene to the canvas: wide screens fit the whole scene, tall
  // screens fit the fire, tent and trees. The grid then grows to fill the
  // screen. Only does work when the canvas size actually changed.
  function relayout(): void {
    if (!painter.measure()) return;
    const fit = painter.height > painter.width ? PORTRAIT_FIT : LANDSCAPE_FIT;
    const layout = computeLayout(painter.width, painter.height, fit, LAYOUT_OPTIONS);
    for (const g of grids) {
      g.resize(layout.cols, layout.rows);
      g.setOrigin(layout.originX, layout.originY);
    }
    painter.setLayout(layout);
    // Resizing clears the canvas, so draw a fresh frame straight away,
    // even while paused, without moving the season on.
    drawFrame(lastTime, 0);
  }

  const loop = createLoop({
    maxFps: isPhone ? 12 : 20,
    onFrame: (elapsed) => {
      const step = lastElapsed < 0 ? 0 : elapsed - lastElapsed;
      lastElapsed = elapsed;
      drawFrame(fixedTime ?? elapsed, Math.min(MAX_STEP, Math.max(0, step)));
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
        setForcedSeason: (s, immediately) => {
          forced = s;
          // Jump straight there (used for ?season= on load) instead of easing.
          if (immediately) started = false;
        },
        // Back to the timer, starting from the season on screen now, then
        // straight into the normal blend to the next one.
        skipToNext: () => {
          if (forced) clock.setSeason(SEASON_NAMES.indexOf(forced.name));
          forced = null;
          clock.skipToNextBlend();
        },
        // Back to the timer from a forced season: carry on from that season.
        resumeTimer: () => {
          if (forced) clock.setSeason(SEASON_NAMES.indexOf(forced.name));
          forced = null;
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
