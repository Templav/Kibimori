import { pushMemory } from '../core/state.js';
import { ensureSkills } from './skills.js';

export const CLASS_DEFS = [
  { id: 'forager', label: 'Forager', icon: '🪓', skill: 'foraging', desc: 'Forest craft, root sense & timber yield.' },
  { id: 'miner', label: 'Miner', icon: '⛏️', skill: 'mining', desc: 'Vein mastery, cavern efficiency & crystal hunting.' },
  { id: 'farmer', label: 'Farmer', icon: '🌱', skill: 'farming', desc: 'Soil alchemy, rapid sprouts & bumper crops.' },
  { id: 'chef', label: 'Chef', icon: '🍳', skill: 'cooking', desc: 'Town Kitchen finesse, double meals & pet buffs.' },
  { id: 'angler', label: 'Angler', icon: '🎣', skill: 'fishing', desc: 'Lake patience, pearl diving & calm focus.' },
  { id: 'competitor', label: 'Competitor', icon: '🏆', skill: 'racing', desc: 'Derby sprints, arena reflexes & crowd hype.' }
];

// Tier 1 = Basics (zero conflicts, open to all).
// Tier 2 & 3 = Specialized paths with Complements (synergy discount/speed) & Soft Conflicts (higher cost, never permanently locked).
export const SKILL_NODES = [
  // --- FORAGER ---
  {
    id: 'forager_basics', classId: 'forager', tier: 1, name: 'Woodland Knack',
    reqSkill: 'foraging', reqLevel: 1, baseCost: 1, passiveNeed: 80,
    complements: [], conflicts: [],
    effectText: '+15% Foraging XP and +1 extra Timber chance.',
    modifiers: { foragingXp: 0.15, extraTimber: 0.25 }
  },
  {
    id: 'forager_rootsense', classId: 'forager', tier: 2, name: 'Root Sense',
    reqSkill: 'foraging', reqLevel: 2, baseCost: 2, passiveNeed: 180,
    complements: ['farmer_basics'], conflicts: ['miner_blast'],
    effectText: 'Reading tree roots boosts Herb drops & complements Miner Vein Intuition.',
    modifiers: { extraHerbs: 0.35, miningYield: 0.12 }
  },
  {
    id: 'forager_canopy', classId: 'forager', tier: 3, name: 'Canopy Stride',
    reqSkill: 'foraging', reqLevel: 4, baseCost: 3, passiveNeed: 320,
    complements: ['angler_calm'], conflicts: ['miner_deepfocus'],
    effectText: 'Rare Amber chance in Forest & faster stamina recovery.',
    modifiers: { rareGather: 0.12, townJobCoins: 0.15 }
  },

  // --- MINER ---
  {
    id: 'miner_basics', classId: 'miner', tier: 1, name: 'Steady Pickaxe',
    reqSkill: 'mining', reqLevel: 1, baseCost: 1, passiveNeed: 80,
    complements: [], conflicts: [],
    effectText: '+15% Mining XP and +20% Stone/Ore yield.',
    modifiers: { miningXp: 0.15, miningYield: 0.2 }
  },
  {
    id: 'miner_vein', classId: 'miner', tier: 2, name: 'Vein Intuition',
    reqSkill: 'mining', reqLevel: 2, baseCost: 2, passiveNeed: 180,
    complements: ['forager_rootsense'], conflicts: ['chef_delicate'],
    effectText: 'Complements Forager Root Sense! +25% Iron & Crystal find.',
    modifiers: { crystalLuck: 0.25 }
  },
  {
    id: 'miner_blast', classId: 'miner', tier: 2, name: 'Heavy Quarry',
    reqSkill: 'mining', reqLevel: 3, baseCost: 2, passiveNeed: 220,
    complements: ['miner_basics'], conflicts: ['forager_rootsense', 'chef_delicate'],
    effectText: 'High-volume ore hauls (+40% stone/iron), softer conflict with delicate paths.',
    modifiers: { miningYield: 0.4 }
  },
  {
    id: 'miner_deepfocus', classId: 'miner', tier: 3, name: 'Subterranean Focus',
    reqSkill: 'mining', reqLevel: 4, baseCost: 3, passiveNeed: 320,
    complements: ['miner_vein'], conflicts: ['forager_canopy'],
    effectText: 'Boosts Mine Town Job payout +30% and rare Crystal drops.',
    modifiers: { townJobCoins: 0.3, crystalLuck: 0.2 }
  },

  // --- FARMER ---
  {
    id: 'farmer_basics', classId: 'farmer', tier: 1, name: 'Green Thumb',
    reqSkill: 'farming', reqLevel: 1, baseCost: 1, passiveNeed: 80,
    complements: [], conflicts: [],
    effectText: '+15% Farming XP and +25% faster crop growth.',
    modifiers: { farmingXp: 0.15, farmSpeed: 0.25 }
  },
  {
    id: 'farmer_harvest', classId: 'farmer', tier: 2, name: 'Bumper Harvest',
    reqSkill: 'farming', reqLevel: 2, baseCost: 2, passiveNeed: 180,
    complements: ['forager_basics'], conflicts: ['competitor_hype'],
    effectText: '+35% chance for double crops; complements Chef Farm-to-Table.',
    modifiers: { doubleCrop: 0.35 }
  },

  // --- CHEF ---
  {
    id: 'chef_basics', classId: 'chef', tier: 1, name: 'Home Hearth',
    reqSkill: 'cooking', reqLevel: 1, baseCost: 1, passiveNeed: 80,
    complements: [], conflicts: [],
    effectText: '+15% Cooking XP and +20% extra dish chance.',
    modifiers: { cookingXp: 0.15, doubleCook: 0.2 }
  },
  {
    id: 'chef_delicate', classId: 'chef', tier: 2, name: 'Delicate Palate',
    reqSkill: 'cooking', reqLevel: 2, baseCost: 2, passiveNeed: 190,
    complements: ['farmer_harvest', 'angler_basics'], conflicts: ['miner_vein', 'miner_blast'],
    effectText: 'Complements Farmer & Angler! Gourmet meals give +25% Cooking XP & extra Town Job coins.',
    modifiers: { cookingXp: 0.25, doubleCook: 0.25, townJobCoins: 0.18 }
  },

  // --- ANGLER ---
  {
    id: 'angler_basics', classId: 'angler', tier: 1, name: 'Lake Patience',
    reqSkill: 'fishing', reqLevel: 1, baseCost: 1, passiveNeed: 80,
    complements: [], conflicts: [],
    effectText: '+15% Fishing XP and steadier catches at Silver Lake.',
    modifiers: { fishingXp: 0.15, extraFish: 0.25 }
  },
  {
    id: 'angler_calm', classId: 'angler', tier: 2, name: 'Tide Rhythm',
    reqSkill: 'fishing', reqLevel: 2, baseCost: 2, passiveNeed: 180,
    complements: ['angler_basics'], conflicts: ['miner_blast'],
    effectText: '+20% Lake Pearl luck & complements Competitor Clutch Focus.',
    modifiers: { rareGather: 0.15, raceBonus: 0.1 }
  },

  // --- COMPETITOR ---
  {
    id: 'competitor_basics', classId: 'competitor', tier: 1, name: 'Track Instinct',
    reqSkill: 'racing', reqLevel: 1, baseCost: 1, passiveNeed: 80,
    complements: [], conflicts: [],
    effectText: '+15% Racing/Sports/Combat XP and stronger cheers.',
    modifiers: { racingXp: 0.15, raceBonus: 0.12 }
  },
  {
    id: 'competitor_hype', classId: 'competitor', tier: 2, name: 'Clutch Focus',
    reqSkill: 'racing', reqLevel: 2, baseCost: 2, passiveNeed: 190,
    complements: ['angler_calm'], conflicts: ['farmer_harvest'],
    effectText: 'Complements Angler Tide Rhythm! +20% Town Job & Derby rewards.',
    modifiers: { raceBonus: 0.2, townJobCoins: 0.15 }
  }
];

export function ensureSkillTree(gameState) {
  ensureSkills(gameState);
  if (!gameState.skillTree || typeof gameState.skillTree !== 'object') {
    gameState.skillTree = {
      unlocked: [],
      studyNodeId: 'forager_basics',
      passiveProgress: {}, // nodeId -> points accumulated
      mentorBuddyActive: false // True when playing alongside co-op peer or local skilled buddy
    };
  }
  if (!Array.isArray(gameState.skillTree.unlocked)) gameState.skillTree.unlocked = [];
  if (!gameState.skillTree.passiveProgress) gameState.skillTree.passiveProgress = {};
  return gameState.skillTree;
}

// Friend Mentor Buff: active when multiplayer peers are connected OR another pet/buddy is in the same zone
export function getMentorBonusInfo(gameState, peersOnline = 0, petsInCurrentZone = 0) {
  const tree = ensureSkillTree(gameState);
  const coOpActive = peersOnline > 0 || (gameState.clock?.activePlayers || 1) > 1;
  const buddyActive = petsInCurrentZone >= 2;
  const active = coOpActive || buddyActive;
  tree.mentorBuddyActive = active;

  if (coOpActive) {
    return {
      active: true,
      label: '🤝 Friend Mentor Buff (+55% Study & XP, -35% Conflict)',
      xpMult: 1.55,
      studyMult: 1.55,
      conflictRelief: 0.35
    };
  }
  if (buddyActive) {
    return {
      active: true,
      label: '🐾 Buddy Study Synergy (+25% Study & XP)',
      xpMult: 1.25,
      studyMult: 1.25,
      conflictRelief: 0.15
    };
  }
  return {
    active: false,
    label: 'Invite a friend or bring 2+ pets into a zone for Mentor Speed Buff!',
    xpMult: 1.0,
    studyMult: 1.0,
    conflictRelief: 0
  };
}

export function getNodeStatus(gameState, nodeId, mentorInfo = null) {
  const tree = ensureSkillTree(gameState);
  const skills = ensureSkills(gameState);
  const node = SKILL_NODES.find((n) => n.id === nodeId);
  if (!node) return null;

  const owned = tree.unlocked.includes(node.id);
  const activeComplements = node.complements.filter((id) => tree.unlocked.includes(id));
  const activeConflicts = node.conflicts.filter((id) => tree.unlocked.includes(id));

  const relief = mentorInfo?.conflictRelief || 0;
  let costMult = 1;
  let passiveRateMult = 1;

  if (activeComplements.length > 0) {
    costMult *= 0.75;
    passiveRateMult *= 1.3;
  }
  if (activeConflicts.length > 0) {
    // Soft conflict: harder to unlock, NEVER permanently locked!
    const penalty = 0.75 * (1 - relief);
    costMult *= 1 + penalty;
    passiveRateMult *= 0.6 + relief * 0.3;
  }

  const spCost = Math.max(1, Math.round(node.baseCost * costMult));
  const passiveNeed = Math.round(node.passiveNeed * costMult);
  const passiveCurrent = Math.min(passiveNeed, Math.round(tree.passiveProgress[node.id] || 0));
  const passivePct = Math.min(100, Math.round((passiveCurrent / passiveNeed) * 100));
  const skillLevel = skills[node.reqSkill]?.level || 1;
  const meetsLevel = skillLevel >= node.reqLevel;

  // Passive mastery at 100% lets you unlock for 0 SP even if conflicted!
  const freeViaPassive = passiveCurrent >= passiveNeed && meetsLevel;
  const canAffordSp = (gameState.skillPoints || 0) >= spCost && meetsLevel;

  return {
    node,
    owned,
    activeComplements,
    activeConflicts,
    spCost: freeViaPassive ? 0 : spCost,
    passiveNeed,
    passiveCurrent,
    passivePct,
    passiveRateMult,
    meetsLevel,
    freeViaPassive,
    canUnlock: !owned && (freeViaPassive || canAffordSp)
  };
}

export function setPassiveFocus(gameState, nodeId) {
  const tree = ensureSkillTree(gameState);
  if (tree.unlocked.includes(nodeId)) return false;
  if (!SKILL_NODES.some((n) => n.id === nodeId)) return false;
  tree.studyNodeId = nodeId;
  return true;
}

export function unlockSkillNode(gameState, nodeId, mentorInfo = null) {
  const status = getNodeStatus(gameState, nodeId, mentorInfo);
  if (!status || status.owned) return { ok: false, reason: 'Already unlocked.' };
  if (!status.meetsLevel) {
    return { ok: false, reason: `Requires ${status.node.reqSkill} Level ${status.node.reqLevel}.` };
  }
  if (!status.canUnlock) {
    return { ok: false, reason: `Need ${status.spCost} Skill Points (or reach 100% Passive Study).` };
  }

  const tree = ensureSkillTree(gameState);
  if (!status.freeViaPassive) {
    gameState.skillPoints -= status.spCost;
  }
  tree.unlocked.push(nodeId);
  if (tree.studyNodeId === nodeId) {
    const nextUnowned = SKILL_NODES.find((n) => !tree.unlocked.includes(n.id));
    tree.studyNodeId = nextUnowned ? nextUnowned.id : null;
  }

  pushMemory(
    gameState,
    `🌿 Unlocked [${status.node.name}]${status.freeViaPassive ? ' via Passive Mastery!' : ` (-${status.spCost} SP)`}`
  );
  return { ok: true, node: status.node };
}

export function tickPassiveLearning(dt, gameState, mentorInfo = null) {
  const tree = ensureSkillTree(gameState);
  if (!tree.studyNodeId || tree.unlocked.includes(tree.studyNodeId)) return false;

  const status = getNodeStatus(gameState, tree.studyNodeId, mentorInfo);
  if (!status) return false;

  const rate = 2.6 * status.passiveRateMult * (mentorInfo?.studyMult || 1);
  const prev = tree.passiveProgress[tree.studyNodeId] || 0;
  const next = Math.min(status.passiveNeed, prev + dt * rate);
  tree.passiveProgress[tree.studyNodeId] = next;

  return prev < status.passiveNeed && next >= status.passiveNeed;
}

export function getNodeModifier(gameState, modKey) {
  const tree = ensureSkillTree(gameState);
  let total = 0;
  for (const id of tree.unlocked) {
    const node = SKILL_NODES.find((n) => n.id === id);
    if (node?.modifiers && typeof node.modifiers[modKey] === 'number') {
      total += node.modifiers[modKey];
    }
  }
  return total;
}