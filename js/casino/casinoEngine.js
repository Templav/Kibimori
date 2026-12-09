import { playGameSfx, playUiCue } from '../core/audio.js';
import { pushMemory } from '../core/state.js';
import { addItemToBackpack } from '../economy/backpack.js';
import { ensureCommunity } from '../progression/community.js';
import { getTotalSkillLevel } from '../progression/skills.js';
import { getEffectiveRaceStats } from '../race/raceSystem.js';

export const SLOT_SYMBOLS = [
  { id: 'cherry', icon: '🍒', label: 'Cherry', mult3: 2.5, weight: 30 },
  { id: 'lemon', icon: '🍋', label: 'Lemon', mult3: 3.0, weight: 25 },
  { id: 'bell', icon: '🔔', label: 'Bell', mult3: 4.5, weight: 18 },
  { id: 'star', icon: '⭐', label: 'Star', mult3: 6.5, weight: 14 },
  { id: 'diamond', icon: '💎', label: 'Diamond', mult3: 9.0, weight: 8 },
  { id: 'crown', icon: '👑', label: 'Crown', mult3: 12.0, weight: 5 }
];

// 19-pocket wheel (0 = green, 1..18 alternating red/black)
const RED_NUMS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18]);
export const ROULETTE_BETS = [
  { id: 'red', label: 'Red', payout: 2, check: (n) => n > 0 && RED_NUMS.has(n) },
  { id: 'black', label: 'Black', payout: 2, check: (n) => n > 0 && !RED_NUMS.has(n) },
  { id: 'even', label: 'Even', payout: 2, check: (n) => n > 0 && n % 2 === 0 },
  { id: 'odd', label: 'Odd', payout: 2, check: (n) => n > 0 && n % 2 === 1 },
  { id: 'low', label: 'Low (1-9)', payout: 2, check: (n) => n >= 1 && n <= 9 },
  { id: 'high', label: 'High (10-18)', payout: 2, check: (n) => n >= 10 && n <= 18 },
  { id: 'zero', label: 'Green 0 (14×)', payout: 14, check: (n) => n === 0 }
];

const HOUSE_RUNNERS = [
  { id: 'hr_bolt', name: 'Bolt', color: '#ff9f1c', body: 'bean', ears: 'cat', eyes: 'star', mouth: 'smile', scaleX: 0.96, scaleY: 0.98, rating: 34 },
  { id: 'hr_velvet', name: 'Velvet', color: '#c77dff', body: 'pill', ears: 'bunny', eyes: 'sparkle', mouth: 'cat', scaleX: 1, scaleY: 1, rating: 27 },
  { id: 'hr_nugget', name: 'Nugget', color: '#ffd166', body: 'chonk', ears: 'bear', eyes: 'derp', mouth: 'blep', scaleX: 1.04, scaleY: 0.96, rating: 20 }
];

const SPIN_COOLDOWN_MS = 1400;

export function ensureCasinoState(gameState) {
  if (!gameState.casinoMeta || typeof gameState.casinoMeta !== 'object') {
    gameState.casinoMeta = {
      dayTracked: gameState.clock?.day || 1,
      wagersToday: 0,
      netProfitToday: 0,
      lastSpinAt: 0,
      totalWins: 0
    };
  }
  const curDay = gameState.clock?.day || 1;
  if (gameState.casinoMeta.dayTracked !== curDay) {
    gameState.casinoMeta.dayTracked = curDay;
    gameState.casinoMeta.wagersToday = 0;
    gameState.casinoMeta.netProfitToday = 0;
  }

  if (!gameState.activeCasino || typeof gameState.activeCasino !== 'object') {
    gameState.activeCasino = {
      tab: 'slots', // 'slots' | 'roulette' | 'derby'
      slots: {
        reels: ['🍒', '⭐', '🔔'],
        spinning: false,
        timer: 0,
        targetReels: null,
        bet: 10,
        lastMsg: 'Pull the lever! 2-of-a-kind refunds 1.2×, 3-of-a-kind pays up to 12×.'
      },
      roulette: {
        spinning: false,
        timer: 0,
        wheelAngle: 0,
        ballAngle: 0,
        resultNum: 0,
        betType: 'red',
        bet: 10,
        lastMsg: 'Pick Red/Black/Even/Odd (2×) or Lucky Green 0 (14×)!'
      },
      derby: {
        running: false,
        elapsed: 0,
        lineup: buildDerbyLineup(gameState),
        pickedId: null,
        bet: 15,
        lastMsg: 'Back your favorite racer! Trained pets enter the paddock automatically.'
      }
    };
  }
  return gameState.activeCasino;
}

export function getCasinoLimits(gameState) {
  ensureCasinoState(gameState);
  const meta = gameState.casinoMeta;
  const totalLvl = getTotalSkillLevel(gameState);
  const com = ensureCommunity(gameState);
  const vipBuilt = Boolean(com.projects?.casino_lounge?.completed);

  const maxBet = Math.min(vipBuilt ? 65 : 50, 15 + Math.floor(totalLvl * 1.5));
  const dailyWagerLimit = vipBuilt ? 30 : 25;
  const dailyProfitCap = vipBuilt ? 320 : 250;

  return {
    vipBuilt,
    maxBet,
    dailyWagerLimit,
    wagersLeft: Math.max(0, dailyWagerLimit - meta.wagersToday),
    dailyProfitCap,
    netProfitToday: meta.netProfitToday,
    profitHeadroom: Math.max(0, dailyProfitCap - meta.netProfitToday)
  };
}

function checkCanWager(gameState, rawBet) {
  const limits = getCasinoLimits(gameState);
  const meta = gameState.casinoMeta;
  const bet = Math.max(5, Math.min(limits.maxBet, Math.round(Number(rawBet) || 10)));

  if (Date.now() - (meta.lastSpinAt || 0) < SPIN_COOLDOWN_MS) {
    return { ok: false, reason: 'Easy there — table resets in a second!' };
  }
  if (limits.wagersLeft <= 0) {
    return { ok: false, reason: `Daily table limit reached (${limits.dailyWagerLimit}/${limits.dailyWagerLimit}) — come back tomorrow!` };
  }
  if (limits.profitHeadroom <= 0) {
    return { ok: false, reason: `Daily Casino net-win cap (+${limits.dailyProfitCap}c) reached! Prevents economy inflation.` };
  }
  if (gameState.coins < bet) {
    return { ok: false, reason: `Need ${bet} coins to place this wager.` };
  }
  return { ok: true, bet, limits };
}

function awardCappedPayout(gameState, bet, rawGrossPayout) {
  const limits = getCasinoLimits(gameState);
  const meta = gameState.casinoMeta;
  const rawNet = rawGrossPayout - bet;
  const cappedNet = rawNet > 0 ? Math.min(rawNet, limits.profitHeadroom) : rawNet;
  const finalGross = Math.max(0, bet + cappedNet);

  if (finalGross > 0) gameState.coins += finalGross;
  meta.netProfitToday += finalGross - bet;
  if (finalGross > bet) meta.totalWins += 1;
  return { finalGross, wasCapped: rawNet > limits.profitHeadroom };
}

function pickWeightedSymbol() {
  const total = SLOT_SYMBOLS.reduce((s, x) => s + x.weight, 0);
  let r = Math.random() * total;
  for (const sym of SLOT_SYMBOLS) {
    r -= sym.weight;
    if (r <= 0) return sym;
  }
  return SLOT_SYMBOLS[0];
}

// --- 1. STARLIGHT SLOTS ---
export function spinSlots(gameState, betAmount) {
  const cas = ensureCasinoState(gameState);
  if (cas.slots.spinning) return { ok: false, reason: 'Reels are already spinning!' };

  const gate = checkCanWager(gameState, betAmount);
  if (!gate.ok) return gate;

  gameState.coins -= gate.bet;
  gameState.casinoMeta.wagersToday += 1;
  gameState.casinoMeta.lastSpinAt = Date.now();

  cas.slots.bet = gate.bet;
  cas.slots.spinning = true;
  cas.slots.timer = 1.65;
  cas.slots.targetReels = [pickWeightedSymbol(), pickWeightedSymbol(), pickWeightedSymbol()];
  cas.slots.lastMsg = `Spinning for ${gate.bet}c...`;
  playGameSfx('slot-spin');
  return { ok: true };
}

// --- 2. ISLAND ROULETTE ---
export function spinRoulette(gameState, betType, betAmount) {
  const cas = ensureCasinoState(gameState);
  if (cas.roulette.spinning) return { ok: false, reason: 'Wheel is already spinning!' };

  const betDef = ROULETTE_BETS.find((b) => b.id === betType) || ROULETTE_BETS[0];
  const gate = checkCanWager(gameState, betAmount);
  if (!gate.ok) return gate;

  gameState.coins -= gate.bet;
  gameState.casinoMeta.wagersToday += 1;
  gameState.casinoMeta.lastSpinAt = Date.now();

  cas.roulette.bet = gate.bet;
  cas.roulette.betType = betDef.id;
  cas.roulette.resultNum = Math.floor(Math.random() * 19); // 0..18
  cas.roulette.spinning = true;
  cas.roulette.timer = 2.1;
  cas.roulette.lastMsg = `Ball rolling on ${betDef.label} (${gate.bet}c)...`;
  playGameSfx('roulette-tick');
  return { ok: true };
}

// --- 3. DERBY RACE WAGERING ---
export function buildDerbyLineup(gameState) {
  const entrants = [];
  const playerPets = (gameState.pets || []).slice(0, 2);

  for (const p of playerPets) {
    const eff = getEffectiveRaceStats(p);
    const rating = Math.max(14, Math.round((eff.speed + eff.stamina + eff.grit) * 0.6));
    entrants.push({
      id: p.id,
      name: `${p.dna.name} (Yours)`,
      dna: p.dna,
      equipped: p.equipped,
      rating,
      progress: 0,
      phase: 0
    });
  }

  for (const hr of HOUSE_RUNNERS) {
    if (entrants.length >= 3) break;
    entrants.push({
      id: hr.id,
      name: hr.name,
      dna: hr,
      equipped: null,
      rating: hr.rating + Math.floor(Math.random() * 6),
      progress: 0,
      phase: 0
    });
  }

  // Compute transparent fair odds from ratings (house edge ~5%, capped 1.5x..4.8x)
  const totalPower = entrants.reduce((s, e) => s + Math.pow(e.rating, 1.35), 0);
  for (const e of entrants) {
    const prob = Math.pow(e.rating, 1.35) / totalPower;
    e.odds = Number(Math.max(1.5, Math.min(4.8, (0.95 / prob))).toFixed(1));
  }
  return entrants;
}

export function refreshDerbyLineup(gameState) {
  const cas = ensureCasinoState(gameState);
  if (cas.derby.running) return false;
  cas.derby.lineup = buildDerbyLineup(gameState);
  cas.derby.pickedId = cas.derby.lineup[0]?.id || null;
  return true;
}

export function startDerbyWager(gameState, entrantId, betAmount) {
  const cas = ensureCasinoState(gameState);
  if (cas.derby.running) return { ok: false, reason: 'Derby heat is already running!' };

  const lineup = cas.derby.lineup?.length ? cas.derby.lineup : buildDerbyLineup(gameState);
  cas.derby.lineup = lineup;
  const pick = lineup.find((e) => e.id === entrantId) || lineup[0];
  if (!pick) return { ok: false, reason: 'No racers available.' };

  const gate = checkCanWager(gameState, betAmount);
  if (!gate.ok) return gate;

  gameState.coins -= gate.bet;
  gameState.casinoMeta.wagersToday += 1;
  gameState.casinoMeta.lastSpinAt = Date.now();

  for (const e of lineup) {
    e.progress = 0;
    e.phase = 0;
  }
  cas.derby.pickedId = pick.id;
  cas.derby.bet = gate.bet;
  cas.derby.running = true;
  cas.derby.elapsed = 0;
  cas.derby.lastMsg = `And they're off! Backed ${pick.name} (${pick.odds}×) for ${gate.bet}c!`;
  playGameSfx('cheer');
  return { ok: true };
}

export function tickCasino(dt, gameState) {
  const cas = gameState.activeCasino;
  if (!cas) return false;
  let resolved = false;

  // 1. Tick Slots
  if (cas.slots.spinning) {
    cas.slots.timer -= dt;
    const t = cas.slots.timer;
    const randIcon = () => SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)].icon;
    if (t > 1.05) cas.slots.reels[0] = randIcon();
    else cas.slots.reels[0] = cas.slots.targetReels[0].icon;

    if (t > 0.55) cas.slots.reels[1] = randIcon();
    else cas.slots.reels[1] = cas.slots.targetReels[1].icon;

    if (t > 0.05) cas.slots.reels[2] = randIcon();
    else cas.slots.reels[2] = cas.slots.targetReels[2].icon;

    if (t <= 0) {
      cas.slots.spinning = false;
      const [a, b, c] = cas.slots.targetReels;
      const bet = cas.slots.bet;
      let rawGross = 0;
      let extra = '';

      if (a.id === b.id && b.id === c.id) {
        rawGross = Math.round(bet * a.mult3);
        if (a.id === 'crown') {
          addItemToBackpack(gameState, 'starlight_ribbon', 1);
          extra = ' + 🎀 Starlight Ribbon!';
        }
        playGameSfx('jackpot');
      } else if (a.id === b.id || b.id === c.id || a.id === c.id) {
        rawGross = Math.round(bet * 1.25);
        playGameSfx('coin');
      } else {
        playUiCue('warning');
      }

      const { finalGross, wasCapped } = awardCappedPayout(gameState, bet, rawGross);
      if (finalGross > bet) {
        cas.slots.lastMsg = `🎉 ${a.icon}${b.icon}${c.icon} WON ${finalGross}c!${extra}${wasCapped ? ' (Daily cap reached)' : ''}`;
        pushMemory(gameState, `🎰 Hit ${a.icon}${b.icon}${c.icon} on Starlight Slots (+${finalGross - bet}c net)!`);
      } else if (finalGross > 0) {
        cas.slots.lastMsg = `Pair! Returned ${finalGross}c.`;
      } else {
        cas.slots.lastMsg = `${a.icon}${b.icon}${c.icon} — No match. Try again!`;
      }
      resolved = true;
    }
  }

  // 2. Tick Roulette
  if (cas.roulette.spinning) {
    cas.roulette.timer -= dt;
    const spinFactor = Math.max(0.15, cas.roulette.timer / 2.1);
    cas.roulette.wheelAngle += dt * 4.5 * spinFactor;
    cas.roulette.ballAngle -= dt * 8.5 * spinFactor;

    if (cas.roulette.timer <= 0) {
      cas.roulette.spinning = false;
      const n = cas.roulette.resultNum;
      const colorName = n === 0 ? '🟢 Green' : RED_NUMS.has(n) ? '🔴 Red' : '⚫ Black';
      const betDef = ROULETTE_BETS.find((b) => b.id === cas.roulette.betType) || ROULETTE_BETS[0];
      const won = betDef.check(n);
      const rawGross = won ? Math.round(cas.roulette.bet * betDef.payout) : 0;
      const { finalGross, wasCapped } = awardCappedPayout(gameState, cas.roulette.bet, rawGross);

      if (won) {
        playGameSfx(n === 0 ? 'jackpot' : 'coin');
        cas.roulette.lastMsg = `🎡 Landed on ${colorName} ${n}! Won ${finalGross}c!${wasCapped ? ' (Daily cap)' : ''}`;
        pushMemory(gameState, `🎡 Roulette landed ${n} (${betDef.label}) — won ${finalGross}c!`);
      } else {
        playUiCue('warning');
        cas.roulette.lastMsg = `🎡 Landed on ${colorName} ${n}. Better luck next spin!`;
      }
      resolved = true;
    }
  }

  // 3. Tick Derby Exhibition Wager Race
  if (cas.derby.running) {
    cas.derby.elapsed += dt;
    let winner = null;
    for (const e of cas.derby.lineup) {
      const surge = 0.72 + Math.random() * 0.55;
      const step = (0.14 + (e.rating / 180)) * surge * dt;
      e.progress = Math.min(1, e.progress + step);
      e.phase += dt * 16;
      if (e.progress >= 1 && !winner) winner = e;
    }

    if (winner) {
      cas.derby.running = false;
      const won = winner.id === cas.derby.pickedId;
      const rawGross = won ? Math.round(cas.derby.bet * winner.odds) : 0;
      const { finalGross, wasCapped } = awardCappedPayout(gameState, cas.derby.bet, rawGross);

      if (won) {
        playGameSfx('jackpot');
        cas.derby.lastMsg = `🏆 ${winner.name} WON! Ticket cashed for ${finalGross}c!${wasCapped ? ' (Daily cap)' : ''}`;
        pushMemory(gameState, `🏇 Won Derby Wager on ${winner.name} (+${finalGross - cas.derby.bet}c net)!`);
      } else {
        playUiCue('warning');
        cas.derby.lastMsg = `🏁 ${winner.name} took the win! Refresh paddock or try the next heat.`;
      }
      resolved = true;
    }
  }

  return resolved;
}

export function drawCasinoLounge(ctx, viewW, viewH, gameState, animTime, drawPetFn) {
  const INK = '#3a332c';
  const cas = ensureCasinoState(gameState);
  const limits = getCasinoLimits(gameState);
  const cx = viewW * 0.5;
  const cy = viewH * 0.44;

  // Plush burgundy & starlight velvet casino interior
  const bg = ctx.createLinearGradient(0, 0, 0, viewH);
  bg.addColorStop(0, limits.vipBuilt ? '#2b193d' : '#3a2232');
  bg.addColorStop(1, '#1d1624');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, viewW, viewH);

  // Warm chandelier glow
  const glow = ctx.createRadialGradient(cx, viewH * 0.14, 15, cx, viewH * 0.14, 340);
  glow.addColorStop(0, 'rgba(255, 214, 102, 0.32)');
  glow.addColorStop(1, 'rgba(255, 214, 102, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(cx, cy);

  if (cas.tab === 'slots') {
    // Storybook Gold-Trimmed Slot Machine Cabinet
    ctx.fillStyle = '#d62828';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(-195, -135, 390, 235, 24); ctx.fill(); ctx.stroke();

    // Marquee Header
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.roundRect(-150, -162, 300, 38, 12); ctx.fill();
    ctx.font = '900 18px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.fillText(limits.vipBuilt ? '★ VIP STARLIGHT SLOTS ★' : '🎰 STARLIGHT SLOTS', 0, -137);

    // 3 Reel Windows
    const reelXs = [-108, 0, 108];
    cas.slots.reels.forEach((sym, i) => {
      ctx.fillStyle = '#fffcf4';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.roundRect(reelXs[i] - 46, -86, 92, 118, 14); ctx.fill(); ctx.stroke();
      ctx.font = '50px sans-serif';
      const jitter = cas.slots.spinning ? Math.sin(animTime * 42 + i * 2) * 8 : 0;
      ctx.fillText(sym, reelXs[i], -12 + jitter);
    });

    // Side Lever
    const leverPull = cas.slots.spinning ? 35 : 0;
    ctx.strokeStyle = '#e5e5e5';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(196, -10); ctx.lineTo(226, -68 + leverPull); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(226, -68 + leverPull, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (cas.tab === 'roulette') {
    // Felt Table
    ctx.fillStyle = '#1b6b4c';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(0, 0, 260, 150, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Spinning 19-Pocket Wheel
    const r = 112;
    const step = (Math.PI * 2) / 19;
    ctx.save();
    ctx.rotate(cas.roulette.wheelAngle);
    for (let i = 0; i < 19; i++) {
      ctx.fillStyle = i === 0 ? '#2a9d8f' : RED_NUMS.has(i) ? '#d62828' : '#2b2d42';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, i * step, (i + 1) * step);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();

    // Wheel Center Brass Hub
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = '900 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.fillText(cas.roulette.spinning ? '?' : String(cas.roulette.resultNum), 0, 7);

    // Ivory Ball orbiting rim
    const ballR = cas.roulette.spinning ? 92 : 76;
    const bx = Math.cos(cas.roulette.ballAngle) * ballR;
    const by = Math.sin(cas.roulette.ballAngle) * ballR;
    ctx.fillStyle = '#fffcf4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, by, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    // Derby Tote Board & Live Mini-Track Screen
    ctx.fillStyle = '#24342d';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(-310, -145, 620, 250, 20); ctx.fill(); ctx.stroke();

    ctx.font = '900 16px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('🏇 LIVE DERBY TOTE SCREEN — BACK TRAINED PETS!', 0, -115);

    const startX = -245;
    const endX = 240;
    const laneYs = [-55, 8, 72];
    cas.derby.lineup.forEach((e, idx) => {
      const ly = laneYs[idx] || 0;
      ctx.fillStyle = '#c89b60';
      ctx.beginPath(); ctx.roundRect(startX - 18, ly - 20, endX - startX + 46, 42, 10); ctx.fill();

      const rx = startX + e.progress * (endX - startX);
      ctx.save();
      ctx.translate(rx, ly);
      ctx.scale(0.55, 0.55);
      drawPetFn(ctx, 0, 0, e.dna, e.phase, false, false, e.id === cas.derby.pickedId, e.equipped);
      ctx.restore();

      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fffcf4';
      ctx.fillText(`${e.name} (${e.odds}×)`, startX - 10, ly - 24);
    });
  }

  ctx.restore();
}