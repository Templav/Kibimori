let enabled = true;
let context = null;

function ensureContext() {
  if (!context) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    context = new AudioCtx();
  }
  if (context.state === 'suspended') {
    context.resume();
  }
  return context;
}

export function isAudioEnabled() {
  return enabled;
}

export function toggleAudio() {
  enabled = !enabled;
  return enabled;
}

export function playPetBlip(pet, pitchScale = 1, durationSec = 0.08) {
  if (!enabled) return;
  const ctx = ensureContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = pet.personality.chaos > 65 ? 'sawtooth' : 'triangle';
  const startFreq = pet.dna.voicePitch * pitchScale;
  osc.frequency.setValueAtTime(startFreq, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(startFreq * 1.25, ctx.currentTime + durationSec);

  gain.gain.setValueAtTime(0.06, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + durationSec);
}