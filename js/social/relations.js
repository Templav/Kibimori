export function getPairKey(idA, idB) {
  return [idA, idB].sort().join('|');
}

export function getRelation(gameState, idA, idB) {
  const key = getPairKey(idA, idB);
  if (!gameState.relations[key]) {
    gameState.relations[key] = { affection: 10, rivalry: 0 };
  }
  return gameState.relations[key];
}

export function getRelationLabel(rel) {
  if (rel.rivalry >= 45 && rel.rivalry > rel.affection) return 'Arch-Rival';
  if (rel.rivalry >= 20 && rel.rivalry > rel.affection) return 'Rival';
  if (rel.affection >= 50) return 'Bestie';
  if (rel.affection >= 25) return 'Friend';
  return 'Acquaintance';
}