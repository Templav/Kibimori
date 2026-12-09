import { buildTastes, createPetRecord } from './petSchema.js';
import { clampStat, nowTime } from './utils.js';

export const STORAGE_KEY = 'kibimori_save_v3';
export const MAX_PETS = 6;

export function createDefaultState() {
  const first = createPetRecord(0, 260, 240);
  const second = createPetRecord(1, 440, 290);
  return {
    coins: 120,
    pets: [first, second],
    selectedId: first.id,
    relations: {},
    memories: [
      { text: `${first.dna.name} and ${second.dna.name} arrived on Kibimori Island.`, time: nowTime() }
    ]
  };
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.pets) || !parsed.pets.length) return createDefaultState();
    if (typeof parsed.coins !== 'number') parsed.coins = 120;
    for (const pet of parsed.pets) {
      if (!pet.tastes) pet.tastes = buildTastes(pet.dna);
      if (!('spotId' in pet.runtime)) pet.runtime.spotId = null;
      if (!('job' in pet.runtime)) pet.runtime.job = null;
    }
    return parsed;
  } catch {
    return createDefaultState();
  }
}

export function saveGame(gameState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
}

export function getSelectedPet(gameState) {
  return gameState.pets.find(p => p.id === gameState.selectedId) || gameState.pets[0];
}

export function pushMemory(gameState, text) {
  gameState.memories.unshift({ text, time: nowTime() });
  if (gameState.memories.length > 35) gameState.memories.pop();
}

export function driftTrait(pet, trait, delta) {
  pet.personality[trait] = clampStat(pet.personality[trait] + delta);
}