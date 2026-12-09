import { ensureSkills } from '../progression/skills.js';

export const ABILITY_POOL = [
  {
    id: 'dash_bonk',
    name: 'Comet Dash',
    icon: '💨',
    unlockLevel: 1,
    cooldown: 3.2,
    damage: 13,
    knockback: 310,
    lift: -180,
    kind: 'dash',
    desc: 'High-speed lunge bonk that closes distance fast.'
  },
  {
    id: 'acorn_toss',
    name: 'Acorn Volley',
    icon: '🌰',
    unlockLevel: 1,
    cooldown: 2.6,
    damage: 10,
    knockback: 220,
    lift: -120,
    kind: 'projectile',
    projColor: '#b07d4f',
    projSpeed: 520,
    desc: 'Lob a snappy acorn across the ring (parryable!).'
  },
  {
    id: 'bubble_pop',
    name: 'Bubble Pop',
    icon: '🫧',
    unlockLevel: 1,
    cooldown: 3.4,
    damage: 11,
    knockback: 200,
    lift: -290,
    kind: 'projectile',
    projColor: '#72efdd',
    projSpeed: 360,
    desc: 'Floating bubble that launches rivals upward for combos.'
  },
  {
    id: 'ground_stomp',
    name: 'Pebble Quake',
    icon: '🪨',
    unlockLevel: 2,
    cooldown: 4.2,
    damage: 16,
    knockback: 340,
    lift: -260,
    kind: 'aoe',
    radius: 125,
    desc: 'Shockwave ring stomp that pops nearby rivals skyward.'
  },
  {
    id: 'whirl_spin',
    name: 'Spinning Top',
    icon: '🌀',
    unlockLevel: 3,
    cooldown: 4.5,
    damage: 18,
    knockback: 350,
    lift: -160,
    kind: 'dash',
    desc: 'Tornado spin advance with strong ring-out push.'
  },
  {
    id: 'berry_heal',
    name: 'Second Wind',
    icon: '🍓',
    unlockLevel: 4,
    cooldown: 7.5,
    damage: 0,
    heal: 16,
    meterGain: 15,
    kind: 'buff',
    desc: 'Quick hype pose: restores +16% Balance & +15% Meter.'
  }
];

export const ULTIMATE_POOL = [
  {
    id: 'star_barrage',
    name: 'Starlight Barrage',
    icon: '🌟',
    unlockLevel: 1,
    damage: 24,
    knockback: 420,
    lift: -240,
    kind: 'ult_barrage',
    desc: 'Unleashes a 4-star volley across the entire sparring ring!'
  },
  {
    id: 'meteor_belly',
    name: 'Meteor Boing',
    icon: '☄️',
    unlockLevel: 2,
    damage: 30,
    knockback: 500,
    lift: -300,
    kind: 'ult_slam',
    desc: 'Leaps toward the opponent for a massive friendly ring-out slam!'
  },
  {
    id: 'mega_roar',
    name: 'Grand Hype Wave',
    icon: '📣',
    unlockLevel: 4,
    damage: 26,
    knockback: 540,
    lift: -280,
    kind: 'ult_wave',
    desc: 'Full-ring golden shockwave that dizzies and sends rivals flying!'
  }
];

export function getAbilityById(id) {
  return ABILITY_POOL.find((a) => a.id === id) || ABILITY_POOL[0];
}

export function getUltimateById(id) {
  return ULTIMATE_POOL.find((u) => u.id === id) || ULTIMATE_POOL[0];
}

export function getUnlockedAbilities(gameState) {
  const lvl = ensureSkills(gameState).combat?.level || 1;
  return ABILITY_POOL.map((a) => ({ ...a, unlocked: lvl >= a.unlockLevel }));
}

export function getUnlockedUltimates(gameState) {
  const lvl = ensureSkills(gameState).combat?.level || 1;
  return ULTIMATE_POOL.map((u) => ({ ...u, unlocked: lvl >= u.unlockLevel }));
}

export function ensurePetCombat(pet) {
  if (!pet) return null;
  if (!pet.combat || typeof pet.combat !== 'object') {
    pet.combat = {
      ability1: 'dash_bonk',
      ability2: 'acorn_toss',
      ultimate: 'star_barrage',
      wins: 0,
      matches: 0
    };
  }
  return pet.combat;
}

export function setPetLoadout(gameState, pet, { ability1, ability2, ultimate }) {
  if (!pet) return false;
  const combat = ensurePetCombat(pet);
  const lvl = ensureSkills(gameState).combat?.level || 1;

  if (ability1) {
    const a1 = getAbilityById(ability1);
    if (lvl >= a1.unlockLevel) combat.ability1 = a1.id;
  }
  if (ability2) {
    const a2 = getAbilityById(ability2);
    if (lvl >= a2.unlockLevel) combat.ability2 = a2.id;
  }
  if (ultimate) {
    const ult = getUltimateById(ultimate);
    if (lvl >= ult.unlockLevel) combat.ultimate = ult.id;
  }
  return true;
}