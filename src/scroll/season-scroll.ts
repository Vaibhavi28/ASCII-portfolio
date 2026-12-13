// Turns the page's scroll position into a target season value.
//
// Each season is tied to a section marked <section data-season="...">.
// The season is fully on when its section's centre is at the middle of the
// viewport. The data-season value is checked against the season list
// before use; anything else is ignored.
//
// Section positions are measured on resize, not every frame; each frame
// only reads scrollY.

import { SEASON_NAMES, isSeasonName } from '../scene/seasons';
import { MAX_SEASON, seasonAtPosition, type Anchors } from './season-value';

export interface SeasonScroll {
  // Measures section positions again. Call when the page changes size.
  measure(): void;
  // The season value the scroll position asks for, 0 to 3.
  target(): number;
}

export function createSeasonScroll(): SeasonScroll {
  const anchors: Anchors = {
    count: 0,
    positions: new Float64Array(SEASON_NAMES.length),
    values: new Float64Array(SEASON_NAMES.length),
  };
  // Used when there are not enough sections: plain scroll progress.
  let useProgress = true;

  function measure(): void {
    const sections = document.querySelectorAll<HTMLElement>('[data-season]');
    const viewHalf = window.innerHeight / 2;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    let count = 0;
    for (const section of sections) {
      if (count >= SEASON_NAMES.length) break;
      const name = section.dataset.season;
      if (!isSeasonName(name)) continue;
      const rect = section.getBoundingClientRect();
      anchors.positions[count] = rect.top + window.scrollY + rect.height / 2;
      anchors.values[count] = SEASON_NAMES.indexOf(name);
      count++;
    }
    anchors.count = count;
    useProgress = count < 2;
    if (useProgress) return;
    // Sort by position (sections are almost always in order already).
    for (let i = 1; i < count; i++) {
      for (let j = i; j > 0 && (anchors.positions[j - 1] ?? 0) > (anchors.positions[j] ?? 0); j--) {
        swap(anchors.positions, j);
        swap(anchors.values, j);
      }
    }
    // Make sure the first and last seasons can be reached: the middle of
    // the viewport can never be above viewHalf or below maxScroll + viewHalf.
    const lo = viewHalf;
    const hi = maxScroll + viewHalf;
    anchors.positions[0] = Math.max(anchors.positions[0] ?? 0, lo);
    anchors.positions[count - 1] = Math.min(anchors.positions[count - 1] ?? 0, hi);
  }

  function target(): number {
    if (useProgress) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      return Math.min(MAX_SEASON, Math.max(0, (window.scrollY / maxScroll) * MAX_SEASON));
    }
    return seasonAtPosition(window.scrollY + window.innerHeight / 2, anchors);
  }

  return { measure, target };
}

function swap(list: Float64Array, j: number): void {
  const t = list[j] ?? 0;
  list[j] = list[j - 1] ?? 0;
  list[j - 1] = t;
}
