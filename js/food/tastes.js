export function getTasteScore(pet, food) {
  if (!pet || !food) return 0;
  const id = food.id || food.name || food.label;
  if (!id) return 0;

  if (pet.tastes && typeof pet.tastes[id] === 'number') {
    return pet.tastes[id];
  }
  if (Array.isArray(pet.favoriteFoods) && pet.favoriteFoods.includes(id)) return 2;
  if (Array.isArray(pet.dislikedFoods) && pet.dislikedFoods.includes(id)) return -2;

  // Deterministic preference from pet id + food id if not preset
  let h = 0;
  const key = `${pet.id}:${id}`;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 997;
  if (h % 5 === 0) return 2;
  if (h % 7 === 0) return -2;
  return 0;
}

export function getTasteBadge(pet, food) {
  const score = getTasteScore(pet, food);
  if (score >= 2) return '♥';
  if (score <= -2) return '✕';
  return '';
}
export function evaluateTasteReaction(pet, food) {
  const score = typeof getTasteScore === 'function' ? getTasteScore(pet, food) : 0;
  const label = food?.label || food?.name || 'this';
  if (score >= 2) {
    return {
      score,
      tier: 'love',
      happinessDelta: 12,
      bubble: `LOVE ${food?.name || label}! ♥`,
      pitch: 1.4,
      memory: `${pet?.dna?.name || 'Pet'} adored ${label}!`
    };
  }
  if (score <= -2) {
    return {
      score,
      tier: 'dislike',
      happinessDelta: -8,
      bubble: `Ugh, ${food?.name || label}...`,
      pitch: 0.75,
      memory: `${pet?.dna?.name || 'Pet'} wasn't a fan of ${label}.`
    };
  }
  return {
    score,
    tier: 'neutral',
    happinessDelta: 0,
    bubble: `Yum! ${food?.icon || '😋'}`,
    pitch: 1.2,
    memory: `${pet?.dna?.name || 'Pet'} ate ${label}.`
  };
}