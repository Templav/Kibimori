// src/modules/civ-progression.js
export const ERAS = [
  { id: 0, name: "Founding Era",    minScore: 0,  goldenThreshold: 12 },
  { id: 1, name: "Artisan Era",     minScore: 10, goldenThreshold: 26 },
  { id: 2, name: "Maritime Era",    minScore: 24, goldenThreshold: 44 },
  { id: 3, name: "Golden Isle Era", minScore: 42, goldenThreshold: 65 },
];

export const TECHS = [
  { id: "woodworking", name: "Woodworking",       era: 0, cost: 28,  eureka: "gather_wood",   eurekaHint: "Chop trees 3 times on the island",              unlocks: "Copper Tools & Lumber Mill bonus (+2 Prod)",       bonus: { production: 2 } },
  { id: "mining_tech", name: "Crystal Mining",    era: 0, cost: 34,  eureka: "mine_ore",      eurekaHint: "Mine ore veins 3 times in Crystal Foothills",   unlocks: "Industrial Forge District & deeper ore yields",    bonus: { production: 2, science: 1 } },
  { id: "sailing",     name: "Coastal Sailing",   era: 1, cost: 48,  eureka: "catch_fish",    eurekaHint: "Fish at the Harbor Pier 2 times",               unlocks: "Grand Harbor District & Offshore Trade Routes",    bonus: { food: 2, gold: 4 } },
  { id: "writing",     name: "Island Chronicles", era: 1, cost: 52,  eureka: "meet_locals",   eurekaHint: "Talk to 3 different island locals",             unlocks: "Island Academy District (+Science)",               bonus: { science: 3 } },
  { id: "currency",    name: "Island Currency",   era: 1, cost: 60,  eureka: "market_trade",  eurekaHint: "Buy or sell at Marcus's Exchange 3 times",      unlocks: "Commercial Hub District & +1 Trade Route",         bonus: { gold: 8 } },
  { id: "engineering", name: "Civil Engineering", era: 2, cost: 85,  eureka: "build_district",eurekaHint: "Construct any 2 Island Districts",              unlocks: "Iron/Crystal Tools & +2 District Adjacency",       bonus: { production: 4, science: 2 } },
  { id: "astronomy",   name: "Starlight Nav",     era: 2, cost: 105, eureka: "golden_age",    eurekaHint: "Reach 18+ Era Score",                           unlocks: "Starfall Market Boom (+20% Export Value)",         bonus: { science: 5, gold: 10 } },
  { id: "hydroponics", name: "Eco-Sanctuary",     era: 3, cost: 140, eureka: "max_bond",      eurekaHint: "Reach Lv.3 Friendship with any local",          unlocks: "+5 Food, +4 Amenities, Island Utopia Ready",       bonus: { food: 5, amenities: 4, science: 4 } },
];

export const CIVICS = [
  { id: "community",     name: "Code of the Isle",   era: 0, cost: 24,  inspiration: "pet_bond",     inspHint: "Pet your companion and talk to Mayor Clara",    unlocks: "Policy Card Slots (Urban Planning & Conservation)",bonus: { culture: 2 } },
  { id: "craftsmanship", name: "Artisan Craft",      era: 0, cost: 32,  inspiration: "lunch_shift",  inspHint: "Complete 1 shift at the Seaside Bistro",        unlocks: "Artisan Guilds & Night Market Policies",           bonus: { production: 2, culture: 1 } },
  { id: "games_rec",     name: "Games & Recreation", era: 1, cost: 46,  inspiration: "play_sport",   inspHint: "Finish an Island Derby event",                  unlocks: "Sports Pavilion & Recreation Subsidies Card",      bonus: { amenities: 2, culture: 2 } },
  { id: "foreign_trade", name: "Maritime Charter",   era: 1, cost: 54,  inspiration: "send_trade",   inspHint: "Dispatch your first Harbor Trade Route",        unlocks: "Town Council Government (3 Policy Slots)",         bonus: { gold: 6, culture: 2 } },
  { id: "drama_poetry",  name: "Island Festival",    era: 2, cost: 74,  inspiration: "gift_local",   inspHint: "Give gifts to 2 locals",                        unlocks: "Theater Square District & +3 Culture/day",         bonus: { culture: 4, amenities: 1 } },
  { id: "guilds",        name: "Merchant Guilds",    era: 2, cost: 92,  inspiration: "two_hubs",     inspHint: "Build Commercial Hub or Grand Harbor",          unlocks: "Merchant Republic Government (4 Policy Slots)",    bonus: { gold: 12, production: 2 } },
  { id: "conservation",  name: "Natural Appeal",     era: 3, cost: 125, inspiration: "high_loyalty", inspHint: "Keep Island Loyalty above 85%",                 unlocks: "Island Utopia Government (5 Policy Slots) & +6 Cul",bonus: { culture: 6, amenities: 3 } },
];

export const DISTRICTS = {
  campus:        { id: "campus",        name: "Island Academy",   reqTech: "writing",      color: "#3b82f6", icon: "🎓", cost: { coins: 110, wood: 6, stone: 4 },     baseYield: { science: 4 },            adjRules: { mountain: 2, forest: 1, district: 1 },            perk: "+15% Skill XP across all skills",      desc: "+4 Science/day. +2 near Crystal Foothills, +1 near Forest or Districts." },
  commercial:    { id: "commercial",    name: "Commercial Hub",   reqTech: "currency",     color: "#eab308", icon: "🏦", cost: { coins: 120, wood: 6, copperOre: 3 }, baseYield: { gold: 14 },              adjRules: { harbor: 2, plaza: 2, coast: 1, district: 1 },     perk: "+10% Exchange sell prices",            desc: "+14 Gold/day & +1 Trade Route. +2 near Plaza or Harbor." },
  industrial:    { id: "industrial",    name: "Industrial Forge", reqTech: "mining_tech",  color: "#ea580c", icon: "⚒️", cost: { coins: 100, stone: 6, copperOre: 3 },baseYield: { production: 5 },         adjRules: { mountain: 2, forest: 1, district: 1 },            perk: "+1 bonus resource on gathering crits", desc: "+5 Production/day. Boosts mining & build efficiency." },
  harbor:        { id: "harbor",        name: "Grand Harbor",     reqTech: "sailing",      color: "#0ea5e9", icon: "⚓", cost: { coins: 115, wood: 8, stone: 3 },     baseYield: { gold: 10, food: 3 },     adjRules: { coast: 2, commercial: 2, district: 1 },           perk: "+20% Fishing & Cargo Contract coins",  desc: "+10 Gold & +3 Food/day. Must be built on a Coast plot.", coastOnly: true },
  theater:       { id: "theater",       name: "Theater Square",   reqCivic: "drama_poetry",color: "#a855f7", icon: "🎭", cost: { coins: 130, wood: 6, crystal: 2 },   baseYield: { culture: 5, amenities: 1 },adjRules: { plaza: 2, entertainment: 2, district: 1 },      perk: "+20% Villager affinity gains",         desc: "+5 Culture & +1 Amenity/day. +2 near Plaza or Pavilion." },
  entertainment: { id: "entertainment", name: "Sports Pavilion",  reqCivic: "games_rec",   color: "#10b981", icon: "🏟️", cost: { coins: 110, wood: 6, stone: 5 },     baseYield: { amenities: 3, culture: 2 },adjRules: { plaza: 1, sports: 2, district: 1 },             perk: "+25% Derby & event prize payouts",     desc: "+3 Amenities & +25% event prize payouts." },
};

export const GOVERNMENTS = {
  chiefdom: { id: "chiefdom", name: "Island Chiefdom",   slots: { econ: 1, diplo: 1, wild: 0 }, bonus: "Starter governance (+1 Prod, +1 Cul)" },
  council:  { id: "council",  name: "Town Council",      reqCivic: "foreign_trade", slots: { econ: 1, diplo: 1, wild: 1 }, bonus: "+15% Local Friendship & 3 Policy Slots" },
  republic: { id: "republic", name: "Merchant Republic", reqCivic: "guilds",        slots: { econ: 2, diplo: 1, wild: 1 }, bonus: "+20% Market & Trade Gold & 4 Policy Slots" },
  utopia:   { id: "utopia",   name: "Island Utopia",     reqCivic: "conservation",  slots: { econ: 2, diplo: 2, wild: 1 }, bonus: "+20% All Yields & +3 Amenities" },
};

export const POLICY_CARDS = [
  { id: "urban_planning",       name: "Urban Planning",         slot: "econ",  reqCivic: "community",     desc: "+3 Production/day across the island.",                                       yields: { production: 3 } },
  { id: "artisan_guilds",       name: "Artisan Guilds",         slot: "econ",  reqCivic: "craftsmanship", desc: "+25% Bistro shift pay & +4 Gold/day.",                                       yields: { gold: 4 },                 mod: { lunchMult: 1.25 } },
  { id: "night_market",         name: "Night Market Ordinance", slot: "econ",  reqCivic: "craftsmanship", desc: "⚖️ Trade-Off: +30% Bistro pay & +10g/day, but -2 Amenities (late nights).", yields: { gold: 10, amenities: -2 }, mod: { lunchMult: 1.30 } },
  { id: "caravansaries",        name: "Harbor Tariffs",         slot: "econ",  reqCivic: "foreign_trade", desc: "+12 Gold/day & +25% Trade Route profit.",                                    yields: { gold: 12 },                mod: { tradeMult: 1.25 } },
  { id: "merchant_levy",        name: "Merchant Levy",          slot: "econ",  reqCivic: "foreign_trade", desc: "⚖️ Trade-Off: +20g/day & +25% Cargo Contracts, but -15% villager affinity.", yields: { gold: 20 },                mod: { contractMult: 1.25, bondMult: 0.85 } },
  { id: "natural_phil",         name: "Natural Philosophy",     slot: "econ",  reqTech:  "writing",       desc: "+100% Academy Science adjacency bonus.",                                     yields: { science: 3 },              mod: { campusDouble: true } },
  { id: "charismatic",          name: "Charismatic Mayor",      slot: "diplo", reqCivic: "community",     desc: "+2 Culture/day & +35% local friendship gain.",                               yields: { culture: 2 },              mod: { bondMult: 1.35 } },
  { id: "conservation_charter", name: "Conservation Charter",   slot: "diplo", reqCivic: "community",     desc: "⚖️ Trade-Off: +25% Eco-Farm growth & +2 Amenities, but -20% raw chop/mine.", yields: { amenities: 2, food: 2 },   mod: { farmGrowthBonus: 12, gatherYieldMult: 0.8 } },
  { id: "sports_subsidies",     name: "Recreation Subsidies",   slot: "diplo", reqCivic: "games_rec",     desc: "+2 Amenities & +30% Derby/event payouts.",                                   yields: { amenities: 2 },            mod: { sportsMult: 1.3 } },
  { id: "festival_spirit",      name: "Festival Spirit",        slot: "diplo", reqCivic: "drama_poetry",  desc: "+4 Culture/day & +8% Loyalty support.",                                      yields: { culture: 4, amenities: 1 } },
  { id: "scholar_stipend",      name: "Scholar's Stipend",      slot: "wild",  reqTech:  "writing",       desc: "⚖️ Trade-Off: +6 Science/day & +20% Skill XP, but -10 Gold/day upkeep.",     yields: { science: 6, gold: -10 },   mod: { skillXpMult: 1.2 } },
  { id: "free_market",          name: "Open Exchange",          slot: "wild",  reqCivic: "guilds",        desc: "+15% Sell Prices at Marcus's Exchange.",                                     yields: { gold: 6 },                 mod: { sellMult: 1.15 } },
];

export const ISLAND_DECISIONS = [
  {
    id: "dec_market_night", title: "Lantern Night Market Proposal", speaker: "Marcus & Chef Bruno",
    prompt: "Locals want to host a weekly lantern night market on the plaza. Subsidize local food stalls or invite offshore merchants?",
    choices: [
      { label: "Subsidize Local Stalls (-40 Coins)", effectText: "+2 Amenities, +4 Era Score, +15 Affinity to all locals", apply: (g) => { g.state.coins = Math.max(0, g.state.coins - 40); g.state.civ.eraScore += 4; g.state.civ.bonusYields.amenities += 2; g.boostAllLocals(15); } },
      { label: "Invite Offshore Merchants",          effectText: "+75 Coins now, +5 Gold/day, +2 Era Score",                apply: (g) => { g.state.coins += 75; g.state.civ.eraScore += 2; g.state.civ.bonusYields.gold += 5; } },
    ],
  },
  {
    id: "dec_crystal_preserve", title: "Crystal Foothills Zoning", speaker: "Tessa & Mayor Clara",
    prompt: "Rich crystal veins were found beneath the pines. Heavy quarrying boosts production, while eco-research preserves Science & Culture.",
    choices: [
      { label: "Heavy Crystal Quarry", effectText: "+5 Production/day, +4 Crystal now, -1 Amenity",      apply: (g) => { g.state.civ.bonusYields.production += 5; g.state.civ.bonusYields.amenities -= 1; g.state.inventory.crystal += 4; g.state.civ.eraScore += 2; } },
      { label: "Eco-Research Reserve", effectText: "+5 Science/day, +2 Culture/day, +4 Era Score",       apply: (g) => { g.state.civ.bonusYields.science += 5; g.state.civ.bonusYields.culture += 2; g.state.civ.eraScore += 4; } },
    ],
  },
  {
    id: "dec_sports_cup", title: "Suncrest Grand Cup Charter", speaker: "Coach Cole & Mira",
    prompt: "Should the Town Council fund the Coastal Club renovations or upgrade the Suncrest Downs Grandstand?",
    choices: [
      { label: "Fund Club Renovations (-35 Coins)",    effectText: "+4 Culture/day, +3 Era Score, +25 Athletics XP", apply: (g) => { g.state.coins = Math.max(0, g.state.coins - 35); g.state.civ.bonusYields.culture += 4; g.state.civ.eraScore += 3; g.awardSkill("athletics", 25); } },
      { label: "Upgrade Derby Grandstand (-35 Coins)", effectText: "+8 Gold/day, +3 Era Score, +25 Racing XP",      apply: (g) => { g.state.coins = Math.max(0, g.state.coins - 35); g.state.civ.bonusYields.gold += 8; g.state.civ.eraScore += 3; g.awardSkill("racing", 25); } },
    ],
  },
  {
    id: "dec_storm_pier", title: "Storm Breakwater & Spice Fleet", speaker: "Marcus & Mayor Clara",
    prompt: "A mainland spice fleet seeks shelter before coastal squalls. Spend timber to reinforce the breakwater or charge emergency anchorage fees?",
    choices: [
      { label: "Reinforce Breakwater (-8 Wood)", effectText: "+5 Era Score, +2 Starlight Truffle, +12 Loyalty", apply: (g) => { g.state.inventory.wood = Math.max(0, (g.state.inventory.wood || 0) - 8); g.state.civ.eraScore += 5; g.state.inventory.starTruffle = (g.state.inventory.starTruffle || 0) + 2; g.state.economy.loyalty = Math.min(100, (g.state.economy.loyalty || 75) + 12); } },
      { label: "Charge Anchorage Tariff",        effectText: "+110 Coins now, +4 Gold/day, -6 Loyalty",         apply: (g) => { g.state.coins += 110; g.state.civ.bonusYields.gold += 4; g.state.economy.loyalty = Math.max(25, (g.state.economy.loyalty || 75) - 6); } },
    ],
  },
];

export const DISTRICT_PLOTS = [
  { id: "plot_north",   x: 1180, y: 290,  label: "Pine Ridge Plot",        features: ["forest", "mountain"] },
  { id: "plot_plaza_w", x: 1020, y: 690,  label: "West Plaza Plot",        features: ["plaza", "forest"] },
  { id: "plot_plaza_e", x: 1620, y: 690,  label: "East Plaza Plot",        features: ["plaza", "sports"] },
  { id: "plot_mines",   x: 2140, y: 420,  label: "Crystal Terrace Plot",   features: ["mountain"] },
  { id: "plot_harbor",  x: 1140, y: 1440, label: "Harbor Cove Plot",       features: ["coast", "plaza"] },
  { id: "plot_seaside", x: 1760, y: 1380, label: "Seaside Promenade Plot", features: ["coast", "sports"] },

];

export function createDefaultCivState() {
  return {
    era: 0, eraScore: 2, ageType: "Normal Age",
    activeTech: "woodworking", activeCivic: "community",
    techProgress: {}, civicProgress: {}, unlockedTechs: {}, unlockedCivics: {},
    eurekas: {}, inspirations: {}, government: "chiefdom", slottedPolicies: ["urban_planning"],
    plots: {}, taxRate: 10,
    bonusYields: { food: 2, production: 3, gold: 8, science: 4, culture: 3, amenities: 2 },
    historicMoments: ["Day 1: Founded Suncrest Isle (+2 Era Score)"],
    resolvedDecisions: {}, pendingDecisionId: null,
  };
}

export class CivEngine {
  static getPolicyMods(civ) {
    const out = {
      lunchMult: 1.0, tradeMult: 1.0, sellMult: 1.0, bondMult: 1.0,
      sportsMult: 1.0, contractMult: 1.0, skillXpMult: 1.0,
      farmGrowthBonus: 0, gatherYieldMult: 1.0, campusDouble: false,
    };
    const slotted = civ?.slottedPolicies || [];
    for (const card of POLICY_CARDS) {
      if (!slotted.includes(card.id) || !card.mod) continue;
      for (const [k, v] of Object.entries(card.mod)) {
        if (k === "campusDouble") out.campusDouble = true;
        else if (k === "farmGrowthBonus") out.farmGrowthBonus += v;
        else if (typeof out[k] === "number") out[k] *= v;
      }
    }
    if (civ?.government === "council") out.bondMult *= 1.15;
    return out;
  }

  static getDistrictPerks(civ) {
    const built = new Set(Object.values(civ?.plots || {}));
    return {
      hasAcademy:       built.has("campus"),
      hasCommercial:    built.has("commercial"),
      hasForge:         built.has("industrial"),
      hasHarbor:        built.has("harbor"),
      hasTheater:       built.has("theater"),
      hasPavilion:      built.has("entertainment"),
      skillXpMult:      built.has("campus") ? 1.15 : 1.0,
      sellMult:         built.has("commercial") ? 1.10 : 1.0,
      critBonusDrop:    built.has("industrial") ? 1 : 0,
      harborMult:       built.has("harbor") ? 1.20 : 1.0,
      bondMult:         built.has("theater") ? 1.20 : 1.0,
      prizeMult:        built.has("entertainment") ? 1.25 : 1.0,
      builtIds:         [...built],
    };
  }

  static calcPlotAdjacency(plotId, districtId, plotsMap) {
    const plot = DISTRICT_PLOTS.find((p) => p.id === plotId), dist = DISTRICTS[districtId];
    if (!plot || !dist) return 0;
    let adj = 0;
    for (const f of plot.features) if (dist.adjRules[f]) adj += dist.adjRules[f];
    for (const [otherId, otherDist] of Object.entries(plotsMap)) {
      if (otherId === plotId) continue;
      const op = DISTRICT_PLOTS.find((p) => p.id === otherId);
      if (op && Math.hypot(op.x - plot.x, op.y - plot.y) < 560) adj += dist.adjRules[otherDist] || dist.adjRules.district || 0;
    }
    return adj;
  }

  static computeDailyYields(civ, loyalty = 75) {
    const y = { ...civ.bonusYields };
    for (const t of TECHS) if (civ.unlockedTechs[t.id] && t.bonus) for (const [k, v] of Object.entries(t.bonus)) y[k] = (y[k] || 0) + v;
    for (const c of CIVICS) if (civ.unlockedCivics[c.id] && c.bonus) for (const [k, v] of Object.entries(c.bonus)) y[k] = (y[k] || 0) + v;
    let campusDouble = false;
    for (const card of POLICY_CARDS.filter((p) => civ.slottedPolicies.includes(p.id))) {
      if (card.yields) for (const [k, v] of Object.entries(card.yields)) y[k] = (y[k] || 0) + v;
      if (card.mod?.campusDouble) campusDouble = true;
    }
    for (const [plotId, distId] of Object.entries(civ.plots)) {
      const d = DISTRICTS[distId]; if (!d) continue;
      for (const [k, v] of Object.entries(d.baseYield)) y[k] = (y[k] || 0) + v;
      const adj = this.calcPlotAdjacency(plotId, distId, civ.plots) * (distId === "campus" && campusDouble ? 2 : 1);
      const pk = Object.keys(d.baseYield)[0]; y[pk] = (y[pk] || 0) + adj;
    }
    y.gold = Math.max(0, y.gold + Math.round((civ.taxRate - 10) * 1.4));
    if (civ.taxRate > 15) y.amenities -= Math.floor((civ.taxRate - 12) / 5);
    if (civ.taxRate < 8) y.amenities += 1;
    const mult = (civ.ageType === "Golden Age" ? 1.2 : civ.ageType === "Dark Age" ? 0.9 : 1) * (civ.government === "utopia" ? 1.2 : 1) * (loyalty >= 80 ? 1.12 : loyalty < 45 ? 0.85 : 1);
    return {
      food: Math.round(y.food * mult), production: Math.round(y.production * mult),
      gold: Math.round(y.gold * mult * (civ.government === "republic" ? 1.2 : 1)),
      science: Math.round(y.science * mult), culture: Math.round(y.culture * mult),
      amenities: Math.round(y.amenities + (civ.government === "utopia" ? 3 : 0)),
    };
  }

  static triggerBoost(civ, kind, key) {
    const map = kind === "eureka" ? civ.eurekas : civ.inspirations;
    if (map[key]) return null;
    map[key] = true;
    const list = kind === "eureka" ? TECHS : CIVICS, field = kind === "eureka" ? "eureka" : "inspiration";
    const match = list.find((item) => item[field] === key);
    if (!match) return null;
    const progMap = kind === "eureka" ? civ.techProgress : civ.civicProgress;
    progMap[match.id] = (progMap[match.id] || 0) + Math.round(match.cost * 0.4);
    civ.eraScore += 1;
    civ.historicMoments.unshift(`${kind === "eureka" ? "💡 Eureka" : "✨ Inspiration"}: ${match.name} (+40% boost, +1 Era Score)`);
    return match;
  }

  static advanceDay(civ, loyalty) {
    const yields = this.computeDailyYields(civ, loyalty), notes = [];
    if (civ.activeTech && !civ.unlockedTechs[civ.activeTech]) {
      const t = TECHS.find((x) => x.id === civ.activeTech);
      if (t) {
        civ.techProgress[t.id] = (civ.techProgress[t.id] || 0) + yields.science;
        if (civ.techProgress[t.id] >= t.cost) {
          civ.unlockedTechs[t.id] = true; civ.eraScore += 3;
          civ.historicMoments.unshift(`🔬 Researched ${t.name} (+3 Era Score)`); notes.push(`Tech Unlocked: ${t.name}!`);
          civ.activeTech = TECHS.find((x) => !civ.unlockedTechs[x.id])?.id || null;
        }
      }
    }
    if (civ.activeCivic && !civ.unlockedCivics[civ.activeCivic]) {
      const c = CIVICS.find((x) => x.id === civ.activeCivic);
      if (c) {
        civ.civicProgress[c.id] = (civ.civicProgress[c.id] || 0) + yields.culture;
        if (civ.civicProgress[c.id] >= c.cost) {
          civ.unlockedCivics[c.id] = true; civ.eraScore += 3;
          civ.historicMoments.unshift(`📜 Adopted Civic: ${c.name} (+3 Era Score)`); notes.push(`Civic Unlocked: ${c.name}!`);
          civ.activeCivic = CIVICS.find((x) => !civ.unlockedCivics[x.id])?.id || null;
        }
      }
    }
    const nextEra = ERAS[civ.era + 1];
    if (nextEra && civ.eraScore >= nextEra.minScore) {
      civ.era += 1; civ.ageType = civ.eraScore >= ERAS[civ.era - 1].goldenThreshold ? "Golden Age" : "Normal Age";
      civ.historicMoments.unshift(`🏛️ Entered ${nextEra.name} (${civ.ageType})!`); notes.push(`Entered ${nextEra.name}!`);
    } else if (civ.eraScore >= ERAS[civ.era].goldenThreshold) civ.ageType = "Golden Age";
    return { yields, notes };
  }

  static computeAdvisorTip(civ, state) {
    const y = this.computeDailyYields(civ, state.economy?.loyalty ?? 75);
    const activeT = TECHS.find((t) => t.id === civ.activeTech);
    if (activeT && !civ.eurekas[activeT.eureka]) return `💡 Strategist (Eureka Priority): Trigger "${activeT.name}" Eureka (-40% cost) → ${activeT.eurekaHint}.`;
    const activeC = CIVICS.find((c) => c.id === civ.activeCivic);
    if (activeC && !civ.inspirations[activeC.inspiration]) return `✨ Strategist (Inspiration Priority): Boost "${activeC.name}" → ${activeC.inspHint}.`;
    const emptyPlot = DISTRICT_PLOTS.find((p) => !civ.plots[p.id]);
    if (emptyPlot && state.coins >= 110) return `🏗️ Strategist (Adjacency ROI): Walk to ${emptyPlot.label} (${emptyPlot.features.join("/")}) to build a District.`;
    if (y.amenities < 2) return `⚖️ Strategist (Loyalty Warning): Lower Tax Rate below 12% or build a Sports Pavilion to raise Amenities.`;
    return `📈 Strategist: Strong yields (${y.science} Sci / ${y.culture} Cul / ${y.gold} Gold). Era Score: ${civ.eraScore}/${ERAS[civ.era].goldenThreshold}.`;
  }
}
