export function evaluateTasteReaction(pet, food) {
  if (pet.tastes.favorite === food.name) {
    pet.tastes.discoveredFav = true;
    return {
      kind: 'FAVORITE',
      happinessDelta: food.happiness + 12,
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
    happinessDelta: food.happiness,
    trait: null,
    traitDelta: 0,
    line: `Nom! ${food.name}`,
    pitch: 1.15,
    log: `${pet.dna.name} ate ${food.name} (-${food.cost}c).`
  };
}