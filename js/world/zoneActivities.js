import { speak } from '../core/audio.js';
import { getWeatherPhase } from '../core/clock.js';
import { pushMemory } from '../core/state.js';
import { clampStat } from '../core/utils.js';
import { addItemToBackpack, getItemCount, removeItemFromBackpack } from '../economy/backpack.js';
import { getItemById } from '../economy/itemCatalog.js';
import { ensureCommunity } from '../progression/community.js';
import { awardSkillXp, ensureSkills } from '../progression/skills.js';
import { getNodeModifier } from '../progression/skillTree.js';

export const COOK_RECIPES = [
  {
    id: 'herb_stew',
    name: 'Forager Stew',
    icon: '🍲',
    ingredients: { turnip_crop: 1, forest_herbs: 1 },
    xp: 32
  },
  {
    id: 'grilled_fish',
    name: 'Lake Grill',
    icon: '🐟',
    ingredients: { silver_fish: 1, timber: 1 },
    xp: 34
  },
  {
    id: 'berry_tart',
    name: 'Sunberry Tart',
    icon: '🥧',
    ingredients: { sunberry_crop: 2 },
    xp: 40
  },
  {
    id: 'miners_pie',
    name: 'Miners Pie',
    icon: '🥟',
    ingredients: { turnip_crop: 1, silver_fish: 1, forest_herbs: 1 },
    xp: 48
  }
];

export const APARTMENT_THEMES = [
  { id: 'oak', label: 'Warm Oak', wall: '#f6ead4', floor: '#d9b991', rug: '#e76f51' },
  { id: 'meadow', label: 'Meadow Sage', wall: '#e4f0e2', floor: '#cbb89d', rug: '#52b788' },
  { id: 'sakura', label: 'Sakura Loft', wall: '#fde8ec', floor: '#d8beaa', rug: '#ff758f' },
  { id: 'starlight', label: 'Starlight Cozy', wall: '#2f3d56', floor: '#5c4d42', rug: '#f4d35e' }
];

export function ensureWorldProgress(gameState) {
  if (!gameState.apartment) {
    gameState.apartment = { theme: 'oak', placedDecor: [], restingPetIds: [] };
  }
  if (!Array.isArray(gameState.apartment.placedDecor)) gameState.apartment.placedDecor = [];
  if (!Array.isArray(gameState.apartment.restingPetIds)) gameState.apartment.restingPetIds = [];

  if (!gameState.farm) gameState.farm = { tiles: {}, plots: [] };
  if (!Array.isArray(gameState.farm.plots) || gameState.farm.plots.length < 6) {
    gameState.farm.plots = Array.from({ length: 6 }, (_, i) => ({
      id: i, state: 'empty', crop: null, progress: 0, watered: false
    }));
  }
}

export function gatherInZone(gameState, sceneId, pet, mentorInfo = null) {
  const skills = ensureSkills(gameState);
  const mult = mentorInfo?.xpMult || 1;
  const rareMod = getNodeModifier(gameState, 'rareGather');

  if (sceneId === 'forest') {
    const bonusWood = Math.random() < (skills.foraging.level * 0.04 + getNodeModifier(gameState, 'extraTimber')) ? 2 : 1;
    addItemToBackpack(gameState, 'timber', bonusWood);
    const gotHerb = Math.random() < (0.45 + getNodeModifier(gameState, 'extraHerbs'));
    if (gotHerb) addItemToBackpack(gameState, 'forest_herbs', 1);
    const gotAmber = Math.random() < (0.04 + rareMod);
    if (gotAmber) addItemToBackpack(gameState, 'ancient_amber', 1);

    const xpMult = mult * (1 + getNodeModifier(gameState, 'foragingXp'));
    awardSkillXp(gameState, 'foraging', 22, { multiplier: xpMult });
    if (pet) speak(pet, `Chopped +${bonusWood} Timber! 🪵`, 1.2);
    return {
      ok: true,
      msg: `Gathered +${bonusWood} Timber${gotHerb ? ', +1 Wild Herbs' : ''}${gotAmber ? ', +1 Rare Amber!' : ''}`
    };
  }

  if (sceneId === 'mines') {
    const yieldBoost = skills.mining.level * 0.04 + getNodeModifier(gameState, 'miningYield');
    const stoneQty = Math.random() < yieldBoost ? 2 : 1;
    addItemToBackpack(gameState, 'stone_chunk', stoneQty);
    const gotOre = Math.random() < (0.48 + yieldBoost * 0.5);
    if (gotOre) addItemToBackpack(gameState, 'iron_ore', 1);
    const gotCrystal = Math.random() < (0.08 + getNodeModifier(gameState, 'crystalLuck') * 0.4 + rareMod);
    if (gotCrystal) addItemToBackpack(gameState, 'crystal_shard', 1);

    const xpMult = mult * (1 + getNodeModifier(gameState, 'miningXp'));
    awardSkillXp(gameState, 'mining', 25, { multiplier: xpMult });
    if (pet) speak(pet, gotCrystal ? 'CRYSTAL!! 💎' : 'Clang! Mined ore! ⛏️', gotCrystal ? 1.45 : 1.15);
    return {
      ok: true,
      msg: `Mined +${stoneQty} Stone${gotOre ? ', +1 Iron Ore' : ''}${gotCrystal ? ', +1 Crystal Shard!' : ''}`
    };
  }

  if (sceneId === 'lake') {
    const fishQty = Math.random() < (skills.fishing.level * 0.04 + getNodeModifier(gameState, 'extraFish')) ? 2 : 1;
    addItemToBackpack(gameState, 'silver_fish', fishQty);
    const gotPearl = Math.random() < (0.06 + skills.fishing.level * 0.015 + rareMod);
    if (gotPearl) addItemToBackpack(gameState, 'lake_pearl', 1);

    const xpMult = mult * (1 + getNodeModifier(gameState, 'fishingXp'));
    awardSkillXp(gameState, 'fishing', 24, { multiplier: xpMult });
    if (pet) speak(pet, gotPearl ? 'SHINY PEARL!! 🦪' : `Caught +${fishQty} Trout! 🎣`, 1.3);
    return {
      ok: true,
      msg: `Caught +${fishQty} Silver Trout${gotPearl ? ' + 1 Rare Lake Pearl!' : ''}`
    };
  }

  if (sceneId === 'grove_market') {
    const qty = Math.random() < (0.35 + skills.foraging.level * 0.04) ? 2 : 1;
    addItemToBackpack(gameState, 'sunberry_crop', qty);
    awardSkillXp(gameState, 'foraging', 20, { multiplier: mult * (1 + getNodeModifier(gameState, 'foragingXp')) });
    if (pet) speak(pet, `Picked +${qty} Sunberries! 🫐`, 1.25);
    return { ok: true, msg: `Foraged +${qty} Sunberries!` };
  }

  return { ok: false, msg: 'Nothing to gather here.' };
}

export function farmSlotInteract(gameState, slotIdx, pet, mentorInfo = null) {
  ensureWorldProgress(gameState);
  const plot = gameState.farm.plots[slotIdx];
  if (!plot) return { ok: false, msg: 'Invalid plot.' };
  const mult = mentorInfo?.xpMult || 1;

  if (plot.state === 'empty') {
    const crop = slotIdx % 2 === 0 ? 'turnip_crop' : 'sunberry_crop';
    plot.state = 'growing';
    plot.crop = crop;
    plot.progress = 0;
    plot.watered = getWeatherPhase(gameState.clock) === 'Drizzle';
    awardSkillXp(gameState, 'farming', 8, { multiplier: mult });
    return { ok: true, msg: `Planted ${crop === 'turnip_crop' ? 'Turnip' : 'Sunberry'} in Bed #${slotIdx + 1}!` };
  }

  if (plot.state === 'growing' && !plot.watered) {
    plot.watered = true;
    plot.progress = Math.min(100, plot.progress + 20);
    if (plot.progress >= 100) plot.state = 'ready';
    awardSkillXp(gameState, 'farming', 10, { multiplier: mult });
    return { ok: true, msg: `Watered Bed #${slotIdx + 1}! 💧` };
  }

  if (plot.state === 'ready') {
    const skills = ensureSkills(gameState);
    const doubleChance = skills.farming.level * 0.04 + getNodeModifier(gameState, 'doubleCrop');
    const qty = Math.random() < doubleChance ? 2 : 1;
    const cropId = plot.crop || 'turnip_crop';
    addItemToBackpack(gameState, cropId, qty);
    plot.state = 'empty';
    plot.crop = null;
    plot.progress = 0;
    plot.watered = false;

    const xpMult = mult * (1 + getNodeModifier(gameState, 'farmingXp'));
    awardSkillXp(gameState, 'farming', 28, { multiplier: xpMult });
    if (pet) speak(pet, `Harvested +${qty}! 🌱`, 1.3);
    const item = getItemById(cropId);
    return { ok: true, msg: `Harvested +${qty} ${item?.label || cropId}!` };
  }

  return { ok: true, msg: `Bed #${slotIdx + 1} is watered & growing (${Math.round(plot.progress)}%)...` };
}

export function tickFarmPlots(dt, gameState) {
  ensureWorldProgress(gameState);
  const isRain = getWeatherPhase(gameState.clock) === 'Drizzle';
  const speedMult = 1 + getNodeModifier(gameState, 'farmSpeed');
  let changed = false;

  for (const plot of gameState.farm.plots) {
    if (plot.state !== 'growing') continue;
    if (isRain && !plot.watered) {
      plot.watered = true;
      changed = true;
    }
    const rate = (plot.watered ? 6.5 : 2.0) * speedMult;
    plot.progress = Math.min(100, plot.progress + dt * rate);
    if (plot.progress >= 100) {
      plot.state = 'ready';
      changed = true;
    }
  }
  return changed;
}

export function cookRecipe(gameState, recipeId, pet, mentorInfo = null) {
  const rec = COOK_RECIPES.find((r) => r.id === recipeId);
  if (!rec) return { ok: false, msg: 'Unknown recipe.' };

  for (const [itemId, need] of Object.entries(rec.ingredients)) {
    if (getItemCount(gameState, itemId) < need) {
      const it = getItemById(itemId);
      return { ok: false, msg: `Need ${need}x ${it?.name || itemId} in Backpack.` };
    }
  }
  for (const [itemId, need] of Object.entries(rec.ingredients)) {
    removeItemFromBackpack(gameState, itemId, need);
  }

  const skills = ensureSkills(gameState);
  const com = ensureCommunity(gameState);
  const kitchenBonus = com.projects.kitchen_hearth?.completed ? 0.15 : 0;
  const doubleChance = skills.cooking.level * 0.04 + getNodeModifier(gameState, 'doubleCook') + kitchenBonus;
  const qty = Math.random() < doubleChance ? 2 : 1;
  addItemToBackpack(gameState, rec.id, qty);

  const xpMult = (mentorInfo?.xpMult || 1) * (1 + getNodeModifier(gameState, 'cookingXp'));
  awardSkillXp(gameState, 'cooking', rec.xp, { multiplier: xpMult });
  if (pet) speak(pet, `Cooked ${qty}x ${rec.name}! 🍳`, 1.35);
  pushMemory(gameState, `Cooked ${qty}x ${rec.icon} ${rec.name} in the Town Kitchen.`);
  return { ok: true, msg: `Cooked ${qty}x ${rec.icon} ${rec.name} into Backpack!` };
}

export function runTownJob(gameState, sceneId, pet, mentorInfo = null) {
  const map = {
    forest: { title: 'Trail Clearing Duty', skill: 'foraging', coins: 18, xp: 24 },
    mines: { title: 'Lantern Ore Delivery', skill: 'mining', coins: 22, xp: 26 },
    lake: { title: 'Dock Restock Shift', skill: 'fishing', coins: 19, xp: 24 },
    kitchen: { title: 'Town Lunch Rush', skill: 'cooking', coins: 22, xp: 28 },
    farm_valley: { title: 'Irrigation Duty', skill: 'farming', coins: 18, xp: 24 },
    apartments: { title: 'Hallway Caretaker', skill: 'farming', coins: 15, xp: 18 },
    plaza_town: { title: 'Lantern Lighter Duty', skill: 'foraging', coins: 16, xp: 18 }
  };
  const job = map[sceneId] || map.plaza_town;
  if (pet && pet.stats.energy < 14) {
    speak(pet, 'Need a quick nap first...', 0.8);
    return { ok: false, msg: 'Selected pet needs at least 14% Energy for Town Duty.' };
  }

  const coinBonus = 1 + getNodeModifier(gameState, 'townJobCoins');
  const pay = Math.round(job.coins * coinBonus);
  gameState.coins += pay;
  if (pet) {
    pet.stats.energy = clampStat(pet.stats.energy - 10);
    pet.stats.hunger = clampStat(pet.stats.hunger - 6);
    speak(pet, `${job.title} done! +${pay}c`, 1.25);
  }
  awardSkillXp(gameState, job.skill, job.xp, { multiplier: mentorInfo?.xpMult || 1 });
  pushMemory(gameState, `Completed Town Job [${job.title}] (+${pay}c).`);
  return { ok: true, msg: `Completed ${job.title}! Earned +${pay}c & +${job.xp} ${job.skill} XP.` };
}

export function togglePetApartmentRest(gameState, pet) {
  ensureWorldProgress(gameState);
  if (!pet) return { ok: false, msg: 'Select a pet first.' };
  const list = gameState.apartment.restingPetIds;
  const idx = list.indexOf(pet.id);
  if (idx >= 0) {
    list.splice(idx, 1);
    pet.runtime.state = 'WANDERING';
    pet.runtime.stateTimer = 2;
    speak(pet, 'All rested! ☀️', 1.25);
    return { ok: true, msg: `${pet.dna.name} woke up and headed out.` };
  }
  list.push(pet.id);
  pet.runtime.state = 'APARTMENT_REST';
  pet.runtime.x = 1120;
  pet.runtime.y = 610;
  speak(pet, 'Cozy bedroom nap... 🛏️', 0.85);
  return { ok: true, msg: `${pet.dna.name} tucked into your Personal Bedroom.` };
}

export function setApartmentTheme(gameState, themeId) {
  ensureWorldProgress(gameState);
  if (!APARTMENT_THEMES.some((t) => t.id === themeId)) return false;
  gameState.apartment.theme = themeId;
  return true;
}

export function placeDecorInApartment(gameState, itemId) {
  ensureWorldProgress(gameState);
  const item = getItemById(itemId);
  if (!item || item.category !== 'decor') return { ok: false, msg: 'Not a room decor item.' };
  if (gameState.apartment.placedDecor.includes(itemId)) {
    return { ok: false, msg: `${item.name} is already placed in your room!` };
  }
  if (getItemCount(gameState, itemId) <= 0) {
    return { ok: false, msg: `Buy ${item.name} in 🛒 Market first!` };
  }
  removeItemFromBackpack(gameState, itemId, 1);
  gameState.apartment.placedDecor.push(itemId);
  pushMemory(gameState, `Decorated Personal Bedroom with ${item.label}!`);
  return { ok: true, msg: `Placed ${item.label} in your Personal Bedroom!` };
}

export function tickApartmentRest(dt, gameState) {
  ensureWorldProgress(gameState);
  const com = ensureCommunity(gameState);
  const loftMult = com.projects.apartment_lofts?.completed ? 1.25 : 1.0;
  const hasLamp = gameState.apartment.placedDecor.includes('star_lamp') ? 1.2 : 1.0;
  const hasBed = gameState.apartment.placedDecor.includes('plush_bed');

  for (const petId of gameState.apartment.restingPetIds) {
    const pet = gameState.pets.find((p) => p.id === petId);
    if (!pet) continue;
    pet.runtime.state = 'APARTMENT_REST';
    pet.stats.energy = clampStat(pet.stats.energy + dt * 7.5 * loftMult * hasLamp);
    if (hasBed) pet.stats.happiness = clampStat(pet.stats.happiness + dt * 1.4);
  }
}