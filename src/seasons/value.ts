// Pure maths for the season value, kept apart from the page so it can be
// tested on its own.
//
// The season value runs from 0 up to (not including) SEASON_COUNT and loops:
// 0 is spring, 1 summer, 2 autumn, 3 winter, and 3.5 is halfway from winter
// back to spring. A fraction means a blend of two neighbouring seasons.

import { clamp } from '../engine/color';
import {
  SEASON_BLEND_EASE,
  SEASON_BLEND_MAX_RATE,
  SEASON_NAMES,
  WIND_CHANGE_MAX_RATE,
} from '../scene/seasons';

export const SEASON_COUNT = SEASON_NAMES.length;

// Puts any value into 0 up to SEASON_COUNT.
export function wrapSeason(value: number): number {
  const v = value % SEASON_COUNT;
  return v < 0 ? v + SEASON_COUNT : v;
}

// The gap from current to target the short way round the loop, so going
// from 3.95 to 0.05 is +0.1, not -3.9.
export function seasonGap(current: number, target: number): number {
  let gap = wrapSeason(target) - wrapSeason(current);
  if (gap > SEASON_COUNT / 2) gap -= SEASON_COUNT;
  else if (gap < -SEASON_COUNT / 2) gap += SEASON_COUNT;
  return gap;
}

// Moves the shown season value toward the target: a soft ease that never
// goes faster than SEASON_BLEND_MAX_RATE and never overshoots.
export function easeSeason(current: number, target: number, dt: number): number {
  const gap = seasonGap(current, target);
  if (Math.abs(gap) < 0.0005) return wrapSeason(target);
  const soft = gap * (1 - Math.exp(-dt / SEASON_BLEND_EASE));
  const limit = SEASON_BLEND_MAX_RATE * dt;
  return wrapSeason(current + clamp(soft, -limit, limit));
}

// Moves one value toward another by at most WIND_CHANGE_MAX_RATE per second.
export function followWind(current: number, target: number, dt: number): number {
  const limit = WIND_CHANGE_MAX_RATE * dt;
  return current + clamp(target - current, -limit, limit);
}

// A season value as the season being left, the one being blended toward
// (the next one round the loop), and how far the blend has gone (0 to 1).
export interface SeasonPair {
  from: number;
  to: number;
  amount: number;
}

export function splitSeason(value: number, out: SeasonPair): SeasonPair {
  const v = wrapSeason(value);
  const from = Math.min(SEASON_COUNT - 1, Math.floor(v));
  out.from = from;
  out.to = (from + 1) % SEASON_COUNT;
  out.amount = clamp(v - from);
  return out;
}
