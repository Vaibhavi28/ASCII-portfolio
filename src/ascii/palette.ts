// Colors for the ASCII effect and the rule that maps a rendered pixel color
// to one of a small, fixed set of color buckets.
//
// Keeping the number of buckets small (16) lets the renderer change the
// canvas fill color 16 times a frame instead of once per character.

export type Rgb = readonly [number, number, number];

// Values from the Colors table in docs/SPEC.md.
export const COLORS = {
  background: '#0b0c0e',
  greyLow: [60, 64, 70],
  greyHigh: [222, 226, 230],
  cyan: [120, 210, 230],
  springAccent: [236, 170, 192],
  autumnAccent: [214, 120, 70],
  winterAccent: [236, 242, 248],
} as const satisfies Record<string, Rgb | string>;

export interface PaletteColors {
  greyLow: Rgb;
  greyHigh: Rgb;
  cool: Rgb;
  accent: Rgb;
}

export const DEFAULT_PALETTE: PaletteColors = {
  greyLow: COLORS.greyLow,
  greyHigh: COLORS.greyHigh,
  cool: COLORS.cyan,
  accent: COLORS.springAccent,
};

const GREY_STEPS = 8;
const COOL_STEPS = 4;
const ACCENT_STEPS = 4;

const COOL_START = GREY_STEPS;
const ACCENT_START = GREY_STEPS + COOL_STEPS;

export const BUCKET_COUNT = GREY_STEPS + COOL_STEPS + ACCENT_STEPS;

// Below this saturation a pixel is treated as grey.
const GREY_SATURATION = 0.22;

// Colored steps start this far along from grey low, so the dimmest
// cyan or accent character is still visibly tinted.
const TINT_FLOOR = 0.35;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function mix(a: Rgb, b: Rgb, t: number): string {
  const r = Math.round(lerp(a[0], b[0], t));
  const g = Math.round(lerp(a[1], b[1], t));
  const bl = Math.round(lerp(a[2], b[2], t));
  return `rgb(${r}, ${g}, ${bl})`;
}

function clampChannel(n: number): number {
  return Number.isFinite(n) ? Math.min(255, Math.max(0, Math.round(n))) : 0;
}

// Copy a color and force each channel into 0..255.
export function cleanRgb(c: Rgb): Rgb {
  return [clampChannel(c[0]), clampChannel(c[1]), clampChannel(c[2])];
}

// Build the CSS fill color for every bucket, in bucket order.
export function buildBucketColors(p: PaletteColors): string[] {
  const out: string[] = [];
  for (let i = 0; i < GREY_STEPS; i++) {
    out.push(mix(p.greyLow, p.greyHigh, i / (GREY_STEPS - 1)));
  }
  for (let i = 0; i < COOL_STEPS; i++) {
    out.push(mix(p.greyLow, p.cool, lerp(TINT_FLOOR, 1, i / (COOL_STEPS - 1))));
  }
  for (let i = 0; i < ACCENT_STEPS; i++) {
    out.push(mix(p.greyLow, p.accent, lerp(TINT_FLOOR, 1, i / (ACCENT_STEPS - 1))));
  }
  return out;
}

function step(value: number, steps: number): number {
  return Math.min(steps - 1, Math.floor(value * steps));
}

// Pick a bucket for an averaged cell color (channels 0..255).
// Low saturation goes to the grey ramp, cool hues to cyan, warm hues to
// the accent. Within each group, brighter pixels get brighter steps.
export function bucketFor(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  if (max <= 0) return 0;
  const min = Math.min(r, g, b);
  const value = max / 255;
  const saturation = (max - min) / max;

  if (saturation < GREY_SATURATION) {
    return step(value, GREY_STEPS);
  }
  // Red as the strongest channel means a warm hue (red, orange, pink, yellow).
  const warm = r >= g && r >= b;
  return warm ? ACCENT_START + step(value, ACCENT_STEPS) : COOL_START + step(value, COOL_STEPS);
}
