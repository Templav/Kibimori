const ACCOUNTS_KEY = 'kibimori_accounts_v1';
const SESSION_KEY = 'kibimori_session_v1';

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
    // Ignore storage quota errors
  }
}

async function hashPassword(password, salt) {
  const text = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export function getCurrentUser() {
  try {
    const id = localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    const acc = loadAccounts().find((a) => a.id === id);
    if (!acc) return null;
    return { id: acc.id, username: acc.username, email: acc.email, createdAt: acc.createdAt };
  } catch {
    return null;
  }
}

export function listRegisteredUsernames() {
  return loadAccounts().map((a) => a.username);
}

export async function signUpAccount({ email, username, password, confirmPassword }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanUser = String(username || '').trim();
  const pass = String(password || '');
  const confirm = String(confirmPassword || '');

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, reason: 'Please enter a valid recovery email address.' };
  }
  if (!/^[A-Za-z0-9_]{3,16}$/.test(cleanUser)) {
    return { ok: false, reason: 'Username must be 3–16 characters (letters, numbers, or _).' };
  }
  if (pass.length < 6) {
    return { ok: false, reason: 'Password must be at least 6 characters.' };
  }
  if (pass !== confirm) {
    return { ok: false, reason: 'Passwords do not match.' };
  }

  const accounts = loadAccounts();
  if (accounts.some((a) => a.username.toLowerCase() === cleanUser.toLowerCase())) {
    return { ok: false, reason: 'That username is already taken.' };
  }
  if (accounts.some((a) => a.email === cleanEmail)) {
    return { ok: false, reason: 'That recovery email is already registered.' };
  }

  const salt = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const passwordHash = await hashPassword(pass, salt);
  const account = {
    id: `acc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    username: cleanUser,
    email: cleanEmail,
    salt,
    passwordHash,
    createdAt: Date.now()
  };

  accounts.push(account);
  saveAccounts(accounts);
  localStorage.setItem(SESSION_KEY, account.id);
  return { ok: true, user: { id: account.id, username: account.username, email: account.email } };
}

export async function signInAccount({ identifier, password }) {
  const ident = String(identifier || '').trim().toLowerCase();
  const pass = String(password || '');
  if (!ident || !pass) {
    return { ok: false, reason: 'Enter your username/email and password.' };
  }

  const accounts = loadAccounts();
  const acc = accounts.find((a) => a.username.toLowerCase() === ident || a.email === ident);
  if (!acc) {
    return { ok: false, reason: 'No account found with that username or recovery email.' };
  }

  const hash = await hashPassword(pass, acc.salt);
  if (hash !== acc.passwordHash) {
    return { ok: false, reason: 'Incorrect password.' };
  }

  localStorage.setItem(SESSION_KEY, acc.id);
  return { ok: true, user: { id: acc.id, username: acc.username, email: acc.email } };
}

export function signOutAccount() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

export function getRecoveryHint(identifier) {
  const ident = String(identifier || '').trim().toLowerCase();
  if (!ident) return { ok: false, reason: 'Enter your username or recovery email first.' };
  const acc = loadAccounts().find((a) => a.username.toLowerCase() === ident || a.email === ident);
  if (!acc) return { ok: false, reason: 'Account not found on this browser.' };
  const [localPart, domain] = acc.email.split('@');
  const masked = `${localPart.slice(0, 2)}***@${domain}`;
  return { ok: true, message: `Account "${acc.username}" is linked to recovery email ${masked}.` };
}