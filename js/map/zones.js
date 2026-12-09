export const WORLD_W = 2400;
export const WORLD_H = 1600;
export const TILE_SIZE = 48;
export const GRID_COLS = Math.floor(WORLD_W / TILE_SIZE);
export const GRID_ROWS = Math.floor(WORLD_H / TILE_SIZE);

export const FARM_BOUNDS = {
  colStart: 12,
  rowStart: 15,
  cols: 10,
  rows: 6
};

export const RACE_TRACK = {
  startX: 1240,
  finishX: 1700,
  centerY: 1165,
  laneOffsets: [-34, 0, 34]
};

function spot(id, label, wx, wy, icon, radius = 250) {
  return { id, label, icon, wx, wy, radius, nx: wx / WORLD_W, ny: wy / WORLD_H };
}

export const ISLAND_SPOTS = {
  plaza: spot('plaza', 'Town Plaza', 1220, 820, '🏮', 230),
  apartments: spot('apartments', 'Pet Apartments', 1120, 610, '🏢', 210),
  kitchen: spot('kitchen', 'Town Kitchen', 1390, 680, '🍳', 210),
  farm: spot('farm', 'Farmstead', 816, 864, '🌱', 260),
  forest: spot('forest', 'Whispering Forest', 560, 620, '🌲', 260),
  mines: spot('mines', 'Crystal Mines', 960, 415, '⛏️', 250),
  pond: spot('pond', 'Silver Lake', 680, 1140, '🎣', 260),
  grove: spot('grove', 'Berry Grove', 1840, 740, '🍓', 240),
  race: spot('race', 'Derby Track', 1470, 1165, '🏁', 270),
  dojo: spot('dojo', 'Sparring Dojo', 1730, 990, '🥊', 230),
  sports: spot('sports', 'Sports Complex', 1660, 620, '⚽', 240),
  gauntlet: spot('gauntlet', 'Crown Gauntlet', 1320, 460, '🏃', 230),
  casino: spot('casino', 'Casino Lounge', 1420, 960, '🎰', 220),
  picnic: spot('picnic', 'Picnic Meadow', 1560, 520, '🍙', 200),
  nap: spot('nap', 'Nap Patch', 1650, 930, '🌿', 190),
  lookout: spot('lookout', 'North Lookout', 1300, 410, '🔭', 200)
};

export const ISLAND_PROPS = [
  { kind: 'farmhouse', wx: 820, wy: 640, scale: 1.0 },
  { kind: 'apartments', wx: 1120, wy: 575, scale: 1.0 },
  { kind: 'kitchen', wx: 1390, wy: 650, scale: 1.0 },
  { kind: 'mine_entrance', wx: 960, wy: 390, scale: 1.0 },
  { kind: 'shipping_bin', wx: 1030, wy: 700, scale: 1.0 },
  { kind: 'pier', wx: 1120, wy: 1330, scale: 1.0 },
  { kind: 'grandstand', wx: 1470, wy: 1075, scale: 1.0 },
  { kind: 'dojo', wx: 1730, wy: 950, scale: 1.0 },
  { kind: 'sports_arena', wx: 1660, wy: 585, scale: 1.0 },
  { kind: 'gauntlet_gate', wx: 1320, wy: 430, scale: 1.0 },
  { kind: 'casino_hall', wx: 1420, wy: 925, scale: 1.0 },
  // Whispering Forest cluster (West/Northwest)
  { kind: 'tree', wx: 470, wy: 590, scale: 1.35, color: '#2d6a4f' },
  { kind: 'tree', wx: 550, wy: 510, scale: 1.25, color: '#40916c' },
  { kind: 'tree', wx: 635, wy: 575, scale: 1.3, color: '#2d6a4f' },
  { kind: 'tree', wx: 495, wy: 705, scale: 1.2, color: '#52b788' },
  { kind: 'tree', wx: 500, wy: 940, scale: 1.15, color: '#58b074' },
  // Other island trees
  { kind: 'tree', wx: 1200, wy: 385, scale: 1.25, color: '#4f9d69' },
  { kind: 'tree', wx: 1640, wy: 430, scale: 1.25, color: '#3b8256' },
  { kind: 'tree', wx: 1860, wy: 560, scale: 1.35, color: '#58b074' },
  { kind: 'tree', wx: 1960, wy: 840, scale: 1.2, color: '#3b8256' },
  { kind: 'tree', wx: 1850, wy: 1080, scale: 1.15, color: '#4f9d69' },
  { kind: 'tree', wx: 960, wy: 1220, scale: 1.1, color: '#4f9d69' },
  // Berry bushes
  { kind: 'bush', wx: 1760, wy: 690, scale: 1.0, berries: true },
  { kind: 'bush', wx: 1900, wy: 710, scale: 1.05, berries: true },
  { kind: 'bush', wx: 1810, wy: 810, scale: 0.95, berries: true },
  // Rocks near Crystal Mines
  { kind: 'rock', wx: 860, wy: 410, scale: 1.25, color: '#7b8794' },
  { kind: 'rock', wx: 1055, wy: 420, scale: 1.1, color: '#8d99ae' },
  { kind: 'rock', wx: 1900, wy: 980, scale: 1.15, color: '#8d99ae' },
  { kind: 'rock', wx: 570, wy: 1180, scale: 1.05, color: '#9ca3af' },
  // Warm lanterns
  { kind: 'lantern', wx: 1220, wy: 740, scale: 1.0, color: '#ffd166' },
  { kind: 'lantern', wx: 1090, wy: 860, scale: 0.95, color: '#ffd166' },
  { kind: 'lantern', wx: 1460, wy: 730, scale: 0.9, color: '#ffd166' },
  { kind: 'lantern', wx: 1240, wy: 1100, scale: 0.95, color: '#ffd166' },
  { kind: 'lantern', wx: 1700, wy: 1100, scale: 0.95, color: '#ffd166' }
];

export const ISLAND_PATHS = [
  ['plaza', 'apartments'],
  ['plaza', 'kitchen'],
  ['plaza', 'farm'],
  ['plaza', 'nap'],
  ['plaza', 'pond'],
  ['plaza', 'race'],
  ['plaza', 'dojo'],
  ['dojo', 'race'],
  ['plaza', 'sports'],
  ['plaza', 'gauntlet'],
  ['plaza', 'casino'],
  ['casino', 'race'],
  ['apartments', 'mines'],
  ['farm', 'forest'],
  ['kitchen', 'picnic'],
  ['picnic', 'grove'],
  ['grove', 'nap']
];

export function getZoneAt(wx, wy) {
  let best = ISLAND_SPOTS.plaza;
  let bestDist = Infinity;
  for (const s of Object.values(ISLAND_SPOTS)) {
    const d = Math.hypot(s.wx - wx, s.wy - wy);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}