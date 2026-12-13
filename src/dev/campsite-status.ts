// Dev-only readout of the scene's state, shown in the dev season switch,
// like "~/campsite   winter night   wind 9.9kn   aurora 1.15   embers 40".
// It lives here so it never ships in the production build.

import { EMBER_COUNT, type Wind } from '../scene/campsite';
import type { SeasonSettings } from '../scene/seasons';

export function campsiteStatus(t: number, s: SeasonSettings, w: Readonly<Wind>): string {
  const knots = (3 + w.value * 6 * w.strength).toFixed(1);
  let sky = '';
  if (s.auroraStrength > 0) {
    sky = `aurora ${(s.auroraStrength * (0.7 + 0.3 * Math.sin(t * 0.3))).toFixed(2)}`;
  } else if (s.milkyWay > 0) {
    sky = `milky way ${(s.milkyWay * (0.9 + 0.1 * Math.sin(t * 0.2))).toFixed(2)}`;
  } else if (s.moon) {
    sky = `moon ${s.moon.crescent ? 'crescent' : 'full'}`;
  }
  return `~/campsite   ${s.name} night   wind ${knots}kn   ${sky}   embers ${EMBER_COUNT}`;
}
