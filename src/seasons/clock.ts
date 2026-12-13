// The season timer. It starts on the visitor's current season, holds each
// season for SEASON_HOLD_SECONDS and blends into the next over
// SEASON_BLEND_SECONDS, looping forever.
//
// The clock only moves when advance() is called with a time step. The frame
// loop stops while the tab is hidden and leaves that time out, so the
// timer pauses with the tab and carries on where it left off.

import { clamp } from '../engine/color';
import { SEASON_BLEND_SECONDS, SEASON_HOLD_SECONDS } from '../scene/seasons';
import { SEASON_COUNT } from './value';

// Mar to May spring, Jun to Aug summer, Sep to Nov autumn, Dec to Feb
// winter, by the visitor's own local date. Index 0 is January.
const SEASON_BY_MONTH = [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3] as const;

export function seasonFromDate(date: Date): number {
  const month = date.getMonth();
  return Number.isInteger(month) ? (SEASON_BY_MONTH[month] ?? 0) : 0;
}

export interface SeasonClock {
  // Moves the timer on by dt seconds and returns the season value.
  advance(dt: number): number;
  // The season value now, without moving the timer.
  value(): number;
  // Restarts the timer at the start of a season's hold.
  setSeason(index: number): void;
  // Starts the blend from the current season to the next one right away.
  skipToNextBlend(): void;
  // Which part of the current season the timer is in, and how long is left.
  phase(): { blending: boolean; secondsLeft: number };
}

const HOLD = Math.max(0, SEASON_HOLD_SECONDS);
const BLEND = Math.max(0.001, SEASON_BLEND_SECONDS);
const PER_SEASON = HOLD + BLEND;
const LOOP = PER_SEASON * SEASON_COUNT;

// The season value for a time on the loop. The blend follows a smoothstep
// curve, so it starts and ends gently.
export function seasonAtTime(time: number): number {
  const t = ((time % LOOP) + LOOP) % LOOP;
  const index = Math.floor(t / PER_SEASON);
  const into = t - index * PER_SEASON;
  if (into <= HOLD) return index;
  const u = clamp((into - HOLD) / BLEND);
  return (index + u * u * (3 - 2 * u)) % SEASON_COUNT;
}

export function createSeasonClock(startIndex: number): SeasonClock {
  let time = 0;

  function setSeason(index: number): void {
    const i = ((Math.floor(index) % SEASON_COUNT) + SEASON_COUNT) % SEASON_COUNT;
    time = i * PER_SEASON;
  }

  setSeason(startIndex);
  // The same object is returned every time, so the frame loop creates nothing.
  const phaseInfo = { blending: false, secondsLeft: 0 };

  return {
    advance(dt) {
      if (Number.isFinite(dt) && dt > 0) time = (time + dt) % LOOP;
      return seasonAtTime(time);
    },
    value() {
      return seasonAtTime(time);
    },
    setSeason,
    skipToNextBlend() {
      // Always forward: in a hold, start this season's blend; already
      // blending, go on to the start of the next season's blend.
      let index = Math.floor(time / PER_SEASON);
      if (time - index * PER_SEASON > HOLD) index++;
      time = ((index % SEASON_COUNT) * PER_SEASON + HOLD) % LOOP;
    },
    phase() {
      const into = time - Math.floor(time / PER_SEASON) * PER_SEASON;
      phaseInfo.blending = into > HOLD;
      phaseInfo.secondsLeft = phaseInfo.blending ? PER_SEASON - into : HOLD - into;
      return phaseInfo;
    },
  };
}
