// Works out how the character grid covers the screen.
//
// 1. Pick the biggest whole-pixel cell size that fits a "fit region" of the
//    scene entirely on screen.
// 2. Grow the grid to fill the whole screen with no bars: extra columns are
//    split evenly left and right, extra rows go on top.
//
// Layers draw in scene coordinates (the 120 by 44 design). The origin maps
// them to grid cells: grid column = scene x + originX, and the same for rows.

// A rectangle of scene cells. col1 and row1 are exclusive, like array slices.
export interface FitRegion {
  col0: number;
  col1: number;
  row0: number;
  row1: number;
}

export interface Layout {
  // Cell size in device pixels.
  cellW: number;
  cellH: number;
  // Grid size in cells.
  cols: number;
  rows: number;
  // Scene coordinate to grid cell.
  originX: number;
  originY: number;
  // Where grid cell (0, 0) starts on the canvas, in device pixels (0 or less).
  offsetX: number;
  offsetY: number;
}

export interface LayoutOptions {
  // Cell height divided by cell width.
  cellAspect: number;
  // Upper limits, so an extreme window shape cannot make the grid huge.
  // Past them the extra area stops growing and the canvas background shows
  // at the sides or the top. Normal screens never get near them.
  maxCols: number;
  maxRows: number;
}

// width and height are the canvas size in device pixels.
export function computeLayout(
  width: number,
  height: number,
  fit: FitRegion,
  { cellAspect, maxCols, maxRows }: LayoutOptions,
): Layout {
  const fitCols = Math.max(1, fit.col1 - fit.col0);
  const fitRows = Math.max(1, fit.row1 - fit.row0);

  // Biggest cell that fits the region, rounding down to whole pixels.
  let cellW = Math.max(1, Math.floor(Math.min(width / fitCols, height / (fitRows * cellAspect))));
  while (cellW > 1 && Math.round(cellW * cellAspect) * fitRows > height) cellW--;
  const cellH = Math.max(1, Math.round(cellW * cellAspect));

  // Across: centre the fit region and add whole columns on each side
  // until the screen is covered.
  const sidePx = Math.max(0, (width - fitCols * cellW) / 2);
  let sideCols = Math.ceil(sidePx / cellW);
  sideCols = Math.min(sideCols, Math.max(0, Math.floor((maxCols - fitCols) / 2)));
  const cols = fitCols + sideCols * 2;
  const offsetX = Math.round(sidePx - sideCols * cellW);

  // Down: keep the bottom of the fit region on the bottom edge and add
  // rows above it until the screen is covered.
  const topPx = Math.max(0, height - fitRows * cellH);
  let topRows = Math.ceil(topPx / cellH);
  topRows = Math.min(topRows, Math.max(0, maxRows - fitRows));
  const rows = fitRows + topRows;
  const offsetY = Math.round(topPx - topRows * cellH);

  return {
    cellW,
    cellH,
    cols,
    rows,
    originX: sideCols - fit.col0,
    originY: topRows - fit.row0,
    offsetX,
    offsetY,
  };
}
