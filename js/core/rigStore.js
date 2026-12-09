const DB_NAME = 'kibimori_rigs_db';
const STORE_NAME = 'rigs';

const rigCache = new Map();
const imageCache = new Map(); // rigId -> { partId: HTMLImageElement }

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function loadImg(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

async function hydrateRigImages(rig) {
  if (!rig || !rig.id) return;
  const map = {};
  if (rig.flatImage) {
    const img = await loadImg(rig.flatImage);
    if (img) map._flat = img;
  }
  for (const part of rig.parts || []) {
    if (part.imageData) {
      const img = await loadImg(part.imageData);
      if (img) map[part.id] = img;
    }
  }
  imageCache.set(rig.id, map);
}

export async function preloadAllRigs() {
  try {
    const db = await openDb();
    if (!db) return;
    const all = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    for (const rig of all) {
      rigCache.set(rig.id, rig);
      await hydrateRigImages(rig);
    }
  } catch {
    // Non-fatal if IndexedDB is blocked
  }
}

export async function saveCustomRig(rig) {
  if (!rig || !rig.id) return false;
  rigCache.set(rig.id, rig);
  await hydrateRigImages(rig);
  try {
    const db = await openDb();
    if (!db) return true;
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(rig);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Keep in-memory cache even if storage fails
  }
  return true;
}

export function getCachedRig(rigId) {
  return rigId ? rigCache.get(rigId) || null : null;
}

export function getCachedRigImages(rigId) {
  return rigId ? imageCache.get(rigId) || null : null;
}