$jsAi = @'
/**
 * KIBIMORI — Autonomous AI, Jobs, Food Reactions & Social Encounters
 */

import { playBlip } from './audio.js';
import { FOODS, ISLAND_SPOTS, JOBS, getMood, getRelation, getRelationLabel } from './storage.js';

export function speak(pet, text, pitch = 1) {
  pet.runtime.bubbleText = text;
  pet.runtime.bubbleTimer = 3.2;
  playBlip(pet, pitch, 0.09);
}

export function driftPersonality(pet, trait, delta, onSelectedChange) {
  pet.personality[trait] = Math.max(0, Math.min(100, pet.personality[trait] + delta));
  if (onSelectedChange) onSelectedChange(pet.id);
}

// --- CARE & JOB ACTIONS ---
export function feedPetFood(gameState, pet, food, hooks) {
  if (pet.runtime.state === 'SLEEPING' || pet.runtime.state === 'WORKING') {
    speak(pet, 'Busy right now!', 0.8);
    return false;
  }

  let actualCost = food.cost;
  if (gameState.coins < actualCost) {
    // Low-coin emergency foraging crumb so the pet isn't starved
    actualCost = 0;
    pet.stats.hunger = Math.min(100, pet.stats.hunger + 10);
    speak(pet, 'Found a crumb!', 1.0);
    hooks.onMemory(`${pet.dna.name} nibbled a free crumb (low coins).`);
    return true;
  }

  gameState.coins -= actualCost;
  pet.stats.hunger = Math.min(100, pet.stats.hunger + food.hunger);
  pet.stats.hygiene = Math.max(0, pet.stats.hygiene - Math.abs(food.hygiene));
  driftPersonality(pet, 'chaos', food.chaos, hooks.onPersonalityDrift);

  const isFav = pet.tastes.favorite === food.name;
  const isHated = pet.tastes.hated === food.name;

  if (isFav) {
    pet.tastes.discoveredFav = true;
    pet.stats.happiness = Math.min(100, pet.stats.happiness + food.happiness + 12);
    driftPersonality(pet, 'logic', 1, hooks.onPersonalityDrift);
    speak(pet, `FAVORITE!! ${food.name}! ❤️`, 1.4);
    hooks.onMemory(`${pet.dna.name} loved ${food.name} (Favorite unlocked!).`);
  } else if (isHated) {
    pet.tastes.discoveredHated = true;
    pet.stats.happiness = Math.max(0, pet.stats.happiness - 14);
    driftPersonality(pet, 'chaos', 2.5, hooks.onPersonalityDrift);
    speak(pet, `Ew! ${food.name}?! 🤢`, 0.7);
    hooks.onMemory(`${pet.dna.name} hated ${food.name} (Dislike unlocked!).`);
  } else {
    pet.stats.happiness = Math.min(100, Math.max(0, pet.stats.happiness + food.happiness));
    speak(pet, `Nom! ${food.name}`, 1.15);
    hooks.onMemory(`${pet.dna.name} ate ${food.name} (-${actualCost}c).`);
  }
  return true;
}

export function startJobShift(gameState, pet, jobId, width, height, hooks) {
  if (pet.runtime.state === 'WORKING') {
    speak(pet, 'Already on shift!', 1.0);
    return false;
  }
  if (pet.runtime.state === 'SLEEPING') {
    speak(pet, 'Zzz... wake me first.', 0.75);
    return false;
  }
  const job = JOBS.find(j => j.id === jobId) || JOBS[0];
  if (pet.stats.energy < job.energyCost || pet.stats.hunger < job.hungerCost) {
    speak(pet, 'Too drained for work!', 0.75);
    return false;
  }

  const traitVal = pet.personality[job.traitKey] ?? 50;
  const chaosBonus = job.id === 'busker' ? (pet.personality.chaos - 50) * 0.08 : 0;
  const payEstimate = Math.max(8, Math.round(job.basePay + (traitVal - 50) * 0.16 + chaosBonus));

  pet.runtime.job = {
    id: job.id,
    label: job.label,
    elapsed: 0,
    duration: job.duration,
    payEstimate,
    energyCost: job.energyCost,
    hungerCost: job.hungerCost,
    traitKey: job.traitKey
  };
  pet.runtime.state = 'WORKING';
  pet.runtime.stateTimer = job.duration;
  pet.runtime.targetX = 90 + Math.random() * Math.max(80, width - 180);
  pet.runtime.targetY = 120 + Math.random() * Math.max(80, height - 180);
  speak(pet, `Starting ${job.label}! 💼`, 1.2);
  hooks.onMemory(`${pet.dna.name} clocked in as ${job.label}.`);
  return true;
}

function finishJobShift(gameState, pet, hooks) {
  const job = pet.runtime.job;
  if (!job) return;

  pet.stats.energy = Math.max(0, pet.stats.energy - job.energyCost);
  pet.stats.hunger = Math.max(0, pet.stats.hunger - job.hungerCost);

  if (job.id === 'pond_crew') {
    pet.stats.hygiene = Math.min(100, pet.stats.hygiene + 18);
  }

  const slacking = pet.personality.chaos > 78 && Math.random() < 0.25;
  const earned = slacking ? Math.max(4, Math.round(job.payEstimate * 0.6)) : job.payEstimate;

  gameState.coins += earned;
  driftPersonality(pet, job.traitKey, 2, hooks.onPersonalityDrift);

  if (slacking) {
    pet.stats.happiness = Math.min(100, pet.stats.happiness + 4);
    speak(pet, `Goofed off & got +${earned}c!`, 1.35);
    hooks.onMemory(`${pet.dna.name} improvised on ${job.label} and earned +${earned} coins.`);
  } else {
    pet.stats.happiness = Math.min(100, pet.stats.happiness + 5);
    speak(pet, `Earned +${earned}c! 💰`, 1.3);
    hooks.onMemory(`${pet.dna.name} finished ${job.label} and earned +${earned} coins.`);
  }

  pet.runtime.job = null;
  pet.runtime.state = 'IDLE';
  pet.runtime.stateTimer = 2.5;
  hooks.onEconomyChange();
}

// --- SOCIAL ENCOUNTER ENGINE ---
function triggerSocialEncounter(gameState, petA, petB, hooks) {
  const rel = getRelation(gameState, petA.id, petB.id);
  const prevLabel = getRelationLabel(rel);
  const moodA = getMood(petA);
  const moodB = getMood(petB);

  const combinedChaos = (petA.personality.chaos + petB.personality.chaos) / 2;
  const moodPenalty = (moodA === 'Cranky' || moodB === 'Cranky' || moodA === 'Exhausted') ? 0.16 : 0;
  const spatChance = Math.min(0.75, Math.max(0.1, (combinedChaos - 35) / 100 + rel.rivalry * 0.004 + moodPenalty));
  const isArgument = Math.random() < spatChance;

  const phraseA = petA.catchphrases[Math.floor(Math.random() * petA.catchphrases.length)] || 'Hey!';
  const phraseB = petB.catchphrases[Math.floor(Math.random() * petB.catchphrases.length)] || 'Yo!';

  if (isArgument) {
    rel.rivalry = Math.min(100, rel.rivalry + 9);
    rel.affection = Math.max(0, rel.affection - 4);
    petA.stats.happiness = Math.max(0, petA.stats.happiness - 6);
    petB.stats.happiness = Math.max(0, petB.stats.happiness - 6);
    driftPersonality(petA, 'chaos', 2, hooks.onPersonalityDrift);
    driftPersonality(petB, 'chaos', 2, hooks.onPersonalityDrift);
    speak(petA, `Hmph! ${phraseA}! 💢`, 0.8);
    setTimeout(() => speak(petB, `No way, ${phraseB}! 😤`, 0.85), 450);
    hooks.onMemory(`${petA.dna.name} & ${petB.dna.name} squabbled (${moodA}/${moodB}).`);
  } else {
    rel.affection = Math.min(100, rel.affection + 8);
    rel.rivalry = Math.max(0, rel.rivalry - 2);
    petA.stats.happiness = Math.min(100, petA.stats.happiness + 6);
    petB.stats.happiness = Math.min(100, petB.stats.happiness + 6);
    driftPersonality(petA, 'social', 1.5, hooks.onPersonalityDrift);
    driftPersonality(petB, 'social', 1.5, hooks.onPersonalityDrift);
    speak(petA, `${phraseA} ✨`, 1.25);
    setTimeout(() => speak(petB, `${phraseB} ♪`, 1.2), 450);

    if (Math.random() < 0.25 && !petB.catchphrases.includes(phraseA) && petB.catchphrases.length < 6) {
      petB.catchphrases.push(phraseA);
      hooks.onMemory(`${petB.dna.name} picked up "${phraseA}" from ${petA.dna.name}!`);
      hooks.onPhraseLearned(petB.id);
    } else {
      hooks.onMemory(`${petA.dna.name} & ${petB.dna.name} hung out together.`);
    }
  }

  const nextLabel = getRelationLabel(rel);
  if (nextLabel !== prevLabel) {
    hooks.onMemory(`Milestone: ${petA.dna.name} & ${petB.dna.name} are now ${nextLabel}s!`);
  }

  for (const p of [petA, petB]) {
    p.runtime.state = 'IDLE';
    p.runtime.stateTimer = 2.4;
    p.runtime.socialCooldown = 8 + Math.random() * 6;
    p.runtime.partnerId = null;
  }

  hooks.onRelationChange();
}

// --- MULTI-PET AI & SPOTS LOOP ---
function applySpotEffect(pet, spotId, hooks) {
  if (spotId === 'pond') {
    pet.stats.hygiene = Math.min(100, pet.stats.hygiene + 12);
    pet.stats.happiness = Math.min(100, pet.stats.happiness + 4);
    speak(pet, 'Splish splash! 💧', 1.25);
  } else if (spotId === 'nap') {
    pet.stats.energy = Math.min(100, pet.stats.energy + 12);
    speak(pet, 'Cozy spot... 🌿', 0.9);
  } else if (spotId === 'picnic') {
    pet.stats.happiness = Math.min(100, pet.stats.happiness + 5);
    speak(pet, 'Nice breeze~ 🍙', 1.15);
  } else {
    driftPersonality(pet, 'social', 1, hooks.onPersonalityDrift);
    speak(pet, 'Plaza vibes!', 1.2);
  }
  pet.runtime.spotId = null;
  pet.runtime.state = 'IDLE';
  pet.runtime.stateTimer = 2.2;
}

export function updateAI(dt, width, height, gameState, ballRef, hooks) {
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

    pet.stats.hunger = Math.max(0, pet.stats.hunger - dt * (isWorking ? 0.85 : 0.55));
    pet.stats.hygiene = Math.max(0, pet.stats.hygiene - dt * 0.3);
    pet.stats.energy = isSleeping
      ? Math.min(100, pet.stats.energy + dt * 3.2)
      : Math.max(0, pet.stats.energy - dt * (isWorking ? 0.9 : 0.4));

    if (r.bubbleTimer > 0) r.bubbleTimer -= dt;
    if (r.socialCooldown > 0) r.socialCooldown -= dt;

    if (isWorking && r.job) {
      r.job.elapsed += dt;
      r.bouncePhase += dt * 12;
      if (r.job.elapsed >= r.job.duration) {
        finishJobShift(gameState, pet, hooks);
      }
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
        const targetPet = others[Math.floor(Math.random() * others.length)];
        r.partnerId = targetPet.id;
        r.state = 'SEEKING_PET';
        r.stateTimer = 6;
      } else if (roll < 0.42) {
        const chosenKey = spotKeys[Math.floor(Math.random() * spotKeys.length)];
        const spot = ISLAND_SPOTS[chosenKey];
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
        const phrase = pet.catchphrases[Math.floor(Math.random() * pet.catchphrases.length)] || 'Zoom!';
        speak(pet, `${phrase} ⚡`, 1.4);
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
        pet.stats.happiness = Math.min(100, pet.stats.happiness + 3);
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
          triggerSocialEncounter(gameState, pet, partner, hooks);
        }
      }
    } else if (r.state === 'GOING_TO_SPOT' && r.spotId) {
      if (Math.hypot(r.targetX - r.x, r.targetY - r.y) < 18) {
        applySpotEffect(pet, r.spotId, hooks);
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
}
'@
[System.IO.File]::WriteAllText('js\ai.js', $jsAi, [System.Text.UTF8Encoding]::new($false))