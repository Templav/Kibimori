export const STORAGE_KEY = 'kibimori_state_v2';
export const MAX_PETS = 6;

// Bounded [0, 100] clamp keeps vitals and trait drift predictable across long runs.
export function clampStat(value) {
  return Math.max(0, Math.min(100, value));
}

export function formatClock(date = new Date()) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export const STARTER_PRESETS = [
  {
    name: 'Mochi',
    color: '#e88d97',
    body: 'pill',
    ears: 'sprout',
    eyes: 'dot',
    mouth: 'cat',
    scaleX: 1.0,
    scaleY: 1.0,
    voicePitch: 440,
    personality: { social: 65, energy: 60, chaos: 45, logic: 40, neatness: 65 },
    catchphrases: ['Kibi', 'Bloop']
  },
  {
    name: 'Pebble',
    color: '#7fb3d5',
    body: 'chonk',
    ears: 'horns',
    eyes: 'derp',
    mouth: 'blep',
    scaleX: 1.15,
    scaleY: 0.95,
    voicePitch: 330,
    personality: { social: 75, energy: 70, chaos: 72, logic: 25, neatness: 35 },
    catchphrases: ['Bonk', 'Whee']
  },
  {
    name: 'Pip',
    color: '#e9c46a',
    body: 'pear',
    ears: 'bunny',
    eyes: 'star',
    mouth: 'smile',
    scaleX: 0.9,
    scaleY: 1.1,
    voicePitch: 520,
    personality: { social: 80, energy: 85, chaos: 55, logic: 55, neatness: 50 },
    catchphrases: ['Sparkle', 'Yoo']
  },
  {
    name: 'Bramble',
    color: '#95c68b',
    body: 'bean',
    ears: 'cat',
    eyes: 'sleepy',
    mouth: 'squiggle',
    scaleX: 1.0,
    scaleY: 1.0,
    voicePitch: 380,
    personality: { social: 35, energy: 35, chaos: 60, logic: 75, neatness: 80 },
    catchphrases: ['Hmm', 'Nyah']
  }
];

export function createPet(presetIndex = 0, x = 240, y = 240) {
  const preset = STARTER_PRESETS[presetIndex % STARTER_PRESETS.length];
  return {
    id: `pet_${Math.random().toString(36).slice(2, 8)}`,
    dna: {
      name: preset.name,
      color: preset.color,
      body: preset.body,
      ears: preset.ears,
      eyes: preset.eyes,
      mouth: preset.mouth,
      scaleX: preset.scaleX,
      scaleY: preset.scaleY,
      voicePitch: preset.voicePitch
    },
    stats: { hunger: 80, energy: 85, hygiene: 90, happiness: 78 },
    personality: { ...preset.personality },
    catchphrases: [...preset.catchphrases],
    runtime: {
      x,
      y,
      targetX: x,
      targetY: y,
      partnerId: null,
      state: 'WANDERING',
      stateTimer: 1.5 + Math.random() * 2.5,
      socialCooldown: 4 + Math.random() * 4,
      bubbleText: '',
      bubbleTimer: 0,
      phase: Math.random() * 6
    }
  };
}

export function createInitialState() {
  const first = createPet(0, 250, 240);
  const second = createPet(1, 430, 290);
  return {
    pets: [first, second],
    selectedId: first.id,
    relations: {},
    logs: [
      { text: `${first.dna.name} and ${second.dna.name} met on the island.`, time: formatClock() }
    ]
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.pets) || parsed.pets.length === 0) return createInitialState();
    return parsed;
  } catch {
    return createInitialState();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function appendLog(state, text) {
  state.logs.unshift({ text, time: formatClock() });
  if (state.logs.length > 35) state.logs.pop();
}

export function getSelectedPet(state) {
  return state.pets.find((pet) => pet.id === state.selectedId) || state.pets[0];
}

export function getPairRelation(state, idA, idB) {
  const key = [idA, idB].sort().join('|');
  if (!state.relations[key]) {
    state.relations[key] = { affection: 10, rivalry: 0 };
  }
  return state.relations[key];
}

export function describeRelation(rel) {
  if (rel.rivalry >= 45 && rel.rivalry > rel.affection) return 'Arch-Rival';
  if (rel.rivalry >= 20 && rel.rivalry > rel.affection) return 'Rival';
  if (rel.affection >= 50) return 'Bestie';
  if (rel.affection >= 25) return 'Friend';
  return 'Acquaintance';
}