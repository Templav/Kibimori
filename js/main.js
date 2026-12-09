import {
  MAX_PETS,
  STARTER_PRESETS,
  appendLog,
  createInitialState,
  createPet,
  getSelectedPet,
  loadState,
  saveState
} from './storage.js';
import { isAudioEnabled, toggleAudio } from './audio.js';
import {
  applyClean,
  applyFeed,
  applyPlayBall,
  sayLine,
  stepSimulation,
  teachCatchphrase,
  toggleNap
} from './ai.js';
import { drawIsland } from './renderer2d.js';
import {
  bindAppearanceModal,
  renderLogs,
  renderRelations,
  renderSelectedPet,
  renderVitals
} from './ui.js';

let state = loadState();
let ball = null;

const canvas = document.getElementById('islandCanvas');
const ctx = canvas.getContext('2d');

function selectPet(id) {
  state.selectedId = id;
  renderSelectedPet(state, selectPet);
}

function refreshAll() {
  renderSelectedPet(state, selectPet);
  renderRelations(state);
  renderLogs(state);
}

function syncAndSave() {
  refreshAll();
  saveState(state);
}

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = Math.max(1, Math.floor(rect.width));
  canvas.height = Math.max(1, Math.floor(rect.height));
}

document.getElementById('actFeed').addEventListener('click', () => {
  applyFeed(state, getSelectedPet(state));
  syncAndSave();
});

document.getElementById('actClean').addEventListener('click', () => {
  applyClean(state, getSelectedPet(state));
  syncAndSave();
});

document.getElementById('actPlay').addEventListener('click', () => {
  const spawned = applyPlayBall(state, getSelectedPet(state), canvas.width, canvas.height);
  if (spawned) ball = spawned;
  refreshAll();
});

document.getElementById('actNap').addEventListener('click', () => {
  toggleNap(getSelectedPet(state));
  renderVitals(state);
});

document.getElementById('phraseForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = document.getElementById('inputPhrase');
  if (teachCatchphrase(state, getSelectedPet(state), input.value)) {
    input.value = '';
    syncAndSave();
  }
});

document.getElementById('btnAddPet').addEventListener('click', () => {
  if (state.pets.length >= MAX_PETS) return;
  const idx = state.pets.length;
  const pet = createPet(idx, 160 + idx * 75, 220 + (idx % 2) * 65);
  if (idx >= STARTER_PRESETS.length) {
    pet.dna.name = `${pet.dna.name} ${idx + 1}`;
  }
  state.pets.push(pet);
  state.selectedId = pet.id;
  appendLog(state, `${pet.dna.name} joined the island.`);
  sayLine(pet, 'Hi!', 1.25);
  syncAndSave();
});

document.getElementById('btnSound').addEventListener('click', (e) => {
  const on = toggleAudio();
  e.target.textContent = on ? 'Audio: On' : 'Audio: Off';
});

document.getElementById('btnReset').addEventListener('click', () => {
  if (!window.confirm('Reset saved island state?')) return;
  state = createInitialState();
  ball = null;
  saveState(state);
  refreshAll();
});

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left;
  const py = e.clientY - rect.top;
  let picked = null;
  let best = 48;
  for (const pet of state.pets) {
    const dist = Math.hypot(pet.runtime.x - px, pet.runtime.y - py);
    if (dist < best) {
      best = dist;
      picked = pet;
    }
  }
  if (picked) selectPet(picked.id);
});

bindAppearanceModal(state, (pet) => {
  appendLog(state, `${pet.dna.name} updated appearance.`);
  sayLine(pet, 'New look!', 1.3);
  syncAndSave();
});

document.getElementById('btnSound').textContent = isAudioEnabled() ? 'Audio: On' : 'Audio: Off';
window.addEventListener('resize', resizeCanvas);
resizeCanvas();
refreshAll();

let lastFrame = performance.now();
let syncElapsed = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;

  ball = stepSimulation(dt, canvas.width, canvas.height, state, ball);
  drawIsland(ctx, canvas.width, canvas.height, state, ball);

  syncElapsed += dt;
  if (syncElapsed >= 3) {
    renderVitals(state);
    renderRelations(state);
    renderLogs(state);
    saveState(state);
    syncElapsed = 0;
  }

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);