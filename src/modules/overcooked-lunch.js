// src/modules/overcooked-lunch.js

export const BISTRO_UPGRADES = {
  knife:  { id: "knife",  name: "Carbon Chef Knife",   cost: 90,  desc: "2x faster chopping on the Prep Board." },
  burner: { id: "burner", name: "Turbo Dual Burner",   cost: 120, desc: "1.65x faster simmering + unlocks Simmer Pot #2." },
  host:   { id: "host",   name: "Warming Pass & Host", cost: 150, desc: "+35% customer patience and +20% tips." },
  pip:    { id: "pip",    name: "Pip Busboy Apron",    cost: 180, desc: "+40% Helper speed and +4g charm tip per dish." },
};

const RECIPES = [
  { id: "toast_melt",    name: "Golden Melt",   steps: ["bread_chopped", "cheese"],        pantry: [],              pay: 26, color: "#fef08a" },
  { id: "chowder_cup",   name: "Harbor Chowder",steps: ["fish_cooked", "herb"],            pantry: ["fish", "herb"],pay: 36, color: "#fdba74" },
  { id: "berry_tart",    name: "Berry Tart",    steps: ["berry_chopped", "cream"],         pantry: ["berry"],       pay: 30, color: "#fbcfe8" },
  { id: "berry_compote", name: "Berry Compote", steps: ["berry_cooked", "bread_chopped"],  pantry: ["berry"],       pay: 40, color: "#ddd6fe" },
];

const CHOPPABLE = new Set(["bread", "berry"]);
const BOILABLE = new Set(["fish", "berry"]);
const ITEM_LABELS = {
  bread: "🍞 Bread", bread_chopped: "🥖 Sliced Bread",
  cheese: "🧀 Cheese", fish: "🐟 Fish", fish_cooked: "🍲 Boiled Fish",
  herb: "🌿 Herb", berry: "🍓 Berry", berry_chopped: "🥣 Cut Berry",
  berry_cooked: "🍯 Berry Jam", cream: "🍦 Cream",
};

export class OvercookedLunchEngine {
  constructor(canvas, audio, onFinish, onHudUpdate) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.audio = audio;
    this.onFinish = onFinish;
    this.onHudUpdate = onHudUpdate;
    this.keys = new Set();
    this.context = {
      getInventory: () => ({}),
      consumeInventory: () => false,
      getUpgrades: () => ({}),
      usePantry: true,
    };
    this.floatTexts = [];
    this.p2Mode = "off";

    this.buildStations();
    this.resetShift(false);
    this.bindPointer();
  }

  setContext(ctxHooks = {}) {
    this.context = { ...this.context, ...ctxHooks };
    this.syncUpgrades();
  }

  getUpgrades() {
    return this.context.getUpgrades?.() || {};
  }

  buildStations() {
    const w = this.canvas.width || 840;
    const h = this.canvas.height || 420;
    const rx = Math.min(w - 52, 764);
    const midY = Math.min(h - 118, 294);
    this.stations = [
      { id: "bread",  x: 78,  y: 102, w: 82, h: 56, kind: "crate", item: "bread",  label: "🍞 Bread" },
      { id: "cheese", x: 184, y: 102, w: 82, h: 56, kind: "crate", item: "cheese", label: "🧀 Cheese" },
      { id: "fish",   x: 290, y: 102, w: 82, h: 56, kind: "crate", item: "fish",   label: "🐟 Fish" },
      { id: "herb",   x: 396, y: 102, w: 82, h: 56, kind: "crate", item: "herb",   label: "🌿 Herb" },
      { id: "berry",  x: 502, y: 102, w: 82, h: 56, kind: "crate", item: "berry",  label: "🍓 Berry" },
      { id: "cream",  x: 608, y: 102, w: 82, h: 56, kind: "crate", item: "cream",  label: "🍦 Cream" },

      { id: "chop1",  x: 126, y: midY, w: 98,  h: 60, kind: "chop",    label: "🔪 Prep Board", item: null, progress: 0 },
      { id: "stove",  x: 282, y: midY, w: 98,  h: 60, kind: "cook",    label: "🔥 Simmer Pot", item: null, progress: 0 },
      { id: "aux1",   x: 438, y: midY, w: 98,  h: 60, kind: "counter", label: "🪵 Prep Pass",  item: null, progress: 0 },
      { id: "plate",  x: 594, y: midY, w: 104, h: 60, kind: "plate",   label: "🍽️ Plate Pass", items: [] },

      { id: "serve",  x: rx,  y: 190,  w: 88,  h: 104, kind: "serve",  label: "🛎️ SERVE" },
      { id: "trash",  x: rx,  y: Math.min(h - 40, 344), w: 88, h: 52, kind: "trash", label: "🗑️ Bin" },
    ];
    this.syncUpgrades();
  }

  syncUpgrades() {
    const up = this.getUpgrades();
    const aux = this.stations?.find((s) => s.id === "aux1");
    if (aux) {
      if (up.burner) {
        aux.kind = "cook";
        aux.label = "🔥 Simmer #2";
      } else {
        aux.kind = "counter";
        aux.label = "🪵 Prep Pass";
      }
    }
  }

  addFloat(x, y, text, color = "#fff") {
    this.floatTexts.push({ x, y, text, color, life: 1.35, maxLife: 1.35 });
  }

  resetShift(startNow = true) {
    this.syncUpgrades();
    this.active = startNow;
    this.timeLeft = 85;
    this.orders = [];
    this.served = 0;
    this.earned = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.farmFreshUsed = 0;
    this.teamGoal = 5;
    this.spawnTimer = 0.5;
    this.floatTexts = [];

    for (const s of this.stations) {
      if (s.kind === "chop" || s.kind === "cook" || s.kind === "counter") { s.item = null; s.progress = 0; }
      if (s.kind === "plate") s.items = [];
    }

    const keepMode = this.p2Mode || "off";
    this.chefs = [{
      id: "p1", name: "You", x: 250, y: 198, fx: 0, fy: 1, color: "#206a62",
      holding: null, tx: null, ty: null, targetStation: null, autoChopping: null,
      interactCd: 0, chopTickCd: 0,
    }];
    this.p2Mode = "off";
    if (keepMode !== "off") this.setTeamMode(keepMode);

    if (startNow) {
      this.spawnOrder();
      this.spawnOrder();
      this.audio?.kitchenBell();
    }
    this.emitHud();
  }

  setTeamMode(mode) {
    this.p2Mode = mode;
    this.chefs = this.chefs.filter((c) => c.id === "p1");
    if (mode === "ai" || mode === "local_p2") {
      this.chefs.push({
        id: "p2",
        name: mode === "ai" ? (this.getUpgrades().pip ? "Pip Chef" : "Helper Bot") : "Player 2",
        x: 470, y: 198, fx: 0, fy: 1,
        color: mode === "ai" ? "#d65a47" : "#3b6ea5",
        holding: null, aiCooldown: 0.35, interactCd: 0, chopTickCd: 0, autoChopping: null,
      });
    }
    this.emitHud();
  }

  stationEdgeDist(station, x, y) {
    const left = station.x - station.w / 2, right = station.x + station.w / 2;
    const top = station.y - station.h / 2, bottom = station.y + station.h / 2;
    const cx = Math.max(left, Math.min(x, right));
    const cy = Math.max(top, Math.min(y, bottom));
    return Math.hypot(x - cx, y - cy);
  }

  findTargetStation(chef) {
    let best = null, bestScore = Infinity;
    for (const s of this.stations) {
      const edgeD = this.stationEdgeDist(s, chef.x, chef.y);
      if (edgeD > 46) continue;
      const vx = s.x - chef.x, vy = s.y - chef.y;
      const len = Math.hypot(vx, vy) || 1;
      const dot = (vx / len) * (chef.fx || 0) + (vy / len) * (chef.fy || 1);
      const score = edgeD - dot * 10;
      if (score < bestScore) { bestScore = score; best = s; }
    }
    return best;
  }

  standPointFor(station, chef) {
    const w = this.canvas.width || 840, h = this.canvas.height || 420;
    const r = 24;
    if (station.kind === "crate") return { x: station.x, y: station.y + station.h / 2 + r };
    if (station.kind === "serve" || station.kind === "trash") return { x: station.x - station.w / 2 - r, y: station.y };
    const aboveY = station.y - station.h / 2 - r;
    const belowY = station.y + station.h / 2 + r;
    const useBelow = chef.y > station.y && belowY < h - 22;
    return { x: Math.max(26, Math.min(w - 26, station.x)), y: useBelow ? belowY : aboveY };
  }

  resolveCollision(chef) {
    const r = 18;
    const w = this.canvas.width || 840, h = this.canvas.height || 420;
    chef.x = Math.max(r + 6, Math.min(w - r - 6, chef.x));
    chef.y = Math.max(70 + r, Math.min(h - r - 6, chef.y));

    for (const s of this.stations) {
      const left = s.x - s.w / 2, right = s.x + s.w / 2;
      const top = s.y - s.h / 2, bottom = s.y + s.h / 2;
      const cx = Math.max(left, Math.min(chef.x, right));
      const cy = Math.max(top, Math.min(chef.y, bottom));
      const dx = chef.x - cx, dy = chef.y - cy;
      const distSq = dx * dx + dy * dy;
      if (distSq < r * r) {
        if (distSq > 0.0001) {
          const d = Math.sqrt(distSq);
          chef.x += (dx / d) * (r - d);
          chef.y += (dy / d) * (r - d);
        } else {
          const dL = Math.abs(chef.x - left), dR = Math.abs(right - chef.x);
          const dT = Math.abs(chef.y - top), dB = Math.abs(bottom - chef.y);
          const m = Math.min(dL, dR, dT, dB);
          if (m === dL) chef.x = left - r;
          else if (m === dR) chef.x = right + r;
          else if (m === dT) chef.y = top - r;
          else chef.y = bottom + r;
        }
      }
    }
  }

  bindPointer() {
    this.canvas.addEventListener("pointerdown", (e) => {
      if (!this.active) return;
      const r = this.canvas.getBoundingClientRect();
      const mx = ((e.clientX - r.left) / r.width) * this.canvas.width;
      const my = ((e.clientY - r.top) / r.height) * this.canvas.height;
      const p1 = this.chefs[0];
      p1.autoChopping = null;
      const st = this.stations.find((s) => Math.abs(mx - s.x) < s.w / 2 + 14 && Math.abs(my - s.y) < s.h / 2 + 14);
      if (st) {
        if (this.stationEdgeDist(st, p1.x, p1.y) <= 46) {
          p1.tx = null; p1.targetStation = null;
          this.interactChef(p1, st, true);
        } else {
          const pt = this.standPointFor(st, p1);
          p1.tx = pt.x; p1.ty = pt.y; p1.targetStation = st;
        }
      } else {
        p1.tx = Math.max(24, Math.min(this.canvas.width - 24, mx));
        p1.ty = Math.max(88, Math.min(this.canvas.height - 24, my));
        p1.targetStation = null;
      }
    });
  }

  spawnOrder() {
    if (this.orders.length >= 3) return;
    const up = this.getUpgrades();
    const rec = RECIPES[Math.floor(Math.random() * RECIPES.length)];
    const maxPatience = Math.round(42 * (up.host ? 1.35 : 1));
    this.orders.push({ uid: Math.random().toString(36).slice(2, 6), recipe: rec, patience: maxPatience, maxPatience });
  }

  getActionPrompt(chef, st) {
    if (!st) return "";
    if (st.kind === "crate") return chef.holding ? "Hands full!" : `[E] Grab ${st.item}`;
    if (st.kind === "chop") {
      if (!st.item) return CHOPPABLE.has(chef.holding) ? `[E] Place & Chop` : "Needs Bread/Berry";
      if (st.progress < 100) return `[Hold E] Chop ${Math.floor(st.progress)}%`;
      return chef.holding ? "Empty hands to grab" : `[E] Take ${st.item.replace("_", " ")}`;
    }
    if (st.kind === "cook") {
      if (!st.item) return BOILABLE.has(chef.holding) ? `[E] Boil ${chef.holding}` : "Boils Fish/Berry";
      if (st.progress < 100) return `Boiling ${Math.floor(st.progress)}%...`;
      return chef.holding ? "Empty hands to grab" : `[E] Take Boiled`;
    }
    if (st.kind === "counter") {
      if (!st.item && chef.holding) return `[E] Set Down`;
      if (st.item && !chef.holding) return `[E] Pick Up`;
      return "Spare Counter";
    }
    if (st.kind === "plate") {
      if (chef.holding && !chef.holding.startsWith("dish:") && st.items.length < 2) return `[E] Add to Plate`;
      if (!chef.holding && st.items.length > 0) return `[E] Carry Dish`;
      return st.items.length >= 2 ? "Empty hands to carry" : "Drop 2 ingredients";
    }
    if (st.kind === "serve") return chef.holding?.startsWith("dish:") ? `[E] SERVE DISH!` : "Bring plated dish";
    if (st.kind === "trash") return chef.holding ? `[E] Toss ${chef.holding.replace("dish:", "dish")}` : "Trash Bin";
    return "";
  }

  interactChef(chef, specific = null, fromPointer = false) {
    if (chef.interactCd > 0) return;
    const station = specific || this.findTargetStation(chef);
    if (!station) return;
    const up = this.getUpgrades();

    if (station.kind === "crate") {
      if (!chef.holding) {
        chef.holding = station.item;
        chef.interactCd = 0.14;
        this.audio?.forage();
      } else {
        this.addFloat(station.x, station.y - 26, "Hands full! Use Bin or Pass", "#fde047");
      }
      return;
    }

    if (station.kind === "chop") {
      if (!station.item) {
        if (CHOPPABLE.has(chef.holding)) {
          station.item = chef.holding;
          station.progress = up.knife ? 45 : 28;
          chef.holding = null;
          chef.interactCd = 0.18;
          if (fromPointer) chef.autoChopping = station;
          this.audio?.chop();
          this.addFloat(station.x, station.y - 28, "Chopping!", "#fef08a");
        } else if (chef.holding) {
          this.addFloat(station.x, station.y - 28, "Prep Board chops Bread or Berry!", "#fca5a5");
          chef.interactCd = 0.25;
        }
      } else if (station.progress < 100) {
        const gain = up.knife ? 45 : 30;
        station.progress = Math.min(100, station.progress + gain);
        chef.interactCd = 0.14;
        if (fromPointer) chef.autoChopping = station;
        this.audio?.chop(station.progress >= 100);
        if (station.progress >= 100 && !station.item.endsWith("_chopped")) {
          station.item += "_chopped";
          chef.autoChopping = null;
          this.addFloat(station.x, station.y - 30, "Chopped! Ready!", "#86efac");
        }
      } else if (!chef.holding) {
        chef.holding = station.item;
        station.item = null;
        station.progress = 0;
        chef.autoChopping = null;
        chef.interactCd = 0.18;
        this.audio?.forage();
      } else {
        this.addFloat(station.x, station.y - 28, "Empty hands to grab!", "#fde047");
      }
      return;
    }

    if (station.kind === "cook") {
      if (!station.item) {
        if (BOILABLE.has(chef.holding)) {
          station.item = chef.holding;
          station.progress = 0;
          chef.holding = null;
          chef.interactCd = 0.18;
          this.audio?.forage();
          this.addFloat(station.x, station.y - 28, "Simmering...", "#fdba74");
        } else if (chef.holding) {
          this.addFloat(station.x, station.y - 28, "Simmer Pot boils Fish or Berry!", "#fca5a5");
          chef.interactCd = 0.25;
        }
      } else if (station.progress >= 100 && !chef.holding) {
        chef.holding = station.item.endsWith("_cooked") ? station.item : `${station.item}_cooked`;
        station.item = null;
        station.progress = 0;
        chef.interactCd = 0.18;
        this.audio?.kitchenBell();
      } else if (station.progress < 100) {
        this.addFloat(station.x, station.y - 28, `Simmering ${Math.floor(station.progress)}%`, "#fdba74");
        chef.interactCd = 0.25;
      } else {
        this.addFloat(station.x, station.y - 28, "Empty hands to grab!", "#fde047");
      }
      return;
    }

    if (station.kind === "counter") {
      if (!station.item && chef.holding) {
        station.item = chef.holding;
        chef.holding = null;
        chef.interactCd = 0.16;
        this.audio?.forage();
      } else if (station.item && !chef.holding) {
        chef.holding = station.item;
        station.item = null;
        chef.interactCd = 0.16;
        this.audio?.forage();
      }
      return;
    }

    if (station.kind === "plate") {
      if (chef.holding && !chef.holding.startsWith("dish:") && station.items.length < 2) {
        station.items.push(chef.holding);
        chef.holding = null;
        chef.interactCd = 0.16;
        this.audio?.forage();
      } else if (!chef.holding && station.items.length > 0) {
        chef.holding = "dish:" + [...station.items].sort().join("+");
        station.items = [];
        chef.interactCd = 0.18;
        this.audio?.forage();
      } else if (chef.holding && station.items.length >= 2) {
        this.addFloat(station.x, station.y - 28, "Plate full! Pick up with empty hands", "#fde047");
      }
      return;
    }

    if (station.kind === "serve") {
      if (chef.holding?.startsWith("dish:")) {
        const plated = chef.holding.slice(5);
        const idx = this.orders.findIndex((o) => [...o.recipe.steps].sort().join("+") === plated);
        if (idx >= 0) {
          const ord = this.orders.splice(idx, 1)[0];
          this.combo += 1;
          this.bestCombo = Math.max(this.bestCombo, this.combo);
          this.served += 1;

          let farmBonus = 0;
          if (this.context.usePantry && ord.recipe.pantry.length) {
            const inv = this.context.getInventory?.() || {};
            let usedAny = 0;
            for (const pItem of ord.recipe.pantry) {
              if ((inv[pItem] || 0) > 0 && this.context.consumeInventory?.(pItem, 1)) usedAny += 1;
            }
            if (usedAny > 0) {
              this.farmFreshUsed += usedAny;
              farmBonus = Math.round(ord.recipe.pay * 0.65);
            }
          }

          const tipBase = Math.round((ord.patience / ord.maxPatience) * 14) + this.combo * 4;
          const tip = Math.round(tipBase * (up.host ? 1.2 : 1)) + (up.pip ? 4 : 0);
          const totalPay = ord.recipe.pay + tip + farmBonus;
          this.earned += totalPay;
          chef.holding = null;
          chef.interactCd = 0.2;
          this.audio?.kitchenBell();
          this.addFloat(station.x - 10, station.y - 36, farmBonus ? `FARM FRESH +🪙${totalPay}!` : `+🪙${totalPay} (x${this.combo})`, farmBonus ? "#86efac" : "#fde047");
          this.spawnOrder();
          this.emitHud();
        } else {
          this.combo = 0;
          chef.interactCd = 0.25;
          this.audio?.orderFail();
          this.addFloat(station.x - 12, station.y - 36, "Wrong order! Check top tickets", "#fca5a5");
          this.emitHud();
        }
      } else {
        this.addFloat(station.x - 10, station.y - 36, "Combine 2 items on Plate first!", "#fde047");
        chef.interactCd = 0.25;
      }
      return;
    }

    if (station.kind === "trash") {
      if (chef.holding) {
        chef.holding = null;
        chef.interactCd = 0.16;
        this.audio?.orderFail();
        this.addFloat(station.x - 6, station.y - 26, "Tossed!", "#fca5a5");
      }
    }
  }

  stepAITeammate(bot, dt) {
    const order = this.orders[0];
    if (!order) return;
    const up = this.getUpgrades();
    const plate = this.stations.find((s) => s.id === "plate");
    const chop = this.stations.find((s) => s.id === "chop1");
    const stoves = this.stations.filter((s) => s.kind === "cook");
    const readyStove = stoves.find((s) => s.item && s.progress >= 100);
    const freeStove = stoves.find((s) => !s.item) || stoves[0];
    const serve = this.stations.find((s) => s.id === "serve");

    const needed = order.recipe.steps.find((st) => !plate.items.includes(st));
    let tgt = null;
    if (bot.holding?.startsWith("dish:")) tgt = serve;
    else if (!needed && plate.items.length >= 2) tgt = plate;
    else if (bot.holding) {
      if (needed === `${bot.holding}_chopped`) tgt = chop;
      else if (needed === `${bot.holding}_cooked`) tgt = freeStove;
      else tgt = plate;
    } else if (chop.item && (!needed || needed.startsWith(chop.item.replace("_chopped", "")))) tgt = chop;
    else if (readyStove) tgt = readyStove;
    else if (needed) tgt = this.stations.find((s) => s.id === needed.replace("_chopped", "").replace("_cooked", ""));
    if (!tgt) return;

    const pt = this.standPointFor(tgt, bot);
    const dx = pt.x - bot.x, dy = pt.y - bot.y, d = Math.hypot(dx, dy);
    const speed = up.pip ? 235 : 175;
    if (this.stationEdgeDist(tgt, bot.x, bot.y) > 40 && d > 10) {
      bot.fx = dx / d; bot.fy = dy / d;
      bot.x += bot.fx * speed * dt;
      bot.y += bot.fy * speed * dt;
      this.resolveCollision(bot);
    } else {
      bot.aiCooldown -= dt;
      if (bot.aiCooldown <= 0) {
        this.interactChef(bot, tgt, false);
        bot.aiCooldown = up.pip ? 0.3 : 0.44;
      }
    }
  }

  emitHud() {
    this.onHudUpdate?.({
      active: this.active, timeLeft: this.timeLeft, served: this.served,
      earned: this.earned, combo: this.combo, teamGoal: this.teamGoal,
      p2Mode: this.p2Mode, farmFreshUsed: this.farmFreshUsed,
    });
  }

  step(dt) {
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      this.floatTexts[i].life -= dt;
      this.floatTexts[i].y -= 26 * dt;
      if (this.floatTexts[i].life <= 0) this.floatTexts.splice(i, 1);
    }
    if (!this.active) return;

    const up = this.getUpgrades();
    this.timeLeft -= dt;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.orders.length < 3) {
      this.spawnOrder();
      this.spawnTimer = 6.8;
    }

    // Auto-simmer all cook stations
    const cookRate = up.burner ? 62 : 38;
    for (const s of this.stations) {
      if (s.kind === "cook" && s.item && s.progress < 100) {
        s.progress = Math.min(100, s.progress + dt * cookRate);
        if (s.progress >= 100 && !s.item.endsWith("_cooked")) {
          s.item += "_cooked";
          this.audio?.kitchenBell();
          this.addFloat(s.x, s.y - 28, "Boiled! Ready!", "#86efac");
        }
      }
    }

    for (const c of this.chefs) {
      if (c.interactCd > 0) c.interactCd = Math.max(0, c.interactCd - dt);
      if (c.chopTickCd > 0) c.chopTickCd = Math.max(0, c.chopTickCd - dt);
    }

    // Player 1 movement (WASD + Arrow keys when P2 is off)
    const p1 = this.chefs[0];
    const allowArrows = this.p2Mode !== "local_p2";
    const dx = ((this.keys.has("KeyD") || (allowArrows && this.keys.has("ArrowRight"))) ? 1 : 0)
             - ((this.keys.has("KeyA") || (allowArrows && this.keys.has("ArrowLeft"))) ? 1 : 0);
    const dy = ((this.keys.has("KeyS") || (allowArrows && this.keys.has("ArrowDown"))) ? 1 : 0)
             - ((this.keys.has("KeyW") || (allowArrows && this.keys.has("ArrowUp"))) ? 1 : 0);

    if (dx || dy) {
      p1.tx = null; p1.targetStation = null; p1.autoChopping = null;
      const m = Math.hypot(dx, dy);
      p1.fx = dx / m; p1.fy = dy / m;
      p1.x += p1.fx * 225 * dt;
      p1.y += p1.fy * 225 * dt;
      this.resolveCollision(p1);
    } else if (p1.tx !== null) {
      if (p1.targetStation && this.stationEdgeDist(p1.targetStation, p1.x, p1.y) <= 42) {
        const st = p1.targetStation;
        p1.tx = null; p1.targetStation = null;
        this.interactChef(p1, st, true);
      } else {
        const rx = p1.tx - p1.x, ry = p1.ty - p1.y, d = Math.hypot(rx, ry);
        if (d > 8) {
          p1.fx = rx / d; p1.fy = ry / d;
          p1.x += p1.fx * 240 * dt;
          p1.y += p1.fy * 240 * dt;
          this.resolveCollision(p1);
        } else {
          p1.tx = null;
          if (p1.targetStation) { this.interactChef(p1, p1.targetStation, true); p1.targetStation = null; }
        }
      }
    }

    // Hold-to-chop (E / Space) OR pointer auto-chop
    const holdingAction = this.keys.has("KeyE") || this.keys.has("Space");
    const chopStation = p1.autoChopping || (holdingAction ? this.findTargetStation(p1) : null);
    if (chopStation && chopStation.kind === "chop" && chopStation.item && chopStation.progress < 100 && this.stationEdgeDist(chopStation, p1.x, p1.y) <= 48) {
      const chopSpeed = up.knife ? 135 : 78;
      chopStation.progress = Math.min(100, chopStation.progress + chopSpeed * dt);
      if (p1.chopTickCd <= 0) { this.audio?.chop(); p1.chopTickCd = 0.24; }
      if (chopStation.progress >= 100 && !chopStation.item.endsWith("_chopped")) {
        chopStation.item += "_chopped";
        p1.autoChopping = null;
        this.audio?.chop(true);
        this.addFloat(chopStation.x, chopStation.y - 30, "Chopped! Ready!", "#86efac");
      }
    }

    // Player 2 / AI Helper
    const p2 = this.chefs[1];
    if (p2) {
      if (this.p2Mode === "ai") this.stepAITeammate(p2, dt);
      else if (this.p2Mode === "local_p2") {
        const p2x = (this.keys.has("ArrowRight") ? 1 : 0) - (this.keys.has("ArrowLeft") ? 1 : 0);
        const p2y = (this.keys.has("ArrowDown") ? 1 : 0) - (this.keys.has("ArrowUp") ? 1 : 0);
        if (p2x || p2y) {
          const m = Math.hypot(p2x, p2y);
          p2.fx = p2x / m; p2.fy = p2y / m;
          p2.x += p2.fx * 225 * dt; p2.y += p2.fy * 225 * dt;
          this.resolveCollision(p2);
        }
      }
    }

    for (let i = this.orders.length - 1; i >= 0; i--) {
      this.orders[i].patience -= dt;
      if (this.orders[i].patience <= 0) {
        this.orders.splice(i, 1);
        this.combo = 0;
        this.audio?.orderFail();
        this.emitHud();
      }
    }

    if (this.timeLeft <= 0) {
      this.active = false;
      this.timeLeft = 0;
      const goalMet = this.served >= this.teamGoal;
      if (goalMet) this.earned += 45;
      const takeHomeMeals = Math.floor(this.served / 2);
      const repGained = this.served * 4 + (goalMet ? 12 : 0);
      const moraleBoost = Math.min(25, this.served * 3 + (goalMet ? 8 : 0));
      this.emitHud();
      this.onFinish?.({
        earned: this.earned, served: this.served, goalMet,
        farmFreshUsed: this.farmFreshUsed, bestCombo: this.bestCombo,
        takeHomeMeals, repGained, moraleBoost,
      });
    }
  }

  render() {
    const ctx = this.ctx, w = this.canvas.width, h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);
    for (let x = 0; x < w; x += 40) for (let y = 0; y < h; y += 40) {
      ctx.fillStyle = ((x / 40 + y / 40) % 2 === 0) ? "#f8f2e7" : "#eee5d4";
      ctx.fillRect(x, y, 40, 40);
    }

    // Order Bar
    ctx.fillStyle = "#1e292b"; ctx.fillRect(0, 0, w, 66);
    this.orders.forEach((o, i) => {
      const ox = 12 + i * 212;
      ctx.fillStyle = o.recipe.color;
      ctx.beginPath(); ctx.roundRect(ox, 8, 202, 50, 8); ctx.fill();
      ctx.fillStyle = "#1e292b"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "left";
      ctx.fillText(`${o.recipe.name} (+🪙${o.recipe.pay})`, ox + 8, 24);
      ctx.font = "10.5px sans-serif";
      ctx.fillText(o.recipe.steps.map((st) => st.replace("_", " ")).join(" + "), ox + 8, 41);
      const pct = Math.max(0, o.patience / o.maxPatience);
      ctx.fillStyle = pct < 0.3 ? "#c73e45" : "#206a62";
      ctx.fillRect(ox + 6, 49, 190 * pct, 5);
    });
    ctx.fillStyle = "#f5c518"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "right";
    ctx.fillText(`⏱ ${Math.ceil(this.timeLeft)}s · ${this.served}/${this.teamGoal} · 🪙${this.earned}`, w - 12, 38);

    const p1 = this.chefs[0];
    const focused = this.active && p1 ? this.findTargetStation(p1) : null;
    const inv = this.context.getInventory?.() || {};

    for (const s of this.stations) {
      const isFocused = focused && focused.id === s.id;
      ctx.fillStyle = s.kind === "serve" ? "#206a62"
        : s.kind === "trash" ? "#7f1d1d"
        : s.kind === "plate" ? "#dbeafe"
        : s.kind === "cook" ? "#f5d0a9"
        : s.kind === "chop" ? "#e9d8b4"
        : "#d8be98";
      ctx.strokeStyle = isFocused ? "#f59e0b" : "#273437";
      ctx.lineWidth = isFocused ? 4 : 2.5;
      ctx.beginPath(); ctx.roundRect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 10); ctx.fill(); ctx.stroke();

      ctx.fillStyle = (s.kind === "serve" || s.kind === "trash") ? "#fff" : "#1e292b";
      ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(s.label, s.x, s.y - 6);

      if (s.kind === "crate" && this.context.usePantry && (inv[s.item] || 0) > 0) {
        ctx.fillStyle = "#15803d"; ctx.font = "bold 10px sans-serif";
        ctx.fillText(`Pantry: ${inv[s.item]} (2x)`, s.x, s.y + 13);
      }
      if ((s.kind === "chop" || s.kind === "cook" || s.kind === "counter") && s.item) {
        ctx.fillStyle = "#1d4ed8"; ctx.font = "bold 10px sans-serif";
        ctx.fillText(ITEM_LABELS[s.item] || s.item, s.x, s.y + 10);
        if (s.kind !== "counter") {
          ctx.fillStyle = "#333"; ctx.fillRect(s.x - 36, s.y + 16, 72, 6);
          ctx.fillStyle = s.progress >= 100 ? "#22c55e" : "#f59e0b";
          ctx.fillRect(s.x - 36, s.y + 16, 72 * (s.progress / 100), 6);
        }
      }
      if (s.kind === "plate" && s.items.length) {
        ctx.fillStyle = "#15803d"; ctx.font = "bold 9.5px sans-serif";
        ctx.fillText(s.items.map((it) => it.replace("_", " ")).join(" + "), s.x, s.y + 14);
      }
    }

    // Draw Chefs
    for (const c of this.chefs) {
      ctx.fillStyle = "rgba(20,30,34,0.22)";
      ctx.beginPath(); ctx.ellipse(c.x, c.y + 16, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.color; ctx.strokeStyle = "#1e292b"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(c.x, c.y, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = "bold 10.5px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(c.name, c.x, c.y + 4);
      if (c.holding) {
        const label = c.holding.startsWith("dish:") ? "🍽️ Plated Dish" : (ITEM_LABELS[c.holding] || c.holding);
        ctx.fillStyle = "#1e292b"; ctx.beginPath(); ctx.roundRect(c.x - 48, c.y - 38, 96, 18, 6); ctx.fill();
        ctx.fillStyle = "#f5c518"; ctx.font = "bold 10px sans-serif"; ctx.fillText(label, c.x, c.y - 25);
      }
    }

    // Context Action Prompt Pill on Focused Station
    if (focused && p1) {
      const prompt = this.getActionPrompt(p1, focused);
      if (prompt) {
        ctx.font = "bold 11px sans-serif";
        const tw = Math.max(96, ctx.measureText(prompt).width + 18);
        const px = Math.max(tw / 2 + 6, Math.min(w - tw / 2 - 6, focused.x));
        const py = focused.y - focused.h / 2 - 14;
        ctx.fillStyle = "#1e292b";
        ctx.beginPath(); ctx.roundRect(px - tw / 2, py - 11, tw, 20, 999); ctx.fill();
        ctx.fillStyle = "#fde047"; ctx.textAlign = "center";
        ctx.fillText(prompt, px, py + 3);
      }
    }

    // Floating feedback toasts
    for (const ft of this.floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = "#1e292b"; ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    if (!this.active) {
      ctx.fillStyle = "rgba(24,34,38,0.74)"; ctx.fillRect(0, 66, w, h - 66);
      ctx.fillStyle = "#fff"; ctx.font = "bold 18px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Click 'Start Shift' above! Move with WASD / Arrows or Tap Stations.", w / 2, h / 2 + 8);
      ctx.font = "13px sans-serif"; ctx.fillStyle = "#fde047";
      ctx.fillText("Chop Bread/Berry on Prep Board (Hold E or Tap) · Boil Fish/Berry in Simmer Pot · Plate 2 items · SERVE!", w / 2, h / 2 + 34);
    }
  }
}
