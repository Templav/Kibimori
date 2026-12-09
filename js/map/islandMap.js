export const ISLAND_SPOTS = {
  picnic: { id: 'picnic', label: 'Picnic Mat', nx: 0.56, ny: 0.42 },
  nap: { id: 'nap', label: 'Nap Patch', nx: 0.72, ny: 0.62 },
  pond: { id: 'pond', label: 'Pond Edge', nx: 0.25, ny: 0.64 },
  plaza: { id: 'plaza', label: 'Plaza', nx: 0.46, ny: 0.58 }
};

export const ISLAND_PROPS = [
  { kind: 'tree', nx: 0.22, ny: 0.30, scale: 1.1, color: '#40916c' },
  { kind: 'tree', nx: 0.78, ny: 0.28, scale: 1.2, color: '#2d6a4f' },
  { kind: 'tree', nx: 0.82, ny: 0.46, scale: 0.9, color: '#52b788' },
  { kind: 'tree', nx: 0.16, ny: 0.48, scale: 0.95, color: '#40916c' },
  { kind: 'rock', nx: 0.34, ny: 0.26, scale: 1.0, color: '#8d99ae' },
  { kind: 'rock', nx: 0.66, ny: 0.76, scale: 1.15, color: '#6c757d' },
  { kind: 'lantern', nx: 0.46, ny: 0.46, scale: 0.95, color: '#ffd166' }
];

export const ISLAND_PATHS = [
  ['plaza', 'picnic'],
  ['plaza', 'nap'],
  ['plaza', 'pond']
];

export function getTimePhase(cycleSeconds) {
  const bucket = Math.floor((cycleSeconds % 90) / 30);
  if (bucket === 0) return 'Day';
  if (bucket === 1) return 'Sunset';
  return 'Night';
}

export function getWeatherPhase(cycleSeconds) {
  const bucket = Math.floor((cycleSeconds % 120) / 40);
  if (bucket === 0) return 'Clear';
  if (bucket === 1) return 'Breeze';
  return 'Drizzle';
}