import { speak } from '../core/audio.js';
import { driftTrait, pushMemory } from '../core/state.js';
import { clampStat } from '../core/utils.js';
import { getWeatherPhase } from '../map/islandMap.js';
import { applyMicroInput, createMicroGame, stepMicroGame } from './microGames.js';
import { JOBS, estimateBaseShiftPay } from './registry.js';

export function startJobShift(gameState, pet, jobId, width, height, cycleSeconds = 0) {
  if (pet.runtime.state === 'WORKING') {
    speak(pet, 'Shift already active!', 1.0);
    return false;
  }
  if (pet.runtime.state === 'SLEEPING') {
    speak(pet, 'Zzz... wake me first.', 0.75);
    return false;
  }

  const job = JOBS.find(j => j.id === jobId) || JOBS[0];
  if (pet.stats.energy < job.energyCost || pet.stats.hunger < job.hungerCost) {
    speak(pet, 'Too drained for a shift!', 0.75);
    return false;
  }

  const weather = getWeatherPhase(cycleSeconds);
  let basePay = estimateBaseShiftPay(pet, job);
  if (weather === 'Drizzle' && job.id === 'pond_crew') basePay += 3;
  if (weather === 'Breeze' && job.id === 'runner') basePay += 3;

  pet.runtime.job = {
    id: job.id,
    label: job.label,
    traitKey: job.traitKey,
    energyCost: job.energyCost,
    hungerCost: job.hungerCost,
    weather,
    basePay,
    pot: basePay,
    streak: 0,
    roundsCleared: 0,
    maxRounds: 3,
    phase: 'MICRO',
    checkpointTimer: 0,
    micro: createMicroGame(pet, job)
  };

  pet.runtime.state = 'WORKING';
  pet.runtime.targetX = 90 + Math.random() * Math.max(80, width - 180);
  pet.runtime.targetY = 120 + Math.random() * Math.max(80, height - 180);

  speak(pet, `${job.label} (${weather})! ⚡`, 1.25);
  pushMemory(gameState, `${pet.dna.name} started a ${job.label} shift in ${weather}.`);
  return true;
}

function finalizeShift(gameState, pet, wonLast) {
  const job = pet.runtime.job;
  if (!job) return;

  pet.stats.energy = clampStat(pet.stats.energy - job.energyCost * (1 + job.roundsCleared * 0.25));
  pet.stats.hunger = clampStat(pet.stats.hunger - job.hungerCost * (1 + job.roundsCleared * 0.2));
  if (job.id === 'pond_crew' && job.roundsCleared > 0) {
    const hygGain = job.weather === 'Drizzle' ? 16 : 10;
    pet.stats.hygiene = clampStat(pet.stats.hygiene + hygGain * job.roundsCleared);
  }

  const multiplier = 1 + job.streak * 0.2;
  let payout = Math.round(job.pot * multiplier);
  if (!wonLast && job.roundsCleared === 0) {
    payout = Math.max(4, Math.round(job.basePay * 0.4));
  }

  gameState.coins += payout;
  driftTrait(pet, job.traitKey, 1.5 + job.roundsCleared * 0.8);
  pet.stats.happiness = clampStat(pet.stats.happiness + (job.roundsCleared > 0 ? 5 : -4));

  speak(pet, `Cashed +${payout}c! 💰`, 1.25);
  pushMemory(
    gameState,
    `${pet.dna.name} wrapped ${job.label} (${job.roundsCleared}/${job.maxRounds} clears, +${payout} coins).`
  );

  pet.runtime.job = null;
  pet.runtime.state = 'IDLE';
  pet.runtime.stateTimer = 2.4;
}

function resolveMicroOutcome(gameState, pet, passed) {
  const job = pet.runtime.job;
  if (!job) return false;

  if (passed) {
    job.streak += 1;
    job.roundsCleared += 1;
    job.pot += Math.round(job.basePay * 0.55);
    driftTrait(pet, 'energy', 0.8);
    speak(pet, `CLEAR! (x${job.streak}) 🎉`, 1.4);

    if (job.roundsCleared >= job.maxRounds) {
      finalizeShift(gameState, pet, true);
      return true;
    }

    job.phase = 'CHECKPOINT';
    job.checkpointTimer = 3.2;
    job.micro = null;
    return true;
  }

  job.streak = 0;
  job.pot = Math.max(5, Math.round(job.pot * 0.65));
  pet.stats.hygiene = clampStat(pet.stats.hygiene - 5);
  driftTrait(pet, 'chaos', 1.5);
  speak(pet, 'FLUBBED! 💫', 0.72);
  finalizeShift(gameState, pet, false);
  return true;
}

export function handleShiftInput(gameState, pet, inputType, keyValue = '') {
  const job = pet?.runtime?.job;
  if (!job || pet.runtime.state !== 'WORKING') return false;

  if (job.phase === 'CHECKPOINT') {
    if (inputType === 'cashout') {
      finalizeShift(gameState, pet, true);
      return true;
    }
    if (inputType === 'push' || keyValue === ' ') {
      const fullJob = JOBS.find(j => j.id === job.id) || JOBS[0];
      job.phase = 'MICRO';
      job.micro = createMicroGame(pet, fullJob);
      speak(pet, 'NEXT ROUND! 🔥', 1.35);
      return true;
    }
    return false;
  }

  const outcome = applyMicroInput(job.micro, inputType, keyValue);
  if (outcome === true || outcome === false) {
    return resolveMicroOutcome(gameState, pet, outcome);
  }
  return true;
}

export function tickJobShift(dt, gameState, pet) {
  const job = pet.runtime.job;
  if (!job) return false;

  pet.runtime.bouncePhase += dt * 14;

  if (job.phase === 'CHECKPOINT') {
    job.checkpointTimer -= dt;
    if (job.checkpointTimer <= 0) {
      finalizeShift(gameState, pet, true);
      return true;
    }
    return false;
  }

  const result = stepMicroGame(dt, job.micro);
  if (result === true || result === false) {
    return resolveMicroOutcome(gameState, pet, result);
  }
  return false;
}