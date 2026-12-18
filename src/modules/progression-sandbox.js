// src/modules/progression-sandbox.js
export const TOOL_TIERS = [
  { name: "Wood", power: 1, energyCost: 6, critChance: 0.12, cost: null },
  { name: "Copper", power: 2, energyCost: 5, critChance: 0.2, cost: { coins: 80, wood: 8, copperOre: 5 } },
  { name: "Iron", power: 3, energyCost: 4, critChance: 0.28, cost: { coins: 180, wood: 12, ironOre: 6 } },
  { name: "Crystal", power: 5, energyCost: 3, critChance: 0.38, cost: { coins: 360, crystal: 8, ironOre: 8 } },
];
export const FOODS = {
  berry:    { name: "Wild Berry", hunger: 20, energy: 14, happiness: 6, sell: 8 },
  sandwich: { name: "Harbor Club", hunger: 44, energy: 32, happiness: 14, craft: { berry: 1, herb: 1 }, sell: 26 },
  chowder:  { name: "Coastal Chowder", hunger: 78, energy: 58, happiness: 24, craft: { fish: 1, herb: 2 }, sell: 52 },
};
