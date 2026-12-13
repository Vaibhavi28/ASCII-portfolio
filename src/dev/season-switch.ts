// Dev-only switch for viewing one season at a time.
// main.ts loads this only when import.meta.env.DEV is true, so none of it,
// including the URL parsing below, ends up in the production build.
//
// Controls:
//   buttons or keys 1 to 4   pick a season
//   ?season=winter           start on a season (checked against SEASON_NAMES)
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

export interface SeasonSwitchHost {
  setSeason(season: SeasonSettings): void;
  setFixedTime(t: number | null): void;
}

export interface SeasonSwitch {
  // Call after each frame to refresh the status text.
  onFrame(t: number, season: SeasonSettings, wind: Readonly<Wind>): void;
}

// URL values are untrusted: only an exact season name is accepted.
function readSeason(params: URLSearchParams): SeasonName {
  const value = params.get('season');
  return isSeasonName(value) ? value : 'spring';
}

// Only plain decimal numbers from 0 to MAX_FIXED_TIME are accepted.
function readFixedTime(params: URLSearchParams): number | null {
  const value = params.get('t');
  if (value === null || !/^\d{1,4}(\.\d{1,3})?$/.test(value)) return null;
  const t = Number(value);
  return Number.isFinite(t) && t >= 0 && t <= MAX_FIXED_TIME ? t : null;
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
  const buttons = new Map<SeasonName, HTMLButtonElement>();

  const status = document.createElement('div');
  status.className = 'dev-season-switch__status';

  function choose(name: SeasonName): void {
    host.setSeason(SEASONS[name]);
    for (const [n, b] of buttons) b.setAttribute('aria-pressed', String(n === name));
    // Keep the choice in the URL so a reload shows the same season.
    const url = new URL(window.location.href);
    url.searchParams.set('season', name);
    window.history.replaceState(null, '', url);
  }

  SEASON_NAMES.forEach((name, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `${i + 1} ${name}`;
    button.addEventListener('click', () => choose(name));
    buttons.set(name, button);
    row.append(button);
  });

  window.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = ['1', '2', '3', '4'].indexOf(event.key);
    const name = SEASON_NAMES[index];
    if (name) choose(name);
  });

  panel.append(row, status);
  document.body.append(panel);
  choose(readSeason(params));

  let lastText = '';
  return {
    onFrame(t, season, wind) {
      const text = campsiteStatus(t, season, wind);
      if (text !== lastText) {
        lastText = text;
        status.textContent = text;
      }
    },
  };
}
