// Colour helpers for the grid engine.
// Colours are packed into one number as 0xRRGGBB, so mixing colours and
// reading ramps inside the frame loop never creates new arrays or objects.

export type Color = number;

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(v: number, lo = 0, hi = 1): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function rgb(r: number, g: number, b: number): Color {
  return ((clamp(r, 0, 255) | 0) << 16) | ((clamp(g, 0, 255) | 0) << 8) | (clamp(b, 0, 255) | 0);
}

// Turns "#rrggbb" into a packed colour. Only used at setup time, with
// colour values written in our own code, so a bad value is a bug: throw.
export function hexToColor(hex: string): Color {
  if (!HEX_PATTERN.test(hex)) {
    throw new Error(`Not a #rrggbb colour: ${hex}`);
  }
  return parseInt(hex.slice(1), 16);
}

// Blends colour a toward colour b by t (0 gives a, 1 gives b).
export function mix(a: Color, b: Color, t: number): Color {
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  return rgb(lerp(ar, (b >> 16) & 255, t), lerp(ag, (b >> 8) & 255, t), lerp(ab, b & 255, t));
}

// Multiplies a colour's brightness by k (0 is black, 1 is unchanged).
export function scale(c: Color, k: number): Color {
  return rgb(((c >> 16) & 255) * k, ((c >> 8) & 255) * k, (c & 255) * k);
}

export type Ramp = (v: number) => Color;

// Builds a colour ramp from 2 or more hex stops spread evenly from 0 to 1.
// The returned function picks a blended colour for any value in 0..1.
export function ramp(stops: readonly string[]): Ramp {
  if (stops.length < 2) {
    throw new Error('A colour ramp needs at least 2 stops');
  }
  const colors = Int32Array.from(stops, hexToColor);
  const last = colors.length - 1;
  return (v: number): Color => {
    const pos = clamp(v) * last;
    const i = Math.min(last - 1, Math.floor(pos));
    return mix(colors[i] ?? 0, colors[i + 1] ?? 0, pos - i);
  };
}

export function toCss(c: Color): string {
  return `rgb(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255})`;
}
