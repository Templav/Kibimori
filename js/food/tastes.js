export function evaluateTasteReaction(pet, food) {
  let happinessDelta = food.happiness;
  let trait = null;
  let traitDelta = 0;

  // Personality subtly shifts enjoyment of spicy/weird vs sweet/neat foods
  if ((food.tag === 'Spicy' || food.tag === 'Weird') && pet.personality.chaos >= 65) {
    happinessDelta += 3;
  } else if ((food.tag === 'Sweet' || food.name === 'Onigiri') && pet.personality.neatness >= 65) {
    happinessDelta += 2;
  }

  if (pet.tastes.favorite === food.name) {
    pet.tastes.discoveredFav = true;
    return {
      kind: 'FAVORITE',
      happinessDelta: happinessDelta + 12,
      trait: 'logic',
      traitDelta: 1,
      line: `FAVORITE!! ${food.name}! ❤️`,
      pitch: 1.4,
      log: `${pet.dna.name} loved ${food.name} (Favorite unlocked!).`
    };
  }

  if (pet.tastes.hated === food.name) {
    pet.tastes.discoveredHated = true;
    return {
      kind: 'HATED',
      happinessDelta: -14,
      trait: 'chaos',
      traitDelta: 2.5,
      line: `Ew! ${food.name}?! 🤢`,
      pitch: 0.7,
      log: `${pet.dna.name} hated ${food.name} (Dislike unlocked!).`
    };
  }

  return {
    kind: 'NEUTRAL',
    happinessDelta,
    trait,
    traitDelta,
    line: `Nom! ${food.name}`,
    pitch: 1.15,
    log: `${pet.dna.name} ate ${food.name} (-${food.cost}c).`
  };
}