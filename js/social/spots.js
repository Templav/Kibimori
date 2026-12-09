export { ISLAND_SPOTS } from '../map/islandMap.js';
import { speak } from '../core/audio.js';
import { driftTrait, pushMemory } from '../core/state.js';
import { clampStat, randomPick } from '../core/utils.js';
import { tickJobShift } from '../jobs/shifts.js';
import { ISLAND_SPOTS, getTimePhase } from '../map/islandMap.js';
import { resolveSocialEncounter } from './encounters.js';
import { getRelation } from './relations.js';

function applySpotEffect(gameState, pet, spotId, isNight) {
  const nearby = gameState.pets.filter(
    other => other.id !== pet.id && Math.hypot(other.runtime.x - pet.runtime.x, other.runtime.y - pet.runtime.y) < 75
  );

  if (nearby.length > 0) {
    for (const buddy of nearby) {
      const rel = getRelation(gameState, pet.id, buddy.id);
      rel.affection = clampStat(rel.affection + 3);
      buddy.stats.happiness = clampStat(buddy.stats.happiness + 3);
    }
    pet.stats.happiness = clampStat(pet.stats.happiness + 4);
    driftTrait(pet, 'social', 1.2);
    speak(pet, 'Group hangout! 🎉', 1.3);
    pushMemory(gameState, `${pet.dna.name} had a group hangout at ${ISLAND_SPOTS[spotId].label}.`);
  } else if (spotId === 'pond') {
    pet.stats.hygiene = clampStat(pet.stats.hygiene + 12);
    pet.stats.happiness = clampStat(pet.stats.happiness + 4);
    speak(pet, 'Splish splash! 💧', 1.25);
  } else if (spotId === 'nap') {
    const bonus = isNight ? 18 : 12;
    pet.stats.energy = clampStat(pet.stats.energy + bonus);
    speak(pet, isNight ? 'Deep starry rest... 🌙' : 'Cozy spot... 🌿', 0.9);
  } else if (spotId === 'picnic') {
    pet.stats.happiness = clampStat(pet.stats.happiness + 5);
    speak(pet, 'Nice breeze~ 🍙', 1.15);
  } else {
    driftTrait(pet, 'social', isNight ? 1.5 : 1);
    speak(pet, isNight ? 'Lantern glow!' : 'Plaza vibes!', 1.2);
  }

  pet.runtime.spotId = null;
  pet.runtime.state = 'IDLE';
  pet.runtime.stateTimer = 2.2;
}

export function updateIslandSimulation(dt, width, height, gameState, ballRef, cycleSeconds = 0) {
  let dirtyUI = false;
  const isNight = getTimePhase(cycleSeconds) === 'Night';
  const ball = ballRef.current;

  if (ball) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.vx *= 0.985;
    ball.vy *= 0.985;
    if (ball.x < 50 || ball.x > width - 50) ball.vx *= -1;
    if (ball.y < 80 || ball.y > height - 50) ball.vy *= -1;
  }

  const spotKeys = Object.keys(ISLAND_SPOTS);

  for (const pet of gameState.pets) {
    const r = pet.runtime;
    const isSleeping = r.state === 'SLEEPING';
    const isWorking = r.state === 'WORKING';

    pet.stats.hunger = clampStat(pet.stats.hunger - dt * (isWorking ? 0.85 : 0.55));
    pet.stats.hygiene = clampStat(pet.stats.hygiene - dt * 0.3);
    pet.stats.energy = isSleeping
      ? clampStat(pet.stats.energy + dt * (isNight ? 4.2 : 3.2))
      : clampStat(pet.stats.energy - dt * (isWorking ? 0.9 : 0.4));

    if (r.bubbleTimer > 0) r.bubbleTimer -= dt;
    if (r.socialCooldown > 0) r.socialCooldown -= dt;

    if (isWorking && r.job) {
      if (tickJobShift(dt, gameState, pet)) dirtyUI = true;
      continue;
    }

    if (isSleeping && pet.stats.energy >= 98) {
      r.state = 'WANDERING';
      speak(pet, 'Morning! ☀️', 1.2);
    }

    r.stateTimer -= dt;
    if (r.stateTimer <= 0 && !isSleeping) {
      if (r.state === 'CHASING_BALL') ballRef.current = null;
      const roll = Math.random();
      const others = gameState.pets.filter(o => o.id !== pet.id && o.runtime.state !== 'SLEEPING' && o.runtime.state !== 'WORKING');
      const socialBias = pet.personality.social / 100;

      if (pet.stats.energy < 14) {
        r.state = 'SLEEPING';
        r.stateTimer = 25;
        speak(pet, 'Nap time... 💤', 0.75);
      } else if (others.length > 0 && r.socialCooldown <= 0 && roll < 0.22 + socialBias * 0.3) {
        const targetPet = randomPick(others);
        r.partnerId = targetPet.id;
        r.state = 'SEEKING_PET';
        r.stateTimer = 6;
      } else if (roll < 0.42) {
        const spot = ISLAND_SPOTS[randomPick(spotKeys)];
        r.spotId = spot.id;
        r.targetX = spot.nx * width;
        r.targetY = spot.ny * height;
        r.state = 'GOING_TO_SPOT';
        r.stateTimer = 6;
      } else if (roll < 0.56 && pet.personality.chaos > 60) {
        r.state = 'ZOOMIES';
        r.stateTimer = 3.5;
        r.targetX = 70 + Math.random() * Math.max(100, width - 140);
        r.targetY = 100 + Math.random() * Math.max(100, height - 160);
        speak(pet, `${randomPick(pet.catchphrases) || 'Zoom!'} ⚡`, 1.4);
      } else if (roll < 0.82) {
        r.state = 'WANDERING';
        r.stateTimer = 2.5 + Math.random() * 3.5;
        r.targetX = 70 + Math.random() * Math.max(100, width - 140);
        r.targetY = 100 + Math.random() * Math.max(100, height - 160);
      } else {
        r.state = 'IDLE';
        r.stateTimer = 2 + Math.random() * 2.5;
      }
    }

    const activeBall = ballRef.current;
    if (r.state === 'CHASING_BALL' && activeBall) {
      r.targetX = activeBall.x;
      r.targetY = activeBall.y;
      if (Math.hypot(activeBall.x - r.x, activeBall.y - r.y) < 30) {
        activeBall.vx = (Math.random() - 0.5) * 240;
        activeBall.vy = (Math.random() - 0.5) * 240;
        pet.stats.happiness = clampStat(pet.stats.happiness + 3);
      }
    } else if (r.state === 'SEEKING_PET' && r.partnerId) {
      const partner = gameState.pets.find(p => p.id === r.partnerId);
      if (!partner || partner.runtime.state === 'SLEEPING' || partner.runtime.state === 'WORKING') {
        r.state = 'WANDERING';
        r.partnerId = null;
      } else {
        r.targetX = partner.runtime.x + 36;
        r.targetY = partner.runtime.y;
        if (Math.hypot(partner.runtime.x - r.x, partner.runtime.y - r.y) < 46) {
          resolveSocialEncounter(gameState, pet, partner);
          dirtyUI = true;
        }
      }
    } else if (r.state === 'GOING_TO_SPOT' && r.spotId) {
      if (Math.hypot(r.targetX - r.x, r.targetY - r.y) < 18) {
        applySpotEffect(gameState, pet, r.spotId, isNight);
        dirtyUI = true;
      }
    }

    const moving = r.state === 'WANDERING' || r.state === 'ZOOMIES' || r.state === 'CHASING_BALL' || r.state === 'SEEKING_PET' || r.state === 'GOING_TO_SPOT';
    if (moving) {
      const dx = r.targetX - r.x;
      const dy = r.targetY - r.y;
      const dist = Math.hypot(dx, dy);
      const speed = r.state === 'ZOOMIES' ? 205 : (60 + pet.personality.energy * 0.65);
      if (dist > 6) {
        r.x += (dx / dist) * speed * dt;
        r.y += (dy / dist) * speed * dt;
        r.bouncePhase += dt * (r.state === 'ZOOMIES' ? 18 : 10);
      } else if (r.state === 'ZOOMIES') {
        r.targetX = 70 + Math.random() * Math.max(100, width - 140);
        r.targetY = 100 + Math.random() * Math.max(100, height - 160);
      }
    } else {
      r.bouncePhase += dt * 3;
    }
  }

  return dirtyUI;
}