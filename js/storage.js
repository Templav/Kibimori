$jsStorage = @'
/**
 * KIBIMORI — Storage, Presets, Tastes, Economy & Relationship Helpers
 */

export const STORAGE_KEY = 'kibimori_save_v3';
export const MAX_PETS = 6;

export const FOODS = [
  { name: 'Onigiri', cost: 8, hunger: 20, happiness: 5, hygiene: -3, chaos: 0 },
  { name: 'Spicy Curry', cost: 14, hunger: 26, happiness: 10, hygiene: -6, chaos: 4 },
  { name: 'Strawberry Mochi', cost: 12, hunger: 15, happiness: 14, hygiene: -4, chaos: -2 },
  { name: 'Mystery Stew', cost: 10, hunger: 22, happiness: -2, hygiene: -5, chaos: 6 },
  { name: 'Soggy Broccoli', cost: 6, hunger: 14, happiness: -8, hygiene: -2, chaos: 1 }
];

export const JOBS = [
  {
    id: 'forager',
    label: 'Forager',
    duration: 10,
    basePay: 18,
    energyCost: 14,
    hungerCost: 10,
    traitKey: 'logic',
    note: 'Scouts island berries & shells; scales with Logic.'
  },
  {
    id: 'pond_crew',
    label: 'Pond Crew',
    duration: 12,
    basePay: 22,
    energyCost: 16,
    hungerCost: 12,
    traitKey: 'neatness',
    note: 'Clears reeds & drift; scales with Neatness & cleans hygiene.'
  },
  {
    id: 'runner',
    label: 'Courier',
    duration: 9,
    basePay: 20,
    energyCost: 20,
    hungerCost: 14,
    traitKey: 'energy',
    note: 'Delivers island notes fast; scales with Energy.'
  },
  {
    id: 'busker',
    label: 'Busker',
    duration: 11,
    basePay: 21,
    energyCost: 15,
    hungerCost: 11,
    traitKey: 'social',
    note: 'Performs synth & catchphrases; scales with Social & Chaos.'
  }
];

export const ISLAND_SPOTS = {
  picnic: { id: 'picnic', label: 'Picnic Mat', nx: 0.56, ny: 0.42 },
  nap: { id: 'nap', label: 'Nap Patch', nx: 0.72, ny: 0.62 },
  pond: { id: 'pond', label: 'Pond Edge', nx: 0.25, ny: 0.64 },
  plaza: { id: 'plaza', label: 'Plaza', nx: 0.46, ny: 0.58 }
};

// --- STARTER PRESETS ---
export const starterPresets = [
  {
    name: 'Mochi', color: '#ff9aa2', body: 'pill', ears: 'sprout', eyes: 'dot', mouth: 'cat',
    scaleX: 1.0, scaleY: 1.0, voicePitch: 440,
    personality: { social: 65, energy: 60, chaos: 45, logic: 40, neatness: 65 },
    catchphrases: ['Kibi!', 'Bloop~'],
    favoriteFood: 'Strawberry Mochi',
    hatedFood: 'Soggy Broccoli'
  },
  {
    name: 'Pebble', color: '#8ecae6', body: 'chonk', ears: 'horns', eyes: 'derp', mouth: 'blep',
    scaleX: 1.15, scaleY: 0.95, voicePitch: 330,
    personality: { social: 75, energy: 70, chaos: 72, logic: 25, neatness: 35 },
    catchphrases: ['Bonk!', 'Wheee'],
    favoriteFood: 'Spicy Curry',
    hatedFood: 'Mystery Stew'
  },
  {
    name: 'Pip', color: '#ffd166', body: 'pear', ears: 'bunny', eyes: 'star', mouth: 'smile',
    scaleX: 0.9, scaleY: 1.1, voicePitch: 520,
    personality: { social: 80, energy: 85, chaos: 55, logic: 55, neatness: 50 },
    catchphrases: ['Sparkle!', 'Yoo!'],
    favoriteFood: 'Onigiri',
    hatedFood: 'Soggy Broccoli'
  },
  {
    name: 'Bramble', color: '#b5e48c', body: 'bean', ears: 'cat', eyes: 'sleepy', mouth: 'squiggle',
    scaleX: 1.0, scaleY: 1.0, voicePitch: 380,
    personality: { social: 35, energy: 35, chaos: 60, logic: 75, neatness: 80 },
    catchphrases: ['Hmm...', 'Nyah~'],
    favoriteFood: 'Mystery Stew',
    hatedFood: 'Spicy Curry'
  }
];

// --- TIME & FACTORIES ---
export function nowTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function pickDistinctTastes(preset) {
  const names = FOODS.map(f => f.name);
  const fav = preset.favoriteFood || names[Math.floor(Math.random() * names.length)];
  const pool = names.filter(n => n !== fav);
  const hate = preset.hatedFood || pool[Math.floor(Math.random() * pool.length)];
  return { fav, hate };
}

export function createPetRecord(presetIndex = 0, x = 260, y = 240) {
  const p = starterPresets[presetIndex % starterPresets.length];
  const tastes = pickDistinctTastes(p);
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
    tastes: {
      favorite: tastes.fav,
      hated: tastes.hate,
      discoveredFav: false,
      discoveredHated: false
    },
    runtime: {
      x, y,
      targetX: x, targetY: y,
      partnerId: null,
      spotId: null,
      job: null,
      state: 'WANDERING',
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
    coins: 120,
    pets: [first, second],
    selectedId: first.id,
    relations: {},
    memories: [
      { text: `${first.dna.name} and ${second.dna.name} arrived on Kibimori Island.`, time: nowTime() }
    ]
  };
};

// --- PERSISTENCE, MOOD & RELATIONSHIPS ---
export function loadGame() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed.pets || !parsed.pets.length) return defaultState();
    if (typeof parsed.coins !== 'number') parsed.coins = 120;
    for (const pet of parsed.pets) {
      if (!pet.tastes) {
        const t = pickDistinctTastes(pet.dna);
        pet.tastes = { favorite: t.fav, hated: t.hate, discoveredFav: false, discoveredHated: false };
      }
      if (!('spotId' in pet.runtime)) pet.runtime.spotId = null;
      if (!('job' in pet.runtime)) pet.runtime.job = null;
    }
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

export function getMood(pet) {
  if (pet.runtime.state === 'SLEEPING') return 'Drowsy';
  if (pet.runtime.state === 'WORKING') return 'Focused';
  if (pet.stats.energy < 20) return 'Exhausted';
  if (pet.stats.hunger < 25) return 'Hungry';
  if (pet.stats.hygiene < 25) return 'Grimy';
  if (pet.stats.happiness >= 80 && pet.personality.energy >= 65) return 'Hyper';
  if (pet.stats.happiness >= 70) return 'Happy';
  if (pet.stats.happiness < 35) return 'Cranky';
  return 'Steady';
}

export function getPairKey(idA, idB) {
  return [idA, idB].sort().join('|');
}

export function getRelation(gameState, idA, idB) {
  const key = getPairKey(idA, idB);
  if (!gameState.relations[key]) {
    gameState.relations[key] = { affection: 10, rivalry: 0, tier: 'Acquaintance' };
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
'@
[System.IO.File]::WriteAllText('js\storage.js', $jsStorage, [System.Text.UTF8Encoding]::new($false))