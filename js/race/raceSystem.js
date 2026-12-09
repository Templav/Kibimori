import { speak } from '../core/audio.js';
import { driftTrait, pushMemory } from '../core/state.js';
import { clampStat, randomPick } from '../core/utils.js';
import { addItemToBackpack, ensurePetEquipment } from '../economy/backpack.js';
import { getItemById } from '../economy/itemCatalog.js';
import { RACE_TRACK } from '../map/zones.js';

export const RACE_TIERS = [
  {
    id: 'meadow_dash',
    label: 'Meadow Dash',
    entryFee: 10,
    prizeCoins: [32, 16, 8],
    rivalSkill: 16,
    rareDropChance: 0.35,
    rarePool: ['crystal_shell', 'starlight_ribbon']
  },
  {
    id: 'island_cup',
    label: 'Island Cup',
    entryFee: 25,
    prizeCoins: [75, 38, 15],
    rivalSkill: 28,
    rareDropChance: 0.65,
    rarePool: ['starlight_ribbon', 'ancient_amber', 'turbo_scarf']
  },
  {
    id: 'grand_derby',
    label: 'Grand Derby',
    entryFee: 50,
    prizeCoins: [155, 75, 30],
    rivalSkill: 42,
    rareDropChance: 1.0,
    rarePool: ['grand_prix_cup', 'golden_crown', 'ancient_amber']
  }
];

const GUEST_RACERS = [
  { name: 'Dash', color: '#ff9f1c', body: 'bean', ears: 'cat', eyes: 'star', mouth: 'smile', scaleX: 0.95, scaleY: 0.95 },
  { name: 'Pebble', color: '#a8dadc', body: 'chonk', ears: 'bunny', eyes: 'dot', mouth: 'cat', scaleX: 1.05, scaleY: 0.95 },
  { name: 'Zephyr', color: '#c77dff', body: 'pill', ears: 'horns', eyes: 'star', mouth: 'blep', scaleX: 0.9, scaleY: 1.05 },
  { name: 'Koko', color: '#80ed99', body: 'pear', ears: 'sprout', eyes: 'dot', mouth: 'squiggle', scaleX: 1.0, scaleY: 1.0 }
];

export function getEffectiveRaceStats(pet) {
  ensurePetEquipment(pet);
  let speed = pet.raceStats.speed + Math.round((pet.personality?.energy || 50) * 0.14);
  let stamina = pet.raceStats.stamina + Math.round((pet.stats?.energy || 50) * 0.12);
  let grit = pet.raceStats.grit + Math.round((pet.stats?.happiness || 50) * 0.12);

  for (const itemId of Object.values(pet.equipped)) {
    if (!itemId) continue;
    const item = getItemById(itemId);
    if (item?.raceBonus) {
      speed += item.raceBonus.speed || 0;
      stamina += item.raceBonus.stamina || 0;
      grit += item.raceBonus.grit || 0;
    }
  }
  return { speed, stamina, grit };
}

export function trainPetOnTrack(gameState, pet) {
  if (!pet) return { ok: false, reason: 'No pet selected.' };
  if (pet.runtime.state === 'WORKING' || pet.runtime.state === 'RACING') {
    return { ok: false, reason: 'Pet is busy right now!' };
  }
  if (pet.stats.energy < 18 || pet.stats.hunger < 12) {
    speak(pet, 'Too tired to train...', 0.8);
    return { ok: false, reason: 'Need at least 18% Energy and 12% Hunger to train.' };
  }

  ensurePetEquipment(pet);
  pet.stats.energy = clampStat(pet.stats.energy - 14);
  pet.stats.hunger = clampStat(pet.stats.hunger - 9);
  pet.stats.happiness = clampStat(pet.stats.happiness + 4);
  pet.raceStats.speed = Math.min(99, pet.raceStats.speed + 2);
  pet.raceStats.stamina = Math.min(99, pet.raceStats.stamina + 2);
  pet.raceStats.grit = Math.min(99, pet.raceStats.grit + 1);
  driftTrait(pet, 'energy', 1.8);

  pet.runtime.spotId = 'race';
  pet.runtime.targetX = RACE_TRACK.startX + 120 + Math.random() * 240;
  pet.runtime.targetY = RACE_TRACK.centerY;
  pet.runtime.state = 'GOING_TO_SPOT';
  pet.runtime.stateTimer = 8;

  speak(pet, 'Track drills! +2 SPD/STA 💨', 1.35);
  pushMemory(gameState, `${pet.dna.name} ran training laps at Derby Track (+2 SPD, +2 STA, +1 GRT).`);
  return { ok: true };
}

export function startPetRace(gameState, pet, tierId = 'meadow_dash') {
  if (!pet) return { ok: false, reason: 'Select an islander first.' };
  if (gameState.activeRace && gameState.activeRace.status === 'RACING') {
    return { ok: false, reason: 'A race is already underway!' };
  }
  if (pet.runtime.state === 'WORKING' || pet.runtime.state === 'SLEEPING') {
    return { ok: false, reason: 'Wake or finish shift first.' };
  }
  if (pet.stats.energy < 20) {
    speak(pet, 'Too sleepy to race...', 0.8);
    return { ok: false, reason: 'Need at least 20% Energy to race.' };
  }

  const tier = RACE_TIERS.find((t) => t.id === tierId) || RACE_TIERS[0];
  if (gameState.coins < tier.entryFee) {
    return { ok: false, reason: `Need ${tier.entryFee} coins to enter ${tier.label}.` };
  }

  gameState.coins -= tier.entryFee;
  const eff = getEffectiveRaceStats(pet);

  pet.runtime.state = 'RACING';
  pet.runtime.x = RACE_TRACK.startX;
  pet.runtime.y = RACE_TRACK.centerY + RACE_TRACK.laneOffsets[1];
  speak(pet, 'Ready at the gate! 🏁', 1.3);

  const shuffledGuests = [...GUEST_RACERS].sort(() => Math.random() - 0.5).slice(0, 2);
  const racers = [
    {
      id: 'guest_0',
      isPlayer: false,
      name: shuffledGuests[0].name,
      dna: shuffledGuests[0],
      lane: 0,
      x: RACE_TRACK.startX,
      y: RACE_TRACK.centerY + RACE_TRACK.laneOffsets[0],
      progress: 0,
      speed: tier.rivalSkill + Math.random() * 10,
      stamina: tier.rivalSkill + Math.random() * 10,
      morale: 42,
      burstTimer: 0,
      finishedAt: null,
      bouncePhase: 0
    },
    {
      id: pet.id,
      isPlayer: true,
      name: pet.dna.name,
      dna: pet.dna,
      equipped: pet.equipped,
      lane: 1,
      x: RACE_TRACK.startX,
      y: RACE_TRACK.centerY + RACE_TRACK.laneOffsets[1],
      progress: 0,
      speed: eff.speed,
      stamina: eff.stamina,
      grit: eff.grit,
      morale: 50,
      burstTimer: 0,
      finishedAt: null,
      bouncePhase: 0
    },
    {
      id: 'guest_1',
      isPlayer: false,
      name: shuffledGuests[1].name,
      dna: shuffledGuests[1],
      lane: 2,
      x: RACE_TRACK.startX,
      y: RACE_TRACK.centerY + RACE_TRACK.laneOffsets[2],
      progress: 0,
      speed: tier.rivalSkill + Math.random() * 10,
      stamina: tier.rivalSkill + Math.random() * 10,
      morale: 42,
      burstTimer: 0,
      finishedAt: null,
      bouncePhase: 0
    }
  ];

  gameState.activeRace = {
    tierId: tier.id,
    tierLabel: tier.label,
    petId: pet.id,
    status: 'RACING',
    elapsed: 0,
    cheerCooldown: 0,
    cheersCount: 0,
    racers,
    result: null
  };

  pushMemory(gameState, `${pet.dna.name} entered the ${tier.label} (-${tier.entryFee}c)!`);
  return { ok: true, race: gameState.activeRace };
}

export function cheerActiveRace(gameState, particles) {
  const race = gameState.activeRace;
  if (!race || race.status !== 'RACING') return false;
  if (race.cheerCooldown > 0) return false;

  const runner = race.racers.find((r) => r.isPlayer);
  const pet = gameState.pets.find((p) => p.id === race.petId);
  if (!runner || runner.finishedAt !== null) return false;

  const gritScale = 1 + (runner.grit || 10) * 0.025;
  runner.morale = Math.min(100, runner.morale + 14 * gritScale);
  runner.burstTimer = 0.7;
  race.cheerCooldown = 0.42;
  race.cheersCount += 1;

  if (pet) {
    const cheerLine = randomPick([
      ...(pet.catchphrases || []),
      'ZOOM!! 🔥',
      'I HEAR YOU!! ✨',
      'GO GO GO!! 💨'
    ]);
    speak(pet, cheerLine, 1.38);
  }
  if (particles) {
    particles.spawnClickRing(runner.x, runner.y + 20, '#f4d35e');
  }
  return true;
}

export function tickActiveRace(dt, gameState) {
  const race = gameState.activeRace;
  if (!race || race.status !== 'RACING') return false;

  race.elapsed += dt;
  if (race.cheerCooldown > 0) race.cheerCooldown = Math.max(0, race.cheerCooldown - dt);

  const trackLength = RACE_TRACK.finishX - RACE_TRACK.startX;
  const pet = gameState.pets.find((p) => p.id === race.petId);
  let allFinished = true;

  for (const r of race.racers) {
    if (r.finishedAt !== null) continue;
    allFinished = false;

    if (r.burstTimer > 0) r.burstTimer = Math.max(0, r.burstTimer - dt);
    r.morale = Math.max(15, r.morale - dt * (r.isPlayer ? 8.5 : 4.5));

    // Late-race stamina factor
    const fatigue = r.progress > 0.65 ? Math.max(0.74, 0.8 + r.stamina * 0.006) : 1.0;
    const moraleBoost = 0.86 + (r.morale / 100) * 0.34;
    const burst = r.burstTimer > 0 ? 1.24 : 1.0;
    const jitter = 0.94 + Math.sin(race.elapsed * 5 + r.lane * 2.1) * 0.06;

    const pxPerSec = (24 + r.speed * 0.52) * fatigue * moraleBoost * burst * jitter;
    r.x = Math.min(RACE_TRACK.finishX, r.x + pxPerSec * dt);
    r.progress = (r.x - RACE_TRACK.startX) / trackLength;
    r.bouncePhase += dt * (r.burstTimer > 0 ? 22 : 14);

    if (r.isPlayer && pet) {
      pet.runtime.x = r.x;
      pet.runtime.y = r.y;
      pet.runtime.bouncePhase = r.bouncePhase;
    }

    if (r.x >= RACE_TRACK.finishX) {
      r.finishedAt = race.elapsed;
    }
  }

  const playerRunner = race.racers.find((r) => r.isPlayer);
  if (allFinished || (playerRunner?.finishedAt !== null && race.elapsed - playerRunner.finishedAt > 1.2)) {
    const standings = [...race.racers].sort((a, b) => {
      if (a.finishedAt !== null && b.finishedAt !== null) return a.finishedAt - b.finishedAt;
      if (a.finishedAt !== null) return -1;
      if (b.finishedAt !== null) return 1;
      return b.progress - a.progress;
    });

    const place = standings.findIndex((r) => r.isPlayer) + 1;
    const tier = RACE_TIERS.find((t) => t.id === race.tierId) || RACE_TIERS[0];
    const payout = tier.prizeCoins[place - 1] || 8;
    gameState.coins += payout;

    let droppedItem = null;
    if (place === 1 && Math.random() <= tier.rareDropChance) {
      const dropId = randomPick(tier.rarePool);
      addItemToBackpack(gameState, dropId, 1);
      droppedItem = getItemById(dropId);
    }

    if (pet) {
      ensurePetEquipment(pet);
      pet.stats.energy = clampStat(pet.stats.energy - 16);
      pet.stats.hunger = clampStat(pet.stats.hunger - 10);
      pet.stats.happiness = clampStat(pet.stats.happiness + (place === 1 ? 14 : 6));
      pet.raceStats.races += 1;
      if (place === 1) pet.raceStats.wins += 1;
      pet.raceStats.speed = Math.min(99, pet.raceStats.speed + (place === 1 ? 2 : 1));
      pet.raceStats.stamina = Math.min(99, pet.raceStats.stamina + 1);
      pet.runtime.state = 'IDLE';
      pet.runtime.stateTimer = 3;
      speak(pet, place === 1 ? `1ST PLACE!! 🏆` : `Finished #${place}! 💨`, place === 1 ? 1.45 : 1.15);
    }

    const dropNote = droppedItem ? ` + won rare ${droppedItem.label}!` : '';
    pushMemory(gameState, `${pet?.dna.name || 'Islander'} placed #${place} in ${tier.label} (+${payout}c${dropNote})`);

    race.status = 'FINISHED';
    race.result = { place, payout, droppedItem, standings };
    return true;
  }

  return false;
}

export function clearFinishedRace(gameState) {
  if (gameState.activeRace?.status === 'FINISHED') {
    gameState.activeRace = null;
    return true;
  }
  return false;
}