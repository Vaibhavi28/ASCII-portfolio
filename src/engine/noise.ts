// Noise and random numbers for natural texture and movement.
// Everything is driven by fixed seeds, so the scene looks the same on every load.

import { lerp } from './color';

// Turns a grid point and a seed into a repeatable value from 0 to 1.
export function hash(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

// Smooth value noise: blends the hashed values at the four nearest grid points.
export function noise2(x: number, y: number, seed = 0): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, seed);
  const b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed);
  const d = hash(xi + 1, yi + 1, seed);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

// Fractal noise: several layers of value noise, each finer and fainter.
// Returns a value from 0 to 1.
export function fbm(x: number, y: number, octaves = 3, seed = 0): number {
  let total = 0;
  let amp = 1;
  let norm = 0;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    total += amp * noise2(x * freq, y * freq, seed + i * 17);
    norm += amp;
    amp /= 2;
    freq *= 2;
  }
  return total / norm;
}

// Seeded random number generator (Park-Miller). Each call of the returned
// function gives the next number from 0 to 1. Use it at setup time only.
export function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}
