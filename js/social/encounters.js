import { speak } from '../core/audio.js';
import { driftTrait, pushMemory } from '../core/state.js';
import { clampStat, randomPick } from '../core/utils.js';
import { getRelation, getRelationLabel } from './relations.js';

export function resolveSocialEncounter(gameState, petA, petB) {
  const rel = getRelation(gameState, petA.id, petB.id);
  const labelBefore = getRelationLabel(rel);

  const chaosDiff = Math.abs(petA.personality.chaos - petB.personality.chaos);
  const socialAvg = (petA.personality.social + petB.personality.social) / 2;
  const isFriction = chaosDiff > 55 && Math.random() < 0.35;

  if (isFriction) {
    rel.affection = clampStat(rel.affection - 4);
    petA.stats.happiness = clampStat(petA.stats.happiness - 3);
    petB.stats.happiness = clampStat(petB.stats.happiness - 3);
    driftTrait(petA, 'chaos', 1.2);
    driftTrait(petB, 'chaos', 1.2);
    speak(petA, `Hmph! ${randomPick(petA.catchphrases) || 'What?!'}`, 0.85);
    speak(petB, `No way! ${randomPick(petB.catchphrases) || 'Huh?'}`, 1.25);
    pushMemory(gameState, `${petA.dna.name} and ${petB.dna.name} had a quirky spat.`);
  } else {
    const bondGain = rel.affection >= 65 ? 6 : 4;
    rel.affection = clampStat(rel.affection + bondGain);
    petA.stats.happiness = clampStat(petA.stats.happiness + (socialAvg > 55 ? 5 : 3));
    petB.stats.happiness = clampStat(petB.stats.happiness + (socialAvg > 55 ? 5 : 3));
    driftTrait(petA, 'social', 1.4);
    driftTrait(petB, 'social', 1.4);

    const lineA = rel.affection >= 65
      ? `Bestie time! ${randomPick(petA.catchphrases) || 'Yay!'}`
      : `${randomPick(petA.catchphrases) || 'Heya!'} ✨`;
    const lineB = `${randomPick(petB.catchphrases) || 'Yo!'} 😊`;
    speak(petA, lineA, 1.25);
    speak(petB, lineB, 1.15);

    const labelAfter = getRelationLabel(rel);
    if (labelBefore !== labelAfter) {
      pushMemory(gameState, `${petA.dna.name} & ${petB.dna.name} became ${labelAfter}s!`);
    } else {
      pushMemory(gameState, `${petA.dna.name} hung out with ${petB.dna.name}.`);
    }
  }

  petA.runtime.socialCooldown = 10;
  petB.runtime.socialCooldown = 10;
  petA.runtime.partnerId = null;
  petB.runtime.partnerId = null;
  petA.runtime.state = 'WANDERING';
  petB.runtime.state = 'WANDERING';
  petA.runtime.stateTimer = 2.5 + Math.random() * 2;
  petB.runtime.stateTimer = 2.5 + Math.random() * 2;
}