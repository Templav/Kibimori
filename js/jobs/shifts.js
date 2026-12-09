import { speak } from '../core/audio.js';
import { driftTrait, pushMemory } from '../core/state.js';
import { clampStat } from '../core/utils.js';
import { JOBS, estimateJobPay } from './registry.js';

export function startJobShift(gameState, pet, jobId, width, height) {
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

  pet.runtime.job = {
    id: job.id,
    label: job.label,
    elapsed: 0,
    duration: job.duration,
    payEstimate: estimateJobPay(pet, job),
    energyCost: job.energyCost,
    hungerCost: job.hungerCost,
    traitKey: job.traitKey
  };
  pet.runtime.state = 'WORKING';
  pet.runtime.stateTimer = job.duration;
  pet.runtime.targetX = 90 + Math.random() * Math.max(80, width - 180);
  pet.runtime.targetY = 120 + Math.random() * Math.max(80, height - 180);

  speak(pet, `Starting ${job.label}! 💼`, 1.2);
  pushMemory(gameState, `${pet.dna.name} clocked in as ${job.label}.`);
  return true;
}

export function tickJobShift(dt, gameState, pet) {
  const job = pet.runtime.job;
  if (!job) return false;

  job.elapsed += dt;
  pet.runtime.bouncePhase += dt * 12;
  if (job.elapsed < job.duration) return false;

  pet.stats.energy = clampStat(pet.stats.energy - job.energyCost);
  pet.stats.hunger = clampStat(pet.stats.hunger - job.hungerCost);
  if (job.id === 'pond_crew') {
    pet.stats.hygiene = clampStat(pet.stats.hygiene + 18);
  }

  const slacking = pet.personality.chaos > 78 && Math.random() < 0.25;
  const earned = slacking ? Math.max(4, Math.round(job.payEstimate * 0.6)) : job.payEstimate;

  gameState.coins += earned;
  driftTrait(pet, job.traitKey, 2);
  pet.stats.happiness = clampStat(pet.stats.happiness + (slacking ? 4 : 5));

  if (slacking) {
    speak(pet, `Goofed off & got +${earned}c!`, 1.35);
    pushMemory(gameState, `${pet.dna.name} improvised on ${job.label} and earned +${earned} coins.`);
  } else {
    speak(pet, `Earned +${earned}c! 💰`, 1.3);
    pushMemory(gameState, `${pet.dna.name} finished ${job.label} and earned +${earned} coins.`);
  }

  pet.runtime.job = null;
  pet.runtime.state = 'IDLE';
  pet.runtime.stateTimer = 2.5;
  return true;
}