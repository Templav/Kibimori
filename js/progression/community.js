import { pushMemory } from '../core/state.js';
import { addItemToBackpack, getItemCount, removeItemFromBackpack } from '../economy/backpack.js';
import { getItemById } from '../economy/itemCatalog.js';
import { awardSkillXp } from './skills.js';

export const COMMUNITY_PROJECTS = [
  {
    id: 'kitchen_hearth',
    name: 'Town Kitchen Hearth',
    icon: '🍳',
    desc: 'Upgrades Town Kitchen ovens (+15% extra meal yield & cozy decor).',
    needs: { timber: 12, stone_chunk: 10, coins: 80 },
    rewardText: '+15% Kitchen double-cook chance unlocked!'
  },
  {
    id: 'apartment_lofts',
    name: 'Cozy Apartment Lofts',
    icon: '🏢',
    desc: 'Expands Personal Bedrooms with skylights (+25% faster pet rest).',
    needs: { timber: 16, iron_ore: 6, coins: 100 },
    rewardText: '+25% Apartment pet rest recovery unlocked!'
  },
  {
    id: 'sports_complex',
    name: 'Grand Sports Complex',
    icon: '⚽',
    desc: 'Prepares the town fields for Football, Basketball, Volleyball & Obstacle Runs.',
    needs: { timber: 18, stone_chunk: 14, iron_ore: 8, coins: 140 },
    rewardText: 'Sports Complex Foundation Complete! (+Town Title)'
  },
  {
    id: 'sparring_dojo',
    name: 'Friendly Sparring Dojo',
    icon: '🥊',
    desc: 'Builds the padded Smash/Fighter ring for pet ability sparring.',
    needs: { timber: 14, iron_ore: 10, crystal_shard: 2, coins: 150 },
    rewardText: 'Sparring Dojo Ready! (+Combat XP bonus)'
  },
  {
    id: 'casino_lounge',
    name: 'Starlight Casino Lounge',
    icon: '🎰',
    desc: 'Constructs the town lounge for Slots, Roulette & Derby wagering.',
    needs: { stone_chunk: 16, crystal_shard: 3, coins: 220 },
    rewardText: 'Casino Lounge Foundation Built!'
  }
];

export const COMMUNITY_CHALLENGES = [
  {
    id: 'timber_drive',
    name: 'Town Timber Drive',
    icon: '🪵',
    itemId: 'timber',
    goal: 15,
    baseRewardCoins: 30,
    topBonusCoins: 25, // Modest, non-OP bonus + cosmetic badge
    topTitle: '🌲 Master Woodsman'
  },
  {
    id: 'harvest_feast',
    name: 'Village Harvest Feast',
    icon: '🥬',
    itemId: 'turnip_crop',
    goal: 10,
    baseRewardCoins: 35,
    topBonusCoins: 25,
    topTitle: '🌾 Harvest Steward'
  },
  {
    id: 'crystal_lanterns',
    name: 'Lantern Ore Supply',
    icon: '⛏️',
    itemId: 'iron_ore',
    goal: 8,
    baseRewardCoins: 40,
    topBonusCoins: 30,
    topTitle: '⚒️ Town Forger'
  }
];

export function ensureCommunity(gameState) {
  if (!gameState.community || typeof gameState.community !== 'object') {
    gameState.community = {
      projects: {},
      contributors: {
        'Capt. Kiko': 18,
        'Nori Merchant': 12
      },
      challenges: {},
      titles: []
    };
  }
  for (const p of COMMUNITY_PROJECTS) {
    if (!gameState.community.projects[p.id]) {
      const progress = {};
      for (const k of Object.keys(p.needs)) progress[k] = 0;
      gameState.community.projects[p.id] = { progress, completed: false };
    }
  }
  for (const ch of COMMUNITY_CHALLENGES) {
    if (!gameState.community.challenges[ch.id]) {
      gameState.community.challenges[ch.id] = { current: 0, claimed: false };
    }
  }
  return gameState.community;
}

export function getTopContributor(gameState) {
  const com = ensureCommunity(gameState);
  let topName = 'You';
  let topScore = -1;
  for (const [name, score] of Object.entries(com.contributors)) {
    if (score > topScore) {
      topScore = score;
      topName = name;
    }
  }
  return { name: topName, score: Math.max(0, topScore) };
}

export function contributeToProject(gameState, projectId, resourceKey, amount = 1, playerName = 'You') {
  const com = ensureCommunity(gameState);
  const def = COMMUNITY_PROJECTS.find((p) => p.id === projectId);
  const state = com.projects[projectId];
  if (!def || !state) return { ok: false, reason: 'Project not found.' };
  if (state.completed) return { ok: false, reason: 'Project already built!' };

  const target = def.needs[resourceKey] || 0;
  const current = state.progress[resourceKey] || 0;
  const remaining = Math.max(0, target - current);
  if (remaining <= 0) return { ok: false, reason: 'This material is already fulfilled!' };

  const give = Math.min(amount, remaining);
  if (resourceKey === 'coins') {
    if (gameState.coins < give) return { ok: false, reason: `Need ${give} coins.` };
    gameState.coins -= give;
  } else {
    if (getItemCount(gameState, resourceKey) < give) {
      const item = getItemById(resourceKey);
      return { ok: false, reason: `Need ${give}x ${item?.name || resourceKey} in Backpack.` };
    }
    removeItemFromBackpack(gameState, resourceKey, give);
  }

  state.progress[resourceKey] = current + give;
  const pts = resourceKey === 'coins' ? Math.max(1, Math.round(give / 10)) : give * 3;
  com.contributors[playerName] = (com.contributors[playerName] || 0) + pts;

  // Also credit matching community challenge if applicable
  for (const ch of COMMUNITY_CHALLENGES) {
    if (ch.itemId === resourceKey && !com.challenges[ch.id].claimed) {
      com.challenges[ch.id].current = Math.min(ch.goal, com.challenges[ch.id].current + give);
    }
  }

  awardSkillXp(gameState, resourceKey === 'iron_ore' || resourceKey === 'stone_chunk' ? 'mining' : 'foraging', 12);

  // Check completion
  const allDone = Object.entries(def.needs).every(([k, req]) => (state.progress[k] || 0) >= req);
  if (allDone) {
    state.completed = true;
    const top = getTopContributor(gameState);
    const isTop = top.name === playerName;
    const rewardCoins = isTop ? 55 : 30;
    gameState.coins += rewardCoins;
    if (isTop) {
      addItemToBackpack(gameState, 'starlight_ribbon', 1);
      if (!com.titles.includes('🏗️ Town Pillar')) com.titles.push('🏗️ Town Pillar');
    }
    pushMemory(
      gameState,
      `🎉 Community Built [${def.name}]! ${isTop ? 'Top Contributor Bonus: +55c & Starlight Ribbon!' : '+30c reward!'}`
    );
  } else {
    const label = resourceKey === 'coins' ? `${give}c` : `${give}x ${getItemById(resourceKey)?.name || resourceKey}`;
    pushMemory(gameState, `Contributed ${label} to ${def.name} (+${pts} Town Pts).`);
  }

  return { ok: true, completed: state.completed };
}

export function claimChallengeReward(gameState, challengeId, playerName = 'You') {
  const com = ensureCommunity(gameState);
  const def = COMMUNITY_CHALLENGES.find((c) => c.id === challengeId);
  const st = com.challenges[challengeId];
  if (!def || !st) return { ok: false, reason: 'Invalid challenge.' };
  if (st.claimed) return { ok: false, reason: 'Already claimed.' };
  if (st.current < def.goal) return { ok: false, reason: `Need ${def.goal - st.current} more contributed.` };

  st.claimed = true;
  const isTop = getTopContributor(gameState).name === playerName;
  const coins = def.baseRewardCoins + (isTop ? def.topBonusCoins : 0);
  gameState.coins += coins;
  if (isTop && !com.titles.includes(def.topTitle)) {
    com.titles.push(def.topTitle);
  }
  pushMemory(gameState, `🏅 Claimed ${def.name}: +${coins}c${isTop ? ` + title "${def.topTitle}"!` : '!'}`);
  return { ok: true, coins, isTop };
}