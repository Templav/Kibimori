// src/modules/sims-npc-ai.js
import { LOCALS_CATALOG } from "./locals-economy.js";

export function createDefaultMotives() {
  return { hunger: 78, energy: 92, fun: 74, social: 70, hygiene: 88, comfort: 82 };
}

export const VILLAGER_PERKS = {
  clara:  { h3: "+12% Daily Civ Gold",        h4: "Morning Town Grant (+🪙25)",      h5: "Civic Harmony (+5 Loyalty/day)",   gift: { coins: 25 } },
  marcus: { h3: "+15% Harbor Trade Gold",     h4: "Morning Dock Catch (+2 Fish)",    h5: "Harbor Rebate (+🪙30/day)",        gift: { fish: 2 } },
  tessa:  { h3: "-15% Tool & Workshop Coins", h4: "Morning Ore Sample (+2 Copper)",  h5: "Workshop Supply (+1 Iron/day)",    gift: { copperOre: 2 } },
  bruno:  { h3: "+12% Seaside Bistro Pay",    h4: "Morning Kitchen Snack (+1 Club)", h5: "Bistro Prep (+2 Herb/day)",        gift: { sandwich: 1 } },
  cole:   { h3: "+15% Skill XP Gains",        h4: "Morning Trail Mix (+3 Berry)",    h5: "Training Boost (+10 Energy/day)",  gift: { berry: 3 } },
  mira:   { h3: "+15% Island Derby Payouts",  h4: "Morning Paddock Mix (+1 Feed)",   h5: "Scout Stipend (+🪙25/day)",        gift: { derbyFeed: 1 } },
};

export function getHeartLevel(affinity = 0) {
  return Math.max(0, Math.min(5, Math.floor(affinity / 20)));
}

export function getActiveVillagerPerks(localsMap = {}) {
  const h = (id) => getHeartLevel(localsMap[id]?.affinity || 0);
  const careSenders = [];
  const helpers = [];
  for (const l of LOCALS_CATALOG) {
    const lv = h(l.id);
    if (lv >= 4) careSenders.push(l.id);
    if (lv >= 5) helpers.push(l.id);
  }
  return {
    civGoldMult:    h("clara")  >= 3 ? 1.12 : 1.0,
    tradeGoldMult:  h("marcus") >= 3 ? 1.15 : 1.0,
    craftCostMult:  h("tessa")  >= 3 ? 0.85 : 1.0,
    bistroPayMult:  h("bruno")  >= 3 ? 1.12 : 1.0,
    skillXpMult:    h("cole")   >= 3 ? 1.15 : 1.0,
    derbyPayMult:   h("mira")   >= 3 ? 1.15 : 1.0,
    careSenders,
    helpers,
  };
}

export function createDailyBulletin(day = 1) {
  const supplyPool = [
    { item: "wood",      qty: 4, localId: "tessa",  title: "Timber for Workshop Brackets",   rewardCoins: 42, affinity: 14 },
    { item: "fish",      qty: 2, localId: "bruno",  title: "Fresh Catch for Chowder Pot",    rewardCoins: 48, affinity: 14 },
    { item: "herb",      qty: 3, localId: "clara",  title: "Coastal Herbs for Town Hall",    rewardCoins: 44, affinity: 14 },
    { item: "berry",     qty: 3, localId: "cole",   title: "Clubhouse Recovery Smoothies",   rewardCoins: 40, affinity: 14 },
    { item: "copperOre", qty: 2, localId: "marcus", title: "Pier Mooring Copper Bolts",      rewardCoins: 54, affinity: 14 },
  ];
  const taskPool = [
    { track: "fish",   goal: 1, title: "Land a Catch at Harbor Pier",        rewardCoins: 36, bonusItem: "herb",    bonusQty: 2 },
    { track: "bistro", goal: 1, title: "Complete a Seaside Bistro Shift",    rewardCoins: 55, bonusItem: "berry",   bonusQty: 2 },
    { track: "pet",    goal: 2, title: "Bond with Companion Twice Today",    rewardCoins: 30, bonusItem: "sandwich",bonusQty: 1 },
    { track: "farm",   goal: 1, title: "Tend or Harvest at the Eco-Farm",    rewardCoins: 38, bonusItem: "wood",    bonusQty: 3 },
  ];

  const sup = supplyPool[(day - 1) % supplyPool.length];
  const tsk = taskPool[(day + 1) % taskPool.length];
  const ids = LOCALS_CATALOG.map((l) => l.id);
  const stops = [
    ids[(day * 2) % ids.length],
    ids[(day * 2 + 2) % ids.length],
    ids[(day * 2 + 4) % ids.length],
  ];

  return {
    day,
    supply: { ...sup, claimed: false },
    task:   { ...tsk, progress: 0, claimed: false },
    courier: { active: false, stops, index: 0, completed: false },
  };
}

export class SimsLifestyleEngine {
  static drain(motives, dt, activity = "idle") {
    const rates = {
      idle:  { hunger: 0.12, energy: 0.08, fun: 0.10, social: 0.08, hygiene: 0.06, comfort: 0.05 },
      walk:  { hunger: 0.22, energy: 0.18, fun: 0.04, social: 0.06, hygiene: 0.14, comfort: 0.08 },
      work:  { hunger: 0.35, energy: 0.32, fun: 0.18, social: 0.04, hygiene: 0.24, comfort: 0.18 },
      sport: { hunger: 0.30, energy: 0.28, fun: -0.9, social: -0.4, hygiene: 0.30, comfort: 0.10 },
      relax: { hunger: 0.08, energy: -0.6, fun: -0.4, social: 0.02, hygiene: 0.02, comfort: -0.9 },
    };
    const r = rates[activity] || rates.idle;
    for (const k of Object.keys(r)) motives[k] = Math.max(0, Math.min(100, (motives[k] ?? 75) - r[k] * dt));
  }
  static applyAction(motives, deltas) {
    for (const [k, v] of Object.entries(deltas)) if (k in motives) motives[k] = Math.max(0, Math.min(100, motives[k] + v));
  }
  static getMoodlet(motives) {
    const avg = Object.values(motives).reduce((a, b) => a + b, 0) / 6;
    if (motives.hunger < 25) return { label: "Hungry & Lethargic", color: "#c73e45", yieldMult: 0.85, sportsLocked: true };
    if (motives.energy < 20) return { label: "Exhausted", color: "#d65a47", yieldMult: 0.85, sportsLocked: true };
    if (motives.hygiene < 25) return { label: "Grimy (Take a Bath!)", color: "#b97d19", yieldMult: 0.92, sportsLocked: false };
    if (motives.social < 25) return { label: "Lonely (Chat or Pet!)", color: "#6b5578", yieldMult: 0.95, sportsLocked: false };
    if (avg >= 82) return { label: "Inspired & Thriving", color: "#206a62", yieldMult: 1.2, sportsLocked: false };
    if (avg >= 62) return { label: "Content", color: "#2563eb", yieldMult: 1.0, sportsLocked: false };
    return { label: "Unsettled", color: "#b45309", yieldMult: 0.95, sportsLocked: false };
  }
}

const ACTIVITY_SPOTS = {
  eat:    { x: 990,  y: 920,  label: "Grabbing chowder at the Bistro", restore: { hunger: 45, fun: 8 } },
  social: { x: 1320, y: 730,  label: "Chatting on Town Plaza",         restore: { social: 42, fun: 15 } },
  fish:   { x: 1320, y: 1430, label: "Watching the harbor tide",       restore: { fun: 32, comfort: 20 } },
  sports: { x: 2140, y: 1010, label: "Checking the Club renovations",  restore: { fun: 40, social: 15 } },
  derby:  { x: 600,  y: 1310, label: "Scouting Derby runners",         restore: { fun: 35 } },
  work:   null,

};

export class AdvancedNPCAgent {
  constructor(template) {
    Object.assign(this, template);
    this.x = template.schedule.morning.x; this.y = template.schedule.morning.y;
    this.facing = 1; this.moving = false;
    this.motives = { hunger: 65 + Math.random() * 25, energy: 75 + Math.random() * 20, fun: 65 + Math.random() * 25, social: 60 + Math.random() * 25 };
    this.goal = { type: "work", x: this.x, y: this.y, timer: 4 + Math.random() * 4, label: template.role + " duties" };
    this.memory = []; this.bubble = ""; this.bubbleTimer = 3 + Math.random() * 5;
  }
  remember(text) { this.memory.unshift(text); if (this.memory.length > 6) this.memory.pop(); }
  chooseNextGoal(period, allNpcs, weather = "Sunny") {
    const rainBias = weather === "Rainy" ? 28 : 0;
    const scores = [
      { type: "eat",    score: (100 - this.motives.hunger) * 1.25 + (period === "afternoon" ? 18 : 0) + rainBias },
      { type: "social", score: (100 - this.motives.social) * 1.1 + (period === "evening" ? 22 : 0) },
      { type: "sports", score: (100 - this.motives.fun) * (this.id === "cole" ? 1.4 : 0.85) - rainBias * 0.5 },
      { type: "derby",  score: (100 - this.motives.fun) * (this.id === "mira" ? 1.5 : 0.75) - rainBias * 0.4 },
      { type: "fish",   score: (100 - this.motives.energy) * 0.9 + (this.id === "marcus" ? 25 : 5) - rainBias * 0.6 },
      { type: "work",   score: 44 + Math.random() * 14 },
    ].sort((a, b) => b.score - a.score);
    const pick = scores[0].type;
    if (pick === "work") {
      const base = this.schedule[period] || this.schedule.morning;
      this.goal = { type: "work", x: base.x + (Math.random() - 0.5) * 70, y: base.y + (Math.random() - 0.5) * 70, timer: 6 + Math.random() * 6, label: this.role + " work" };
      return;
    }
    const spot = ACTIVITY_SPOTS[pick];
    let tx = spot.x + (Math.random() - 0.5) * 90, ty = spot.y + (Math.random() - 0.5) * 90;
    if (pick === "social") {
      const friend = allNpcs.find((o) => o.id !== this.id && Math.hypot(o.x - spot.x, o.y - spot.y) < 260);
      if (friend) { tx = friend.x + 36; ty = friend.y + 8; }
    }
    this.goal = { type: pick, x: tx, y: ty, timer: 5 + Math.random() * 5, label: spot.label };
  }
  step(dt, period, allNpcs, playerState) {
    this.motives.hunger = Math.max(10, this.motives.hunger - 0.45 * dt);
    this.motives.fun = Math.max(10, this.motives.fun - 0.35 * dt);
    this.motives.social = Math.max(10, this.motives.social - 0.3 * dt);
    this.motives.energy = Math.max(15, this.motives.energy - 0.25 * dt);
    const dx = this.goal.x - this.x, dy = this.goal.y - this.y, d = Math.hypot(dx, dy);
    if (d > 10) { this.x += (dx / d) * 62 * dt; this.y += (dy / d) * 62 * dt; this.facing = dx >= 0 ? 1 : -1; this.moving = true; }
    else {
      this.moving = false; this.goal.timer -= dt;
      const spot = ACTIVITY_SPOTS[this.goal.type];
      if (spot?.restore) for (const [k, v] of Object.entries(spot.restore)) this.motives[k] = Math.min(100, (this.motives[k] || 50) + v * dt * 0.25);
      if (this.goal.timer <= 0) this.chooseNextGoal(period, allNpcs, playerState.weather);
    }
    this.bubbleTimer -= dt;
    if (this.bubbleTimer <= 0) {
      if (this.bubble) { this.bubble = ""; this.bubbleTimer = 5 + Math.random() * 6; }
      else {
        const courier = playerState.townBoard?.courier;
        const waitingMail = courier?.active && !courier.completed && courier.stops[courier.index] === this.id;
        const lines = waitingMail
          ? ["Expecting a harbor parcel! 📮", "Got mail for me? 📮"]
          : [
              this.goal.label,
              playerState.weather === "Rainy" ? "Cozy weather for Bistro chowder!" : playerState.weather === "Starfall" ? "Look at the Starfall sky!" : `Loving ${playerState.custom.island.name}!`, playerState.pet.hunger < 25 ? `${playerState.custom.pet.name} looks hungry!` : (this.memory[0] ? `Still thinking about: ${this.memory[0]}` : "Check the Town Bulletin Board!"),
            ];
        this.bubble = lines[Math.floor(Math.random() * lines.length)];
        this.bubbleTimer = 3.6;
      }
    }
  }
}

export function createNPCAgents() { return LOCALS_CATALOG.map((tpl) => new AdvancedNPCAgent(tpl)); }
