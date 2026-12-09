import { FOOD_NAMES } from '../food/catalog.js';
import { randomPick } from './utils.js';

export const STARTER_PRESETS = [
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

export function buildTastes(preset = {}) {
  const favorite = preset.favoriteFood || randomPick(FOOD_NAMES);
  const remaining = FOOD_NAMES.filter(name => name !== favorite);
  const hated = preset.hatedFood || randomPick(remaining);
  return { favorite, hated, discoveredFav: false, discoveredHated: false };
}

export function createPetRecord(presetIndex = 0, x = 260, y = 240) {
  const p = STARTER_PRESETS[presetIndex % STARTER_PRESETS.length];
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
    tastes: buildTastes(p),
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