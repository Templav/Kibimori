// src/modules/locals-economy.js

export const COMMODITIES = {
  wood:      { name: "Island Timber",    base: 9,  icon: "🪵", cat: "material" },
  stone:     { name: "Granite Stone",    base: 11, icon: "🪨", cat: "material" },
  berry:     { name: "Wild Berry",       base: 8,  icon: "🍓", cat: "food" },
  herb:      { name: "Meadow Herb",      base: 12, icon: "🌿", cat: "food" },
  fish:      { name: "Harbor Snapper",   base: 18, icon: "🐟", cat: "food" },
  copperOre: { name: "Copper Ore",       base: 19, icon: "🟠", cat: "ore" },
  ironOre:   { name: "Iron Ore",         base: 28, icon: "⛓️", cat: "ore" },
  crystal:   { name: "Star Crystal",     base: 52, icon: "💎", cat: "ore" },
  sandwich:  { name: "Harbor Club",      base: 26, icon: "🥪", cat: "cooked" },
  chowder:   { name: "Coastal Chowder",  base: 54, icon: "🍲", cat: "cooked" },
};

export const TRADE_DESTINATIONS = [
  { id: "port_brine", name: "Port Brine",       gold: 22, culture: 3, science: 1, reqTech: "sailing",   desc: "Craft & Music Cove (+22 Gold, +3 Culture/day)" },
  { id: "highridge",  name: "Highridge Quarry", gold: 26, science: 4, production: 2, reqTech: "currency", desc: "Seeks Copper & Crystal (+26 Gold, +4 Science/day)" },
  { id: "coral_bay",  name: "Coral Bay Wharf",  gold: 34, food: 3,    culture: 2, reqTech: "astronomy", desc: "Coastal Exchange (+34 Gold, +3 Food/day)" },
];

export const CARGO_CONTRACTS_POOL = [
  { id: "c_timber_chowder", title: "Port Brine Winter Provisions",  req: { wood: 8, chowder: 2 },     rewardCoins: 185, eraScore: 3, bonus: { ironOre: 2 },     desc: "Urgent timber & hot chowder shipment." },
  { id: "c_copper_fish",    title: "Highridge Smelter Supply",      req: { copperOre: 4, fish: 3 },   rewardCoins: 175, eraScore: 3, bonus: { crystal: 1 },     desc: "Ore ingots and dockside rations for miners." },
  { id: "c_herb_sandwich",  title: "Coral Bay Regatta Catering",    req: { herb: 5, sandwich: 3 },    rewardCoins: 165, eraScore: 3, bonus: { derbyFeed: 2 },   desc: "Fresh picnic hampers for visiting crews." },
  { id: "c_stone_berry",    title: "Lighthouse Masonry Order",      req: { stone: 6, berry: 6 },      rewardCoins: 155, eraScore: 3, bonus: { copperOre: 3 },   desc: "Cut granite blocks and crew preserves." },
  { id: "c_crystal_feast",  title: "Mainland Observatory Charter",  req: { crystal: 2, chowder: 2 },  rewardCoins: 245, eraScore: 4, bonus: { starTruffle: 1 }, desc: "Optics crystal and Suncrest culinary showcase." },
];

export const BARGE_DEALS_POOL = [
  { id: "b_heirloom", name: "Exotic Heirloom Crate",    icon: "🌶️", cost: 85,  grant: { sunPepper: 1, moonBerry: 1 }, desc: "Rare offshore crops for Bistro Crates or Derby." },
  { id: "b_alloys",   name: "Smuggled Iron & Crystal",  icon: "💎", cost: 95,  grant: { ironOre: 3, crystal: 2 },     desc: "Hard-to-find metals for Tier 3–4 tools & Workshop." },
  { id: "b_paddock",  name: "Champion's Paddock Pack",  icon: "🐎", cost: 65,  grant: { derbyFeed: 3, chowder: 1 },   desc: "High-grade Derby Super-Feed & fresh chowder." },
  { id: "b_tokens",   name: "Velvet Chip Exchange",     icon: "🎟️", cost: 80,  tokens: 30,                             desc: "Trade 🪙80 directly for +30 Velvet Casino Tokens." },
  { id: "b_timber",   name: "Seasoned Timber & Stone",  icon: "🪵", cost: 55,  grant: { wood: 10, stone: 8 },         desc: "Bulk building stock for Districts & Windbreaks." },
];

export const LOCALS_CATALOG = [
  {
    id: "clara", name: "Mayor Clara", role: "Island Mayor", favGift: "herb",
    avatar: { skinTone: "#f5cba7", hairStyle: "bob", hairColor: "#473123", outfit: "blazer", outfitPrimary: "#23354f", outfitAccent: "#e5a93b", bottoms: "slacks", bottomsColor: "#1e293b", footwear: "loafers", hat: "crown", eyewear: "round", backpack: "none" },
    schedule: { morning: { x: 1210, y: 585 }, afternoon: { x: 1320, y: 740 }, evening: { x: 1190, y: 560 } },
    perk: "Guides Civ Council charters, policies, and Era milestones.",
  },
  {
    id: "marcus", name: "Marcus", role: "Harbor Broker", favGift: "fish",
    avatar: { skinTone: "#c68a5c", hairStyle: "sidepart", hairColor: "#1f2228", outfit: "striped", outfitPrimary: "#206a62", outfitAccent: "#f2ebe0", bottoms: "chinos", bottomsColor: "#334155", footwear: "boots", hat: "captain", eyewear: "none", backpack: "satchel" },
    schedule: { morning: { x: 1460, y: 1250 }, afternoon: { x: 1560, y: 1040 }, evening: { x: 1380, y: 1340 } },
    perk: "Runs the Commodities Exchange & Harbor Trade Routes.",
  },
  {
    id: "tessa", name: "Tessa", role: "Crystal Engineer", favGift: "copperOre",
    avatar: { skinTone: "#fde5cf", hairStyle: "ponytail", hairColor: "#a43832", outfit: "overalls", outfitPrimary: "#4b5563", outfitAccent: "#e5a93b", bottoms: "cargo", bottomsColor: "#374151", footwear: "boots", hat: "headphones", eyewear: "none", backpack: "hiking" },
    schedule: { morning: { x: 1960, y: 560 }, afternoon: { x: 1840, y: 690 }, evening: { x: 1540, y: 740 } },
    perk: "Upgrades tools, studies Crystal veins & tracks Science Eurekas.",
  },
  {
    id: "bruno", name: "Chef Bruno", role: "Bistro Chef", favGift: "berry",
    avatar: { skinTone: "#e3ae82", hairStyle: "crop", hairColor: "#473123", outfit: "cardigan", outfitPrimary: "#b84a39", outfitAccent: "#fff8eb", bottoms: "chinos", bottomsColor: "#2b3440", footwear: "loafers", hat: "beret", eyewear: "none", backpack: "none" },
    schedule: { morning: { x: 1030, y: 860 }, afternoon: { x: 1090, y: 920 }, evening: { x: 960, y: 950 } },
    perk: "Runs the Seaside Bistro kitchen & shares coastal recipes.",
  },
  {
    id: "cole", name: "Coach Cole", role: "Club Director", favGift: "sandwich",
    avatar: { skinTone: "#9b643e", hairStyle: "quiff", hairColor: "#1f2228", outfit: "varsity", outfitPrimary: "#206a62", outfitAccent: "#e5a93b", bottoms: "joggers", bottomsColor: "#1e293b", footwear: "hightops", hat: "cap", eyewear: "shades", backpack: "none" },
    schedule: { morning: { x: 2120, y: 980 }, afternoon: { x: 2220, y: 1060 }, evening: { x: 1420, y: 760 } },
    perk: "Oversees the Sports Club renovations (Futsal, Pool & Golf coming soon).",
  },
  {
    id: "mira", name: "Mira", role: "Derby Scout", favGift: "chowder",
    avatar: { skinTone: "#f5cba7", hairStyle: "wavy", hairColor: "#6b5578", outfit: "denim", outfitPrimary: "#3b6ea5", outfitAccent: "#f2ebe0", bottoms: "skirt", bottomsColor: "#23354f", footwear: "boots", hat: "sunhat", eyewear: "none", backpack: "acoustic" },
    schedule: { morning: { x: 560, y: 1160 }, afternoon: { x: 700, y: 1240 }, evening: { x: 1220, y: 770 } },
    perk: "Tracks turf conditions, horse form & Derby paddock forecasts.",
  },
];

export function createCargoContract(day = 1) {
  const tpl = CARGO_CONTRACTS_POOL[(day - 1) % CARGO_CONTRACTS_POOL.length];
  return { ...tpl, req: { ...tpl.req }, bonus: { ...tpl.bonus }, daysLeft: 3, completed: false };
}

export function createDefaultEconomyState() {
  const prices = {}, trends = {}, locals = {};
  for (const [k, c] of Object.entries(COMMODITIES)) { prices[k] = c.base; trends[k] = 0; }
  for (const l of LOCALS_CATALOG) locals[l.id] = { affinity: 15, talkedToday: false, giftedToday: false };
  return {
    prices, trends, supplyPressure: {}, activeRoutes: [], loyalty: 78, locals,
    marketTradesCount: 0, giftsGivenCount: 0, metLocals: {},
    cargoContract: createCargoContract(1),
    bargePurchased: {},
  };
}

export class EconomyEngine {
  static isBargeDocked(day = 1) {
    return day >= 3 && day % 3 === 0;
  }

  static getBargeDeals(day = 1) {
    if (!this.isBargeDocked(day)) return [];
    const shift = Math.floor(day / 3);
    return [0, 1, 2].map((i) => BARGE_DEALS_POOL[(shift + i) % BARGE_DEALS_POOL.length]);
  }

  static recordTrade(econ, itemKey, side = "sell") {
    if (!econ.supplyPressure) econ.supplyPressure = {};
    const cur = econ.supplyPressure[itemKey] || 0;
    econ.supplyPressure[itemKey] = Math.max(-6, Math.min(10, cur + (side === "sell" ? 1.4 : -0.9)));
    econ.marketTradesCount = (econ.marketTradesCount || 0) + 1;
  }

  static tickDailyMarket(econ, weather, seasonName, civ, nextDay = 2) {
    if (!econ.supplyPressure) econ.supplyPressure = {};
    for (const [k, c] of Object.entries(COMMODITIES)) {
      const oldPrice = econ.prices[k] || c.base;
      let mult = 0.86 + Math.random() * 0.32;
      if (weather === "Starfall" && k === "crystal") mult *= 1.45;
      if (weather === "Rainy" && k === "fish") mult *= 1.25;
      if (seasonName === "Winter" && (k === "chowder" || k === "wood")) mult *= 1.3;
      if (seasonName === "Summer" && k === "berry") mult *= 1.25;

      const pressure = (econ.supplyPressure[k] || 0) * 0.7;
      econ.supplyPressure[k] = Number(pressure.toFixed(2));
      const nextPrice = Math.max(4, Math.round(c.base * mult * Math.max(0.55, Math.min(1.5, 1 - pressure * 0.045))));
      econ.trends[k] = nextPrice - oldPrice;
      econ.prices[k] = nextPrice;
    }

    // Rotate timed Cargo Contract & reset daily Barge purchases
    if (!econ.cargoContract || econ.cargoContract.completed) {
      econ.cargoContract = createCargoContract(nextDay);
    } else {
      econ.cargoContract.daysLeft = Math.max(0, (econ.cargoContract.daysLeft ?? 1) - 1);
      if (econ.cargoContract.daysLeft <= 0) econ.cargoContract = createCargoContract(nextDay);
    }
    econ.bargePurchased = {};

    for (const l of Object.values(econ.locals)) { l.talkedToday = false; l.giftedToday = false; }

    const taxDelta = civ.taxRate <= 10 ? 3 : civ.taxRate <= 16 ? 0 : -(civ.taxRate - 14) * 0.8;
    const avgAff = Object.values(econ.locals).reduce((s, x) => s + x.affinity, 0) / LOCALS_CATALOG.length;
    const festBonus = (civ.slottedPolicies || []).includes("festival_spirit") ? 8 : 0;
    const target = Math.max(25, Math.min(100, 62 + taxDelta * 3 + (avgAff - 20) * 0.35 + (civ.bonusYields.amenities || 0) * 2.5 + festBonus));
    econ.loyalty = Math.round(econ.loyalty * 0.65 + target * 0.35);

    let routeGold = 0, routeSci = 0, routeCul = 0;
    const mult = (civ.slottedPolicies.includes("caravansaries") ? 1.25 : 1.0) * (civ.government === "republic" ? 1.2 : 1.0);
    for (const destId of econ.activeRoutes) {
      const d = TRADE_DESTINATIONS.find((x) => x.id === destId);
      if (!d) continue;
      routeGold += Math.round(d.gold * mult); routeSci += d.science || 0; routeCul += d.culture || 0;
    }
    return { routeGold, routeSci, routeCul, bargeDocked: this.isBargeDocked(nextDay) };
  }

  static getSellPrice(econ, civ, itemKey) {
    const base = econ.prices[itemKey] || COMMODITIES[itemKey]?.base || 10;
    const hasHub = Object.values(civ?.plots || {}).includes("commercial");
    return Math.max(2, Math.round(base * (civ.slottedPolicies.includes("free_market") ? 1.15 : 1) * (civ.unlockedTechs.astronomy ? 1.2 : 1) * (hasHub ? 1.1 : 1)));
  }

  static getBuyPrice(econ, itemKey) {
    return Math.max(4, Math.round((econ.prices[itemKey] || COMMODITIES[itemKey]?.base || 10) * 1.28));
  }

  static getLocalDialogue(localId, state) {
    const l = LOCALS_CATALOG.find((x) => x.id === localId);
    const hotItem = Object.entries(state.economy.trends).sort((a, b) => b[1] - a[1])[0];
    if (state.pet.hunger < 25) return `${l.name}: "${state.custom.pet.name} looks worn out—grab a bite to eat before heading out!"`;
    if (localId === "clara") return state.civ.taxRate > 16
      ? `Mayor Clara: "Townsfolk are uneasy about the ${state.civ.taxRate}% tax rate. Lowering it keeps Island Loyalty strong."`
      : `Mayor Clara: "Welcome to ${state.custom.island.name}! Our Era Score is ${state.civ.eraScore}. Check the Civ Council for new trade-off policies."`;
    if (localId === "marcus") return this.isBargeDocked(state.day)
      ? `Marcus: "The Traveling Merchant Barge just moored beside the Harbor Pier! Grab its one-day deals before sunset."`
      : `Marcus: "Dockside tip: ${COMMODITIES[hotItem?.[0]]?.name || "Timber"} is trending up today! Don't flood one item or prices will dip—check Cargo Contracts too."`;
    if (localId === "tessa") return `Tessa: "Build an Island Academy beside the Crystal Foothills or an Industrial Forge for bonus crit drops!"`;
    if (localId === "bruno") return `Chef Bruno: "The Bistro gets lively fast! Bring fresh farm ingredients or try the Night Market policy for huge tips."`;
    if (localId === "cole") return `Coach Cole: "We're still resurfacing the Futsal pitch, Pool Lounge, and Putt Party greens—those arenas are planned for a future update!"`;
    return `Mira: "Check the turf Going before placing your Derby ticket—Soft ground rewards high Stamina and Power over pure Speed!"`;
  }
}
