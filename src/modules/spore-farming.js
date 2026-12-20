// src/modules/spore-farming.js

export const HEIRLOOM_META = {
  sunPepper:   { id: "sunPepper",   name: "Sun-Pepper",      icon: "🌶️", sell: 38, desc: "Fiery coastal spice prized by the Seaside Bistro." },
  moonBerry:   { id: "moonBerry",   name: "Moonberry",       icon: "🫐", sell: 42, desc: "Sweet nocturnal berry used in Derby Super-Feed." },
  goldenGrain: { id: "goldenGrain", name: "Golden Grain",    icon: "🌾", sell: 48, desc: "Sun-cured grain packed with stamina." },
  starTruffle: { id: "starTruffle", name: "Starlight Truffle", icon: "🍄", sell: 75, desc: "Rare island delicacy worth big Bistro Rep & coins." },
  derbyFeed:   { id: "derbyFeed",   name: "Derby Super-Feed", icon: "🐎", sell: 35, desc: "Pre-race nutrient mix for Suncrest Downs." },
};

export const ECO_SPECIES = {
  clover_crop: { id: "clover_crop", name: "Sun Clover",       role: "flora",     tier: 1, icon: "🌱", cost: 12, yields: { herb: 2 },           heirloom: "sunPepper",   moisture: 10, fertility: 8 },
  berry_vine:  { id: "berry_vine",  name: "Dew Berry Vine",   role: "flora",     tier: 1, icon: "🍓", cost: 18, yields: { berry: 3 },          heirloom: "moonBerry",   moisture: 14, fertility: 6 },
  grain_patch: { id: "grain_patch", name: "Golden Grain",     role: "flora",     tier: 2, icon: "🌾", cost: 30, yields: { herb: 2, berry: 2 }, heirloom: "goldenGrain", moisture: 18, fertility: 12 },
  star_orchid: { id: "star_orchid", name: "Starlight Orchid", role: "flora",     tier: 3, icon: "🌸", cost: 55, yields: { crystal: 1, herb: 3 }, heirloom: "starTruffle", moisture: 16, fertility: 16 },
  honey_bee:   { id: "honey_bee",   name: "Island Bees",      role: "herbivore", tier: 1, icon: "🐝", cost: 22, mutationBonus: 0.16, fertility: 12 },
  moss_beetle: { id: "moss_beetle", name: "Compost Beetle",   role: "herbivore", tier: 2, icon: "🪲", cost: 34, mutationBonus: 0.22, fertility: 18 },
  pond_frog:   { id: "pond_frog",   name: "Pond Frog",        role: "guardian",  tier: 1, icon: "🐸", cost: 28, moisture: 20, mutationBonus: 0.12 },
  owl_roost:   { id: "owl_roost",   name: "Canopy Owl",       role: "guardian",  tier: 2, icon: "🦉", cost: 48, moisture: 10, fertility: 15, mutationBonus: 0.25 },
};

export const FARM_CRAFT_RECIPES = [
  {
    id: "derby_feed", name: "Mix Derby Super-Feed (x2)", icon: "🐎",
    cost: { berry: 2, herb: 1 },
    desc: "Blend farm berries & herbs into 2 Derby Super-Feed packs (+Speed/Stamina in Derby).",
  },
  {
    id: "gourmet_crate", name: "Ship Bistro Gourmet Crate", icon: "📦",
    heirloomAny: true,
    desc: "Pack any 1 Heirloom crop for Seaside Bistro: +🪙55, +1 Chowder, +12 Bistro Rep.",
  },
  {
    id: "organic_compost", name: "Brew Organic Compost", icon: "🪴",
    cost: { wood: 2, herb: 1 },
    desc: "Convert timber & herbs directly into +22% Eco-Farm soil fertility.",
  },
];

export function createDefaultSporeFarm() {
  return {
    moisture: 48,
    fertility: 50,
    windbreak: false,
    harvestCount: 0,
    lastWeatherNote: "Clear coastal skies.",
    slots: Array.from({ length: 9 }, (_, id) => ({
      id,
      species: id === 0 ? "clover_crop" : null,
      growth: id === 0 ? 75 : 0,
      mutated: false,
    })),
  };
}

export class SporeFarmEngine {
  static evaluateEcosystem(farm) {
    const counts = { flora: 0, herbivore: 0, guardian: 0 }, unique = new Set();
    let mutChance = 0.10;
    for (const s of farm.slots) {
      if (!s.species) continue;
      const sp = ECO_SPECIES[s.species];
      if (!sp) continue;
      counts[sp.role] += 1;
      unique.add(sp.id);
      if (sp.mutationBonus) mutChance += sp.mutationBonus;
    }
    const ok1 = farm.moisture >= 40 && farm.fertility >= 40;
    const ok2 = farm.moisture >= 58 && farm.fertility >= 58 && farm.moisture <= 92;
    const ok3 = farm.moisture >= 70 && farm.fertility >= 72 && farm.moisture <= 90;
    let tScore = 0;
    if (ok1 && counts.flora >= 2) tScore = 1;
    if (tScore === 1 && ok2 && counts.flora >= 3 && counts.herbivore >= 1 && unique.size >= 3) tScore = 2;
    if (tScore === 2 && ok3 && counts.flora >= 3 && counts.herbivore >= 2 && counts.guardian >= 1 && unique.size >= 5) tScore = 3;
    const pollinatorSynergy = tScore >= 2 && counts.herbivore >= 1;
    return {
      tScore,
      counts,
      uniqueCount: unique.size,
      balanced: counts.flora >= counts.herbivore,
      pollinatorSynergy,
      mutChance: Math.min(0.82, mutChance + (farm.windbreak ? 0.08 : 0)),
    };
  }

  static terraform(farm, tool) {
    if (tool === "water") {
      farm.moisture = Math.min(100, farm.moisture + 14);
      farm.fertility = Math.max(10, farm.fertility - 2);
    } else if (tool === "compost") {
      farm.fertility = Math.min(100, farm.fertility + 14);
    } else if (tool === "sunlamp") {
      farm.moisture = Math.max(15, farm.moisture - 10);
      farm.fertility = Math.min(100, farm.fertility + 8);
    }
  }

  static buildWindbreak(farm, state) {
    if (farm.windbreak) return { ok: false, msg: "Timber Windbreak already built!" };
    const creative = state.mode === "creative";
    if (!creative && ((state.inventory.wood || 0) < 10 || state.coins < 40)) {
      return { ok: false, msg: "Need 10 Wood and 🪙40 to build Timber Windbreak." };
    }
    if (!creative) {
      state.inventory.wood -= 10;
      state.coins -= 40;
    }
    farm.windbreak = true;
    return { ok: true, msg: "Built Timber Windbreak! Crops shielded from storms +8% Heirloom chance." };
  }

  static craftFarmGood(recipeId, state) {
    const inv = state.inventory;
    if (recipeId === "derby_feed") {
      if (state.mode !== "creative" && ((inv.berry || 0) < 2 || (inv.herb || 0) < 1)) {
        return { ok: false, msg: "Need 2 Berry and 1 Herb." };
      }
      if (state.mode !== "creative") { inv.berry -= 2; inv.herb -= 1; }
      inv.derbyFeed = (inv.derbyFeed || 0) + 2;
      return { ok: true, msg: "Mixed +2 🐎 Derby Super-Feed!" };
    }
    if (recipeId === "gourmet_crate") {
      const heirlooms = ["sunPepper", "moonBerry", "goldenGrain", "starTruffle"];
      const picked = heirlooms.find((k) => (inv[k] || 0) > 0);
      if (!picked) return { ok: false, msg: "Harvest a ✨ Mutated Heirloom crop first!" };
      inv[picked] -= 1;
      state.coins += 55;
      inv.chowder = (inv.chowder || 0) + 1;
      if (state.bistro) state.bistro.rep = (state.bistro.rep || 0) + 12;
      const meta = HEIRLOOM_META[picked];
      return { ok: true, msg: `Shipped ${meta.icon} ${meta.name} Crate! (+🪙55, +1 Chowder, +12 Bistro Rep)` };
    }
    if (recipeId === "organic_compost") {
      if (state.mode !== "creative" && ((inv.wood || 0) < 2 || (inv.herb || 0) < 1)) {
        return { ok: false, msg: "Need 2 Wood and 1 Herb." };
      }
      if (state.mode !== "creative") { inv.wood -= 2; inv.herb -= 1; }
      state.sporeFarm.fertility = Math.min(100, (state.sporeFarm.fertility || 50) + 22);
      return { ok: true, msg: "Spread Organic Compost! (+22% Soil Fertility)" };
    }
    return { ok: false, msg: "Unknown farm recipe." };
  }

  static tickDay(farm, weather, opts = {}) {
    const hasSprinkler = Boolean(opts.hasSprinkler);
    let weatherGrowthMod = 0;
    let extraMut = 0;
    let note = "";

    if (weather === "Rainy") {
      farm.moisture = Math.min(100, farm.moisture + 14);
      if (farm.windbreak) {
        weatherGrowthMod += 10;
        note = "Rainy: Windbreak shielded soil (+10% growth)!";
      } else {
        farm.fertility = Math.max(15, farm.fertility - 5);
        note = "Rainy: Heavy runoff (-5% fertility; build Windbreak to protect).";
      }
    } else if (weather === "Breezy") {
      if (farm.windbreak) {
        farm.moisture = Math.max(25, farm.moisture - 4);
        extraMut += 0.10;
        note = "Breezy: Windbreak channeled cross-pollination (+10% Heirloom odds)!";
      } else {
        farm.moisture = Math.max(18, farm.moisture - 12);
        weatherGrowthMod -= 10;
        note = "Breezy: Dry salt gusts (-12% moisture, -10% growth).";
      }
    } else if (weather === "Starfall") {
      extraMut += 0.22;
      weatherGrowthMod += 8;
      note = "Starfall: Cosmic dew surged Heirloom mutation odds (+22%)!";
    } else {
      farm.moisture = Math.max(20, farm.moisture - 6);
      weatherGrowthMod += 6;
      note = "Sunny: Bright sun boosted photosynthesis (+6% growth).";
    }

    if (hasSprinkler) {
      if (farm.moisture < 72) farm.moisture = Math.min(78, farm.moisture + 15);
      else if (farm.moisture > 86) farm.moisture = Math.max(78, farm.moisture - 6);
      farm.fertility = Math.min(100, farm.fertility + 4);
      note += " 💦 Sprinkler balanced soil.";
    }

    farm.lastWeatherNote = note;
    const eco = this.evaluateEcosystem(farm);
    const step = Math.max(12, (eco.balanced ? 38 : 18) + eco.tScore * 16 + weatherGrowthMod);
    const effMut = Math.min(0.92, eco.mutChance + extraMut);

    for (const s of farm.slots) {
      const sp = s.species ? ECO_SPECIES[s.species] : null;
      if (sp?.role === "flora") {
        s.growth = Math.min(100, s.growth + step);
        if (s.growth >= 100 && !s.mutated && Math.random() < effMut) s.mutated = true;
      }
    }
    return eco;
  }

  static harvestSlot(farm, slotId, inventory) {
    const slot = farm.slots[slotId], sp = slot?.species ? ECO_SPECIES[slot.species] : null;
    if (!sp) return { ok: false, msg: "Empty biome slot." };
    if (sp.role !== "flora") return { ok: false, msg: `${sp.name} stabilizes the food web passively!` };
    if (slot.growth < 100) return { ok: false, msg: `${sp.name} is still growing (${slot.growth}%).` };

    const eco = this.evaluateEcosystem(farm);
    const mult = (slot.mutated ? 2 : 1) + (eco.tScore >= 3 ? 1 : 0);
    const gained = [];
    for (const [k, qty] of Object.entries(sp.yields)) {
      const tot = qty * mult;
      inventory[k] = (inventory[k] || 0) + tot;
      gained.push(`+${tot} ${k}`);
    }
    if (slot.mutated) {
      if (sp.heirloom) {
        inventory[sp.heirloom] = (inventory[sp.heirloom] || 0) + 1;
        const hm = HEIRLOOM_META[sp.heirloom];
        gained.push(`+1 ${hm ? hm.icon + " " + hm.name : sp.heirloom}`);
      }
      if (eco.tScore >= 2 || sp.tier >= 3) {
        inventory.crystal = (inventory.crystal || 0) + 1;
        gained.push("+1 💎 Crystal");
      }
    }
    farm.harvestCount = (farm.harvestCount || 0) + 1;
    slot.growth = 15;
    slot.mutated = false;
    return { ok: true, msg: `Harvested ${sp.name}: ${gained.join(", ")}` };
  }
}
