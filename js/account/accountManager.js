import { getTotalSkillLevel } from '../progression/skills.js';

const ACCOUNTS_KEY = 'kibimori_accounts_v2';
const SESSION_KEY = 'kibimori_session_v2';
const SLOTS_PREFIX = 'kibimori_slots_v1_';
const SECURITY_KEY = 'kibimori_auth_guard_v1';

export const MAX_SAVE_SLOTS = 5;
export const EARLY_PLAYTEST_MESSAGE = 'Thank you for playtesting my game in its early stages :)';

export const TROPHY_DEFS = [
  { id: 'og_playtester', name: 'Early OG Playtester', icon: '🏅', desc: 'Joined Kibimori during early development testing.', badgeOnly: true },
  { id: 'first_hundred', name: 'Pocket Change', icon: '🪙', desc: 'Hold at least 220 coins in your purse.' },
  { id: 'skill_explorer', name: 'Skill Seeker', icon: '📈', desc: 'Reach a combined Skill Level of 12+.' },
  { id: 'dojo_winner', name: 'Friendly Brawler', icon: '🥊', desc: 'Win a friendly Sparring Dojo bout.' },
  { id: 'sports_star', name: 'All-Round Athlete', icon: '⚽', desc: 'Win a Sports match or Crown Gauntlet run.' },
  { id: 'town_builder', name: 'Town Pillar', icon: '🏗️', desc: 'Contribute to or earn a title on the Community Board.' },
  { id: 'generous_pal', name: 'Kind Neighbor', icon: '🎁', desc: 'Send a gift or complete a trade with a friend or islander.' }
];

function loadAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveAccounts(list) {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
  } catch {
    // Ignore
  }
}

function getGuardState() {
  try {
    const raw = localStorage.getItem(SECURITY_KEY);
    return raw ? JSON.parse(raw) : { failedAttempts: 0, lockedUntil: 0 };
  } catch {
    return { failedAttempts: 0, lockedUntil: 0 };
  }
}

function saveGuardState(st) {
  try {
    localStorage.setItem(SECURITY_KEY, JSON.stringify(st));
  } catch {
    // Ignore
  }
}

function make4CharTag(seedStr) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let tag = '';
  let cur = Math.abs(h) + Math.floor(Math.random() * 9999);
  for (let i = 0; i < 4; i++) {
    tag += chars[cur % chars.length];
    cur = Math.floor(cur / chars.length) + 17;
  }
  return tag;
}

async function derivePasswordHash(password, salt) {
  const payload = `${salt}:kibimori_sec_v2:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    h ^= payload.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

export function formatTaggedName(account) {
  if (!account) return 'Guest';
  return `${account.username}#${account.tag || '0000'}`;
}

export function getCurrentUser() {
  try {
    const sessionRaw = localStorage.getItem(SESSION_KEY);
    if (!sessionRaw) return null;
    const sess = JSON.parse(sessionRaw);
    if (!sess?.accountId || !sess?.expiresAt || Date.now() > sess.expiresAt) return null;
    const acc = loadAccounts().find((a) => a.id === sess.accountId);
    if (!acc) return null;
    return acc;
  } catch {
    return null;
  }
}

export function getAllAccountsPublic() {
  return loadAccounts().map((a) => ({
    id: a.id,
    username: a.username,
    tag: a.tag,
    fullTag: formatTaggedName(a),
    verified: Boolean(a.verified),
    isOG: Boolean(a.isOG),
    avatarStyle: a.avatarStyle || { color: '#ff9f9f', accessory: 'red_bandana', motto: 'Exploring Kibimori!' }
  }));
}

export async function signUpPlayer({ email, username, password, confirmPassword }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanUser = String(username || '').trim();
  const pass = String(password || '');
  const confirm = String(confirmPassword || '');

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, reason: 'Enter a valid recovery email address.' };
  }
  if (!/^[A-Za-z0-9_]{3,16}$/.test(cleanUser)) {
    return { ok: false, reason: 'Username must be 3–16 characters (letters, numbers, or _).' };
  }
  if (pass.length < 8) {
    return { ok: false, reason: 'Password must be at least 8 characters for better security.' };
  }
  if (pass !== confirm) {
    return { ok: false, reason: 'Passwords do not match.' };
  }

  const accounts = loadAccounts();
  if (accounts.some((a) => a.email === cleanEmail)) {
    return { ok: false, reason: 'An account with that recovery email already exists.' };
  }

  // Generate unique 4-char tag for username so duplicate names never collide (e.g. #1213, #AS31, #N1K4)
  let tag = make4CharTag(`${cleanUser}:${cleanEmail}:${Date.now()}`);
  let guard = 0;
  while (accounts.some((a) => a.username.toLowerCase() === cleanUser.toLowerCase() && a.tag === tag) && guard < 25) {
    tag = make4CharTag(`${cleanUser}:${guard}:${Math.random()}`);
    guard += 1;
  }

  const salt = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const passwordHash = await derivePasswordHash(pass, salt);
  const confirmToken = `KIBI-OG-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

  const acc = {
    id: `acc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    username: cleanUser,
    tag,
    email: cleanEmail,
    salt,
    passwordHash,
    verified: false,
    confirmToken,
    specialMessage: EARLY_PLAYTEST_MESSAGE,
    isOG: true, // Granted to all early playtest signups!
    friends: [],
    pendingInvites: [],
    avatarStyle: {
      color: '#ff9f9f',
      accessory: 'red_bandana',
      motto: 'Early playtester on Kibimori!'
    },
    createdAt: Date.now()
  };

  accounts.push(acc);
  saveAccounts(accounts);
  localStorage.setItem(SESSION_KEY, JSON.stringify({ accountId: acc.id, expiresAt: Date.now() + 7 * 86400_000 }));
  return { ok: true, account: acc };
}

export function confirmAccountToken(inputToken) {
  const acc = getCurrentUser();
  if (!acc) return { ok: false, reason: 'Sign in first to confirm your account.' };
  const clean = String(inputToken || '').trim().toUpperCase();
  if (clean && clean !== acc.confirmToken.toUpperCase()) {
    return { ok: false, reason: `Token mismatch — expected ${acc.confirmToken}.` };
  }

  const accounts = loadAccounts();
  const target = accounts.find((a) => a.id === acc.id);
  if (!target) return { ok: false, reason: 'Account not found.' };
  target.verified = true;
  saveAccounts(accounts);
  return { ok: true, message: `Email confirmed! ${EARLY_PLAYTEST_MESSAGE}` };
}

export async function signInPlayer({ identifier, password }) {
  const guard = getGuardState();
  if (guard.lockedUntil && Date.now() < guard.lockedUntil) {
    const secs = Math.ceil((guard.lockedUntil - Date.now()) / 1000);
    return { ok: false, reason: `Too many failed attempts. Locked for ${secs}s.` };
  }

  const ident = String(identifier || '').trim().toLowerCase();
  const pass = String(password || '');
  if (!ident || !pass) return { ok: false, reason: 'Enter your username (or Username#TAG / email) and password.' };

  const accounts = loadAccounts();
  const acc = accounts.find(
    (a) =>
      a.email === ident ||
      a.username.toLowerCase() === ident ||
      formatTaggedName(a).toLowerCase() === ident
  );

  const hash = acc ? await derivePasswordHash(pass, acc.salt) : '';
  if (!acc || hash !== acc.passwordHash) {
    const nextFails = (guard.failedAttempts || 0) + 1;
    const lockedUntil = nextFails >= 5 ? Date.now() + 30_000 : 0;
    saveGuardState({ failedAttempts: nextFails, lockedUntil });
    return { ok: false, reason: lockedUntil ? '5 failed attempts — locked for 30s.' : 'Invalid credentials.' };
  }

  saveGuardState({ failedAttempts: 0, lockedUntil: 0 });
  localStorage.setItem(SESSION_KEY, JSON.stringify({ accountId: acc.id, expiresAt: Date.now() + 7 * 86400_000 }));
  return { ok: true, account: acc };
}

export function signOutPlayer() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

export function deleteCurrentAccount() {
  const acc = getCurrentUser();
  if (!acc) return { ok: false, reason: 'No signed-in account to delete.' };

  const remaining = loadAccounts().filter((a) => a.id !== acc.id);
  saveAccounts(remaining);
  try {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(`${SLOTS_PREFIX}${acc.id}`);
    localStorage.removeItem(`kibimori_save_v4_${acc.id}`);
  } catch {
    // Ignore
  }
  return { ok: true, deletedName: formatTaggedName(acc) };
}

export function updateProfileCharacter({ color, accessory, motto }) {
  const acc = getCurrentUser();
  if (!acc) return false;
  const accounts = loadAccounts();
  const target = accounts.find((a) => a.id === acc.id);
  if (!target) return false;
  target.avatarStyle = {
    color: color || target.avatarStyle?.color || '#ff9f9f',
    accessory: accessory || target.avatarStyle?.accessory || 'red_bandana',
    motto: String(motto || '').trim().slice(0, 70) || 'Exploring Kibimori!'
  };
  saveAccounts(accounts);
  return true;
}

// --- FRIENDS LIST & INVITES ---
export function addFriendByTag(tagOrName) {
  const me = getCurrentUser();
  if (!me) return { ok: false, reason: 'Sign in to add friends.' };
  const query = String(tagOrName || '').trim().toLowerCase();
  if (!query) return { ok: false, reason: 'Enter a friend Username#TAG.' };

  const accounts = loadAccounts();
  const meRec = accounts.find((a) => a.id === me.id);
  const friendRec = accounts.find(
    (a) => a.id !== me.id && (formatTaggedName(a).toLowerCase() === query || a.username.toLowerCase() === query)
  );
  if (!friendRec) {
    return { ok: false, reason: 'No signed-up player found with that Username#TAG on this browser.' };
  }

  meRec.friends = Array.isArray(meRec.friends) ? meRec.friends : [];
  if (!meRec.friends.includes(friendRec.id)) meRec.friends.push(friendRec.id);
  friendRec.friends = Array.isArray(friendRec.friends) ? friendRec.friends : [];
  if (!friendRec.friends.includes(meRec.id)) friendRec.friends.push(meRec.id);
  saveAccounts(accounts);
  return { ok: true, msg: `Added ${formatTaggedName(friendRec)} to your Friends List!` };
}

export function sendFriendInvite(friendId, roomCode = '') {
  const me = getCurrentUser();
  if (!me) return { ok: false, reason: 'Sign in first.' };
  const accounts = loadAccounts();
  const target = accounts.find((a) => a.id === friendId);
  if (!target) return { ok: false, reason: 'Friend not found.' };
  target.pendingInvites = Array.isArray(target.pendingInvites) ? target.pendingInvites : [];
  target.pendingInvites.unshift({
    id: `inv_${Date.now().toString(36)}`,
    from: formatTaggedName(me),
    roomCode: roomCode || 'SOLO-HUB',
    sentAt: Date.now()
  });
  if (target.pendingInvites.length > 10) target.pendingInvites.length = 10;
  saveAccounts(accounts);
  return { ok: true, msg: `Sent island invite to ${formatTaggedName(target)}!` };
}

// --- UP TO 5 SAVE SLOTS PER ACCOUNT ---
export function listAccountSaveSlots(accountId = null) {
  const acc = accountId ? loadAccounts().find((a) => a.id === accountId) : getCurrentUser();
  const key = acc ? `${SLOTS_PREFIX}${acc.id}` : 'kibimori_slots_guest_v1';
  let slots = [];
  try {
    const raw = localStorage.getItem(key);
    slots = raw ? JSON.parse(raw) : [];
  } catch {
    slots = [];
  }
  return Array.from({ length: MAX_SAVE_SLOTS }, (_, i) => {
    const slotNum = i + 1;
    const found = Array.isArray(slots) ? slots.find((s) => s.slot === slotNum) : null;
    return found || { slot: slotNum, label: `Save Slot ${slotNum}`, updatedAt: null, coins: 0, day: 1, data: null };
  });
}

export function saveGameToSlot(slotNum, gameState, customLabel = '') {
  const n = Math.max(1, Math.min(MAX_SAVE_SLOTS, Number(slotNum) || 1));
  const acc = getCurrentUser();
  const key = acc ? `${SLOTS_PREFIX}${acc.id}` : 'kibimori_slots_guest_v1';
  const currentSlots = listAccountSaveSlots(acc?.id || null);

  const snapshot = {
    ...gameState,
    activeRace: null,
    activeSpar: null,
    activeSport: null,
    activeCourse: null,
    activeCasino: null
  };

  const next = currentSlots.map((s) =>
    s.slot === n
      ? {
          slot: n,
          label: String(customLabel || s.label || `Save Slot ${n}`).trim().slice(0, 24),
          updatedAt: Date.now(),
          coins: gameState.coins || 0,
          day: gameState.clock?.day || 1,
          data: snapshot
        }
      : s
  );

  try {
    localStorage.setItem(key, JSON.stringify(next));
    return { ok: true, slot: n };
  } catch {
    return { ok: false, reason: 'Could not write save slot (storage quota).' };
  }
}

export function deleteSaveSlot(slotNum) {
  const n = Math.max(1, Math.min(MAX_SAVE_SLOTS, Number(slotNum) || 1));
  const acc = getCurrentUser();
  const key = acc ? `${SLOTS_PREFIX}${acc.id}` : 'kibimori_slots_guest_v1';
  const currentSlots = listAccountSaveSlots(acc?.id || null).map((s) =>
    s.slot === n ? { slot: n, label: `Save Slot ${n}`, updatedAt: null, coins: 0, day: 1, data: null } : s
  );
  localStorage.setItem(key, JSON.stringify(currentSlots));
  return true;
}

// --- TROPHIES & BADGES ---
export function evaluateEarnedTrophies(gameState) {
  const acc = getCurrentUser();
  const earned = new Set();
  if (acc?.isOG !== false) earned.add('og_playtester');
  if ((gameState.coins || 0) >= 220) earned.add('first_hundred');
  if (getTotalSkillLevel(gameState) >= 12) earned.add('skill_explorer');
  if ((gameState.pets || []).some((p) => (p.combat?.wins || 0) >= 1)) earned.add('dojo_winner');
  if ((gameState.sportsMeta?.challengeWinsToday || 0) >= 1 || (gameState.giftsMeta?.tradesCompleted || 0) >= 1) {
    earned.add('sports_star');
  }
  const builtAny = Object.values(gameState.community?.projects || {}).some((p) => p.completed);
  if (builtAny || (gameState.community?.contributors?.You || 0) >= 15) earned.add('town_builder');
  if ((gameState.giftsMeta?.giftsSent || 0) >= 1 || (gameState.giftsMeta?.tradesCompleted || 0) >= 1) {
    earned.add('generous_pal');
  }
  return TROPHY_DEFS.map((t) => ({ ...t, unlocked: earned.has(t.id) }));
}