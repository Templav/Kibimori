import { speak } from '../core/audio.js';
import { driftTrait, pushMemory } from '../core/state.js';
import { clampStat } from '../core/utils.js';
import { getTasteScore } from './tastes.js';

export function feedPet(gameState, pet, food, { fromBackpack = false } = {}) {
  if (!pet || !food) return false;
  if (pet.runtime.state === 'WORKING') {
    speak(pet, 'Finish shift first!', 0.85);
    return false;
  }

  if (!fromBackpack) {
    if (gameState.coins < food.cost) {
      speak(pet, `Need ${food.cost}c!`, 0.8);
      return false;
    }
    gameState.coins -= food.cost;
  }

  const score = getTasteScore(pet, food);
  if (!pet.tastes) pet.tastes = {};
  pet.tastes[food.id] = score;

  const happyBonus = score >= 2 ? 12 : score <= -2 ? -8 : 0;
  pet.stats.hunger = clampStat(pet.stats.hunger + (food.hunger || 20));
  pet.stats.happiness = clampStat(pet.stats.happiness + (food.happiness || 8) + happyBonus);
  pet.stats.energy = clampStat(pet.stats.energy + (food.energy || 6));

  if (food.chaosDelta) driftTrait(pet, 'chaos', food.chaosDelta);

  const label = food.label || `${food.icon || ''} ${food.name}`.trim();
  if (score >= 2) {
    speak(pet, `LOVE ${food.name}! ♥`, 1.4);
    pushMemory(gameState, `${pet.dna.name} adored ${label}!`);
  } else if (score <= -2) {
    speak(pet, `Ugh, ${food.name}...`, 0.75);
    pushMemory(gameState, `${pet.dna.name} wasn't a fan of ${label}.`);
  } else {
    speak(pet, `Yum! ${food.icon || '😋'}`, 1.2);
    pushMemory(gameState, `${pet.dna.name} ate ${label}.`);
  }
  return true;
}