import { playUiClick, speak } from '../core/audio.js';
import { pushMemory } from '../core/state.js';
import { clampStat, randomPick } from '../core/utils.js';
import { addItemToBackpack } from '../economy/backpack.js';
import { ensureCommunity } from '../progression/community.js';
import { awardSkillXp, ensureSkills } from '../progression/skills.js';
import { ensurePetCombat, getAbilityById, getUltimateById } from './abilities.js';

export const BOT_DIFFICULTIES = [
  { id: 'chill', label: 'Spar Bot (Chill)', aiAggro: 0.45, parryChance: 0.08, entryFee: 15, basePrize: 36, xp: 34 },
  { id: 'rival', label: 'Dojo Rival', aiAggro: 0.72, parryChance: 0.18, entryFee: 25, basePrize: 62, xp: 48 },
  { id: 'champ', label: 'Ring Champ', aiAggro: 0.92, parryChance: 0.3, entryFee: 40, basePrize: 105, xp: 68 }
];

const BOT_PRESETS = [
  { name: 'Bongo', color: '#ff9f1c', accentColor: '#fff5e4', body: 'chonk', ears: 'bear', eyes: 'angry', mouth: 'fang', pattern: 'belly', tail: 'puff', scaleX: 1.05, scaleY: 1.0 },
  { name: 'Kuro', color: '#6c757d', accentColor: '#ffd166', body: 'pill', ears: 'cat', eyes: 'star', mouth: 'cat', pattern: 'stripes', tail: 'cat_tail', scaleX: 0.96, scaleY: 1.02 },
  { name: 'Puff', color: '#c77dff', accentColor: '#ffadad', body: 'cloud', ears: 'horns', eyes: 'sparkle', mouth: 'blep', pattern: 'blush', tail: 'wings', scaleX: 1.0, scaleY: 1.0 }
];

const RING_HALF_W = 330;
const RING_OUT_X = 435;
const RING_OUT_Y = 230;
const GRAVITY = 1180;
const CHALLENGE_COOLDOWN_SEC = 40;

function ensureCombatAntiExploit(gameState) {
  if (!gameState.combatMeta || typeof gameState.combatMeta !== 'object') {
    gameState.combatMeta = { lastChallengeAt: 0, dayTracked: 1, challengeWinsToday: 0 };
  }
  const curDay = gameState.clock?.day || 1;
  if (gameState.combatMeta.dayTracked !== curDay) {
    gameState.combatMeta.dayTracked = curDay;
    gameState.combatMeta.challengeWinsToday = 0;
  }
  return gameState.combatMeta;
}

export function getChallengeCooldownLeft(gameState) {
  const meta = ensureCombatAntiExploit(gameState);
  const elapsed = (Date.now() - (meta.lastChallengeAt || 0)) / 1000;
  return Math.max(0, Math.ceil(CHALLENGE_COOLDOWN_SEC - elapsed));
}

function makeFighter(id, isPlayer, name, dna, equipped, combatLoadout, startX, facing) {
  return {
    id,
    isPlayer,
    name,
    dna,
    equipped,
    loadout: { ...combatLoadout },
    x: startX,
    y: 0,
    vx: 0,
    vy: 0,
    facing,
    onGround: true,
    jumpsLeft: 2,
    hp: 100,
    maxHp: 100,
    guard: 100,
    meter: 20,
    blocking: false,
    parryWindow: 0,
    stunTimer: 0,
    attackTimer: 0,
    attackKind: null,
    attackHitApplied: false,
    cd1: 0,
    cd2: 0,
    moveLeft: false,
    moveRight: false,
    bouncePhase: 0,
    aiThinkTimer: 0.4,
    flashTimer: 0
  };
}

export function startSparMatch(gameState, pet, { mode = 'practice', difficultyId = 'chill' } = {}) {
  if (!pet) return { ok: false, reason: 'Select a pet first.' };
  if (gameState.activeSpar?.status === 'FIGHTING') {
    return { ok: false, reason: 'A sparring match is already running!' };
  }
  if (pet.runtime.state === 'WORKING' || pet.runtime.state === 'RACING') {
    return { ok: false, reason: 'Finish current shift or race first.' };
  }

  const diff = BOT_DIFFICULTIES.find((d) => d.id === difficultyId) || BOT_DIFFICULTIES[0];
  const meta = ensureCombatAntiExploit(gameState);

  if (mode === 'challenge') {
    const cd = getChallengeCooldownLeft(gameState);
    if (cd > 0) {
      return { ok: false, reason: `Challenge cooldown active (${cd}s) to prevent coin exploits — try Practice Mode!` };
    }
    if (gameState.coins < diff.entryFee) {
      return { ok: false, reason: `Need ${diff.entryFee} coins entry fee for ${diff.label}.` };
    }
    if (pet.stats.energy < 15) {
      return { ok: false, reason: `${pet.dna.name} needs at least 15% Energy for a Challenge bout.` };
    }
    gameState.coins -= diff.entryFee;
    meta.lastChallengeAt = Date.now();
  }

  const combat = ensurePetCombat(pet);
  const botDna = randomPick(BOT_PRESETS);
  const botLoadout = {
    ability1: randomPick(['dash_bonk', 'acorn_toss', 'bubble_pop']),
    ability2: randomPick(['ground_stomp', 'whirl_spin', 'acorn_toss']),
    ultimate: randomPick(['star_barrage', 'meteor_belly', 'mega_roar'])
  };

  pet.runtime.state = 'SPARRING';
  speak(pet, mode === 'challenge' ? 'Challenge accepted! 🥊' : 'Friendly spar! ✨', 1.3);

  const p1 = makeFighter(pet.id, true, pet.dna.name, pet.dna, pet.equipped, combat, -170, 1);
  const p2 = makeFighter('bot_rival', false, botDna.name, botDna, null, botLoadout, 170, -1);

  gameState.activeSpar = {
    mode,
    difficultyId: diff.id,
    difficultyLabel: diff.label,
    petId: pet.id,
    status: 'FIGHTING',
    timeLeft: 60,
    fighters: [p1, p2],
    projectiles: [],
    effects: [],
    bannerText: mode === 'challenge' ? '🥊 CHALLENGE BOUT — GO!' : '🥊 FRIENDLY SPAR — GO!',
    bannerTimer: 1.6,
    result: null
  };

  return { ok: true, spar: gameState.activeSpar };
}

function addEffect(spar, x, y, text, color = '#ffd166', radius = 0) {
  spar.effects.push({ x, y, text, color, radius, life: 0.65, maxLife: 0.65 });
}

function applyHit(spar, attacker, defender, { damage, knockback, lift, label, isProjectile = false, proj = null }) {
  const dir = defender.x >= attacker.x ? 1 : -1;

  // TIMED PARRY CHECK! (First 0.22s of block)
  if (defender.parryWindow > 0 && defender.stunTimer <= 0) {
    defender.meter = Math.min(100, defender.meter + 28);
    defender.guard = Math.min(100, defender.guard + 20);
    defender.parryWindow = 0;
    playUiClick(880);
    addEffect(spar, defender.x, defender.y - 36, '⚡ PERFECT PARRY!', '#ffe066', 54);
    spar.bannerText = `⚡ ${defender.name} PARRIED!`;
    spar.bannerTimer = 1.1;

    if (isProjectile && proj) {
      // Reflect projectile back at attacker!
      proj.ownerId = defender.id;
      proj.vx = -proj.vx * 1.25;
      proj.damage = Math.round(proj.damage * 1.3);
      return;
    }
    attacker.stunTimer = 0.8;
    attacker.vx = -dir * 220;
    attacker.vy = -160;
    return;
  }

  // STANDARD BLOCK CHECK
  if (defender.blocking && defender.guard > 8 && defender.stunTimer <= 0) {
    const chip = Math.max(2, Math.round(damage * 0.25));
    defender.hp = Math.max(0, defender.hp - chip);
    defender.guard = Math.max(0, defender.guard - damage * 1.35);
    defender.vx += dir * knockback * 0.28;
    attacker.meter = Math.min(100, attacker.meter + 6);
    playUiClick(320);
    addEffect(spar, defender.x, defender.y - 32, '🛡️ BLOCKED', '#90e0ef', 30);
    return;
  }

  // CLEAN HIT (Smash-style scaling knockback as Balance/HP drops!)
  const lowHpScale = 1 + ((100 - defender.hp) / 100) * 0.65;
  defender.hp = Math.max(0, defender.hp - damage);
  defender.vx = dir * knockback * lowHpScale;
  defender.vy = (lift || -180) * (0.85 + lowHpScale * 0.2);
  defender.onGround = false;
  defender.flashTimer = 0.2;
  defender.stunTimer = Math.max(defender.stunTimer, damage >= 18 ? 0.38 : 0.2);

  const meterBonus = 1;
  attacker.meter = Math.min(100, attacker.meter + Math.round(damage * 0.9 * meterBonus));
  defender.meter = Math.min(100, defender.meter + Math.round(damage * 0.45));

  playUiClick(damage >= 18 ? 240 : 420);
  addEffect(spar, defender.x, defender.y - 34, label || `-${damage}`, damage >= 18 ? '#ff595e' : '#f4a261', damage >= 18 ? 42 : 24);
}

export function setFighterMoveInput(gameState, { left, right, block }) {
  const spar = gameState.activeSpar;
  if (!spar || spar.status !== 'FIGHTING') return;
  const p1 = spar.fighters[0];
  if (typeof left === 'boolean') p1.moveLeft = left;
  if (typeof right === 'boolean') p1.moveRight = right;
  if (typeof block === 'boolean') {
    if (block && !p1.blocking && p1.stunTimer <= 0 && p1.guard > 10) {
      p1.parryWindow = 0.22; // Crisp 220ms timed parry window!
    }
    p1.blocking = block;
  }
}

function executeActionForFighter(spar, fighter, opponent, action) {
  if (fighter.stunTimer > 0) return false;

  if (action === 'jump') {
    if (fighter.jumpsLeft > 0) {
      fighter.vy = -490;
      fighter.onGround = false;
      fighter.jumpsLeft -= 1;
      playUiClick(620);
      return true;
    }
    return false;
  }

  if (action === 'parry_tap') {
    if (fighter.guard > 10) {
      fighter.blocking = true;
      fighter.parryWindow = 0.24;
      setTimeout(() => { fighter.blocking = false; }, 340);
      return true;
    }
    return false;
  }

  if (fighter.attackTimer > 0) return false;

  if (action === 'light') {
    fighter.blocking = false;
    fighter.attackKind = 'light';
    fighter.attackTimer = 0.26;
    fighter.attackHitApplied = false;
    fighter.vx += fighter.facing * 90;
    return true;
  }

  if (action === 'heavy') {
    fighter.blocking = false;
    fighter.attackKind = 'heavy';
    fighter.attackTimer = 0.48;
    fighter.attackHitApplied = false;
    fighter.vx += fighter.facing * 150;
    return true;
  }

  if (action === 'ability1' || action === 'ability2') {
    const isOne = action === 'ability1';
    if ((isOne ? fighter.cd1 : fighter.cd2) > 0) return false;
    const ab = getAbilityById(isOne ? fighter.loadout.ability1 : fighter.loadout.ability2);
    if (isOne) fighter.cd1 = ab.cooldown;
    else fighter.cd2 = ab.cooldown;
    fighter.blocking = false;

    if (ab.kind === 'buff') {
      fighter.hp = Math.min(fighter.maxHp, fighter.hp + (ab.heal || 15));
      fighter.meter = Math.min(100, fighter.meter + (ab.meterGain || 12));
      addEffect(spar, fighter.x, fighter.y - 40, `${ab.icon} +${ab.heal} Balance!`, '#52b788', 36);
      playUiClick(740);
      return true;
    }

    if (ab.kind === 'projectile') {
      spar.projectiles.push({
        ownerId: fighter.id,
        x: fighter.x + fighter.facing * 36,
        y: fighter.y - 16,
        vx: fighter.facing * (ab.projSpeed || 460),
        vy: ab.id === 'bubble_pop' ? -40 : 0,
        radius: ab.id === 'bubble_pop' ? 18 : 12,
        color: ab.projColor || '#f4a261',
        icon: ab.icon,
        damage: ab.damage,
        knockback: ab.knockback,
        lift: ab.lift,
        life: 1.8
      });
      fighter.attackTimer = 0.22;
      playUiClick(640);
      return true;
    }

    if (ab.kind === 'aoe') {
      fighter.attackTimer = 0.36;
      addEffect(spar, fighter.x, fighter.y, `${ab.icon} QUAKE!`, '#e76f51', ab.radius || 120);
      if (Math.hypot(opponent.x - fighter.x, opponent.y - fighter.y) <= (ab.radius || 120)) {
        applyHit(spar, fighter, opponent, { damage: ab.damage, knockback: ab.knockback, lift: ab.lift, label: `${ab.icon} -${ab.damage}` });
      }
      return true;
    }

    // Dash attack
    fighter.vx = fighter.facing * 520;
    fighter.vy = -120;
    fighter.attackKind = action;
    fighter.attackTimer = 0.34;
    fighter.attackHitApplied = false;
    addEffect(spar, fighter.x, fighter.y - 20, `${ab.icon} ${ab.name}!`, '#48cae4', 28);
    return true;
  }

  if (action === 'ultimate') {
    if (fighter.meter < 100) return false;
    fighter.meter = 0;
    fighter.blocking = false;
    const ult = getUltimateById(fighter.loadout.ultimate);
    spar.bannerText = `${ult.icon} ${fighter.name.toUpperCase()}: ${ult.name.toUpperCase()}!`;
    spar.bannerTimer = 1.4;
    playUiClick(920);

    if (ult.kind === 'ult_barrage') {
      for (let i = 0; i < 4; i++) {
        spar.projectiles.push({
          ownerId: fighter.id,
          x: fighter.x + fighter.facing * (34 + i * 24),
          y: fighter.y - 12 - i * 16,
          vx: fighter.facing * (520 + i * 45),
          vy: (i - 1.5) * 35,
          radius: 15,
          color: '#ffe066',
          icon: '⭐',
          damage: 9,
          knockback: 280,
          lift: -210,
          life: 1.8
        });
      }
      return true;
    }

    if (ult.kind === 'ult_slam') {
      fighter.x = Math.max(-RING_HALF_W + 40, Math.min(RING_HALF_W - 40, opponent.x - fighter.facing * 26));
      fighter.vy = -220;
      addEffect(spar, fighter.x, fighter.y, '☄️ METEOR BOING!', '#ff595e', 140);
      if (Math.hypot(opponent.x - fighter.x, opponent.y - fighter.y) < 155) {
        applyHit(spar, fighter, opponent, { damage: ult.damage, knockback: ult.knockback, lift: ult.lift, label: `☄️ -${ult.damage}!` });
      }
      return true;
    }

    // Grand Hype Wave
    addEffect(spar, fighter.x, fighter.y - 10, '📣 HYPE WAVE!', '#ffd166', 230);
    if (Math.hypot(opponent.x - fighter.x, opponent.y - fighter.y) < 250) {
      applyHit(spar, fighter, opponent, { damage: ult.damage, knockback: ult.knockback, lift: ult.lift, label: `📣 -${ult.damage}!` });
    }
    return true;
  }

  return false;
}

export function triggerFighterAction(gameState, action) {
  const spar = gameState.activeSpar;
  if (!spar || spar.status !== 'FIGHTING') return false;
  return executeActionForFighter(spar, spar.fighters[0], spar.fighters[1], action);
}

function updateBotAI(dt, spar, bot, target, diff) {
  bot.aiThinkTimer -= dt;
  const dx = target.x - bot.x;
  const dist = Math.abs(dx);
  bot.facing = dx >= 0 ? 1 : -1;

  // Recover back to ring center if near edge!
  if (Math.abs(bot.x) > RING_HALF_W - 45) {
    bot.moveLeft = bot.x > 0;
    bot.moveRight = bot.x < 0;
    if (!bot.onGround && bot.y > -20 && bot.jumpsLeft > 0) {
      executeActionForFighter(spar, bot, target, 'jump');
    }
    return;
  }

  if (bot.aiThinkTimer > 0) return;
  bot.aiThinkTimer = 0.22 + Math.random() * (0.42 - diff.aiAggro * 0.22);
  bot.blocking = false;

  if (bot.meter >= 100 && dist < 340) {
    executeActionForFighter(spar, bot, target, 'ultimate');
    return;
  }

  if (target.attackTimer > 0 && dist < 115 && Math.random() < diff.parryChance) {
    executeActionForFighter(spar, bot, target, 'parry_tap');
    return;
  }

  if (dist > 140) {
    bot.moveLeft = dx < 0;
    bot.moveRight = dx > 0;
    if (bot.cd2 <= 0 && Math.random() < 0.45 * diff.aiAggro) {
      executeActionForFighter(spar, bot, target, 'ability2');
    } else if (bot.cd1 <= 0 && Math.random() < 0.4 * diff.aiAggro) {
      executeActionForFighter(spar, bot, target, 'ability1');
    }
  } else {
    bot.moveLeft = false;
    bot.moveRight = false;
    const roll = Math.random();
    if (roll < 0.45 * diff.aiAggro) executeActionForFighter(spar, bot, target, 'light');
    else if (roll < 0.72 * diff.aiAggro) executeActionForFighter(spar, bot, target, 'heavy');
    else if (roll < 0.85 && bot.cd1 <= 0) executeActionForFighter(spar, bot, target, 'ability1');
    else if (roll < 0.94) executeActionForFighter(spar, bot, target, 'jump');
    else bot.blocking = true;
  }
}

function finalizeSpar(gameState, spar, playerWon, reasonText) {
  const pet = gameState.pets.find((p) => p.id === spar.petId);
  const diff = BOT_DIFFICULTIES.find((d) => d.id === spar.difficultyId) || BOT_DIFFICULTIES[0];
  const com = ensureCommunity(gameState);
  const dojoMult = com.projects?.sparring_dojo?.completed ? 1.2 : 1.0;

  let payout = 0;
  let droppedItem = null;
  let xpGained = 0;

  if (spar.mode === 'practice') {
    xpGained = Math.round((playerWon ? 20 : 12) * dojoMult);
    awardSkillXp(gameState, 'combat', xpGained);
  } else {
    const meta = ensureCombatAntiExploit(gameState);
    if (playerWon) {
      // Anti-exploit diminishing returns per day on repeated challenge wins
      const decay = Math.max(0.25, 1 - meta.challengeWinsToday * 0.25);
      payout = Math.round(diff.basePrize * decay);
      meta.challengeWinsToday += 1;
      gameState.coins += payout;
      if (Math.random() < 0.35 * decay) {
        addItemToBackpack(gameState, 'starlight_ribbon', 1);
        droppedItem = '🎀 Starlight Ribbon';
      }
    }
    xpGained = Math.round((playerWon ? diff.xp : Math.round(diff.xp * 0.4)) * dojoMult);
    awardSkillXp(gameState, 'combat', xpGained);
  }

  if (pet) {
    const combat = ensurePetCombat(pet);
    combat.matches += 1;
    if (playerWon) combat.wins += 1;
    pet.stats.energy = clampStat(pet.stats.energy - (spar.mode === 'challenge' ? 12 : 5));
    pet.stats.happiness = clampStat(pet.stats.happiness + (playerWon ? 10 : 4));
    pet.runtime.state = 'IDLE';
    pet.runtime.stateTimer = 3;
    speak(pet, playerWon ? 'GG!! Good spar! 🏆' : 'Dizzy! Rematch soon! ⭐', playerWon ? 1.4 : 1.0);
  }

  pushMemory(
    gameState,
    `🥊 ${pet?.dna.name || 'Pet'} ${playerWon ? 'won' : 'finished'} a ${spar.mode === 'challenge' ? 'Challenge' : 'Practice'} spar (${reasonText})${payout ? ` +${payout}c` : ''}.`
  );

  spar.status = 'FINISHED';
  spar.result = { playerWon, reasonText, payout, xpGained, droppedItem };
}

export function tickSparMatch(dt, gameState) {
  const spar = gameState.activeSpar;
  if (!spar || spar.status !== 'FIGHTING') return false;

  spar.timeLeft = Math.max(0, spar.timeLeft - dt);
  if (spar.bannerTimer > 0) spar.bannerTimer = Math.max(0, spar.bannerTimer - dt);

  const [p1, p2] = spar.fighters;
  const diff = BOT_DIFFICULTIES.find((d) => d.id === spar.difficultyId) || BOT_DIFFICULTIES[0];
  updateBotAI(dt, spar, p2, p1, diff);

  const combatSkillMult = 1 + ((ensureSkills(gameState).combat?.level || 1) - 1) * 0.03;

  for (const [f, opp] of [[p1, p2], [p2, p1]]) {
    if (f.parryWindow > 0) f.parryWindow = Math.max(0, f.parryWindow - dt);
    if (f.stunTimer > 0) f.stunTimer = Math.max(0, f.stunTimer - dt);
    if (f.flashTimer > 0) f.flashTimer = Math.max(0, f.flashTimer - dt);
    if (f.cd1 > 0) f.cd1 = Math.max(0, f.cd1 - dt);
    if (f.cd2 > 0) f.cd2 = Math.max(0, f.cd2 - dt);

    if (f.blocking) {
      f.guard = Math.max(0, f.guard - dt * 16);
      if (f.guard <= 0) f.blocking = false;
    } else {
      f.guard = Math.min(100, f.guard + dt * 14);
    }

    if (f.stunTimer <= 0 && !f.blocking && f.attackTimer <= 0.14) {
      const accel = f.onGround ? 280 : 210;
      if (f.moveLeft) { f.vx = Math.max(-accel, f.vx - 1600 * dt); f.facing = -1; }
      else if (f.moveRight) { f.vx = Math.min(accel, f.vx + 1600 * dt); f.facing = 1; }
      else { f.vx *= Math.pow(0.0012, dt); }
    } else {
      f.vx *= Math.pow(0.08, dt);
    }

    // Active melee / dash hitbox check
    if (f.attackTimer > 0) {
      f.attackTimer = Math.max(0, f.attackTimer - dt);
      if (!f.attackHitApplied && f.attackTimer < 0.22) {
        const reach = f.attackKind === 'heavy' ? 88 : 74;
        const dx = opp.x - f.x;
        const dy = Math.abs(opp.y - f.y);
        if (Math.abs(dx) <= reach && dy < 66 && (dx * f.facing >= -18)) {
          f.attackHitApplied = true;
          if (f.attackKind === 'light') {
            applyHit(spar, f, opp, { damage: 8, knockback: 185, lift: -150, label: 'BONK!' });
          } else if (f.attackKind === 'heavy') {
            applyHit(spar, f, opp, { damage: 17, knockback: 390, lift: -250, label: 'SMASH!' });
          } else if (f.attackKind === 'ability1' || f.attackKind === 'ability2') {
            const ab = getAbilityById(f.attackKind === 'ability1' ? f.loadout.ability1 : f.loadout.ability2);
            applyHit(spar, f, opp, { damage: ab.damage, knockback: ab.knockback, lift: ab.lift, label: `${ab.icon} HIT!` });
          }
          if (f.isPlayer) f.meter = Math.min(100, f.meter + Math.round(3 * combatSkillMult));
        }
      }
      if (f.attackTimer <= 0) f.attackKind = null;
    }

    f.vy += GRAVITY * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;

    // Platform floor collision (raised Smash ring!)
    if (Math.abs(f.x) <= RING_HALF_W && f.y >= 0 && f.vy >= 0 && f.y < 48) {
      f.y = 0;
      f.vy = 0;
      f.onGround = true;
      f.jumpsLeft = 2;
    } else if (Math.abs(f.x) > RING_HALF_W) {
      f.onGround = false;
    }

    f.bouncePhase += dt * (Math.abs(f.vx) > 40 ? 15 : 4.5);
  }

  // Projectiles update
  for (let i = spar.projectiles.length - 1; i >= 0; i--) {
    const pr = spar.projectiles[i];
    pr.life -= dt;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    if (pr.life <= 0 || Math.abs(pr.x) > 520) {
      spar.projectiles.splice(i, 1);
      continue;
    }
    const target = pr.ownerId === p1.id ? p2 : p1;
    const owner = pr.ownerId === p1.id ? p1 : p2;
    if (Math.hypot(target.x - pr.x, (target.y - 16) - pr.y) < pr.radius + 34) {
      applyHit(spar, owner, target, {
        damage: pr.damage,
        knockback: pr.knockback,
        lift: pr.lift,
        label: `${pr.icon} -${pr.damage}`,
        isProjectile: true,
        proj: pr
      });
      // Only remove if not reflected
      if (pr.ownerId === owner.id) spar.projectiles.splice(i, 1);
    }
  }

  // Effects update
  for (let i = spar.effects.length - 1; i >= 0; i--) {
    spar.effects[i].life -= dt;
    if (spar.effects[i].life <= 0) spar.effects.splice(i, 1);
  }

  // Friendly KO / Ring-Out / Timeout checks (pets NEVER die — just get dizzy or ring-out!)
  const p1Out = p1.hp <= 0 || Math.abs(p1.x) > RING_OUT_X || p1.y > RING_OUT_Y;
  const p2Out = p2.hp <= 0 || Math.abs(p2.x) > RING_OUT_X || p2.y > RING_OUT_Y;

  if (p2Out) {
    finalizeSpar(gameState, spar, true, p2.hp <= 0 ? 'Friendly Dizzy KO!' : 'Ring-Out!');
    return true;
  }
  if (p1Out) {
    finalizeSpar(gameState, spar, false, p1.hp <= 0 ? 'Friendly Dizzy KO!' : 'Ring-Out!');
    return true;
  }
  if (spar.timeLeft <= 0) {
    const win = p1.hp >= p2.hp;
    finalizeSpar(gameState, spar, win, 'Time Decision!');
    return true;
  }

  return false;
}

export function clearSparMatch(gameState) {
  if (gameState.activeSpar) {
    const pet = gameState.pets.find((p) => p.id === gameState.activeSpar.petId);
    if (pet && pet.runtime.state === 'SPARRING') {
      pet.runtime.state = 'IDLE';
    }
    gameState.activeSpar = null;
    return true;
  }
  return false;
}

export function drawSparringArena(ctx, viewW, viewH, gameState, animTime, drawPetFn) {
  const INK = '#3a332c';
  const cx = viewW * 0.5;
  const floorY = viewH * 0.62;

  // Dojo sky & wooden hall backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, viewH);
  sky.addColorStop(0, '#f8e6c8');
  sky.addColorStop(1, '#d6b38c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, viewW, viewH);

  // Dojo sliding-screen beams & pennants
  ctx.strokeStyle = 'rgba(139, 94, 60, 0.25)';
  ctx.lineWidth = 4;
  for (let gx = 90; gx < viewW; gx += 120) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, viewH); ctx.stroke();
  }

  // Raised padded Smash/Fighter ring platform!
  const scale = Math.min(1, (viewW - 60) / 860);
  ctx.save();
  ctx.translate(cx, floorY);
  ctx.scale(scale, scale);

  // Soft void drop zone shadow
  ctx.fillStyle = 'rgba(58, 51, 44, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 96, RING_HALF_W + 40, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Padded platform base
  ctx.fillStyle = '#e76f51';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-RING_HALF_W, 24, RING_HALF_W * 2, 46, 16);
  ctx.fill(); ctx.stroke();

  // Top tatami mat
  ctx.fillStyle = '#fff5e4';
  ctx.beginPath();
  ctx.roundRect(-RING_HALF_W + 8, 22, (RING_HALF_W - 8) * 2, 18, 8);
  ctx.fill(); ctx.stroke();

  // Center emblem
  ctx.fillStyle = 'rgba(231, 111, 81, 0.35)';
  ctx.beginPath();
  ctx.arc(0, 48, 12, 0, Math.PI * 2);
  ctx.fill();

  const spar = gameState.activeSpar;
  if (spar) {
    // Draw both fighters
    for (const f of spar.fighters) {
      ctx.save();
      if (f.flashTimer > 0) ctx.globalAlpha = 0.65;
      drawPetFn(
        ctx,
        f.x,
        f.y - 10,
        f.dna,
        f.bouncePhase,
        f.stunTimer > 0,
        false,
        f.isPlayer,
        f.equipped
      );

      // Shield / Golden Parry Aura
      if (f.parryWindow > 0) {
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(f.x, f.y - 10, 50, 0, Math.PI * 2);
        ctx.stroke();
      } else if (f.blocking) {
        ctx.fillStyle = 'rgba(144, 224, 239, 0.32)';
        ctx.strokeStyle = '#48cae4';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(f.x, f.y - 10, 46, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }

      // Melee swing arc visual
      if (f.attackTimer > 0.08 && (f.attackKind === 'light' || f.attackKind === 'heavy')) {
        ctx.strokeStyle = f.attackKind === 'heavy' ? '#ff595e' : '#ffd166';
        ctx.lineWidth = f.attackKind === 'heavy' ? 8 : 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(f.x + f.facing * 26, f.y - 10, f.attackKind === 'heavy' ? 42 : 30, f.facing > 0 ? -0.9 : Math.PI - 0.9, f.facing > 0 ? 0.9 : Math.PI + 0.9);
        ctx.stroke();
      }

      // Dizzy stars when stunned (pets never die!)
      if (f.stunTimer > 0 || f.hp <= 0) {
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = '#ffd166';
        ctx.textAlign = 'center';
        ctx.fillText('⭐ 💫 ⭐', f.x + Math.sin(animTime * 10) * 6, f.y - 68);
      }
      ctx.restore();
    }

    // Draw projectiles
    for (const pr of spar.projectiles) {
      ctx.fillStyle = pr.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pr.icon || '✨', pr.x, pr.y + 5);
    }

    // Draw impact popups & shockwaves
    for (const ef of spar.effects) {
      const alpha = Math.max(0, ef.life / ef.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (ef.radius > 0) {
        ctx.strokeStyle = ef.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(ef.x, ef.y, ef.radius * (1.2 - alpha * 0.4), 0, Math.PI * 2);
        ctx.stroke();
      }
      if (ef.text) {
        ctx.font = '900 16px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = INK;
        ctx.fillText(ef.text, ef.x + 1, ef.y - (1 - alpha) * 28 + 1);
        ctx.fillStyle = ef.color;
        ctx.fillText(ef.text, ef.x, ef.y - (1 - alpha) * 28);
      }
      ctx.restore();
    }

    // Center hype banner
    if (spar.bannerTimer > 0 && spar.bannerText) {
      ctx.font = '900 22px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fffcf4';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.strokeText(spar.bannerText, 0, -175);
      ctx.fillText(spar.bannerText, 0, -175);
    }
  } else {
    // Idle Dojo: show selected pet warming up on the mat
    const selected = gameState.pets.find((p) => p.id === gameState.selectedId) || gameState.pets[0];
    if (selected) {
      drawPetFn(ctx, -110 + Math.sin(animTime * 2) * 18, -10, selected.dna, animTime * 6, false, false, true, selected.equipped);
    }
    ctx.font = '800 18px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.fillText('🥊 Friendly Sparring Dojo — Pick Abilities & Start a Match!', 0, -145);
  }

  ctx.restore();
}