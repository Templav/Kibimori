import { speak } from '../core/audio.js';
import { eventBus } from '../core/events.js';
import { pushMemory } from '../core/state.js';
import { clampStat } from '../core/utils.js';
import { feedPet } from '../food/feeding.js';
import { getItemById } from './itemCatalog.js';

export function ensureBackpack(gameState) {
  if (!gameState.backpack || typeof gameState.backpack !== 'object') {
    gameState.backpack = { items: {} };
  }
  if (!gameState.backpack.items || typeof gameState.backpack.items !== 'object') {
    gameState.backpack.items = {};
  }
  return gameState.backpack;
}

export function getItemCount(gameState, itemId) {
  return ensureBackpack(gameState).items[itemId] || 0;
}

export function addItemToBackpack(gameState, itemId, qty = 1) {
  if (!getItemById(itemId) || qty <= 0) return false;
  const bp = ensureBackpack(gameState);
  bp.items[itemId] = (bp.items[itemId] || 0) + qty;
  eventBus.emit('backpack:changed', { itemId, qty: bp.items[itemId] });
  return true;
}

export function removeItemFromBackpack(gameState, itemId, qty = 1) {
  const bp = ensureBackpack(gameState);
  const current = bp.items[itemId] || 0;
  if (current < qty) return false;
  bp.items[itemId] = current - qty;
  if (bp.items[itemId] <= 0) delete bp.items[itemId];
  eventBus.emit('backpack:changed', { itemId, qty: bp.items[itemId] || 0 });
  return true;
}

export function listBackpackEntries(gameState, category = 'all') {
  const bp = ensureBackpack(gameState);
  const entries = [];
  for (const [id, count] of Object.entries(bp.items)) {
    if (count <= 0) continue;
    const item = getItemById(id);
    if (!item) continue;
    if (category !== 'all' && item.category !== category) continue;
    entries.push({ item, count });
  }
  return entries;
}

export function buyFromMarketplace(gameState, itemId, qty = 1) {
  const item = getItemById(itemId);
  if (!item || qty <= 0) return { ok: false, reason: 'Invalid item' };
  const total = item.cost * qty;
  if (gameState.coins < total) {
    return { ok: false, reason: `Need ${total} coins.` };
  }
  gameState.coins -= total;
  addItemToBackpack(gameState, itemId, qty);
  pushMemory(gameState, `Bought ${qty}x ${item.label} from the Market (-${total}c).`);
  return { ok: true, item, total };
}

export function ensurePetEquipment(pet) {
  if (!pet.equipped || typeof pet.equipped !== 'object') {
    pet.equipped = { head: null, face: null, neck: null };
  }
  if (!pet.raceStats || typeof pet.raceStats !== 'object') {
    pet.raceStats = { speed: 12, stamina: 12, grit: 10, wins: 0, races: 0 };
  }
  return pet.equipped;
}

export function equipAccessoryFromBackpack(gameState, pet, itemId) {
  const item = getItemById(itemId);
  if (!pet || !item || item.category !== 'accessory') return false;
  const equipped = ensurePetEquipment(pet);
  const slot = item.slot || 'head';

  // Already equipped? Unequip back to backpack
  if (equipped[slot] === itemId) {
    equipped[slot] = null;
    addItemToBackpack(gameState, itemId, 1);
    speak(pet, `Took off ${item.name}.`, 1.05);
    return true;
  }

  if (getItemCount(gameState, itemId) <= 0) return false;
  if (equipped[slot]) {
    addItemToBackpack(gameState, equipped[slot], 1);
  }
  removeItemFromBackpack(gameState, itemId, 1);
  equipped[slot] = itemId;
  speak(pet, `Styling ${item.icon}! ✨`, 1.3);
  pushMemory(gameState, `${pet.dna.name} equipped ${item.label}.`);
  return true;
}

export function unequipSlot(gameState, pet, slot) {
  if (!pet) return false;
  const equipped = ensurePetEquipment(pet);
  const itemId = equipped[slot];
  if (!itemId) return false;
  equipped[slot] = null;
  addItemToBackpack(gameState, itemId, 1);
  speak(pet, 'Lightened up!', 1.1);
  return true;
}

export function useBackpackItemOnPet(gameState, pet, itemId) {
  const item = getItemById(itemId);
  if (!pet || !item || getItemCount(gameState, itemId) <= 0) return false;

  if (item.category === 'food') {
    const ate = feedPet(gameState, pet, item, { fromBackpack: true });
    if (ate) removeItemFromBackpack(gameState, itemId, 1);
    return ate;
  }

  if (item.category === 'accessory') {
    return equipAccessoryFromBackpack(gameState, pet, itemId);
  }

  if (item.category === 'item') {
    ensurePetEquipment(pet);
    const eff = item.effect || {};
    if (eff.hygiene) pet.stats.hygiene = clampStat(pet.stats.hygiene + eff.hygiene);
    if (eff.happiness) pet.stats.happiness = clampStat(pet.stats.happiness + eff.happiness);
    if (eff.energy) pet.stats.energy = clampStat(pet.stats.energy + eff.energy);
    if (eff.hunger) pet.stats.hunger = clampStat(pet.stats.hunger + eff.hunger);
    if (eff.trainSpeed) pet.raceStats.speed = Math.min(99, pet.raceStats.speed + eff.trainSpeed);
    if (eff.trainStamina) pet.raceStats.stamina = Math.min(99, pet.raceStats.stamina + eff.trainStamina);
    if (eff.trainGrit) pet.raceStats.grit = Math.min(99, pet.raceStats.grit + eff.trainGrit);

    removeItemFromBackpack(gameState, itemId, 1);
    speak(pet, `Powered up! ${item.icon}`, 1.35);
    pushMemory(gameState, `${pet.dna.name} used ${item.label}!`);
    return true;
  }

  return false;
}