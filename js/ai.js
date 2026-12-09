import { playPetBlip } from './audio.js';
import { appendLog, clampStat, getPairRelation } from './storage.js';

const FOODS = [
  { name: 'Onigiri', hunger: 18, happiness: 5, chaos: 0 },
  { name: 'Spicy Curry', hunger: 25, happiness: 12, chaos: 4 },
  { name: 'Mochi', hunger: 14, happiness: 15, chaos: -2 },
  { name: 'Mystery Stew', hunger: 20, happiness: -3, chaos: 6 },
  { name: 'Broccoli', hunger: 12, happiness: -8, chaos: 1 }
];

export function sayLine(pet, text, pitchScale = 1) {
  pet.runtime.bubbleText = text;
  pet.runtime.bubbleTimer = 3.2;
  playPetBlip(pet, pitchScale, 0.09);
}

export function adjustTrait(pet, trait, delta) {
  pet.personality[trait] = clampStat(pet.personality[trait] + delta);
}

export function applyFeed(state, pet) {
  if (pet.runtime.state === 'SLEEPING') {
    sayLine(pet, 'Zzz...', 0.7);
    return;
  }
  const item = FOODS[Math.floor(Math.random() * FOODS.length)];
  pet.stats.hunger = clampStat(pet.stats.hunger + item.hunger);
  pet.stats.happiness = clampStat(pet.stats.happiness + item.happiness);
  pet.stats.hygiene = clampStat(pet.stats.hygiene - 4);
  adjustTrait(pet, 'chaos', item.chaos);
  sayLine(pet, `${item.name}!`, 1.15);
  appendLog(state, `${pet.dna.name} ate ${item.name}.`);
}

export function applyClean(state, pet) {
  pet.stats.hygiene = 100;
  pet.stats.happiness = clampStat(pet.stats.happiness + 6);
  adjustTrait(pet, 'neatness', 3);
  sayLine(pet, 'Clean!', 1.3);
  appendLog(state, `${pet.dna.name} got cleaned up.`);
}

export function applyPlayBall(state, pet, arenaWidth, arenaHeight) {
  if (pet.stats.energy < 15) {
    sayLine(pet, 'Too tired...', 0.75);
    return null;
  }
  pet.runtime.state = 'CHASING_BALL';
  pet.runtime.stateTimer = 7;
  adjustTrait(pet, 'energy', 2.5);
  adjustTrait(pet, 'social', 1.5);
  sayLine(pet, 'Ball!', 1.35);
  return {
    x: Math.random() * Math.max(80, arenaWidth - 140) + 70,
    y: Math.random() * Math.max(80, arenaHeight - 150) + 90,
    vx: (Math.random() - 0.5) * 190,
    vy: (Math.random() - 0.5) * 190
  };
}

export function toggleNap(pet) {
  if (pet.runtime.state === 'SLEEPING') {
    pet.runtime.state = 'WANDERING';
    pet.runtime.stateTimer = 2.5;
    sayLine(pet, 'Awake!', 1.15);
  } else {
    pet.runtime.state = 'SLEEPING';
    pet.runtime.stateTimer = 999;
    sayLine(pet, 'Zzz...', 0.8);
  }
}

export function teachCatchphrase(state, pet, phrase) {
  const cleaned = phrase.trim();
  if (!cleaned) return false;
  if (!pet.catchphrases.includes(cleaned)) {
    pet.catchphrases.push(cleaned);
    if (pet.catchphrases.length > 6) pet.catchphrases.shift();
  }
  sayLine(pet, `${cleaned}!`, 1.25);
  appendLog(state, `${pet.dna.name} learned "${cleaned}".`);
  return true;
}

function randomPoint(width, height) {
  return {
    x: 70 + Math.random() * Math.max(100, width - 140),
    y: 100 + Math.random() * Math.max(100, height - 160)
  };
}

function resolveEncounter(state, petA, petB) {
  const rel = getPairRelation(state, petA.id, petB.id);
  const avgChaos = (petA.personality.chaos + petB.personality.chaos) / 2;
  const spatProb = Math.min(0.65, Math.max(0.1, (avgChaos - 35) / 100 + rel.rivalry * 0.004));
  const argument = Math.random() < spatProb;

  const lineA = petA.catchphrases[Math.floor(Math.random() * petA.catchphrases.length)] || 'Hey';
  const lineB = petB.catchphrases[Math.floor(Math.random() * petB.catchphrases.length)] || 'Yo';

  if (argument) {
    rel.rivalry = clampStat(rel.rivalry + 8);
    rel.affection = clampStat(rel.affection - 3);
    petA.stats.happiness = clampStat(petA.stats.happiness - 5);
    petB.stats.happiness = clampStat(petB.stats.happiness - 5);
    adjustTrait(petA, 'chaos', 2);
    adjustTrait(petB, 'chaos', 2);
    sayLine(petA, `${lineA}?!`, 0.8);
    setTimeout(() => sayLine(petB, `${lineB}!`, 0.85), 450);
    appendLog(state, `${petA.dna.name} and ${petB.dna.name} argued.`);
  } else {
    rel.affection = clampStat(rel.affection + 7);
    rel.rivalry = clampStat(rel.rivalry - 2);
    petA.stats.happiness = clampStat(petA.stats.happiness + 5);
    petB.stats.happiness = clampStat(petB.stats.happiness + 5);
    adjustTrait(petA, 'social', 1.5);
    adjustTrait(petB, 'social', 1.5);
    sayLine(petA, `${lineA}~`, 1.25);
    setTimeout(() => sayLine(petB, `${lineB}~`, 1.2), 450);

    if (Math.random() < 0.25 && !petB.catchphrases.includes(lineA) && petB.catchphrases.length < 6) {
      petB.catchphrases.push(lineA);
      appendLog(state, `${petB.dna.name} picked up "${lineA}" from ${petA.dna.name}.`);
    } else {
      appendLog(state, `${petA.dna.name} and ${petB.dna.name} chatted.`);
    }
  }

  for (const pet of [petA, petB]) {
    pet.runtime.state = 'IDLE';
    pet.runtime.stateTimer = 2.4;
    pet.runtime.socialCooldown = 8 + Math.random() * 6;
    pet.runtime.partnerId = null;
  }
}

export function stepSimulation(dt, width, height, state, ball) {
  let nextBall = ball ? { ...ball } : null;

  if (nextBall) {
    nextBall.x += nextBall.vx * dt;
    nextBall.y += nextBall.vy * dt;
    nextBall.vx *= 0.985;
    nextBall.vy *= 0.985;
    if (nextBall.x < 50 || nextBall.x > width - 50) nextBall.vx *= -1;
    if (nextBall.y < 80 || nextBall.y > height - 50) nextBall.vy *= -1;
  }

  for (const pet of state.pets) {
    const r = pet.runtime;
    const sleeping = r.state === 'SLEEPING';

    pet.stats.hunger = clampStat(pet.stats.hunger - dt * 0.55);
    pet.stats.hygiene = clampStat(pet.stats.hygiene - dt * 0.3);
    pet.stats.energy = sleeping
      ? clampStat(pet.stats.energy + dt * 3.0)
      : clampStat(pet.stats.energy - dt * 0.4);

    if (r.bubbleTimer > 0) r.bubbleTimer = Math.max(0, r.bubbleTimer - dt);
    if (r.socialCooldown > 0) r.socialCooldown = Math.max(0, r.socialCooldown - dt);

    if (sleeping && pet.stats.energy >= 98) {
      r.state = 'WANDERING';
      sayLine(pet, 'Morning!', 1.2);
    }

    r.stateTimer -= dt;
    if (r.stateTimer <= 0 && !sleeping) {
      if (r.state === 'CHASING_BALL') nextBall = null;

      const roll = Math.random();
      const peers = state.pets.filter((other) => other.id !== pet.id && other.runtime.state !== 'SLEEPING');
      const socialChance = 0.25 + (pet.personality.social / 100) * 0.35;

      if (pet.stats.energy < 14) {
        r.state = 'SLEEPING';
        r.stateTimer = 25;
        sayLine(pet, 'Zzz...', 0.75);
      } else if (peers.length > 0 && r.socialCooldown <= 0 && roll < socialChance) {
        const peer = peers[Math.floor(Math.random() * peers.length)];
        r.partnerId = peer.id;
        r.state = 'SEEKING_PET';
        r.stateTimer = 6;
      } else if (roll < 0.16 && pet.personality.chaos > 60) {
        const pt = randomPoint(width, height);
        r.state = 'ZOOMIES';
        r.stateTimer = 3.5;
        r.targetX = pt.x;
        r.targetY = pt.y;
        const phrase = pet.catchphrases[Math.floor(Math.random() * pet.catchphrases.length)] || 'Zoom';
        sayLine(pet, `${phrase}!`, 1.4);
      } else if (roll < 0.7) {
        const pt = randomPoint(width, height);
        r.state = 'WANDERING';
        r.stateTimer = 2.5 + Math.random() * 3.5;
        r.targetX = pt.x;
        r.targetY = pt.y;
      } else {
        r.state = 'IDLE';
        r.stateTimer = 2 + Math.random() * 2.5;
      }
    }

    if (r.state === 'CHASING_BALL' && nextBall) {
      r.targetX = nextBall.x;
      r.targetY = nextBall.y;
      if (Math.hypot(nextBall.x - r.x, nextBall.y - r.y) < 30) {
        nextBall.vx = (Math.random() - 0.5) * 240;
        nextBall.vy = (Math.random() - 0.5) * 240;
        pet.stats.happiness = clampStat(pet.stats.happiness + 3);
      }
    } else if (r.state === 'SEEKING_PET' && r.partnerId) {
      const partner = state.pets.find((p) => p.id === r.partnerId);
      if (!partner || partner.runtime.state === 'SLEEPING') {
        r.state = 'WANDERING';
        r.partnerId = null;
      } else {
        r.targetX = partner.runtime.x + 36;
        r.targetY = partner.runtime.y;
        if (Math.hypot(partner.runtime.x - r.x, partner.runtime.y - r.y) < 46) {
          resolveEncounter(state, pet, partner);
        }
      }
    }

    const moving = r.state === 'WANDERING' || r.state === 'ZOOMIES' || r.state === 'CHASING_BALL' || r.state === 'SEEKING_PET';
    if (moving) {
      const dx = r.targetX - r.x;
      const dy = r.targetY - r.y;
      const dist = Math.hypot(dx, dy);
      const speed = r.state === 'ZOOMIES' ? 205 : 60 + pet.personality.energy * 0.65;
      if (dist > 6) {
        r.x += (dx / dist) * speed * dt;
        r.y += (dy / dist) * speed * dt;
        r.phase += dt * (r.state === 'ZOOMIES' ? 18 : 10);
      } else if (r.state === 'ZOOMIES') {
        const pt = randomPoint(width, height);
        r.targetX = pt.x;
        r.targetY = pt.y;
      }
    } else {
      r.phase += dt * 3;
    }
  }

  return nextBall;
}