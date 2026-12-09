import { loadManifestAssets } from './assets/assetLoader.js';
import { isSoundEnabled, speak } from './core/audio.js';
import { createCamera } from './core/camera.js';
import { getSeasonName, tickClock } from './core/clock.js';
import { eventBus } from './core/events.js';
import { preloadAllRigs } from './core/rigStore.js';
import { getSettings, loadSettings } from './core/settings.js';
import { getCurrentUser } from './account/accountManager.js';
import { createDefaultState, getSelectedPet, loadGame, pushMemory, saveGame } from './core/state.js';
import { createMultiplayerSession } from './coop/multiplayer.js';
import { ensureAuctionHouse, tickAuctionHouse } from './economy/auctionHouse.js';
import { claimIncomingParcels, receiveIncomingTrade } from './economy/trading.js';
import { unequipSlot, useBackpackItemOnPet } from './economy/backpack.js';
import { handleShiftInput } from './jobs/shifts.js';
import { createMapNavigator, getPetsInScene } from './map/scenes.js';
import { createWorldGrid } from './map/worldGrid.js';
import { ISLAND_SPOTS } from './map/zones.js';
import { ensureCommunity } from './progression/community.js';
import { awardSkillXp, ensureSkills } from './progression/skills.js';
import { ensureSkillTree, getMentorBonusInfo, tickPassiveLearning } from './progression/skillTree.js';
import {
  cheerActiveRace,
  clearFinishedRace,
  startPetRace,
  tickActiveRace,
  trainPetOnTrack
} from './race/raceSystem.js';
import { drawIsland } from './render/canvas2d.js';
import { createParticleSystem } from './render/particles.js';
import { updateIslandSimulation } from './social/spots.js';
import { setupCreatorModal } from './ui/creatorModal.js';
import {
  renderClockHUD,
  renderHUD,
  renderMemories,
  renderPersonality,
  renderPetTabs,
  renderPhrases,
  renderRelations
} from './ui/hud.js';
import { bindGameInputs } from './ui/inputBindings.js';
import { renderJobOverlay } from './ui/jobOverlay.js';
import { setupMainMenu } from './ui/mainMenu.js';
import { setupMapNav } from './ui/mapNav.js';
import { setupMarketModal } from './ui/marketModal.js';
import { setupProfileModal } from './ui/profileModal.js';
import { setupTradeModal } from './ui/tradeModal.js';
import { renderFoodAndJobs } from './ui/panels.js';
import { setupProgressionModal } from './ui/progressionModal.js';
import { clearSparMatch, setFighterMoveInput, startSparMatch, tickSparMatch, triggerFighterAction } from './combat/fighterEngine.js';
import { renderFighterOverlay, setFighterLobbyOpen } from './ui/fighterOverlay.js';
import {
  clearObstacleCourse,
  startObstacleCourse,
  tickObstacleCourse,
  triggerCourseAction
} from './sports/obstacleCourse.js';
import {
  clearSportMatch,
  startSportMatch,
  tickSportMatch,
  triggerSportAction
} from './sports/sportsEngine.js';
import { ensureCasinoState, refreshDerbyLineup, tickCasino } from './casino/casinoEngine.js';
import { renderCasinoOverlay, setCasinoOpen } from './ui/casinoOverlay.js';
import { renderRaceOverlay, setRaceLobbyOpen } from './ui/raceOverlay.js';
import {
  renderSportsOverlay,
  setCourseLobbyOpen,
  setSportsLobbyOpen
} from './ui/sportsOverlay.js';
import { renderZoneBar } from './ui/zoneBar.js';
import { ensureWorldProgress, tickApartmentRest, tickFarmPlots } from './world/zoneActivities.js';

loadSettings();
let gameState = loadGame(getCurrentUser()?.id || null);
function initAllSubsystems(st) {
  ensureAuctionHouse(st);
  ensureSkills(st);
  ensureSkillTree(st);
  ensureCommunity(st);
  ensureWorldProgress(st);
  ensureCasinoState(st);
  claimIncomingParcels(st);
}
initAllSubsystems(gameState);

const ballRef = { current: null };
const camera = createCamera();
const particles = createParticleSystem();
const worldGrid = createWorldGrid();
let animTime = 0;

const canvas = document.getElementById('islandCanvas');
const ctx = canvas.getContext('2d');

loadManifestAssets();
preloadAllRigs();

let mapNavUI = null;
const mapNav = createMapNavigator('overworld', (scene) => {
  if (scene.id !== 'sports_complex' && scene.id !== 'obstacle_course' && !gameState.activeSport && !gameState.activeCourse) {
    setSportsLobbyOpen(false);
    setCourseLobbyOpen(false);
    renderSportsOverlay(gameState, sportsHandlers);
  renderCasinoOverlay(gameState, casinoHandlers);
  }
  if (scene.id !== 'casino_lounge') {
    setCasinoOpen(false);
    renderCasinoOverlay(gameState, casinoHandlers);
  }
  if (scene.id !== 'sparring_dojo' && !gameState.activeSpar) {
    setFighterLobbyOpen(false);
    renderFighterOverlay(gameState, fighterHandlers);
  renderSportsOverlay(gameState, sportsHandlers);
  renderCasinoOverlay(gameState, casinoHandlers);
  }
  if (scene.id !== 'derby_arena' && !gameState.activeRace) {
    setRaceLobbyOpen(false);
    renderRaceOverlay(gameState, raceHandlers);
  renderFighterOverlay(gameState, fighterHandlers);
  renderSportsOverlay(gameState, sportsHandlers);
  renderCasinoOverlay(gameState, casinoHandlers);
  }
  if (mapNavUI) mapNavUI.render();
  renderZoneBar(gameState, scene.id, zoneBarDeps);
});

const multiplayer = createMultiplayerSession({
  getState: () => gameState,
  onPeerUpdate: () => {
    if (mainMenu) mainMenu.updateRoomBadge();
    renderClockHUD(gameState);
  },
  onTradeMessage: (payload) => {
    if (payload?.kind === 'GIFT_SENT') {
      if (claimIncomingParcels(gameState) > 0) {
        refreshAll();
        saveGame(gameState);
      }
    } else if (payload?.kind === 'TRADE_OFFER' && payload.trade) {
      if (receiveIncomingTrade(gameState, payload.trade)) {
        refreshAll();
        tradeModal?.refreshIfOpen();
      }
    } else if (payload?.kind === 'TRADE_ACCEPTED') {
      if (claimIncomingParcels(gameState) > 0) {
        refreshAll();
        saveGame(gameState);
      }
    }
  }
});

const tradeModal = setupTradeModal({
  getState: () => gameState,
  multiplayer,
  refreshAll,
  saveGame
});

function getMentorInfo() {
  const peersOnline = multiplayer.getSession().peers.length;
  const localCount = getPetsInScene(gameState, mapNav.current().id).length;
  return getMentorBonusInfo(gameState, peersOnline, localCount);
}

const marketModal = setupMarketModal({
  getState: () => gameState,
  refreshAll,
  saveGame
});

const progModal = setupProgressionModal({
  getState: () => gameState,
  getMentorInfo,
  refreshAll,
  saveGame
});

const zoneBarDeps = {
  getMentorInfo,
  refreshAll,
  saveGame,
  openCommunity: (tab) => progModal.open(tab || 'community')
};

function handleUseBackpackItem(itemId) {
  const pet = getSelectedPet(gameState);
  if (useBackpackItemOnPet(gameState, pet, itemId)) {
    refreshAll();
    saveGame(gameState);
  }
}

function handleUnequip(slot) {
  const pet = getSelectedPet(gameState);
  if (unequipSlot(gameState, pet, slot)) {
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

const raceHandlers = {
  onStartTier(tierId) {
    clearFinishedRace(gameState);
    const pet = getSelectedPet(gameState);
    const res = startPetRace(gameState, pet, tierId);
    if (!res.ok) { alert(res.reason); return; }
    mapNav.goTo('derby_arena');
    if (mapNavUI) mapNavUI.render();
    refreshAll();
    saveGame(gameState);
  },
  onCheer() {
    if (cheerActiveRace(gameState, particles)) {
      renderRaceOverlay(gameState, raceHandlers);
  renderFighterOverlay(gameState, fighterHandlers);
  renderSportsOverlay(gameState, sportsHandlers);
  renderCasinoOverlay(gameState, casinoHandlers);
    }
  },
  onTrain() {
    const pet = getSelectedPet(gameState);
    const res = trainPetOnTrack(gameState, pet);
    if (!res.ok) alert(res.reason);
    else {
      awardSkillXp(gameState, 'racing', 18, { multiplier: getMentorInfo().xpMult });
      refreshAll();
      saveGame(gameState);
    }
  },
  onClose() {
    clearFinishedRace(gameState);
    setRaceLobbyOpen(false);
    renderRaceOverlay(gameState, raceHandlers);
  renderFighterOverlay(gameState, fighterHandlers);
  renderSportsOverlay(gameState, sportsHandlers);
  renderCasinoOverlay(gameState, casinoHandlers);
    refreshAll();
  }
};

const fighterHandlers = {
  onStartMatch(mode, difficultyId) {
    clearSparMatch(gameState);
    const pet = getSelectedPet(gameState);
    const res = startSparMatch(gameState, pet, { mode, difficultyId });
    if (!res.ok) { alert(res.reason); return; }
    mapNav.goTo('sparring_dojo');
    if (mapNavUI) mapNavUI.render();
    refreshAll();
    saveGame(gameState);
  },
  onAction(action) {
    triggerFighterAction(gameState, action);
  },
  onMove(input) {
    setFighterMoveInput(gameState, input);
  },
  onSave() {
    saveGame(gameState);
  },
  onClose() {
    clearSparMatch(gameState);
    setFighterLobbyOpen(false);
    renderFighterOverlay(gameState, fighterHandlers);
  renderSportsOverlay(gameState, sportsHandlers);
  renderCasinoOverlay(gameState, casinoHandlers);
    refreshAll();
  }
};

const sportsHandlers = {
  onStartSport(sportId, mode) {
    clearSportMatch(gameState);
    clearObstacleCourse(gameState);
    const pet = getSelectedPet(gameState);
    const res = startSportMatch(gameState, pet, { sportId, mode });
    if (!res.ok) { alert(res.reason); return; }
    mapNav.goTo('sports_complex');
    if (mapNavUI) mapNavUI.render();
    refreshAll();
    saveGame(gameState);
  },
  onSportAction(action) {
    triggerSportAction(gameState, action);
  },
  onStartCourse(mode) {
    clearSportMatch(gameState);
    clearObstacleCourse(gameState);
    const pet = getSelectedPet(gameState);
    const res = startObstacleCourse(gameState, pet, { mode });
    if (!res.ok) { alert(res.reason); return; }
    mapNav.goTo('obstacle_course');
    if (mapNavUI) mapNavUI.render();
    refreshAll();
    saveGame(gameState);
  },
  onCourseAction(action) {
    triggerCourseAction(gameState, action);
  },
  onClose() {
    clearSportMatch(gameState);
    clearObstacleCourse(gameState);
    setSportsLobbyOpen(false);
    setCourseLobbyOpen(false);
    renderSportsOverlay(gameState, sportsHandlers);
  renderCasinoOverlay(gameState, casinoHandlers);
    refreshAll();
  }
};

function openSportsLobby() {
  setSportsLobbyOpen(true);
  renderSportsOverlay(gameState, sportsHandlers);
  renderCasinoOverlay(gameState, casinoHandlers);
}

const casinoHandlers = {
  onStateChanged() {
    refreshAll();
    saveGame(gameState);
  },
  onClose() {
    setCasinoOpen(false);
    renderCasinoOverlay(gameState, casinoHandlers);
    refreshAll();
  }
};

function openCasinoLobby() {
  ensureCasinoState(gameState);
  refreshDerbyLineup(gameState);
  setCasinoOpen(true);
  renderCasinoOverlay(gameState, casinoHandlers);
}
function openCourseLobby() {
  setCourseLobbyOpen(true);
  renderSportsOverlay(gameState, sportsHandlers);
  renderCasinoOverlay(gameState, casinoHandlers);
}
function openDojoLobby() {
  setFighterLobbyOpen(true);
  renderFighterOverlay(gameState, fighterHandlers);
  renderSportsOverlay(gameState, sportsHandlers);
  renderCasinoOverlay(gameState, casinoHandlers);
}
function openRaceLobby() {
  setRaceLobbyOpen(true);
  renderRaceOverlay(gameState, raceHandlers);
  renderFighterOverlay(gameState, fighterHandlers);
  renderSportsOverlay(gameState, sportsHandlers);
  renderCasinoOverlay(gameState, casinoHandlers);
}

function selectPet(id) {
  gameState.selectedId = id;
  const pet = getSelectedPet(gameState);
  if (pet && mapNav.current().id === 'overworld') {
    camera.focusOn(pet.runtime.x, pet.runtime.y);
  }
  refreshAll();
}

function refreshAll() {
  const pet = getSelectedPet(gameState);
  renderPetTabs(gameState, selectPet);
  renderFoodAndJobs(gameState, pet, {
    onUseItem: handleUseBackpackItem,
    onUnequip: handleUnequip,
    onOpenAuctionSell: (itemId) => marketModal.open('auction', itemId),
    onOpenCommunity: (tab) => progModal.open(tab),
    onOpenApartments: () => {
      mapNav.goTo('apartments');
      refreshAll();
    }
  });
  renderHUD(gameState);
  renderPersonality(gameState);
  renderPhrases(gameState);
  renderRelations(gameState);
  renderMemories(gameState);
  renderJobOverlay(gameState, handleMicroInput);
  renderRaceOverlay(gameState, raceHandlers);
  renderFighterOverlay(gameState, fighterHandlers);
  renderSportsOverlay(gameState, sportsHandlers);
  renderCasinoOverlay(gameState, casinoHandlers);
  renderZoneBar(gameState, mapNav.current().id, zoneBarDeps);
  if (mapNavUI) mapNavUI.render();
  const soundBtn = document.getElementById('btnSound');
  if (soundBtn) soundBtn.textContent = isSoundEnabled() ? '🔊 ON' : '🔇 OFF';
}

function resizeCanvas() {
  const resMode = getSettings().video.resolutionScale;
  const dpr = resMode === 'low' ? 0.8 : resMode === 'medium' ? 1.0 : Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  camera.setViewport(w, h);
}

const profileModal = setupProfileModal({
  getState: () => gameState,
  setGameState: (next) => { gameState = next; initAllSubsystems(gameState); },
  multiplayer,
  refreshAll,
  saveGame,
  onAccountDeleted: () => {
    gameState = loadGame(null);
    initAllSubsystems(gameState);
    mainMenu.updateRoomBadge();
    mainMenu.openMenu('home');
    refreshAll();
  }
});

const mainMenu = setupMainMenu({
  multiplayer,
  onEnterWorld: () => refreshAll(),
  onNewWorld: () => {
    gameState = createDefaultState();
    initAllSubsystems(gameState);
    saveGame(gameState);
    mapNav.goTo('overworld');
    camera.focusOn(ISLAND_SPOTS.plaza.wx, ISLAND_SPOTS.plaza.wy, true);
    refreshAll();
  },
  onAuthChanged: (user) => {
    gameState = loadGame(user?.id || null);
    initAllSubsystems(gameState);
    mapNav.goTo('overworld');
    camera.focusOn(ISLAND_SPOTS.plaza.wx, ISLAND_SPOTS.plaza.wy, true);
    refreshAll();
  },
  onSettingsChanged: () => {
    resizeCanvas();
    refreshAll();
  }
});

mapNavUI = setupMapNav(mapNav, (scene) => {
  if (scene.id === 'derby_arena') openRaceLobby();
  if (scene.id === 'sparring_dojo') openDojoLobby();
  if (scene.id === 'sports_complex') openSportsLobby();
  if (scene.id === 'obstacle_course') openCourseLobby();
  if (scene.id === 'casino_lounge') openCasinoLobby();
  refreshAll();
});

const { updateKeyboardPan } = bindGameInputs({
  canvas,
  camera,
  particles,
  mapNav,
  onMapChanged: () => {
    if (mapNavUI) mapNavUI.render();
    renderZoneBar(gameState, mapNav.current().id, zoneBarDeps);
  },
  getState: () => gameState,
  setState: (next) => { gameState = next; initAllSubsystems(gameState); },
  ballRef,
  refreshAll,
  renderHUD,
  renderJobOverlay,
  onMicroInput: handleMicroInput,
  marketModal,
  openRaceLobby,
  openMainMenu: (v) => mainMenu.openMenu(v),
  openProgression: (t) => progModal.open(t),
  openDojoLobby,
  openSportsLobby,
  openCourseLobby,
  openCasinoLobby,
  openTradeModal: (t) => tradeModal.open(t),
  openProfileModal: (t) => profileModal.open(t)
});

setupCreatorModal(() => gameState, (pet, kind) => {
  pushMemory(
    gameState,
    kind === 'custom_rig'
      ? `${pet.dna.name} came to life from a custom AI-rigged drawing! 🎨`
      : `${pet.dna.name} updated their look!`
  );
  speak(pet, kind === 'custom_rig' ? 'I am alive!! ✨' : 'Fresh look! ✨', 1.35);
  refreshAll();
  saveGame(gameState);
});

eventBus.on('day:started', (clock) => {
  pushMemory(gameState, `Dawn of Day ${clock.day} (${getSeasonName(clock)}, ${clock.weather}).`);
  refreshAll();
  saveGame(gameState);
});

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
refreshAll();

window.__kibimori = { worldGrid, camera, eventBus, mapNav, multiplayer };

let lastTime = performance.now();
let hudTimer = 0;

function loop(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  animTime += dt;

  updateKeyboardPan(dt);

  const clockTick = tickClock(gameState.clock, dt, (clock) => {
    eventBus.emit('day:started', clock);
  });

  const simChanged = updateIslandSimulation(dt, gameState, ballRef);
  const auctionChanged = tickAuctionHouse(dt, gameState);
  const raceFinished = tickActiveRace(dt, gameState);
  const sparFinished = tickSparMatch(dt, gameState);
  const sportFinished = tickSportMatch(dt, gameState);
  const courseFinished = tickObstacleCourse(dt, gameState);
  const casinoResolved = tickCasino(dt, gameState);
  const farmChanged = tickFarmPlots(dt, gameState);
  tickApartmentRest(dt, gameState);
  const passiveReady = tickPassiveLearning(dt, gameState, getMentorInfo());

  if (raceFinished) {
    awardSkillXp(gameState, 'racing', 36, { multiplier: getMentorInfo().xpMult });
  }

  const selectedPet = getSelectedPet(gameState);
  camera.update(dt, selectedPet);
  particles.update(dt, gameState.clock.weather, camera.state);

  drawIsland(
    ctx,
    window.innerWidth,
    window.innerHeight,
    gameState,
    ballRef.current,
    camera,
    particles,
    animTime,
    mapNav.current().id
  );

  if (selectedPet?.runtime?.state === 'WORKING') {
    renderJobOverlay(gameState, handleMicroInput);
  }
  if (gameState.activeRace?.status === 'RACING') {
    renderRaceOverlay(gameState, raceHandlers);
  renderFighterOverlay(gameState, fighterHandlers);
  renderSportsOverlay(gameState, sportsHandlers);
  renderCasinoOverlay(gameState, casinoHandlers);
  }

  if (simChanged || clockTick.dayRolled || auctionChanged || raceFinished || sparFinished || sportFinished || courseFinished || casinoResolved || farmChanged || passiveReady) {
    refreshAll();
    marketModal.refreshIfOpen();
    progModal.refreshIfOpen();
    saveGame(gameState);
  }

  hudTimer += dt;
  if (hudTimer > 0.9) {
    renderClockHUD(gameState);
    renderZoneBar(gameState, mapNav.current().id, zoneBarDeps);
    marketModal.refreshIfOpen();
    progModal.refreshIfOpen();
    if (hudTimer > 1.5) {
      renderHUD(gameState);
      saveGame(gameState);
      hudTimer = 0;
    }
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);