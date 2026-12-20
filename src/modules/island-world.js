// src/modules/island-world.js
import { PlayerAvatarRenderer, PetRendererV2 } from "./customization-studio.js";
import { SkeletonRigRenderer } from "./rig-draw-studio.js";
import { createNPCAgents } from "./sims-npc-ai.js";
import { DISTRICT_PLOTS, DISTRICTS } from "./civ-progression.js";

export const LANDMARKS = [
  { id: "home",      label: "Your Cottage (Sleep / Bath / Relax)", x: 760,  y: 495,  w: 132, h: 92,  action: "cottage", icon: "🏡" },
  { id: "town_hall", label: "Town Hall (Civ Council)",             x: 1180, y: 505,  w: 154, h: 98,  action: "civ",     icon: "🏛️" },
  { id: "bistro",    label: "Seaside Bistro (Kitchen Shift)",      x: 865,  y: 695,  w: 126, h: 82,  action: "lunch",   icon: "🍲" },
  { id: "farm",      label: "Eco-Farm (Spore Terraforming)",       x: 560,  y: 785,  w: 146, h: 94,  action: "farm",    icon: "🌱" },
  { id: "market",    label: "Harbor Exchange (Economy)",           x: 1325, y: 1130, w: 134, h: 82,  action: "market",  icon: "⚖️" },
  { id: "pier",      label: "Harbor Pier (Go Fishing)",            x: 1210, y: 1355, w: 110, h: 65,  action: "fish",    icon: "🎣" },
  { id: "workshop",  label: "Timber Workshop (Craft Gear & Decor)",x: 1475, y: 525,  w: 126, h: 82,  action: "workshop",icon: "🔨" },
  { id: "bulletin",  label: "Town Bulletin & Postmaster Board",    x: 1110, y: 645,  w: 84,  h: 58,  action: "bulletin",icon: "📋" },
  { id: "lighthouse",label: "Suncrest Lighthouse (Night Shift)",   x: 1615, y: 1285, w: 96,  h: 112, action: "lighthouse",icon: "🗼" },
  { id: "futsal",    label: "Futsal Pitch (Planned Update)",       x: 1850, y: 945,  w: 165, h: 108, action: "futsal",  icon: "⚽", planned: true },
  { id: "pool",      label: "Billiards Lounge (Planned Update)",   x: 1630, y: 970,  w: 120, h: 84,  action: "pool",    icon: "🎱", planned: true },
  { id: "golf",      label: "Putt Party Greens (Planned Update)",  x: 1820, y: 1210, w: 155, h: 96,  action: "golf",    icon: "⛳", planned: true },
  { id: "casino",    label: "Velvet Casino Den (Slots & Cards)",   x: 890,  y: 1165, w: 140, h: 88,  action: "casino",  icon: "🎰" },
  { id: "derby",     label: "Suncrest Downs (Island Derby)",       x: 520,  y: 1065, w: 175, h: 105, action: "derby",   icon: "🏇" },
];

// Hidden Aquatic Update Easter Egg off the tip of the Harbor Pier
const AQUATIC_EGG = { id: "aquatic_egg", x: 1210, y: 1448, label: "Strange Bubbling Brass Bell (?)" };

export class LivingIslandEngine {
  constructor(canvas, game, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.game = game;
    this.cb = callbacks;

    this.world = { w: 2200, h: 1520 };
    this.player = { x: 1120, y: 740, vx: 0, vy: 0, facing: 1, tx: null, ty: null, moving: false };
    this.pet = { x: 1058, y: 762, animState: "idle", animTimer: 0 };
    this.cam = { x: 650, y: 490 };
    this.keys = new Set();
    this.timeOfDay = 9.0;
    this.t = 0;

    this.npcs = createNPCAgents();
    this.particles = [];
    this.popups = [];
    this.nearestTarget = null;
    this.shake = 0;
    this.hitStop = 0;
    this.lootOrbs = [];
    this.fishing = { active: false, pos: 0.1, dir: 1, speed: 1.15, zoneStart: 0.36, zoneW: 0.28, target: null };
    this.lighthouseGame = { active: false, round: 0, guided: 0, pos: 0.1, dir: 1, speed: 1.25, zoneStart: 0.35, zoneW: 0.24, isNight: false };

    // Pre-scattered decorative wildflowers for Coastal Storybook charm
    this.flowers = Array.from({ length: 48 }, (_, i) => ({
      x: 240 + ((i * 197) % 1680),
      y: 230 + ((i * 131) % 1040),
      col: ["#f8fafc", "#fde047", "#f9a8d4", "#93c5fd"][i % 4],
    }));

    this.bindInput();
  }

  bindInput() {
    this.canvas.addEventListener("pointerdown", (e) => {
      if (this.lighthouseGame.active) { this.pulseLighthouse(); return; }
      if (this.fishing.active) { this.reelFishing(); return; }
      const r = this.canvas.getBoundingClientRect();
      const wx = ((e.clientX - r.left) / r.width) * this.canvas.width + this.cam.x;
      const wy = ((e.clientY - r.top) / r.height) * this.canvas.height + this.cam.y;

      if (Math.hypot(wx - this.pet.x, wy - this.pet.y) < 46) { this.petCompanion(); return; }

      const direct = this.findInteractableAt(wx, wy, 58);
      if (direct && Math.hypot(direct.x - this.player.x, direct.y - this.player.y) < 135) {
        this.interactWith(direct); return;
      }
      this.player.tx = Math.max(180, Math.min(this.world.w - 180, wx));
      this.player.ty = Math.max(170, Math.min(this.world.h - 90, wy));
      this.pendingAutoInteract = direct || null;
    });
  }

  petCompanion() {
    this.pet.animState = "celebrate";
    this.pet.animTimer = 1.1;
    const msg = this.game.petCompanion();
    this.spawnParticles(this.pet.x, this.pet.y - 20, "#ff6b9d", 10);
    this.addPopup(this.pet.x, this.pet.y - 42, "♥ " + msg, "#ff8fb3");
    this.cb.onToast?.(msg);
  }

  triggerNearestInteract() {
    if (this.lighthouseGame.active) { this.pulseLighthouse(); return; }
    if (this.fishing.active) { this.reelFishing(); return; }
    if (this.nearestTarget) this.interactWith(this.nearestTarget);
  }

  findInteractableAt(wx, wy, radius = 108) {
    const list = [
      { kind: "pet", id: "pet", label: `Pet ${this.game.state.custom.pet.name} ♥`, x: this.pet.x, y: this.pet.y },
      { kind: "easter_egg", id: AQUATIC_EGG.id, label: AQUATIC_EGG.label, x: AQUATIC_EGG.x, y: AQUATIC_EGG.y },
    ];
    for (const n of this.npcs) list.push({ kind: "npc", id: n.id, label: `Talk to ${n.name}`, x: n.x, y: n.y, ref: n });
    for (const lm of LANDMARKS) list.push({ kind: "landmark", id: lm.id, label: lm.label, x: lm.x, y: lm.y, ref: lm });
    for (const p of DISTRICT_PLOTS) {
      const built = this.game.state.civ.plots[p.id];
      list.push({ kind: "plot", id: p.id, label: built ? `${DISTRICTS[built].name} (Inspect)` : `${p.label} (Build District)`, x: p.x, y: p.y, ref: p });
    }
    for (const spot of (this.game.state.digSpots || [])) {
      if (!spot.found) list.push({ kind: "dig", id: spot.id, label: `Dig Sparkle Spot (Pip ${this.game.state.pipRole === "forager" ? "🐾!" : "?"})`, x: spot.x, y: spot.y, ref: spot });
    }
    for (const sv of (this.game.state.lighthouse?.salvageSpots || [])) {
      if (!sv.found) list.push({ kind: "salvage", id: sv.id, label: `Open ${sv.label} 📦`, x: sv.x, y: sv.y, ref: sv });
    }
    if (this.isLowTide()) {
      for (const tp of (this.game.state.tidePools || [])) {
        if (!tp.found) list.push({ kind: "tidepool", id: tp.id, label: `Gather ${tp.label} (Low Tide!)`, x: tp.x, y: tp.y, ref: tp });
      }
    }
    for (const node of this.game.state.nodes) {
      if (node.hp > 0) list.push({ kind: "node", id: node.id, label: `${node.kind === "tree" ? "Chop" : node.kind === "mine" ? "Mine" : "Forage"} ${node.label}`, x: node.x, y: node.y, ref: node });
    }
    let best = null, bestD = radius;
    for (const c of list) { const d = Math.hypot(c.x - wx, c.y - wy); if (d < bestD) { bestD = d; best = c; } }
    return best;
  }

  interactWith(target) {
    if (!target) return;
    if (target.kind === "pet") { this.petCompanion(); return; }
    if (target.kind === "easter_egg") { this.cb.onAquaticEasterEgg?.(); return; }
    if (target.kind === "npc") { this.cb.onTalkLocal?.(target.id, target.ref); return; }
    if (target.kind === "plot") { this.cb.onOpenPlot?.(target.id); return; }
    if (target.kind === "landmark") {
      if (target.ref.planned) { this.cb.onPlannedFeature?.(target.ref.label.split(" (")[0]); return; }
      const act = target.ref.action;
      if (act === "cottage") this.cb.onOpenCottage?.();
      else if (act === "workshop") this.cb.onOpenWorkshop?.();
      else if (act === "bulletin") this.cb.onOpenBulletin?.();
      else if (act === "lighthouse") this.startLighthouseShift();
      else if (act === "fish") this.startFishing(target);
      else this.cb.onOpenTab?.(act);
      return;
    }
    if (target.kind === "salvage") {
      const res = this.game.collectSalvage(target.id);
      if (!res.ok) { this.cb.onToast?.(res.msg); return; }
      this.pet.animState = "celebrate"; this.pet.animTimer = 0.8;
      this.spawnParticles(target.x, target.y, "#f5c518", 14);
      this.spawnLootOrbs(target.x, target.y, "#f5c518", 4);
      this.addPopup(target.x, target.y - 26, res.msg, "#fde047");
      this.cb.onToast?.(res.msg);
      return;
    }
    if (target.kind === "tidepool") {
      const res = this.game.forageTidePool(target.id);
      if (!res.ok) { this.cb.onToast?.(res.msg); return; }
      this.pet.animState = "celebrate"; this.pet.animTimer = 0.8;
      this.spawnParticles(target.x, target.y, "#38bdf8", 12);
      this.spawnLootOrbs(target.x, target.y, "#38bdf8", 4);
      this.addPopup(target.x, target.y - 26, res.msg, "#a5f3fc");
      this.cb.onToast?.(res.msg);
      return;
    }
    if (target.kind === "dig") {
      const res = this.game.digHiddenSpot(target.id);
      if (!res.ok) { this.cb.onToast?.(res.msg); return; }
      this.pet.animState = "celebrate"; this.pet.animTimer = 0.9;
      this.spawnParticles(target.x, target.y, "#fde047", 14);
      this.spawnLootOrbs(target.x, target.y, "#f5c518", 4);
      this.addPopup(target.x, target.y - 28, res.msg, "#fde047");
      this.cb.onToast?.(res.msg);
      return;
    }
    if (target.kind === "node") {
      const res = this.game.hitNode(target.id, this.getDayPeriod());
      if (!res.ok) { this.cb.onToast?.(res.msg); return; }
      this.pet.animState = res.kind === "tree" ? "chop" : res.kind === "mine" ? "mine" : "celebrate";
      this.pet.animTimer = 0.55;
      this.shake = res.crit ? 7.5 : 3.5;
      this.hitStop = res.crit ? 0.055 : 0.028;
      const pCol = res.kind === "tree" ? "#a47148" : res.kind === "mine" ? "#7dd3fc" : "#4ade80";
      this.spawnParticles(target.x, target.y, pCol, res.crit ? 14 : 8);
      if (res.broken) this.spawnLootOrbs(target.x, target.y, pCol, res.crit ? 5 : 3);
      const popText = res.broken
        ? Object.entries(res.yields).map(([k, v]) => `+${v} ${k}`).join(" ") + (res.bonusCoins ? ` +🪙${res.bonusCoins}` : "")
        : (res.crit ? "CRIT!" : "HIT!");
      this.addPopup(target.x, target.y - 26, popText, res.crit ? "#fde047" : "#fff2a6");
    }
  }

  startFishing(target) {
    if (this.game.state.mode !== "creative" && this.game.state.motives.energy < 4) {
      this.cb.onToast?.("Too tired to fish! Eat or rest at your Cottage.");
      return;
    }
    const hasReel = Boolean(this.game.state.workshop?.angler_reel);
    const zoneW = hasReel ? 0.36 : 0.24;
    const zoneStart = 0.18 + Math.random() * (0.64 - zoneW);
    this.fishing = { active: true, pos: 0.04, dir: 1, speed: hasReel ? 1.0 : 1.28, zoneStart, zoneW, target };
    this.game.audio?.forage();
    this.cb.onToast?.("🎣 Line cast! Press E / Space or Tap in the GREEN/GOLD zone!");
  }

  reelFishing() {
    const f = this.fishing;
    if (!f.active) return;
    f.active = false;
    const target = f.target || { x: this.player.x, y: this.player.y };
    const inGreen = f.pos >= f.zoneStart && f.pos <= f.zoneStart + f.zoneW;
    const center = f.zoneStart + f.zoneW / 2;
    const perfect = Math.abs(f.pos - center) <= f.zoneW * 0.24;
    if (!inGreen) {
      this.game.audio?.orderFail();
      this.addPopup(target.x, target.y - 24, "Splash! Got away!", "#fca5a5");
      this.cb.onToast?.("Fish slipped off the hook! Aim for the green/gold zone.");
      return;
    }
    const res = this.game.goFishing({ period: this.getDayPeriod(), perfect });
    this.pet.animState = "celebrate"; this.pet.animTimer = 0.85;
    this.spawnParticles(target.x, target.y + 14, perfect ? "#fde047" : "#7dd3fc", perfect ? 16 : 10);
    this.spawnLootOrbs(target.x, target.y + 10, "#7dd3fc", perfect ? 5 : 3);
    this.addPopup(target.x, target.y - 28, res.msg, perfect ? "#fde047" : "#a5f3fc");
    this.cb.onToast?.(res.msg);
  }

  spawnLootOrbs(x, y, color, count = 3) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const sp = 90 + Math.random() * 70;
      this.lootOrbs.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70, age: 0, color });
    }
  }

  spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, sp = 1.4 + Math.random() * 3.5;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, life: 0.55 + Math.random() * 0.3, color });
    }
  }
  addPopup(x, y, text, color = "#fff") { this.popups.push({ x, y, text, color, life: 1.5 }); }
  getDayPeriod() { return this.timeOfDay < 12 ? "morning" : this.timeOfDay < 17.5 ? "afternoon" : "evening"; }
  isLowTide() { return (this.timeOfDay >= 6.0 && this.timeOfDay < 11.5) || (this.timeOfDay >= 17.5 && this.timeOfDay < 20.5); }

  step(dt) {
    this.t += dt;
    if (this.hitStop > 0) { this.hitStop = Math.max(0, this.hitStop - dt); return; }
    this.timeOfDay += dt * 0.014;
    if (this.timeOfDay >= 23.0) this.timeOfDay = 6.5;

    if (this.fishing.active) {
      this.fishing.pos += this.fishing.dir * this.fishing.speed * dt;
      if (this.fishing.pos >= 1) { this.fishing.pos = 1; this.fishing.dir = -1; }
      else if (this.fishing.pos <= 0) { this.fishing.pos = 0; this.fishing.dir = 1; }
    }

    let dx = this.fishing.active ? 0 : ((this.keys.has("KeyD") || this.keys.has("ArrowRight") ? 1 : 0) - (this.keys.has("KeyA") || this.keys.has("ArrowLeft") ? 1 : 0));
    let dy = this.fishing.active ? 0 : ((this.keys.has("KeyS") || this.keys.has("ArrowDown") ? 1 : 0) - (this.keys.has("KeyW") || this.keys.has("ArrowUp") ? 1 : 0));
    const dietMult = this.game.state.pipDiet?.activeTrait === "energetic" ? 1.14 : 1.0;
    const strideMult = (this.game.state.derby?.ribbons?.gold || 0) >= 1 ? 1.08 : 1.0;
    const speed = (this.keys.has("ShiftLeft") ? 295 : 210) * dietMult * strideMult;

    if (dx || dy) {
      this.player.tx = null; this.pendingAutoInteract = null;
      const m = Math.hypot(dx, dy);
      this.player.vx = (dx / m) * speed; this.player.vy = (dy / m) * speed;
      this.player.moving = true;
      if (Math.abs(dx) > 0.1) this.player.facing = dx > 0 ? 1 : -1;
    } else if (this.player.tx !== null) {
      const rx = this.player.tx - this.player.x, ry = this.player.ty - this.player.y, d = Math.hypot(rx, ry);
      if (d > 10) { this.player.vx = (rx / d) * speed; this.player.vy = (ry / d) * speed; this.player.moving = true; if (Math.abs(rx) > 4) this.player.facing = rx > 0 ? 1 : -1; }
      else { this.player.vx = 0; this.player.vy = 0; this.player.moving = false; this.player.tx = null; if (this.pendingAutoInteract) { const tgt = this.pendingAutoInteract; this.pendingAutoInteract = null; this.interactWith(tgt); } }
    } else { this.player.vx *= 0.7; this.player.vy *= 0.7; this.player.moving = false; }

    this.player.x = Math.max(190, Math.min(this.world.w - 190, this.player.x + this.player.vx * dt));
    this.player.y = Math.max(175, Math.min(this.world.h - 85, this.player.y + this.player.vy * dt));

    this.game.tickMotives(dt, this.player.moving ? "walk" : "idle");

    const pdx = this.player.x - this.player.facing * 46 - this.pet.x, pdy = this.player.y + 18 - this.pet.y, pd = Math.hypot(pdx, pdy);
    const petSpd = this.game.state.pet.hunger < 25 ? 80 : 195;
    if (pd > 34) { this.pet.x += (pdx / pd) * Math.min(pd, petSpd * dt); this.pet.y += (pdy / pd) * Math.min(pd, petSpd * dt); }
    if (this.pet.animTimer > 0) { this.pet.animTimer -= dt; if (this.pet.animTimer <= 0) this.pet.animState = "idle"; }

    const period = this.getDayPeriod();
    for (const n of this.npcs) n.step(dt, period, this.npcs, this.game.state);
    this.nearestTarget = this.findInteractableAt(this.player.x, this.player.y, 122);

    const tx = Math.max(0, Math.min(this.world.w - this.canvas.width, this.player.x - this.canvas.width / 2));
    const ty = Math.max(0, Math.min(this.world.h - this.canvas.height, this.player.y - this.canvas.height / 2));
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 6.5);
    this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 6.5);

    this.shake *= 0.85;
    for (const p of this.particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.14; p.life -= dt; }
    this.particles = this.particles.filter((p) => p.life > 0);
    const magnetRadius = this.game.state.pipRole === "collector" ? 260 : 140;
    for (let i = this.lootOrbs.length - 1; i >= 0; i--) {
      const orb = this.lootOrbs[i];
      orb.age += dt;
      if (orb.age < 0.25) {
        orb.x += orb.vx * dt; orb.y += orb.vy * dt; orb.vy += 320 * dt;
      } else {
        const ox = this.player.x - orb.x, oy = this.player.y - orb.y, od = Math.hypot(ox, oy) || 1;
        if (od < magnetRadius || orb.age > 0.45) {
          const pull = 460 * dt;
          orb.x += (ox / od) * Math.min(od, pull);
          orb.y += (oy / od) * Math.min(od, pull);
        }
        if (od < 18 || orb.age > 2.0) this.lootOrbs.splice(i, 1);
      }
    }
    for (const pop of this.popups) { pop.y -= 26 * dt; pop.life -= dt; }
    this.popups = this.popups.filter((p) => p.life > 0);
  }

  render() {
    const ctx = this.ctx, cw = this.canvas.width, ch = this.canvas.height;
    const st = this.game.state, isl = st.custom.island;
    const seasonGrass = { Spring: "#6aa871", Summer: "#579b64", Autumn: "#c38e53", Winter: "#bfd6df" };
    const pathCols = { cobble: "#c8c2b6", dirt: "#d8be8f", brick: "#b77a66", slate: "#adb8be" };

    ctx.clearRect(0, 0, cw, ch);
    ctx.save();
    if (this.shake > 0.3) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    ctx.translate(-Math.round(this.cam.x), -Math.round(this.cam.y));

    // Layered Coastal Ocean + Shallow Turquoise Reef Rim + Animated Foam
    ctx.fillStyle = "#1d6a8e"; ctx.fillRect(0, 0, this.world.w, this.world.h);
    ctx.fillStyle = "#3195b5";
    ctx.beginPath(); ctx.roundRect(96, 84, this.world.w - 192, this.world.h - 170, 145); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.38)"; ctx.lineWidth = 5;
    const foam = Math.sin(this.t * 2) * 5;
    ctx.beginPath(); ctx.roundRect(126 - foam, 110 - foam, this.world.w - 252 + foam * 2, this.world.h - 224 + foam * 2, 122); ctx.stroke();

    // Warm Sand Shore + Lush Storybook Meadow
    ctx.fillStyle = "#ead4a4"; ctx.beginPath(); ctx.roundRect(140, 122, this.world.w - 280, this.world.h - 250, 110); ctx.fill();
    // Tidepool Sandbar (Low Tide) west of Harbor Pier
    const lowTide = this.isLowTide();
    ctx.fillStyle = lowTide ? "#e7cf9a" : "rgba(74, 178, 198, 0.45)";
    ctx.beginPath(); ctx.ellipse(1045, 1368, lowTide ? 128 : 96, lowTide ? 48 : 34, 0, 0, Math.PI * 2); ctx.fill();
    if (lowTide) {
      ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(1045, 1368, 132 + Math.sin(this.t * 2.5) * 3, 52 + Math.sin(this.t * 2.5) * 2, 0, 0, Math.PI * 2); ctx.stroke();
      for (const tp of (st.tidePools || [])) {
        if (tp.found) continue;
        const glow = 0.5 + 0.5 * Math.sin(this.t * 4 + tp.x);
        ctx.fillStyle = "#0ea5e9"; ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(tp.x, tp.y, 18, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
        ctx.fillText(tp.drop === "crystal" ? "💎" : tp.drop === "fish" ? "🦀" : "🐚", tp.x, tp.y - 6 - glow * 4);
      }
    }
    ctx.fillStyle = seasonGrass[this.game.seasonName] || "#6aa871";
    ctx.beginPath(); ctx.roundRect(184, 166, this.world.w - 368, this.world.h - 338, 86); ctx.fill();

    // Wildflower speckles
    for (const f of this.flowers) {
      ctx.fillStyle = f.col; ctx.beginPath(); ctx.arc(f.x, f.y, 2.6, 0, Math.PI * 2); ctx.fill();
    }

    // Crystal Foothills & Whispering Grove
    ctx.fillStyle = "#6a747f"; ctx.beginPath(); ctx.roundRect(1540, 200, 440, 490, 64); ctx.fill();
    ctx.fillStyle = "rgba(28, 76, 46, 0.24)"; ctx.beginPath(); ctx.roundRect(230, 210, 490, 520, 72); ctx.fill();

    // Pathways with soft border
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    const drawPaths = (col, width) => {
      ctx.strokeStyle = col; ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(760, 560); ctx.lineTo(1200, 740); ctx.lineTo(1200, 580);
      ctx.moveTo(1200, 740); ctx.lineTo(1240, 1340);
      ctx.moveTo(1200, 740); ctx.lineTo(1800, 1020);
      ctx.moveTo(1200, 740); ctx.lineTo(560, 1080);
      ctx.moveTo(920, 1165); ctx.lineTo(1210, 1140);
      ctx.stroke();
    };
    drawPaths("rgba(45, 58, 52, 0.22)", 48);
    drawPaths(pathCols[isl.pathStyle] || "#c8c2b6", 40);

    // Central Town Plaza & Island Flag
    ctx.fillStyle = "#e3d9c6"; ctx.strokeStyle = "#9e907a"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(1200, 740, 114, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#4b3e35"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(1200, 740); ctx.lineTo(1200, 666); ctx.stroke();
    ctx.fillStyle = isl.flagPrimary; ctx.fillRect(1202, 668, 44, 26);
    ctx.fillStyle = isl.flagAccent; ctx.fillRect(1202, 678, 44, 6);
    ctx.fillStyle = "#1e292b"; ctx.font = "bold 12px Georgia, serif"; ctx.textAlign = "center"; ctx.fillText(isl.name, 1200, 770);

    // Lighthouse Sweeping Beam (Evening/Night) & Beach Salvage Crates
    if (this.timeOfDay >= 16.8 || st.lighthouse?.litToday) {
      const ang = this.t * 0.9;
      ctx.save();
      ctx.translate(1615, 1250);
      ctx.rotate(ang);
      const beam = ctx.createLinearGradient(0, 0, 260, 0);
      beam.addColorStop(0, "rgba(253, 224, 71, 0.42)");
      beam.addColorStop(1, "rgba(253, 224, 71, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(260, -52); ctx.lineTo(260, 52); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    for (const sv of (st.lighthouse?.salvageSpots || [])) {
      if (sv.found) continue;
      ctx.fillStyle = "#b45309"; ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(sv.x - 16, sv.y - 12, 32, 24, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("📦", sv.x, sv.y + 4);
    }

    // Timber Harbor Pier
    ctx.fillStyle = "#8a5c38"; ctx.strokeStyle = "#3f2816"; ctx.lineWidth = 3;
    ctx.fillRect(1165, 1300, 90, 134); ctx.strokeRect(1165, 1300, 90, 134);
    ctx.strokeStyle = "rgba(50,30,15,0.4)"; ctx.lineWidth = 2;
    for (let py = 1316; py < 1430; py += 16) { ctx.beginPath(); ctx.moveTo(1168, py); ctx.lineTo(1252, py); ctx.stroke(); }

    // HIDDEN AQUATIC EASTER EGG: Shimmering Bubbles + Submerged Brass Diving Bell off the Pier!
    const bobEgg = Math.sin(this.t * 3) * 3;
    ctx.strokeStyle = "rgba(186, 240, 255, 0.75)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(AQUATIC_EGG.x, AQUATIC_EGG.y, 16 + Math.sin(this.t * 4) * 4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#b98632"; ctx.strokeStyle = "#1e292b"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(AQUATIC_EGG.x, AQUATIC_EGG.y + bobEgg, 11, Math.PI, 0); ctx.lineTo(AQUATIC_EGG.x + 11, AQUATIC_EGG.y + 6 + bobEgg); ctx.lineTo(AQUATIC_EGG.x - 11, AQUATIC_EGG.y + 6 + bobEgg); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#7dd3fc"; ctx.beginPath(); ctx.arc(AQUATIC_EGG.x, AQUATIC_EGG.y + bobEgg, 4.2, 0, Math.PI * 2); ctx.fill();

    // Civ District Plots
    for (const p of DISTRICT_PLOTS) {
      const distId = st.civ.plots[p.id];
      ctx.save(); ctx.translate(p.x, p.y);
      if (distId) {
        const d = DISTRICTS[distId];
        ctx.fillStyle = "rgba(20,30,34,0.22)"; ctx.beginPath(); ctx.roundRect(-50, -30, 108, 76, 14); ctx.fill();
        ctx.fillStyle = d.color; ctx.strokeStyle = "#1e292b"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(-52, -38, 104, 76, 14); ctx.fill(); ctx.stroke();
        ctx.font = "26px sans-serif"; ctx.textAlign = "center"; ctx.fillText(d.icon, 0, 8);
        ctx.fillStyle = "#fff"; ctx.font = "bold 11px sans-serif"; ctx.fillText(d.name, 0, 50);
      } else {
        ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]);
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.beginPath(); ctx.roundRect(-48, -32, 96, 64, 12); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "#fff"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.fillText("🏗️ " + p.label, 0, -4);
        ctx.fillStyle = "#ffe66d"; ctx.font = "10px sans-serif"; ctx.fillText(p.features.join(" · "), 0, 14);
      }
      ctx.restore();
    }

    // Landmarks (Storybook architecture + Greyed-out Planned Future Update badge on Futsal, Pool & Golf)
    for (const lm of LANDMARKS) {
      ctx.save(); ctx.translate(lm.x, lm.y);
      if (lm.id !== "pier") {
        // Ground drop shadow
        ctx.fillStyle = "rgba(20,32,36,0.22)";
        ctx.beginPath(); ctx.roundRect(-lm.w / 2 + 5, -lm.h / 2 + 7, lm.w, lm.h, 14); ctx.fill();

        ctx.fillStyle = lm.planned ? "#9aa3a7"
          : lm.id === "farm" ? "#8b6b4a"
          : lm.id === "casino" ? "#4c1d95"
          : lm.id === "derby" ? "#2f7d4b"
          : (lm.id === "home" ? (isl.wallColor || "#f6efe2") : "#f5ede0");
        ctx.strokeStyle = lm.planned ? "#5a6366" : "#222d30"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(-lm.w / 2, -lm.h / 2, lm.w, lm.h, 14); ctx.fill(); ctx.stroke();

        if (!["futsal", "derby", "golf", "farm"].includes(lm.id)) {
          ctx.fillStyle = lm.planned ? "#737d82" : lm.id === "home" ? isl.roofColor : lm.id === "casino" ? "#a63d2d" : lm.id === "town_hall" ? "#23354f" : "#206a62";
          ctx.beginPath(); ctx.moveTo(-lm.w / 2 - 8, -lm.h / 2 + 12); ctx.lineTo(0, -lm.h / 2 - (lm.id === "home" && isl.roofStyle === "cottage" ? 32 : 22)); ctx.lineTo(lm.w / 2 + 8, -lm.h / 2 + 12); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        if (lm.planned) {
          ctx.fillStyle = "rgba(30,41,43,0.78)";
          ctx.beginPath(); ctx.roundRect(-52, 14, 104, 18, 6); ctx.fill();
          ctx.fillStyle = "#e2e8f0"; ctx.font = "bold 9px sans-serif"; ctx.textAlign = "center";
          ctx.fillText("PLANNED UPDATE", 0, 26);
        }
      }
      ctx.font = "24px sans-serif"; ctx.textAlign = "center";
      ctx.globalAlpha = lm.planned ? 0.5 : 1;
      ctx.fillText(lm.icon, 0, 4);
      ctx.globalAlpha = 1;
      ctx.fillStyle = lm.planned ? "#d1d5db" : "#fff"; ctx.strokeStyle = "#1c2426"; ctx.lineWidth = 3; ctx.font = "bold 11px sans-serif";
      ctx.strokeText(lm.label.split(" (")[0], 0, lm.h / 2 + 16);
      ctx.fillText(lm.label.split(" (")[0], 0, lm.h / 2 + 16);
      ctx.restore();
    }

    // Resource Nodes
    for (const n of st.nodes) {
      if (n.hp <= 0) continue;
      ctx.save(); ctx.translate(n.x, n.y);
      ctx.fillStyle = "rgba(20,30,30,0.2)"; ctx.beginPath(); ctx.ellipse(0, 24, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
      if (n.kind === "tree") {
        ctx.fillStyle = "#6e4727"; ctx.fillRect(-7, 2, 14, 24);
        ctx.fillStyle = "#2b7546"; ctx.strokeStyle = "#1a3826"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, -10, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#41965d"; ctx.beginPath(); ctx.arc(-6, -15, 12, 0, Math.PI * 2); ctx.fill();
      } else if (n.kind === "forage") {
        ctx.fillStyle = "#398852"; ctx.strokeStyle = "#1a3826"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(0, 4, 22, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = n.drop === "berry" ? "#e0486c" : "#a7f3d0";
        for (const [bx, by] of [[-8, 2], [7, -2], [0, 8]]) { ctx.beginPath(); ctx.arc(bx, by, 4, 0, Math.PI * 2); ctx.fill(); }
      } else {
        ctx.fillStyle = n.drop === "crystal" ? "#6ed4ff" : "#d97b43"; ctx.strokeStyle = "#1f242b"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-20, 15); ctx.lineTo(-10, -16); ctx.lineTo(7, -20); ctx.lineTo(20, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(-20, 24, 40, 5);
      ctx.fillStyle = "#ffe066"; ctx.fillRect(-20, 24, 40 * (n.hp / n.maxHp), 5);
      ctx.restore();
    }

    // Y-Sorted Actors
    const actors = [
      ...this.npcs.map((n) => ({ y: n.y, draw: () => {
        PlayerAvatarRenderer.draw(ctx, n.x, n.y, n.avatar, { moving: n.moving, facing: n.facing, t: this.t, scale: 1 });
        ctx.fillStyle = "rgba(24,34,38,0.8)"; ctx.beginPath(); ctx.roundRect(n.x - 42, n.y - 54, 84, 16, 6); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center"; ctx.fillText(n.name, n.x, n.y - 42);
        const cState = st.townBoard?.courier;
        const courierTargetId = cState?.active && !cState.completed ? cState.stops[cState.index] : null;
        if (courierTargetId === n.id) {
          const bounce = Math.sin(this.t * 6) * 4;
          ctx.font = "bold 16px sans-serif";
          ctx.fillText("📮", n.x, n.y - 62 + bounce);
        }
        if (n.bubble) {
          const bw = Math.max(115, n.bubble.length * 5.6);
          ctx.fillStyle = "#fffdf8"; ctx.strokeStyle = "#273437"; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.roundRect(n.x - bw / 2, n.y - 80, bw, 22, 8); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#1e292b"; ctx.font = "10px sans-serif"; ctx.fillText(n.bubble, n.x, n.y - 65);
        }
      }})),
      { y: this.pet.y, draw: () => {
        PetRendererV2.draw(ctx, this.pet.x, this.pet.y, st.custom.pet, { state: this.pet.animState, t: this.t, hunger: st.pet.hunger, scale: 0.62 });
        if ((st.derby?.ribbons?.gold || 0) >= 1) {
          ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
          ctx.fillText("🥇", this.pet.x + 18, this.pet.y - 26);
        }
      }},
      { y: this.player.y, draw: () => {
        if (st.customRig?.enabled) SkeletonRigRenderer.draw(ctx, this.player.x, this.player.y, st.customRig, { clip: this.player.moving ? "walk" : "idle", t: this.t, facing: this.player.facing, scale: 1.05 });
        else PlayerAvatarRenderer.draw(ctx, this.player.x, this.player.y, st.custom.player, { moving: this.player.moving, facing: this.player.facing, t: this.t, scale: 1.05 });
        ctx.fillStyle = "#f5c518"; ctx.strokeStyle = "#1e292b"; ctx.lineWidth = 2.5; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
        ctx.strokeText(st.custom.player.name, this.player.x, this.player.y - 46);
        ctx.fillText(st.custom.player.name, this.player.x, this.player.y - 46);
      }},
    ];
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) a.draw();

    // Render Dig Spots & Magnet Loot Orbs
    for (const spot of (st.digSpots || [])) {
      if (spot.found) continue;
      const isForager = st.pipRole === "forager";
      const pulse = 0.5 + 0.5 * Math.sin(this.t * 5 + spot.x);
      ctx.fillStyle = "rgba(120, 86, 48, 0.45)";
      ctx.beginPath(); ctx.ellipse(spot.x, spot.y, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
      if (isForager) {
        ctx.strokeStyle = `rgba(253, 224, 71, ${0.45 + pulse * 0.5})`; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(spot.x, spot.y - 4, 10 + pulse * 6, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#fde047"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("✦", spot.x, spot.y - 10 - pulse * 4);
      }
    }
    if (st.workshop?.harbor_lanterns && this.timeOfDay > 16.5) {
      for (const ly of [1318, 1368, 1418]) {
        const g = ctx.createRadialGradient(1210, ly, 4, 1210, ly, 48);
        g.addColorStop(0, "rgba(253, 224, 120, 0.52)");
        g.addColorStop(1, "rgba(253, 224, 120, 0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(1210, ly, 48, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (const orb of this.lootOrbs) {
      ctx.fillStyle = orb.color; ctx.strokeStyle = "#1e292b"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(orb.x, orb.y, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (this.nearestTarget) {
      ctx.strokeStyle = "#f5c518"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(this.nearestTarget.x, this.nearestTarget.y, 44 + Math.sin(this.t * 6) * 4, 0, Math.PI * 2); ctx.stroke();
    }
    for (const p of this.particles) { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill(); }
    ctx.textAlign = "center"; ctx.font = "bold 15px sans-serif";
    for (const pop of this.popups) { ctx.fillStyle = "#1a1614"; ctx.fillText(pop.text, pop.x + 1, pop.y + 1); ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y); }
    ctx.restore();

    // Warm Golden Hour & Dusk Overlay
    const darkness = this.timeOfDay > 18.2 ? Math.min(0.42, (this.timeOfDay - 18.2) * 0.1) : 0;
    if (this.timeOfDay > 16.8 && this.timeOfDay <= 18.4) { ctx.fillStyle = "rgba(235, 138, 62, 0.14)"; ctx.fillRect(0, 0, cw, ch); }
    else if (darkness > 0.05) { ctx.fillStyle = `rgba(18, 28, 52, ${darkness})`; ctx.fillRect(0, 0, cw, ch); }

    // Dynamic Weather FX (Rainy, Breezy, Starfall)
    const weather = st.weather || "Sunny";
    if (weather === "Rainy") {
      ctx.fillStyle = "rgba(30, 58, 92, 0.14)"; ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = "rgba(186, 230, 253, 0.55)"; ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 42; i++) {
        const rx = ((i * 73 + this.t * 170) % (cw + 80)) - 40;
        const ry = ((i * 59 + this.t * 520) % (ch + 40)) - 20;
        ctx.moveTo(rx, ry); ctx.lineTo(rx - 8, ry + 18);
      }
      ctx.stroke();
    } else if (weather === "Breezy") {
      ctx.strokeStyle = "rgba(255, 253, 240, 0.45)"; ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const wx = ((i * 137 + this.t * 210) % (cw + 140)) - 70;
        const wy = 40 + ((i * 67) % (ch - 80)) + Math.sin(this.t * 3 + i) * 10;
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 24, wy - 7, wx + 48, wy); ctx.stroke();
      }
    } else if (weather === "Starfall") {
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 89 + this.t * 45) % cw);
        const sy = ((i * 61 + this.t * 70) % ch);
        const a = 0.35 + 0.55 * Math.abs(Math.sin(this.t * 3 + i));
        ctx.fillStyle = `rgba(253, 224, 71, ${a})`;
        ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }

    const hrs = Math.floor(this.timeOfDay), mins = String(Math.floor((this.timeOfDay % 1) * 60)).padStart(2, "0");
    const wIcon = weather === "Rainy" ? "🌧️" : weather === "Breezy" ? "🌬️" : weather === "Starfall" ? "🌠" : "☀️";
    const tideTag = this.isLowTide() ? "🏖️ LOW TIDE" : "🌊 HIGH TIDE";
    ctx.fillStyle = "rgba(24, 34, 38, 0.86)"; ctx.beginPath(); ctx.roundRect(12, 12, 320, 32, 8); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "bold 11.5px sans-serif"; ctx.textAlign = "left";
    ctx.fillText(`🕒 ${hrs}:${mins} · ${wIcon} ${weather} · ${tideTag}`, 22, 32);

    if (this.nearestTarget) {
      const label = `[E] / Tap: ${this.nearestTarget.label}`;
      const wPill = Math.min(cw - 40, Math.max(225, label.length * 7.8));
      ctx.fillStyle = "rgba(24, 34, 38, 0.9)"; ctx.strokeStyle = "#f5c518"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect((cw - wPill) / 2, ch - 48, wPill, 34, 999); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f5c518"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(label, cw / 2, ch - 26);
    }
  }
}
