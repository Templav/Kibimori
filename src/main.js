// src/main.js
import { AudioEngine, TutorialManager } from "./modules/core-pet-ux.js";
import { CUSTOM_OPTIONS, STYLE_PRESETS, createDefaultCustomization, PlayerAvatarRenderer, PetRendererV2 } from "./modules/customization-studio.js";
import { TECHS, CIVICS, DISTRICTS, GOVERNMENTS, POLICY_CARDS, ISLAND_DECISIONS, DISTRICT_PLOTS, ERAS, createDefaultCivState, CivEngine } from "./modules/civ-progression.js";
import { COMMODITIES, TRADE_DESTINATIONS, LOCALS_CATALOG, createDefaultEconomyState, EconomyEngine } from "./modules/locals-economy.js";
import { createDefaultMotives, SimsLifestyleEngine, VILLAGER_PERKS, getHeartLevel, getActiveVillagerPerks, createDailyBulletin } from "./modules/sims-npc-ai.js";
import { ECO_SPECIES, HEIRLOOM_META, FARM_CRAFT_RECIPES, createDefaultSporeFarm, SporeFarmEngine } from "./modules/spore-farming.js";
import { LivingIslandEngine } from "./modules/island-world.js";
import { OvercookedLunchEngine, BISTRO_UPGRADES } from "./modules/overcooked-lunch.js";
import { CasinoDenController } from "./modules/casino-den.js";
import { createDefaultCustomRig, SkeletonRigRenderer, SpriteDrawController } from "./modules/rig-draw-studio.js";
import { TOOL_TIERS, FOODS, PIP_ROLES, PIP_DIET_TRAITS, WORKSHOP_RECIPES, rollFishCatch } from "./modules/progression-sandbox.js";
import { UmaDerbyEngine, DERBY_FEED_BUFFS } from "./modules/uma-race-engine.js";

const SAVE_KEY = "suncrest_isle_v5";
const SEASONS = ["Spring", "Summer", "Autumn", "Winter"];
const WEATHERS = ["Sunny", "Breezy", "Rainy", "Starfall"];

function createInitialState(mode = "survival") {
  const custom = createDefaultCustomization();
  const creative = mode === "creative";
  const civ = createDefaultCivState();
  if (creative) {
    civ.era = 3; civ.eraScore = 70; civ.ageType = "Golden Age"; civ.government = "utopia";
    for (const t of TECHS) civ.unlockedTechs[t.id] = true;
    for (const c of CIVICS) civ.unlockedCivics[c.id] = true;
    civ.plots = { plot_north: "campus", plot_plaza_w: "theater", plot_plaza_e: "entertainment", plot_mines: "industrial", plot_harbor: "harbor", plot_seaside: "commercial" };
  }
  return {
    version: 5, mode, modeChosen: false, day: 1, seasonIdx: 0, weather: "Sunny",
    coins: creative ? 9999 : 150,
    custom, customRig: createDefaultCustomRig(),
    pet: { ...custom.pet, hunger: 76, energy: 95, happiness: 85 },
    motives: createDefaultMotives(),
    tools: { axe: creative ? 3 : 0, pickaxe: creative ? 3 : 0 },
    skills: { foraging: { xp: 0, level: creative ? 5 : 1 }, mining: { xp: 0, level: creative ? 5 : 1 }, cooking: { xp: 0, level: creative ? 5 : 1 }, athletics: { xp: 0, level: creative ? 5 : 1 }, racing: { xp: 0, level: creative ? 5 : 1 } },
    inventory: creative
      ? { wood: 99, stone: 99, berry: 50, herb: 50, fish: 30, copperOre: 50, ironOre: 50, crystal: 50, sandwich: 20, chowder: 20 }
      : { wood: 8, stone: 6, berry: 4, herb: 3, fish: 1, copperOre: 2, ironOre: 0, crystal: 1, sandwich: 2, chowder: 0 },
    tutorial: creative ? { pet: true, gather: true, feed: true, lunch_rush: true } : {},
    civ, economy: createDefaultEconomyState(), sporeFarm: createDefaultSporeFarm(),
    secrets: { aquaticFound: false },
    bistro: { upgrades: creative ? { knife: true, burner: true, host: true, pip: true } : {}, usePantry: true, shiftsDone: 0, rep: 0 },
    workshop: creative ? { angler_reel: true, comfy_bed: true, eco_sprinkler: true, harbor_lanterns: true, sea_charm: true } : {},
    pipRole: "forager",
    pipDiet: { berry: 0, sandwich: 0, chowder: 0, activeTrait: null },
    digSpots: [],
    tidePools: [],
    townBoard: createDailyBulletin(1),
    lighthouse: { litToday: false, tradeBuffActive: false, shipsGuided: 0, salvageSpots: [] },
    derby: { enterPip: true, ribbons: { gold: 0, silver: 0, bronze: 0 }, racesRun: 0 },
    casino: { tokens: creative ? 200 : 15, vault: creative ? { sponsor_banner: true, lucky_dice: true, velvet_lantern: true } : {} },
    woodChops: 0, oreMines: 0, fishCatches: 0, nodes: [],
  };
}

class SuncrestGame {
  constructor(audio, onRenderUI) {
    this.audio = audio; this.onRenderUI = onRenderUI;
    this.state = this.loadLocal();
    /* MIGRATE_2640 */
if (this.state.mapScale !== "2640x1760") { this.state.mapScale = "2640x1760"; this.spawnDailyNodes(); }
if (!this.state.nodes?.length) this.spawnDailyNodes();
    this._uiTick = 0;
  }

  loadLocal() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return createInitialState("survival");
      const p = JSON.parse(raw), base = createInitialState(p.mode || "survival");
      return {
        ...base, ...p,
        custom: { player: { ...base.custom.player, ...(p.custom?.player || {}) }, pet: { ...base.custom.pet, ...(p.custom?.pet || {}) }, island: { ...base.custom.island, ...(p.custom?.island || {}) } },
        customRig: { ...base.customRig, ...(p.customRig || {}) },
        motives: { ...base.motives, ...(p.motives || {}) },
        bistro: { ...base.bistro, ...(p.bistro || {}), upgrades: { ...base.bistro.upgrades, ...(p.bistro?.upgrades || {}) } },
        workshop: { ...base.workshop, ...(p.workshop || {}) },
        pipRole: p.pipRole || base.pipRole,
        pipDiet: { ...base.pipDiet, ...(p.pipDiet || {}) },
        digSpots: Array.isArray(p.digSpots) ? p.digSpots : [],
        tidePools: Array.isArray(p.tidePools) ? p.tidePools : [],
        townBoard: p.townBoard?.supply ? p.townBoard : createDailyBulletin(p.day || 1),
        lighthouse: { ...base.lighthouse, ...(p.lighthouse || {}), salvageSpots: Array.isArray(p.lighthouse?.salvageSpots) ? p.lighthouse.salvageSpots : [] },
        derby: { ...base.derby, ...(p.derby || {}), ribbons: { ...base.derby.ribbons, ...(p.derby?.ribbons || {}) } },
        casino: { ...base.casino, ...(p.casino || {}), vault: { ...base.casino.vault, ...(p.casino?.vault || {}) } },
        civ: { ...base.civ, ...(p.civ || {}) },
        economy: { ...base.economy, ...(p.economy || {}) },
        sporeFarm: { ...base.sporeFarm, ...(p.sporeFarm || {}) },
        secrets: { ...base.secrets, ...(p.secrets || {}) },
      };
    } catch { return createInitialState("survival"); }
  }

  switchGameMode(mode) {
    this.state = createInitialState(mode);
    this.state.modeChosen = true;
    this.spawnDailyNodes();
    this.saveLocal();
  }

  saveLocal() {
    this.state.pet = { ...this.state.pet, ...this.state.custom.pet, hunger: this.state.motives.hunger, energy: this.state.motives.energy };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.state)); } catch {}
    this.onRenderUI?.();
  }

  tickMotives(dt, activity) {
    if (this.state.mode === "creative") return;
    const prevHunger = this.state.motives.hunger;
    SimsLifestyleEngine.drain(this.state.motives, dt, activity);
    if (this.state.pipDiet?.activeTrait === "sturdy" && this.state.motives.hunger < prevHunger) {
      this.state.motives.hunger += (prevHunger - this.state.motives.hunger) * 0.30;
    }
    this.state.pet.hunger = this.state.motives.hunger;
    this.state.pet.energy = this.state.motives.energy;
    this._uiTick += dt;
    if (this._uiTick >= 1.5) { this._uiTick = 0; this.onRenderUI?.(); }
  }

  get seasonName() { return SEASONS[this.state.seasonIdx % SEASONS.length]; }

  canPlaySports() {
    if (this.state.mode === "creative") return { ok: true, reason: "" };
    const mood = SimsLifestyleEngine.getMoodlet(this.state.motives);
    if (mood.sportsLocked) return { ok: false, reason: `${this.state.custom.pet.name} is ${mood.label}! Eat food or rest at your Cottage first.` };
    return { ok: true, reason: "" };
  }

  petCompanion() {
    SimsLifestyleEngine.applyAction(this.state.motives, { social: 14, fun: 10 });
    this.audio.petVoice(this.state.custom.pet.voicePitch, this.state.motives.hunger >= 25);
    this.completeTutorial("pet");
    this.trackBulletinTask("pet");
    CivEngine.triggerBoost(this.state.civ, "inspiration", "pet_bond");
    this.saveLocal();
    return `${this.state.custom.pet.name} purrs happily! (+Social, +Fun)`;
  }

  spawnDailyNodes() {
    const deep = Boolean(this.state.civ.unlockedTechs.mining_tech);
    this.state.nodes = [
      { id: "tree_1", kind: "tree", label: "Oak Tree", x: 340, y: 360, hp: 4, maxHp: 4, drop: "wood" },
      { id: "tree_2", kind: "tree", label: "Cedar Tree", x: 520, y: 540, hp: 5, maxHp: 5, drop: "wood" },
      { id: "tree_3", kind: "tree", label: "Pine Tree", x: 360, y: 710, hp: 4, maxHp: 4, drop: "wood" },
      { id: "bush_1", kind: "forage", label: "Berry Bush", x: 740, y: 730, hp: 2, maxHp: 2, drop: "berry" },
      { id: "bush_2", kind: "forage", label: "Herb Patch", x: 960, y: 420, hp: 2, maxHp: 2, drop: "herb" },
      { id: "ore_1", kind: "mine", label: "Copper Vein", x: 1960, y: 320, hp: 5, maxHp: 5, drop: "copperOre" },
      { id: "ore_2", kind: "mine", label: deep ? "Crystal Vein" : "Granite Vein", x: 2240, y: 300, hp: deep ? 6 : 4, maxHp: deep ? 6 : 4, drop: deep ? "crystal" : "stone" },
      { id: "ore_3", kind: "mine", label: deep ? "Iron Vein" : "Stone Outcrop", x: 2040, y: 560, hp: 5, maxHp: 5, drop: deep ? "ironOre" : "stone" },
    ];
    const digPool = [
      { id: "dig_1", x: 470,  y: 1020, drop: "berry",     qty: 2, coins: 14, found: false },
      { id: "dig_2", x: 1180, y: 1320, drop: "copperOre", qty: 2, coins: 18, found: false },
      { id: "dig_3", x: 1680, y: 550,  drop: "herb",      qty: 2, coins: 15, found: false },
      { id: "dig_4", x: 1520, y: 1360, drop: "crystal",   qty: 1, coins: 24, found: false },
    ];
    this.state.digSpots = digPool;
    const eco = SporeFarmEngine.evaluateEcosystem(this.state.sporeFarm);
    if (eco.pollinatorSynergy) {
      this.state.nodes.push({ id: "bush_pollinated", kind: "forage", label: "Pollinated Wildflower Patch", x: 760, y: 920, hp: 2, maxHp: 2, drop: "herb" });
    }
    this.state.tidePools = [
      { id: "tide_1", x: 1075, y: 1530, label: "Tidepool Kelp Bed",  drop: "herb",    qty: 2, coins: 14, found: false },
      { id: "tide_2", x: 1155, y: 1565, label: "Sandbar Crab Pool",  drop: "fish",    qty: 2, coins: 18, found: false },
      { id: "tide_3", x: 1225, y: 1520, label: "Sea-Glass Tidepool", drop: "crystal", qty: 1, coins: 22, found: false },
    ];
  }

  forageTidePool(poolId) {
    const pool = (this.state.tidePools || []).find((p) => p.id === poolId && !p.found);
    if (!pool) return { ok: false, msg: "Tidepool already gathered today!" };
    pool.found = true;
    const isCollector = this.state.pipRole === "collector";
    const coinGain = Math.round(pool.coins * (isCollector ? 1.2 : 1) + (this.state.workshop?.sea_charm ? 6 : 0));
    this.state.coins += coinGain;
    this.state.inventory[pool.drop] = (this.state.inventory[pool.drop] || 0) + pool.qty;
    this.awardSkill("foraging", 16);
    this.audio.forage();
    this.saveLocal();
    return { ok: true, msg: `Low-Tide Find! +${pool.qty} ${pool.drop} & +🪙${coinGain}` };
  }

  setPipRole(roleId) {
    if (!PIP_ROLES[roleId]) return { ok: false, msg: "Unknown role." };
    this.state.pipRole = roleId;
    this.audio.petVoice(this.state.custom.pet.voicePitch, true);
    this.saveLocal();
    return { ok: true, msg: `${this.state.custom.pet.name} switched to ${PIP_ROLES[roleId].name}!` };
  }

  getPipTrait() {
    return PIP_DIET_TRAITS[this.state.pipDiet?.activeTrait] || null;
  }

  digHiddenSpot(spotId) {
    const spot = (this.state.digSpots || []).find((d) => d.id === spotId && !d.found);
    if (!spot) return { ok: false, msg: "Already dug up!" };
    spot.found = true;
    const isCollector = this.state.pipRole === "collector";
    const hasCharm = Boolean(this.state.workshop?.sea_charm);
    const coinGain = Math.round(spot.coins * (isCollector ? 1.2 : 1) + (hasCharm ? 8 : 0));
    this.state.coins += coinGain;
    this.state.inventory[spot.drop] = (this.state.inventory[spot.drop] || 0) + spot.qty;
    this.awardSkill("foraging", 14);
    this.audio.skillProc();
    this.saveLocal();
    return { ok: true, drop: spot.drop, qty: spot.qty, coins: coinGain, msg: `Dug up +${spot.qty} ${spot.drop} & +🪙${coinGain}!` };
  }

  craftWorkshop(recipeId) {
    const rec = WORKSHOP_RECIPES.find((r) => r.id === recipeId);
    if (!rec) return { ok: false, msg: "Recipe not found." };
    if (rec.kind === "permanent" && this.state.workshop?.[rec.id]) return { ok: false, msg: "Already crafted!" };
    const coinCost = Math.round((rec.cost.coins || 0) * this.getVillagerPerks().craftCostMult);
    if (this.state.coins < coinCost) return { ok: false, msg: `Need 🪙${coinCost}.` };
    for (const [k, q] of Object.entries(rec.cost)) {
      if (k !== "coins" && (this.state.inventory[k] || 0) < q) return { ok: false, msg: `Need ${q} ${k}.` };
    }
    this.state.coins -= coinCost;
    for (const [k, q] of Object.entries(rec.cost)) {
      if (k !== "coins") this.state.inventory[k] -= q;
    }
    if (rec.kind === "permanent") {
      this.state.workshop[rec.id] = true;
    } else if (rec.grant) {
      for (const [k, q] of Object.entries(rec.grant)) {
        this.state.inventory[k] = (this.state.inventory[k] || 0) + q;
      }
    }
    this.audio.fanfare();
    this.saveLocal();
    return { ok: true, msg: `Crafted ${rec.name}!` };
  }

  getVillagerPerks() {
    return getActiveVillagerPerks(this.state.economy?.locals || {});
  }

  trackBulletinTask(trackKey, amount = 1) {
    const t = this.state.townBoard?.task;
    if (!t || t.claimed || t.track !== trackKey) return;
    t.progress = Math.min(t.goal, (t.progress || 0) + amount);
  }

  awardSkill(key, xp) {
    const sk = this.state.skills[key]; if (!sk) return;
    const mult = this.getVillagerPerks().skillXpMult;
    sk.xp += Math.round(xp * mult);
    while (sk.xp >= sk.level * 60) { sk.xp -= sk.level * 60; sk.level += 1; }
  }

  completeTutorial(stepId) {
    if (this.state.tutorial[stepId]) return;
    const step = TutorialManager.STEPS.find((s) => s.id === stepId);
    this.state.tutorial[stepId] = true;
    if (step) this.state.coins += step.reward;
    this.audio.fanfare();
    this.saveLocal();
  }

  boostAllLocals(amt) { for (const l of Object.values(this.state.economy.locals)) l.affinity = Math.min(100, l.affinity + amt); }

  hitNode(nodeId, period = "afternoon") {
    const node = this.state.nodes.find((n) => n.id === nodeId);
    if (!node || node.hp <= 0) return { ok: false, msg: "Depleted! Sleep to respawn." };
    const isMine = node.kind === "mine", isTree = node.kind === "tree", isForage = node.kind === "forage";
    const tool = isMine ? TOOL_TIERS[this.state.tools.pickaxe] : TOOL_TIERS[this.state.tools.axe];
    const cheerActive = this.state.pipRole === "cheerleader" && (this.state.pet.happiness || 70) >= 70;
    const nightLantern = Boolean(this.state.workshop?.harbor_lanterns) && (period === "evening" || period === "night");
    const baseCost = isForage ? 3 : tool.energyCost;
    const cost = this.state.mode === "creative" ? 0 : Math.max(1, baseCost - (cheerActive ? 2 : 0) - (nightLantern ? 2 : 0));
    if (this.state.motives.energy < cost) return { ok: false, msg: "Exhausted! Rest at Cottage or eat." };

    SimsLifestyleEngine.applyAction(this.state.motives, { energy: -cost, hunger: -2.2, hygiene: -1.8 });
    const critChance = tool.critChance + 0.1 + (cheerActive ? 0.10 : 0) + (this.state.workshop?.sea_charm ? 0.10 : 0);
    const crit = Math.random() < critChance;
    node.hp = Math.max(0, node.hp - (isForage ? 2 : tool.power) * (crit ? 2 : 1));
    if (isTree) this.audio.chop(crit); else if (isMine) this.audio.mine(crit); else this.audio.forage();

    const yields = {};
    let bonusCoins = 0;
    if (node.hp === 0) {
      let qty = crit ? 3 : 2;
      if (isForage && this.state.pipRole === "forager" && Math.random() < 0.25) qty += 1;
      if (isForage && this.state.workshop?.eco_sprinkler) qty += 1;
      this.state.inventory[node.drop] = (this.state.inventory[node.drop] || 0) + qty;
      yields[node.drop] = qty;
      if (crit && this.state.workshop?.sea_charm) {
        bonusCoins = 8;
        this.state.coins += bonusCoins;
      }
      if (isTree && ++this.state.woodChops >= 3) CivEngine.triggerBoost(this.state.civ, "eureka", "gather_wood");
      if (isMine && ++this.state.oreMines >= 3) CivEngine.triggerBoost(this.state.civ, "eureka", "mine_ore");
      this.awardSkill(isMine ? "mining" : "foraging", 18);
      this.completeTutorial("gather");
    }
    this.saveLocal();
    return { ok: true, crit, broken: node.hp === 0, yields, bonusCoins, kind: node.kind };
  }

  goFishing(opts = {}) {
    const periodRaw = String(opts.period || "Afternoon");
    const period = periodRaw.charAt(0).toUpperCase() + periodRaw.slice(1).toLowerCase();
    const perfect = Boolean(opts.perfect);
    const hasReel = Boolean(this.state.workshop?.angler_reel);
    const hasLanterns = Boolean(this.state.workshop?.harbor_lanterns);
    const energyCost = this.state.mode === "creative" ? 0 : (hasLanterns && (period === "Evening" || period === "Night") ? 4 : 6);
    if (this.state.motives.energy < energyCost) return { ok: false, msg: "Too tired to fish! Eat or rest." };

    SimsLifestyleEngine.applyAction(this.state.motives, { energy: -energyCost, fun: 12 });
    const caught = rollFishCatch({ period, weather: this.state.weather, perfect, hasReel, hasLanterns });
    const fishGain = (caught.fishYield || 0) + (perfect && caught.fishYield ? 1 : 0);
    if (fishGain > 0) this.state.inventory.fish = (this.state.inventory.fish || 0) + fishGain;
    if (caught.bonusItem && caught.bonusQty) {
      this.state.inventory[caught.bonusItem] = (this.state.inventory[caught.bonusItem] || 0) + caught.bonusQty;
    }
    const isCollector = this.state.pipRole === "collector";
    const coinGain = Math.round(caught.coins * (perfect ? 1.25 : 1) * (isCollector ? 1.2 : 1) + (this.state.workshop?.sea_charm ? 6 : 0));
    this.state.coins += coinGain;
    this.awardSkill("foraging", caught.xp || 14);
    if (++this.state.fishCatches >= 2) CivEngine.triggerBoost(this.state.civ, "eureka", "catch_fish");
    this.trackBulletinTask("fish");
    if (perfect) this.audio.skillProc(); else this.audio.forage();
    this.saveLocal();
    const extras = [
      fishGain ? `+${fishGain} fish` : "",
      caught.bonusItem ? `+${caught.bonusQty} ${caught.bonusItem}` : "",
      `+🪙${coinGain}`,
    ].filter(Boolean).join(" · ");
    return { ok: true, caught, fishGain, coinGain, perfect, msg: `${perfect ? "PERFECT! " : ""}${caught.icon} ${caught.name} (${extras})` };
  }

  feedPet(foodKey) {
    const food = FOODS[foodKey];
    if (!food || (this.state.inventory[foodKey] || 0) <= 0) return { ok: false, msg: "None in satchel!" };
    this.state.inventory[foodKey] -= 1;
    SimsLifestyleEngine.applyAction(this.state.motives, { hunger: food.hunger, energy: food.energy, comfort: 8 });
    this.audio.petVoice(this.state.custom.pet.voicePitch, true);
    this.completeTutorial("feed");
    this.saveLocal();
    return { ok: true, msg: `Shared ${food.name} with ${this.state.custom.pet.name}!` };
  }

  upgradeTool(toolKey) {
    const nextIdx = (this.state.tools[toolKey] || 0) + 1, tier = TOOL_TIERS[nextIdx];
    if (!tier) return { ok: false, msg: "Max tier!" };
    const toolCoins = Math.round((tier.cost.coins || 0) * this.getVillagerPerks().craftCostMult);
    if (this.state.coins < toolCoins) return { ok: false, msg: `Need 🪙${toolCoins}.` };
    for (const [k, q] of Object.entries(tier.cost)) if (k !== "coins" && (this.state.inventory[k] || 0) < q) return { ok: false, msg: `Need ${q} ${k}` };
    this.state.coins -= toolCoins;
    for (const [k, q] of Object.entries(tier.cost)) if (k !== "coins") this.state.inventory[k] -= q;
    this.state.tools[toolKey] = nextIdx; this.audio.fanfare(); this.saveLocal();
    return { ok: true, msg: `Upgraded ${toolKey} to ${tier.name}!` };
  }

  awardPrize(coins, skillKey, xp = 24) {
    const mood = SimsLifestyleEngine.getMoodlet(this.state.motives);
    const total = Math.round(coins * mood.yieldMult);
    this.state.coins += total;
    SimsLifestyleEngine.applyAction(this.state.motives, { fun: 22, social: 10, hunger: -8, energy: -8, hygiene: -6 });
    this.awardSkill(skillKey, xp);
    CivEngine.triggerBoost(this.state.civ, "inspiration", "play_sport");
    this.saveLocal();
    return total;
  }

  claimSupplyQuest() {
    const sup = this.state.townBoard?.supply;
    if (!sup || sup.claimed) return { ok: false, msg: "Already completed today." };
    if (this.state.mode !== "creative" && (this.state.inventory[sup.item] || 0) < sup.qty) {
      return { ok: false, msg: `Need ${sup.qty} ${sup.item} in your satchel.` };
    }
    if (this.state.mode !== "creative") this.state.inventory[sup.item] -= sup.qty;
    sup.claimed = true;
    this.state.coins += sup.rewardCoins;
    const rel = this.state.economy.locals[sup.localId];
    const socialMult = this.state.pipDiet?.activeTrait === "social" ? 1.25 : 1.0;
    if (rel) rel.affinity = Math.min(100, rel.affinity + Math.round(sup.affinity * socialMult));
    this.audio.fanfare();
    this.saveLocal();
    return { ok: true, msg: `Delivered ${sup.title}! +🪙${sup.rewardCoins} & +${Math.round(sup.affinity * socialMult)} Affinity!` };
  }

  claimTaskQuest() {
    const t = this.state.townBoard?.task;
    if (!t || t.claimed) return { ok: false, msg: "Already claimed today." };
    if ((t.progress || 0) < t.goal) return { ok: false, msg: `Progress: ${t.progress || 0}/${t.goal}.` };
    t.claimed = true;
    this.state.coins += t.rewardCoins;
    if (t.bonusItem && t.bonusQty) {
      this.state.inventory[t.bonusItem] = (this.state.inventory[t.bonusItem] || 0) + t.bonusQty;
    }
    this.audio.fanfare();
    this.saveLocal();
    return { ok: true, msg: `Quest Complete! +🪙${t.rewardCoins} & +${t.bonusQty} ${t.bonusItem}!` };
  }

  startCourierRun() {
    const c = this.state.townBoard?.courier;
    if (!c) return { ok: false, msg: "No mail today." };
    if (c.completed) return { ok: false, msg: "All parcels delivered today!" };
    c.active = true;
    this.audio.forage();
    this.saveLocal();
    const target = LOCALS_CATALOG.find((x) => x.id === c.stops[c.index]);
    return { ok: true, msg: `📮 Mail satchel ready! Deliver parcel 1/3 to ${target?.name || "local"}!` };
  }

  deliverCourierParcel(localId) {
    const c = this.state.townBoard?.courier;
    if (!c || !c.active || c.completed) return null;
    if (c.stops[c.index] !== localId) return null;
    const streakPay = [25, 35, 55][c.index] || 30;
    this.state.coins += streakPay;
    const rel = this.state.economy.locals[localId];
    const socialMult = this.state.pipDiet?.activeTrait === "social" ? 1.25 : 1.0;
    if (rel) rel.affinity = Math.min(100, rel.affinity + Math.round(10 * socialMult));
    SimsLifestyleEngine.applyAction(this.state.motives, { social: 12, fun: 8 });
    this.awardSkill("athletics", 16);
    c.index += 1;
    if (c.index >= c.stops.length) {
      c.completed = true;
      c.active = false;
      this.state.coins += 20;
      this.audio.fanfare();
      this.saveLocal();
      return { done: true, msg: `📮 All 3 parcels delivered! +🪙${streakPay + 20} Courier Streak Bonus!` };
    }
    const nextLocal = LOCALS_CATALOG.find((x) => x.id === c.stops[c.index]);
    this.audio.skillProc();
    this.saveLocal();
    return { done: false, msg: `📮 Parcel delivered (+🪙${streakPay})! Next stop: ${nextLocal?.name} (${c.index + 1}/3)` };
  }

  completeLighthouseShift({ shipsGuided = 0, isNight = false }) {
    const lh = this.state.lighthouse;
    if (lh.litToday) return { ok: false, msg: "Lighthouse beacon already tended today!" };
    lh.litToday = true;
    lh.shipsGuided = (lh.shipsGuided || 0) + shipsGuided;
    const basePay = isNight ? 32 : 16;
    const coins = Math.max(15, shipsGuided * basePay + (shipsGuided >= 3 && isNight ? 25 : 0));
    this.state.coins += coins;
    this.awardSkill("foraging", 14 + shipsGuided * 6);
    if (isNight && shipsGuided >= 2) {
      lh.tradeBuffActive = true;
    }
    this.audio.fanfare();
    this.saveLocal();
    return {
      ok: true,
      coins,
      msg: isNight
        ? `🗼 Night Shift complete! Guided ${shipsGuided}/3 ships (+🪙${coins})${shipsGuided >= 2 ? " · +15% Trade & Dawn Beach Salvage unlocked!" : ""}`
        : `🗼 Daytime lens drill done! Guided ${shipsGuided}/3 boats (+🪙${coins}). Return after 17:00 for full Night Shift rewards!`,
    };
  }

  collectSalvage(spotId) {
    const spot = (this.state.lighthouse?.salvageSpots || []).find((s) => s.id === spotId && !s.found);
    if (!spot) return { ok: false, msg: "Crate already collected!" };
    spot.found = true;
    this.state.coins += spot.coins;
    this.state.inventory[spot.drop] = (this.state.inventory[spot.drop] || 0) + spot.qty;
    this.audio.skillProc();
    this.saveLocal();
    return { ok: true, msg: `📦 Beach Salvage! +${spot.qty} ${spot.drop} & +🪙${spot.coins}` };
  }

  sleepNextDay() {
    this.state.day += 1;
    if ((this.state.day - 1) % 7 === 0) this.state.seasonIdx = (this.state.seasonIdx + 1) % SEASONS.length;
    this.state.weather = WEATHERS[Math.floor(Math.random() * WEATHERS.length)];
    const hasBed = Boolean(this.state.workshop?.comfy_bed);
    const isSturdy = this.state.pipDiet?.activeTrait === "sturdy";
    SimsLifestyleEngine.applyAction(this.state.motives, { energy: 100, comfort: hasBed ? 60 : 40, fun: hasBed ? 15 : 0, hunger: isSturdy ? -5 : -12 });
    if (hasBed) this.state.pet.happiness = Math.min(100, (this.state.pet.happiness || 75) + 12);
    if (this.state.workshop?.eco_sprinkler) {
      this.state.inventory.herb = (this.state.inventory.herb || 0) + 1;
      this.state.inventory.berry = (this.state.inventory.berry || 0) + 1;
    }

    const tradeRes = EconomyEngine.tickDailyMarket(this.state.economy, this.state.weather, this.seasonName, this.state.civ);
    const civRes = CivEngine.advanceDay(this.state.civ, this.state.economy.loyalty);
    const farmEco = SporeFarmEngine.tickDay(this.state.sporeFarm, this.state.weather, { hasSprinkler: Boolean(this.state.workshop?.eco_sprinkler) });
    const perks = this.getVillagerPerks();
    const lh = this.state.lighthouse || { litToday: false, tradeBuffActive: false, salvageSpots: [] };
    const tradeMult = perks.tradeGoldMult * (lh.tradeBuffActive ? 1.15 : 1.0);
    const dailyGold = Math.round(civRes.yields.gold * perks.civGoldMult) + Math.round(tradeRes.routeGold * tradeMult);
    this.state.coins += dailyGold;

    const morningNotes = [];
    if (lh.tradeBuffActive) {
      lh.salvageSpots = [
        { id: "salv_1", x: 1620, y: 1515, label: "Washed-Up Timber Crate", drop: "wood",      qty: 4, coins: 22, found: false },
        { id: "salv_2", x: 1785, y: 1500, label: "Harbor Salvage Chest",   drop: "copperOre", qty: 2, coins: 30, found: false },
      ];
      morningNotes.push("🗼 Lighthouse +15% Trade & 2 Beach Salvage crates washed ashore!");
    } else {
      lh.salvageSpots = [];
    }
    lh.litToday = false;
    lh.tradeBuffActive = false;

    for (const sid of perks.careSenders) {
      const g = VILLAGER_PERKS[sid]?.gift;
      if (!g) continue;
      for (const [k, q] of Object.entries(g)) {
        if (k === "coins") this.state.coins += q;
        else this.state.inventory[k] = (this.state.inventory[k] || 0) + q;
      }
    }
    if (perks.careSenders.length) morningNotes.push(`💌 ${perks.careSenders.length} Villager Care Package(s) arrived!`);
    if (perks.helpers.includes("clara")) this.state.economy.loyalty = Math.min(100, (this.state.economy.loyalty || 75) + 5);
    if (perks.helpers.includes("marcus")) this.state.coins += 30;
    if (perks.helpers.includes("tessa")) this.state.inventory.ironOre = (this.state.inventory.ironOre || 0) + 1;
    if (perks.helpers.includes("bruno")) this.state.inventory.herb = (this.state.inventory.herb || 0) + 2;
    if (perks.helpers.includes("mira")) this.state.coins += 25;

    this.state.townBoard = createDailyBulletin(this.state.day);

    if (this.state.day % 2 === 0 && !this.state.civ.pendingDecisionId) {
      const nextDec = ISLAND_DECISIONS.find((d) => !this.state.civ.resolvedDecisions[d.id]);
      if (nextDec) this.state.civ.pendingDecisionId = nextDec.id;
    }
    this.spawnDailyNodes();
    this.audio.forage();
    this.saveLocal();
    return `Day ${this.state.day} (${this.seasonName} · ${this.state.weather})! +${dailyGold} Gold · Farm T${farmEco.tScore}. ${[...civRes.notes, ...morningNotes].join(" ")}`;
  }
}

const audio = new AudioEngine();
let activeTab = "island", activeAct = "lunch", studioSubTab = "player", previewWalking = true;
const toast = (msg) => { const el = document.getElementById("island-toast"); if (el) el.textContent = msg; };

const modalEl = document.getElementById("context-modal"), modalBody = document.getElementById("context-modal-body");
const closeModal = () => modalEl.classList.remove("open");
const openModal = (html, bind) => { modalBody.innerHTML = html; modalEl.classList.add("open"); bind?.(modalBody); };
modalEl.addEventListener("click", (e) => { if (e.target === modalEl) closeModal(); });

const game = new SuncrestGame(audio, () => renderAllUI());

// Popup for greyed-out future modules (Futsal, 8-Ball Pool, Putt Party)
function showPlannedPopup(featureName) {
  audio.forage();
  openModal(`
    <div style="text-align:center; padding:8px 4px;">
      <div style="font-size:2.4rem; margin-bottom:6px;">🚧</div>
      <h2 style="margin:0 0 8px;">Planned for future update</h2>
      <p style="color:var(--ink-soft); margin:0 0 16px;"><b>${featureName}</b> is currently fenced off for renovations and is <b>planned for a future update</b>.</p>
      <button id="m-close" class="btn green">Got it</button>
    </div>
  `, (m) => { m.querySelector("#m-close").onclick = closeModal; });
}

// Hidden Aquatic Update Easter Egg (Brass Diving Bell off Harbor Pier)
function showAquaticEasterEgg() {
  audio.fanfare();
  let bonusLine = "";
  if (!game.state.secrets.aquaticFound) {
    game.state.secrets.aquaticFound = true;
    game.state.civ.eraScore += 2;
    game.state.civ.historicMoments.unshift("🫧 Discovered the Submerged Brass Diving Bell off Harbor Pier (+2 Era Score)");
    game.saveLocal();
    bonusLine = `<div class="stat-pill" style="margin-bottom:12px; background:#dcf2e7; border-color:#206a62;">✨ Secret Discovered! +2 Era Score</div>`;
  }
  openModal(`
    <div style="text-align:center;">
      <div style="font-size:2.6rem;">🤿🫧🐠</div>
      <h2 style="margin:6px 0;">Sunken Blueprint: Project Deep Tide</h2>
      ${bonusLine}
    </div>
    <div class="card" style="background:#e8f4f8; border-color:#2b7da8; font-size:0.9rem; line-height:1.55;">
      You pull a salt-crusted brass tube from the bubbling diving bell off the pier. Inside is a waterproof blueprint stamped <b>"HARBOR SURVEY — PHASE II"</b>:<br/><br/>
      <i>"Reef charts complete. Oxygen tanks, coral reef diving, deep-sea fishing charters, sunken treasure trenches, and aquatic companions are currently in preparation beneath Suncrest's waves..."</i>
    </div>
    <p style="font-size:0.82rem; color:var(--ink-soft); text-align:center;">You found the secret teaser for the upcoming <b>Diving, Fishing & Aquatic Update</b>!</p>
    <div style="text-align:center;"><button id="m-close" class="btn green">Tuck Blueprint Away</button></div>
  `, (m) => { m.querySelector("#m-close").onclick = closeModal; });
}

// Mode Launcher Modal (Survival vs Creative)
function openModeModal() {
  openModal(`
    <h2 style="margin-top:0;">🏝 Welcome to Suncrest Isle — Choose Mode</h2>
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:12px;">
      <div class="card">
        <h3>🌱 Survival (Island Builder)</h3>
        <p style="font-size:0.84rem;">Start from Day 1 with 150 coins. Gather resources, balance lifestyle motives, grow your Eco-Farm, befriend locals, and advance through Civ Eras.</p>
        <button id="m-surv" class="btn green" style="width:100%;">Start Survival</button>
      </div>
      <div class="card">
        <h3>✨ Creative (Sandbox Test)</h3>
        <p style="font-size:0.84rem;">Everything unlocked immediately: 9,999 coins, all Techs, Civics, Districts, Crystal Tools, and zero motive drain to freely customize and test.</p>
        <button id="m-crea" class="btn gold" style="width:100%;">Start Creative</button>
      </div>
    </div>
  `, (m) => {
    m.querySelector("#m-surv").onclick = () => { game.switchGameMode("survival"); closeModal(); toast("Survival Mode started!"); };
    m.querySelector("#m-crea").onclick = () => { game.switchGameMode("creative"); closeModal(); toast("Creative Mode unlocked!"); };
  });
}
document.getElementById("btn-switch-mode").onclick = openModeModal;

// Engines
const islandEngine = new LivingIslandEngine(document.getElementById("island-canvas"), game, {
  onOpenTab: (t) => openSmartDestination(t),
  onTalkLocal: (id, agent) => openLocalModal(id, agent),
  onOpenPlot: (plotId) => openPlotModal(plotId),
  onOpenCottage: () => openCottageModal(),
  onOpenWorkshop: () => openWorkshopModal(),
  onOpenBulletin: () => openBulletinModal(),
  onLighthouseFinish: (res) => { const out = game.completeLighthouseShift(res); toast(out.msg); },
  onPlannedFeature: (name) => showPlannedPopup(name),
  onAquaticEasterEgg: () => showAquaticEasterEgg(),
  onToast: toast,
});

const lunchEngine = new OvercookedLunchEngine(
  document.getElementById("lunch-canvas"), audio,
  ({ earned, served, goalMet, farmFreshUsed = 0, takeHomeMeals = 0, repGained = 0, moraleBoost = 0 }) => {
    const brunoPay = Math.round(earned * game.getVillagerPerks().bistroPayMult);
    game.state.coins += brunoPay;
    game.state.bistro.shiftsDone = (game.state.bistro.shiftsDone || 0) + 1;
    game.trackBulletinTask("bistro");
    game.state.bistro.rep = (game.state.bistro.rep || 0) + repGained;
    if (takeHomeMeals > 0) {
      const chowders = Math.floor(takeHomeMeals / 2);
      const sandwiches = takeHomeMeals - chowders;
      game.state.inventory.chowder = (game.state.inventory.chowder || 0) + chowders;
      game.state.inventory.sandwich = (game.state.inventory.sandwich || 0) + sandwiches;
    }
    if (moraleBoost > 0) {
      game.state.pet.happiness = Math.min(100, (game.state.pet.happiness || 70) + moraleBoost);
      if (game.state.motives) {
        game.state.motives.social = Math.min(100, (game.state.motives.social || 60) + moraleBoost);
        game.state.motives.fun = Math.min(100, (game.state.motives.fun || 60) + Math.round(moraleBoost * 0.7));
      }
    }
    game.awardSkill("cooking", 18 + served * 7 + farmFreshUsed * 4);
    game.completeTutorial("lunch_rush");
    CivEngine.triggerBoost(game.state.civ, "inspiration", "lunch_shift");
    game.saveLocal();
    renderBistroPanel();
    const extras = [
      goalMet ? "Goal Bonus" : "",
      farmFreshUsed ? `${farmFreshUsed} Farm-Fresh` : "",
      takeHomeMeals ? `+${takeHomeMeals} Take-Home Meals` : "",
      repGained ? `+${repGained} Bistro Rep` : "",
    ].filter(Boolean).join(" · ");
    toast(`Bistro shift done! Served ${served} (+🪙${earned})${extras ? " — " + extras : ""}`);
  },
  (h) => {
    const hud = document.getElementById("lunch-hud");
    if (hud) {
      hud.textContent = h.active
        ? `⏱ ${Math.ceil(h.timeLeft)}s · Served ${h.served}/${h.teamGoal} · Combo x${h.combo} · 🪙${h.earned}${h.farmFreshUsed ? " · 🌱" + h.farmFreshUsed : ""}`
        : `Seaside Bistro Ready · Last Shift: 🪙${h.earned}`;
    }
  }
);
lunchEngine.setContext({
  getInventory: () => game.state.inventory || {},
  consumeInventory: (item, qty = 1) => {
    const cur = game.state.inventory?.[item] || 0;
    if (cur < qty) return false;
    game.state.inventory[item] = cur - qty;
    return true;
  },
  getUpgrades: () => game.state.bistro?.upgrades || {},
  usePantry: game.state.bistro?.usePantry !== false,
});

function buildCompanionDerbySpec() {
  const st = game.state;
  return {
    enabled: Boolean(st.derby?.enterPip),
    name: st.custom?.pet?.name || "Pip",
    color: st.custom?.pet?.primaryColor || "#206a62",
    racingLv: st.skills?.racing?.level || 1,
    athleticsLv: st.skills?.athletics?.level || 1,
    happiness: st.pet?.happiness ?? 80,
    dietTrait: st.pipDiet?.activeTrait || null,
  };
}

const derby = new UmaDerbyEngine(document.getElementById("derby-canvas"), audio, ({ order, payout, companionRank }) => {
  const st = game.state;
  st.derby.racesRun = (st.derby.racesRun || 0) + 1;
  const perks = game.getVillagerPerks();
  const boostedPayout = Math.round(payout * perks.derbyPayMult);
  let ribbonNote = "";

  if (companionRank === 1) {
    st.derby.ribbons.gold += 1;
    st.civ.eraScore = (st.civ.eraScore || 0) + 6;
    st.pet.happiness = Math.min(100, (st.pet.happiness || 75) + 18);
    ribbonNote = " · 🥇 GOLD RIBBON (+6 Era Score, Track Stride unlocked)!";
  } else if (companionRank === 2) {
    st.derby.ribbons.silver += 1;
    st.civ.eraScore = (st.civ.eraScore || 0) + 3;
    ribbonNote = " · 🥈 Silver Ribbon (+3 Era Score)!";
  } else if (companionRank === 3) {
    st.derby.ribbons.bronze += 1;
    st.civ.eraScore = (st.civ.eraScore || 0) + 2;
    ribbonNote = " · 🥉 Bronze Ribbon (+2 Era Score)!";
  }

  if (boostedPayout > 0) {
    const won = game.awardPrize(boostedPayout, "racing", 28);
    toast(`Derby Winner ${order[0].name}! Won +🪙${won}${perks.derbyPayMult > 1 ? " (Mira +15%)" : ""}!${ribbonNote}`);
  } else {
    game.awardSkill("racing", companionRank > 0 && companionRank <= 3 ? 22 : 12);
    game.saveLocal();
    toast(`Derby finished! 1st: ${order[0].name}.${ribbonNote}`);
  }
  renderDerbyUI();
});
derby.resetCard(buildCompanionDerbySpec());

const casino = new CasinoDenController(document.getElementById("casino-mount"), game, audio);

// Smart Navigation (Futsal, Pool, Golf route to Planned popup)
const PLANNED_MAP = { futsal: "Futsal 5v5", pool: "8-Ball Pool", golf: "Putt Party Golf" };
const ACT_SET = new Set(["lunch", "derby", "casino"]);
function openSmartDestination(dest) {
  if (PLANNED_MAP[dest]) { showPlannedPopup(PLANNED_MAP[dest]); return; }
  if (ACT_SET.has(dest)) { switchTab("activities"); switchActivity(dest); }
  else switchTab(dest);
}

function switchTab(target) {
  activeTab = target;
  document.querySelectorAll("#tab-strip .tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === activeTab));
  document.querySelectorAll(".tab-view").forEach((v) => { v.style.display = v.id === `view-${activeTab}` ? "block" : "none"; });
  if (activeTab === "civ") renderCivTab();
  if (activeTab === "market") renderMarketTab();
  if (activeTab === "farm") renderSporeFarmTab();
  if (activeTab === "creator") renderStudioControls();
  if (activeTab === "readme") renderReadmeTab();
  if (activeTab === "activities") switchActivity(activeAct);
}

function switchActivity(act) {
  if (act === "derby") {
    const chk = game.canPlaySports();
    if (!chk.ok) { alert(chk.reason); return; }
  }
  activeAct = act;
  document.querySelectorAll("#act-subtabs .tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.act === activeAct));
  document.querySelectorAll(".act-pane").forEach((p) => { p.style.display = p.id === `act-${activeAct}` ? "block" : "none"; });
  if (activeAct === "derby") renderDerbyUI();
  if (activeAct === "casino") casino.render();
}

document.getElementById("tab-strip").addEventListener("click", (e) => { const b = e.target.closest(".tab-btn"); if (b) switchTab(b.dataset.tab); });
document.getElementById("act-subtabs").addEventListener("click", (e) => {
  const b = e.target.closest(".tab-btn");
  if (!b) return;
  if (b.dataset.planned) { showPlannedPopup(b.dataset.planned); return; }
  if (b.dataset.act) switchActivity(b.dataset.act);
});

// Keyboard Controls (Island + Overcooked P1/P2)
window.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
  if (activeTab === "island") {
    islandEngine.keys.add(e.code);
    if (e.code === "KeyE" || e.code === "Space") { e.preventDefault(); islandEngine.triggerNearestInteract(); }
  } else if (activeTab === "activities" && activeAct === "lunch") {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    lunchEngine.keys.add(e.code);
    if ((e.code === "KeyE" || e.code === "Space") && !e.repeat) lunchEngine.interactChef(lunchEngine.chefs[0]);
    if (e.code === "Enter" && !e.repeat && lunchEngine.chefs[1]) lunchEngine.interactChef(lunchEngine.chefs[1]);
  }
});
window.addEventListener("keyup", (e) => {
  islandEngine.keys.delete(e.code);
  lunchEngine.keys.delete(e.code);
});

// Town Council Decision Modal
document.getElementById("btn-decision-alert").onclick = () => {
  const dec = ISLAND_DECISIONS.find((d) => d.id === game.state.civ.pendingDecisionId);
  if (!dec) return;
  openModal(`
    <h2>📜 Town Council Dilemma</h2>
    <p style="color:var(--ink-soft); margin-top:-6px;">Brought by <b>${dec.speaker}</b></p>
    <p>${dec.prompt}</p>
    <div style="display:flex; flex-direction:column; gap:8px;">
      ${dec.choices.map((c, i) => `<button class="btn ${i === 0 ? "green" : "gold"}" data-idx="${i}"><b>${c.label}</b><br/><span style="font-size:0.78rem; font-weight:500;">${c.effectText}</span></button>`).join("")}
    </div>
  `, (m) => {
    m.querySelectorAll("button[data-idx]").forEach((b) => {
      b.onclick = () => {
        const ch = dec.choices[Number(b.dataset.idx)];
        ch.apply(game);
        game.state.civ.resolvedDecisions[dec.id] = true;
        game.state.civ.pendingDecisionId = null;
        game.state.civ.historicMoments.unshift(`⚖️ Council Decree: ${dec.title} → ${ch.label}`);
        audio.fanfare(); game.saveLocal(); closeModal(); toast(`Council Decree enacted: ${ch.label}!`);
      };
    });
  });
};

// Cottage Lifestyle Modal
function openCottageModal() {
  openModal(`
    <h2>🏡 Your Coastal Cottage</h2>
    <p>Recharge your lifestyle motives or rest until tomorrow morning.</p>
    <div style="display:flex; flex-direction:column; gap:8px;">
      <button id="c-bath" class="btn gold">🛁 Warm Cedar Bath (+100 Hygiene, +30 Comfort)</button>
      <button id="c-nap" class="btn ghost">🛋️ Reading & Music Lounge (+35 Comfort, +25 Fun)</button>
      <button id="c-sleep" class="btn green">🌙 Sleep Until Tomorrow (Advance Day, Civ Yields & Market)</button>
    </div>
  `, (m) => {
    m.querySelector("#c-bath").onclick = () => { SimsLifestyleEngine.applyAction(game.state.motives, { hygiene: 100, comfort: 30 }); audio.forage(); game.saveLocal(); closeModal(); toast("Feeling refreshed!"); };
    m.querySelector("#c-nap").onclick = () => { SimsLifestyleEngine.applyAction(game.state.motives, { comfort: 35, fun: 25, energy: 20 }); audio.forage(); game.saveLocal(); closeModal(); toast("Relaxed and inspired!"); };
    m.querySelector("#c-sleep").onclick = () => { toast(game.sleepNextDay()); islandEngine.timeOfDay = 7.5; closeModal(); };
  });
}

// Spore Eco-Farm UI
function renderSporeFarmTab() {
  const farm = game.state.sporeFarm, eco = SporeFarmEngine.evaluateEcosystem(farm), inv = game.state.inventory;
  const hasSprinkler = Boolean(game.state.workshop?.eco_sprinkler);
  const el = document.getElementById("farm-panel");
  const heirloomBadges = Object.values(HEIRLOOM_META).map((h) =>
    `<span class="stat-pill" title="${h.desc}">${h.icon} ${h.name}: <b>${inv[h.id] || 0}</b></span>`
  ).join(" ");

  el.innerHTML = `
    <div class="card" style="margin-bottom:10px;">
      <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:8px;">
        <div>
          <b>🌍 Terrascore: T${eco.tScore}</b> · ${eco.balanced ? "✅ Food Web Balanced" : "⚠️ Need more Flora!"} · Heirloom Odds: <b>${Math.round(eco.mutChance * 100)}%</b>
          ${eco.pollinatorSynergy ? " · 🐝 Pollinator Synergy Active!" : ""}
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button class="btn ghost" data-tf="water">💧 Water (+14%)</button>
          <button class="btn ghost" data-tf="compost">🪴 Compost (+14%)</button>
          <button class="btn ghost" data-tf="sunlamp">☀️ Sunlamp</button>
          <button id="btn-farm-windbreak" class="btn ${farm.windbreak ? "ghost" : "gold"}" ${farm.windbreak ? "disabled" : ""}>${farm.windbreak ? "✓ Timber Windbreak Built" : "🪵 Build Windbreak (10w + 🪙40)"}</button>
        </div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:8px;">
        <div>
          <div style="font-size:0.76rem; font-weight:700; margin-bottom:3px;">💧 Moisture: ${Math.round(farm.moisture)}% ${hasSprinkler ? "(💦 Workshop Sprinkler Auto-Care)" : ""}</div>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, farm.moisture)}%;"></div></div>
        </div>
        <div>
          <div style="font-size:0.76rem; font-weight:700; margin-bottom:3px;">🌿 Fertility: ${Math.round(farm.fertility)}% · Weather: <b>${game.state.weather}</b></div>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, farm.fertility)}%;"></div></div>
        </div>
      </div>
      <div style="font-size:0.78rem; color:var(--ink-soft);">${farm.lastWeatherNote || "Maintain Moisture & Fertility to unlock T2/T3 Heirloom crops."}</div>
    </div>

    <div class="card" style="margin-bottom:10px;">
      <div style="font-weight:800; font-size:0.82rem; color:var(--teal-dark); margin-bottom:6px;">✨ Heirloom Harvests & Farm-to-Island Prep</div>
      <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">${heirloomBadges}</div>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:8px;">
        ${FARM_CRAFT_RECIPES.map((r) => `
          <div style="background:var(--surface); border:1.5px solid var(--border); border-radius:10px; padding:8px; display:flex; flex-direction:column; justify-content:space-between; gap:6px;">
            <div>
              <div style="font-weight:800; font-size:0.82rem;">${r.icon} ${r.name}</div>
              <div style="font-size:0.74rem; color:var(--ink-soft);">${r.desc}</div>
            </div>
            <button class="btn green" data-farm-craft="${r.id}">Prepare</button>
          </div>
        `).join("")}
      </div>
    </div>

    <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:10px;">
      ${farm.slots.map((s) => {
        const sp = s.species ? ECO_SPECIES[s.species] : null;
        const hm = sp?.heirloom ? HEIRLOOM_META[sp.heirloom] : null;
        return `<div class="card" style="text-align:center; background:${sp ? (s.mutated ? "#fef3c7" : "#e8f3ee") : "#fff"};">
          <div style="font-size:1.8rem;">${sp ? sp.icon : "➕"}</div>
          <div style="font-weight:700; font-size:0.85rem;">${sp ? sp.name : "Empty Biome Slot"}</div>
          <div style="font-size:0.76rem; color:var(--ink-soft);">${sp ? (sp.role === "flora" ? `Growth: ${s.growth}% ${s.mutated ? `✨${hm ? hm.icon + " HEIRLOOM" : "MUTATED"}` : ""}` : `${sp.role.toUpperCase()} Stabilizer`) : "Select species below"}</div>
          ${sp && sp.role === "flora" && s.growth >= 100
            ? `<button class="btn green" style="margin-top:6px; width:100%;" data-harv="${s.id}">Harvest${s.mutated ? " Heirloom!" : "!"}</button>`
            : `<select data-plant="${s.id}" style="margin-top:6px; width:100%;"><option value="">${sp ? "Replace Species..." : "Introduce Species..."}</option>${Object.values(ECO_SPECIES).map((x) => `<option value="${x.id}" ${x.tier > eco.tScore + 1 && game.state.mode !== "creative" ? "disabled" : ""}>${x.icon} ${x.name} (${x.role} · 🪙${x.cost})</option>`).join("")}</select>`}
        </div>`;
      }).join("")}
    </div>
  `;
  el.querySelectorAll("button[data-tf]").forEach((b) => { b.onclick = () => { SporeFarmEngine.terraform(farm, b.dataset.tf); game.trackBulletinTask("farm"); audio.forage(); game.saveLocal(); renderSporeFarmTab(); }; });
  el.querySelectorAll("button[data-harv]").forEach((b) => { b.onclick = () => { const r = SporeFarmEngine.harvestSlot(farm, Number(b.dataset.harv), game.state.inventory); audio.fanfare(); game.saveLocal(); toast(r.msg); renderSporeFarmTab(); }; });
  el.querySelector("#btn-farm-windbreak").onclick = () => { const r = SporeFarmEngine.buildWindbreak(farm, game.state); if (r.ok) audio.fanfare(); game.saveLocal(); toast(r.msg); renderSporeFarmTab(); };
  el.querySelectorAll("[data-farm-craft]").forEach((b) => {
    b.onclick = () => {
      const r = SporeFarmEngine.craftFarmGood(b.dataset.farmCraft, game.state);
      if (r.ok) { audio.fanfare(); game.saveLocal(); renderBistroPanel(); }
      toast(r.msg);
      renderSporeFarmTab();
    };
  });
  el.querySelectorAll("select[data-plant]").forEach((sel) => {
    sel.onchange = () => {
      const sp = ECO_SPECIES[sel.value]; if (!sp) return;
      if (game.state.mode !== "creative" && game.state.coins < sp.cost) { alert("Not enough coins!"); return; }
      if (game.state.mode !== "creative") game.state.coins -= sp.cost;
      const slot = farm.slots[Number(sel.dataset.plant)];
      slot.species = sp.id; slot.growth = 25; slot.mutated = false;
      audio.forage(); game.saveLocal(); renderSporeFarmTab();
    };
  });
}

// Local Dialogue & District Builder Modals
function openLocalModal(localId, agent) {
  const l = LOCALS_CATALOG.find((x) => x.id === localId), rel = game.state.economy.locals[localId];
  game.state.economy.metLocals[localId] = true;
  if (Object.keys(game.state.economy.metLocals).length >= 3) CivEngine.triggerBoost(game.state.civ, "eureka", "meet_locals");

  const mailRes = game.deliverCourierParcel(localId);
  if (mailRes) {
    agent?.remember("Received a Harbor Postmaster parcel!");
    toast(mailRes.msg);
  }

  const socialMult = game.state.pipDiet?.activeTrait === "social" ? 1.25 : 1.0;
  if (!rel.talkedToday) {
    rel.talkedToday = true;
    rel.affinity = Math.min(100, rel.affinity + Math.round(8 * socialMult));
    SimsLifestyleEngine.applyAction(game.state.motives, { social: 18, fun: 6 });
    agent?.remember(`Chatted with ${game.state.custom.player.name}`);
    audio.petVoice(1.0, true);
  }
  game.saveLocal();

  const heartLv = getHeartLevel(rel.affinity);
  const hearts = "❤️".repeat(heartLv) + "🤍".repeat(5 - heartLv);
  const perkInfo = VILLAGER_PERKS[localId];
  const sup = game.state.townBoard?.supply;
  const hasSupplyForLocal = sup && !sup.claimed && sup.localId === localId;
  const giftable = Object.entries(game.state.inventory).filter(([, q]) => q > 0);

  openModal(`
    <div style="display:flex; justify-content:space-between; align-items:center;"><h2 style="margin:0;">${l.name} (${l.role})</h2><button class="icon-btn secondary" id="m-close">✕</button></div>
    <div style="margin:6px 0;">Bond: ${hearts} (${rel.affinity}/100) · Fav Gift: <b>${l.favGift}</b> · Activity: <i>${agent?.goal?.label || l.role}</i></div>
    ${mailRes ? `<div class="card" style="background:#dcfce7; border-color:#16a34a; margin-bottom:8px; font-weight:700;">${mailRes.msg}</div>` : ""}
    <div class="card" style="background:#fff; margin-bottom:10px;">${EconomyEngine.getLocalDialogue(localId, game.state)}</div>
    ${perkInfo ? `<div class="card" style="margin-bottom:10px; font-size:0.78rem;">
      <div style="font-weight:800; color:var(--teal-dark); margin-bottom:4px;">Friendship Perks</div>
      <div style="opacity:${heartLv >= 3 ? 1 : 0.55};">${heartLv >= 3 ? "✅" : "🔒"} <b>3 Hearts:</b> ${perkInfo.h3}</div>
      <div style="opacity:${heartLv >= 4 ? 1 : 0.55};">${heartLv >= 4 ? "✅" : "🔒"} <b>4 Hearts:</b> ${perkInfo.h4}</div>
      <div style="opacity:${heartLv >= 5 ? 1 : 0.55};">${heartLv >= 5 ? "✅" : "🔒"} <b>5 Hearts:</b> ${perkInfo.h5}</div>
    </div>` : ""}
    ${hasSupplyForLocal ? `<div style="margin-bottom:10px;"><button id="btn-local-supply" class="btn green" style="width:100%;">📦 Turn In Bulletin Order: ${sup.qty} ${sup.item} (+🪙${sup.rewardCoins})</button></div>` : ""}
    <div style="display:flex; flex-wrap:wrap; gap:6px;">
      ${!rel.giftedToday && giftable.length ? giftable.slice(0, 6).map(([k, q]) => `<button class="btn ghost" data-gift="${k}">🎁 Gift ${k} (${q})</button>`).join("") : `<span class="stat-pill">Gifted today!</span>`}
    </div>
  `, (m) => {
    m.querySelector("#m-close").onclick = closeModal;
    const supBtn = m.querySelector("#btn-local-supply");
    if (supBtn) {
      supBtn.onclick = () => {
        const res = game.claimSupplyQuest();
        toast(res.msg);
        if (res.ok) openLocalModal(localId, agent);
      };
    }
    m.querySelectorAll("button[data-gift]").forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.gift; game.state.inventory[k] -= 1; rel.giftedToday = true;
        const gain = Math.round((k === l.favGift ? 24 : 12) * socialMult);
        rel.affinity = Math.min(100, rel.affinity + gain);
        agent?.remember(`Loved the ${k} gift!`);
        if (++game.state.economy.giftsGivenCount >= 2) CivEngine.triggerBoost(game.state.civ, "inspiration", "gift_local");
        audio.fanfare(); game.saveLocal(); openLocalModal(localId, agent);
      };
    });
  });
}

function openBulletinModal() {
  const st = game.state;
  const tb = st.townBoard || createDailyBulletin(st.day);
  const sup = tb.supply, tsk = tb.task, c = tb.courier;
  const supLocal = LOCALS_CATALOG.find((x) => x.id === sup.localId);
  const nextStop = c.stops[c.index] ? LOCALS_CATALOG.find((x) => x.id === c.stops[c.index]) : null;
  const lh = st.lighthouse || {};
  const perks = game.getVillagerPerks();
  const activePerks = [
    perks.civGoldMult > 1 ? "Mayor Clara (+12% Civ Gold)" : "",
    perks.tradeGoldMult > 1 ? "Marcus (+15% Trade Gold)" : "",
    perks.craftCostMult < 1 ? "Tessa (-15% Craft Coins)" : "",
    perks.bistroPayMult > 1 ? "Chef Bruno (+12% Bistro Pay)" : "",
    perks.skillXpMult > 1 ? "Coach Cole (+15% Skill XP)" : "",
    perks.derbyPayMult > 1 ? "Mira (+15% Derby Pay)" : "",
  ].filter(Boolean);

  openModal(`
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <h2 style="margin:0;">📋 Suncrest Town Bulletin & Jobs</h2>
      <button class="icon-btn secondary" id="tb-close">✕</button>
    </div>
    <p style="font-size:0.82rem; color:var(--ink-soft); margin:6px 0 10px;">Day ${st.day} town notices, Postmaster parcel runs, and Lighthouse status.</p>

    <div class="card" style="margin-bottom:8px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <div>
          <div style="font-weight:800; color:var(--teal-dark);">📦 Supply Request — ${sup.title}</div>
          <div style="font-size:0.78rem; color:var(--ink-soft);">For ${supLocal?.name}: Bring <b>${sup.qty} ${sup.item}</b> (Have: ${st.inventory[sup.item] || 0}) · Reward: 🪙${sup.rewardCoins} & +${sup.affinity} Affinity</div>
        </div>
        <button id="tb-claim-sup" class="btn ${sup.claimed ? "ghost" : "green"}" ${sup.claimed ? "disabled" : ""}>${sup.claimed ? "✓ Done" : "Deliver"}</button>
      </div>
    </div>

    <div class="card" style="margin-bottom:8px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <div>
          <div style="font-weight:800; color:var(--teal-dark);">⭐ Daily Task — ${tsk.title}</div>
          <div style="font-size:0.78rem; color:var(--ink-soft);">Progress: <b>${tsk.progress || 0}/${tsk.goal}</b> · Reward: 🪙${tsk.rewardCoins} & +${tsk.bonusQty} ${tsk.bonusItem}</div>
        </div>
        <button id="tb-claim-tsk" class="btn ${tsk.claimed ? "ghost" : "gold"}" ${tsk.claimed || (tsk.progress || 0) < tsk.goal ? "disabled" : ""}>${tsk.claimed ? "✓ Claimed" : "Claim"}</button>
      </div>
    </div>

    <div class="card" style="margin-bottom:8px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <div>
          <div style="font-weight:800; color:var(--teal-dark);">📮 Harbor Postmaster Courier Run</div>
          <div style="font-size:0.78rem; color:var(--ink-soft);">${c.completed ? "All 3 parcels delivered today!" : c.active ? `Active! Deliver parcel ${c.index + 1}/3 to <b>${nextStop?.name}</b> (look for 📮 on the island!).` : "Deliver 3 parcels across Suncrest Isle for streak gold (+🪙135 total) & villager affinity."}</div>
        </div>
        <button id="tb-start-mail" class="btn ${c.completed || c.active ? "ghost" : "green"}" ${c.completed || c.active ? "disabled" : ""}>${c.completed ? "✓ Done" : c.active ? "In Progress" : "Accept Run"}</button>
      </div>
    </div>

    <div class="card" style="margin-bottom:10px; font-size:0.78rem;">
      <div><b>🗼 Lighthouse Night Shift:</b> ${lh.litToday ? "Beacon tended today ✅" : "Visit Suncrest Lighthouse on the SE headland after 17:00 for +15% next-day Trade & Dawn Beach Salvage!"}</div>
      <div style="margin-top:4px;"><b>❤️ Active Villager Perks:</b> ${activePerks.length ? activePerks.join(" · ") : "Reach 3 Hearts (60 Affinity) with locals to unlock permanent island perks!"}</div>
    </div>
  `, (m) => {
    m.querySelector("#tb-close").onclick = closeModal;
    m.querySelector("#tb-claim-sup").onclick = () => { const r = game.claimSupplyQuest(); toast(r.msg); openBulletinModal(); };
    m.querySelector("#tb-claim-tsk").onclick = () => { const r = game.claimTaskQuest(); toast(r.msg); openBulletinModal(); };
    m.querySelector("#tb-start-mail").onclick = () => { const r = game.startCourierRun(); toast(r.msg); closeModal(); };
  });
}

function openPlotModal(plotId) {
  const plot = DISTRICT_PLOTS.find((p) => p.id === plotId), existing = game.state.civ.plots[plotId];
  if (existing) {
    const d = DISTRICTS[existing], adj = CivEngine.calcPlotAdjacency(plotId, existing, game.state.civ.plots);
    openModal(`<h2>${d.icon} ${d.name}</h2><p>${d.desc}</p><div class="card">Adjacency Bonus: <b>+${adj}/day</b></div><button class="btn ghost" style="margin-top:8px;" id="m-close">Close</button>`, (m) => { m.querySelector("#m-close").onclick = closeModal; });
    return;
  }
  const cards = Object.values(DISTRICTS).map((d) => {
    const ok = game.state.mode === "creative" || ((!d.reqTech || game.state.civ.unlockedTechs[d.reqTech]) && (!d.reqCivic || game.state.civ.unlockedCivics[d.reqCivic]) && (!d.coastOnly || plot.features.includes("coast")) && game.state.coins >= d.cost.coins);
    const adj = CivEngine.calcPlotAdjacency(plotId, d.id, game.state.civ.plots);
    return `<div class="card" style="border-left:5px solid ${d.color};"><b>${d.icon} ${d.name}</b> <span class="stat-pill" style="float:right;">+${adj} Adj</span><div style="font-size:0.78rem; margin:4px 0;">${d.desc}</div><button class="btn ${ok ? "green" : "ghost"}" data-build="${d.id}" ${ok ? "" : "disabled"}>Build (🪙${d.cost.coins})</button></div>`;
  }).join("");
  openModal(`<div style="display:flex; justify-content:space-between;"><h2>🏗️ ${plot.label}</h2><button class="icon-btn secondary" id="m-close">✕</button></div><div style="display:flex; flex-direction:column; gap:8px;">${cards}</div>`, (m) => {
    m.querySelector("#m-close").onclick = closeModal;
    m.querySelectorAll("button[data-build]").forEach((b) => {
      b.onclick = () => {
        const d = DISTRICTS[b.dataset.build];
        if (game.state.mode !== "creative") game.state.coins -= d.cost.coins;
        game.state.civ.plots[plotId] = d.id; game.state.civ.eraScore += 3;
        audio.fanfare(); game.saveLocal(); closeModal(); toast(`Constructed ${d.name}!`);
      };
    });
  });
}

function renderCivTab() {
  const civ = game.state.civ, y = CivEngine.computeDailyYields(civ, game.state.economy.loyalty);
  document.getElementById("civ-advisor").textContent = CivEngine.computeAdvisorTip(civ, game.state);
  document.getElementById("civ-summary").innerHTML = `<div class="card"><b>${ERAS[civ.era].name}</b> (${civ.ageType}) · Era Score ${civ.eraScore}/${ERAS[civ.era].goldenThreshold}</div><div class="card">🔬${y.science} Sci · 🎭${y.culture} Cul · ⚒️${y.production} Prod · 🪙${y.gold} Gold</div>`;
  document.getElementById("civ-techs").innerHTML = TECHS.map((t) => `<div class="card" style="background:${civ.unlockedTechs[t.id] ? "#dcf2e7" : "#fff"};"><b>${t.name}</b> ${civ.unlockedTechs[t.id] ? "✓" : `(${civ.techProgress[t.id] || 0}/${t.cost})`} <div style="font-size:0.75rem;">${t.unlocks}</div>${!civ.unlockedTechs[t.id] ? `<button class="btn ghost" style="margin-top:4px; padding:3px 7px;" data-tech="${t.id}">${civ.activeTech === t.id ? "Researching" : "Select"}</button>` : ""}</div>`).join("");
  document.querySelectorAll("button[data-tech]").forEach((b) => { b.onclick = () => { civ.activeTech = b.dataset.tech; game.saveLocal(); renderCivTab(); }; });
  document.getElementById("civ-civics").innerHTML = CIVICS.map((c) => `<div class="card" style="background:${civ.unlockedCivics[c.id] ? "#dcf2e7" : "#fff"};"><b>${c.name}</b> ${civ.unlockedCivics[c.id] ? "✓" : `(${civ.civicProgress[c.id] || 0}/${c.cost})`} <div style="font-size:0.75rem;">${c.unlocks}</div>${!civ.unlockedCivics[c.id] ? `<button class="btn ghost" style="margin-top:4px; padding:3px 7px;" data-civic="${c.id}">${civ.activeCivic === c.id ? "Studying" : "Select"}</button>` : ""}</div>`).join("");
  document.querySelectorAll("button[data-civic]").forEach((b) => { b.onclick = () => { civ.activeCivic = b.dataset.civic; game.saveLocal(); renderCivTab(); }; });
  const curGov = GOVERNMENTS[civ.government], maxSlots = curGov.slots.econ + curGov.slots.diplo + curGov.slots.wild;
  document.getElementById("civ-gov").innerHTML = Object.values(GOVERNMENTS).map((g) => `<button class="btn ${civ.government === g.id ? "green" : "ghost"}" data-gov="${g.id}" ${!g.reqCivic || civ.unlockedCivics[g.reqCivic] ? "" : "disabled"}>${g.name}</button>`).join(" ");
  document.querySelectorAll("button[data-gov]").forEach((b) => { b.onclick = () => { civ.government = b.dataset.gov; game.saveLocal(); renderCivTab(); }; });
  document.getElementById("civ-policies").innerHTML = POLICY_CARDS.map((p) => `<button class="card" data-pol="${p.id}" style="text-align:left; cursor:pointer; background:${civ.slottedPolicies.includes(p.id) ? "#dcf2e7" : "#fff"};" ${(!p.reqCivic || civ.unlockedCivics[p.reqCivic]) ? "" : "disabled"}><b>${p.name}</b><div style="font-size:0.75rem;">${p.desc}</div></button>`).join("");
  document.querySelectorAll("button[data-pol]").forEach((b) => { b.onclick = () => { const id = b.dataset.pol; if (civ.slottedPolicies.includes(id)) civ.slottedPolicies = civ.slottedPolicies.filter((x) => x !== id); else if (civ.slottedPolicies.length < maxSlots) civ.slottedPolicies.push(id); game.saveLocal(); renderCivTab(); }; });
  document.getElementById("civ-moments").innerHTML = civ.historicMoments.slice(0, 8).map((m) => `<div>• ${m}</div>`).join("");
}

function renderMarketTab() {
  const econ = game.state.economy, civ = game.state.civ;
  const sl = document.getElementById("tax-slider"); sl.value = civ.taxRate; document.getElementById("tax-val").textContent = `${civ.taxRate}%`;
  sl.oninput = () => { civ.taxRate = Number(sl.value); document.getElementById("tax-val").textContent = `${civ.taxRate}%`; game.saveLocal(); };
  document.getElementById("market-list").innerHTML = Object.entries(COMMODITIES).map(([k, c]) => {
    const qty = game.state.inventory[k] || 0, sell = EconomyEngine.getSellPrice(econ, civ, k), buy = EconomyEngine.getBuyPrice(econ, k);
    return `<div style="display:flex; justify-content:space-between; padding:5px; background:#fff; border-radius:8px; border:1px solid var(--border); font-size:0.82rem;"><span><b>${c.icon} ${c.name}</b> (${qty})</span><span><button class="btn green" style="padding:3px 7px;" data-sell="${k}" ${qty <= 0 ? "disabled" : ""}>Sell ${sell}</button> <button class="btn ghost" style="padding:3px 7px;" data-buy="${k}" ${game.state.coins < buy ? "disabled" : ""}>Buy ${buy}</button></span></div>`;
  }).join("");
  document.querySelectorAll("button[data-sell]").forEach((b) => { b.onclick = () => { const k = b.dataset.sell; game.state.inventory[k]--; game.state.coins += EconomyEngine.getSellPrice(econ, civ, k); audio.forage(); game.saveLocal(); renderMarketTab(); }; });
  document.querySelectorAll("button[data-buy]").forEach((b) => { b.onclick = () => { const k = b.dataset.buy, p = EconomyEngine.getBuyPrice(econ, k); if (game.state.coins >= p) { game.state.coins -= p; game.state.inventory[k] = (game.state.inventory[k] || 0) + 1; audio.forage(); game.saveLocal(); renderMarketTab(); } }; });
  document.getElementById("trade-routes").innerHTML = TRADE_DESTINATIONS.map((d) => `<div style="display:flex; justify-content:space-between; padding:6px; background:#fff; border-radius:8px; border:1px solid var(--border); font-size:0.8rem;"><span><b>⛵ ${d.name}</b> (+${d.gold}g)</span><button class="btn gold" style="padding:3px 8px;" data-route="${d.id}" ${!d.reqTech || civ.unlockedTechs[d.reqTech] ? "" : "disabled"}>${econ.activeRoutes.includes(d.id) ? "Active" : "Open"}</button></div>`).join("");
  document.querySelectorAll("button[data-route]").forEach((b) => { b.onclick = () => { const id = b.dataset.route; econ.activeRoutes = econ.activeRoutes.includes(id) ? econ.activeRoutes.filter((x) => x !== id) : [...econ.activeRoutes, id]; game.saveLocal(); renderMarketTab(); }; });
  document.getElementById("locals-list").innerHTML = LOCALS_CATALOG.map((l) => `<div style="display:flex; justify-content:space-between; padding:6px; background:#fff; border-radius:8px; border:1px solid var(--border); font-size:0.82rem;"><span><b>${l.name}</b> (${econ.locals[l.id].affinity}/100)</span><button class="btn ghost" style="padding:3px 8px;" data-talk="${l.id}">Chat</button></div>`).join("");
  document.querySelectorAll("button[data-talk]").forEach((b) => { b.onclick = () => openLocalModal(b.dataset.talk, islandEngine.npcs.find((n) => n.id === b.dataset.talk)); });
}

// FULL CUSTOMIZATION CATALOGUE & RIGGING STUDIO
const drawPad = new SpriteDrawController(document.getElementById("draw-pad"), (dataUrl) => {
  const key = game.state.customRig.mode === "full" ? "full" : document.getElementById("rig-part").value;
  game.state.customRig.parts[key] = dataUrl;
  game.saveLocal();
});
document.getElementById("rig-mode").onchange = (e) => { game.state.customRig.mode = e.target.value; game.saveLocal(); drawPad.loadDataUrl(game.state.customRig.parts[e.target.value === "full" ? "full" : document.getElementById("rig-part").value]); };
document.getElementById("rig-part").onchange = (e) => drawPad.loadDataUrl(game.state.customRig.parts[e.target.value]);
document.getElementById("rig-color").oninput = (e) => { drawPad.color = e.target.value; drawPad.eraser = false; };
document.getElementById("rig-size").oninput = (e) => { drawPad.size = Number(e.target.value); };
document.getElementById("rig-mirror").onclick = (e) => { drawPad.mirror = !drawPad.mirror; e.target.textContent = `Mirror: ${drawPad.mirror ? "ON" : "OFF"}`; };
document.getElementById("rig-clear").onclick = () => drawPad.clear();
document.getElementById("rig-toggle-use").onclick = (e) => {
  game.state.customRig.enabled = !game.state.customRig.enabled;
  e.target.textContent = `Use Drawn Rig on Island: ${game.state.customRig.enabled ? "ON" : "OFF"}`;
  game.saveLocal();
};

document.getElementById("btn-preview-pose").onclick = (e) => {
  previewWalking = !previewWalking;
  e.target.textContent = `Pose: ${previewWalking ? "Walk" : "Idle"}`;
};

document.getElementById("studio-subtabs").addEventListener("click", (e) => {
  const b = e.target.closest(".tab-btn"); if (!b) return;
  studioSubTab = b.dataset.sub;
  document.querySelectorAll("#studio-subtabs .tab-btn").forEach((x) => x.classList.toggle("active", x.dataset.sub === studioSubTab));
  document.getElementById("studio-standard").style.display = studioSubTab === "rig" ? "none" : "grid";
  document.getElementById("studio-rig").style.display = studioSubTab === "rig" ? "block" : "none";
  if (studioSubTab !== "rig") renderStudioControls();
});

function renderCatalogueSection(container, title, fields, target) {
  const sec = document.createElement("div");
  sec.className = "catalogue-section";
  sec.innerHTML = `<div class="catalogue-section-title">${title}</div>`;
  const grid = document.createElement("div");
  grid.className = "controls-grid";
  grid.style.marginTop = "0";

  for (const f of fields) {
    const wrap = document.createElement("div");
    wrap.innerHTML = `<div style="font-weight:700; font-size:0.78rem; margin-bottom:4px;">${f.label}</div>`;
    if (f.swatches) {
      const row = document.createElement("div"); row.className = "swatch-row";
      for (const hex of f.swatches) {
        const sw = document.createElement("button");
        sw.type = "button";
        sw.className = `swatch-btn ${target[f.key] === hex ? "active" : ""}`;
        sw.style.background = hex;
        sw.onclick = () => { target[f.key] = hex; game.saveLocal(); renderStudioControls(); };
        row.appendChild(sw);
      }
      wrap.appendChild(row);
    } else if (f.options) {
      const sel = document.createElement("select"); sel.style.width = "100%";
      for (const [v, t] of f.options) {
        const o = document.createElement("option"); o.value = v; o.textContent = t;
        if (target[f.key] === v) o.selected = true;
        sel.appendChild(o);
      }
      sel.onchange = () => { target[f.key] = sel.value; game.saveLocal(); };
      wrap.appendChild(sel);
    } else {
      const inp = document.createElement("input");
      inp.type = f.type; inp.value = target[f.key];
      if (f.type === "range") { inp.min = f.min; inp.max = f.max; inp.step = f.step; inp.style.width = "100%"; }
      if (f.type === "text") inp.style.width = "100%";
      inp.oninput = () => { target[f.key] = f.type === "range" ? Number(inp.value) : inp.value; game.saveLocal(); };
      wrap.appendChild(inp);
    }
    grid.appendChild(wrap);
  }
  sec.appendChild(grid);
  container.appendChild(sec);
}

function renderStudioControls() {
  if (studioSubTab === "rig") return;
  const box = document.getElementById("creator-controls");
  /* G8.2_RIG_NOTICE */
  if (game.state.customRig?.enabled && studioSubTab === "player") {
    const n = document.createElement("div");
    n.style.cssText = "background:#fef3c7;border:1.5px solid #d97706;border-radius:10px;padding:7px 10px;font-size:0.78rem;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;";
    n.innerHTML = '<span><b>🎭 Drawn Rig Active:</b> Your hand-drawn sprite overrides avatar clothes on the island.</span><button id="btn-disable-rig-notice" class="btn ghost" style="padding:3px 8px;">Use Avatar</button>';
    box.appendChild(n);
    n.querySelector("#btn-disable-rig-notice").onclick = () => { game.state.customRig.enabled = false; game.saveLocal(); renderStudioControls(); };
  }
  box.innerHTML = "";
  const target = game.state.custom[studioSubTab];

  if (studioSubTab === "player") {
    const pStrip = document.createElement("div"); pStrip.className = "preset-strip";
    for (const pr of STYLE_PRESETS.player) {
      const b = document.createElement("button"); b.className = "btn ghost"; b.style.padding = "5px 10px"; b.textContent = `✨ ${pr.label}`;
      b.onclick = () => { Object.assign(target, pr.cfg); game.saveLocal(); renderStudioControls(); };
      pStrip.appendChild(b);
    }
    box.appendChild(pStrip);
    const po = CUSTOM_OPTIONS.player;
    renderCatalogueSection(box, "Identity & Face", [
      { key: "name", label: "Islander Name", type: "text" },
      { key: "skinTone", label: "Skin Tone", swatches: po.skinTones },
      { key: "eyeStyle", label: "Eye Style", options: po.eyeStyles },
      { key: "eyeColor", label: "Eye Color", swatches: po.eyeColors },
      { key: "expression", label: "Expression", options: po.expressions },
      { key: "faceDetail", label: "Face Detail", options: po.faceDetails },
    ], target);
    renderCatalogueSection(box, "Hair & Headwear", [
      { key: "hairStyle", label: "Hairstyle", options: po.hairStyles },
      { key: "hairColor", label: "Hair Color", swatches: po.hairColors },
      { key: "hat", label: "Headwear", options: po.hats },
      { key: "eyewear", label: "Eyewear", options: po.eyewear },
    ], target);
    renderCatalogueSection(box, "Wardrobe, Footwear & Gear", [
      { key: "outfit", label: "Top / Outerwear", options: po.outfits },
      { key: "outfitPrimary", label: "Primary Color", swatches: po.wardrobeSwatches },
      { key: "outfitAccent", label: "Accent Color", swatches: po.wardrobeSwatches },
      { key: "bottoms", label: "Bottoms", options: po.bottoms },
      { key: "bottomsColor", label: "Bottoms Color", swatches: po.wardrobeSwatches },
      { key: "footwear", label: "Footwear", options: po.footwear },
      { key: "backpack", label: "Back Gear", options: po.backpacks },
    ], target);
  } else if (studioSubTab === "pet") {
    const pe = CUSTOM_OPTIONS.pet;
    renderCatalogueSection(box, "Companion Body & Colors", [
      { key: "name", label: "Companion Name", type: "text" },
      { key: "bodyShape", label: "Body Shape", options: pe.bodyShapes },
      { key: "primaryColor", label: "Primary Color", type: "color" },
      { key: "accentColor", label: "Accent Color", type: "color" },
      { key: "widthScale", label: "Width", type: "range", min: 0.8, max: 1.25, step: 0.05 },
      { key: "heightScale", label: "Height", type: "range", min: 0.8, max: 1.25, step: 0.05 },
      { key: "voicePitch", label: "Voice Pitch", type: "range", min: 0.6, max: 1.8, step: 0.05 },
    ], target);
    renderCatalogueSection(box, "Features & Accessories", [
      { key: "ears", label: "Ears / Topper", options: pe.ears },
      { key: "eyes", label: "Eyes", options: pe.eyes },
      { key: "mouth", label: "Mouth", options: pe.mouths },
      { key: "markings", label: "Markings", options: pe.markings },
      { key: "tail", label: "Tail / Back", options: pe.tails },
      { key: "hat", label: "Companion Hat", options: pe.hats },
      { key: "neckwear", label: "Neckwear", options: pe.neckwear },
    ], target);
  } else {
    const io = CUSTOM_OPTIONS.island;
    renderCatalogueSection(box, "Island & Cottage Architecture", [
      { key: "name", label: "Island Name", type: "text" },
      { key: "flagPrimary", label: "Flag Primary", type: "color" },
      { key: "flagAccent", label: "Flag Accent", type: "color" },
      { key: "roofStyle", label: "Cottage Roof", options: io.roofStyles },
      { key: "roofColor", label: "Roof Color", type: "color" },
      { key: "wallColor", label: "Cottage Wall", type: "color" },
      { key: "pathStyle", label: "Pathway Style", options: io.pathStyles },
    ], target);
  }
}

document.getElementById("btn-randomize").onclick = () => {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const pVal = (a) => pick(a)[0];
  if (studioSubTab === "player") {
    const po = CUSTOM_OPTIONS.player;
    Object.assign(game.state.custom.player, {
      skinTone: pick(po.skinTones), hairStyle: pVal(po.hairStyles), hairColor: pick(po.hairColors),
      eyeStyle: pVal(po.eyeStyles), eyeColor: pick(po.eyeColors), expression: pVal(po.expressions),
      faceDetail: pVal(po.faceDetails), outfit: pVal(po.outfits), outfitPrimary: pick(po.wardrobeSwatches),
      outfitAccent: pick(po.wardrobeSwatches), bottoms: pVal(po.bottoms), bottomsColor: pick(po.wardrobeSwatches),
      footwear: pVal(po.footwear), hat: pVal(po.hats), eyewear: pVal(po.eyewear), backpack: pVal(po.backpacks),
    });
  } else if (studioSubTab === "pet") {
    const pe = CUSTOM_OPTIONS.pet;
    Object.assign(game.state.custom.pet, {
      primaryColor: pick(["#f4a3b8", "#9bd8f4", "#b8e6b0", "#f8d48b", "#cdb4db"]),
      accentColor: pick(["#f5d782", "#ffadad", "#a0c4ff", "#caffbf"]),
      bodyShape: pVal(pe.bodyShapes), ears: pVal(pe.ears), eyes: pVal(pe.eyes),
      mouth: pVal(pe.mouths), markings: pVal(pe.markings), tail: pVal(pe.tails),
      hat: pVal(pe.hats), neckwear: pVal(pe.neckwear),
    });
    audio.petVoice(game.state.custom.pet.voicePitch, true);
  } else {
    const io = CUSTOM_OPTIONS.island;
    Object.assign(game.state.custom.island, {
      flagPrimary: pick(CUSTOM_OPTIONS.player.wardrobeSwatches), flagAccent: pick(["#e5a93b", "#f8fafc", "#d65a47"]),
      roofStyle: pVal(io.roofStyles), roofColor: pick(["#b84a39", "#206a62", "#23354f", "#6b5578"]),
      pathStyle: pVal(io.pathStyles),
    });
  }
  game.saveLocal(); renderStudioControls();
};

// Button Bindings
document.getElementById("btn-interact").onclick = () => islandEngine.triggerNearestInteract();
document.getElementById("btn-pet-quick").onclick = () => islandEngine.petCompanion();
document.getElementById("btn-sleep").onclick = () => { toast(game.sleepNextDay()); islandEngine.timeOfDay = 7.5; };
document.getElementById("btn-mute").onclick = (e) => { e.target.textContent = audio.toggleMute() ? "🔇" : "🔊"; };
document.getElementById("btn-help").onclick = () => openModal(`
  <h2>❓ Suncrest Isle Quick Guide</h2>
  <p><b>Island:</b> Move with WASD / Arrows or Tap anywhere. Click your companion to pet, or press E near locals, plots, trees, and buildings.</p>
  <p><b>Bistro Shift:</b> Simplified Overcooked kitchen — tap stations or move with WASD + E, and drop in an AI helper or P2 anytime.</p>
  <p><b>Customization Catalogue:</b> Style your Islander, Companion, Cottage, or draw your own bone-rigged sprite!</p>
  <p><b>Rumor from Marcus:</b> Check the bubbling spot off the very end of the Harbor Pier...</p>
  <button id="m-close" class="btn green">Got it!</button>
`, (m) => { m.querySelector("#m-close").onclick = closeModal; });
document.getElementById("drawer-handle").onclick = () => document.getElementById("sidebar-drawer").classList.toggle("open");

function openWorkshopModal() {
  const st = game.state;
  const rows = WORKSHOP_RECIPES.map((rec) => {
    const owned = rec.kind === "permanent" && Boolean(st.workshop?.[rec.id]);
    const costParts = Object.entries(rec.cost).map(([k, q]) => {
      const have = k === "coins" ? st.coins : (st.inventory[k] || 0);
      const ok = have >= q;
      return `<span style="color:${ok ? "var(--teal-dark)" : "var(--danger)"}; font-weight:700;">${k === "coins" ? "🪙" : ""}${q}${k === "coins" ? "" : " " + k}</span>`;
    }).join(" · ");
    return `<div style="background:var(--surface-soft); border:1.5px solid var(--border); border-radius:12px; padding:10px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
      <div>
        <div style="font-weight:800; color:var(--teal-dark);">${rec.icon} ${rec.name}</div>
        <div style="font-size:0.78rem; color:var(--ink-soft); margin:2px 0;">${rec.desc}</div>
        <div style="font-size:0.74rem;">Cost: ${costParts}</div>
      </div>
      <button class="btn ${owned ? "ghost" : "gold"}" data-ws-craft="${rec.id}" ${owned ? "disabled" : ""}>${owned ? "✓ Built" : "Craft"}</button>
    </div>`;
  }).join("");
  modalBody.innerHTML = `
    <h2 style="margin-top:0;">🔨 Timber Workshop</h2>
    <p style="font-size:0.84rem; color:var(--ink-soft); margin-top:0;">Turn island timber, ore, and crystal into permanent gear, cottage upgrades, and smoked meals.</p>
    <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;">${rows}</div>
    <button id="ws-close" class="btn green">Close Workshop</button>
  `;
  modalBody.querySelector("#ws-close").onclick = closeModal;
  modalBody.querySelectorAll("[data-ws-craft]").forEach((btn) => {
    btn.onclick = () => {
      const res = game.craftWorkshop(btn.dataset.wsCraft);
      toast(res.msg);
      if (res.ok) openWorkshopModal();
    };
  });
  modalEl.classList.add("open");
}

function renderBistroPanel() {
  const panel = document.getElementById("lunch-upgrades-panel");
  if (!panel || !game?.state?.bistro) return;
  const b = game.state.bistro;
  const inv = game.state.inventory || {};
  const up = b.upgrades || {};
  const cards = Object.values(BISTRO_UPGRADES).map((u) => {
    const owned = !!up[u.id];
    const canBuy = !owned && game.state.coins >= u.cost;
    return `<div style="background:var(--surface); border:1.5px solid var(--border); border-radius:10px; padding:8px 10px; display:flex; flex-direction:column; justify-content:space-between; gap:6px;">
      <div>
        <div style="font-weight:800; font-size:0.84rem; color:var(--teal-dark);">${u.name}</div>
        <div style="font-size:0.75rem; color:var(--ink-soft);">${u.desc}</div>
      </div>
      <button class="btn ${owned ? "ghost" : "gold"}" data-bistro-up="${u.id}" ${owned || !canBuy ? "disabled" : ""}>${owned ? "✓ Installed" : `Buy 🪙${u.cost}`}</button>
    </div>`;
  }).join("");
  panel.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
      <div>
        <h4 style="margin:0;">🍲 Seaside Bistro Kitchen & Pantry</h4>
        <span style="font-size:0.78rem; color:var(--ink-soft);">Rep: <b>${b.rep || 0}</b> · Shifts: <b>${b.shiftsDone || 0}</b> · Pantry: 🐟${inv.fish || 0} 🌿${inv.herb || 0} 🍓${inv.berry || 0}</span>
      </div>
      <button id="btn-bistro-pantry" class="btn ${b.usePantry ? "green" : "ghost"}">${b.usePantry ? "🌱 Farm-to-Table: ON (+65% Pay)" : "🌱 Farm-to-Table: OFF"}</button>
    </div>
    <div style="font-size:0.76rem; color:var(--ink-soft); margin-bottom:8px;">Every 2 dishes served packs <b>Take-Home Sandwiches & Chowder</b> into your bag and boosts <b>Pip Happiness & Social/Fun</b>.</div>
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:8px;">${cards}</div>
  `;
  panel.querySelector("#btn-bistro-pantry").onclick = () => {
    b.usePantry = !b.usePantry;
    lunchEngine.setContext({ usePantry: b.usePantry });
    game.saveLocal();
    renderBistroPanel();
  };
  panel.querySelectorAll("[data-bistro-up]").forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.bistroUp;
      const spec = BISTRO_UPGRADES[id];
      if (!spec || b.upgrades[id] || game.state.coins < spec.cost) return;
      game.state.coins -= spec.cost;
      b.upgrades[id] = true;
      lunchEngine.syncUpgrades();
      audio.fanfare();
      game.saveLocal();
      game.onRenderUI?.();
      renderBistroPanel();
      toast(`Installed ${spec.name} in Seaside Bistro!`);
    };
  });
}

document.getElementById("btn-start-lunch").onclick = () => { lunchEngine.setContext({ usePantry: game.state.bistro?.usePantry !== false }); lunchEngine.resetShift(true); renderBistroPanel(); };
document.getElementById("btn-lunch-solo").onclick = () => lunchEngine.setTeamMode("off");
document.getElementById("btn-lunch-ai").onclick = () => lunchEngine.setTeamMode("ai");
document.getElementById("btn-lunch-p2").onclick = () => lunchEngine.setTeamMode("local_p2");
renderBistroPanel();

function renderDerbyUI() {
  const st = game.state;
  const panel = document.getElementById("derby-bet-panel");
  const rib = st.derby?.ribbons || { gold: 0, silver: 0, bronze: 0 };
  const totalRibbons = (rib.gold || 0) + (rib.silver || 0) + (rib.bronze || 0);
  const miraAff = st.economy?.locals?.mira?.affinity || 0;
  const scoutTip = miraAff >= 40 ? derby.getScoutTip() : "";
  const opts = derby.runners.map((r) => `<option value="${r.id}">#${r.gate} ${r.name} (${r.winOdds}x)</option>`).join("");
  const feedOpts = Object.values(DERBY_FEED_BUFFS).map((f) => {
    const qty = st.inventory[f.id] || 0;
    return `<option value="${f.id}" ${qty <= 0 && st.mode !== "creative" ? "disabled" : ""}>${f.icon} ${f.name} (${qty}) — ${f.desc}</option>`;
  }).join("");

  panel.innerHTML = `
    <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:8px;">
      <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
        <span class="stat-pill">Turf: <b>${derby.going.name}</b></span>
        <span class="stat-pill">Ribbons: 🥇${rib.gold} 🥈${rib.silver} 🥉${rib.bronze}</span>
        ${rib.gold >= 1 ? `<span class="stat-pill" style="background:#fef3c7;">⚡ Track Stride (+8% Island Speed)</span>` : ""}
        ${totalRibbons >= 3 ? `<span class="stat-pill" style="background:#dcfce7;">💨 Champion's Lung (-15% Walk Drain)</span>` : ""}
      </div>
      <button id="btn-toggle-pip-race" class="btn ${st.derby.enterPip ? "green" : "ghost"}" ${derby.phase === "racing" ? "disabled" : ""}>${st.derby.enterPip ? `🐾 ${st.custom.pet.name} Entered (Gate 8)` : `Enter ${st.custom.pet.name} in Gate 8`}</button>
    </div>
    ${scoutTip ? `<div style="font-size:0.78rem; background:#e0f2fe; border:1px solid #38bdf8; border-radius:8px; padding:6px 10px; margin-bottom:8px;"><b>🔭 Mira's Paddock Tip (Heart 2+):</b> ${scoutTip}</div>` : `<div style="font-size:0.75rem; color:var(--ink-soft); margin-bottom:8px;">Tip: Reach 2 Hearts with Mira to unlock Paddock Form scouting (3 Hearts for +15% Derby payouts).</div>`}
    <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:8px; padding-bottom:8px; border-bottom:1px dashed var(--border);">
      <span style="font-size:0.78rem; font-weight:800; color:var(--teal-dark);">🥕 Pre-Race Feed:</span>
      <select id="feed-runner">${opts}</select>
      <select id="feed-item">${feedOpts}</select>
      <button id="btn-feed-runner" class="btn gold" ${derby.phase !== "betting" ? "disabled" : ""}>Feed Runner</button>
    </div>
    <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
      <select id="bet-type"><option value="win">Win</option><option value="place">Place</option><option value="exacta">Exacta</option></select>
      <select id="bet-p1">${opts}</select>
      <select id="bet-p2" style="display:none;">${opts}</select>
      <input id="bet-stake" type="number" value="30" min="10" style="width:76px;" />
      <button id="btn-run-derby" class="btn green">${derby.phase === "finished" ? "Next Race" : "🏁 Bet & Start"}</button>
    </div>
  `;

  if (st.derby.enterPip) {
    const fr = document.getElementById("feed-runner");
    const bp1 = document.getElementById("bet-p1");
    if (fr) fr.value = "pip_entry";
    if (bp1) bp1.value = "pip_entry";
  }

  document.getElementById("btn-toggle-pip-race").onclick = () => {
    if (derby.phase === "racing") return;
    st.derby.enterPip = !st.derby.enterPip;
    derby.resetCard(buildCompanionDerbySpec());
    game.saveLocal();
    renderDerbyUI();
  };

  document.getElementById("btn-feed-runner").onclick = () => {
    const rid = document.getElementById("feed-runner").value;
    const fkey = document.getElementById("feed-item").value;
    if (!fkey) return;
    if (st.mode !== "creative" && (st.inventory[fkey] || 0) <= 0) {
      toast("Out of that feed! Mix Derby Super-Feed at Eco-Farm or cook Chowder.");
      return;
    }
    const res = derby.feedRunner(rid, fkey);
    if (res.ok) {
      if (st.mode !== "creative") st.inventory[fkey] -= 1;
      game.saveLocal();
    }
    toast(res.msg);
    renderDerbyUI();
  };

  const bt = document.getElementById("bet-type");
  bt.onchange = () => { document.getElementById("bet-p2").style.display = bt.value === "exacta" ? "inline-block" : "none"; };
  document.getElementById("btn-run-derby").onclick = () => {
    if (derby.phase === "finished") { derby.resetCard(buildCompanionDerbySpec()); renderDerbyUI(); return; }
    if (derby.phase === "racing") return;
    const stake = Math.max(10, Number(document.getElementById("bet-stake").value) || 10);
    if (game.state.coins < stake) { alert("Not enough coins!"); return; }
    game.state.coins -= stake; game.saveLocal();
    derby.startRace({ type: bt.value, pick1: document.getElementById("bet-p1").value, pick2: document.getElementById("bet-p2").value, stake });
  };

  document.getElementById("derby-roster").innerHTML = derby.runners.map((r) => `<div class="card" style="border-left:5px solid ${r.color}; ${r.isCompanion ? "background:#f0fdf4;" : ""}"><b>#${r.gate} ${r.name}</b> ${r.mood.badge} <span style="float:right; font-weight:800;">${r.winOdds}x</span><div style="font-size:0.76rem; color:var(--ink-soft);">${r.style} · ${r.skill.name}${r.fedWith ? ` · <b>Fed: ${r.fedWith}</b>` : ""}</div><div style="font-size:0.74rem;">SPD ${r.speed} · STA ${r.stamina} · PWR ${r.power} · GUT ${r.guts} · WIT ${r.wit}</div></div>`).join("");
}

document.getElementById("btn-export-save").onclick = () => {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(game.state, null, 2)], { type: "application/json" })); a.download = `suncrest-${game.state.mode}-day${game.state.day}.json`; a.click();
};
document.getElementById("input-import-save").onchange = async (e) => {
  const f = e.target.files?.[0]; if (!f) return;
  try { game.state = { ...createInitialState(), ...JSON.parse(await f.text()) }; game.saveLocal(); toast("Save imported!"); } catch { alert("Invalid save JSON"); }
};

function renderAllUI() {
  const st = game.state, mood = SimsLifestyleEngine.getMoodlet(st.motives);
  const y = CivEngine.computeDailyYields(st.civ, st.economy.loyalty);

  document.getElementById("hud-island-name").textContent = st.custom.island.name;
  document.getElementById("hud-mode").textContent = st.mode === "creative" ? "✨ Creative" : "🌱 Survival";
  document.getElementById("hud-day").textContent = `Day ${st.day} · ${game.seasonName}`;
  document.getElementById("hud-coins").textContent = `🪙 ${st.coins}`;
  document.getElementById("hud-yields").textContent = `🔬${y.science} · 🎭${y.culture} · ❤️${st.economy.loyalty}%`;
  const mEl = document.getElementById("hud-mood"); mEl.textContent = mood.label; mEl.style.color = mood.color;
  document.getElementById("btn-decision-alert").style.display = st.civ.pendingDecisionId ? "inline-block" : "none";
  document.getElementById("btn-pet-quick").textContent = `♥ Pet ${st.custom.pet.name}`;

  const tutBar = document.getElementById("tutorial-bar"), cur = TutorialManager.currentStep(st.tutorial);
  if (!cur) tutBar.style.display = "none";
  else {
    tutBar.style.display = "flex";
    tutBar.innerHTML = `<div><b>🌱 Starter Guide:</b> ${cur.hint} (+🪙${cur.reward})</div><div class="tutorial-steps">${TutorialManager.STEPS.map((s) => `<span class="tut-chip ${st.tutorial[s.id] ? "done" : cur.id === s.id ? "active" : ""}">${s.label}</span>`).join("")}</div>`;
  }

  const labels = { hunger: "🥪 Hunger", energy: "⚡ Energy", fun: "🎮 Fun", social: "💬 Social", hygiene: "🛁 Hygiene", comfort: "🛋️ Comfort" };
  document.getElementById("side-motives").innerHTML = Object.entries(labels).map(([k, lbl]) => {
    const val = Math.round(st.motives[k] ?? 75);
    return `<div><div style="display:flex; justify-content:space-between;"><span>${lbl}</span><b>${val}%</b></div><div class="bar-track"><div class="bar-fill ${val < 25 ? "danger" : ""}" style="width:${val}%;"></div></div></div>`;
  }).join("");

  const careBox = document.getElementById("side-care-btns"); careBox.innerHTML = "";
  for (const [key, food] of Object.entries(FOODS)) {
    const qty = st.inventory[key] || 0;
    const b = document.createElement("button"); b.className = "btn gold"; b.disabled = qty <= 0; b.textContent = `Eat ${food.name.split(" ")[0]} (${qty})`;
    b.onclick = () => toast(game.feedPet(key).msg); careBox.appendChild(b);
  }

  const invStr = Object.entries(st.inventory).filter(([, v]) => v > 0).map(([k, v]) => `<b>${k}</b>:${v}`).join(" · ");
  document.getElementById("side-inv").innerHTML = invStr || "Empty";
  const upBox = document.getElementById("side-upgrades"); upBox.innerHTML = "";
  for (const toolKey of ["axe", "pickaxe"]) {
    const next = TOOL_TIERS[st.tools[toolKey] + 1];
    const btn = document.createElement("button"); btn.className = "btn ghost"; btn.disabled = !next;
    btn.textContent = next ? `Upgrade ${toolKey} → ${next.name}` : `${toolKey} MAX`;
    btn.onclick = () => toast(game.upgradeTool(toolKey).msg); upBox.appendChild(btn);
  }
  const wsBtn = document.createElement("button");
  wsBtn.id = "btn-open-workshop-side";
  wsBtn.className = "btn green";
  const builtCount = Object.values(st.workshop || {}).filter(Boolean).length;
  wsBtn.textContent = `🔨 Island Workshop (${builtCount}/5)`;
  wsBtn.onclick = () => openWorkshopModal();
  upBox.appendChild(wsBtn);
  const tbBtn = document.createElement("button");
  tbBtn.id = "btn-open-bulletin-side";
  tbBtn.className = "btn gold";
  const cObj = st.townBoard?.courier;
  tbBtn.textContent = cObj?.active && !cObj.completed ? `📮 Mail (${cObj.index + 1}/3)` : "📋 Town Bulletin";
  tbBtn.onclick = () => openBulletinModal();
  upBox.appendChild(tbBtn);

  const roleWrap = document.createElement("div");
  roleWrap.style.cssText = "grid-column:1/-1; margin-top:6px; padding-top:8px; border-top:1px dashed var(--border);";
  const trait = game.getPipTrait();
  roleWrap.innerHTML = `<div style="font-size:0.74rem; font-weight:800; color:var(--teal-dark); margin-bottom:4px;">${st.custom.pet.name} Role · Diet: ${trait ? trait.icon + " " + trait.name : "Balanced"}</div>`;
  const roleRow = document.createElement("div");
  roleRow.style.cssText = "display:flex; gap:5px; flex-wrap:wrap;";
  for (const r of Object.values(PIP_ROLES)) {
    const rb = document.createElement("button");
    rb.className = st.pipRole === r.id ? "btn gold" : "btn ghost";
    rb.style.cssText = "padding:4px 8px; font-size:0.74rem;";
    rb.title = r.desc;
    rb.textContent = `${r.icon} ${r.name.split(" ")[0]}`;
    rb.onclick = () => toast(game.setPipRole(r.id).msg);
    roleRow.appendChild(rb);
  }
  roleWrap.appendChild(roleRow);
  upBox.appendChild(roleWrap);
}

// Unified 60 FPS Loop
let last = performance.now();
const creatorCtx = document.getElementById("creator-canvas").getContext("2d");
const rigPrevCtx = document.getElementById("rig-preview").getContext("2d");

function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (activeTab === "island") { islandEngine.step(dt); islandEngine.render(); }
  else if (activeTab === "activities") {
    if (activeAct === "lunch") { lunchEngine.step(dt); lunchEngine.render(); }
    else if (activeAct === "derby") { derby.step(dt); derby.render(); }
  } else if (activeTab === "creator") {
    if (studioSubTab === "rig") {
      rigPrevCtx.clearRect(0, 0, 240, 240);
      SkeletonRigRenderer.draw(rigPrevCtx, 120, 145, game.state.customRig, { clip: document.getElementById("rig-clip").value, t: now / 1000, facing: 1, scale: 2.3, showBones: true });
    } else {
      creatorCtx.clearRect(0, 0, 240, 250);
      if (studioSubTab === "player") {
        PlayerAvatarRenderer.draw(creatorCtx, 120, 152, game.state.custom.player, { moving: previewWalking, facing: 1, t: now / 1000, scale: 2.55 });
      } else if (studioSubTab === "pet") {
        PetRendererV2.draw(creatorCtx, 120, 132, game.state.custom.pet, { state: "idle", t: now / 1000, hunger: 100, scale: 1.08 });
      } else {
        const isl = game.state.custom.island;
        creatorCtx.fillStyle = "#6aa871"; creatorCtx.fillRect(0, 0, 240, 250);
        creatorCtx.fillStyle = isl.wallColor || "#f6efe2"; creatorCtx.strokeStyle = "#1e292b"; creatorCtx.lineWidth = 3;
        creatorCtx.beginPath(); creatorCtx.roundRect(62, 114, 116, 76, 10); creatorCtx.fill(); creatorCtx.stroke();
        creatorCtx.fillStyle = isl.roofColor;
        creatorCtx.beginPath(); creatorCtx.moveTo(50, 120); creatorCtx.lineTo(120, isl.roofStyle === "cottage" ? 56 : 74); creatorCtx.lineTo(190, 120); creatorCtx.closePath(); creatorCtx.fill(); creatorCtx.stroke();
        creatorCtx.fillStyle = isl.flagPrimary; creatorCtx.fillRect(166, 56, 44, 26);
        creatorCtx.fillStyle = isl.flagAccent; creatorCtx.fillRect(166, 66, 44, 6);
        creatorCtx.fillStyle = "#1e292b"; creatorCtx.font = "bold 14px Georgia, serif"; creatorCtx.textAlign = "center";
        creatorCtx.fillText(isl.name, 120, 218);
      }
    }
  }
  requestAnimationFrame(loop);
}

renderAllUI();
renderStudioControls();
if (!game.state.modeChosen) openModeModal();
requestAnimationFrame(loop);

// ============================================================
// GROUND 8: CHARTER RANKS, AMBIENT AUDIO, GUIDE & TOUCH PAD
// ============================================================
const CHARTER_RANKS = [
  { id: 1, title: "Coastal Settler",    minPts: 0,   badge: "🌱" },
  { id: 2, title: "Harbor Steward",     minPts: 35,  badge: "⚓" },
  { id: 3, title: "Artisan Governor",   minPts: 80,  badge: "🏛️" },
  { id: 4, title: "Maritime Sovereign", minPts: 140, badge: "👑" },
  { id: 5, title: "Golden Isle Legend", minPts: 220, badge: "🌟" },
];

function computeCharterScore(st) {
  const eraPts = (st.civ?.eraScore || 0) * 2;
  const distPts = Object.keys(st.civ?.plots || {}).length * 14;
  const archPts = game.getArchivistCount ? game.getArchivistCount() * 12 : 0;
  const bistroPts = Math.min(40, Math.floor((st.bistro?.rep || 0) / 3));
  const rib = st.derby?.ribbons || { gold: 0, silver: 0, bronze: 0 };
  const derbyPts = (rib.gold || 0) * 14 + (rib.silver || 0) * 8 + (rib.bronze || 0) * 5;
  const heart3Count = Object.values(st.economy?.locals || {}).filter((l) => (l.affinity || 0) >= 60).length;
  const bondPts = heart3Count * 12;
  const wsPts = Object.values(st.workshop || {}).filter(Boolean).length * 8;
  const total = eraPts + distPts + archPts + bistroPts + derbyPts + bondPts + wsPts;
  let rank = CHARTER_RANKS[0];
  for (const r of CHARTER_RANKS) { if (total >= r.minPts) rank = r; }
  const next = CHARTER_RANKS.find((r) => r.minPts > total) || null;
  return { total, rank, next, breakdown: { eraPts, distPts, archPts, bistroPts, derbyPts, bondPts, wsPts } };
}

function openCharterModal() {
  const st = game.state;
  const cs = computeCharterScore(st);
  const b = cs.breakdown;
  const modeBadge = st.mode === 'creative' ? '🎨 Creative Charter' : '🧭 Survival Charter';
  const nextTxt = cs.next ? ('Next Rank: ' + cs.next.badge + ' ' + cs.next.title + ' (' + (cs.next.minPts - cs.total) + ' pts away)') : 'Maximum Charter Rank Achieved!';
  const html = '<div style="display:flex;justify-content:space-between;align-items:center;"><h2 style="margin:0;">' + cs.rank.badge + ' ' + cs.rank.title + '</h2><button class="icon-btn secondary" id="ch-close">✕</button></div>' +
    '<div style="margin:6px 0 10px;"><span class="stat-pill">' + modeBadge + '</span> <span class="stat-pill">Charter Score: <b>' + cs.total + '</b></span></div>' +
    '<p style="font-size:0.82rem;color:var(--ink-soft);margin-top:0;">' + nextTxt + '</p>' +
    '<div class="card" style="font-size:0.82rem;display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:12px;">' +
    '<div>🏛️ Era Score: <b>+' + b.eraPts + '</b></div>' +
    '<div>🏗️ Districts: <b>+' + b.distPts + '</b></div>' +
    '<div>🦴 Archivist Wing: <b>+' + b.archPts + '</b></div>' +
    '<div>🍲 Bistro Rep: <b>+' + b.bistroPts + '</b></div>' +
    '<div>🏇 Derby Ribbons: <b>+' + b.derbyPts + '</b></div>' +
    '<div>❤️ 3-Heart Locals: <b>+' + b.bondPts + '</b></div>' +
    '<div>🔨 Workshop Gear: <b>+' + b.wsPts + '</b></div>' +
    '</div>' +
    '<button id="ch-ok" class="btn green">Back to Suncrest Isle</button>';
  openModal(html, (m) => {
    m.querySelector("#ch-close").onclick = closeModal;
    m.querySelector("#ch-ok").onclick = closeModal;
  });
}

function openContributeModal() {
  const html = '<div style="display:flex;justify-content:space-between;align-items:center;"><h2 style="margin:0;">🤝 Contribute to Kibimori</h2><button class="icon-btn secondary" id="cb-close">✕</button></div>' +
    '<div class="card" style="margin:8px 0;font-size:0.82rem;"><b>Open Roles &amp; Help Wanted</b><br/>• <b>Models &amp; Textures:</b> Character/pet meshes, layered sprites, and PBR/2D sheets for the Customization Studio.<br/>• <b>Music &amp; Audio:</b> Island themes, Bistro loops, and SFX.<br/>• <b>Designs &amp; Systems:</b> UI polish, districts, quests, and balance notes.</div>' +
    '<div class="card" style="margin:8px 0;font-size:0.82rem;">Reach out to <b>Templav</b> on GitHub (<code>github.com/Templav</code>) if you want to contribute in any capacity. Backend server support for in-game ideas and structured feedback is being set up soon.</div>' +
    '<button id="cb-ok" class="btn green">Close</button>';
  openModal(html, (m) => {
    m.querySelector("#cb-close").onclick = closeModal;
    m.querySelector("#cb-ok").onclick = closeModal;
  });
}
function openReferenceGuideModal() {
  const html = '<div style="display:flex;justify-content:space-between;align-items:center;"><h2 style="margin:0;">📖 Suncrest Keybinds & Recipe Guide</h2><button class="icon-btn secondary" id="rg-close">✕</button></div>' +
    '<div class="card" style="margin:8px 0;font-size:0.8rem;"><b>⌨️ Controls</b><br/>• <b>Island:</b> WASD / Arrows or Tap · Shift = Sprint · E / Space = Interact, Fish, or Align Lighthouse.<br/>• <b>Bistro:</b> WASD / Arrows or Tap · Hold E / Space to chop · P2: Arrows + Enter.</div>' +
    '<div class="card" style="margin:8px 0;font-size:0.8rem;"><b>🍲 Bistro Recipes</b><br/>• <b>Golden Melt:</b> Sliced Bread + Cheese<br/>• <b>Harbor Chowder:</b> Boiled Fish + Herb<br/>• <b>Berry Tart:</b> Cut Berry + Cream<br/>• <b>Berry Compote:</b> Berry Jam (Boil Berry) + Sliced Bread</div>' +
    '<div class="card" style="margin:8px 0;font-size:0.8rem;"><b>🌊 Island Schedules</b><br/>• <b>Low Tide Sandbar:</b> 06:00–11:30 & 17:30–20:30 (west of Harbor Pier)<br/>• <b>Lighthouse Night Shift:</b> 17:00+ (SE headland) → +15% Trade & Dawn Beach Salvage<br/>• <b>Traveling Merchant Barge:</b> Docks every 3rd day (Days 3, 6, 9…) east of Harbor Pier</div>' +
    '<div class="card" style="margin:8px 0;font-size:0.78rem;"><b>🤝 Contribute:</b> Want to help with music, designs, models, or textures? Contact <b>Templav</b> on GitHub. Backend server support for ideas and feedback is coming soon.</div>' +
    '<button id="rg-ok" class="btn green">Got it!</button>';
  openModal(html, (m) => {
    m.querySelector("#rg-close").onclick = closeModal;
    m.querySelector("#rg-ok").onclick = closeModal;
  });
}


function openCreditsModal() {
  const html = '<div style="display:flex;justify-content:space-between;align-items:center;"><h2 style="margin:0;">🌟 Credits &amp; Contributors</h2><button class="icon-btn secondary" id="cr-close">✕</button></div>' +
    '<div class="card" style="margin:8px 0;font-size:0.82rem;"><b>Kibimori / Suncrest Isle</b><br/>• <b>Creator &amp; Lead Dev:</b> Templav (GitHub: <code>github.com/Templav</code>)<br/>• <b>Systems:</b> CivEngine, EconomyEngine, Seaside Bistro, Eco-Farm, Suncrest Downs Derby, Velvet Casino Den, Archivist Wing<br/>• <b>Status:</b> Map layout &amp; open-world critter/pet-herd overhaul queued for next pass.</div>' +
    '<div class="card" style="margin:8px 0;font-size:0.82rem;">If you want to help with music, designs, models, textures, or playtesting, contact me at <b>github.com/Templav</b>. Backend server support for ideas and feedback is coming soon.</div>' +
    '<button id="cr-ok" class="btn green">Close</button>';
  openModal(html, (m) => {
    m.querySelector("#cr-close").onclick = closeModal;
    m.querySelector("#cr-ok").onclick = closeModal;
  });
}

function renderReadmeTab() {
  const el = document.getElementById("readme-panel");
  if (!el) return;
  el.innerHTML = '<div class="card" style="margin-bottom:10px;">' +
    '<h3 style="margin-top:0;">📜 Kibimori Read Me</h3>' +
    '<p style="font-size:0.85rem;color:var(--ink-soft);">If you want to help with music, designs, 3D/2D models, textures, audio, or systems, contact me at <b>github.com/Templav</b>. Backend server support for ideas and proper feedback will be set up soon.</p>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;"><button id="btn-rm-credits" class="btn gold">🌟 Open Credits Page</button><button id="btn-rm-contrib" class="btn ghost">🤝 Contributor Roles</button></div>' +
    '</div>' +
    '<div class="card" style="font-size:0.82rem;"><b>Planned Next Pass (Saved Checkpoint)</b><br/>• Full open-world map alignment &amp; breathing room<br/>• Island critters &amp; villager pets with <i>Roam Freely</i> vs. <i>Follow Owner</i> toggles<br/>• Finalized Customization Studio assets &amp; rig parity</div>';
  el.querySelector("#btn-rm-credits").onclick = () => openCreditsModal();
  el.querySelector("#btn-rm-contrib").onclick = () => { if (typeof openContributeModal === "function") openContributeModal(); else openCreditsModal(); };
}
function initGround8Controls() {
  const strip = document.getElementById("tab-strip");
  if (strip && !document.getElementById("g8-utility-bar")) {
    const bar = document.createElement("div");
    bar.id = "g8-utility-bar";
    bar.className = "g8-utility-bar";
    bar.innerHTML = '<button id="btn-g8-charter" class="btn gold" style="padding:4px 9px;font-size:0.78rem;">🏅 Charter Rank</button>' +
      '<button id="btn-g8-guide" class="btn ghost" style="padding:4px 9px;font-size:0.78rem;">📖 Recipes & Keys</button>' +
      '<button id="btn-g8-waves" class="btn ghost" style="padding:4px 9px;font-size:0.78rem;">🌊 Waves: OFF</button>' +
      '<button id="btn-g8-mute" class="btn ghost" style="padding:4px 9px;font-size:0.78rem;">🔊 Audio: ON</button>' +
      '<button id="btn-g8-touch" class="btn ghost" style="padding:4px 9px;font-size:0.78rem;">📱 Touch Pad</button>'; +
      '<button id="btn-g8-contrib" class="btn ghost" style="padding:4px 9px;font-size:0.78rem;">🤝 Contribute</button>'
    strip.insertAdjacentElement('afterend', bar);

    document.getElementById("btn-g8-charter").onclick = () => openCharterModal();
    document.getElementById("btn-g8-guide").onclick = () => openReferenceGuideModal();
    document.getElementById("btn-g8-waves").onclick = (e) => {
      const on = audio.toggleAmbient();
      e.target.textContent = on ? "🌊 Waves: ON" : "🌊 Waves: OFF";
      e.target.className = on ? "btn green" : "btn ghost";
    };
    document.getElementById("btn-g8-mute").onclick = (e) => {
      const muted = audio.toggleMute();
      e.target.textContent = muted ? "🔇 Audio: MUTED" : "🔊 Audio: ON";
      if (muted) { const wb = document.getElementById("btn-g8-waves"); if (wb) { wb.textContent = "🌊 Waves: OFF"; wb.className = "btn ghost"; } }
    };
    document.getElementById("btn-g8-contrib").onclick = () => openContributeModal();
        document.getElementById("btn-g8-touch").onclick = () => {
      document.getElementById("touch-controls")?.classList.toggle("visible");
    };
  }

  // Wire virtual D-Pad & Action button to both Island and Bistro engines
  document.querySelectorAll("[data-vkey]").forEach((btn) => {
    const code = btn.dataset.vkey;
    const press = (ev) => { ev.preventDefault(); islandEngine.keys.add(code); lunchEngine.keys.add(code); };
    const release = (ev) => { ev.preventDefault(); islandEngine.keys.delete(code); lunchEngine.keys.delete(code); };
    btn.addEventListener("pointerdown", press);
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointerleave", release);
    btn.addEventListener("pointercancel", release);
  });
  const actBtn = document.getElementById("btn-touch-action");
  if (actBtn) {
    actBtn.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      if (activeTab === "island") islandEngine.triggerNearestInteract();
      else if (activeTab === "activities" && activeAct === "lunch") { lunchEngine.keys.add("KeyE"); lunchEngine.interactChef(lunchEngine.chefs[0]); }
    });
    const relAct = () => lunchEngine.keys.delete('KeyE');
    actBtn.addEventListener("pointerup", relAct);
    actBtn.addEventListener("pointercancel", relAct);
  }
}
initGround8Controls();
