/**
 * KIBIMORI v0.2 — Entry Point, Care Actions & Main Loop
 */

import {
  MAX_PETS,
  defaultState,
  createPetRecord,
  getSelectedPet,
  loadGame,
  nowTime,
  saveGame,
  starterPresets
} from './storage.js';
import { toggleSound } from './audio.js';
import { drawIsland } from './renderer2d.js';
import { driftPersonality, speak, updateAI } from './ai.js';
import {
  renderMemories,
  renderPersonality,
  renderPhrases,
  renderRelations,
  renderSelectedPetUI,
  setupCreatorModal,
  updateUI
} from './ui.js';

// --- CARE ACTIONS ON SELECTED PET ---
const foods = [
  { name: 'Onigiri', hunger: 18, happy: 5, chaos: 0 },
  { name: 'Spicy Curry', hunger: 25, happy: 12, chaos: 4 },
  { name: 'Strawberry Mochi', hunger: 14, happy: 15, chaos: -2 },
  { name: 'Mystery Stew', hunger: 20, happy: -3, chaos: 6 },
  { name: 'Soggy Broccoli', hunger: 12, happy: -8, chaos: 1 }
];

let gameState = loadGame();
const ballRef = { current: null };

function addMemory(text) {
  gameState.memories.unshift({ text, time: nowTime() });
  if (gameState.memories.length > 30) gameState.memories.pop();
  renderMemories(gameState);
  saveGame(gameState);
}

function renderAllPanels() {
  renderSelectedPetUI(gameState, (id) => {
    gameState.selectedId = id;
    renderSelectedPetUI(gameState, arguments.callee);
  });
  renderRelations(gameState);
  renderMemories(gameState);
}

const canvas = document.getElementById('islandCanvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
}

document.getElementById('actFeed').onclick = () => {
  const pet = getSelectedPet(gameState);
  if (pet.runtime.state === 'SLEEPING') {
    speak(pet, 'Zzz... no food...', 0.7);
    return;
  }
  const food = foods[Math.floor(Math.random() * foods.length)];
  pet.stats.hunger = Math.min(100, pet.stats.hunger + food.hunger);
  pet.stats.happiness = Math.min(100, Math.max(0, pet.stats.happiness + food.happy));
  pet.stats.hygiene = Math.max(0, pet.stats.hygiene - 4);
  driftPersonality(pet, 'chaos', food.chaos, () => renderPersonality(gameState));
  speak(pet, `Nom! ${food.name}`, 1.15);
  addMemory(`${pet.dna.name} ate ${food.name}.`);
  updateUI(gameState);
};

document.getElementById('actClean').onclick = () => {
  const pet = getSelectedPet(gameState);
  pet.stats.hygiene = 100;
  pet.stats.happiness = Math.min(100, pet.stats.happiness + 6);
  driftPersonality(pet, 'neatness', 3, () => renderPersonality(gameState));
  speak(pet, 'Fresh & clean! ✨', 1.3);
  addMemory(`${pet.dna.name} took a scrub bath.`);
  updateUI(gameState);
};

document.getElementById('actPlay').onclick = () => {
  const pet = getSelectedPet(gameState);
  if (pet.stats.energy < 15) {
    speak(pet, 'Too tired...', 0.75);
    return;
  }
  ballRef.current = {
    x: Math.random() * (canvas.width - 140) + 70,
    y: Math.random() * (canvas.height - 150) + 90,
    vx: (Math.random() - 0.5) * 190,
    vy: (Math.random() - 0.5) * 190
  };
  pet.runtime.state = 'CHASING_BALL';
  pet.runtime.stateTimer = 7;
  driftPersonality(pet, 'energy', 2.5, () => renderPersonality(gameState));
  driftPersonality(pet, 'social', 1.5, () => renderPersonality(gameState));
  speak(pet, 'Ball time! 🎾', 1.35);
};

document.getElementById('actNap').onclick = () => {
  const pet = getSelectedPet(gameState);
  if (pet.runtime.state === 'SLEEPING') {
    pet.runtime.state = 'WANDERING';
    pet.runtime.stateTimer = 2.5;
    speak(pet, 'Up and at em!', 1.15);
  } else {
    pet.runtime.state = 'SLEEPING';
    pet.runtime.stateTimer = 999;
    speak(pet, 'Zzz... 💤', 0.8);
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
  addMemory(`${pet.dna.name} learned "${val}".`);
  renderPhrases(gameState);
  saveGame(gameState);
};

document.getElementById('btnAddPet').onclick = () => {
  if (gameState.pets.length >= MAX_PETS) {
    alert(`Max ${MAX_PETS} islanders in v0.2 sandbox.`);
    return;
  }
  const idx = gameState.pets.length;
  const newPet = createPetRecord(idx, 160 + idx * 80, 220 + (idx % 2) * 70);
  newPet.dna.name = idx < starterPresets.length ? newPet.dna.name : `${newPet.dna.name}_${idx + 1}`;
  gameState.pets.push(newPet);
  gameState.selectedId = newPet.id;
  addMemory(`${newPet.dna.name} arrived on Kibimori Island!`);
  speak(newPet, 'Hello island! 👋', 1.25);
  renderAllPanels();
  saveGame(gameState);
};

document.getElementById('btnSound').onclick = (e) => {
  const enabled = toggleSound();
  e.target.textContent = enabled ? '🔊 Synth: ON' : '🔇 Synth: OFF';
};

document.getElementById('btnReset').onclick = () => {
  if (confirm('Reset island and all islanders?')) {
    gameState = defaultState();
    ballRef.current = null;
    saveGame(gameState);
    renderAllPanels();
  }
};

// --- CANVAS SELECTION & MODAL BINDING ---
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
  if (closest) {
    gameState.selectedId = closest.id;
    renderSelectedPetUI(gameState, (id) => {
      gameState.selectedId = id;
      renderAllPanels();
    });
  }
});

setupCreatorModal(gameState, (pet) => {
  saveGame(gameState);
  renderAllPanels();
  addMemory(`${pet.dna.name} updated their look!`);
  speak(pet, 'Fresh look! ✨', 1.3);
});

const aiHooks = {
  onPersonalityDrift: (petId) => {
    if (getSelectedPet(gameState).id === petId) renderPersonality(gameState);
  },
  onPhraseLearned: (petId) => {
    if (getSelectedPet(gameState).id === petId) renderPhrases(gameState);
  },
  onRelationChange: () => renderRelations(gameState),
  onMemory: addMemory
};

// --- MAIN LOOP ---
window.addEventListener('resize', resizeCanvas);
resizeCanvas();
renderAllPanels();

let lastTime = performance.now();
let tickTimer = 0;

function loop(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  updateAI(dt, canvas.width, canvas.height, gameState, ballRef, aiHooks);
  drawIsland(ctx, canvas.width, canvas.height, gameState, ballRef.current);

  tickTimer += dt;
  if (tickTimer > 3) {
    updateUI(gameState);
    saveGame(gameState);
    tickTimer = 0;
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);