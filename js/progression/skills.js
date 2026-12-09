import { pushMemory } from '../core/state.js';
import { addItemToBackpack } from '../economy/backpack.js';

export const MAX_SKILL_LEVEL = 25;

export const SKILL_DEFS = [
  { id: 'farming', label: 'Farming', icon: '🌱', desc: 'Cultivating crops and tending farm beds.', perkPerLevel: '+4% extra crop yield chance' },
  { id: 'foraging', label: 'Foraging', icon: '🪓', desc: 'Chopping cedar timber and gathering wild herbs.', perkPerLevel: '+4% bonus wood & herb drops' },
  { id: 'mining', label: 'Mining', icon: '⛏️', desc: 'Breaking stone, iron veins, and crystal seams.', perkPerLevel: '+4% ore & crystal find' },
  { id: 'fishing', label: 'Fishing', icon: '🎣', desc: 'Angling at Silver Lake for trout and pearls.', perkPerLevel: '+4% rare catch luck' },
  { id: 'cooking', label: 'Cooking', icon: '🍳', desc: 'Crafting nourishing island meals in Town Kitchen.', perkPerLevel: '+4% double-dish chance' },
  { id: 'racing', label: 'Racing', icon: '🏁', desc: 'Training pets and competing at Derby Stadium.', perkPerLevel: '+3% race coin bonus' },
  { id: 'sports', label: 'Sports', icon: '⚽', desc: 'Mini football, basketball, volleyball & gauntlet play.', perkPerLevel: '+3% arena mastery' },
  { id: 'combat', label: 'Combat', icon: '🥊', desc: 'Friendly pet sparring, parries & ability combos.', perkPerLevel: '+3% sparring meter gain' }
];

// Gentle SkyBlock-style curve: fast early levels (100, 132, 174...), meaningful mid/late milestones
export function xpForNextLevel(level) {
  const lvl = Math.max(1, Number(level) || 1);
  return Math.round(100 * Math.pow(1.32, lvl - 1));
}

export function ensureSkills(gameState) {
  if (!gameState.skills || typeof gameState.skills !== 'object') {
    gameState.skills = {};
  }
  for (const def of SKILL_DEFS) {
    if (!gameState.skills[def.id] || typeof gameState.skills[def.id] !== 'object') {
      gameState.skills[def.id] = { level: 1, xp: 0, totalXp: 0 };
    }
  }
  if (typeof gameState.skillPoints !== 'number') {
    gameState.skillPoints = 2; // Starter points to pick first basic path
  }
  return gameState.skills;
}

function getMilestoneReward(skillId, newLevel) {
  const coinReward = Math.min(80, 12 + newLevel * 6);
  let bonusItem = null;
  if (newLevel === 5) {
    const map = {
      farming: 'sunberry_crop',
      foraging: 'ancient_amber',
      mining: 'crystal_shard',
      fishing: 'lake_pearl',
      cooking: 'berry_tart',
      racing: 'speed_treat',
      sports: 'cheer_horn',
      combat: 'stamina_shake'
    };
    bonusItem = map[skillId] || 'starlight_ribbon';
  } else if (newLevel === 10 || newLevel === 15 || newLevel === 20) {
    bonusItem = 'starlight_ribbon';
  }
  return { coinReward, skillPoints: 1, bonusItem };
}

export function awardSkillXp(gameState, skillId, baseAmount, { multiplier = 1 } = {}) {
  const skills = ensureSkills(gameState);
  const rec = skills[skillId];
  if (!rec || baseAmount <= 0) return { leveledUp: false, gained: 0 };

  const gained = Math.max(1, Math.round(baseAmount * multiplier));
  rec.xp += gained;
  rec.totalXp += gained;

  let leveledUp = false;
  while (rec.level < MAX_SKILL_LEVEL) {
    const needed = xpForNextLevel(rec.level);
    if (rec.xp < needed) break;
    rec.xp -= needed;
    rec.level += 1;
    leveledUp = true;

    const reward = getMilestoneReward(skillId, rec.level);
    gameState.coins += reward.coinReward;
    gameState.skillPoints = (gameState.skillPoints || 0) + reward.skillPoints;
    if (reward.bonusItem) addItemToBackpack(gameState, reward.bonusItem, 1);

    const def = SKILL_DEFS.find((d) => d.id === skillId);
    const itemNote = reward.bonusItem ? ` + bonus item!` : '';
    pushMemory(
      gameState,
      `⭐ ${def?.icon || ''} ${def?.label || skillId} reached Level ${rec.level}! (+${reward.coinReward}c, +1 SP${itemNote})`
    );
  }

  return { leveledUp, gained, level: rec.level };
}

export function getTotalSkillLevel(gameState) {
  const skills = ensureSkills(gameState);
  return Object.values(skills).reduce((sum, s) => sum + (s.level || 1), 0);
}

export function getSkillSummary(gameState) {
  const skills = ensureSkills(gameState);
  return SKILL_DEFS.map((def) => {
    const rec = skills[def.id];
    const needed = xpForNextLevel(rec.level);
    return {
      ...def,
      level: rec.level,
      xp: rec.xp,
      needed,
      pct: rec.level >= MAX_SKILL_LEVEL ? 100 : Math.min(100, Math.round((rec.xp / needed) * 100))
    };
  });
}