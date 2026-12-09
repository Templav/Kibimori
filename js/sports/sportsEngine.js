import { playUiClick, speak } from '../core/audio.js';
import { pushMemory } from '../core/state.js';
import { clampStat, randomPick } from '../core/utils.js';
import { addItemToBackpack } from '../economy/backpack.js';
import { ensureCommunity } from '../progression/community.js';
import { awardSkillXp } from '../progression/skills.js';

export const SPORT_DEFS = [
  { id: 'football', label: 'Mini Football', icon: '⚽', entryFee: 15, basePrize: 38, xp: 34, duration: 45, desc: 'Top-down 1v1 pitch! Dribble, kick & dash to score.' },
  { id: 'basketball', label: 'Basketball', icon: '🏀', entryFee: 15, basePrize: 40, xp: 36, duration: 45, desc: 'Jump, steal & sink arc shots into the rival hoop!' },
  { id: 'volleyball', label: 'Volleyball', icon: '🏐', entryFee: 15, basePrize: 40, xp: 36, duration: 50, desc: 'Bump & spike over the net! First to 5 points wins.' },
  { id: 'pool', label: '8-Ball Pool', icon: '🎱', entryFee: 20, basePrize: 52, xp: 42, duration: 90, desc: 'Sink all 5 stripes/solids then pot the 8-Ball before shots run out!' }
];

const RIVAL_PETS = [
  { name: 'Striker', color: '#4ea8de', accentColor: '#fff5e4', body: 'bean', ears: 'cat', eyes: 'star', mouth: 'smile', pattern: 'stripes', tail: 'puff', scaleX: 0.95, scaleY: 0.98 },
  { name: 'Bouncer', color: '#ff9f1c', accentColor: '#ffd166', body: 'chonk', ears: 'bunny', eyes: 'sparkle', mouth: 'open', pattern: 'belly', tail: 'none', scaleX: 1.02, scaleY: 0.96 },
  { name: 'Slick', color: '#9b5de5', accentColor: '#72efdd', body: 'pill', ears: 'horns', eyes: 'dot', mouth: 'cat', pattern: 'blush', tail: 'cat_tail', scaleX: 0.96, scaleY: 1.02 }
];

const CHALLENGE_COOLDOWN_SEC = 40;

export function ensureSportsAntiExploit(gameState) {
  if (!gameState.sportsMeta || typeof gameState.sportsMeta !== 'object') {
    gameState.sportsMeta = { lastChallengeAt: 0, dayTracked: 1, challengeWinsToday: 0 };
  }
  const curDay = gameState.clock?.day || 1;
  if (gameState.sportsMeta.dayTracked !== curDay) {
    gameState.sportsMeta.dayTracked = curDay;
    gameState.sportsMeta.challengeWinsToday = 0;
  }
  return gameState.sportsMeta;
}

export function getSportChallengeCooldownLeft(gameState) {
  const meta = ensureSportsAntiExploit(gameState);
  const elapsed = (Date.now() - (meta.lastChallengeAt || 0)) / 1000;
  return Math.max(0, Math.ceil(CHALLENGE_COOLDOWN_SEC - elapsed));
}

function buildPoolState() {
  const balls = [
    { id: 'cue', x: -170, y: 0, vx: 0, vy: 0, color: '#fffcf4', num: '', sunk: false, isCue: true }
  ];
  const colors = ['#e76f51', '#2a9d8f', '#f4d35e', '#4ea8de', '#9b5de5'];
  const coords = [
    [95, 0],
    [122, -16], [122, 16],
    [149, -32], [149, 32],
    [149, 0] // 8-ball in center-back
  ];
  coords.forEach(([x, y], i) => {
    const isEight = i === 5;
    balls.push({
      id: isEight ? 'eight' : `b_${i + 1}`,
      x,
      y,
      vx: 0,
      vy: 0,
      color: isEight ? '#2b2d42' : colors[i],
      num: isEight ? '8' : String(i + 1),
      sunk: false,
      isEight
    });
  });

  return {
    balls,
    aimAngle: 0,
    power: 0.65,
    shotsLeft: 10,
    sunkTargets: 0,
    moving: false,
    scratched: false
  };
}

export function startSportMatch(gameState, pet, { sportId = 'football', mode = 'practice' } = {}) {
  if (!pet) return { ok: false, reason: 'Select a pet first.' };
  if (gameState.activeSport?.status === 'PLAYING') return { ok: false, reason: 'A match is already active!' };
  if (pet.runtime.state === 'WORKING' || pet.runtime.state === 'RACING' || pet.runtime.state === 'SPARRING') {
    return { ok: false, reason: 'Finish current activity first.' };
  }

  const def = SPORT_DEFS.find((s) => s.id === sportId) || SPORT_DEFS[0];
  const meta = ensureSportsAntiExploit(gameState);

  if (mode === 'challenge') {
    const cd = getSportChallengeCooldownLeft(gameState);
    if (cd > 0) return { ok: false, reason: `Challenge cooldown (${cd}s) active to stop coin farming — play Practice!` };
    if (gameState.coins < def.entryFee) return { ok: false, reason: `Need ${def.entryFee} coins to enter ${def.label} Challenge.` };
    if (pet.stats.energy < 15) return { ok: false, reason: `${pet.dna.name} needs 15% Energy for a Challenge.` };
    gameState.coins -= def.entryFee;
    meta.lastChallengeAt = Date.now();
  }

  const rivalDna = randomPick(RIVAL_PETS);
  pet.runtime.state = 'PLAYING_SPORT';
  speak(pet, `${def.icon} Game on!`, 1.3);

  const base = {
    sportId: def.id,
    sportLabel: def.label,
    icon: def.icon,
    mode,
    petId: pet.id,
    status: 'PLAYING',
    timeLeft: def.duration,
    scoreP1: 0,
    scoreP2: 0,
    bannerText: `${def.icon} ${def.label.toUpperCase()} — GO!`,
    bannerTimer: 1.5,
    input: { up: false, down: false, left: false, right: false },
    p1: { x: -200, y: 0, vx: 0, vy: 0, facing: 1, onGround: true, dashCd: 0, dna: pet.dna, equipped: pet.equipped, name: pet.dna.name, phase: 0 },
    p2: { x: 200, y: 0, vx: 0, vy: 0, facing: -1, onGround: true, dashCd: 0, dna: rivalDna, equipped: null, name: rivalDna.name, phase: 0 },
    ball: { x: 0, y: sportId === 'football' ? 0 : -120, vx: 0, vy: 0, r: sportId === 'football' ? 14 : 16, owner: null },
    pool: sportId === 'pool' ? buildPoolState() : null,
    result: null
  };

  if (sportId === 'volleyball') {
    base.p1.y = 0;
    base.p2.y = 0;
    base.ball = { x: -160, y: -150, vx: 40, vy: 0, r: 16, lastTouch: 'p1' };
  }

  gameState.activeSport = base;
  return { ok: true, sport: base };
}

export function setSportMoveInput(gameState, patch) {
  const sp = gameState.activeSport;
  if (!sp || sp.status !== 'PLAYING') return;
  Object.assign(sp.input, patch);
}

export function triggerSportAction(gameState, action) {
  const sp = gameState.activeSport;
  if (!sp || sp.status !== 'PLAYING') return false;
  const p1 = sp.p1;
  const ball = sp.ball;

  if (sp.sportId === 'pool') {
    const pool = sp.pool;
    if (!pool || pool.moving || pool.shotsLeft <= 0) return false;
    if (action === 'light' || action === 'jump' || action === 'heavy') {
      const cue = pool.balls[0];
      const spd = 280 + pool.power * 620;
      cue.vx = Math.cos(pool.aimAngle) * spd;
      cue.vy = Math.sin(pool.aimAngle) * spd;
      pool.moving = true;
      pool.shotsLeft -= 1;
      playUiClick(520);
      return true;
    }
    return false;
  }

  if (sp.sportId === 'football') {
    if (action === 'light' || action === 'jump') {
      const d = Math.hypot(ball.x - p1.x, ball.y - p1.y);
      if (d < 68) {
        const ang = Math.atan2(ball.y - p1.y, ball.x - p1.x);
        ball.vx = Math.cos(ang) * 520 + p1.vx * 0.4;
        ball.vy = Math.sin(ang) * 520 + p1.vy * 0.4;
        playUiClick(640);
        return true;
      }
    }
    if (action === 'heavy' && p1.dashCd <= 0) {
      p1.vx += p1.facing * 360;
      p1.dashCd = 1.2;
      playUiClick(740);
      return true;
    }
    return false;
  }

  if (sp.sportId === 'basketball') {
    if (action === 'jump' && p1.onGround) {
      p1.vy = -480;
      p1.onGround = false;
      playUiClick(600);
      return true;
    }
    if (action === 'light') {
      if (ball.owner === 'p1' || Math.hypot(ball.x - p1.x, (ball.y) - (p1.y - 20)) < 70) {
        // Arc shot toward right hoop (x: 315, y: -135)
        ball.owner = null;
        const dx = 315 - p1.x;
        const flight = Math.max(0.55, Math.min(1.05, Math.abs(dx) / 380));
        ball.vx = dx / flight;
        ball.vy = (-135 - (p1.y - 26) - 0.5 * 820 * flight * flight) / flight;
        playUiClick(720);
        return true;
      }
    }
    if (action === 'heavy') {
      if (ball.owner === 'p2' && Math.hypot(sp.p2.x - p1.x, sp.p2.y - p1.y) < 85) {
        ball.owner = 'p1';
        sp.bannerText = '🏀 CLEAN STEAL!';
        sp.bannerTimer = 0.9;
        playUiClick(820);
        return true;
      }
    }
    return false;
  }

  if (sp.sportId === 'volleyball') {
    if (action === 'jump' && p1.onGround) {
      p1.vy = -470;
      p1.onGround = false;
      playUiClick(600);
      return true;
    }
    const d = Math.hypot(ball.x - p1.x, ball.y - (p1.y - 24));
    if (d < 85) {
      if (action === 'heavy') {
        // Fast downward spike over the net!
        ball.vx = 430;
        ball.vy = p1.y < -30 ? 90 : -360;
        sp.bannerText = '🏐 SPIKE!';
        sp.bannerTimer = 0.7;
        playUiClick(840);
      } else if (action === 'light') {
        ball.vx = 230;
        ball.vy = -470;
        playUiClick(640);
      }
      ball.lastTouch = 'p1';
      return true;
    }
    return false;
  }

  return false;
}

// Mouse aiming & click-to-shoot for 8-Ball Pool
export function handlePoolPointer(gameState, normX, normY, clicked = false) {
  const sp = gameState.activeSport;
  if (!sp || sp.status !== 'PLAYING' || sp.sportId !== 'pool' || !sp.pool || sp.pool.moving) return false;
  const cue = sp.pool.balls[0];
  const tableX = (normX - 0.5) * 680;
  const tableY = (normY - 0.52) * 420;
  sp.pool.aimAngle = Math.atan2(tableY - cue.y, tableX - cue.x);
  const dist = Math.hypot(tableX - cue.x, tableY - cue.y);
  sp.pool.power = Math.max(0.2, Math.min(1, dist / 240));
  if (clicked) {
    return triggerSportAction(gameState, 'light');
  }
  return false;
}

function finalizeSport(gameState, sp, playerWon, summaryText) {
  const def = SPORT_DEFS.find((s) => s.id === sp.sportId) || SPORT_DEFS[0];
  const pet = gameState.pets.find((p) => p.id === sp.petId);
  const com = ensureCommunity(gameState);
  const complexBonus = com.projects?.sports_complex?.completed ? 1.2 : 1.0;

  let payout = 0;
  let droppedItem = null;
  let xpGained = 0;

  if (sp.mode === 'practice') {
    xpGained = Math.round((playerWon ? 22 : 12) * complexBonus);
    awardSkillXp(gameState, 'sports', xpGained);
  } else {
    const meta = ensureSportsAntiExploit(gameState);
    if (playerWon) {
      const decay = Math.max(0.25, 1 - meta.challengeWinsToday * 0.25);
      payout = Math.round(def.basePrize * decay);
      meta.challengeWinsToday += 1;
      gameState.coins += payout;
      if (Math.random() < 0.35 * decay) {
        addItemToBackpack(gameState, 'starlight_ribbon', 1);
        droppedItem = '🎀 Starlight Ribbon';
      }
    }
    xpGained = Math.round((playerWon ? def.xp : Math.round(def.xp * 0.4)) * complexBonus);
    awardSkillXp(gameState, 'sports', xpGained);
  }

  if (pet) {
    pet.stats.energy = clampStat(pet.stats.energy - (sp.mode === 'challenge' ? 12 : 5));
    pet.stats.happiness = clampStat(pet.stats.happiness + (playerWon ? 12 : 5));
    pet.runtime.state = 'IDLE';
    pet.runtime.stateTimer = 3;
    speak(pet, playerWon ? `${def.icon} VICTORY!!` : `${def.icon} Fun match!`, playerWon ? 1.4 : 1.1);
  }

  pushMemory(
    gameState,
    `${def.icon} ${pet?.dna.name || 'Pet'} ${playerWon ? 'won' : 'played'} ${def.label} (${summaryText})${payout ? ` +${payout}c` : ''}.`
  );

  sp.status = 'FINISHED';
  sp.result = { playerWon, summaryText, payout, xpGained, droppedItem };
}

export function tickSportMatch(dt, gameState) {
  const sp = gameState.activeSport;
  if (!sp || sp.status !== 'PLAYING') return false;

  sp.timeLeft = Math.max(0, sp.timeLeft - dt);
  if (sp.bannerTimer > 0) sp.bannerTimer = Math.max(0, sp.bannerTimer - dt);

  const p1 = sp.p1;
  const p2 = sp.p2;
  const ball = sp.ball;
  if (p1.dashCd > 0) p1.dashCd = Math.max(0, p1.dashCd - dt);
  if (p2.dashCd > 0) p2.dashCd = Math.max(0, p2.dashCd - dt);

  // --- 1. MINI FOOTBALL ---
  if (sp.sportId === 'football') {
    const spd = 250;
    let ax = (sp.input.right ? 1 : 0) - (sp.input.left ? 1 : 0);
    let ay = (sp.input.down ? 1 : 0) - (sp.input.up ? 1 : 0);
    if (ax !== 0) p1.facing = ax > 0 ? 1 : -1;
    p1.vx = p1.vx * 0.8 + ax * spd * 0.25;
    p1.vy = p1.vy * 0.8 + ay * spd * 0.25;
    p1.x = Math.max(-340, Math.min(340, p1.x + p1.vx * dt));
    p1.y = Math.max(-165, Math.min(165, p1.y + p1.vy * dt));
    p1.phase += dt * (Math.hypot(p1.vx, p1.vy) > 25 ? 14 : 4);

    // Rival bot chases ball and aims left goal (-350, 0)
    const targetX = ball.x + 24;
    const targetY = ball.y;
    const bdx = targetX - p2.x;
    const bdy = targetY - p2.y;
    const bd = Math.hypot(bdx, bdy) || 1;
    p2.vx = (bdx / bd) * 185;
    p2.vy = (bdy / bd) * 185;
    p2.x = Math.max(-340, Math.min(340, p2.x + p2.vx * dt));
    p2.y = Math.max(-165, Math.min(165, p2.y + p2.vy * dt));
    p2.phase += dt * 11;

    // Pet-ball collisions
    for (const pl of [p1, p2]) {
      const dx = ball.x - pl.x;
      const dy = ball.y - pl.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0 && dist < 42) {
        ball.vx = (dx / dist) * 320 + pl.vx * 0.5;
        ball.vy = (dy / dist) * 320 + pl.vy * 0.5;
      }
    }

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.vx *= Math.pow(0.28, dt);
    ball.vy *= Math.pow(0.28, dt);

    if (Math.abs(ball.y) > 170) { ball.y = Math.sign(ball.y) * 170; ball.vy *= -0.82; }
    if (Math.abs(ball.x) > 350) {
      if (Math.abs(ball.y) < 62) {
        if (ball.x > 0) { sp.scoreP1 += 1; sp.bannerText = '⚽ GOAL!!'; }
        else { sp.scoreP2 += 1; sp.bannerText = '⚽ RIVAL SCORED!'; }
        sp.bannerTimer = 1.2;
        playUiClick(820);
        ball.x = 0; ball.y = 0; ball.vx = 0; ball.vy = 0;
        p1.x = -190; p1.y = 0; p2.x = 190; p2.y = 0;
      } else {
        ball.x = Math.sign(ball.x) * 350;
        ball.vx *= -0.82;
      }
    }

    if (sp.scoreP1 >= 5 || sp.scoreP2 >= 5 || sp.timeLeft <= 0) {
      finalizeSport(gameState, sp, sp.scoreP1 >= sp.scoreP2, `Final ${sp.scoreP1} - ${sp.scoreP2}`);
      return true;
    }
    return false;
  }

  // --- 2. BASKETBALL ---
  if (sp.sportId === 'basketball') {
    const move = (sp.input.right ? 1 : 0) - (sp.input.left ? 1 : 0);
    p1.vx = move * 260;
    if (move !== 0) p1.facing = move;

    // Rival AI
    const rTargetX = ball.owner === 'p2' ? -180 : ball.x;
    p2.vx = Math.sign(rTargetX - p2.x) * (Math.abs(rTargetX - p2.x) > 18 ? 195 : 0);
    if (ball.owner === 'p2' && p2.x < -80 && Math.random() < dt * 1.4) {
      ball.owner = null;
      const dx = -315 - p2.x;
      const flight = 0.85;
      ball.vx = dx / flight;
      ball.vy = (-135 - (p2.y - 26) - 0.5 * 820 * flight * flight) / flight;
    }

    for (const pl of [p1, p2]) {
      pl.vy += 1100 * dt;
      pl.x = Math.max(-330, Math.min(330, pl.x + pl.vx * dt));
      pl.y += pl.vy * dt;
      if (pl.y >= 0) { pl.y = 0; pl.vy = 0; pl.onGround = true; }
      pl.phase += dt * (Math.abs(pl.vx) > 20 ? 13 : 4);
    }

    if (ball.owner === 'p1') { ball.x = p1.x + p1.facing * 24; ball.y = p1.y - 24; ball.vx = 0; ball.vy = 0; }
    else if (ball.owner === 'p2') { ball.x = p2.x - 24; ball.y = p2.y - 24; ball.vx = 0; ball.vy = 0; }
    else {
      ball.vy += 820 * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      if (ball.y > 14) { ball.y = 14; ball.vy *= -0.72; ball.vx *= 0.86; }
      if (Math.abs(ball.x) > 350) { ball.x = Math.sign(ball.x) * 350; ball.vx *= -0.75; }

      // Hoop scoring checks (right hoop +315, left hoop -315, y = -135)
      if (ball.vy > 0 && Math.abs(ball.y - (-135)) < 22) {
        if (Math.abs(ball.x - 315) < 28) {
          sp.scoreP1 += 2;
          sp.bannerText = '🏀 SWISH! +2';
          sp.bannerTimer = 1.1;
          playUiClick(860);
          ball.owner = 'p2';
          p1.x = -160; p2.x = 180;
        } else if (Math.abs(ball.x - (-315)) < 28) {
          sp.scoreP2 += 2;
          sp.bannerText = '🏀 RIVAL BUCKET!';
          sp.bannerTimer = 1.1;
          ball.owner = 'p1';
          p1.x = -180; p2.x = 160;
        }
      }

      // Loose ball pickup
      if (Math.hypot(ball.x - p1.x, ball.y - (p1.y - 16)) < 46) ball.owner = 'p1';
      else if (Math.hypot(ball.x - p2.x, ball.y - (p2.y - 16)) < 46) ball.owner = 'p2';
    }

    if (sp.timeLeft <= 0) {
      finalizeSport(gameState, sp, sp.scoreP1 >= sp.scoreP2, `Final ${sp.scoreP1} - ${sp.scoreP2}`);
      return true;
    }
    return false;
  }

  // --- 3. VOLLEYBALL ---
  if (sp.sportId === 'volleyball') {
    const move = (sp.input.right ? 1 : 0) - (sp.input.left ? 1 : 0);
    p1.vx = move * 265;
    p1.vy += 1120 * dt;
    p1.x = Math.max(-330, Math.min(-28, p1.x + p1.vx * dt));
    p1.y += p1.vy * dt;
    if (p1.y >= 0) { p1.y = 0; p1.vy = 0; p1.onGround = true; }
    p1.phase += dt * (Math.abs(p1.vx) > 20 ? 13 : 4);

    // Rival tracks ball on right side of net
    const aiTarget = ball.x > 0 ? ball.x + 12 : 170;
    p2.vx = Math.sign(aiTarget - p2.x) * (Math.abs(aiTarget - p2.x) > 14 ? 210 : 0);
    p2.vy += 1120 * dt;
    p2.x = Math.max(28, Math.min(330, p2.x + p2.vx * dt));
    p2.y += p2.vy * dt;
    if (p2.y >= 0) { p2.y = 0; p2.vy = 0; p2.onGround = true; }
    p2.phase += dt * 10;

    ball.vy += 640 * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (Math.abs(ball.x) > 350) { ball.x = Math.sign(ball.x) * 350; ball.vx *= -0.85; }
    if (ball.y < -250) { ball.y = -250; ball.vy *= -0.7; }

    // Center Net collision (x = 0, y from -100 to 24)
    if (Math.abs(ball.x) < 16 && ball.y > -100) {
      ball.x = Math.sign(ball.x || 1) * 16;
      ball.vx *= -0.78;
    }

    // Auto-bump off pet heads
    for (const [pl, side] of [[p1, 1], [p2, -1]]) {
      const d = Math.hypot(ball.x - pl.x, ball.y - (pl.y - 24));
      if (d < 48 && ball.vy > -40) {
        ball.vy = -440;
        ball.vx = side * (170 + Math.random() * 110);
        playUiClick(620);
      }
    }

    // Ground point check
    if (ball.y >= 16) {
      if (ball.x > 0) { sp.scoreP1 += 1; sp.bannerText = '🏐 POINT YOU!'; }
      else { sp.scoreP2 += 1; sp.bannerText = '🏐 POINT RIVAL!'; }
      sp.bannerTimer = 1.0;
      playUiClick(780);
      ball.x = ball.x > 0 ? -160 : 160;
      ball.y = -165;
      ball.vx = 0;
      ball.vy = 0;
    }

    if (sp.scoreP1 >= 5 || sp.scoreP2 >= 5 || sp.timeLeft <= 0) {
      finalizeSport(gameState, sp, sp.scoreP1 >= sp.scoreP2, `Sets ${sp.scoreP1} - ${sp.scoreP2}`);
      return true;
    }
    return false;
  }

  // --- 4. 8-BALL POOL ---
  if (sp.sportId === 'pool' && sp.pool) {
    const pool = sp.pool;
    if (!pool.moving) {
      if (sp.input.left) pool.aimAngle -= dt * 1.9;
      if (sp.input.right) pool.aimAngle += dt * 1.9;
      if (sp.input.up) pool.power = Math.min(1, pool.power + dt * 0.7);
      if (sp.input.down) pool.power = Math.max(0.18, pool.power - dt * 0.7);
      if (sp.timeLeft <= 0) {
        finalizeSport(gameState, sp, false, 'Time up on the table');
        return true;
      }
      return false;
    }

    const pockets = [[-305, -145], [0, -150], [305, -145], [-305, 145], [0, 150], [305, 145]];
    const active = pool.balls.filter((b) => !b.sunk);

    // Step ball positions & cushion bounces
    for (const b of active) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= Math.pow(0.32, dt);
      b.vy *= Math.pow(0.32, dt);
      if (Math.hypot(b.vx, b.vy) < 8) { b.vx = 0; b.vy = 0; }

      if (Math.abs(b.x) > 304) { b.x = Math.sign(b.x) * 304; b.vx *= -0.84; }
      if (Math.abs(b.y) > 144) { b.y = Math.sign(b.y) * 144; b.vy *= -0.84; }

      for (const [px, py] of pockets) {
        if (Math.hypot(b.x - px, b.y - py) < 24) {
          playUiClick(780);
          if (b.isCue) {
            b.x = -170; b.y = 0; b.vx = 0; b.vy = 0;
            pool.scratched = true;
            sp.bannerText = '🎱 SCRATCH! Cue Reset';
            sp.bannerTimer = 1.0;
          } else {
            b.sunk = true;
            b.vx = 0; b.vy = 0;
            if (b.isEight) {
              const allTargetsCleared = pool.sunkTargets >= 5;
              finalizeSport(gameState, sp, allTargetsCleared, allTargetsCleared ? 'Clean 8-Ball Clear!' : '8-Ball potted early!');
              return true;
            }
            pool.sunkTargets += 1;
            sp.scoreP1 = pool.sunkTargets;
            sp.bannerText = `🎱 POCKETED #${b.num}! (${pool.sunkTargets}/5)`;
            sp.bannerTimer = 1.0;
          }
          break;
        }
      }
    }

    // Elastic ball-to-ball collisions
    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        const a = active[i];
        const b = active[j];
        if (a.sunk || b.sunk) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < 24) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = 24 - dist;
          a.x -= nx * overlap * 0.5; a.y -= ny * overlap * 0.5;
          b.x += nx * overlap * 0.5; b.y += ny * overlap * 0.5;
          const dvx = a.vx - b.vx;
          const dvy = a.vy - b.vy;
          const dot = dvx * nx + dvy * ny;
          if (dot > 0) {
            a.vx -= dot * nx * 0.94; a.vy -= dot * ny * 0.94;
            b.vx += dot * nx * 0.94; b.vy += dot * ny * 0.94;
          }
        }
      }
    }

    const stillMoving = active.some((b) => !b.sunk && (b.vx !== 0 || b.vy !== 0));
    if (!stillMoving) {
      pool.moving = false;
      if (pool.shotsLeft <= 0) {
        finalizeSport(gameState, sp, false, `Out of shots (${pool.sunkTargets}/5 potted)`);
        return true;
      }
    }
  }

  return false;
}

export function clearSportMatch(gameState) {
  if (gameState.activeSport) {
    const pet = gameState.pets.find((p) => p.id === gameState.activeSport.petId);
    if (pet && pet.runtime.state === 'PLAYING_SPORT') pet.runtime.state = 'IDLE';
    gameState.activeSport = null;
    return true;
  }
  return false;
}

export function drawSportsComplex(ctx, viewW, viewH, gameState, animTime, drawPetFn) {
  const INK = '#3a332c';
  const sp = gameState.activeSport;
  const cx = viewW * 0.5;
  const cy = viewH * 0.52;
  const scale = Math.min(1, (viewW - 48) / 800);

  // Stadium backdrop
  ctx.fillStyle = '#d7ecd9';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  if (!sp) {
    // Sports Complex Courtyard Lobby
    ctx.fillStyle = '#52b788';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-360, -180, 720, 360, 28); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -180); ctx.lineTo(0, 180); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.stroke();

    const pet = gameState.pets.find((p) => p.id === gameState.selectedId) || gameState.pets[0];
    if (pet) drawPetFn(ctx, Math.sin(animTime * 2) * 40, 10, pet.dna, animTime * 7, false, false, true, pet.equipped);

    ctx.font = '800 20px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fffcf4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.strokeText('⚽ Kibimori Sports Complex — Pick a Sport Below!', 0, -130);
    ctx.fillText('⚽ Kibimori Sports Complex — Pick a Sport Below!', 0, -130);
    ctx.restore();
    return;
  }

  // --- DRAW FOOTBALL ---
  if (sp.sportId === 'football') {
    ctx.fillStyle = '#52b788';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-360, -185, 720, 370, 18); ctx.fill(); ctx.stroke();

    // Pitch stripes & markings
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -185); ctx.lineTo(0, 185); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 55, 0, Math.PI * 2); ctx.stroke();

    // Goals
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(-376, -62, 18, 124); ctx.strokeRect(-376, -62, 18, 124);
    ctx.fillRect(358, -62, 18, 124); ctx.strokeRect(358, -62, 18, 124);

    drawPetFn(ctx, sp.p1.x, sp.p1.y, sp.p1.dna, sp.p1.phase, false, false, true, sp.p1.equipped);
    drawPetFn(ctx, sp.p2.x, sp.p2.y, sp.p2.dna, sp.p2.phase, false, false, false, null);

    // Football
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(sp.ball.x, sp.ball.y, sp.ball.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(sp.ball.x, sp.ball.y, 5, 0, Math.PI * 2); ctx.fill();
  }

  // --- DRAW BASKETBALL ---
  if (sp.sportId === 'basketball') {
    ctx.fillStyle = '#e6c28b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-360, -210, 720, 290, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c89b60';
    ctx.fillRect(-358, 22, 716, 56);

    // Left & Right Hoops
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#fffcf4';
      ctx.fillRect(dir * 342 - 4, -175, 8, 56); ctx.strokeRect(dir * 342 - 4, -175, 8, 56);
      ctx.strokeStyle = '#e76f51';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(dir * 340, -135); ctx.lineTo(dir * 292, -135); ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
    }

    drawPetFn(ctx, sp.p1.x, sp.p1.y - 10, sp.p1.dna, sp.p1.phase, false, false, true, sp.p1.equipped);
    drawPetFn(ctx, sp.p2.x, sp.p2.y - 10, sp.p2.dna, sp.p2.phase, false, false, false, null);

    ctx.fillStyle = '#f77f00';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(sp.ball.x, sp.ball.y, sp.ball.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // --- DRAW VOLLEYBALL ---
  if (sp.sportId === 'volleyball') {
    ctx.fillStyle = '#bde0fe';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-360, -220, 720, 300, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f5e4be';
    ctx.fillRect(-358, 18, 716, 60);

    // Center Net
    ctx.fillStyle = '#fffcf4';
    ctx.fillRect(-6, -100, 12, 122); ctx.strokeRect(-6, -100, 12, 122);

    drawPetFn(ctx, sp.p1.x, sp.p1.y - 10, sp.p1.dna, sp.p1.phase, false, false, true, sp.p1.equipped);
    drawPetFn(ctx, sp.p2.x, sp.p2.y - 10, sp.p2.dna, sp.p2.phase, false, false, false, null);

    ctx.fillStyle = '#fffcf4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(sp.ball.x, sp.ball.y, sp.ball.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // --- DRAW 8-BALL POOL ---
  if (sp.sportId === 'pool' && sp.pool) {
    const pool = sp.pool;
    // Wooden rails
    ctx.fillStyle = '#6f4e37';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-340, -180, 680, 360, 22); ctx.fill(); ctx.stroke();

    // Felt surface
    ctx.fillStyle = '#1b6b4c';
    ctx.beginPath(); ctx.roundRect(-314, -154, 628, 308, 12); ctx.fill();

    // 6 Pockets
    ctx.fillStyle = '#1a1d24';
    for (const [px, py] of [[-305, -145], [0, -150], [305, -145], [-305, 145], [0, 150], [305, 145]]) {
      ctx.beginPath(); ctx.arc(px, py, 20, 0, Math.PI * 2); ctx.fill();
    }

    // Aiming line & cue stick
    const cue = pool.balls[0];
    if (!pool.moving && !cue.sunk) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 252, 244, 0.55)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cue.x, cue.y);
      ctx.lineTo(cue.x + Math.cos(pool.aimAngle) * 190, cue.y + Math.sin(pool.aimAngle) * 190);
      ctx.stroke();
      ctx.setLineDash([]);

      // Cue stick behind cue ball
      const pull = 18 + pool.power * 44;
      ctx.strokeStyle = '#e9c46a';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cue.x - Math.cos(pool.aimAngle) * pull, cue.y - Math.sin(pool.aimAngle) * pull);
      ctx.lineTo(cue.x - Math.cos(pool.aimAngle) * (pull + 115), cue.y - Math.sin(pool.aimAngle) * (pull + 115));
      ctx.stroke();
      ctx.restore();
    }

    // Draw Balls
    for (const b of pool.balls) {
      if (b.sunk) continue;
      ctx.fillStyle = b.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(b.x, b.y, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (b.num) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.num, b.x, b.y + 3.5);
      }
    }
  }

  if (sp.bannerTimer > 0 && sp.bannerText) {
    ctx.font = '900 22px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fffcf4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.strokeText(sp.bannerText, 0, -190);
    ctx.fillText(sp.bannerText, 0, -190);
  }

  ctx.restore();
}