import { playUiClick, speak } from '../core/audio.js';
import { pushMemory } from '../core/state.js';
import { clampStat, randomPick } from '../core/utils.js';
import { addItemToBackpack } from '../economy/backpack.js';
import { ensureCommunity } from '../progression/community.js';
import { awardSkillXp } from '../progression/skills.js';
import { ensureSportsAntiExploit, getSportChallengeCooldownLeft } from './sportsEngine.js';

const COURSE_LENGTH = 2100;
const LANE_HALF_H = 145;
const CHALLENGE_FEE = 20;
const BASE_PRIZE = 55;

const BOT_RUNNERS = [
  { name: 'Tumble', color: '#ff758f', accentColor: '#fff5e4', body: 'chonk', ears: 'bunny', eyes: 'derp', mouth: 'open', pattern: 'blush', tail: 'puff', scaleX: 1, scaleY: 1 },
  { name: 'Zippy', color: '#72efdd', accentColor: '#ffd166', body: 'star', ears: 'antenna', eyes: 'star', mouth: 'smile', pattern: 'none', tail: 'wings', scaleX: 0.95, scaleY: 0.95 }
];

function buildCourseObstacles() {
  return {
    slimeZones: [
      { x: 320, y: -120, w: 160, h: 110 },
      { x: 960, y: 10, w: 170, h: 120 },
      { x: 1560, y: -110, w: 180, h: 110 }
    ],
    disappearingTiles: [
      { x: 560, y: -115, w: 110, h: 100, offset: 0 },
      { x: 560, y: 15, w: 110, h: 100, offset: 2.1 },
      { x: 1260, y: -115, w: 120, h: 105, offset: 1.0 },
      { x: 1260, y: 15, w: 120, h: 105, offset: 3.1 }
    ],
    bumpers: [
      { x: 820, baseY: 0, amp: 105, speed: 2.3, r: 28, phase: 0 },
      { x: 1140, baseY: 0, amp: 110, speed: 2.8, r: 28, phase: 2.0 },
      { x: 1460, baseY: 0, amp: 105, speed: 3.1, r: 30, phase: 1.1 },
      { x: 1820, baseY: 0, amp: 115, speed: 3.4, r: 32, phase: 3.1 }
    ],
    bouncePads: [
      { x: 260, y: 75, r: 24 },
      { x: 900, y: -75, r: 24 },
      { x: 1680, y: 65, r: 26 }
    ]
  };
}

export function startObstacleCourse(gameState, pet, { mode = 'practice' } = {}) {
  if (!pet) return { ok: false, reason: 'Select a pet first.' };
  if (gameState.activeCourse?.status === 'RUNNING') return { ok: false, reason: 'Course run already active!' };
  if (pet.runtime.state === 'WORKING' || pet.runtime.state === 'RACING' || pet.runtime.state === 'SPARRING') {
    return { ok: false, reason: 'Finish current activity first.' };
  }

  const meta = ensureSportsAntiExploit(gameState);
  if (mode === 'challenge') {
    const cd = getSportChallengeCooldownLeft(gameState);
    if (cd > 0) return { ok: false, reason: `Challenge cooldown (${cd}s) active — try Practice Run!` };
    if (gameState.coins < CHALLENGE_FEE) return { ok: false, reason: `Need ${CHALLENGE_FEE} coins to enter Crown Gauntlet Challenge.` };
    if (pet.stats.energy < 15) return { ok: false, reason: `${pet.dna.name} needs 15% Energy.` };
    gameState.coins -= CHALLENGE_FEE;
    meta.lastChallengeAt = Date.now();
  }

  pet.runtime.state = 'OBSTACLE_RUN';
  speak(pet, 'Crown Gauntlet time! 👑', 1.35);

  const mkRunner = (id, isPlayer, name, dna, equipped, startY) => ({
    id,
    isPlayer,
    name,
    dna,
    equipped,
    x: 60,
    y: startY,
    z: 0, // Jump height
    vz: 0,
    vx: 0,
    vy: 0,
    diveCd: 0,
    stun: 0,
    checkpointX: 60,
    finishedAt: null,
    phase: 0
  });

  const runners = [
    mkRunner(pet.id, true, pet.dna.name, pet.dna, pet.equipped, 0),
    mkRunner('bot_c1', false, BOT_RUNNERS[0].name, BOT_RUNNERS[0], null, -68),
    mkRunner('bot_c2', false, BOT_RUNNERS[1].name, BOT_RUNNERS[1], null, 68)
  ];

  gameState.activeCourse = {
    mode,
    petId: pet.id,
    status: 'RUNNING',
    elapsed: 0,
    timeLeft: 65,
    obstacles: buildCourseObstacles(),
    runners,
    input: { up: false, down: false, left: false, right: false },
    bannerText: '👑 REACH THE FINISH CROWN!',
    bannerTimer: 1.6,
    result: null
  };

  return { ok: true, course: gameState.activeCourse };
}

export function setCourseMoveInput(gameState, patch) {
  const c = gameState.activeCourse;
  if (!c || c.status !== 'RUNNING') return;
  Object.assign(c.input, patch);
}

export function triggerCourseAction(gameState, action) {
  const c = gameState.activeCourse;
  if (!c || c.status !== 'RUNNING') return false;
  const p = c.runners[0];
  if (p.stun > 0) return false;

  if (action === 'jump' && p.z <= 1) {
    p.vz = 420;
    playUiClick(640);
    return true;
  }
  if ((action === 'dive' || action === 'heavy' || action === 'light') && p.diveCd <= 0) {
    p.vx += 340;
    if (p.z <= 1) p.vz = 260;
    p.diveCd = 1.4;
    playUiClick(780);
    return true;
  }
  return false;
}

function isTileGone(tile, elapsed) {
  const cycle = (elapsed + tile.offset) % 4.2;
  return cycle > 2.8;
}

function isTileWarning(tile, elapsed) {
  const cycle = (elapsed + tile.offset) % 4.2;
  return cycle > 2.1 && cycle <= 2.8;
}

function finalizeCourse(gameState, c, place) {
  const pet = gameState.pets.find((p) => p.id === c.petId);
  const com = ensureCommunity(gameState);
  const bonus = com.projects?.sports_complex?.completed ? 1.2 : 1.0;

  let payout = 0;
  let droppedItem = null;
  let xpGained = 0;

  if (c.mode === 'practice') {
    xpGained = Math.round((place === 1 ? 26 : 14) * bonus);
    awardSkillXp(gameState, 'sports', xpGained);
  } else {
    const meta = ensureSportsAntiExploit(gameState);
    if (place === 1) {
      const decay = Math.max(0.25, 1 - meta.challengeWinsToday * 0.25);
      payout = Math.round(BASE_PRIZE * decay);
      meta.challengeWinsToday += 1;
      gameState.coins += payout;
      if (Math.random() < 0.45 * decay) {
        addItemToBackpack(gameState, 'grand_prix_cup', 1);
        droppedItem = '🏆 Grand Derby Cup';
      }
    } else if (place === 2) {
      payout = 12;
      gameState.coins += payout;
    }
    xpGained = Math.round((place === 1 ? 48 : 22) * bonus);
    awardSkillXp(gameState, 'sports', xpGained);
  }

  if (pet) {
    pet.stats.energy = clampStat(pet.stats.energy - (c.mode === 'challenge' ? 14 : 6));
    pet.stats.happiness = clampStat(pet.stats.happiness + (place === 1 ? 14 : 6));
    pet.runtime.state = 'IDLE';
    pet.runtime.stateTimer = 3;
    speak(pet, place === 1 ? 'CROWN IS OURS!! 👑' : `Finished #${place}! 🏃`, place === 1 ? 1.45 : 1.15);
  }

  pushMemory(
    gameState,
    `🏃 ${pet?.dna.name || 'Pet'} placed #${place} in Crown Gauntlet${payout ? ` (+${payout}c)` : ''}!`
  );

  c.status = 'FINISHED';
  c.result = { place, payout, xpGained, droppedItem };
}

export function tickObstacleCourse(dt, gameState) {
  const c = gameState.activeCourse;
  if (!c || c.status !== 'RUNNING') return false;

  c.elapsed += dt;
  c.timeLeft = Math.max(0, c.timeLeft - dt);
  if (c.bannerTimer > 0) c.bannerTimer = Math.max(0, c.bannerTimer - dt);

  const obs = c.obstacles;

  for (const r of c.runners) {
    if (r.finishedAt !== null) continue;
    if (r.diveCd > 0) r.diveCd = Math.max(0, r.diveCd - dt);
    if (r.stun > 0) r.stun = Math.max(0, r.stun - dt);

    // Check slime slowdown
    let inSlime = false;
    if (r.z < 8) {
      for (const s of obs.slimeZones) {
        if (r.x >= s.x && r.x <= s.x + s.w && r.y >= s.y && r.y <= s.y + s.h) {
          inSlime = true;
          break;
        }
      }
    }
    const moveSpd = inSlime ? 105 : 225;

    if (r.isPlayer) {
      if (r.stun <= 0) {
        const ax = (c.input.right ? 1 : 0) - (c.input.left ? 1 : 0);
        const ay = (c.input.down ? 1 : 0) - (c.input.up ? 1 : 0);
        r.vx = r.vx * 0.78 + ax * moveSpd * 0.28;
        r.vy = r.vy * 0.78 + ay * moveSpd * 0.28;
      } else {
        r.vx *= 0.9;
        r.vy *= 0.9;
      }
    } else if (r.stun <= 0) {
      // Bot AI navigates rightward, hops slime, dodges bumpers
      let steerY = Math.sin(c.elapsed * 1.4 + (r.id === 'bot_c1' ? 0 : 2.3)) * 85;
      for (const b of obs.bumpers) {
        if (b.x > r.x - 10 && b.x - r.x < 130) {
          const by = b.baseY + Math.sin(c.elapsed * b.speed + b.phase) * b.amp;
          if (Math.abs(r.y - by) < 55) steerY = r.y > by ? 160 : -160;
        }
      }
      r.vx = r.vx * 0.85 + (moveSpd * 0.86) * 0.15;
      r.vy = r.vy * 0.85 + steerY * 0.15;
      if (inSlime && r.z <= 1 && Math.random() < dt * 2.5) r.vz = 400;
    }

    // Jump Z physics
    r.vz -= 1150 * dt;
    r.z += r.vz * dt;
    if (r.z < 0) { r.z = 0; r.vz = 0; }

    r.x = Math.max(30, r.x + r.vx * dt);
    r.y = Math.max(-LANE_HALF_H, Math.min(LANE_HALF_H, r.y + r.vy * dt));
    r.phase += dt * (Math.hypot(r.vx, r.vy) > 30 ? 15 : 4);

    // Checkpoints every 550px
    if (r.x > r.checkpointX + 520) r.checkpointX = r.x - 60;

    // Bounce pads
    if (r.z < 12) {
      for (const pad of obs.bouncePads) {
        if (Math.hypot(r.x - pad.x, r.y - pad.y) < pad.r + 18) {
          r.vx = 430;
          r.vz = 460;
          if (r.isPlayer) playUiClick(840);
        }
      }
    }

    // Disappearing tile fall check
    if (r.z < 6) {
      for (const tile of obs.disappearingTiles) {
        if (isTileGone(tile, c.elapsed) && r.x > tile.x + 8 && r.x < tile.x + tile.w - 8 && r.y > tile.y + 8 && r.y < tile.y + tile.h - 8) {
          r.x = Math.max(40, tile.x - 48);
          r.vx = -60;
          r.stun = 0.45;
          if (r.isPlayer) {
            c.bannerText = '💦 SLIPPED! Back to ledge!';
            c.bannerTimer = 0.9;
            playUiClick(280);
          }
        }
      }
    }

    // Swinging Bumper knockback
    if (r.z < 36) {
      for (const b of obs.bumpers) {
        const by = b.baseY + Math.sin(c.elapsed * b.speed + b.phase) * b.amp;
        if (Math.hypot(r.x - b.x, r.y - by) < b.r + 22) {
          r.vx = -290;
          r.vy = (r.y >= by ? 1 : -1) * 180;
          r.vz = 240;
          r.stun = 0.45;
          if (r.isPlayer) {
            c.bannerText = '💥 BONKED BY BUMPER!';
            c.bannerTimer = 0.8;
            playUiClick(300);
          }
        }
      }
    }

    if (r.x >= COURSE_LENGTH) {
      r.finishedAt = c.elapsed;
    }
  }

  const player = c.runners[0];
  if (player.finishedAt !== null || c.timeLeft <= 0) {
    const standings = [...c.runners].sort((a, b) => {
      if (a.finishedAt !== null && b.finishedAt !== null) return a.finishedAt - b.finishedAt;
      if (a.finishedAt !== null) return -1;
      if (b.finishedAt !== null) return 1;
      return b.x - a.x;
    });
    const place = standings.findIndex((r) => r.isPlayer) + 1;
    finalizeCourse(gameState, c, place);
    return true;
  }

  return false;
}

export function clearObstacleCourse(gameState) {
  if (gameState.activeCourse) {
    const pet = gameState.pets.find((p) => p.id === gameState.activeCourse.petId);
    if (pet && pet.runtime.state === 'OBSTACLE_RUN') pet.runtime.state = 'IDLE';
    gameState.activeCourse = null;
    return true;
  }
  return false;
}

export function drawObstacleCourse(ctx, viewW, viewH, gameState, animTime, drawPetFn) {
  const INK = '#3a332c';
  const c = gameState.activeCourse;
  const cy = viewH * 0.5;

  // Bright Fall Guys-style pastel sky
  const sky = ctx.createLinearGradient(0, 0, 0, viewH);
  sky.addColorStop(0, '#90e0ef');
  sky.addColorStop(1, '#caf0f8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, viewW, viewH);

  const camX = c ? Math.max(0, Math.min(COURSE_LENGTH - viewW * 0.65, c.runners[0].x - viewW * 0.32)) : 0;

  ctx.save();
  ctx.translate(-camX, cy);

  // Main Pastel Track Deck
  ctx.fillStyle = '#fff5e4';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(0, -LANE_HALF_H - 16, COURSE_LENGTH + 140, (LANE_HALF_H + 16) * 2, 24); ctx.fill(); ctx.stroke();

  // Checkered Finish Zone + Crown
  ctx.fillStyle = '#f4d35e';
  ctx.fillRect(COURSE_LENGTH, -LANE_HALF_H - 12, 110, (LANE_HALF_H + 12) * 2);
  ctx.font = '38px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('👑', COURSE_LENGTH + 55, 14);

  const obs = c ? c.obstacles : buildCourseObstacles();
  const elapsed = c ? c.elapsed : animTime;

  // Slime zones
  for (const s of obs.slimeZones) {
    ctx.fillStyle = 'rgba(241, 91, 181, 0.45)';
    ctx.strokeStyle = '#f15bb5';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(s.x, s.y, s.w, s.h, 16); ctx.fill(); ctx.stroke();
  }

  // Disappearing Tiles
  for (const tile of obs.disappearingTiles) {
    const gone = isTileGone(tile, elapsed);
    const warn = isTileWarning(tile, elapsed);
    if (gone) {
      ctx.fillStyle = '#2b3a55';
      ctx.beginPath(); ctx.roundRect(tile.x, tile.y, tile.w, tile.h, 12); ctx.fill();
    } else {
      ctx.fillStyle = warn ? '#ffd166' : '#a8dadc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(tile.x, tile.y, tile.w, tile.h, 12); ctx.fill(); ctx.stroke();
    }
  }

  // Bounce Pads
  for (const pad of obs.bouncePads) {
    ctx.fillStyle = '#52b788';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(pad.x, pad.y, pad.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('»', pad.x, pad.y + 5);
  }

  // Swinging Bumpers
  for (const b of obs.bumpers) {
    const by = b.baseY + Math.sin(elapsed * b.speed + b.phase) * b.amp;
    ctx.fillStyle = '#e76f51';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(b.x, by, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(b.x, by, b.r * 0.42, 0, Math.PI * 2); ctx.fill();
  }

  // Draw Runners sorted by Y
  if (c) {
    const sorted = [...c.runners].sort((a, b) => a.y - b.y);
    for (const r of sorted) {
      // Ground shadow under airborne runner
      if (r.z > 2) {
        ctx.fillStyle = 'rgba(58,51,44,0.22)';
        ctx.beginPath(); ctx.ellipse(r.x, r.y + 28, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
      }
      drawPetFn(ctx, r.x, r.y - r.z * 0.45, r.dna, r.phase, r.stun > 0, false, r.isPlayer, r.equipped);
    }
  } else {
    const pet = gameState.pets.find((p) => p.id === gameState.selectedId) || gameState.pets[0];
    if (pet) drawPetFn(ctx, 130, 0, pet.dna, animTime * 7, false, false, true, pet.equipped);
  }

  ctx.restore();

  if (c?.bannerTimer > 0 && c.bannerText) {
    ctx.font = '900 22px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fffcf4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.strokeText(c.bannerText, viewW * 0.5, viewH * 0.2);
    ctx.fillText(c.bannerText, viewW * 0.5, viewH * 0.2);
  }
}