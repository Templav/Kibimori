let soundEnabled = true;
let audioCtx = null;
let unlocked = false;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  return audioCtx;
}

if (typeof window !== 'undefined') {
  const unlock = () => {
    unlocked = true;
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });
}

export function isSoundEnabled() {
  return soundEnabled;
}

export function toggleSound() {
  soundEnabled = !soundEnabled;
  if (soundEnabled) {
    unlocked = true;
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }
  return soundEnabled;
}

export function playBlip(pet, freqMultiplier = 1, duration = 0.08) {
  if (!soundEnabled || !unlocked) return;
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = pet.personality.chaos > 65 ? 'sawtooth' : 'triangle';
  const base = pet.dna.voicePitch * freqMultiplier;
  osc.frequency.setValueAtTime(base, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(base * 1.25, ctx.currentTime + duration);

  gain.gain.setValueAtTime(0.06, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export function speak(pet, text, pitch = 1) {
  pet.runtime.bubbleText = text;
  pet.runtime.bubbleTimer = 3.2;
  playBlip(pet, pitch, 0.09);
}