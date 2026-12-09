const SETTINGS_KEY = 'kibimori_settings_v1';

export const DEFAULT_KEYBINDS = {
  moveUp: 'w',
  moveDown: 's',
  moveLeft: 'a',
  moveRight: 'd',
  jump: ' ',
  light: 'j',
  heavy: 'k',
  block: 'l',
  ability1: 'u',
  ability2: 'i',
  ultimate: 'o'
};

export const KEYBIND_META = [
  { id: 'moveUp', label: 'Move Up / Aim +' },
  { id: 'moveDown', label: 'Move Down / Aim -' },
  { id: 'moveLeft', label: 'Move Left' },
  { id: 'moveRight', label: 'Move Right' },
  { id: 'jump', label: 'Jump / Cheer / Shoot' },
  { id: 'light', label: 'Light Attack / Kick / Bump' },
  { id: 'heavy', label: 'Heavy Attack / Dash / Dive / Spike' },
  { id: 'block', label: 'Block / Timed Parry' },
  { id: 'ability1', label: 'Fighter Ability 1' },
  { id: 'ability2', label: 'Fighter Ability 2' },
  { id: 'ultimate', label: 'Fighter Ultimate' }
];

export const DEFAULT_SETTINGS = {
  video: {
    resolutionScale: 'auto',
    weatherParticles: true,
    lightingPass: true,
    smoothArt: true,
    showNameplates: true,
    reducedMotion: false
  },
  audio: {
    muted: false,
    masterVolume: 0.85,
    sfxVolume: 0.9,
    ambienceEnabled: true,
    ambienceVolume: 0.35,
    uiSfxPack: 'organic'
  },
  ai: {
    vlmEndpoint: ''
  },
  keybinds: { ...DEFAULT_KEYBINDS }
};

let currentSettings = null;

export function formatKeyLabel(key) {
  if (!key) return '?';
  if (key === ' ') return 'SPACE';
  if (key === 'arrowup') return '↑';
  if (key === 'arrowdown') return '↓';
  if (key === 'arrowleft') return '←';
  if (key === 'arrowright') return '→';
  if (key === 'shift') return 'SHIFT';
  if (key === 'control') return 'CTRL';
  return key.toUpperCase();
}

export function loadSettings() {
  if (currentSettings) return currentSettings;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      currentSettings = {
        video: { ...DEFAULT_SETTINGS.video, ...(parsed.video || {}) },
        audio: { ...DEFAULT_SETTINGS.audio, ...(parsed.audio || {}) },
        ai: { ...DEFAULT_SETTINGS.ai, ...(parsed.ai || {}) },
        keybinds: { ...DEFAULT_KEYBINDS, ...(parsed.keybinds || {}) }
      };
      return currentSettings;
    }
  } catch {
    // Ignore storage errors
  }
  currentSettings = {
    video: { ...DEFAULT_SETTINGS.video },
    audio: { ...DEFAULT_SETTINGS.audio },
    ai: { ...DEFAULT_SETTINGS.ai },
    keybinds: { ...DEFAULT_KEYBINDS }
  };
  return currentSettings;
}

export function getSettings() {
  return currentSettings || loadSettings();
}

export function matchesBind(rawKey, bindName) {
  const k = rawKey === ' ' ? ' ' : String(rawKey || '').toLowerCase();
  const binds = getSettings().keybinds || DEFAULT_KEYBINDS;
  return k === (binds[bindName] ?? DEFAULT_KEYBINDS[bindName]);
}

export function saveSettings(next) {
  const prev = getSettings();
  currentSettings = {
    video: { ...prev.video, ...(next?.video || {}) },
    audio: { ...prev.audio, ...(next?.audio || {}) },
    ai: { ...prev.ai, ...(next?.ai || {}) },
    keybinds: { ...prev.keybinds, ...(next?.keybinds || {}) }
  };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(currentSettings));
  } catch {
    // Ignore quota errors
  }
  return currentSettings;
}