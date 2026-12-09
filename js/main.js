import { speak, toggleSound } from './core/audio.js';
import { STARTER_PRESETS, createPetRecord } from './core/petSchema.js';
import {
  MAX_PETS,
  createDefaultState,
  driftTrait,
  getSelectedPet,
  loadGame,
  pushMemory,
  saveGame
} from './core/state.js';
import { clampStat } from './core/utils.js';
import { feedPet } from './food/feeding.js';
import { startJobShift } from './jobs/shifts.js';
import { drawIsland } from './render/canvas2d.js';
import { updateIslandSimulation } from './social/spots.js';
import { setupCreatorModal } from './ui/creatorModal.js';
import {
  renderHUD,
  renderMemories,
  renderPersonality,
  renderPetTabs,
  renderPhrases,
  renderRelations
} from './ui/hud.js';
import { renderFoodAndJobs } from './ui/panels.js';

let gameState = loadGame();
const ballRef = { current: null };

const canvas = document.getElementById('islandCanvas');
const ctx = canvas.getContext('2d');

function handleFeedFood(food) {
  const pet = getSelectedPet(gameState);
  if (feedPet(gameState, pet, food)) {
    refreshAll();
    saveGame(gameState);
  }
}

function selectPet(id) {
  gameState.selectedId = id;
  refreshAll();
}

function refreshAll() {
  renderPetTabs(gameState, selectPet);
  renderFoodAndJobs(gameState, handleFeedFood);
  renderHUD(gameState);
  renderPersonality(gameState);
  renderPhrases(gameState);
  renderRelations(gameState);
  renderMemories(gameState);
}

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
}

// --- CARE, JOB & ISLAND CONTROLS ---
document.getElementById('actClean').onclick = () => {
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
  const pet = getSelectedPet(gameState);
  const jobId = document.getElementById('jobSelect').value;
  if (startJobShift(gameState, pet, jobId, canvas.width, canvas.height)) {
    refreshAll();
    saveGame(gameState);
  }
};

document.getElementById('btnTeach').onclick = () => {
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
  e.target.textContent = enabled ? '🔊 Synth: ON' : '🔇 Synth: OFF';
};

document.getElementById('btnReset').onclick = () => {
  if (confirm('Reset island, coins, and all islanders?')) {
    gameState = createDefaultState();
    ballRef.current = null;
    saveGame(gameState);
    refreshAll();
  }
};

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const cx = e.clientX - rect.left;
  const cy = e.clientY - rect.top;
  let closest = null;
  let bestDist = 48;
  for (const pet of gameState.pets) {
    const d = Math.hypot(pet.runtime.x - cx, pet.runtime.y - cy);
    if (d < bestDist) {
      bestDist = d;
      closest = pet;
    }
  }
  if (closest) selectPet(closest.id);
});

setupCreatorModal(gameState, (pet) => {
  pushMemory(gameState, `${pet.dna.name} updated their look!`);
  speak(pet, 'Fresh look! ✨', 1.3);
  refreshAll();
  saveGame(gameState);
});

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
refreshAll();

let lastTime = performance.now();
let tickTimer = 0;

function loop(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  const eventOccurred = updateIslandSimulation(dt, canvas.width, canvas.height, gameState, ballRef);
  drawIsland(ctx, canvas.width, canvas.height, gameState, ballRef.current);

  if (eventOccurred) {
    refreshAll();
    saveGame(gameState);
  }

  tickTimer += dt;
  if (tickTimer > 1) {
    renderHUD(gameState);
    saveGame(gameState);
    tickTimer = 0;
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);