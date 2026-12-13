// Dev-only switch for checking seasons.
// main.ts loads this only when import.meta.env.DEV is true, so none of it,
// including the URL parsing below, ends up in the production build.
//
// Controls:
//   button or key 0          follow the scroll position (the default)
//   buttons or keys 1 to 4   force one season
//   ?season=winter           start on a forced season (checked against SEASON_NAMES)
//   ?t=12                    freeze time at 12 seconds, to compare with
//                            docs/reference/campsite_<season>.html?t=12

import './season-switch.css';
import { campsiteStatus, type Wind } from '../scene/campsite';
import {
  SEASON_NAMES,
  SEASONS,
  isSeasonName,
  type SeasonName,
  type SeasonSettings,
} from '../scene/seasons';

const MAX_FIXED_TIME = 3600;
const KEYS = ['0', '1', '2', '3', '4'] as const;

export interface SeasonSwitchHost {
  // null follows the scroll position.
  setForcedSeason(season: SeasonSettings | null): void;
  setFixedTime(t: number | null): void;
}

export interface SeasonSwitch {
  // Call after each frame to refresh the readout.
  onFrame(t: number, season: SeasonSettings, wind: Readonly<Wind>, value: number): void;
}

// URL values are untrusted: only an exact season name is accepted.
// Anything else means follow the scroll.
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

// "2.37 autumn > winter", or just "1.00 summer" when on one season.
function describe(value: number): string {
  const lower = Math.floor(value + 1e-6);
  const from = SEASON_NAMES[Math.min(lower, SEASON_NAMES.length - 1)] ?? '';
  const to = SEASON_NAMES[lower + 1];
  const between = value - lower > 1e-3 && to !== undefined;
  return `${value.toFixed(2)} ${from}${between ? ` > ${to}` : ''}`;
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
  // Index 0 is scroll mode, 1 to 4 are the seasons.
  const buttons: HTMLButtonElement[] = [];

  const readout = document.createElement('div');
  readout.className = 'dev-season-switch__status';
  const status = document.createElement('div');
  status.className = 'dev-season-switch__status';

  function choose(name: SeasonName | null): void {
    host.setForcedSeason(name ? SEASONS[name] : null);
    const pressed = name ? SEASON_NAMES.indexOf(name) + 1 : 0;
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === pressed)));
    // Keep the choice in the URL so a reload shows the same thing.
    const url = new URL(window.location.href);
    if (name) url.searchParams.set('season', name);
    else url.searchParams.delete('season');
    window.history.replaceState(null, '', url);
  }

  const labels = ['scroll', ...SEASON_NAMES];
  labels.forEach((label, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `${i} ${label}`;
    button.addEventListener('click', () => choose(SEASON_NAMES[i - 1] ?? null));
    buttons.push(button);
    row.append(button);
  });

  window.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = (KEYS as readonly string[]).indexOf(event.key);
    if (index < 0) return;
    choose(SEASON_NAMES[index - 1] ?? null);
  });

  panel.append(row, readout, status);
  document.body.append(panel);
  choose(readSeason(params));

  let lastStatus = '';
  let lastReadout = '';
  return {
    onFrame(t, season, wind, value) {
      const text = campsiteStatus(t, season, wind);
      if (text !== lastStatus) {
        lastStatus = text;
        status.textContent = text;
      }
      const where = describe(value);
      if (where !== lastReadout) {
        lastReadout = where;
        readout.textContent = where;
      }
    },
  };
}
