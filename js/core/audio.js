let __kibimoriGestureReady = false;
let __kibimoriPendingAudioInit = false;
if (typeof window !== 'undefined') {
  const __kibimoriOnGesture = () => {
    if (__kibimoriGestureReady) return;
    __kibimoriGestureReady = true;
    if (__kibimoriPendingAudioInit && typeof applyAudioSettings === "function") {
      __kibimoriPendingAudioInit = false;
      try { applyAudioSettings(); } catch {}
    }
  };
  window.addEventListener('pointerdown', __kibimoriOnGesture, { capture: true, passive: true });
  window.addEventListener('keydown', __kibimoriOnGesture, { capture: true, passive: true });
}
let __kibimoriUserGestureSeen = false;
if (typeof window !== 'undefined') {
  const markGesture = () => { __kibimoriUserGestureSeen = true; };
  window.addEventListener('pointerdown', markGesture, { passive: true });
  window.addEventListener('keydown', markGesture, { passive: true });
}
import { getSettings, saveSettings } from './settings.js';

export const UI_SFX_PACKS = [
  'organic',
  'soft',
  'arcade',
  'zen',
  'rubber',
  'glass',
  'minimal',
  'dreamy',
  'mechanical',
  'cinematic',
  'scifi',
  'studio'
];

const PLINKFX_CDN = 'https://cdn.jsdelivr.net/npm/plinkfx@0/+esm';
const UISFX_CDN = 'https://cdn.jsdelivr.net/npm/uisfx@0.4.0/+esm';

let audioCtx = null;
let unlocked = false;
let ambientTimer = null;
let plinkMod = null;
let uiPlayer = null;
let libsLoading = false;
let customCueUrls = {};
const htmlAudioCache = new Map();

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  return audioCtx;
}

function getEffectiveGain(channel = 'sfx') {
  const s = getSettings().audio;
  if (s.muted) return 0;
  const master = Math.max(0, Math.min(1, s.masterVolume ?? 0.85));
  if (channel === 'ambience') {
    if (!s.ambienceEnabled) return 0;
    return master * Math.max(0, Math.min(1, s.ambienceVolume ?? 0.35));
  }
  return master * Math.max(0, Math.min(1, s.sfxVolume ?? 0.9));
}

async function loadSoundManifest() {
  try {
    const res = await fetch('./assets/sounds.json');
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.cues && typeof data.cues === 'object') {
      customCueUrls = data.cues;
    }
  } catch {
    // Optional manifest
  }
}

async function initExternalAudioLibs() {
  if (libsLoading || typeof window === 'undefined') return;
  libsLoading = true;
  await loadSoundManifest();

  // Lazy-load plinkfx (CC0 game SFX as code) & uisfx (12 semantic UI packs) with full offline safety
  const dynamicImport = (url) => import(url);

  try {
    const mod = await dynamicImport(PLINKFX_CDN);
    if (mod && typeof mod.play === 'function') {
      plinkMod = mod;
      if (typeof plinkMod.unlockAudio === 'function') plinkMod.unlockAudio();
      if (typeof plinkMod.preload === 'function') {
        plinkMod.preload(['coin', 'jump', 'hit', 'powerup', 'click']);
      }
    }
  } catch {
    plinkMod = null;
  }

  try {
    const umod = await dynamicImport(UISFX_CDN);
    if (umod && typeof umod.createUISFX === 'function') {
      const s = getSettings().audio;
      uiPlayer = umod.createUISFX({
        pack: s.uiSfxPack || 'organic',
        volume: getEffectiveGain('sfx'),
        enabled: !s.muted
      });
      if (typeof uiPlayer.unlock === 'function') await uiPlayer.unlock();
    }
  } catch {
    uiPlayer = null;
  }

  syncExternalVolumes();
}

function syncExternalVolumes() {
  const s = getSettings().audio;
  const sfxVol = getEffectiveGain('sfx');
  if (plinkMod) {
    try {
      if (typeof plinkMod.muted === 'function') plinkMod.muted(Boolean(s.muted));
      if (typeof plinkMod.volume === 'function') plinkMod.volume(sfxVol);
    } catch {
      // Ignore
    }
  }
  if (uiPlayer) {
    try {
      if (typeof uiPlayer.setPack === 'function' && s.uiSfxPack) uiPlayer.setPack(s.uiSfxPack);
      if (typeof uiPlayer.setVolume === 'function') uiPlayer.setVolume(sfxVol);
      if (typeof uiPlayer.setEnabled === 'function') uiPlayer.setEnabled(!s.muted);
    } catch {
      // Ignore
    }
  }
}

function playManifestCue(cueName, vol) {
  const url = customCueUrls?.[cueName];
  if (!url) return false;
  try {
    let base = htmlAudioCache.get(url);
    if (!base) {
      base = new Audio(url);
      base.crossOrigin = 'anonymous';
      htmlAudioCache.set(url, base);
    }
    const clone = base.cloneNode();
    clone.volume = Math.max(0, Math.min(1, vol));
    clone.play().catch(() => {});
    return true;
  } catch {
    return false;
  }
}

function playSynthTone(freq = 520, endFreq = 640, duration = 0.06, type = 'triangle', gainScale = 0.05) {
  const vol = getEffectiveGain('sfx');
  if (!unlocked || vol <= 0.005) return;
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), ctx.currentTime + duration);

  gain.gain.setValueAtTime(gainScale * vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration + 0.01);
}

function startAmbientLoop() {
  if (ambientTimer || typeof window === 'undefined') return;
  const notes = [261.63, 329.63, 392.0, 440.0, 523.25, 392.0, 329.63, 293.66];
  let step = 0;
  ambientTimer = window.setInterval(() => {
    if (!unlocked) return;
    const vol = getEffectiveGain('ambience');
    if (vol <= 0.005) return;
    const ctx = getAudioContext();
    if (!ctx || ctx.state !== 'running') return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(notes[step % notes.length], ctx.currentTime);
    step += 1;

    const peak = 0.024 * vol;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(peak, ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.95);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.0);
  }, 1500);
}

if (typeof window !== 'undefined') {
  const unlock = () => {
    unlocked = true;
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') (__kibimoriUserGestureSeen ? (__kibimoriGestureReady ? ctx.resume().catch(() => {}) : Promise.resolve()) : Promise.resolve()).catch(() => {});
    startAmbientLoop();
    initExternalAudioLibs();
  };
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });
}

export function isSoundEnabled() {
  return !getSettings().audio.muted;
}

export function toggleSound() {
  const settings = getSettings();
  settings.audio.muted = !settings.audio.muted;
  saveSettings(settings);
  if (!settings.audio.muted) {
    unlocked = true;
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') (__kibimoriUserGestureSeen ? (__kibimoriGestureReady ? ctx.resume().catch(() => {}) : Promise.resolve()) : Promise.resolve()).catch(() => {});
    startAmbientLoop();
  }
  syncExternalVolumes();
  return !settings.audio.muted;
}

export function applyAudioSettings() {
  if (!__kibimoriGestureReady) { __kibimoriPendingAudioInit = true; return; }
  if (!getSettings().audio.muted && unlocked) {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') (__kibimoriUserGestureSeen ? (__kibimoriGestureReady ? ctx.resume().catch(() => {}) : Promise.resolve()) : Promise.resolve()).catch(() => {});
    startAmbientLoop();
  }
  syncExternalVolumes();
}

// Semantic UI SFX powered by uisfx (with local synth fallback)
export function playUiCue(cue = 'press') {
  const vol = getEffectiveGain('sfx');
  if (!unlocked || vol <= 0.005) return;
  if (playManifestCue(cue, vol)) return;

  if (uiPlayer && typeof uiPlayer.play === 'function') {
    try {
      uiPlayer.play(cue);
      return;
    } catch {
      // Fall through to synth
    }
  }

  if (cue === 'success' || cue === 'complete') {
    playSynthTone(520, 780, 0.09, 'triangle', 0.055);
  } else if (cue === 'error' || cue === 'warning') {
    playSynthTone(240, 160, 0.11, 'sawtooth', 0.045);
  } else {
    playSynthTone(540, 620, 0.05, 'triangle', 0.045);
  }
}

// Game SFX powered by plinkfx (with SFXMint manifest priority & local synth fallback)
export function playGameSfx(name = 'coin', opts = {}) {
  const vol = getEffectiveGain('sfx');
  if (!unlocked || vol <= 0.005) return;
  if (playManifestCue(name, vol)) return;

  const plinkAlias = {
    'slot-spin': 'click',
    'slot-stop': 'pickup',
    'roulette-tick': 'click',
    jackpot: 'powerup',
    parry: 'powerup',
    cheer: 'coin'
  };

  if (plinkMod && typeof plinkMod.play === 'function') {
    try {
      const target = plinkAlias[name] || name;
      plinkMod.play(target, { volume: vol * (opts.volume ?? 0.85), rate: opts.rate ?? 1, cooldown: opts.cooldown ?? 0.03 });
      return;
    } catch {
      // Fall through to synth
    }
  }

  // Deterministic local fallback recipes
  if (name === 'coin' || name === 'cheer') {
    playSynthTone(680, 1020, 0.08, 'triangle', 0.06);
  } else if (name === 'jackpot' || name === 'powerup' || name === 'parry') {
    playSynthTone(523, 784, 0.09, 'triangle', 0.06);
    setTimeout(() => playSynthTone(784, 1046, 0.12, 'triangle', 0.06), 75);
  } else if (name === 'slot-stop' || name === 'roulette-tick') {
    playSynthTone(380, 290, 0.035, 'square', 0.035);
  } else if (name === 'hit') {
    playSynthTone(210, 95, 0.09, 'sawtooth', 0.06);
  } else if (name === 'jump') {
    playSynthTone(340, 620, 0.08, 'sine', 0.055);
  } else {
    playSynthTone(520, 620, 0.05, 'triangle', 0.045);
  }
}

export function playUiClick(freq = 540) {
  const vol = getEffectiveGain('sfx');
  if (!unlocked || vol <= 0.005) return;
  if (uiPlayer && typeof uiPlayer.play === 'function') {
    try {
      const cue = freq >= 760 ? 'success' : freq <= 340 ? 'warning' : 'press';
      uiPlayer.play(cue);
      return;
    } catch {
      // Fall back to synth
    }
  }
  playSynthTone(freq, freq * 1.18, 0.05, 'triangle', 0.045);
}

export function playBlip(pet, freqMultiplier = 1, duration = 0.08) {
  const vol = getEffectiveGain('sfx');
  if (!unlocked || vol <= 0.005) return;
  const base = (pet?.dna?.voicePitch || 340) * freqMultiplier;
  const type = (pet?.personality?.chaos || 40) > 65 ? 'sawtooth' : 'triangle';
  playSynthTone(base, base * 1.25, duration, type, 0.055);
}

export function speak(pet, text, pitch = 1) {
  if (!pet?.runtime) return;
  pet.runtime.bubbleText = text;
  pet.runtime.bubbleTimer = 3.2;
  playBlip(pet, pitch, 0.09);
}