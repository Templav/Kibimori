/**
 * KIBIMORI v0.2 — Autonomous AI Loop & Social Encounters
 */

import { playBlip } from './audio.js';
import { getRelation } from './storage.js';

export function speak(pet, text, pitch = 1) {
  pet.runtime.bubbleText = text;
  pet.runtime.bubbleTimer = 3.2;
  playBlip(pet, pitch, 0.09);
}

export function driftPersonality(pet, trait, delta, onSelectedChange) {
  pet.personality[trait] = Math.max(0, Math.min(100, pet.personality[trait] + delta));
  if (onSelectedChange) onSelectedChange(pet.id);
}

// --- SOCIAL ENCOUNTER ENGINE ---
function triggerSocialEncounter(gameState, petA, petB, hooks) {
  const rel = getRelation(gameState, petA.id, petB.id);
  const combinedChaos = (petA.personality.chaos + petB.personality.chaos) / 2;
  const spatChance = Math.min(0.65, Math.max(0.1, (combinedChaos - 35) / 100 + rel.rivalry * 0.004));
  const isArgument = Math.random() < spatChance;

  const phraseA = petA.catchphrases[Math.floor(Math.random() * petA.catchphrases.length)] || 'Hey!';
  const phraseB = petB.catchphrases[Math.floor(Math.random() * petB.catchphrases.length)] || 'Yo!';

  if (isArgument) {
    rel.rivalry = Math.min(100, rel.rivalry + 8);
    rel.affection = Math.max(0, rel.affection - 3);
    petA.stats.happiness = Math.max(0, petA.stats.happiness - 5);
    petB.stats.happiness = Math.max(0, petB.stats.happiness - 5);
    driftPersonality(petA, 'chaos', 2, hooks.onPersonalityDrift);
    driftPersonality(petB, 'chaos', 2, hooks.onPersonalityDrift);
    speak(petA, `Hmph! ${phraseA}! 💢`, 0.8);
    setTimeout(() => speak(petB, `No way, ${phraseB}! 😤`, 0.85), 450);
    hooks.onMemory(`${petA.dna.name} & ${petB.dna.name} got into a squabble!`);
  } else {
    rel.affection = Math.min(100, rel.affection + 7);
    rel.rivalry = Math.max(0, rel.rivalry - 2);
    petA.stats.happiness = Math.min(100, petA.stats.happiness + 5);
    petB.stats.happiness = Math.min(100, petB.stats.happiness + 5);
    driftPersonality(petA, 'social', 1.5, hooks.onPersonalityDrift);
    driftPersonality(petB, 'social', 1.5, hooks.onPersonalityDrift);
    speak(petA, `${phraseA} ✨`, 1.25);
    setTimeout(() => speak(petB, `${phraseB} ♪`, 1.2), 450);

    // Catchphrase contagion chance
    if (Math.random() < 0.25 && !petB.catchphrases.includes(phraseA) && petB.catchphrases.length < 6) {
      petB.catchphrases.push(phraseA);
      hooks.onMemory(`${petB.dna.name} picked up "${phraseA}" from ${petA.dna.name}!`);
      hooks.onPhraseLearned(petB.id);
    } else {
      hooks.onMemory(`${petA.dna.name} & ${petB.dna.name} hung out together.`);
    }
  }

  for (const p of [petA, petB]) {
    p.runtime.state = 'IDLE';
    p.runtime.stateTimer = 2.4;
    p.runtime.socialCooldown = 8 + Math.random() * 6;
    p.runtime.partnerId = null;
  }

  hooks.onRelationChange();
}

// --- MULTI-PET AI LOOP ---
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

  for (const pet of gameState.pets) {
    const r = pet.runtime;
    const isSleeping = r.state === 'SLEEPING';

    pet.stats.hunger = Math.max(0, pet.stats.hunger - dt * 0.55);
    pet.stats.hygiene = Math.max(0, pet.stats.hygiene - dt * 0.3);
    pet.stats.energy = isSleeping
      ? Math.min(100, pet.stats.energy + dt * 3.0)
      : Math.max(0, pet.stats.energy - dt * 0.4);

    if (r.bubbleTimer > 0) r.bubbleTimer -= dt;
    if (r.socialCooldown > 0) r.socialCooldown -= dt;

    if (isSleeping && pet.stats.energy >= 98) {
      r.state = 'WANDERING';
      speak(pet, 'Morning! ☀️', 1.2);
    }

    r.stateTimer -= dt;
    if (r.stateTimer <= 0 && !isSleeping) {
      if (r.state === 'CHASING_BALL') ballRef.current = null;
      const roll = Math.random();
      const others = gameState.pets.filter(o => o.id !== pet.id && o.runtime.state !== 'SLEEPING');
      const socialBias = pet.personality.social / 100;

      if (pet.stats.energy < 14) {
        r.state = 'SLEEPING';
        r.stateTimer = 25;
        speak(pet, 'Nap time... 💤', 0.75);
      } else if (others.length > 0 && r.socialCooldown <= 0 && roll < 0.25 + socialBias * 0.35) {
        const targetPet = others[Math.floor(Math.random() * others.length)];
        r.partnerId = targetPet.id;
        r.state = 'SEEKING_PET';
        r.stateTimer = 6;
      } else if (roll < 0.16 && pet.personality.chaos > 60) {
        r.state = 'ZOOMIES';
        r.stateTimer = 3.5;
        r.targetX = 70 + Math.random() * Math.max(100, width - 140);
        r.targetY = 100 + Math.random() * Math.max(100, height - 160);
        const phrase = pet.catchphrases[Math.floor(Math.random() * pet.catchphrases.length)] || 'Zoom!';
        speak(pet, `${phrase} ⚡`, 1.4);
      } else if (roll < 0.7) {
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
      if (!partner || partner.runtime.state === 'SLEEPING') {
        r.state = 'WANDERING';
        r.partnerId = null;
      } else {
        r.targetX = partner.runtime.x + 36;
        r.targetY = partner.runtime.y;
        if (Math.hypot(partner.runtime.x - r.x, partner.runtime.y - r.y) < 46) {
          triggerSocialEncounter(gameState, pet, partner, hooks);
        }
      }
    }

    if (r.state === 'WANDERING' || r.state === 'ZOOMIES' || r.state === 'CHASING_BALL' || r.state === 'SEEKING_PET') {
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