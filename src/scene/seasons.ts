// Every colour and setting for the campsite scene, one entry per season.
// The values come from the approved designs in docs/reference/.
// Ramps are built once here when the module loads, never inside the frame loop.

import { hexToColor, ramp, type Color, type Ramp } from '../engine/color';

// The fixed list of seasons. Anything read from outside (URL, storage)
// must be checked against this list before use.
export const SEASON_NAMES = ['spring', 'summer', 'autumn', 'winter'] as const;
export type SeasonName = (typeof SEASON_NAMES)[number];

export function isSeasonName(value: unknown): value is SeasonName {
  return typeof value === 'string' && (SEASON_NAMES as readonly string[]).includes(value);
}

export type ParticleKind = 'none' | 'petals' | 'leaves' | 'snow';

export interface Moon {
  x: number;
  y: number;
  r: number;
  color: Color;
  // Cut a second circle out of the disc to make a crescent.
  crescent: boolean;
}

export interface SeasonSettings {
  name: SeasonName;
  sky: Ramp;
  aurora: Ramp;
  mountain: Ramp;
  pine: Ramp;
  ground: Ramp;
  // Aurora strength. 0 turns it off.
  auroraStrength: number;
  moon: Moon | null;
  // Milky Way strength. 0 turns it off.
  milkyWay: number;
  // Seconds between shooting stars. 0 turns them off.
  shootingStarPeriod: number;
  clouds: boolean;
  fog: boolean;
  blossomTree: boolean;
  autumnTrees: boolean;
  // Snow on the ground, mountain ridges, pines and tent.
  snow: boolean;
  particles: ParticleKind;
  particleCount: number;
  fireflies: number;
  stars: number;
  fireStrength: number;
  // How hard the wind pushes the fire, smoke, grass and particles.
  windStrength: number;
  // Pines left of this column are hidden, to make room for the big trees.
  pineMinX: number;
  // Interface accent for this season (panel labels, status line).
  accent: Color;
}

export const SPRING: SeasonSettings = {
  name: 'spring',
  sky: ramp(['#04050d', '#0b0b1f', '#1a1533', '#2a2040']),
  aurora: ramp(['#2a1840', '#6a3c8a', '#c27ad8', '#ff9bd2', '#ffd0e6']),
  mountain: ramp(['#090a18', '#13142a', '#1f1f3c', '#3a3658']),
  pine: ramp(['#020405', '#06100c', '#0c1a12']),
  ground: ramp(['#05090a', '#0e1a12', '#1c3220', '#3a5a2c']),
  auroraStrength: 0.7,
  moon: { x: 96, y: 6, r: 2.2, color: hexToColor('#f3ecff'), crescent: true },
  milkyWay: 0,
  shootingStarPeriod: 0,
  clouds: false,
  fog: false,
  blossomTree: true,
  autumnTrees: false,
  snow: false,
  particles: 'petals',
  particleCount: 60,
  fireflies: 10,
  stars: 140,
  fireStrength: 1,
  windStrength: 1,
  pineMinX: 31,
  accent: hexToColor('#ecaac0'),
};

export const SUMMER: SeasonSettings = {
  name: 'summer',
  sky: ramp(['#02040c', '#050c1c', '#0b1a30', '#132840']),
  aurora: ramp(['#0b2a3a', '#1d6f86', '#55c6d0', '#8fe3e0', '#e8fff8']),
  mountain: ramp(['#060c16', '#0d1828', '#182740', '#2f405a']),
  pine: ramp(['#010304', '#040a08', '#08140f']),
  ground: ramp(['#04080a', '#0a160f', '#16301c', '#2c4a24']),
  auroraStrength: 0,
  moon: null,
  milkyWay: 1,
  shootingStarPeriod: 3,
  clouds: false,
  fog: false,
  blossomTree: false,
  autumnTrees: false,
  snow: false,
  particles: 'none',
  particleCount: 0,
  fireflies: 46,
  stars: 140,
  fireStrength: 0.85,
  windStrength: 0.6,
  pineMinX: 0,
  accent: hexToColor('#ffe27a'),
};

export const AUTUMN: SeasonSettings = {
  name: 'autumn',
  sky: ramp(['#02030a', '#070a16', '#120f1c', '#241820']),
  aurora: ramp(['#2a1410', '#6a2c1c', '#c05a2a', '#ff9a4a', '#ffd2a0']),
  mountain: ramp(['#04050a', '#0a0c14', '#151520', '#262430']),
  pine: ramp(['#030202', '#0a0605', '#140c08']),
  ground: ramp(['#030303', '#0b0906', '#17110a', '#2a1e10']),
  auroraStrength: 0,
  moon: { x: 94, y: 8, r: 3.4, color: hexToColor('#f4d29a'), crescent: false },
  milkyWay: 0,
  shootingStarPeriod: 0,
  clouds: true,
  fog: true,
  blossomTree: false,
  autumnTrees: true,
  snow: false,
  particles: 'leaves',
  particleCount: 26,
  fireflies: 0,
  stars: 140,
  fireStrength: 1.05,
  windStrength: 1.9,
  pineMinX: 35,
  accent: hexToColor('#e58c58'),
};

export const WINTER: SeasonSettings = {
  name: 'winter',
  sky: ramp(['#01030a', '#040a18', '#08152a', '#10213a']),
  aurora: ramp(['#0a3440', '#1d8a90', '#5fe0cc', '#a9f0ff', '#eafcff']),
  mountain: ramp(['#03060d', '#08101c', '#14223a', '#3e5272']),
  pine: ramp(['#010205', '#040a12', '#08121c']),
  ground: ramp(['#0a1222', '#16243a', '#283c58', '#4a6280']),
  auroraStrength: 1.15,
  moon: null,
  milkyWay: 0,
  shootingStarPeriod: 0,
  clouds: false,
  fog: false,
  blossomTree: false,
  autumnTrees: false,
  snow: true,
  particles: 'snow',
  particleCount: 200,
  fireflies: 0,
  stars: 220,
  fireStrength: 1,
  windStrength: 1.3,
  pineMinX: 0,
  accent: hexToColor('#ecf2f8'),
};

export const SEASONS: Readonly<Record<SeasonName, SeasonSettings>> = {
  spring: SPRING,
  summer: SUMMER,
  autumn: AUTUMN,
  winter: WINTER,
};

// ---------- wind and motion speed ----------

// How fast everything the wind moves goes: gusts rising and falling, grass,
// pines, the tent flap, tree rustle, smoke, fog and clouds. 1 is the speed
// of the reference files; 0.5 is half that. Flame flicker is not affected.
export const WIND_SPEED = 0.5;
// How far the flames lean in the wind (the reference leans 1).
export const FLAME_LEAN = 0.6;

// Speed limits for flying things (petals, leaves, snow, embers), in cells
// per second, so they stay easy to follow. These do not depend on
// WIND_SPEED. The windiest season reaches the sideways limit at full gust.
export const PARTICLE_MAX_SIDEWAYS = 2.5;
// Flying things use the season's windStrength limited to between 1 and
// this, so the windiest season's are at most this many times as fast as
// any other season's.
export const PARTICLE_WIND_MAX_RATIO = 1.5;
// Fastest downward speed of petals, leaves and snow, wobble included.
export const PARTICLE_MAX_FALL = 2.5;
// Fastest an ember rises from the fire.
export const EMBER_MAX_RISE = 4;
// Phones draw only this share of the weather particles and embers, to save
// power. The particle lists are fixed, so it is always the same subset.
export const PHONE_PARTICLE_SHARE = 0.6;

// ---------- seasons on a timer ----------

// The scene starts on the visitor's current season, holds each season for
// SEASON_HOLD_SECONDS, then blends into the next over SEASON_BLEND_SECONDS,
// looping spring, summer, autumn, winter, spring.
export const SEASON_HOLD_SECONDS = 60;
export const SEASON_BLEND_SECONDS = 6;
// How softly the shown season follows the timer, in seconds.
export const SEASON_BLEND_EASE = 0.35;
// Fastest a blend can move, in seasons per second. A timed blend peaks at
// 1.5 / SEASON_BLEND_SECONDS (0.25 for 6 s), so this only slows blends
// shorter than about 2.5 s, forced changes and skips.
export const SEASON_BLEND_MAX_RATE = 0.6;
// Fastest the wind and fire strength can change between seasons, per
// second. The wind lags the colours, so embers stay within their limits.
export const WIND_CHANGE_MAX_RATE = 0.1;

// Largest counts across all seasons, so the scene can make its lists once.
export const MAX_STARS = Math.max(...SEASON_NAMES.map((n) => SEASONS[n].stars));
export const MAX_PARTICLES = Math.max(...SEASON_NAMES.map((n) => SEASONS[n].particleCount));
export const MAX_FIREFLIES = Math.max(...SEASON_NAMES.map((n) => SEASONS[n].fireflies));

// Colours shared by every season.
export const FIRE = ramp(['#3a0c04', '#8e2408', '#d8500f', '#ff9a2a', '#ffd46a', '#fff4cc']);
export const TENT = ramp(['#1a0f0a', '#3e2214', '#7a4224', '#b8683a', '#e0955a']);
export const LOG = ramp(['#120a06', '#2e1a10', '#4e2e1a']);
export const SMOKE = ramp(['#1a1d24', '#3a3f4a', '#5d6370']);
export const BLOSSOM = ramp(['#3a1630', '#7a2c5a', '#d0609a', '#ff9fc8', '#ffd6ea']);
export const AUTUMN_TREE = ramp(['#0a0403', '#1e0a05', '#3e1608', '#6a2a0e', '#a04a18']);

export const STAR = hexToColor('#e8eeff');
export const WARM = hexToColor('#ff9a40');
export const SNOW = hexToColor('#eef4ff');
export const SNOW_SPARKLE = hexToColor('#cfe0f2');
export const MILKY_GLOW = hexToColor('#3a4c78');
export const MILKY_CORE = hexToColor('#c8c4d8');
export const MILKY_DUST = hexToColor('#04060c');
export const MILKY_STARS: readonly Color[] = ['#f2f4ff', '#c4d4ff', '#ffe8c4'].map(hexToColor);
export const MOON_MARE = hexToColor('#9a8466');
export const MOON_SHADOW = hexToColor('#2a2418');
export const CLOUD = hexToColor('#3e2e30');
export const CLOUD_SILVER = hexToColor('#c4c8d4');
export const FOG = hexToColor('#4a4a56');
export const PINE_SNOW_DARK = hexToColor('#101a28');
export const PINE_SNOW_LIGHT = hexToColor('#1e2c40');
export const TENT_SNOW_DARK = hexToColor('#8fa2ba');
export const TENT_SNOW_LIGHT = hexToColor('#d8e2ee');
export const LEAF_SHADE = hexToColor('#120806');
export const LEAF_GLOW = hexToColor('#ffb060');
export const FIREFLY = hexToColor('#ffe27a');
export const PETALS: readonly Color[] = ['#ff9ec4', '#ffc2d9', '#f47bad'].map(hexToColor);
export const LEAVES: readonly Color[] = ['#8a3414', '#b0561e', '#6a240c', '#c87a2a'].map(
  hexToColor,
);

// The moment shown as a still frame (reduced motion, and the link preview
// image): the fire is lit and the particles are spread across the sky.
export const STILL_TIME = 12;
