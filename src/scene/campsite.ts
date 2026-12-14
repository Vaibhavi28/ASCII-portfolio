// The night campsite, drawn into the character grid every frame.
// Ported from the approved designs in docs/reference/campsite_*.html.
//
// Layers paint from back to front: sky, Milky Way, stars, shooting star,
// aurora, moon, clouds, mountains, pines, big trees, ground, tent,
// firelight, logs, flames, embers, smoke, fog, fireflies, weather particles.
//
// Coordinates: every layer draws in scene coordinates, the 120 by 44 design
// from the reference files. The grid is usually bigger than that, to fill
// the screen: extra columns are scene x below 0 or from 120 up, extra sky
// rows are scene y below 0. Sky, stars, mountains, pines, ground, fog and
// particles carry on across the extra area. The fire, tent, trees, moon,
// aurora and Milky Way keep their reference positions.
//
// Everything random comes from fixed seeds or from hashing the scene cell,
// so the scene is the same on every load, at every screen size and in every
// season. The tent, fire and layout never change between seasons.
//
// Work that only depends on the screen size (noise textures, the ridge,
// stars and pines in the extra area) is redone only when the grid changes
// size, so the frame loop does not create new arrays or objects.

import { clamp, mix, type Color, type Ramp } from '../engine/color';
import { NONE, type Grid } from '../engine/grid';
import type { FitRegion } from '../engine/layout';
import { fbm, hash, noise2, seeded } from '../engine/noise';
import {
  AUTUMN_TREE,
  BLOSSOM,
  CLOUD,
  CLOUD_SILVER,
  EMBER_MAX_RISE,
  FLAME_LEAN,
  FIRE,
  FIREFLY,
  FOG,
  LEAF_GLOW,
  LEAF_SHADE,
  LEAVES,
  LOG,
  MAX_FIREFLIES,
  MAX_PARTICLES,
  MAX_STARS,
  MILKY_CORE,
  MILKY_DUST,
  MILKY_GLOW,
  MILKY_STARS,
  MOON_MARE,
  MOON_SHADOW,
  PARTICLE_MAX_FALL,
  PARTICLE_MAX_SIDEWAYS,
  PARTICLE_WIND_MAX_RATIO,
  PETALS,
  PINE_SNOW_DARK,
  PINE_SNOW_LIGHT,
  SMOKE,
  SNOW,
  SNOW_SPARKLE,
  STAR,
  TENT,
  TENT_SNOW_DARK,
  TENT_SNOW_LIGHT,
  WARM,
  WIND_SPEED,
  type ParticleKind,
  type SeasonSettings,
  WIND_CHANGE_MAX_RATE,
} from './seasons';

// ---------- fixed layout ----------

// The scene as designed in the reference files.
export const COLS = 120;
export const ROWS = 44;
// Ground line, fire position and tent centre.
export const GY = 33;
export const FX = 50;
export const FY = 38;
export const TX = 76;

// The part of the scene that must always fit on screen.
// Wide screens show the whole scene; tall screens show the fire, tent
// and most of the left trees.
// Cell shape and grid size limits for computeLayout.
export const LAYOUT_OPTIONS = { cellAspect: 1.7, maxCols: 400, maxRows: 220 };

export const LANDSCAPE_FIT: FitRegion = { col0: 0, col1: COLS, row0: 0, row1: ROWS };
export const PORTRAIT_FIT: FitRegion = { col0: 20, col1: 100, row0: 14, row1: ROWS };

export const EMBER_COUNT = 40;
// Left edge of the logs and flames, in scene columns. The page uses it to
// keep the intro panel beside the fire on mid-size screens.
export const FIRE_LEFT_COL = FX - 6;
// Stars in the reference only appear in the top 24 rows.
const STAR_ROWS = 24;
// The aurora, moon glow and Milky Way fade out over this many rows above
// scene row 0, so they do not end in a hard line on tall screens.
const SKY_FADE_ROWS = 4;
// The firelight is too faint to see beyond this many columns from the fire.
const FIRELIGHT_REACH = 53;

// Seeds for things placed by hashing the scene cell.
const SEED_EXTRA_STAR = 701;
const SEED_EXTRA_PINE = 303;
const SEED_TILE = 501;
const SEED_BAND_STAR = 801;

// ---------- Milky Way shape ----------
// A diagonal band, in the same place as the reference: its centre line runs
// from low on the left to high on the right.
const MILKY_BOTTOM = GY - 6;
const MILKY_CORE_WIDTH = 2.6;
const MILKY_GLOW_WIDTH = 7.5;
// Chance of a small star in a cell at the very centre of the band.
const MILKY_STAR_CHANCE = 0.38;

function milkyOffset(x: number, y: number): number {
  return y - (24 - x * 0.18);
}

// Wide, clumpy glow that fades softly at the edges of the band.
function milkyGlowAt(x: number, y: number): number {
  const d = milkyOffset(x, y) / MILKY_GLOW_WIDTH;
  return Math.exp(-d * d) * (0.45 + 0.55 * fbm(x * 0.09, y * 0.22, 3, 83));
}

// Narrow, brighter core broken into star clouds.
function milkyCoreAt(x: number, y: number): number {
  const d = milkyOffset(x, y) / MILKY_CORE_WIDTH;
  return Math.exp(-d * d) * clamp(fbm(x * 0.14, y * 0.35, 3, 81) * 1.6 - 0.35);
}

// A thin dark lane of dust that wanders along the middle of the band,
// broken into patches.
function milkyDustAt(x: number, y: number): number {
  const lane = (noise2(x * 0.045, 0.5, 85) - 0.5) * 1.6;
  const d = (milkyOffset(x, y) - lane) / 0.85;
  return Math.exp(-d * d) * clamp((fbm(x * 0.09, y * 0.3, 2, 87) - 0.32) * 2.6);
}

function skyFade(y: number): number {
  return y >= 0 ? 1 : clamp((y + SKY_FADE_ROWS) / SKY_FADE_ROWS);
}

function ridgeAt(x: number): number {
  return (
    22 +
    5 * fbm(x * 0.05, 1, 3, 3) -
    4 * Math.exp(-(((x - 30) / 14) ** 2)) -
    3 * Math.exp(-(((x - 96) / 10) ** 2))
  );
}

// ---------- seeded positions in the reference area ----------
// Stars, pines, embers and particles come from one seeded sequence in the
// same order as the reference, so spring, summer and autumn match it.
// Winter's extra stars come from their own seed so they do not shift the
// pines: the layout stays identical in every season.

interface Star {
  x: number;
  y: number;
  ph: number;
  big: boolean;
}
interface Pine {
  x: number;
  h: number;
}
interface Ember {
  ph: number;
  dx: number;
  sp: number;
}
interface Particle {
  x: number;
  y: number;
  ph: number;
  sp: number;
  c: number;
}
interface Firefly {
  x: number;
  y: number;
  ph: number;
}

const BASE_STARS = 140;
const PINE_TRIES = 34;

function makeStar(rnd: () => number): Star {
  return {
    x: Math.floor(rnd() * COLS),
    y: Math.floor(rnd() * STAR_ROWS),
    ph: rnd() * 6.28,
    big: rnd() < 0.15,
  };
}

// Pines stay clear of the fire and tent.
function pineAllowed(x: number): boolean {
  return Math.abs(x - FX) > 12 && Math.abs(x - TX) > 14;
}

const rnd = seeded(11);
const stars: Star[] = Array.from({ length: Math.min(BASE_STARS, MAX_STARS) }, () => makeStar(rnd));
const pines: Pine[] = Array.from({ length: PINE_TRIES }, () => ({
  x: Math.floor(rnd() * COLS),
  h: 5 + rnd() * 6,
})).filter((p) => pineAllowed(p.x));
const embers: Ember[] = Array.from({ length: EMBER_COUNT }, () => ({
  ph: rnd(),
  dx: rnd() * 2 - 1,
  sp: 0.4 + rnd() * 0.6,
}));
const particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({
  x: rnd() * COLS,
  y: rnd() * ROWS,
  ph: rnd() * 6.28,
  sp: 0.6 + rnd() * 0.8,
  c: Math.floor(rnd() * 4),
}));

const extraStarRnd = seeded(29);
while (stars.length < MAX_STARS) stars.push(makeStar(extraStarRnd));

const flyRnd = seeded(47);
const fireflies: Firefly[] = Array.from({ length: MAX_FIREFLIES }, () => ({
  x: flyRnd() * COLS,
  y: GY - 6 + flyRnd() * 14,
  ph: flyRnd() * 6.28,
}));

// Densities measured from the reference, used to fill the extra area
// so it looks the same as the designed part.
const STAR_CELLS = COLS * STAR_ROWS;
const MAX_STAR_DENSITY = MAX_STARS / STAR_CELLS;
let pineColumns = 0;
for (let x = 0; x < COLS; x++) if (pineAllowed(x)) pineColumns++;
const PINE_DENSITY = pines.length / Math.max(1, pineColumns);

// ---------- per-size data ----------
// Rebuilt by prepare() when the grid changes size or origin.

const view = {
  cols: -1,
  rows: -1,
  originX: 0,
  originY: 0,
  // Visible scene range. x1 and y1 are exclusive.
  x0: 0,
  x1: 0,
  y0: 0,
  y1: 0,
};

// One value per grid cell.
let skyNoise = new Float32Array(0);
// Milky Way: soft glow, bright core and dark dust lane, each 0 to 1.
let milkyGlow = new Float32Array(0);
let milkyCore = new Float32Array(0);
let milkyDust = new Float32Array(0);
let moonMare = new Float32Array(0);
let rockNoise = new Float32Array(0);
let groundNoise = new Float32Array(0);
let driftNoise = new Float32Array(0);
// Ridge height for scene columns x0 - 1 to x1, at index x - x0 + 1.
let ridge = new Float32Array(0);

// Stars and pines outside the reference area.
let extraStarCount = 0;
let extraStarX = new Int32Array(0);
let extraStarY = new Int32Array(0);
let extraStarPh = new Float32Array(0);
let extraStarBig = new Uint8Array(0);
let extraStarRank = new Float32Array(0);
// Small stars packed inside the Milky Way band.
let bandStarCount = 0;
let bandStarX = new Int32Array(0);
let bandStarY = new Int32Array(0);
let bandStarPh = new Float32Array(0);
let bandStarBright = new Float32Array(0);
let bandStarTint = new Uint8Array(0);
// The star shows when the Milky Way strength is above this.
let bandStarRank = new Float32Array(0);
let extraPineCount = 0;
let extraPineX = new Int32Array(0);
let extraPineH = new Float32Array(0);

// Tiles of 120 by 44 that particles and fireflies repeat across.
// Tile (0, 0) is the reference; the others get a fixed shift.
let tileCount = 0;
let tileX = new Int32Array(0);
let tileY = new Int32Array(0);
let tileShiftX = new Float32Array(0);
let tileShiftY = new Float32Array(0);

function inReferenceStarArea(x: number, y: number): boolean {
  return x >= 0 && x < COLS && y >= 0 && y < STAR_ROWS;
}

function extraPineAt(x: number): boolean {
  return (x < 0 || x >= COLS) && hash(x, 0, SEED_EXTRA_PINE) < PINE_DENSITY;
}

function prepare(grid: Grid): void {
  const { cols, rows, originX, originY } = grid;
  view.cols = cols;
  view.rows = rows;
  view.originX = originX;
  view.originY = originY;
  const x0 = -originX;
  const x1 = cols - originX;
  const y0 = -originY;
  const y1 = Math.min(ROWS, rows - originY);
  view.x0 = x0;
  view.x1 = x1;
  view.y0 = y0;
  view.y1 = y1;

  const size = cols * rows;
  skyNoise = new Float32Array(size);
  milkyGlow = new Float32Array(size);
  milkyCore = new Float32Array(size);
  milkyDust = new Float32Array(size);
  moonMare = new Float32Array(size);
  rockNoise = new Float32Array(size);
  groundNoise = new Float32Array(size);
  driftNoise = new Float32Array(size);
  for (let y = y0; y < y1; y++) {
    const row = (y + originY) * cols + originX;
    const fade = skyFade(y);
    for (let x = x0; x < x1; x++) {
      const i = row + x;
      skyNoise[i] = fbm(x * 0.05, y * 0.2, 2, 2);
      if (fade > 0 && y < MILKY_BOTTOM) {
        milkyGlow[i] = milkyGlowAt(x, y) * fade;
        milkyCore[i] = milkyCoreAt(x, y) * fade;
        milkyDust[i] = milkyDustAt(x, y) * fade;
      }
      moonMare[i] = fbm(x * 0.55, y * 0.8, 2, 131);
      rockNoise[i] = fbm(x * 0.25, y * 0.35, 3, 5);
      groundNoise[i] = fbm(x * 0.12, y * 0.3, 2, 9);
      driftNoise[i] = fbm(x * 0.07, y * 0.45, 3, 141);
    }
  }

  ridge = new Float32Array(x1 - x0 + 2);
  for (let x = x0 - 1; x <= x1; x++) ridge[x - x0 + 1] = ridgeAt(x);

  // Stars in the extra sky: a star wherever the cell's hash falls under the
  // reference density. Only cells that could hold a star in some season
  // are kept; each season then shows the ones under its own density.
  const starTop = Math.min(y0, 0);
  const starBottom = Math.min(y1, STAR_ROWS);
  let count = 0;
  for (let pass = 0; pass < 2; pass++) {
    count = 0;
    for (let y = starTop; y < starBottom; y++) {
      for (let x = x0; x < x1; x++) {
        if (inReferenceStarArea(x, y)) continue;
        const rank = hash(x, y, SEED_EXTRA_STAR);
        if (rank >= MAX_STAR_DENSITY) continue;
        if (pass === 1) {
          extraStarX[count] = x;
          extraStarY[count] = y;
          extraStarPh[count] = hash(x, y, SEED_EXTRA_STAR + 1) * 6.28;
          extraStarBig[count] = hash(x, y, SEED_EXTRA_STAR + 2) < 0.15 ? 1 : 0;
          extraStarRank[count] = rank;
        }
        count++;
      }
    }
    if (pass === 0) {
      extraStarX = new Int32Array(count);
      extraStarY = new Int32Array(count);
      extraStarPh = new Float32Array(count);
      extraStarBig = new Uint8Array(count);
      extraStarRank = new Float32Array(count);
    }
  }
  extraStarCount = count;

  // Stars inside the Milky Way: dense near the core, held back by the dust.
  for (let pass = 0; pass < 2; pass++) {
    count = 0;
    for (let y = Math.max(y0, -SKY_FADE_ROWS); y < Math.min(y1, MILKY_BOTTOM); y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y + originY) * cols + originX + x;
        const chance =
          MILKY_STAR_CHANCE *
          ((milkyCore[i] ?? 0) * 0.75 + (milkyGlow[i] ?? 0) * 0.25) *
          (1 - (milkyDust[i] ?? 0));
        if (chance <= 0) continue;
        const roll = hash(x, y, SEED_BAND_STAR);
        if (roll >= chance) continue;
        if (pass === 1) {
          bandStarX[count] = x;
          bandStarY[count] = y;
          bandStarPh[count] = hash(x, y, SEED_BAND_STAR + 1) * 6.28;
          bandStarBright[count] = hash(x, y, SEED_BAND_STAR + 2);
          bandStarTint[count] = Math.floor(hash(x, y, SEED_BAND_STAR + 3) * MILKY_STARS.length);
          bandStarRank[count] = roll / chance;
        }
        count++;
      }
    }
    if (pass === 0) {
      bandStarX = new Int32Array(count);
      bandStarY = new Int32Array(count);
      bandStarPh = new Float32Array(count);
      bandStarBright = new Float32Array(count);
      bandStarTint = new Uint8Array(count);
      bandStarRank = new Float32Array(count);
    }
  }
  bandStarCount = count;

  // Pines in the extra columns, including a few just off screen whose
  // branches can still reach in.
  const margin = 8;
  count = 0;
  for (let x = x0 - margin; x < x1 + margin; x++) if (extraPineAt(x)) count++;
  extraPineX = new Int32Array(count);
  extraPineH = new Float32Array(count);
  count = 0;
  for (let x = x0 - margin; x < x1 + margin; x++) {
    if (!extraPineAt(x)) continue;
    extraPineX[count] = x;
    extraPineH[count] = 5 + hash(x, 1, SEED_EXTRA_PINE) * 6;
    count++;
  }
  extraPineCount = count;

  // Particle tiles covering the visible area.
  const tx0 = Math.floor(x0 / COLS);
  const tx1 = Math.floor((x1 - 1) / COLS);
  const ty0 = Math.floor(y0 / ROWS);
  const ty1 = Math.floor((y1 - 1) / ROWS);
  tileCount = Math.max(0, (tx1 - tx0 + 1) * (ty1 - ty0 + 1));
  tileX = new Int32Array(tileCount);
  tileY = new Int32Array(tileCount);
  tileShiftX = new Float32Array(tileCount);
  tileShiftY = new Float32Array(tileCount);
  count = 0;
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const home = tx === 0 && ty === 0;
      tileX[count] = tx;
      tileY[count] = ty;
      tileShiftX[count] = home ? 0 : hash(tx, ty, SEED_TILE) * COLS;
      tileShiftY[count] = home ? 0 : hash(tx, ty, SEED_TILE + 1) * ROWS;
      count++;
    }
  }
}

function prepareIfNeeded(grid: Grid): void {
  if (
    grid.cols !== view.cols ||
    grid.rows !== view.rows ||
    grid.originX !== view.originX ||
    grid.originY !== view.originY
  ) {
    prepare(grid);
  }
}

// ---------- wind ----------
// One shared wind value that gusts slowly. Worked out once per frame and
// reused by every layer. Kept in one object that is updated in place.

export interface Wind {
  // Time for wind-driven motion: real time scaled by WIND_SPEED.
  time: number;
  // 0 to 1, the raw gust cycle.
  value: number;
  // How hard it pushes things this frame, scaled by the season.
  gust: number;
  // The gust cycle as 0.4 to 1, the same in every season.
  shape: number;
  // Total of shape over time so far, in seconds at full gust. Particles
  // move by this, so their speed follows the gust but never builds up.
  drift: number;
  // The season's own particle wind for petals, leaves and snow, 0 to 1
  // (1 in the windiest season). These only exist in their own season.
  particle: number;
  // The same for embers, but from the shared motion, which changes
  // gradually between seasons.
  ember: number;
  // Wind strength in use (from the shared motion).
  strength: number;
}

// The parts of a season that move things: wind and fire strength.
// When two seasons are blended, both are drawn with the same motion so
// flames, smoke, pines and grass line up and only colours crossfade.
// A SeasonSettings object works as a Motion too.
export interface Motion {
  windStrength: number;
  fireStrength: number;
}

// Flying things use a wind strength limited to 1 to PARTICLE_WIND_MAX_RATIO,
// so the windiest season's are never more than that many times another's.
function particleWind(windStrength: number): number {
  return Math.min(Math.max(windStrength, 1), PARTICLE_WIND_MAX_RATIO) / PARTICLE_WIND_MAX_RATIO;
}

const GUST_RATE = 0.45;
const GUST_PEAK = 1.5;

const wind: Wind = {
  time: 0,
  value: 0,
  gust: 0,
  shape: 0,
  drift: 0,
  particle: 0,
  ember: 0,
  strength: 0,
};

function updateWind(t: number, season: SeasonSettings, motion: Readonly<Motion>): void {
  const k = GUST_RATE * WIND_SPEED;
  wind.time = t * WIND_SPEED;
  wind.value = Math.sin(t * k) * 0.5 + 0.5;
  const raw = 0.6 + wind.value * 0.9;
  wind.gust = raw * motion.windStrength;
  wind.strength = motion.windStrength;
  wind.shape = raw / GUST_PEAK;
  // raw = 1.05 + 0.45 sin(kt), so its total over time has an exact formula.
  const swing = k > 1e-9 ? (0.45 * (1 - Math.cos(t * k))) / k : 0;
  wind.drift = (1.05 * t + swing) / GUST_PEAK;
  wind.particle = particleWind(season.windStrength);
  wind.ember = particleWind(motion.windStrength);
}

// ---------- flying things: speeds within the limits in seasons.ts ----------

const MAX_SP = 1.4;
// Gentle side-to-side flutter shared by petals, leaves and snow.
const SIDE_WOBBLE_AMP = 0.5;
const SIDE_WOBBLE_RATE = 0.6;
// Up-and-down bob of petals and leaves as they fall.
const FALL_WOBBLE_AMP = 0.8;
const FALL_WOBBLE_RATE = 0.8;
// Far snowflakes are slower, for depth.
const FAR_SNOW_SIDEWAYS = 0.45;
const FAR_SNOW_FALL = 0.47;
const NEAR_SNOW_SP = 1.15;
// What is left of each limit once the wobble has taken its share.
const SIDE_BUDGET = Math.max(0, PARTICLE_MAX_SIDEWAYS - SIDE_WOBBLE_AMP * SIDE_WOBBLE_RATE);
const LEAF_FALL_BUDGET = Math.max(0, PARTICLE_MAX_FALL - FALL_WOBBLE_AMP * FALL_WOBBLE_RATE);
// Ember sideways wobble, and their total rise over a lifetime.
const EMBER_WOBBLE_AMP = 0.8;
const EMBER_WOBBLE_RATE = 1;
const EMBER_RISE_ROWS = 24;
// Lifetime per second for the fastest ember (sp = 1).
const EMBER_MAX_RATE = EMBER_MAX_RISE / EMBER_RISE_ROWS;
// How far an ember is carried sideways over its life at full gust.
// The carry speed is this times the life rate, plus a small part from the
// gust changing, so the total stays under the sideways limit.
const GUST_SHAPE_MAX_CHANGE = (0.45 * GUST_RATE * WIND_SPEED) / GUST_PEAK;
// Fastest the embers' wind factor can change while seasons blend.
const EMBER_WIND_MAX_CHANGE = WIND_CHANGE_MAX_RATE / PARTICLE_WIND_MAX_RATIO;
const EMBER_CARRY = Math.max(
  0,
  (PARTICLE_MAX_SIDEWAYS - EMBER_WOBBLE_AMP * EMBER_WOBBLE_RATE) /
    (EMBER_MAX_RATE + GUST_SHAPE_MAX_CHANGE + EMBER_WIND_MAX_CHANGE),
);

// ---------- helpers ----------

// Grid index of a scene cell that is known to be on the grid.
function cell(x: number, y: number): number {
  return (y + view.originY) * view.cols + x + view.originX;
}

// Blends a cell's existing colours toward c. Empty colours stay empty,
// so light never paints over a shape that is not there.
function tint(grid: Grid, i: number, c: Color, kFg: number, kBg: number): void {
  const f = grid.fg[i] ?? NONE;
  const b = grid.bg[i] ?? NONE;
  if (f !== NONE) grid.fg[i] = mix(f, c, kFg);
  if (b !== NONE) grid.bg[i] = mix(b, c, kBg);
}

// Fire glow, falling off with distance from the fire.
function fireGlow(x: number, y: number, falloff: number): number {
  return Math.exp(-Math.hypot((x - FX) / 2.1, y - FY) / falloff);
}

// ---------- layers ----------

function drawSky(grid: Grid, s: SeasonSettings): void {
  const { x0, x1, y0 } = view;
  for (let y = y0; y < GY; y++) {
    for (let x = x0; x < x1; x++) {
      const n = skyNoise[cell(x, y)] ?? 0;
      grid.set(x, y, '█', s.sky(clamp(y / GY + (n - 0.5) * 0.15)));
    }
  }
}

// The Milky Way: soft glow, a brighter core, and a dark dust lane, then a
// dense cluster of small stars on top so it reads as stars, not a cloud.
function drawMilkyWay(grid: Grid, t: number, s: SeasonSettings): void {
  const { x0, x1, y0 } = view;
  const k = s.milkyWay;
  for (let y = Math.max(y0, -SKY_FADE_ROWS); y < MILKY_BOTTOM; y++) {
    for (let x = x0; x < x1; x++) {
      const i = cell(x, y);
      const glow = milkyGlow[i] ?? 0;
      if (glow < 0.02) continue;
      let c = mix(grid.fg[i] ?? 0, MILKY_GLOW, clamp(glow * 0.45 * k));
      c = mix(c, MILKY_CORE, clamp((milkyCore[i] ?? 0) * 0.3 * k));
      c = mix(c, MILKY_DUST, clamp((milkyDust[i] ?? 0) * 0.75));
      grid.fg[i] = c;
    }
  }
  const dim = s.sky(0.2);
  for (let n = 0; n < bandStarCount; n++) {
    if ((bandStarRank[n] ?? 1) >= k) continue;
    const ph = bandStarPh[n] ?? 0;
    const bright = bandStarBright[n] ?? 0;
    // A slow, gentle twinkle, softer than the field stars.
    const tw = 0.8 + 0.2 * Math.sin(t * (0.5 + ph * 0.15) + ph * 6);
    const char = bright > 0.94 ? '•' : bright > 0.55 ? '·' : '.';
    const tintColor = MILKY_STARS[bandStarTint[n] ?? 0] ?? STAR;
    grid.set(
      bandStarX[n] ?? 0,
      bandStarY[n] ?? 0,
      char,
      mix(dim, tintColor, clamp((0.35 + bright * 0.55) * tw)),
    );
  }
}

function drawStar(
  grid: Grid,
  t: number,
  x: number,
  y: number,
  ph: number,
  big: boolean,
  dim: Color,
): void {
  const tw = Math.sin(t * (1.5 + ph) + ph * 6);
  if (tw <= -0.4) return;
  const char = big && tw > 0.6 ? '•' : tw > 0.3 ? '·' : '.';
  grid.set(x, y, char, mix(dim, STAR, clamp(0.4 + tw * 0.6)));
}

function drawStars(grid: Grid, t: number, s: SeasonSettings): void {
  const dim = s.sky(0.2);
  for (let k = 0; k < s.stars; k++) {
    const star = stars[k];
    if (!star) break;
    drawStar(grid, t, star.x, star.y, star.ph, star.big, dim);
  }
  const density = s.stars / STAR_CELLS;
  for (let k = 0; k < extraStarCount; k++) {
    if ((extraStarRank[k] ?? 1) >= density) continue;
    drawStar(
      grid,
      t,
      extraStarX[k] ?? 0,
      extraStarY[k] ?? 0,
      extraStarPh[k] ?? 0,
      extraStarBig[k] === 1,
      dim,
    );
  }
}

// One shooting star every shootingStarPeriod seconds, each lasting 1 second.
function drawShootingStar(grid: Grid, t: number, s: SeasonSettings): void {
  const period = s.shootingStarPeriod;
  const phase = t % period;
  if (phase >= 1) return;
  const k = phase * 0.25;
  const slot = Math.floor(t / period);
  const sx = 20 + ((slot * 37) % 70);
  const sy = 2 + ((slot * 13) % 8);
  const dim = s.sky(0.2);
  for (let j = 0; j < 7; j++) {
    grid.set(sx + k * 60 - j * 1.6, sy + k * 18 - j * 0.5, '▀', mix(dim, STAR, 1 - j / 7));
  }
}

function drawAurora(grid: Grid, t: number, s: SeasonSettings): void {
  const { x0, x1, y0 } = view;
  const top = Math.max(y0, -SKY_FADE_ROWS);
  for (let x = x0; x < x1; x++) {
    const base = 9 + 3.5 * Math.sin(x * 0.045 + t * 0.25) + 2 * Math.sin(x * 0.11 - t * 0.4);
    const ray = fbm(x * 0.18 + t * 0.35, t * 0.1, 3, 41);
    const columnK = (0.35 + ray * 0.9) * s.auroraStrength * clamp(1.2 - Math.abs(x - 60) / 75);
    if (columnK <= 0) continue;
    for (let y = top; y < GY; y++) {
      const below = y - base;
      const k =
        (below > 0 ? Math.exp(-below / 2.2) : Math.exp(below / (5 + ray * 6))) *
        columnK *
        skyFade(y);
      if (k < 0.08) continue;
      const c = s.aurora(clamp(0.25 + ray * 0.4 + (base - y) * 0.035));
      const amount = clamp(k * 0.9);
      tint(grid, cell(x, y), c, amount, amount);
    }
  }
}

function drawMoon(grid: Grid, s: SeasonSettings): void {
  const m = s.moon;
  if (!m) return;
  const { x0, x1, y0 } = view;
  for (let y = Math.max(y0, -SKY_FADE_ROWS); y < GY; y++) {
    const fade = skyFade(y);
    for (let x = x0; x < x1; x++) {
      const d = Math.hypot((x - m.x) / 2, y - m.y);
      const i = cell(x, y);
      const inDisc = d < m.r;
      const inShadow = m.crescent && Math.hypot((x - m.x - 2) / 2, y - m.y + 0.6) < m.r * 0.9;
      if (inDisc && !inShadow) {
        const mare = clamp(((moonMare[i] ?? 0) - 0.42) * 1.4);
        const surface = mix(m.color, MOON_MARE, mare * 0.55);
        grid.set(x, y, '█', mix(surface, MOON_SHADOW, Math.pow(d / m.r, 3) * 0.35));
        continue;
      }
      const glow = Math.exp(-Math.max(0, d - m.r) / (m.r * 0.9)) * 0.22 * fade;
      tint(grid, i, m.color, glow, glow);
    }
  }
}

// ---------- clouds ----------
// Thin wispy streaks in two layers. The upper layer crosses the moon's row,
// so now and then a wisp drifts partly over it.
const CLOUD_TOP = 3;
const CLOUD_BOTTOM = 18;
// Cells per second of wind time.
const CLOUD_DRIFT = 1;
// Wisp length (smaller scale is longer) and how much sky shows between them.
const CLOUD_WISP_SCALE = 0.026;
const CLOUD_WISP_CUT = 0.46;
// How far, in rows, moonlight silvers the cloud edges.
const CLOUD_MOONLIGHT_REACH = 6;

function cloudLayers(y: number): number {
  const a = (y - 8.5) / 1.9;
  const b = (y - 15) / 1.5;
  return Math.exp(-a * a) + 0.75 * Math.exp(-b * b);
}

// Cloud density at a scene position, 0 to 1. sx is x already moved by the
// drift. Long sideways streaks, thinned into lines, broken into wisps.
function cloudDensity(sx: number, y: number, layers: number): number {
  const line = 1 - Math.abs(2 * fbm(sx * 0.03, y * 0.9, 3, 91) - 1);
  const wisps = clamp((fbm(sx * CLOUD_WISP_SCALE, y * 0.25, 2, 93) - CLOUD_WISP_CUT) * 3.5);
  return clamp(line * line * line * wisps * layers * 1.4);
}

function drawClouds(grid: Grid, s: SeasonSettings): void {
  const { x0, x1, y0 } = view;
  const offset = wind.time * CLOUD_DRIFT;
  const m = s.moon;
  for (let y = Math.max(y0, CLOUD_TOP); y < CLOUD_BOTTOM; y++) {
    const layers = cloudLayers(y);
    if (layers < 0.03) continue;
    for (let x = x0; x < x1; x++) {
      const sx = x - offset;
      const density = cloudDensity(sx, y, layers);
      if (density < 0.02) continue;
      const i = cell(x, y);
      let c = mix(grid.fg[i] ?? 0, CLOUD, density * 0.7);
      if (m) {
        // Moonlight: edges facing the moon, where the cloud thins toward it,
        // catch a silver rim.
        const dx = (m.x - x) / 2;
        const dy = m.y - y;
        const dist = Math.hypot(dx, dy);
        const light = Math.exp(-dist / CLOUD_MOONLIGHT_REACH);
        if (light > 0.03) {
          const step = dist > 0.001 ? 1 / dist : 0;
          const ny = y + dy * step;
          const toward = cloudDensity(sx + dx * 2 * step, ny, cloudLayers(ny));
          const rim = clamp((density - toward) * 3);
          c = mix(c, CLOUD_SILVER, clamp(light * (rim * 0.85 + density * 0.15)));
        }
      }
      grid.fg[i] = c;
      const b = grid.bg[i] ?? NONE;
      if (b !== NONE) grid.bg[i] = mix(b, CLOUD, density * 0.7);
    }
  }
}

function drawMountains(grid: Grid, s: SeasonSettings): void {
  const { x0, x1, y0 } = view;
  for (let x = x0; x < x1; x++) {
    const r = x - x0 + 1;
    const top = ridge[r] ?? 0;
    const slope = (ridge[r + 1] ?? top) - (ridge[r - 1] ?? top);
    for (let y = Math.max(y0, Math.floor(top)); y < GY; y++) {
      const depth = y - top;
      const n = rockNoise[cell(x, y)] ?? 0;
      const snowy = s.snow && depth < 1 + n * 2.2 && top < 24.5;
      const v = snowy
        ? clamp(0.7 + slope * 0.1 + (n - 0.5) * 0.2 - depth * 0.08)
        : clamp(0.12 + depth * 0.02 + (n - 0.5) * 0.25);
      grid.set(x, y, '█', s.mountain(v));
    }
  }
}

function drawPine(grid: Grid, s: SeasonSettings, px: number, h: number, body: Color): void {
  const top = GY - h;
  const sway = Math.sin(wind.time * 1.2 + px) * 0.4 * wind.gust;
  for (let y = Math.floor(top); y < GY + 1; y++) {
    const w = (y - top) * 0.45;
    const lean = (sway * (GY - y)) / h;
    for (let x = Math.round(px - w + lean); x <= px + w + lean; x++) {
      const snowEdge =
        s.snow && (y - top) % 3 < 1 && Math.abs(x - px) > w - 1.6 && hash(x, y, 5) < 0.35;
      grid.set(x, y, '█', snowEdge ? mix(PINE_SNOW_DARK, PINE_SNOW_LIGHT, hash(x, y, 6)) : body);
    }
  }
}

function drawPines(grid: Grid, s: SeasonSettings): void {
  const body = s.pine(0.5);
  for (let k = 0; k < extraPineCount; k++) {
    drawPine(grid, s, extraPineX[k] ?? 0, extraPineH[k] ?? 5, body);
  }
  // Seasons with big trees hide the reference pines that stand where the
  // trees are. Pines in the extra columns always show.
  for (const p of pines) {
    if (p.x < s.pineMinX) continue;
    drawPine(grid, s, p.x, p.h, body);
  }
}

// A round, leafy tree with a trunk, lit on the side facing the fire.
function drawBlobTree(
  grid: Grid,
  cx: number,
  top: number,
  w: number,
  h: number,
  colors: Ramp,
  seed: number,
): void {
  for (let y = top; y < top + h; y++) {
    for (let x = cx - w; x <= cx + w; x++) {
      const d = Math.hypot((x - cx) / w, (y - top - h * 0.5) / (h * 0.55));
      const n = fbm((x + Math.sin(wind.time * 0.8 + y) * 0.5) * 0.25, y * 0.35, 3, seed);
      if (d + (0.5 - n) * 0.8 >= 1) continue;
      const lit = fireGlow(x, y, 12) * 0.5;
      const v = 0.15 + n * 0.55 - ((y - top) / h) * 0.35 + ((x - cx) / w) * 0.12 + lit;
      grid.set(x, y, hash(x, y, seed) < 0.12 ? '▓' : '█', colors(clamp(v)));
    }
  }
  for (let y = top + h - 3; y < GY + 2; y++) {
    grid.set(cx, y, '█', LOG(0.35));
    if (y > GY - 3) grid.set(cx - 1, y, '▐', LOG(0.2));
  }
}

function drawBigTrees(grid: Grid, s: SeasonSettings): void {
  if (s.blossomTree) drawBlobTree(grid, 20, 14, 10, 13, BLOSSOM, 101);
  if (s.autumnTrees) {
    drawBlobTree(grid, 14, 17, 8, 11, AUTUMN_TREE, 111);
    drawBlobTree(grid, 28, 20, 6, 9, AUTUMN_TREE, 112);
  }
}

function drawGround(grid: Grid, t: number, s: SeasonSettings): void {
  const { x0, x1, y0, y1 } = view;
  const auroraGlow = s.aurora(0.55);
  for (let y = Math.max(y0, GY); y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = cell(x, y);
      if (s.snow) {
        const drift = driftNoise[i] ?? 0;
        const c = s.ground(clamp(0.35 + drift * 0.55 + (y - GY) * 0.012));
        grid.set(x, y, '█', mix(c, auroraGlow, 0.1 * clamp(1 - (y - GY) / 10)));
        if (hash(x, y, 3) < 0.04 && Math.sin(t * 2 + x * y) > 0.6) {
          grid.set(x, y, '·', SNOW_SPARKLE);
        }
        continue;
      }
      const v = clamp(0.2 + (y - GY) * 0.03 + ((groundNoise[i] ?? 0) - 0.5) * 0.3);
      const sway = Math.sin(x * 0.3 - wind.time * 2.4 + y * 0.2) * wind.gust;
      const char = hash(x, y, 3) < 0.5 ? (sway > 0.4 ? '╱' : '/') : '█';
      grid.set(x, y, char, s.ground(v + 0.15), s.ground(v * 0.6));
    }
  }
}

function drawTent(grid: Grid, s: SeasonSettings): void {
  for (let y = 27; y <= 37; y++) {
    const half = (y - 27) * 1.15;
    for (let x = Math.round(TX - half); x <= TX + half; x++) {
      const side = (x - TX) / (half + 0.01);
      const v = 0.55 - side * 0.3 + 0.15 * (1 - (x - (TX - half)) / (2 * half + 1));
      const door = Math.abs(x - TX) < (y - 29) * 0.45 && y > 30;
      const snowCap =
        s.snow && (y < 29 || (Math.abs(x - TX) > half - 1.6 && hash(x, y, 9) < 0.55 && y < 36));
      const c = door
        ? TENT(0.05)
        : snowCap
          ? mix(TENT_SNOW_DARK, TENT_SNOW_LIGHT, clamp(0.5 - side * 0.5))
          : TENT(clamp(v));
      grid.set(x, y, '█', c);
    }
  }
  // The door flap flutters in the wind.
  const flap = Math.sin(wind.time * 6) * 0.5 * wind.gust;
  for (let y = 30; y <= 37; y++) grid.set(TX - (y - 29) * 0.45 - 0.5 + flap, y, '▌', TENT(0.85));
  grid.set(TX, 26, '▀', TENT(0.3));
}

function drawFirelight(grid: Grid, t: number, motion: Readonly<Motion>): void {
  const { x0, x1, y0, y1 } = view;
  const flicker = Math.sin(t * 13);
  const left = Math.max(x0, FX - FIRELIGHT_REACH);
  const right = Math.min(x1, FX + FIRELIGHT_REACH + 1);
  for (let y = Math.max(y0, 18); y < y1; y++) {
    for (let x = left; x < right; x++) {
      const d = Math.hypot((x - FX) / 2.1, y - FY);
      const k =
        Math.exp(-d / 7) *
        (0.75 + 0.25 * Math.sin(t * 9 + x * 0.3) * flicker) *
        motion.fireStrength;
      if (k < 0.03) continue;
      tint(grid, cell(x, y), WARM, clamp(k * 0.8), clamp(k * 0.55));
    }
  }
}

function drawLogs(grid: Grid, s: SeasonSettings): void {
  const under = s.ground(0.25);
  for (let x = FX - 5; x <= FX + 5; x++) grid.set(x, FY + 1, '▀', LOG(0.8), under);
  for (let i = -4; i <= 4; i++) grid.set(FX + i, FY + (Math.abs(i) > 2 ? 0 : 1), '▄', LOG(0.6));
}

function drawFlames(grid: Grid, t: number): void {
  for (let y = FY; y > FY - 11; y--) {
    const h = (FY - y) / 11;
    const lean = h * h * 3 * FLAME_LEAN * wind.gust;
    for (let dx = -6; dx <= 6; dx++) {
      const n =
        noise2(dx * 0.45 - t * 1.4, y * 0.5 + t * 6, 61) * 0.7 +
        noise2(dx * 1.1, y * 0.9 + t * 9, 62) * 0.3;
      const k = n - (Math.abs(dx) / ((1 - h * 0.8) * 5.5 + 0.5)) * 0.7 - h * 0.55 + 0.25;
      if (k < 0.12) continue;
      const char = k > 0.32 ? '█' : k > 0.22 ? '▓' : '▒';
      grid.set(FX + dx + lean, y, char, FIRE(clamp(k * 1.3 + (1 - h) * 0.25)));
    }
  }
}

// A position, reused so the frame loop does not create objects.
export interface Point {
  x: number;
  y: number;
}

const spot: Point = { x: 0, y: 0 };

// Where an ember is: it rises steadily and drifts with the gust, within the
// speed limits. Returns its life from 0 to 1. Uses the wind for time t.
function emberAt(e: Ember, t: number, out: Point): number {
  const life = (t * e.sp * EMBER_MAX_RATE + e.ph) % 1;
  out.y = FY - 2 - life * EMBER_RISE_ROWS;
  out.x =
    FX +
    e.dx * 2 +
    life * EMBER_CARRY * wind.shape * wind.ember +
    Math.sin(t * EMBER_WOBBLE_RATE + e.ph * 20) * EMBER_WOBBLE_AMP;
  return life;
}

// How many of a list to draw, for a share of 0 to 1 (see PHONE_PARTICLE_SHARE).
export function sharedCount(total: number, share: number): number {
  return Math.round(total * clamp(share));
}

function drawEmbers(grid: Grid, t: number, share: number): void {
  const count = sharedCount(EMBER_COUNT, share);
  for (let k = 0; k < count; k++) {
    const e = embers[k];
    if (!e) break;
    const life = emberAt(e, t, spot);
    if (life >= 0.9) continue;
    grid.set(spot.x, spot.y, life < 0.4 ? '•' : '·', FIRE(clamp(0.95 - life)));
  }
}

function drawSmoke(grid: Grid): void {
  const { x1, y0 } = view;
  for (let y = Math.max(y0, 10); y < FY - 8; y++) {
    const up = FY - 8 - y;
    const cx = FX + up * 1.2 * wind.gust + Math.sin(up * 0.3 - wind.time) * 2;
    for (let x = FX; x < x1; x++) {
      const k =
        fbm(x * 0.15 - wind.time * 0.6, y * 0.3 + wind.time * 0.4, 3, 71) -
        (Math.abs(x - cx) / (2 + up * 0.35)) * 0.5 -
        up * 0.02;
      if (k <= 0.42) continue;
      // Smoke is see-through: whatever was in the cell shows behind it.
      const behind = grid.fg[cell(x, y)] ?? NONE;
      grid.set(x, y, '▒', SMOKE(clamp((k - 0.4) * 3)), behind === NONE ? undefined : behind);
    }
  }
}

function drawFog(grid: Grid): void {
  const { x0, x1, y0, y1 } = view;
  for (let y = Math.max(y0, GY - 3); y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const n = fbm(x * 0.06 - wind.time * 0.15, y * 0.5, 3, 121) - Math.abs(y - (GY + 1)) * 0.04;
      if (n <= 0.42) continue;
      const k = clamp((n - 0.42) * 1.2) * 0.5;
      tint(grid, cell(x, y), FOG, k, k * 0.8);
    }
  }
}

// Fireflies stay near the ground, so they only repeat sideways.
function drawFireflies(grid: Grid, t: number, s: SeasonSettings): void {
  for (let tile = 0; tile < tileCount; tile++) {
    if (tileY[tile] !== 0) continue;
    const baseX = (tileX[tile] ?? 0) * COLS;
    const shiftX = tileShiftX[tile] ?? 0;
    for (let k = 0; k < s.fireflies; k++) {
      const f = fireflies[k];
      if (!f) break;
      if (Math.sin(t * 2 + f.ph * 3) <= 0.2) continue;
      // The shift wraps inside the tile, so each tile keeps its own fireflies.
      const x = baseX + ((f.x + shiftX) % COLS) + Math.sin(t * 0.7 + f.ph) * 3;
      const y = f.y + Math.sin(t * 0.9 + f.ph * 2) * 1.5;
      grid.set(x, y, '•', FIREFLY);
    }
  }
}

// Weather particles repeat in every tile. Each one wraps around inside its
// own tile, so where it is never depends on the screen size.
// Where a petal, leaf or snowflake is inside its tile, before wrapping,
// with its tile shift already added. Uses the wind for time t.
function particleAt(
  p: Particle,
  kind: ParticleKind,
  t: number,
  sx: number,
  sy: number,
  out: Point,
): void {
  const speed = p.sp / MAX_SP;
  // Sideways distance so far: the fastest particle's, scaled by this one's speed.
  const sideways = SIDE_BUDGET * wind.particle * wind.drift * speed;
  const flutter = Math.sin(t * SIDE_WOBBLE_RATE + p.ph) * SIDE_WOBBLE_AMP;
  if (kind === 'snow') {
    // Snow with depth: near flakes are bigger and faster, far ones dim and slow.
    const near = p.sp > NEAR_SNOW_SP;
    const depth = near ? 1 : FAR_SNOW_SIDEWAYS;
    out.x = p.x + sx + (sideways + flutter) * depth;
    out.y = p.y + sy + t * PARTICLE_MAX_FALL * speed * (near ? 1 : FAR_SNOW_FALL);
    return;
  }
  const bob = Math.sin(t * FALL_WOBBLE_RATE + p.ph * 2) * FALL_WOBBLE_AMP;
  out.x = p.x + sx + sideways + flutter;
  out.y = p.y + sy + t * LEAF_FALL_BUDGET * speed + bob;
}

function drawParticles(grid: Grid, t: number, s: SeasonSettings, share: number): void {
  const kind = s.particles;
  if (kind === 'none') return;
  const count = sharedCount(s.particleCount, share);
  const fallback = s.sky(0.3);
  for (let tile = 0; tile < tileCount; tile++) {
    const baseX = (tileX[tile] ?? 0) * COLS;
    const baseY = (tileY[tile] ?? 0) * ROWS;
    const shiftX = tileShiftX[tile] ?? 0;
    const shiftY = tileShiftY[tile] ?? 0;
    for (let k = 0; k < count; k++) {
      const p = particles[k];
      if (!p) break;
      particleAt(p, kind, t, shiftX, shiftY, spot);
      // Wrap inside the tile, so a particle's place never depends on screen size.
      const x = baseX + (spot.x % COLS);
      const y = baseY + (spot.y % ROWS);
      if (kind === 'petals' || kind === 'leaves') {
        if (kind === 'leaves') {
          // Leaves stay dark and only glow when they pass near the fire.
          const leaf = mix(LEAVES[p.c % LEAVES.length] ?? STAR, LEAF_SHADE, 0.45);
          const c = mix(leaf, LEAF_GLOW, fireGlow(x, y, 9) * 0.6);
          grid.set(x, y, Math.sin(t * 4 + p.ph) > 0 ? '•' : "'", c);
          continue;
        }
        const c = PETALS[p.c % PETALS.length] ?? STAR;
        grid.set(x, y, Math.sin(t * 3 + p.ph) > 0 ? '•' : "'", c);
      } else {
        if (p.sp > NEAR_SNOW_SP) {
          grid.set(x, y, '•', SNOW);
        } else {
          // Far flakes are half see-through and take on the colour of the
          // cell up and to the left, like the reference. At the grid's top or
          // left edge that cell is off screen, so use the flake's own cell.
          let i = grid.index(Math.floor(x), Math.floor(y));
          if (i < 0) i = grid.index(x, y);
          const under = i >= 0 ? (grid.fg[i] ?? NONE) : NONE;
          grid.set(x, y, '·', mix(SNOW, under === NONE ? fallback : under, 0.5));
        }
      }
    }
  }
}

// ---------- public ----------

// Draws one frame of the campsite for season s at time t (in seconds).
// The grid can be any size; its origin says where scene (0, 0) sits.
// motion sets the wind and fire strength; it defaults to the season's own.
// particleShare draws only part of the weather particles and embers
// (phones use PHONE_PARTICLE_SHARE).
// Returns the shared wind for this frame.
export function drawCampsite(
  grid: Grid,
  t: number,
  s: SeasonSettings,
  motion: Readonly<Motion> = s,
  particleShare = 1,
): Readonly<Wind> {
  prepareIfNeeded(grid);
  grid.clear();
  updateWind(t, s, motion);

  drawSky(grid, s);
  if (s.milkyWay > 0) drawMilkyWay(grid, t, s);
  drawStars(grid, t, s);
  if (s.shootingStarPeriod > 0) drawShootingStar(grid, t, s);
  if (s.auroraStrength > 0) drawAurora(grid, t, s);
  drawMoon(grid, s);
  if (s.clouds) drawClouds(grid, s);
  drawMountains(grid, s);
  drawPines(grid, s);
  drawBigTrees(grid, s);
  drawGround(grid, t, s);
  drawTent(grid, s);
  drawFirelight(grid, t, motion);
  drawLogs(grid, s);
  drawFlames(grid, t);
  drawEmbers(grid, t, particleShare);
  drawSmoke(grid);
  if (s.fog) drawFog(grid);
  drawFireflies(grid, t, s);
  drawParticles(grid, t, s, particleShare);

  return wind;
}

// Where flying thing number k is at time t in season s, before wrapping
// inside its tile: a weather particle, or an ember. Used to check speeds.
// Returns false when there is no such thing. It updates the shared wind,
// so never call it in the middle of drawCampsite.
export function flyingPoint(
  what: 'particle' | 'ember',
  k: number,
  t: number,
  s: SeasonSettings,
  out: Point,
  motion: Readonly<Motion> = s,
): boolean {
  updateWind(t, s, motion);
  if (what === 'ember') {
    const e = embers[k];
    if (!e) return false;
    emberAt(e, t, out);
    return true;
  }
  const p = particles[k];
  if (!p || s.particles === 'none' || k >= s.particleCount) return false;
  particleAt(p, s.particles, t, 0, 0, out);
  return true;
}
