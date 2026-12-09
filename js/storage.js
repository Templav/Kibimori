/**
 * KIBIMORI v0.2 — Storage, Presets & Relationship Helpers
 */

export const STORAGE_KEY = 'kibimori_save_v2';
export const MAX_PETS = 6;

// --- STARTER PRESETS ---
export const starterPresets = [
  {
    name: 'Mochi', color: '#ff9aa2', body: 'pill', ears: 'sprout', eyes: 'dot', mouth: 'cat',
    scaleX: 1.0, scaleY: 1.0, voicePitch: 440,
    personality: { social: 65, energy: 60, chaos: 45, logic: 40, neatness: 65 },
    catchphrases: ['Kibi!', 'Bloop~']
  },
  {
    name: 'Pebble', color: '#8ecae6', body: 'chonk', ears: 'horns', eyes: 'derp', mouth: 'blep',
    scaleX: 1.15, scaleY: 0.95, voicePitch: 330,
    personality: { social: 75, energy: 70, chaos: 72, logic: 25, neatness: 35 },
    catchphrases: ['Bonk!', 'Wheee']
  },
  {
    name: 'Pip', color: '#ffd166', body: 'pear', ears: 'bunny', eyes: 'star', mouth: 'smile',
    scaleX: 0.9, scaleY: 1.1, voicePitch: 520,
    personality: { social: 80, energy: 85, chaos: 55, logic: 55, neatness: 50 },
    catchphrases: ['Sparkle!', 'Yoo!']
  },
  {
    name: 'Bramble', color: '#b5e48c', body: 'bean', ears: 'cat', eyes: 'sleepy', mouth: 'squiggle',
    scaleX: 1.0, scaleY: 1.0, voicePitch: 380,
    personality: { social: 35, energy: 35, chaos: 60, logic: 75, neatness: 80 },
    catchphrases: ['Hmm...', 'Nyah~']
  }
];

// --- PET & STATE FACTORIES ---
export function nowTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function createPetRecord(presetIndex = 0, x = 260, y = 240) {
  const p = starterPresets[presetIndex % starterPresets.length];
  return {
    id: 'pet_' + Math.random().toString(36).slice(2, 8),
    dna: {
      name: p.name,
      color: p.color,
      body: p.body,
      ears: p.ears,
      eyes: p.eyes,
      mouth: p.mouth,
      scaleX: p.scaleX,
      scaleY: p.scaleY,
      voicePitch: p.voicePitch
    },
    stats: { hunger: 80, energy: 85, hygiene: 90, happiness: 78 },
    personality: { ...p.personality },
    catchphrases: [...p.catchphrases],
    runtime: {
      x, y,
      targetX: x, targetY: y,
      partnerId: null,
      state: 'WANDERING', // WANDERING | IDLE | SLEEPING | SEEKING_PET | CHASING_BALL | ZOOMIES
      stateTimer: 1.5 + Math.random() * 2.5,
      socialCooldown: 4 + Math.random() * 4,
      bubbleText: '',
      bubbleTimer: 0,
      bouncePhase: Math.random() * 6
    }
  };
}

export const defaultState = () => {
  const first = createPetRecord(0, 260, 240);
  const second = createPetRecord(1, 440, 290);
  return {
    pets: [first, second],
    selectedId: first.id,
    relations: {},
    memories: [
      { text: `${first.dna.name} and ${second.dna.name} met on Kibimori Island!`, time: nowTime() }
    ]
  };
};

// --- PERSISTENCE & RELATIONSHIPS ---
export function loadGame() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed.pets || !parsed.pets.length) return defaultState();
    return parsed;
  } catch {
    return defaultState();
  }
}

export function saveGame(gameState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
}

export function getSelectedPet(gameState) {
  return gameState.pets.find(p => p.id === gameState.selectedId) || gameState.pets[0];
}

export function getPairKey(idA, idB) {
  return [idA, idB].sort().join('|');
}

export function getRelation(gameState, idA, idB) {
  const key = getPairKey(idA, idB);
  if (!gameState.relations[key]) {
    gameState.relations[key] = { affection: 10, rivalry: 0 };
  }
  return gameState.relations[key];
}

export function getRelationLabel(rel) {
  if (rel.rivalry >= 45 && rel.rivalry > rel.affection) return 'Arch-Rival';
  if (rel.rivalry >= 20 && rel.rivalry > rel.affection) return 'Rival';
  if (rel.affection >= 50) return 'Bestie';
  if (rel.affection >= 25) return 'Friend';
  return 'Acquaintance';
}