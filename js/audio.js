/**
 * KIBIMORI v0.2 — Web Audio Synth Voice Blips
 */

let soundEnabled = true;
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

export function isSoundEnabled() {
  return soundEnabled;
}

export function toggleSound() {
  soundEnabled = !soundEnabled;
  return soundEnabled;
}

export function playBlip(pet, freqMultiplier = 1, duration = 0.08) {
  if (!soundEnabled) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = pet.personality.chaos > 65 ? 'sawtooth' : 'triangle';
  const base = pet.dna.voicePitch * freqMultiplier;
  osc.frequency.setValueAtTime(base, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(base * 1.25, audioCtx.currentTime + duration);

  gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}