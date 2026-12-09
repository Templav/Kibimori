export { ISLAND_SPOTS } from '../map/islandMap.js';
import { speak } from '../core/audio.js';
import { getTimePhase } from '../core/clock.js';
import { eventBus } from '../core/events.js';
import { driftTrait, pushMemory } from '../core/state.js';
import { clampStat, randomPick } from '../core/utils.js';
import { ensurePetEquipment } from '../economy/backpack.js';
import { tickJobShift } from '../jobs/shifts.js';
import { clampToIsland } from '../map/worldGrid.js';
import { ISLAND_SPOTS, WORLD_H, WORLD_W } from '../map/zones.js';
import { resolveSocialEncounter } from './encounters.js';
import { getRelation } from './relations.js';

function randomIslandPoint() {
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.sqrt(Math.random());
  const rawX = WORLD_W * 0.5 + Math.cos(angle) * (WORLD_W * 0.31) * dist;
  const rawY = WORLD_H * 0.52 + Math.sin(angle) * (WORLD_H * 0.28) * dist;
  return clampToIsland(rawX, rawY);
}

function applySpotEffect(gameState, pet, spotId, isNight) {
  const nearby = gameState.pets.filter(
    (other) => other.id !== pet.id && Math.hypot(other.runtime.x - pet.runtime.x, other.runtime.y - pet.runtime.y) < 105
  );

  if (nearby.length > 0 && spotId !== 'race') {
    for (const buddy of nearby) {
      const rel = getRelation(gameState, pet.id, buddy.id);
      rel.affection = clampStat(rel.affection + 3);
      buddy.stats.happiness = clampStat(buddy.stats.happiness + 3);
    }
    pet.stats.happiness = clampStat(pet.stats.happiness + 4);
    driftTrait(pet, 'social', 1.2);
    speak(pet, 'Group hangout! 🎉', 1.3);
    pushMemory(gameState, `${pet.dna.name} hung out with friends at ${ISLAND_SPOTS[spotId].label}.`);
    eventBus.emit('pet:spotHangout', { petId: pet.id, spotId });
  } else if (spotId === 'race') {
    ensurePetEquipment(pet);
    pet.raceStats.speed = Math.min(99, pet.raceStats.speed + 1);
    pet.stats.happiness = clampStat(pet.stats.happiness + 4);
    speak(pet, 'Warmup lap! +1 SPD 🏁', 1.25);
  } else if (spotId === 'pond') {
    pet.stats.hygiene = clampStat(pet.stats.hygiene + 14);
    pet.stats.happiness = clampStat(pet.stats.happiness + 4);
    speak(pet, 'Silver Lake splash! 💧', 1.25);
  } else if (spotId === 'nap' || spotId === 'apartments') {
    pet.stats.energy = clampStat(pet.stats.energy + (isNight ? 18 : 12));
    speak(pet, 'Cozy rest... 🌿', 0.9);
  } else if (spotId === 'forest') {
    driftTrait(pet, 'energy', 1.1);
    speak(pet, 'Pine breeze! 🌲', 1.15);
  } else if (spotId === 'mines') {
    driftTrait(pet, 'logic', 1.2);
    speak(pet, 'Shiny rocks! ⛏️', 1.15);
  } else if (spotId === 'kitchen') {
    pet.stats.happiness = clampStat(pet.stats.happiness + 5);
    speak(pet, 'Smells delicious! 🍳', 1.25);
  } else if (spotId === 'grove') {
    pet.stats.hunger = clampStat(pet.stats.hunger + 8);
    speak(pet, 'Sweet berries! 🍓', 1.25);
  } else if (spotId === 'farm') {
    driftTrait(pet, 'neatness', 1.2);
    pet.stats.happiness = clampStat(pet.stats.happiness + 4);
    speak(pet, 'Checking the soil! 🌱', 1.15);
  } else {
    driftTrait(pet, 'social', isNight ? 1.5 : 1);
    speak(pet, isNight ? 'Lantern glow! 🏮' : 'Hub vibes!', 1.2);
  }

  pet.runtime.spotId = null;
  pet.runtime.state = 'IDLE';
  pet.runtime.stateTimer = 2.6;
}

export function updateIslandSimulation(dt, gameState, ballRef) {
  let dirtyUI = false;
  const isNight = getTimePhase(gameState.clock) === 'Night';
  const ball = ballRef.current;

  if (ball) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.vx *= 0.985;
    ball.vy *= 0.985;
    const safe = clampToIsland(ball.x, ball.y);
    if (safe.x !== ball.x) ball.vx *= -0.8;
    if (safe.y !== ball.y) ball.vy *= -0.8;
    ball.x = safe.x;
    ball.y = safe.y;
  }

  const spotKeys = Object.keys(ISLAND_SPOTS);

  for (const pet of gameState.pets) {
    const r = pet.runtime;
    if (r.bubbleTimer > 0) r.bubbleTimer -= dt;
    if (r.socialCooldown > 0) r.socialCooldown -= dt;

    if (r.state === 'RACING' || r.state === 'APARTMENT_REST' || r.state === 'SPARRING' || r.state === 'PLAYING_SPORT' || r.state === 'OBSTACLE_RUN') {
      r.bouncePhase += dt * 2.2;
      continue;
    }

    const isSleeping = r.state === 'SLEEPING';
    const isWorking = r.state === 'WORKING';

    pet.stats.hunger = clampStat(pet.stats.hunger - dt * (isWorking ? 0.7 : 0.32));
    pet.stats.hygiene = clampStat(pet.stats.hygiene - dt * 0.2);
    pet.stats.energy = isSleeping
      ? clampStat(pet.stats.energy + dt * (isNight ? 4.8 : 3.4))
      : clampStat(pet.stats.energy - dt * (isWorking ? 0.75 : 0.25));

    if (isWorking && r.job) {
      if (tickJobShift(dt, gameState, pet)) dirtyUI = true;
      continue;
    }

    if (isSleeping && pet.stats.energy >= 98) {
      r.state = 'WANDERING';
      speak(pet, 'Feeling fresh! ☀️', 1.2);
    }

    r.stateTimer -= dt;
    if (r.stateTimer <= 0 && !isSleeping) {
      if (r.state === 'CHASING_BALL') ballRef.current = null;
      const roll = Math.random();
      const others = gameState.pets.filter(
        (o) =>
          o.id !== pet.id &&
          o.runtime.state !== 'SLEEPING' &&
          o.runtime.state !== 'WORKING' &&
          o.runtime.state !== 'RACING' &&
          o.runtime.state !== 'APARTMENT_REST' && o.runtime.state !== 'SPARRING' && o.runtime.state !== 'PLAYING_SPORT' && o.runtime.state !== 'OBSTACLE_RUN'
      );
      const socialBias = pet.personality.social / 100;

      if (pet.stats.energy < 14) {
        r.state = 'SLEEPING';
        r.stateTimer = 25;
        speak(pet, 'Nap time... 💤', 0.75);
      } else if (pet.stats.energy < 28 && roll < 0.55) {
        const spot = ISLAND_SPOTS.apartments;
        r.spotId = spot.id;
        r.targetX = spot.wx;
        r.targetY = spot.wy;
        r.state = 'GOING_TO_SPOT';
        r.stateTimer = 11;
        speak(pet, 'Heading to Apartments...', 0.85);
      } else if (pet.stats.hygiene < 35 && roll < 0.55) {
        const spot = ISLAND_SPOTS.pond;
        r.spotId = spot.id;
        r.targetX = spot.wx + 122;
        r.targetY = spot.wy;
        r.state = 'GOING_TO_SPOT';
        r.stateTimer = 11;
        speak(pet, 'Silver Lake bath! 🫧', 1.0);
      } else if (others.length > 0 && r.socialCooldown <= 0 && roll < 0.22 + socialBias * 0.26) {
        const targetPet = randomPick(others);
        r.partnerId = targetPet.id;
        r.state = 'SEEKING_PET';
        r.stateTimer = 10;
      } else if (roll < 0.58) {
        const spot = ISLAND_SPOTS[randomPick(spotKeys)];
        r.spotId = spot.id;
        r.targetX = spot.id === 'pond' ? spot.wx + 122 : spot.wx + (Math.random() - 0.5) * 80;
        r.targetY = spot.wy + (Math.random() - 0.5) * 60;
        r.state = 'GOING_TO_SPOT';
        r.stateTimer = 12;
      } else if (roll < 0.66 && pet.personality.chaos > 60) {
        const pt = randomIslandPoint();
        r.state = 'ZOOMIES';
        r.stateTimer = 4;
        r.targetX = pt.x;
        r.targetY = pt.y;
        speak(pet, `${randomPick(pet.catchphrases) || 'Zoom!'} ⚡`, 1.4);
      } else if (roll < 0.88) {
        const pt = randomIslandPoint();
        r.state = 'WANDERING';
        r.stateTimer = 3.5 + Math.random() * 4;
        r.targetX = pt.x;
        r.targetY = pt.y;
      } else {
        r.state = 'IDLE';
        r.stateTimer = 2.4 + Math.random() * 2.5;
      }
    }

    const activeBall = ballRef.current;
    if (r.state === 'CHASING_BALL' && activeBall) {
      r.targetX = activeBall.x;
      r.targetY = activeBall.y;
      if (Math.hypot(activeBall.x - r.x, activeBall.y - r.y) < 34) {
        activeBall.vx = (Math.random() - 0.5) * 320;
        activeBall.vy = (Math.random() - 0.5) * 320;
        pet.stats.happiness = clampStat(pet.stats.happiness + 3);
      }
    } else if (r.state === 'SEEKING_PET' && r.partnerId) {
      const partner = gameState.pets.find((p) => p.id === r.partnerId);
      if (
        !partner ||
        partner.runtime.state === 'SLEEPING' ||
        partner.runtime.state === 'WORKING' ||
        partner.runtime.state === 'RACING' ||
        partner.runtime.state === 'APARTMENT_REST'
      ) {
        r.state = 'WANDERING';
        r.partnerId = null;
      } else {
        r.targetX = partner.runtime.x + 48;
        r.targetY = partner.runtime.y;
        if (Math.hypot(partner.runtime.x - r.x, partner.runtime.y - r.y) < 58) {
          resolveSocialEncounter(gameState, pet, partner);
          dirtyUI = true;
        }
      }
    } else if (r.state === 'GOING_TO_SPOT' && r.spotId) {
      if (Math.hypot(r.targetX - r.x, r.targetY - r.y) < 30) {
        applySpotEffect(gameState, pet, r.spotId, isNight);
        dirtyUI = true;
      }
    }

    const moving =
      r.state === 'WANDERING' ||
      r.state === 'ZOOMIES' ||
      r.state === 'CHASING_BALL' ||
      r.state === 'SEEKING_PET' ||
      r.state === 'GOING_TO_SPOT';

    if (moving) {
      const dx = r.targetX - r.x;
      const dy = r.targetY - r.y;
      const dist = Math.hypot(dx, dy);
      const speed = r.state === 'ZOOMIES' ? 250 : 88 + pet.personality.energy * 0.8;
      if (dist > 8) {
        const nextPos = clampToIsland(r.x + (dx / dist) * speed * dt, r.y + (dy / dist) * speed * dt);
        r.x = nextPos.x;
        r.y = nextPos.y;
        r.bouncePhase += dt * (r.state === 'ZOOMIES' ? 18 : 10);
      } else if (r.state === 'ZOOMIES') {
        const pt = randomIslandPoint();
        r.targetX = pt.x;
        r.targetY = pt.y;
      }
    } else {
      r.bouncePhase += dt * 3;
    }
  }

  return dirtyUI;
}