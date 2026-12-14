// Dev-only switch for checking seasons.
// main.ts loads this only when import.meta.env.DEV is true, so none of it,
// including the URL parsing below, ends up in the production build.
//
// Controls:
//   button or key 0          back to the season timer (the default)
//   buttons or keys 1 to 4   force one season
//   button or key N          start the blend to the next season now
//   key D                    show or hide the switch below 700px wide,
//                            where it starts hidden (the keys still work)
//   ?season=winter           start on a forced season (checked against SEASON_NAMES)
//   ?t=12                    freeze time at 12 seconds, to compare with
//                            docs/reference/campsite_<season>.html?t=12

import './season-switch.css';
import { campsiteStatus } from './campsite-status';
import type { Wind } from '../scene/campsite';
import {
  SEASON_NAMES,
  SEASONS,
  isSeasonName,
  type SeasonName,
  type SeasonSettings,
} from '../scene/seasons';

const MAX_FIXED_TIME = 3600;
const NUMBER_KEYS = ['0', '1', '2', '3', '4'] as const;

export interface SeasonSwitchHost {
  // Forces one season. immediately skips the ease (for the URL on load).
  setForcedSeason(season: SeasonSettings, immediately: boolean): void;
  // Back to the timer, carrying on from the season on screen.
  resumeTimer(): void;
  // Back to the timer and start the blend to the next season now.
  skipToNext(): void;
  setFixedTime(t: number | null): void;
}

export interface TimerPhase {
  blending: boolean;
  secondsLeft: number;
}

export interface SeasonSwitch {
  // Call after each frame to refresh the readout.
  onFrame(
    t: number,
    season: SeasonSettings,
    wind: Readonly<Wind>,
    value: number,
    phase: Readonly<TimerPhase>,
  ): void;
}

// URL values are untrusted: only an exact season name is accepted.
// Anything else means use the timer.
function readSeason(params: URLSearchParams): SeasonName | null {
  const value = params.get('season');
  return isSeasonName(value) ? value : null;
}

// Only plain decimal numbers from 0 to MAX_FIXED_TIME are accepted.
function readFixedTime(params: URLSearchParams): number | null {
  const value = params.get('t');
  if (value === null || !/^\d{1,4}(\.\d{1,3})?$/.test(value)) return null;
  const t = Number(value);
  return Number.isFinite(t) && t >= 0 && t <= MAX_FIXED_TIME ? t : null;
}

// "winter  hold 41s", "winter > spring  3.2s", or "forced  autumn".
function describe(value: number, phase: Readonly<TimerPhase>, forced: boolean): string {
  const lower = Math.floor(value + 1e-6) % SEASON_NAMES.length;
  const from = SEASON_NAMES[lower] ?? '';
  const to = SEASON_NAMES[(lower + 1) % SEASON_NAMES.length] ?? '';
  const between = value - Math.floor(value + 1e-6) > 1e-3;
  const where = between ? `${from} > ${to}` : from;
  if (forced) return `forced  ${where}`;
  const left = phase.secondsLeft.toFixed(phase.blending ? 1 : 0);
  return phase.blending ? `timer  ${where}  ${left}s` : `timer  ${where}  hold ${left}s`;
}

export function mountSeasonSwitch(host: SeasonSwitchHost): SeasonSwitch {
  const params = new URLSearchParams(window.location.search);
  host.setFixedTime(readFixedTime(params));

  const panel = document.createElement('div');
  panel.className = 'dev-season-switch';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', 'Dev season switch');

  const row = document.createElement('div');
  row.className = 'dev-season-switch__buttons';
  // Index 0 is the timer, 1 to 4 are the seasons.
  const buttons: HTMLButtonElement[] = [];
  let forcedName: SeasonName | null = null;

  const readout = document.createElement('div');
  readout.className = 'dev-season-switch__status';
  const status = document.createElement('div');
  status.className = 'dev-season-switch__status';

  function show(pressed: number): void {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === pressed)));
  }

  // Keep a forced season in the URL so a reload shows the same thing.
  function remember(name: SeasonName | null): void {
    const url = new URL(window.location.href);
    if (name) url.searchParams.set('season', name);
    else url.searchParams.delete('season');
    window.history.replaceState(null, '', url);
  }

  function force(name: SeasonName, immediately: boolean): void {
    forcedName = name;
    host.setForcedSeason(SEASONS[name], immediately);
    show(SEASON_NAMES.indexOf(name) + 1);
    remember(name);
  }

  function timer(): void {
    forcedName = null;
    host.resumeTimer();
    show(0);
    remember(null);
  }

  function next(): void {
    forcedName = null;
    host.skipToNext();
    show(0);
    remember(null);
  }

  const labels = ['timer', ...SEASON_NAMES];
  labels.forEach((label, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `${i} ${label}`;
    button.addEventListener('click', () => {
      const name = SEASON_NAMES[i - 1];
      if (name) force(name, false);
      else timer();
    });
    buttons.push(button);
    row.append(button);
  });
  const nextButton = document.createElement('button');
  nextButton.type = 'button';
  nextButton.textContent = 'N next';
  nextButton.addEventListener('click', next);
  row.append(nextButton);

  window.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'd' || event.key === 'D') {
      panel.classList.toggle('is-shown');
      return;
    }
    if (event.key === 'n' || event.key === 'N') {
      next();
      return;
    }
    const index = (NUMBER_KEYS as readonly string[]).indexOf(event.key);
    if (index < 0) return;
    const name = SEASON_NAMES[index - 1];
    if (name) force(name, false);
    else timer();
  });

  panel.append(row, readout, status);
  document.body.append(panel);

  const fromUrl = readSeason(params);
  if (fromUrl) force(fromUrl, true);
  else show(0);

  let lastReadout = '';
  let lastStatus = '';
  return {
    onFrame(t, season, wind, value, phase) {
      const text = campsiteStatus(t, season, wind);
      if (text !== lastStatus) {
        lastStatus = text;
        status.textContent = text;
      }
      const where = describe(value, phase, forcedName !== null);
      if (where !== lastReadout) {
        lastReadout = where;
        readout.textContent = where;
      }
    },
  };
}
