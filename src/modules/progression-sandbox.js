// src/modules/progression-sandbox.js

export const TOOL_TIERS = [
  { name: "Wood",    power: 1, energyCost: 6, critChance: 0.12, cost: null },
  { name: "Copper",  power: 2, energyCost: 5, critChance: 0.20, cost: { coins: 80,  wood: 8,  copperOre: 5 } },
  { name: "Iron",    power: 3, energyCost: 4, critChance: 0.28, cost: { coins: 180, wood: 12, ironOre: 6 } },
  { name: "Crystal", power: 5, energyCost: 3, critChance: 0.38, cost: { coins: 360, crystal: 8, ironOre: 8 } },
];

export const FOODS = {
  berry:    { name: "Wild Berry",      hunger: 20, energy: 14, happiness: 6,  sell: 8,  trait: "energetic" },
  sandwich: { name: "Harbor Club",     hunger: 44, energy: 32, happiness: 14, craft: { berry: 1, herb: 1 }, sell: 26, trait: "social" },
  chowder:  { name: "Coastal Chowder", hunger: 78, energy: 58, happiness: 24, craft: { fish: 1, herb: 2 },  sell: 52, trait: "sturdy" },
};

export const PIP_ROLES = {
  forager:     { id: "forager",     name: "Forager Nose",    icon: "🐾", desc: "Sniffs out glowing dig spots on the island & +25% bonus forage drop." },
  cheerleader: { id: "cheerleader", name: "Cheerleader",     icon: "✨", desc: "When Pip Happiness ≥ 70: -2 Energy cost on gathering & +10% crit." },
  collector:   { id: "collector",   name: "Salvage Magnet",  icon: "🧲", desc: "Wide loot pickup radius & +20% coins from fishing & dig finds." },
};

export const PIP_DIET_TRAITS = {
  energetic: { id: "energetic", name: "Energetic", icon: "⚡", food: "berry",    desc: "+14% island walking speed (from Wild Berries)." },
  social:    { id: "social",    name: "Social",    icon: "💬", food: "sandwich", desc: "+25% bonding & villager friendship gains (from Harbor Clubs)." },
  sturdy:    { id: "sturdy",    name: "Sturdy",    icon: "🛡️", food: "chowder",  desc: "-30% Pip hunger decay & +10 bonus sleep energy (from Chowder)." },
};

export const WORKSHOP_RECIPES = [
  {
    id: "angler_reel", name: "Copper Angler Reel", icon: "🎣", kind: "permanent",
    cost: { coins: 70, wood: 6, copperOre: 4 },
    desc: "Wider green catch zone on Harbor Pier & higher rare fish odds.",
  },
  {
    id: "comfy_bed", name: "Driftwood Canopy Bed", icon: "🛏️", kind: "permanent",
    cost: { coins: 95, wood: 12, stone: 6 },
    desc: "Sleeping at your Cottage grants Well-Rested (+20 bonus Energy).",
  },
  {
    id: "eco_sprinkler", name: "Brass Eco-Sprinkler", icon: "💦", kind: "permanent",
    cost: { coins: 120, copperOre: 6, ironOre: 3 },
    desc: "Auto-waters Eco-Farm plots daily & boosts herb/berry forage yield.",
  },
  {
    id: "harbor_lanterns", name: "Harbor Pier Lanterns", icon: "🏮", kind: "permanent",
    cost: { coins: 110, wood: 8, crystal: 2 },
    desc: "Lights up Dusk/Night gathering (-2 Energy cost after sunset & night fish bonus).",
  },
  {
    id: "sea_charm", name: "Sea-Glass Charm", icon: "🔮", kind: "permanent",
    cost: { coins: 160, ironOre: 4, crystal: 5 },
    desc: "+10% global gathering crit chance & lucky bonus coins on rare finds.",
  },
  {
    id: "smoked_chowder", name: "Smokehouse Batch (x2 Chowder)", icon: "🍲", kind: "consumable",
    cost: { wood: 3, fish: 1, herb: 1 },
    grant: { chowder: 2 },
    desc: "Slow-smoke 1 Fish + 1 Herb over island timber into 2 Coastal Chowders.",
  },
];

export const FISH_CATCHES = [
  { id: "sardine",  name: "Harbor Sardine",  icon: "🐟", periods: ["Morning", "Afternoon", "Evening", "Night"], fishYield: 1, coins: 10, xp: 10, weight: 40 },
  { id: "snapper",  name: "Coral Snapper",   icon: "🐠", periods: ["Morning", "Afternoon"],                     fishYield: 2, coins: 18, xp: 16, weight: 28 },
  { id: "mackerel", name: "Silver Mackerel", icon: "🐟", periods: ["Afternoon", "Evening"],                     fishYield: 2, coins: 22, xp: 18, weight: 24 },
  { id: "squid",    name: "Moonlit Squid",   icon: "🦑", periods: ["Evening", "Night"],                         fishYield: 3, coins: 34, xp: 26, weight: 18 },
  { id: "rain_eel", name: "Stormfin Eel",    icon: "⚡", periods: ["Morning", "Afternoon", "Evening", "Night"], weather: "Rainy", fishYield: 3, coins: 42, xp: 30, weight: 22 },
  { id: "salvage",  name: "Harbor Salvage",  icon: "🪵", periods: ["Morning", "Afternoon", "Evening", "Night"], fishYield: 0, bonusItem: "wood", bonusQty: 4, coins: 24, xp: 14, weight: 14 },
  { id: "relic",    name: "Sea-Glass Shard", icon: "💎", periods: ["Evening", "Night"],                         fishYield: 1, bonusItem: "crystal", bonusQty: 1, coins: 40, xp: 28, weight: 8 },
];

export function rollFishCatch({ period = "Afternoon", weather = "Sunny", perfect = false, hasReel = false, hasLanterns = false } = {}) {
  const pool = FISH_CATCHES.filter((c) => (!c.weather || c.weather === weather) && c.periods.includes(period));
  const weighted = pool.map((c) => {
    let w = c.weight;
    if ((perfect || hasReel) && c.coins >= 22) w *= 1.55;
    if (hasLanterns && (period === "Evening" || period === "Night") && c.coins >= 30) w *= 1.4;
    return { item: c, w };
  });
  const total = weighted.reduce((a, b) => a + b.w, 0);
  let r = Math.random() * total;
  for (const entry of weighted) {
    r -= entry.w;
    if (r <= 0) return entry.item;
  }
  return pool[0] || FISH_CATCHES[0];
}
