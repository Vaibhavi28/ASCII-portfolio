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
  milkyWay: boolean;
  shootingStars: boolean;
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
  milkyWay: false,
  shootingStars: false,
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
};

export const SUMMER: SeasonSettings = {
  name: 'summer',
  sky: ramp(['#02040c', '#050c1c', '#0b1a30', '#132840']),
  aurora: ramp(['#0b2a3a', '#1d6f86', '#55c6d0', '#8fe3e0', '#e8fff8']),
  mountain: ramp(['#060c16', '#0d1828', '#182740', '#2f405a']),
  pine: ramp(['#010304', '#040a08', '#08140f']),
  ground: ramp(['#04080a', '#0a160f', '#16301c', '#2c4a24']),
  auroraStrength: 0.25,
  moon: null,
  milkyWay: true,
  shootingStars: true,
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
  milkyWay: false,
  shootingStars: false,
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
  milkyWay: false,
  shootingStars: false,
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
};

export const SEASONS: Readonly<Record<SeasonName, SeasonSettings>> = {
  spring: SPRING,
  summer: SUMMER,
  autumn: AUTUMN,
  winter: WINTER,
};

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
export const MILKY_WAY = hexToColor('#9fb8e8');
export const MOON_MARE = hexToColor('#9a8466');
export const MOON_SHADOW = hexToColor('#2a2418');
export const CLOUD = hexToColor('#4a2c2a');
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
