import { createInitialClock } from './clock.js';
import { eventBus } from './events.js';
import { createPetRecord } from './petSchema.js';
import { clampStat } from './utils.js';
import { clampToIsland } from '../map/worldGrid.js';
import { ISLAND_SPOTS } from '../map/zones.js';

export const SCHEMA_VERSION = 4;
export const MAX_PETS = 6;
const GUEST_SAVE_KEY = 'kibimori_save_v4';
const LEGACY_KEYS = ['kibimori_save_v3', 'kibimori_save_v2', 'kibimori_save_v1', 'kibimori_save', 'kibimoriState'];

function getActiveSaveKey(accountId = null) {
  return accountId ? ` ${GUEST_SAVE_KEY}_ ` : GUEST_SAVE_KEY;
}

function initPetExtras(pet) {
  if (!pet.equipped || typeof pet.equipped !== 'object') {
    pet.equipped = { head: null, face: null, neck: null };
  }
  if (!pet.raceStats || typeof pet.raceStats !== 'object') {
    pet.raceStats = { speed: 12, stamina: 12, grit: 10, wins: 0, races: 0 };
  }
  if (!pet.tastes || typeof pet.tastes !== 'object') {
    pet.tastes = {};
  }
}

export function createDefaultState() {
  const plaza = ISLAND_SPOTS.plaza;
  const p1 = createPetRecord(0, plaza.wx - 70, plaza.wy + 10);
  const p2 = createPetRecord(1, plaza.wx + 80, plaza.wy + 25);
  initPetExtras(p1);
  initPetExtras(p2);

  return {
    schemaVersion: SCHEMA_VERSION,
    coins: 160,
    skillPoints: 2,
    selectedId: p1.id,
    clock: createInitialClock('kibimori-island'),
    pets: [p1, p2],
    relations: {},
    memories: [
      { time: 'Day 1 · 08:00', text: `${p1.dna.name} and ${p2.dna.name} moved into Kibimori Town Hub!` }
    ],
    backpack: {
      items: {
        riceball: 3,
        strawberry_mochi: 2,
        speed_treat: 1,
        red_bandana: 1,
        crystal_shell: 1,
        timber: 4,
        stone_chunk: 3
      }
    },
    auction: null,
    skills: null,
    skillTree: null,
    community: null,
    giftsMeta: null,
    apartment: {
      theme: 'oak',
      placedDecor: [],
      restingPetIds: []
    },
    farm: {
      tiles: {},
      plots: Array.from({ length: 6 }, (_, i) => ({ id: i, state: 'empty', crop: null, progress: 0, watered: false }))
    },
    inventory: { seeds: { turnip: 4, sunberry: 2 }, crops: {} }
  };
}

export function migrateSave(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.pets) || raw.pets.length === 0) {
    return createDefaultState();
  }

  const migrated = { ...raw };
  const fromVersion = Number(migrated.schemaVersion || 1);
  const plaza = ISLAND_SPOTS.plaza;

  if (!migrated.clock || typeof migrated.clock !== 'object') {
    migrated.clock = createInitialClock('kibimori-island');
  } else {
    migrated.clock = {
      ...createInitialClock(migrated.clock.worldSeed || 'kibimori-island'),
      ...migrated.clock,
      sleepVotes: Array.isArray(migrated.clock.sleepVotes) ? migrated.clock.sleepVotes : []
    };
  }

  if (typeof migrated.skillPoints !== 'number') migrated.skillPoints = 2;

  if (!migrated.backpack || !migrated.backpack.items) {
    migrated.backpack = {
      items: { riceball: 3, strawberry_mochi: 2, speed_treat: 1, red_bandana: 1, timber: 4, stone_chunk: 3 }
    };
  }

  if (!migrated.apartment) {
    migrated.apartment = { theme: 'oak', placedDecor: [], restingPetIds: [] };
  }

  if (!migrated.farm) migrated.farm = { tiles: {}, plots: [] };
  if (!Array.isArray(migrated.farm.plots) || migrated.farm.plots.length < 6) {
    migrated.farm.plots = Array.from({ length: 6 }, (_, i) => ({
      id: i, state: 'empty', crop: null, progress: 0, watered: false
    }));
  }

  if (!migrated.inventory) migrated.inventory = { seeds: { turnip: 4, sunberry: 2 }, crops: {} };
  if (!migrated.relations) migrated.relations = {};
  if (!Array.isArray(migrated.memories)) migrated.memories = [];

  migrated.pets.forEach((pet, idx) => {
    if (!pet.runtime) pet.runtime = {};
    initPetExtras(pet);
    if (fromVersion < 2 || !Number.isFinite(pet.runtime.x) || pet.runtime.x < 420) {
      pet.runtime.x = plaza.wx + (idx - 0.5) * 90;
      pet.runtime.y = plaza.wy + (idx % 2) * 50 - 20;
    }
    const safe = clampToIsland(pet.runtime.x, pet.runtime.y);
    pet.runtime.x = safe.x;
    pet.runtime.y = safe.y;
    pet.runtime.targetX = safe.x;
    pet.runtime.targetY = safe.y;
    if (!pet.runtime.state || ['WORKING', 'RACING', 'SPARRING', 'PLAYING_SPORT', 'OBSTACLE_RUN'].includes(pet.runtime.state)) {
      pet.runtime.state = 'WANDERING';
      pet.runtime.job = null;
    }
    pet.runtime.stateTimer = pet.runtime.stateTimer ?? 2.0;
    pet.runtime.bouncePhase = pet.runtime.bouncePhase ?? 0;
    pet.runtime.bubbleTimer = pet.runtime.bubbleTimer ?? 0;
    pet.runtime.socialCooldown = pet.runtime.socialCooldown ?? 0;
  });

  if (!migrated.pets.some((p) => p.id === migrated.selectedId)) {
    migrated.selectedId = migrated.pets[0].id;
  }

  migrated.schemaVersion = SCHEMA_VERSION;
  return migrated;
}

export function loadGame(accountId = null) {
  const key = getActiveSaveKey(accountId);
  try {
    const raw = localStorage.getItem(key);
    if (raw) return migrateSave(JSON.parse(raw));

    // If newly signed in and this account has no save yet, migrate existing guest save if present
    if (key !== GUEST_SAVE_KEY) {
      const guestRaw = localStorage.getItem(GUEST_SAVE_KEY);
      if (guestRaw) {
        const adopted = migrateSave(JSON.parse(guestRaw));
        saveGame(adopted, accountId);
        return adopted;
      }
    }

    for (const legKey of LEGACY_KEYS) {
      const legacy = localStorage.getItem(legKey);
      if (legacy) {
        const upgraded = migrateSave(JSON.parse(legacy));
        saveGame(upgraded, accountId);
        return upgraded;
      }
    }
  } catch {
    // Fallback cleanly
  }
  const fresh = createDefaultState();
  saveGame(fresh, accountId);
  return fresh;
}

export function saveGame(gameState, accountId = null) {
  const key = getActiveSaveKey(accountId);
  try {
    const copy = {
      ...gameState,
      activeRace: null,
      activeSpar: null,
      activeSport: null,
      activeCourse: null,
      activeCasino: null
    };
    localStorage.setItem(key, JSON.stringify(copy));
  } catch {
    // Ignore quota errors
  }
}

export function getSelectedPet(gameState) {
  return gameState.pets.find((p) => p.id === gameState.selectedId) || gameState.pets[0];
}

export function driftTrait(pet, key, delta) {
  if (!pet?.personality || typeof pet.personality[key] !== 'number') return;
  pet.personality[key] = clampStat(pet.personality[key] + delta);
}

export function pushMemory(gameState, text) {
  const c = gameState.clock;
  const total = Math.floor(c?.minuteOfDay ?? 480) % 1440;
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(Math.floor((total % 60) / 5) * 5).padStart(2, '0');
  const time = c ? `Day ${c.day} · ${hh}:${mm}` : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  gameState.memories.unshift({ time, text });
  if (gameState.memories.length > 45) gameState.memories.length = 45;
  eventBus.emit('memory:added', { time, text });
}

export function downloadSaveFile(state = null, customFilename = null) {
  let snapshot = state;
  if (!snapshot) {
    try {
      snapshot = typeof loadGame === 'function' ? loadGame() : createDefaultState();
    } catch {
      snapshot = createDefaultState();
    }
  }

  let activeGuest = 'Guest';
  try {
    const rawGuest = localStorage.getItem('kibimori_active_guest_v1');
    if (rawGuest && rawGuest.trim()) activeGuest = rawGuest.trim();
  } catch {
    // Ignore storage errors
  }

  const payload = {
    game: 'Kibimori',
    version: '0.5.2-pre-alpha',
    storageMode: 'local-guest-export',
    exportedAt: new Date().toISOString(),
    guestProfile: activeGuest,
    state: snapshot
  };

  const jsonText = JSON.stringify(payload, null, 2);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const safeGuest = activeGuest.toLowerCase().replace(/[^a-z0-9_-]+/g, '_') || 'guest';
  const filename = customFilename || `kibimori-save-${safeGuest}-${stamp}.json`;

  if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return { ok: false, filename, json: jsonText };
  }

  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return { ok: true, filename, bytes: blob.size };
}
