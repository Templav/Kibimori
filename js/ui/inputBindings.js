import { speak, toggleSound } from '../core/audio.js';
import { STARTER_PRESETS, createPetRecord } from '../core/petSchema.js';
import {
  MAX_PETS,
  createDefaultState,
  driftTrait,
  getSelectedPet,
  pushMemory,
  saveGame
} from '../core/state.js';
import { clampStat } from '../core/utils.js';
import { handleShiftInput, startJobShift } from '../jobs/shifts.js';
import { ISLAND_SPOTS } from '../map/islandMap.js';

export function bindGameInputs({
  canvas,
  getState,
  setState,
  getCycleSeconds = () => 0,
  ballRef,
  refreshAll,
  renderHUD,
  renderJobOverlay,
  onMicroInput
}) {
  const dispatchMicro = (inputType, keyValue = '') => {
    const gameState = getState();
    const pet = getSelectedPet(gameState);
    const changed = handleShiftInput(gameState, pet, inputType, keyValue);
    if (changed) {
      refreshAll();
      saveGame(gameState);
    } else {
      renderJobOverlay(gameState, onMicroInput);
    }
  };

  document.getElementById('actClean').onclick = () => {
    const gameState = getState();
    const pet = getSelectedPet(gameState);
    if (gameState.coins < 5) {
      speak(pet, 'Need 5 coins!', 0.8);
      return;
    }
    gameState.coins -= 5;
    pet.stats.hygiene = 100;
    pet.stats.happiness = clampStat(pet.stats.happiness + 6);
    driftTrait(pet, 'neatness', 3);
    speak(pet, 'Fresh & clean! ✨', 1.3);
    pushMemory(gameState, `${pet.dna.name} got a scrub bath (-5c).`);
    refreshAll();
    saveGame(gameState);
  };

  document.getElementById('actPlay').onclick = () => {
    const gameState = getState();
    const pet = getSelectedPet(gameState);
    if (pet.runtime.state === 'WORKING' || pet.runtime.state === 'SLEEPING') {
      speak(pet, 'Not right now!', 0.8);
      return;
    }
    if (pet.stats.energy < 15) {
      speak(pet, 'Too tired...', 0.75);
      return;
    }
    if (gameState.coins < 5) {
      speak(pet, 'Need 5 coins!', 0.8);
      return;
    }
    gameState.coins -= 5;
    ballRef.current = {
      x: Math.random() * (canvas.width - 140) + 70,
      y: Math.random() * (canvas.height - 150) + 90,
      vx: (Math.random() - 0.5) * 190,
      vy: (Math.random() - 0.5) * 190
    };
    pet.runtime.state = 'CHASING_BALL';
    pet.runtime.stateTimer = 7;
    driftTrait(pet, 'energy', 2.5);
    driftTrait(pet, 'social', 1.5);
    speak(pet, 'Ball time! 🎾', 1.35);
    refreshAll();
    saveGame(gameState);
  };

  document.getElementById('actNap').onclick = () => {
    const gameState = getState();
    const pet = getSelectedPet(gameState);
    if (pet.runtime.state === 'WORKING') {
      speak(pet, 'Finish shift first!', 0.85);
      return;
    }
    if (pet.runtime.state === 'SLEEPING') {
      pet.runtime.state = 'WANDERING';
      pet.runtime.stateTimer = 2.5;
      speak(pet, 'Up and at em!', 1.15);
    } else {
      pet.runtime.state = 'SLEEPING';
      pet.runtime.stateTimer = 999;
      speak(pet, 'Zzz... 💤', 0.8);
    }
    renderHUD(gameState);
  };

  document.getElementById('actWork').onclick = () => {
    const gameState = getState();
    const pet = getSelectedPet(gameState);
    const jobId = document.getElementById('jobSelect').value;
    if (startJobShift(gameState, pet, jobId, canvas.width, canvas.height, getCycleSeconds())) {
      refreshAll();
      saveGame(gameState);
    }
  };

  window.addEventListener('keydown', (e) => {
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'SELECT') return;
    const gameState = getState();
    const pet = getSelectedPet(gameState);
    if (pet?.runtime?.state !== 'WORKING') return;

    if (e.key === ' ') {
      e.preventDefault();
      dispatchMicro('key', ' ');
    } else if (['1', '2', '3', '4'].includes(e.key)) {
      dispatchMicro('key', e.key);
    }
  });

  document.getElementById('btnTeach').onclick = () => {
    const gameState = getState();
    const pet = getSelectedPet(gameState);
    const input = document.getElementById('inputPhrase');
    const val = input.value.trim();
    if (!val) return;
    if (!pet.catchphrases.includes(val)) {
      pet.catchphrases.push(val);
      if (pet.catchphrases.length > 6) pet.catchphrases.shift();
    }
    input.value = '';
    speak(pet, `"${val}"!`, 1.25);
    pushMemory(gameState, `${pet.dna.name} learned "${val}".`);
    refreshAll();
    saveGame(gameState);
  };

  document.getElementById('btnAddPet').onclick = () => {
    const gameState = getState();
    if (gameState.pets.length >= MAX_PETS) {
      alert(`Max ${MAX_PETS} islanders right now.`);
      return;
    }
    if (gameState.coins < 25) {
      alert('Need 25 coins to welcome a new islander.');
      return;
    }
    gameState.coins -= 25;
    const idx = gameState.pets.length;
    const newPet = createPetRecord(idx, 160 + idx * 80, 220 + (idx % 2) * 70);
    if (idx >= STARTER_PRESETS.length) {
      newPet.dna.name = `${newPet.dna.name}_${idx + 1}`;
    }
    gameState.pets.push(newPet);
    gameState.selectedId = newPet.id;
    pushMemory(gameState, `${newPet.dna.name} joined the island (-25c).`);
    speak(newPet, 'Hello island! 👋', 1.25);
    refreshAll();
    saveGame(gameState);
  };

  document.getElementById('btnSound').onclick = (e) => {
    const enabled = toggleSound();
    e.target.textContent = enabled ? '🔊 ON' : '🔇 OFF';
  };

  document.getElementById('btnReset').onclick = () => {
    if (confirm('Reset island, coins, and all islanders?')) {
      const fresh = createDefaultState();
      setState(fresh);
      ballRef.current = null;
      saveGame(fresh);
      refreshAll();
    }
  };

  canvas.addEventListener('click', (e) => {
    const gameState = getState();
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    let closestPet = null;
    let bestDist = 46;
    for (const pet of gameState.pets) {
      const d = Math.hypot(pet.runtime.x - cx, pet.runtime.y - cy);
      if (d < bestDist) {
        bestDist = d;
        closestPet = pet;
      }
    }
    if (closestPet) {
      gameState.selectedId = closestPet.id;
      refreshAll();
      return;
    }

    for (const spot of Object.values(ISLAND_SPOTS)) {
      const sx = spot.nx * canvas.width;
      const sy = spot.ny * canvas.height;
      if (Math.hypot(sx - cx, sy - cy) < 34) {
        const pet = getSelectedPet(gameState);
        if (pet.runtime.state !== 'WORKING' && pet.runtime.state !== 'SLEEPING') {
          pet.runtime.spotId = spot.id;
          pet.runtime.targetX = sx;
          pet.runtime.targetY = sy;
          pet.runtime.state = 'GOING_TO_SPOT';
          pet.runtime.stateTimer = 7;
          speak(pet, `Heading to ${spot.label}!`, 1.15);
        }
        return;
      }
    }
  });

  return dispatchMicro;
}