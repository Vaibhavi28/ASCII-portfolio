// Draws the link preview image: one still frame of the winter campsite
// from the real scene engine, with the name and title from content.ts.
// tools/images/images.spec.ts screenshots it to public/og-image.png.

import { content } from '../../src/content';
import { hexToColor } from '../../src/engine/color';
import { Grid } from '../../src/engine/grid';
import { computeLayout } from '../../src/engine/layout';
import { Painter } from '../../src/engine/painter';
import {
  COLS,
  FIRE_LEFT_COL,
  LANDSCAPE_FIT,
  LAYOUT_OPTIONS,
  ROWS,
  drawCampsite,
} from '../../src/scene/campsite';
import { SEASONS, STILL_TIME } from '../../src/scene/seasons';

const PANEL_LEFT = 40;
const PANEL_GAP = 24;

async function draw(): Promise<void> {
  const name = document.querySelector('.og-name');
  const title = document.querySelector('.og-title');
  const panel = document.querySelector<HTMLElement>('.og-panel');
  const canvas = document.querySelector('canvas');
  if (!name || !title || !panel || !canvas) throw new Error('og.html is missing an element');
  name.textContent = content.name;
  // "A | B | C": lines break only after a "|", never before one.
  content.title.split(' | ').forEach((part, i) => {
    if (i > 0) title.append('\u00a0| ');
    const span = document.createElement('span');
    span.textContent = part;
    title.append(span);
  });

  // The canvas draws some characters as text, so wait for the fonts.
  await document.fonts.ready;

  const painter = Painter.create(canvas, { background: hexToColor('#03050b') });
  if (!painter) throw new Error('No 2D canvas');
  painter.measure();
  const layout = computeLayout(painter.width, painter.height, LANDSCAPE_FIT, LAYOUT_OPTIONS);
  const grid = new Grid({ cols: COLS, rows: ROWS });
  grid.resize(layout.cols, layout.rows);
  grid.setOrigin(layout.originX, layout.originY);
  painter.setLayout(layout);

  const winter = SEASONS.winter;
  drawCampsite(
    grid,
    STILL_TIME,
    winter,
    { windStrength: winter.windStrength, fireStrength: winter.fireStrength },
    1,
  );
  painter.paint(grid);

  // Keep the panel left of the fire, as on the site.
  const fireLeft = layout.offsetX + (FIRE_LEFT_COL + layout.originX) * layout.cellW;
  panel.style.width = `${Math.round(fireLeft - PANEL_LEFT - PANEL_GAP)}px`;

  document.documentElement.dataset.ready = 'true';
}

void draw();
