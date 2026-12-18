// src/modules/sims-npc-ai.js
import { LOCALS_CATALOG } from "./locals-economy.js";

export function createDefaultMotives() {
  return { hunger: 78, energy: 92, fun: 74, social: 70, hygiene: 88, comfort: 82 };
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
  eat:    { x: 895,  y: 745,  label: "Grabbing chowder at the Bistro", restore: { hunger: 45, fun: 8 } },
  social: { x: 1200, y: 760,  label: "Chatting on Town Plaza",         restore: { social: 42, fun: 15 } },
  fish:   { x: 1210, y: 1335, label: "Watching the harbor tide",       restore: { fun: 32, comfort: 20 } },
  sports: { x: 1735, y: 1015, label: "Checking the Club renovations",  restore: { fun: 40, social: 15 } },
  derby:  { x: 560,  y: 1120, label: "Scouting Derby runners",         restore: { fun: 35 } },
  work:   null,
};

export class AdvancedNPCAgent {
  constructor(template) {
    Object.assign(this, template);
    this.x = template.schedule.morning.x; this.y = template.schedule.morning.y;
    this.facing = 1; this.moving = false;
    this.motives = { hunger: 65 + Math.random() * 25, energy: 75 + Math.random() * 20, fun: 65 + Math.random() * 25, social: 60 + Math.random() * 25 };
    this.goal = { type: "work", x: this.x, y: this.y, timer: 4 + Math.random() * 4, label: `${template.role} duties` };
    this.memory = []; this.bubble = ""; this.bubbleTimer = 3 + Math.random() * 5;
  }
  remember(text) { this.memory.unshift(text); if (this.memory.length > 6) this.memory.pop(); }
  chooseNextGoal(period, allNpcs) {
    const scores = [
      { type: "eat",    score: (100 - this.motives.hunger) * 1.25 + (period === "afternoon" ? 18 : 0) },
      { type: "social", score: (100 - this.motives.social) * 1.1 + (period === "evening" ? 22 : 0) },
      { type: "sports", score: (100 - this.motives.fun) * (this.id === "cole" ? 1.4 : 0.85) },
      { type: "derby",  score: (100 - this.motives.fun) * (this.id === "mira" ? 1.5 : 0.75) },
      { type: "fish",   score: (100 - this.motives.energy) * 0.9 + (this.id === "marcus" ? 25 : 5) },
      { type: "work",   score: 44 + Math.random() * 14 },
    ].sort((a, b) => b.score - a.score);
    const pick = scores[0].type;
    if (pick === "work") {
      const base = this.schedule[period] || this.schedule.morning;
      this.goal = { type: "work", x: base.x + (Math.random() - 0.5) * 70, y: base.y + (Math.random() - 0.5) * 70, timer: 6 + Math.random() * 6, label: `${this.role} work` };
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
      if (this.goal.timer <= 0) this.chooseNextGoal(period, allNpcs);
    }
    this.bubbleTimer -= dt;
    if (this.bubbleTimer <= 0) {
      if (this.bubble) { this.bubble = ""; this.bubbleTimer = 5 + Math.random() * 6; }
      else {
        const lines = [
          this.goal.label,
          playerState.pet.hunger < 25 ? `${playerState.custom.pet.name} looks hungry!` : `Loving ${playerState.custom.island.name}!`,
          this.memory[0] ? `Still thinking about: ${this.memory[0]}` : "What should we build next?",
        ];
        this.bubble = lines[Math.floor(Math.random() * lines.length)];
        this.bubbleTimer = 3.6;
      }
    }
  }
}

export function createNPCAgents() { return LOCALS_CATALOG.map((tpl) => new AdvancedNPCAgent(tpl)); }
