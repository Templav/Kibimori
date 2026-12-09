import { speak } from '../core/audio.js';
import { getMood } from '../core/petSchema.js';
import { driftTrait, pushMemory } from '../core/state.js';
import { clampStat, randomPick } from '../core/utils.js';
import { getRelation, getRelationLabel } from './relations.js';

function checkJealousy(gameState, petA, petB) {
  for (const third of gameState.pets) {
    if (third.id === petA.id || third.id === petB.id) continue;
    const relA = getRelation(gameState, third.id, petA.id);
    if (relA.affection >= 45 && third.personality.social < 70 && Math.random() < 0.3) {
      const relB = getRelation(gameState, third.id, petB.id);
      relB.rivalry = clampStat(relB.rivalry + 5);
      third.stats.happiness = clampStat(third.stats.happiness - 4);
      speak(third, 'Hmph... 👀', 0.85);
      pushMemory(gameState, `${third.dna.name} felt a pang of jealousy seeing ${petA.dna.name} with ${petB.dna.name}.`);
      break;
    }
  }
}

export function resolveSocialEncounter(gameState, petA, petB) {
  const rel = getRelation(gameState, petA.id, petB.id);
  const prevLabel = getRelationLabel(rel);
  const moodA = getMood(petA);
  const moodB = getMood(petB);

  const combinedChaos = (petA.personality.chaos + petB.personality.chaos) / 2;
  const moodPenalty = (moodA === 'Cranky' || moodB === 'Cranky' || moodA === 'Exhausted') ? 0.16 : 0;
  const spatChance = Math.min(0.75, Math.max(0.1, (combinedChaos - 35) / 100 + rel.rivalry * 0.004 + moodPenalty));
  const isArgument = Math.random() < spatChance;

  const phraseA = randomPick(petA.catchphrases) || 'Hey!';
  const phraseB = randomPick(petB.catchphrases) || 'Yo!';

  if (isArgument) {
    rel.rivalry = clampStat(rel.rivalry + 9);
    rel.affection = clampStat(rel.affection - 4);
    petA.stats.happiness = clampStat(petA.stats.happiness - 6);
    petB.stats.happiness = clampStat(petB.stats.happiness - 6);
    driftTrait(petA, 'chaos', 2);
    driftTrait(petB, 'chaos', 2);
    speak(petA, `Hmph! ${phraseA}! 💢`, 0.8);
    setTimeout(() => speak(petB, `No way, ${phraseB}! 😤`, 0.85), 450);
    pushMemory(gameState, `${petA.dna.name} & ${petB.dna.name} squabbled (${moodA}/${moodB}).`);
  } else {
    rel.affection = clampStat(rel.affection + 8);
    rel.rivalry = clampStat(rel.rivalry - 2);
    petA.stats.happiness = clampStat(petA.stats.happiness + 6);
    petB.stats.happiness = clampStat(petB.stats.happiness + 6);
    driftTrait(petA, 'social', 1.5);
    driftTrait(petB, 'social', 1.5);
    speak(petA, `${phraseA} ✨`, 1.25);
    setTimeout(() => speak(petB, `${phraseB} ♪`, 1.2), 450);

    if (Math.random() < 0.25 && !petB.catchphrases.includes(phraseA) && petB.catchphrases.length < 6) {
      petB.catchphrases.push(phraseA);
      pushMemory(gameState, `${petB.dna.name} picked up "${phraseA}" from ${petA.dna.name}!`);
    } else {
      pushMemory(gameState, `${petA.dna.name} & ${petB.dna.name} hung out together.`);
    }

    checkJealousy(gameState, petA, petB);
  }

  const nextLabel = getRelationLabel(rel);
  if (nextLabel !== prevLabel) {
    pushMemory(gameState, `Milestone: ${petA.dna.name} & ${petB.dna.name} are now ${nextLabel}s!`);
  }

  for (const p of [petA, petB]) {
    p.runtime.state = 'IDLE';
    p.runtime.stateTimer = 2.4;
    p.runtime.socialCooldown = 8 + Math.random() * 6;
    p.runtime.partnerId = null;
  }
}