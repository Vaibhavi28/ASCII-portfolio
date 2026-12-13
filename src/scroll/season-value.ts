// Pure maths for seasons on scroll, kept apart from the page so it can be
// tested on its own. The season value runs from 0 (spring) to 3 (winter);
// a fraction means a blend of two neighbouring seasons.

import { clamp } from '../engine/color';
import {
  SEASON_BLEND_EASE,
  SEASON_BLEND_MAX_RATE,
  SEASON_HOLD,
  SEASON_NAMES,
  WIND_CHANGE_MAX_RATE,
} from '../scene/seasons';

export const MAX_SEASON = SEASON_NAMES.length - 1;

// Anchors: where on the page each season is fully on (document y of its
// section's centre) and which season that is. Sorted by position.
export interface Anchors {
  count: number;
  positions: Float64Array;
  values: Float64Array;
}

// The season value at a page position, given the anchors. Each season holds
// steady near its anchor and blends with a smooth curve in between.
export function seasonAtPosition(position: number, anchors: Anchors): number {
  const { count, positions, values } = anchors;
  if (count === 0) return 0;
  const first = positions[0] ?? 0;
  if (count === 1 || position <= first) return values[0] ?? 0;
  for (let i = 1; i < count; i++) {
    const end = positions[i] ?? 0;
    if (position >= end) continue;
    const start = positions[i - 1] ?? 0;
    const from = values[i - 1] ?? 0;
    const to = values[i] ?? 0;
    const p = end > start ? (position - start) / (end - start) : 1;
    const u = clamp((p - SEASON_HOLD) / Math.max(1e-6, 1 - 2 * SEASON_HOLD));
    return from + (to - from) * u * u * (3 - 2 * u);
  }
  return values[count - 1] ?? 0;
}

// Moves the shown season value toward the target: a soft ease that never
// goes faster than SEASON_BLEND_MAX_RATE and never overshoots.
export function easeSeason(current: number, target: number, dt: number): number {
  const gap = target - current;
  if (Math.abs(gap) < 0.0005) return target;
  const soft = gap * (1 - Math.exp(-dt / SEASON_BLEND_EASE));
  const limit = SEASON_BLEND_MAX_RATE * dt;
  return current + clamp(soft, -limit, limit);
}

// Moves one value toward another by at most WIND_CHANGE_MAX_RATE per second.
export function followWind(current: number, target: number, dt: number): number {
  const limit = WIND_CHANGE_MAX_RATE * dt;
  return current + clamp(target - current, -limit, limit);
}

// Splits a season value into the lower season's index and the blend amount
// toward the next one (0 to 1).
export interface SeasonPair {
  index: number;
  amount: number;
}

export function splitSeason(value: number, out: SeasonPair): SeasonPair {
  const v = clamp(value, 0, MAX_SEASON);
  const index = Math.min(MAX_SEASON - 1, Math.floor(v));
  out.index = index;
  out.amount = v - index;
  return out;
}
