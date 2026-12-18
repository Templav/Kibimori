// src/modules/uma-race-engine.js

const MOODS = [
  { name: "Off-Form", mult: 0.93, badge: "😞" },
  { name: "Tense",    mult: 0.97, badge: "😕" },
  { name: "Steady",   mult: 1.0,  badge: "😐" },
  { name: "Sharp",    mult: 1.03, badge: "😊" },
  { name: "Peaking",  mult: 1.07, badge: "🔥" },
];

const GOING_TYPES = [
  { name: "Firm Turf",    speedBias: 1.04, staminaDrain: 0.95 },
  { name: "Good Turf",    speedBias: 1.0,  staminaDrain: 1.0 },
  { name: "Yielding",     speedBias: 0.97, staminaDrain: 1.12 },
  { name: "Soft & Heavy", speedBias: 0.93, staminaDrain: 1.24 },
];

const ROSTER = [
  { id: "r1", name: "Silver Comet",   color: "#ec4899", style: "Front", speed: 87, stamina: 76, power: 78, guts: 73, wit: 82, skill: { name: "Gale Surge",        type: "speed", phase: 0.52 } },
  { id: "r2", name: "Gilded Arrow",   color: "#f59e0b", style: "End",   speed: 85, stamina: 90, power: 92, guts: 86, wit: 64, skill: { name: "Crimson Ignition",  type: "speed", phase: 0.68 } },
  { id: "r3", name: "Copper Crown",   color: "#3b82f6", style: "Pace",  speed: 84, stamina: 81, power: 84, guts: 80, wit: 85, skill: { name: "Triumphant Pulse",  type: "speed", phase: 0.72 } },
  { id: "r4", name: "Emerald Tide",   color: "#10b981", style: "Pace",  speed: 79, stamina: 94, power: 78, guts: 79, wit: 84, skill: { name: "Second Wind",       type: "heal",  phase: 0.56 } },
  { id: "r5", name: "Storm Velvet",   color: "#64748b", style: "Late",  speed: 88, stamina: 82, power: 88, guts: 84, wit: 76, skill: { name: "Homestretch Haste", type: "speed", phase: 0.74 } },
  { id: "r6", name: "Bramble Star",   color: "#8b5cf6", style: "Late",  speed: 80, stamina: 88, power: 83, guts: 92, wit: 78, skill: { name: "Iron Will",         type: "guts",  phase: 0.66 } },
  { id: "r7", name: "Crimson Gale",   color: "#ef4444", style: "Front", speed: 84, stamina: 80, power: 82, guts: 82, wit: 79, skill: { name: "Starlight Finale",  type: "speed", phase: 0.62 } },
  { id: "r8", name: "Midnight Drift", color: "#0d9488", style: "End",   speed: 90, stamina: 76, power: 89, guts: 77, wit: 80, skill: { name: "Shadow Break",      type: "speed", phase: 0.7 } },
];

export class UmaDerbyEngine {
  constructor(canvas, audio, onRaceFinish) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.audio = audio;
    this.onRaceFinish = onRaceFinish;
    this.distance = 1600;
    this.resetCard();
  }

  resetCard() {
    this.phase = "betting";
    this.time = 0;
    this.going = GOING_TYPES[Math.floor(Math.random() * GOING_TYPES.length)];
    this.commentary = `Track Going: ${this.going.name} — Inspect form & moods, place your bet, and start!`;
    this.cutIn = { text: "", color: "#fff", timer: 0 };
    this.bet = null;

    const raw = ROSTER.map((tpl, idx) => {
      const mood = MOODS[Math.floor(Math.random() * MOODS.length)];
      // Realistic day-of-race hidden form variance makes longshots capable of true upsets
      const raceDayForm = 0.94 + Math.random() * 0.13;
      const rating = (tpl.speed * 0.32 + tpl.stamina * 0.25 + tpl.power * 0.19 + tpl.guts * 0.12 + tpl.wit * 0.12) * mood.mult;
      return { ...tpl, gate: idx + 1, lane: idx, targetLane: idx, mood, raceDayForm, rating, pos: 0, vel: 0, staminaLeft: 100, skillUsed: false, skillTimer: 0, surgeTimer: 0, dueling: false, finishedAt: null };
    });

    const weights = raw.map((r) => Math.exp((r.rating - 80) * 0.16));
    const totalW = weights.reduce((a, b) => a + b, 0);
    this.runners = raw.map((r, i) => {
      const winOdds = Math.max(1.6, Math.min(26, Number((0.92 / (weights[i] / totalW)).toFixed(1))));
      const placeOdds = Math.max(1.2, Number((1 + (winOdds - 1) * 0.36).toFixed(1)));
      return { ...r, winOdds, placeOdds };
    });
  }

  startRace(bet) {
    if (this.phase !== "betting") return;
    this.bet = bet;
    this.phase = "racing";
    this.time = 0;
    this.audio?.gateOpen();
    this.commentary = `AND THEY'RE OFF on ${this.going.name} at Suncrest Downs!`;
    for (const r of this.runners) {
      if (Math.random() > 0.74 + r.wit * 0.002) {
        r.pos = -16;
        this.commentary = `Stumble at the gate! ${r.name} breaks slow from Gate ${r.gate}!`;
      }
    }
  }

  standings() {
    return [...this.runners].sort((a, b) => {
      if (a.finishedAt !== null && b.finishedAt !== null) return a.finishedAt - b.finishedAt;
      if (a.finishedAt !== null) return -1;
      if (b.finishedAt !== null) return 1;
      return b.pos - a.pos;
    });
  }

  step(dt) {
    if (this.cutIn.timer > 0) this.cutIn.timer -= dt;
    if (this.phase !== "racing") return;
    this.time += dt;

    const styleCurve = {
      Front: (p) => (p < 0.28 ? 1.13 : p < 0.68 ? 1.05 : 0.95),
      Pace:  (p) => (p < 0.32 ? 1.04 : p < 0.7 ? 1.03 : 1.02),
      Late:  (p) => (p < 0.55 ? 0.94 : p < 0.8 ? 1.09 : 1.15),
      End:   (p) => (p < 0.65 ? 0.9  : 1.21),
    };

    const order = this.standings();
    const leaderPos = order[0]?.pos || 0;

    for (const r of this.runners) {
      if (r.finishedAt !== null) continue;
      const pct = Math.max(0, r.pos / this.distance);

      // Traffic / boxed-in realistic check
      const boxed = this.runners.find((o) => o.id !== r.id && Math.abs(o.lane - r.lane) < 0.5 && o.pos > r.pos && o.pos - r.pos < 24);
      if (boxed) r.targetLane = Math.max(0, Math.min(7, r.lane + (r.lane > 3 ? -1 : 1)));
      r.lane += (r.targetLane - r.lane) * Math.min(1, dt * (2.4 + r.power * 0.02));

      // Random mid-race adrenaline surge for unpredictability
      if (r.surgeTimer > 0) r.surgeTimer -= dt;
      else if (Math.random() < 0.008 * dt * 60) r.surgeTimer = 1.6;

      if (!r.skillUsed && pct >= r.skill.phase) {
        r.skillUsed = true;
        if (Math.random() < 0.44 + r.wit * 0.0045) {
          r.skillTimer = 2.8;
          if (r.skill.type === "heal") r.staminaLeft = Math.min(100, r.staminaLeft + 24);
          this.cutIn = { text: `⚡ ${r.name}: ${r.skill.name.toUpperCase()}!`, color: r.color, timer: 1.65 };
          this.commentary = `${r.name} ignites ${r.skill.name} coming around the turn!`;
          this.audio?.skillProc();
        }
      }
      if (r.skillTimer > 0) r.skillTimer -= dt;

      r.dueling = pct > 0.75 && this.runners.some((o) => o.id !== r.id && Math.abs(o.pos - r.pos) < 18 && Math.abs(o.lane - r.lane) < 1.8);
      const base = (38 + r.speed * 0.17) * this.going.speedBias * r.mood.mult * r.raceDayForm * styleCurve[r.style](pct);
      const skillMult = r.skillTimer > 0 && r.skill.type !== "heal" ? 1.12 : 1.0;
      const surgeMult = r.surgeTimer > 0 ? 1.07 : 1.0;
      const trafficPenalty = boxed ? 0.94 : 1.0;
      const duelBoost = r.dueling ? 1 + (r.guts / 100) * 0.09 : 1.0;
      const tiredPenalty = r.staminaLeft <= 8 ? 0.77 + r.guts * 0.002 : 1.0;

      const drafting = leaderPos - r.pos > 16 && leaderPos - r.pos < 95 ? 0.84 : 1.0;
      const drain = (3.4 * this.going.staminaDrain * drafting) / (0.65 + r.stamina * 0.0075);
      r.staminaLeft = Math.max(0, r.staminaLeft - drain * dt);

      const targetVel = base * skillMult * surgeMult * trafficPenalty * duelBoost * tiredPenalty + (Math.random() - 0.5) * 3.8;
      r.vel += (targetVel - r.vel) * Math.min(1, dt * (2.6 + r.power * 0.025));
      r.pos += r.vel * dt;
      if (r.pos >= this.distance) { r.pos = this.distance; r.finishedAt = this.time; }
    }

    if (this.runners.every((r) => r.finishedAt !== null)) {
      this.phase = "finished";
      const finalOrder = this.standings();
      const payout = this.resolveBet(finalOrder);
      this.commentary = `PHOTO FINISH! 1st: ${finalOrder[0].name} · 2nd: ${finalOrder[1].name} · 3rd: ${finalOrder[2].name}`;
      this.audio?.fanfare();
      this.onRaceFinish?.({ order: finalOrder, payout, bet: this.bet });
    }
  }

  resolveBet(order) {
    if (!this.bet || !this.bet.stake) return 0;
    const { type, pick1, pick2, stake } = this.bet, first = order[0], second = order[1];
    if (type === "win" && first.id === pick1) return Math.round(stake * first.winOdds);
    if (type === "place" && (first.id === pick1 || second.id === pick1)) return Math.round(stake * (this.runners.find((r) => r.id === pick1)?.placeOdds || 1.5));
    if (type === "exacta" && first.id === pick1 && second.id === pick2) return Math.round(stake * first.winOdds * second.placeOdds * 1.4);
    return 0;
  }

  render() {
    const ctx = this.ctx, w = this.canvas.width, h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);
    const order = this.standings(), leaderPos = order[0]?.pos || 0;
    const camMeters = Math.max(0, Math.min(this.distance - 220, leaderPos - 140));
    const pxPerM = leaderPos > this.distance * 0.72 ? 3.2 : 2.6;

    const grad = ctx.createLinearGradient(0, 0, 0, 110);
    grad.addColorStop(0, "#68b5e8"); grad.addColorStop(1, "#cdeaff");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, 110);
    ctx.fillStyle = "#efe6d5"; ctx.fillRect(0, 68, w, 42);
    ctx.fillStyle = "#206a62"; ctx.fillRect(0, 62, w, 10);

    const trackTop = 114, laneH = (h - trackTop - 46) / 8;
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 === 0 ? "#2e8b4e" : "#369c59"; ctx.fillRect(0, trackTop + i * laneH, w, laneH); }

    for (let m = 0; m <= this.distance; m += 200) {
      const sx = 80 + (m - camMeters) * pxPerM;
      if (sx < -40 || sx > w + 40) continue;
      ctx.strokeStyle = m === this.distance ? "#ffe66d" : "rgba(255,255,255,0.45)";
      ctx.lineWidth = m === this.distance ? 6 : 2;
      ctx.beginPath(); ctx.moveTo(sx, trackTop); ctx.lineTo(sx, h - 46); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(m === this.distance ? "FINISH" : `${this.distance - m}m`, sx, trackTop - 8);
    }

    for (const r of this.runners) {
      const sx = 80 + (r.pos - camMeters) * pxPerM, sy = trackTop + (r.lane + 0.5) * laneH;
      if (sx < -60 || sx > w + 60) continue;
      if (r.skillTimer > 0 || r.dueling) {
        ctx.fillStyle = r.skillTimer > 0 ? "rgba(255,230,109,0.4)" : "rgba(255,95,95,0.35)";
        ctx.beginPath(); ctx.ellipse(sx - 12, sy, 34, 14, 0, 0, Math.PI * 2); ctx.fill();
      }
      const stride = this.phase === "racing" ? Math.sin(this.time * 16 + r.gate) * 3.2 : 0;
      ctx.fillStyle = r.color; ctx.strokeStyle = "#1e292b"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(sx, sy + stride, 16, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.fillText(String(r.gate), sx, sy + stride + 4);
      ctx.fillStyle = "rgba(0,0,0,0.68)"; ctx.fillRect(sx - 36, sy - 23, 72, 12);
      ctx.fillStyle = "#fff"; ctx.font = "bold 9px sans-serif"; ctx.fillText(r.name.split(" ")[0], sx, sy - 14);
      ctx.fillStyle = r.staminaLeft > 20 ? "#4ade80" : "#ef4444"; ctx.fillRect(sx - 18, sy + 14, 36 * (r.staminaLeft / 100), 3);
    }

    ctx.fillStyle = "rgba(20,30,34,0.85)"; ctx.beginPath(); ctx.roundRect(12, 12, 410, 34, 8); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "left";
    ctx.fillText(`1st ${order[0].name} · 2nd ${order[1].name} · [${this.going.name}]`, 22, 33);

    if (this.cutIn.timer > 0) {
      ctx.fillStyle = "rgba(18,24,28,0.9)"; ctx.fillRect(0, h / 2 - 28, w, 56);
      ctx.fillStyle = this.cutIn.color; ctx.fillRect(0, h / 2 - 28, w, 5); ctx.fillRect(0, h / 2 + 23, w, 5);
      ctx.fillStyle = "#fff"; ctx.font = "900 22px sans-serif"; ctx.textAlign = "center"; ctx.fillText(this.cutIn.text, w / 2, h / 2 + 8);
    }

    ctx.fillStyle = "#1e292b"; ctx.fillRect(0, h - 42, w, 42);
    ctx.fillStyle = "#f5c518"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "left";
    ctx.fillText(`🎙 ${this.commentary}`, 16, h - 16);
  }
}
