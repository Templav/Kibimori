import { speak } from './core/audio.js';
import {
  getSelectedPet,
  loadGame,
  pushMemory,
  saveGame
} from './core/state.js';
import { feedPet } from './food/feeding.js';
import { handleShiftInput } from './jobs/shifts.js';
import { getTimePhase, getWeatherPhase } from './map/islandMap.js';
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
import { bindGameInputs } from './ui/inputBindings.js';
import { renderJobOverlay } from './ui/jobOverlay.js';
import { renderFoodAndJobs } from './ui/panels.js';

let gameState = loadGame();
const ballRef = { current: null };
let cycleSeconds = 0;

const canvas = document.getElementById('islandCanvas');
const ctx = canvas.getContext('2d');

function handleFeedFood(food) {
  const pet = getSelectedPet(gameState);
  if (feedPet(gameState, pet, food)) {
    refreshAll();
    saveGame(gameState);
  }
}

function handleMicroInput(inputType, keyValue = '') {
  const pet = getSelectedPet(gameState);
  const changed = handleShiftInput(gameState, pet, inputType, keyValue);
  if (changed) {
    refreshAll();
    saveGame(gameState);
  } else {
    renderJobOverlay(gameState, handleMicroInput);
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
  renderJobOverlay(gameState, handleMicroInput);
}

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
}

bindGameInputs({
  canvas,
  getState: () => gameState,
  setState: (next) => { gameState = next; },
  getCycleSeconds: () => cycleSeconds,
  ballRef,
  refreshAll,
  renderHUD,
  renderJobOverlay,
  onMicroInput: handleMicroInput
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
  cycleSeconds += dt;

  const eventOccurred = updateIslandSimulation(dt, canvas.width, canvas.height, gameState, ballRef, cycleSeconds);
  drawIsland(ctx, canvas.width, canvas.height, gameState, ballRef.current, cycleSeconds);

  const selectedPet = getSelectedPet(gameState);
  if (selectedPet?.runtime?.state === 'WORKING') {
    renderJobOverlay(gameState, handleMicroInput);
  }

  if (eventOccurred) {
    refreshAll();
    saveGame(gameState);
  }

  tickTimer += dt;
  if (tickTimer > 1) {
    const phase = getTimePhase(cycleSeconds);
    const weather = getWeatherPhase(cycleSeconds);
    document.getElementById('hudHint').textContent = `${phase} · ${weather} • Click pet or spot`;
    renderHUD(gameState);
    saveGame(gameState);
    tickTimer = 0;
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);