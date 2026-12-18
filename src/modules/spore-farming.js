// src/modules/spore-farming.js
export const ECO_SPECIES = {
  clover_crop: { id: "clover_crop", name: "Sun Clover",      role: "flora",     tier: 1, icon: "🌱", cost: 12, yields: { herb: 2 }, moisture: 10, fertility: 8 },
  berry_vine:  { id: "berry_vine",  name: "Dew Berry Vine",  role: "flora",     tier: 1, icon: "🍓", cost: 18, yields: { berry: 3 }, moisture: 14, fertility: 6 },
  grain_patch: { id: "grain_patch", name: "Golden Grain",    role: "flora",     tier: 2, icon: "🌾", cost: 30, yields: { herb: 2, berry: 2 }, moisture: 18, fertility: 12 },
  star_orchid: { id: "star_orchid", name: "Starlight Orchid",role: "flora",     tier: 3, icon: "🌸", cost: 55, yields: { crystal: 1, herb: 3 }, moisture: 16, fertility: 16 },
  honey_bee:   { id: "honey_bee",   name: "Island Bees",     role: "herbivore", tier: 1, icon: "🐝", cost: 22, mutationBonus: 0.14, fertility: 12 },
  moss_beetle: { id: "moss_beetle", name: "Compost Beetle",  role: "herbivore", tier: 2, icon: "🪲", cost: 34, mutationBonus: 0.2,  fertility: 18 },
  pond_frog:   { id: "pond_frog",   name: "Pond Frog",       role: "guardian",  tier: 1, icon: "🐸", cost: 28, moisture: 20, mutationBonus: 0.12 },
  owl_roost:   { id: "owl_roost",   name: "Canopy Owl",      role: "guardian",  tier: 2, icon: "🦉", cost: 48, moisture: 10, fertility: 15, mutationBonus: 0.25 },
};

export function createDefaultSporeFarm() {
  return {
    moisture: 45, fertility: 48,
    slots: Array.from({ length: 9 }, (_, id) => ({ id, species: id === 0 ? "clover_crop" : null, growth: id === 0 ? 70 : 0, mutated: false })),
  };
}

export class SporeFarmEngine {
  static evaluateEcosystem(farm) {
    const counts = { flora: 0, herbivore: 0, guardian: 0 }, unique = new Set();
    let mutChance = 0.08;
    for (const s of farm.slots) {
      if (!s.species) continue;
      const sp = ECO_SPECIES[s.species]; if (!sp) continue;
      counts[sp.role] += 1; unique.add(sp.id);
      if (sp.mutationBonus) mutChance += sp.mutationBonus;
    }
    const ok1 = farm.moisture >= 40 && farm.fertility >= 40;
    const ok2 = farm.moisture >= 58 && farm.fertility >= 58 && farm.moisture <= 92;
    const ok3 = farm.moisture >= 70 && farm.fertility >= 72 && farm.moisture <= 90;
    let tScore = 0;
    if (ok1 && counts.flora >= 2) tScore = 1;
    if (tScore === 1 && ok2 && counts.flora >= 3 && counts.herbivore >= 1 && unique.size >= 3) tScore = 2;
    if (tScore === 2 && ok3 && counts.flora >= 3 && counts.herbivore >= 2 && counts.guardian >= 1 && unique.size >= 5) tScore = 3;
    return { tScore, counts, uniqueCount: unique.size, balanced: counts.flora >= counts.herbivore, mutChance: Math.min(0.75, mutChance) };
  }
  static terraform(farm, tool) {
    if (tool === "water") { farm.moisture = Math.min(100, farm.moisture + 14); farm.fertility = Math.max(10, farm.fertility - 2); }
    if (tool === "compost") farm.fertility = Math.min(100, farm.fertility + 14);
    if (tool === "sunlamp") { farm.moisture = Math.max(15, farm.moisture - 10); farm.fertility = Math.min(100, farm.fertility + 8); }
  }
  static tickDay(farm, weather) {
    const eco = this.evaluateEcosystem(farm);
    if (weather === "Rainy") farm.moisture = Math.min(100, farm.moisture + 12);
    else if (weather === "Sunny") farm.moisture = Math.max(20, farm.moisture - 6);
    const step = (eco.balanced ? 38 : 18) + eco.tScore * 16;
    for (const s of farm.slots) {
      const sp = s.species ? ECO_SPECIES[s.species] : null;
      if (sp?.role === "flora") {
        s.growth = Math.min(100, s.growth + step);
        if (s.growth >= 100 && !s.mutated && Math.random() < eco.mutChance) s.mutated = true;
      }
    }
    return eco;
  }
  static harvestSlot(farm, slotId, inventory) {
    const slot = farm.slots[slotId], sp = slot?.species ? ECO_SPECIES[slot.species] : null;
    if (!sp) return { ok: false, msg: "Empty biome slot." };
    if (sp.role !== "flora") return { ok: false, msg: `${sp.name} stabilizes the food web passively!` };
    if (slot.growth < 100) return { ok: false, msg: `${sp.name} is still growing (${slot.growth}%).` };
    const eco = this.evaluateEcosystem(farm), mult = (slot.mutated ? 2 : 1) + (eco.tScore >= 3 ? 1 : 0), gained = [];
    for (const [k, qty] of Object.entries(sp.yields)) { const tot = qty * mult; inventory[k] = (inventory[k] || 0) + tot; gained.push(`+${tot} ${k}`); }
    if (slot.mutated) { inventory.crystal = (inventory.crystal || 0) + 1; gained.push("+1 Star Mutation Crystal!"); }
    slot.growth = 15; slot.mutated = false;
    return { ok: true, msg: `Harvested ${sp.name}: ${gained.join(", ")}` };
  }
}
