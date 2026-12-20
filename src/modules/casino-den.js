// src/modules/casino-den.js
const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["2","3","4","5","6","7","8","9","10","J","Q","K","A"];
const RED_NUMS = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const TABLES = ["slots", "roulette", "blackjack", "poker"];

export const CASINO_VAULT_ITEMS = [
  { id: "sponsor_banner", name: "Velvet Sponsor Banner",   icon: "🚩", cost: 60, kind: "permanent",  desc: "Draws island tourism for +🪙35 passive gold every morning." },
  { id: "lucky_dice",     name: "Ivory Lucky Charm",       icon: "🎲", cost: 45, kind: "permanent",  desc: "+15% Velvet Token earnings & +5% global gathering crit chance." },
  { id: "velvet_lantern", name: "Velvet Lounge Gramophone",icon: "📻", cost: 55, kind: "permanent",  desc: "Cottage Lounge restores +20 extra Fun & Energy and +10 Pip Happiness." },
  { id: "heirloom_pack",  name: "Heirloom & Paddock Crate",icon: "📦", cost: 25, kind: "consumable", desc: "Unlocks +1 Starlight Truffle, +1 Sun-Pepper & +2 Derby Super-Feed.", grant: { starTruffle: 1, sunPepper: 1, derbyFeed: 2 } },
  { id: "vip_crystal",    name: "Polished Crystal Vault",  icon: "💎", cost: 30, kind: "consumable", desc: "Grants +3 Crystal & +3 Iron Ore for Workshop & high-tier tools.",   grant: { crystal: 3, ironOre: 3 } },
];

function createDeck() {
  const deck = [];
  for (const s of SUITS) for (let i = 0; i < RANKS.length; i++) deck.push({ suit: s, rank: RANKS[i], val: i + 2 });
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return deck;
}
function bjTotal(hand) {
  let sum = 0, aces = 0;
  for (const c of hand) { if (c.rank === "A") { sum += 11; aces++; } else if (["K","Q","J"].includes(c.rank)) sum += 10; else sum += Number(c.rank); }
  while (sum > 21 && aces > 0) { sum -= 10; aces--; }
  return sum;
}
function evalPokerHand(hand) {
  const vals = hand.map((c) => c.val).sort((a, b) => a - b), suits = new Set(hand.map((c) => c.suit)), counts = {};
  for (const v of vals) counts[v] = (counts[v] || 0) + 1;
  const freq = Object.values(counts).sort((a, b) => b - a), isFlush = suits.size === 1;
  const isStraight = vals.every((v, i) => i === 0 || v === vals[i - 1] + 1) || vals.join(",") === "2,3,4,5,14";
  if (isFlush && isStraight && vals[4] === 14 && vals[0] === 10) return { name: "Royal Flush!", mult: 50 };
  if (isFlush && isStraight) return { name: "Straight Flush!", mult: 25 };
  if (freq[0] === 4) return { name: "Four of a Kind!", mult: 15 };
  if (freq[0] === 3 && freq[1] === 2) return { name: "Full House!", mult: 8 };
  if (isFlush) return { name: "Flush!", mult: 6 };
  if (isStraight) return { name: "Straight!", mult: 4 };
  if (freq[0] === 3) return { name: "Three of a Kind!", mult: 3 };
  if (freq[0] === 2 && freq[1] === 2) return { name: "Two Pair!", mult: 2 };
  if (Object.entries(counts).some(([v, c]) => c === 2 && Number(v) >= 11)) return { name: "Jacks or Better", mult: 1 };
  return { name: "No Win", mult: 0 };
}

export class CasinoDenController {
  constructor(container, game, audio) {
    this.container = container; this.game = game; this.audio = audio;
    this.activeGame = "slots"; this.stake = 20;
    this.lastMsg = "Welcome to the Suncrest Velvet Casino Den! Earn 🎟️ Velvet Tokens for the Prize Vault.";
    this.slotsReels = ["🍒", "⭐", "💎"]; this.bj = null; this.poker = null; this.rouletteResult = null;
  }
  ensureState() {
    if (!this.game.state.casino) this.game.state.casino = { tokens: 15, vault: {} };
    if (!this.game.state.casino.vault) this.game.state.casino.vault = {};
    return this.game.state.casino;
  }
  getHotTable() {
    const day = this.game.state.day || 1;
    return TABLES[(day - 1) % TABLES.length];
  }
  addTokens(base) {
    const cs = this.ensureState();
    const isHot = this.activeGame === this.getHotTable();
    const charmMult = cs.vault.lucky_dice ? 1.15 : 1.0;
    const gain = Math.max(1, Math.round(base * (isHot ? 2.0 : 1.0) * charmMult));
    cs.tokens = (cs.tokens || 0) + gain;
    return gain;
  }
  charge(amt) {
    if (this.game.state.coins < amt) { this.lastMsg = "Not enough coins for this bet!"; this.render(); return false; }
    this.game.state.coins -= amt;
    this.game.state.motives.fun = Math.min(100, (this.game.state.motives.fun ?? 70) + 6);
    this.addTokens(Math.max(1, Math.floor(amt / 20)));
    this.game.saveLocal();
    return true;
  }
  payout(amt, msg) {
    const isHot = this.activeGame === this.getHotTable();
    let finalAmt = amt;
    let tokNote = "";
    if (amt > 0) {
      if (isHot) finalAmt = Math.round(amt * 1.1);
      this.game.state.coins += finalAmt;
      const winTok = this.addTokens(Math.max(2, Math.min(24, Math.floor(finalAmt / 25))));
      tokNote = ` (+🎟️${winTok} Tokens${isHot ? " 🔥HOT" : ""})`;
      this.audio?.fanfare();
    } else {
      this.audio?.orderFail();
    }
    this.lastMsg = `${msg}${tokNote}`;
    this.game.saveLocal();
    this.render();
  }
  redeemVault(itemId) {
    const cs = this.ensureState();
    const item = CASINO_VAULT_ITEMS.find((x) => x.id === itemId);
    if (!item) return;
    if (item.kind === "permanent" && cs.vault[item.id]) {
      this.lastMsg = `${item.name} is already unlocked!`; this.render(); return;
    }
    if ((cs.tokens || 0) < item.cost) {
      this.lastMsg = `Need 🎟️${item.cost} Velvet Tokens (have ${cs.tokens || 0}).`; this.render(); return;
    }
    cs.tokens -= item.cost;
    if (item.kind === "permanent") {
      cs.vault[item.id] = true;
    } else if (item.grant) {
      for (const [k, q] of Object.entries(item.grant)) {
        this.game.state.inventory[k] = (this.game.state.inventory[k] || 0) + q;
      }
    }
    this.audio?.fanfare();
    this.lastMsg = `🏆 Redeemed ${item.icon} ${item.name} from the Velvet Prize Vault!`;
    this.game.saveLocal();
    this.render();
  }
  spinSlots() {
    if (!this.charge(this.stake)) return;
    const syms = ["🍒","🍋","🔔","🍀","⭐","💎"];
    this.slotsReels = [0,1,2].map(() => syms[Math.floor(Math.random() * syms.length)]);
    const [a, b, c] = this.slotsReels;
    if (a === b && b === c) { const m = a === "💎" ? 25 : a === "⭐" ? 12 : a === "🔔" ? 8 : 5; this.payout(this.stake * m, `JACKPOT ${a}${b}${c}! +🪙${this.stake * m}!`); }
    else if (a === b || b === c || a === c) this.payout(Math.round(this.stake * 1.5), `Double Match! +🪙${Math.round(this.stake * 1.5)}!`);
    else this.payout(0, `Reels: ${a} ${b} ${c} — Try again!`);
  }
  spinRoulette(betType, pickNum = 7) {
    if (!this.charge(this.stake)) return;
    const roll = Math.floor(Math.random() * 37), col = roll === 0 ? "Green" : RED_NUMS.has(roll) ? "Red" : "Black";
    this.rouletteResult = `${roll} (${col})`;
    let win = 0;
    if (betType === "red" && col === "Red") win = this.stake * 2;
    else if (betType === "black" && col === "Black") win = this.stake * 2;
    else if (betType === "even" && roll !== 0 && roll % 2 === 0) win = this.stake * 2;
    else if (betType === "odd" && roll % 2 === 1) win = this.stake * 2;
    else if (betType === "dozen1" && roll >= 1 && roll <= 12) win = this.stake * 3;
    else if (betType === "straight" && roll === Number(pickNum)) win = this.stake * 35;
    this.payout(win, win > 0 ? `Landed on ${this.rouletteResult}! +🪙${win}!` : `Landed on ${this.rouletteResult}. House wins.`);
  }
  startBlackjack() {
    if (!this.charge(this.stake)) return;
    const deck = createDeck();
    this.bj = { deck, player: [deck.pop(), deck.pop()], dealer: [deck.pop(), deck.pop()], bet: this.stake, done: false };
    if (bjTotal(this.bj.player) === 21) this.standBlackjack();
    else { this.lastMsg = "Blackjack dealt! Hit, Stand, or Double Down."; this.render(); }
  }
  hitBlackjack() {
    if (!this.bj || this.bj.done) return;
    this.bj.player.push(this.bj.deck.pop());
    if (bjTotal(this.bj.player) > 21) { this.bj.done = true; this.payout(0, `Bust at ${bjTotal(this.bj.player)}!`); } else this.render();
  }
  doubleBlackjack() {
    if (!this.bj || this.bj.done || this.bj.player.length !== 2 || !this.charge(this.bj.bet)) return;
    this.bj.bet *= 2; this.bj.player.push(this.bj.deck.pop());
    if (bjTotal(this.bj.player) > 21) { this.bj.done = true; this.payout(0, `Doubled & Busted at ${bjTotal(this.bj.player)}!`); } else this.standBlackjack();
  }
  standBlackjack() {
    if (!this.bj || this.bj.done) return;
    this.bj.done = true;
    while (bjTotal(this.bj.dealer) < 17) this.bj.dealer.push(this.bj.deck.pop());
    const p = bjTotal(this.bj.player), d = bjTotal(this.bj.dealer);
    if (d > 21 || p > d) this.payout(this.bj.bet * 2, `You win ${p} vs Dealer ${d}! (+🪙${this.bj.bet * 2})`);
    else if (p === d) this.payout(this.bj.bet, `Push (${p} vs ${d}). Bet returned.`);
    else this.payout(0, `Dealer wins ${d} vs your ${p}.`);
  }
  dealPoker() {
    if (!this.charge(this.stake)) return;
    const deck = createDeck();
    this.poker = { deck, hand: [0,1,2,3,4].map(() => deck.pop()), held: [false,false,false,false,false], bet: this.stake, drawn: false };
    this.lastMsg = "Click cards to HOLD, then press Draw!"; this.render();
  }
  drawPoker() {
    if (!this.poker || this.poker.drawn) return;
    for (let i = 0; i < 5; i++) if (!this.poker.held[i]) this.poker.hand[i] = this.poker.deck.pop();
    this.poker.drawn = true;
    const res = evalPokerHand(this.poker.hand);
    this.payout(this.poker.bet * res.mult, `${res.name}${res.mult > 0 ? ` — Won +🪙${this.poker.bet * res.mult}!` : ""}`);
  }
  render() {
    const cs = this.ensureState();
    const hot = this.getHotTable();
    const fmt = (c) => `<span style="display:inline-block;padding:6px 9px;margin:2px;background:#fff;color:${c.suit==="♥"||c.suit==="♦"?"#c73e45":"#1e292b"};border:2px solid #273437;border-radius:8px;font-weight:800;">${c.rank}${c.suit}</span>`;
    let body = "";
    if (this.activeGame === "vault") {
      body = `<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px;">
        ${CASINO_VAULT_ITEMS.map((it) => {
          const owned = it.kind === "permanent" && Boolean(cs.vault[it.id]);
          const canBuy = !owned && (cs.tokens || 0) >= it.cost;
          return `<div style="background:var(--surface-soft); border:1.5px solid var(--border); border-radius:12px; padding:10px; display:flex; flex-direction:column; justify-content:space-between; gap:8px;">
            <div>
              <div style="font-weight:800; color:var(--teal-dark);">${it.icon} ${it.name}</div>
              <div style="font-size:0.78rem; color:var(--ink-soft); margin-top:3px;">${it.desc}</div>
            </div>
            <button class="btn ${owned ? "ghost" : "gold"}" data-vault-buy="${it.id}" ${owned || !canBuy ? "disabled" : ""}>${owned ? "✓ Owned" : `Redeem 🎟️${it.cost}`}</button>
          </div>`;
        }).join("")}
      </div>`;
    } else if (this.activeGame === "slots") {
      body = `<div style="text-align:center;padding:16px;"><div style="font-size:3rem;letter-spacing:14px;background:#1e292b;padding:14px;border-radius:14px;margin-bottom:12px;">${this.slotsReels.join(" ")}</div><button id="c-spin" class="btn gold">🎰 Spin Slots (🪙${this.stake})</button></div>`;
    } else if (this.activeGame === "roulette") {
      body = `<div style="text-align:center;"><div class="stat-pill" style="margin-bottom:10px;">Last Spin: <b>${this.rouletteResult || "Ready"}</b></div><div class="controls-grid"><button class="btn" style="background:#c73e45;" data-r="red">Red (2x)</button><button class="btn" style="background:#1e292b;" data-r="black">Black (2x)</button><button class="btn green" data-r="even">Even (2x)</button><button class="btn gold" data-r="odd">Odd (2x)</button><button class="btn ghost" data-r="dozen1">1–12 (3x)</button><div style="display:flex;gap:4px;"><input id="r-num" type="number" min="0" max="36" value="7" style="width:54px;" /><button class="btn" data-r="straight">Exact (35x)</button></div></div></div>`;
    } else if (this.activeGame === "blackjack") {
      body = `<div>${this.bj ? `<div style="margin-bottom:8px;"><b>Dealer (${this.bj.done ? bjTotal(this.bj.dealer) : "?"}):</b> ${this.bj.done ? this.bj.dealer.map(fmt).join("") : fmt(this.bj.dealer[0]) + `<span style="padding:6px 9px;background:#334155;color:#fff;border-radius:8px;">🂠</span>`}</div><div style="margin-bottom:12px;"><b>You (${bjTotal(this.bj.player)}):</b> ${this.bj.player.map(fmt).join("")}</div>` : `<p>Beat the dealer without busting over 21.</p>`}<div style="display:flex;gap:8px;flex-wrap:wrap;"><button id="bj-deal" class="btn green">Deal (🪙${this.stake})</button><button id="bj-hit" class="btn gold" ${!this.bj||this.bj.done?"disabled":""}>Hit</button><button id="bj-stand" class="btn" ${!this.bj||this.bj.done?"disabled":""}>Stand</button><button id="bj-dbl" class="btn ghost" ${!this.bj||this.bj.done||this.bj.player.length!==2?"disabled":""}>Double</button></div></div>`;
    } else {
      body = `<div>${this.poker ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">${this.poker.hand.map((c, i) => `<button data-pcard="${i}" style="padding:10px 12px;border-radius:10px;border:3px solid ${this.poker.held[i]?"#206a62":"#273437"};background:#fff;cursor:pointer;font-weight:800;color:${c.suit==="♥"||c.suit==="♦"?"#c73e45":"#1e292b"};">${c.rank}${c.suit}<br/><span style="font-size:0.7rem;color:#206a62;">${this.poker.held[i]?"HOLD":"swap"}</span></button>`).join("")}</div>` : `<p>5-Card Draw Video Poker (Jacks or Better → 50x Royal Flush).</p>`}<div style="display:flex;gap:8px;"><button id="pk-deal" class="btn green">Deal (🪙${this.stake})</button><button id="pk-draw" class="btn gold" ${!this.poker||this.poker.drawn?"disabled":""}>Draw</button></div></div>`;
    }

    const tabs = [
      ["slots", "🎰 Slots"],
      ["roulette", "🎡 Roulette"],
      ["blackjack", "🃏 Blackjack"],
      ["poker", "♠️ 5-Card Poker"],
      ["vault", `🏆 Prize Vault (🎟️${cs.tokens || 0})`],
    ];
    this.container.innerHTML = `
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;align-items:center;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${tabs.map(([k, l]) => `<button class="tab-btn ${this.activeGame === k ? "active" : ""}" data-cg="${k}">${l}${k === hot ? " 🔥" : ""}</button>`).join("")}
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <span class="stat-pill">🎟️ Tokens: <b>${cs.tokens || 0}</b> · 🔥 Hot Table: <b>${hot.toUpperCase()}</b> (2x Tokens)</span>
          <label class="stat-pill">Stake: <input id="c-stake" type="number" min="5" max="500" step="5" value="${this.stake}" style="width:68px;" /></label>
        </div>
      </div>
      <div class="card" style="background:#fff;margin-bottom:10px;font-weight:700;">${this.lastMsg}</div>
      <div class="card">${body}</div>`;

    this.container.querySelectorAll("button[data-cg]").forEach((b) => { b.onclick = () => { this.activeGame = b.dataset.cg; this.render(); }; });
    const st = this.container.querySelector("#c-stake"); if (st) st.onchange = () => { this.stake = Math.max(5, Number(st.value) || 20); this.render(); };
    this.container.querySelector("#c-spin")?.addEventListener("click", () => this.spinSlots());
    this.container.querySelectorAll("button[data-r]").forEach((b) => { b.onclick = () => this.spinRoulette(b.dataset.r, this.container.querySelector("#r-num")?.value); });
    this.container.querySelector("#bj-deal")?.addEventListener("click", () => this.startBlackjack());
    this.container.querySelector("#bj-hit")?.addEventListener("click", () => this.hitBlackjack());
    this.container.querySelector("#bj-stand")?.addEventListener("click", () => this.standBlackjack());
    this.container.querySelector("#bj-dbl")?.addEventListener("click", () => this.doubleBlackjack());
    this.container.querySelector("#pk-deal")?.addEventListener("click", () => this.dealPoker());
    this.container.querySelector("#pk-draw")?.addEventListener("click", () => this.drawPoker());
    this.container.querySelectorAll("button[data-pcard]").forEach((b) => { b.onclick = () => { if (!this.poker.drawn) { const i = Number(b.dataset.pcard); this.poker.held[i] = !this.poker.held[i]; this.render(); } }; });
    this.container.querySelectorAll("button[data-vault-buy]").forEach((b) => { b.onclick = () => this.redeemVault(b.dataset.vaultBuy); });
  }
}
