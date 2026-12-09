import {
  FARM_BOUNDS,
  GRID_COLS,
  GRID_ROWS,
  ISLAND_SPOTS,
  TILE_SIZE,
  WORLD_H,
  WORLD_W
} from './zones.js';

export function isInsideIsland(wx, wy, margin = 0) {
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.52;
  const rx = WORLD_W * 0.39 - margin;
  const ry = WORLD_H * 0.36 - margin;
  const nx = (wx - cx) / rx;
  const ny = (wy - cy) / ry;
  // Soft organic cove variation
  const angle = Math.atan2(ny, nx);
  const wobble = 1 + 0.05 * Math.sin(angle * 3) + 0.03 * Math.cos(angle * 5);
  return nx * nx + ny * ny <= wobble * wobble;
}

export function isInsidePond(wx, wy) {
  const p = ISLAND_SPOTS.pond;
  const dx = (wx - p.wx) / 118;
  const dy = (wy - p.wy) / 72;
  return dx * dx + dy * dy <= 1;
}

export function isWalkable(wx, wy) {
  if (!isInsideIsland(wx, wy, 48)) return false;
  if (isInsidePond(wx, wy)) return false;
  return true;
}

export function clampToIsland(wx, wy) {
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.52;
  let x = Math.max(240, Math.min(WORLD_W - 240, wx));
  let y = Math.max(240, Math.min(WORLD_H - 220, wy));

  if (!isInsideIsland(x, y, 56)) {
    const angle = Math.atan2(y - cy, x - cx);
    const rx = WORLD_W * 0.35;
    const ry = WORLD_H * 0.32;
    x = cx + Math.cos(angle) * rx;
    y = cy + Math.sin(angle) * ry;
  }
  if (isInsidePond(x, y)) {
    const p = ISLAND_SPOTS.pond;
    const angle = Math.atan2(y - p.wy, x - p.wx);
    x = p.wx + Math.cos(angle) * 130;
    y = p.wy + Math.sin(angle) * 82;
  }
  return { x, y };
}

export function worldToTile(wx, wy) {
  return {
    col: Math.max(0, Math.min(GRID_COLS - 1, Math.floor(wx / TILE_SIZE))),
    row: Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(wy / TILE_SIZE)))
  };
}

export function tileToWorldCenter(col, row) {
  return {
    wx: col * TILE_SIZE + TILE_SIZE * 0.5,
    wy: row * TILE_SIZE + TILE_SIZE * 0.5
  };
}

export function createWorldGrid() {
  const tiles = [];
  for (let row = 0; row < GRID_ROWS; row++) {
    const rowArr = [];
    for (let col = 0; col < GRID_COLS; col++) {
      const { wx, wy } = tileToWorldCenter(col, row);
      const inFarm =
        col >= FARM_BOUNDS.colStart &&
        col < FARM_BOUNDS.colStart + FARM_BOUNDS.cols &&
        row >= FARM_BOUNDS.rowStart &&
        row < FARM_BOUNDS.rowStart + FARM_BOUNDS.rows;

      let biome = 'ocean';
      if (isInsidePond(wx, wy)) biome = 'pond';
      else if (inFarm) biome = 'farm';
      else if (isInsideIsland(wx, wy, 48)) biome = 'grass';
      else if (isInsideIsland(wx, wy, 0)) biome = 'sand';

      rowArr.push({
        col,
        row,
        biome,
        walkable: biome === 'grass' || biome === 'farm' || biome === 'sand',
        farmable: biome === 'farm'
      });
    }
    tiles.push(rowArr);
  }
  return tiles;
}