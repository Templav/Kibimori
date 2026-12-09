import { speak } from '../core/audio.js';
import { driftTrait, pushMemory } from '../core/state.js';
import { clampStat } from '../core/utils.js';
import { evaluateTasteReaction } from './tastes.js';

export function feedPet(gameState, pet, food) {
  if (pet.runtime.state === 'SLEEPING' || pet.runtime.state === 'WORKING') {
    speak(pet, 'Busy right now!', 0.8);
    return false;
  }

  // Fallback crumb prevents soft-lock when coins hit zero
  if (gameState.coins < food.cost) {
    pet.stats.hunger = clampStat(pet.stats.hunger + 10);
    speak(pet, 'Found a crumb!', 1.0);
    pushMemory(gameState, `${pet.dna.name} nibbled a free crumb (low coins).`);
    return true;
  }

  gameState.coins -= food.cost;
  pet.stats.hunger = clampStat(pet.stats.hunger + food.hunger);
  pet.stats.hygiene = clampStat(pet.stats.hygiene + food.hygiene);
  driftTrait(pet, 'chaos', food.chaos);

  const reaction = evaluateTasteReaction(pet, food);
  pet.stats.happiness = clampStat(pet.stats.happiness + reaction.happinessDelta);
  if (reaction.trait) driftTrait(pet, reaction.trait, reaction.traitDelta);

  speak(pet, reaction.line, reaction.pitch);
  pushMemory(gameState, reaction.log);
  return true;
}