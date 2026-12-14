// Entry point for the page.
// Sets up the ASCII campsite backdrop behind the content. The scene starts
// on the visitor's current season and moves through the seasons on a
// timer, blending calmly from one to the next.
//
// With prefers-reduced-motion, it shows one still frame of the current
// season instead: no animation, no timer, no season changes. Turning the
// setting off while the page is open starts the timer from that season.

import { blendGrids } from './engine/blend';
import { hexToColor, lerp, mix, toCss, type Color } from './engine/color';
import { Grid } from './engine/grid';
import { createLoop } from './engine/loop';
import { computeLayout } from './engine/layout';
import { Painter } from './engine/painter';
import {
  COLS,
  FIRE_LEFT_COL,
  LANDSCAPE_FIT,
  LAYOUT_OPTIONS,
  PORTRAIT_FIT,
  ROWS,
  drawCampsite,
  type Motion,
  type Wind,
} from './scene/campsite';
import {
  PHONE_PARTICLE_SHARE,
  SEASONS,
  SEASON_NAMES,
  STILL_TIME,
  type SeasonSettings,
} from './scene/seasons';
import { createSeasonClock, seasonFromDate } from './seasons/clock';
import {
  SEASON_COUNT,
  easeSeason,
  followWind,
  splitSeason,
  type SeasonPair,
} from './seasons/value';
import type { SeasonSwitch } from './dev/season-switch';
import { enhanceNavMenu } from './nav-menu';

const NIGHT_SKY = hexToColor('#03050b');
// Blend amounts this close to 0 or 1 draw just one season.
const BLEND_EDGE = 0.001;
// Longest time step for easing, so a paused tab resumes smoothly.
const MAX_STEP = 0.1;
// Longest wait for an idle moment before the scene starts drawing.
const START_IDLE_TIMEOUT = 2000;
const START_FALLBACK_DELAY = 200;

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

  // Phones get a lower frame rate and fewer particles.
  const isPhone = window.matchMedia('(pointer: coarse)').matches;
  const particleShare = isPhone ? PHONE_PARTICLE_SHARE : 1;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let still = reducedMotion.matches;
  // The painted grid, plus one for each of the two seasons being blended.
  const grid = new Grid({ cols: COLS, rows: ROWS });
  const gridA = new Grid({ cols: COLS, rows: ROWS });
  const gridB = new Grid({ cols: COLS, rows: ROWS });
  const grids = [grid, gridA, gridB];

  const clock = createSeasonClock(seasonFromDate(new Date()));
  // The season shown as a still frame with reduced motion.
  let stillSeason = Math.round(clock.value()) % SEASON_COUNT;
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
  // False until the page has loaded and the scene starts drawing.
  let running = false;
  let lastTime = 0;
  let lastElapsed = -1;

  // Works out the season for this frame, draws it (blending two seasons
  // when between them), and updates the accent colour.
  function drawFrame(t: number, dt: number): void {
    lastTime = t;

    // Forced seasons (dev only) ease in too, so they stay calm. A still
    // frame never moves the timer.
    let target: number;
    if (forced) target = SEASON_NAMES.indexOf(forced.name);
    else if (still) target = stillSeason;
    else target = clock.advance(dt);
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
      wind = drawCampsite(grid, t, a, motion, particleShare);
    } else if (k > 1 - BLEND_EDGE) {
      wind = drawCampsite(grid, t, b, motion, particleShare);
    } else {
      drawCampsite(gridA, t, a, motion, particleShare);
      wind = drawCampsite(gridB, t, b, motion, particleShare);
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

    devSwitch?.onFrame(t, k < 0.5 ? a : b, wind, seasonValue, clock.phase());
  }

  // Fits the scene to the canvas: wide screens fit the whole scene, tall
  // screens fit the fire, tent and trees. The grid then grows to fill the
  // screen. Only does work when the canvas size actually changed.
  function relayout(): void {
    if (!applyLayout()) return;
    // Resizing clears the canvas, so draw a fresh frame straight away,
    // even while paused, without moving the season on.
    if (running) drawFrame(lastTime, 0);
  }

  // Works out the grid for the canvas size. Returns false when nothing
  // changed. Cheap: no drawing.
  function applyLayout(): boolean {
    if (!painter.measure()) return false;
    const fit = painter.height > painter.width ? PORTRAIT_FIT : LANDSCAPE_FIT;
    const layout = computeLayout(painter.width, painter.height, fit, LAYOUT_OPTIONS);
    for (const g of grids) {
      g.resize(layout.cols, layout.rows);
      g.setOrigin(layout.originX, layout.originY);
    }
    painter.setLayout(layout);
    // Where the fire starts on screen, in CSS pixels, so the intro panel
    // can stay beside it (see .panel--intro). setProperty works under the
    // strict CSP.
    const dpr = painter.width / Math.max(1, canvas.clientWidth);
    const fireLeft = (layout.offsetX + (FIRE_LEFT_COL + layout.originX) * layout.cellW) / dpr;
    document.documentElement.style.setProperty('--fire-left', `${Math.round(fireLeft)}px`);
    return true;
  }

  function markReady(): void {
    if (shown) return;
    shown = true;
    canvas.classList.add('is-ready');
  }

  // Reduced motion: one still frame of stillSeason, drawn again only when
  // the screen size changes (relayout) or a dev control changes it.
  function drawStill(): void {
    started = false;
    drawFrame(fixedTime ?? STILL_TIME, 0);
    markReady();
  }

  const loop = createLoop({
    maxFps: isPhone ? 12 : 20,
    onFrame: (elapsed) => {
      const step = lastElapsed < 0 ? 0 : elapsed - lastElapsed;
      lastElapsed = elapsed;
      drawFrame(fixedTime ?? elapsed, Math.min(MAX_STEP, Math.max(0, step)));
      markReady();
    },
  });

  // Follows the reduced motion setting while the page is open.
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches === still) return;
    still = reducedMotion.matches;
    // Not drawing yet: the start below picks up the new setting.
    if (!running) {
      if (still) lastTime = STILL_TIME;
      return;
    }
    if (still) {
      // Stop on the season showing now (the nearer one mid-blend).
      loop.stop();
      stillSeason = Math.round(seasonValue) % SEASON_COUNT;
      drawStill();
    } else {
      // Carry on with the timer from the season that was showing.
      clock.setSeason(stillSeason);
      started = false;
      lastElapsed = -1;
      loop.start();
    }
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
          if (still) drawStill();
        },
        // Back to the timer, starting from the season on screen now, then
        // straight into the normal blend to the next one.
        skipToNext: () => {
          if (forced) clock.setSeason(SEASON_NAMES.indexOf(forced.name));
          forced = null;
          clock.skipToNextBlend();
          if (still) drawStill();
        },
        // Back to the timer from a forced season: carry on from that season.
        resumeTimer: () => {
          if (forced) clock.setSeason(SEASON_NAMES.indexOf(forced.name));
          forced = null;
          if (still) drawStill();
        },
        setFixedTime: (t) => {
          fixedTime = t;
          if (still) drawStill();
        },
      });
    });
  }

  // Lay out again when the canvas changes size or the pixel ratio changes
  // (zoom, or moving to another screen). The layout (and --fire-left for
  // the intro panel) is set now, so the content never shifts.
  if (still) lastTime = STILL_TIME;
  applyLayout();
  new ResizeObserver(relayout).observe(canvas);
  watchPixelRatio(relayout);

  // The drawing waits until the page has loaded and the browser is idle,
  // so it never competes with the content showing up. The canvas stays
  // hidden until its first frame, then fades in as before.
  afterLoadAndIdle(() => {
    running = true;
    if (still) drawStill();
    else loop.start();
  });
}

// Runs start once the page has loaded and the browser has a quiet moment
// (at most START_IDLE_TIMEOUT ms later). Browsers without
// requestIdleCallback wait a short fixed time instead.
function afterLoadAndIdle(start: () => void): void {
  const whenIdle = (): void => {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(start, { timeout: START_IDLE_TIMEOUT });
    } else {
      setTimeout(start, START_FALLBACK_DELAY);
    }
  };
  if (document.readyState === 'complete') whenIdle();
  else window.addEventListener('load', whenIdle, { once: true });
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

// If the desktop row of nav links is too wide, it scrolls sideways. The browser leaves a
// focused link where it is if any of it shows, which can cut off its focus
// ring, so bring the whole link into view (the list's scroll-padding keeps
// room for the ring).
function keepFocusedNavLinkInView(): void {
  const list = document.querySelector('.site-nav__links');
  if (!list) return;
  list.addEventListener('focusin', (event) => {
    if (event.target instanceof HTMLElement) {
      event.target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  });
}

keepFocusedNavLinkInView();
enhanceNavMenu();
startBackdrop();
