// src/modules/overcooked-lunch.js

const RECIPES = [
  { id: "toast_melt",  name: "Golden Melt",     steps: ["bread_chopped", "cheese"], pay: 26, color: "#fef08a" },
  { id: "chowder_cup", name: "Harbor Chowder",  steps: ["fish_cooked", "herb"],     pay: 34, color: "#fdba74" },
  { id: "berry_tart",  name: "Berry Tart",      steps: ["berry_chopped", "cream"],  pay: 30, color: "#fbcfe8" },
];

export class OvercookedLunchEngine {
  constructor(canvas, audio, onFinish, onHudUpdate) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.audio = audio;
    this.onFinish = onFinish;
    this.onHudUpdate = onHudUpdate;
    this.keys = new Set();

    this.stations = [
      { id: "bread",  x: 100, y: 110, w: 84, h: 66, kind: "crate", item: "bread",  label: "🍞 Bread" },
      { id: "cheese", x: 210, y: 110, w: 84, h: 66, kind: "crate", item: "cheese", label: "🧀 Cheese" },
      { id: "fish",   x: 320, y: 110, w: 84, h: 66, kind: "crate", item: "fish",   label: "🐟 Fish" },
      { id: "herb",   x: 430, y: 110, w: 84, h: 66, kind: "crate", item: "herb",   label: "🌿 Herb" },
      { id: "berry",  x: 540, y: 110, w: 84, h: 66, kind: "crate", item: "berry",  label: "🍓 Berry" },
      { id: "cream",  x: 650, y: 110, w: 84, h: 66, kind: "crate", item: "cream",  label: "🍦 Cream" },

      { id: "chop1", x: 150, y: 315, w: 115, h: 70, kind: "chop",  label: "🔪 Prep Board", item: null, progress: 0 },
      { id: "stove", x: 350, y: 315, w: 115, h: 70, kind: "cook",  label: "🔥 Simmer Pot", item: null, progress: 0 },
      { id: "plate", x: 545, y: 315, w: 120, h: 70, kind: "plate", label: "🍽️ Plate Pass", items: [] },
      { id: "serve", x: 745, y: 215, w: 100, h: 120, kind: "serve", label: "🛎️ SERVE" },
      { id: "trash", x: 745, y: 355, w: 100, h: 52,  kind: "trash", label: "🗑️ Bin" },
    ];

    this.resetShift(false);
    this.bindPointer();
  }

  resetShift(startNow = true) {
    this.active = startNow;
    this.timeLeft = 80;
    this.orders = [];
    this.served = 0; this.earned = 0; this.combo = 0; this.teamGoal = 5;
    this.spawnTimer = 0.5; this.p2Mode = "off";
    for (const s of this.stations) {
      if (s.kind === "chop" || s.kind === "cook") { s.item = null; s.progress = 0; }
      if (s.kind === "plate") s.items = [];
    }
    this.chefs = [{ id: "p1", name: "You", x: 260, y: 225, color: "#206a62", holding: null, tx: null, ty: null, targetStation: null }];
    if (startNow) { this.spawnOrder(); this.spawnOrder(); this.audio?.kitchenBell(); }
    this.emitHud();
  }

  setTeamMode(mode) {
    this.p2Mode = mode;
    this.chefs = this.chefs.filter((c) => c.id === "p1");
    if (mode === "ai" || mode === "local_p2") {
      this.chefs.push({ id: "p2", name: mode === "ai" ? "Helper Bot" : "Player 2", x: 490, y: 225, color: mode === "ai" ? "#d65a47" : "#3b6ea5", holding: null, aiCooldown: 0.45 });
    }
    this.emitHud();
  }

  bindPointer() {
    this.canvas.addEventListener("pointerdown", (e) => {
      if (!this.active) return;
      const r = this.canvas.getBoundingClientRect();
      const mx = ((e.clientX - r.left) / r.width) * this.canvas.width, my = ((e.clientY - r.top) / r.height) * this.canvas.height;
      const p1 = this.chefs[0];
      const st = this.stations.find((s) => Math.abs(mx - s.x) < s.w / 2 + 12 && Math.abs(my - s.y) < s.h / 2 + 12);
      if (st) { p1.tx = st.x; p1.ty = Math.max(175, Math.min(275, st.y > 220 ? st.y - 54 : st.y + 54)); p1.targetStation = st; }
      else { p1.tx = Math.max(60, Math.min(680, mx)); p1.ty = Math.max(165, Math.min(280, my)); p1.targetStation = null; }
    });
  }

  spawnOrder() {
    if (this.orders.length >= 3) return;
    const rec = RECIPES[Math.floor(Math.random() * RECIPES.length)];
    this.orders.push({ uid: Math.random().toString(36).slice(2, 6), recipe: rec, patience: 38, maxPatience: 38 });
  }

  interactChef(chef, specific = null) {
    const near = this.stations.map((s) => ({ s, d: Math.hypot(s.x - chef.x, s.y - chef.y) })).sort((a, b) => a.d - b.d)[0];
    const station = specific || (near && near.d < 98 ? near.s : null);
    if (!station) return;

    if (station.kind === "crate") { if (!chef.holding) { chef.holding = station.item; this.audio?.forage(); } }
    else if (station.kind === "chop") {
      if (!station.item && (chef.holding === "bread" || chef.holding === "berry")) { station.item = chef.holding; station.progress = 0; chef.holding = null; this.audio?.chop(); }
      else if (station.item && station.progress < 100) { station.progress = Math.min(100, station.progress + 34); this.audio?.chop(); if (station.progress >= 100 && !station.item.endsWith("_chopped")) station.item += "_chopped"; }
      else if (station.item && station.progress >= 100 && !chef.holding) { chef.holding = station.item; station.item = null; station.progress = 0; this.audio?.forage(); }
    } else if (station.kind === "cook") {
      if (!station.item && chef.holding === "fish") { station.item = "fish"; station.progress = 0; chef.holding = null; this.audio?.forage(); }
      else if (station.item && station.progress >= 100 && !chef.holding) { chef.holding = "fish_cooked"; station.item = null; station.progress = 0; this.audio?.kitchenBell(); }
    } else if (station.kind === "plate") {
      if (chef.holding && !chef.holding.startsWith("dish:") && station.items.length < 2) { station.items.push(chef.holding); chef.holding = null; this.audio?.forage(); }
      else if (!chef.holding && station.items.length > 0) { chef.holding = "dish:" + [...station.items].sort().join("+"); station.items = []; this.audio?.forage(); }
    } else if (station.kind === "serve") {
      if (chef.holding?.startsWith("dish:")) {
        const plated = chef.holding.slice(5);
        const idx = this.orders.findIndex((o) => [...o.recipe.steps].sort().join("+") === plated);
        if (idx >= 0) {
          const ord = this.orders.splice(idx, 1)[0];
          this.combo += 1; this.served += 1;
          this.earned += ord.recipe.pay + Math.round((ord.patience / ord.maxPatience) * 12) + this.combo * 4;
          chef.holding = null; this.audio?.kitchenBell(); this.spawnOrder(); this.emitHud();
        } else { this.combo = 0; this.audio?.orderFail(); this.emitHud(); }
      }
    } else if (station.kind === "trash") { chef.holding = null; this.audio?.orderFail(); }
  }

  stepAITeammate(bot, dt) {
    const order = this.orders[0]; if (!order) return;
    const plate = this.stations.find((s) => s.id === "plate"), chop = this.stations.find((s) => s.id === "chop1"), stove = this.stations.find((s) => s.id === "stove"), serve = this.stations.find((s) => s.id === "serve");
    const needed = order.recipe.steps.find((st) => !plate.items.includes(st));
    let tgt = null;
    if (bot.holding?.startsWith("dish:")) tgt = serve;
    else if (!needed && plate.items.length >= 2) tgt = plate;
    else if (bot.holding) tgt = (bot.holding === "bread" || bot.holding === "berry") ? chop : bot.holding === "fish" ? stove : plate;
    else if (chop.item) tgt = chop;
    else if (stove.item && stove.progress >= 100) tgt = stove;
    else if (needed) tgt = this.stations.find((s) => s.id === needed.replace("_chopped", "").replace("_cooked", ""));
    if (!tgt) return;

    const ty = tgt.y > 220 ? tgt.y - 54 : tgt.y + 54, dx = tgt.x - bot.x, dy = ty - bot.y, d = Math.hypot(dx, dy);
    if (d > 14) { bot.x += (dx / d) * 165 * dt; bot.y += (dy / d) * 165 * dt; }
    else { bot.aiCooldown -= dt; if (bot.aiCooldown <= 0) { this.interactChef(bot, tgt); bot.aiCooldown = 0.48; } }
  }

  emitHud() { this.onHudUpdate?.({ active: this.active, timeLeft: this.timeLeft, served: this.served, earned: this.earned, combo: this.combo, teamGoal: this.teamGoal, p2Mode: this.p2Mode }); }

  step(dt) {
    if (!this.active) return;
    this.timeLeft -= dt; this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.orders.length < 3) { this.spawnOrder(); this.spawnTimer = 7.0; }

    const stove = this.stations.find((s) => s.id === "stove");
    if (stove.item && stove.progress < 100) stove.progress = Math.min(100, stove.progress + dt * 36);

    const p1 = this.chefs[0];
    let dx = (this.keys.has("KeyD") ? 1 : 0) - (this.keys.has("KeyA") ? 1 : 0);
    let dy = (this.keys.has("KeyS") ? 1 : 0) - (this.keys.has("KeyW") ? 1 : 0);
    if (dx || dy) { p1.tx = null; p1.targetStation = null; const m = Math.hypot(dx, dy); p1.x += (dx / m) * 200 * dt; p1.y += (dy / m) * 200 * dt; }
    else if (p1.tx !== null) {
      const rx = p1.tx - p1.x, ry = p1.ty - p1.y, d = Math.hypot(rx, ry);
      if (d > 10) { p1.x += (rx / d) * 220 * dt; p1.y += (ry / d) * 220 * dt; }
      else { p1.tx = null; if (p1.targetStation) { this.interactChef(p1, p1.targetStation); p1.targetStation = null; } }
    }
    p1.x = Math.max(60, Math.min(685, p1.x)); p1.y = Math.max(162, Math.min(272, p1.y));

    const p2 = this.chefs[1];
    if (p2) {
      if (this.p2Mode === "ai") this.stepAITeammate(p2, dt);
      else if (this.p2Mode === "local_p2") {
        let p2x = (this.keys.has("ArrowRight") ? 1 : 0) - (this.keys.has("ArrowLeft") ? 1 : 0);
        let p2y = (this.keys.has("ArrowDown") ? 1 : 0) - (this.keys.has("ArrowUp") ? 1 : 0);
        if (p2x || p2y) { const m = Math.hypot(p2x, p2y); p2.x += (p2x / m) * 200 * dt; p2.y += (p2y / m) * 200 * dt; }
        p2.x = Math.max(60, Math.min(685, p2.x)); p2.y = Math.max(162, Math.min(272, p2.y));
      }
    }

    for (let i = this.orders.length - 1; i >= 0; i--) {
      this.orders[i].patience -= dt;
      if (this.orders[i].patience <= 0) { this.orders.splice(i, 1); this.combo = 0; this.audio?.orderFail(); }
    }

    if (this.timeLeft <= 0) {
      this.active = false; this.timeLeft = 0;
      if (this.served >= this.teamGoal) this.earned += 40;
      this.emitHud();
      this.onFinish?.({ earned: this.earned, served: this.served, goalMet: this.served >= this.teamGoal });
    }
  }

  render() {
    const ctx = this.ctx, w = this.canvas.width, h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);
    for (let x = 0; x < w; x += 40) for (let y = 0; y < h; y += 40) {
      ctx.fillStyle = ((x / 40 + y / 40) % 2 === 0) ? "#f8f2e7" : "#eee5d4"; ctx.fillRect(x, y, 40, 40);
    }

    ctx.fillStyle = "#1e292b"; ctx.fillRect(0, 0, w, 66);
    this.orders.forEach((o, i) => {
      const ox = 14 + i * 218;
      ctx.fillStyle = o.recipe.color; ctx.beginPath(); ctx.roundRect(ox, 8, 206, 50, 8); ctx.fill();
      ctx.fillStyle = "#1e292b"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "left";
      ctx.fillText(`${o.recipe.name} (+🪙${o.recipe.pay})`, ox + 8, 25);
      ctx.font = "11px sans-serif"; ctx.fillText(o.recipe.steps.map((s) => s.replace("_", " ")).join(" + "), ox + 8, 42);
      const pct = Math.max(0, o.patience / o.maxPatience);
      ctx.fillStyle = pct < 0.3 ? "#c73e45" : "#206a62"; ctx.fillRect(ox + 6, 49, 194 * pct, 5);
    });
    ctx.fillStyle = "#f5c518"; ctx.font = "bold 14px sans-serif"; ctx.textAlign = "right";
    ctx.fillText(`⏱ ${Math.ceil(this.timeLeft)}s · Goal ${this.served}/${this.teamGoal} · 🪙${this.earned}`, w - 14, 38);

    for (const s of this.stations) {
      ctx.fillStyle = s.kind === "serve" ? "#206a62" : s.kind === "trash" ? "#7f1d1d" : s.kind === "plate" ? "#dbeafe" : "#d8be98";
      ctx.strokeStyle = "#273437"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = (s.kind === "serve" || s.kind === "trash") ? "#fff" : "#1e292b";
      ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.fillText(s.label, s.x, s.y - 4);
      if (s.item) {
        ctx.fillStyle = "#1d4ed8"; ctx.font = "bold 10px sans-serif"; ctx.fillText(s.item, s.x, s.y + 13);
        ctx.fillStyle = "#333"; ctx.fillRect(s.x - 36, s.y + 20, 72, 6);
        ctx.fillStyle = s.progress >= 100 ? "#22c55e" : "#f59e0b"; ctx.fillRect(s.x - 36, s.y + 20, 72 * (s.progress / 100), 6);
      }
      if (s.kind === "plate" && s.items.length) {
        ctx.fillStyle = "#15803d"; ctx.font = "bold 10px sans-serif"; ctx.fillText(s.items.join(" + "), s.x, s.y + 16);
      }
    }

    for (const c of this.chefs) {
      ctx.fillStyle = c.color; ctx.strokeStyle = "#1e292b"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(c.x, c.y, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.fillText(c.name, c.x, c.y + 4);
      if (c.holding) {
        ctx.fillStyle = "#1e292b"; ctx.beginPath(); ctx.roundRect(c.x - 42, c.y - 38, 84, 18, 6); ctx.fill();
        ctx.fillStyle = "#f5c518"; ctx.font = "bold 10px sans-serif"; ctx.fillText(c.holding.replace("dish:", "🍽️ "), c.x, c.y - 25);
      }
    }

    if (!this.active) {
      ctx.fillStyle = "rgba(24,34,38,0.7)"; ctx.fillRect(0, 66, w, h - 66);
      ctx.fillStyle = "#fff"; ctx.font = "bold 19px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Click 'Start Shift' above! Tap stations or move with WASD + E.", w / 2, h / 2 + 20);
    }
  }
}
