import { playUiClick, speak, toggleSound } from '../core/audio.js';
import { showQuickTutorial } from './tutorialModal.js';
import { showBackendPendingModal } from './backendPendingModal.js';
import { toggleSleepVote } from '../core/clock.js';
import { STARTER_PRESETS, createPetRecord } from '../core/petSchema.js';
import { matchesBind } from '../core/settings.js';
import {
  MAX_PETS,
  createDefaultState,
  driftTrait,
  getSelectedPet,
  pushMemory,
  saveGame
} from '../core/state.js';
import { clampStat } from '../core/utils.js';
import { setFighterMoveInput, triggerFighterAction } from '../combat/fighterEngine.js';
import { handleShiftInput, startJobShift } from '../jobs/shifts.js';
import { SPOT_TO_SCENE } from '../map/scenes.js';
import { clampToIsland } from '../map/worldGrid.js';
import { ISLAND_SPOTS, WORLD_H, WORLD_W, getZoneAt } from '../map/zones.js';
import { cheerActiveRace, trainPetOnTrack } from '../race/raceSystem.js';
import { setCourseMoveInput, triggerCourseAction } from '../sports/obstacleCourse.js';
import { handlePoolPointer, setSportMoveInput, triggerSportAction } from '../sports/sportsEngine.js';
import { setBagFilter } from './panels.js';

export function bindGameInputs({
  canvas,
  camera,
  particles,
  mapNav,
  onMapChanged,
  getState,
  setState,
  ballRef,
  refreshAll,
  renderHUD,
  renderJobOverlay,
  onMicroInput,
  marketModal,
  openRaceLobby,
  openMainMenu,
  openProgression,
  openDojoLobby,
  openSportsLobby,
  openCourseLobby,
  openCasinoLobby,
  openTradeModal,
  openProfileModal
}) {
  const drawer = document.getElementById('inspectorDrawer');
  const btnToggleDrawer = document.getElementById('btnToggleDrawer');
  const btnFollow = document.getElementById('btnFollowPet');

  const setDrawerOpen = (open) => {
    drawer.classList.toggle('closed', !open);
    btnToggleDrawer.classList.toggle('active-toggle', open);
  };

  document.getElementById('btnOpenMainMenu').onclick = () => {
    playUiClick(520);
    openMainMenu('home');
  };

  btnToggleDrawer.onclick = () => setDrawerOpen(drawer.classList.contains('closed'));
  document.getElementById('btnCloseDrawer').onclick = () => setDrawerOpen(false);

  document.getElementById('btnOpenProg').onclick = () => openProgression('skills');
  document.getElementById('btnOpenMarket').onclick = () => marketModal.open('market');
  document.getElementById('btnOpenAuction').onclick = () => marketModal.open('auction');
  const _btn_btnOpenTrade = document.getElementById('btnOpenTrade'); if (_btn_btnOpenTrade) _btn_btnOpenTrade.onclick = () => showBackendPendingModal('Gift / Trade');
  const _btn_btnOpenProfile = document.getElementById('btnOpenProfile'); if (_btn_btnOpenProfile) _btn_btnOpenProfile.onclick = () => openProfileModal('profile');
  document.getElementById('btnOpenTutorial').onclick = () => showQuickTutorial();
  document.getElementById('btnQuickMarket').onclick = () => marketModal.open('market');

  document.getElementById('btnOpenDojo').onclick = () => {
    setDrawerOpen(false);
    mapNav.goTo('sparring_dojo');
    onMapChanged();
    openDojoLobby();
  };
  document.getElementById('btnOpenSports').onclick = () => {
    setDrawerOpen(false);
    mapNav.goTo('sports_complex');
    onMapChanged();
    openSportsLobby();
  };
  document.getElementById('btnOpenCasino').onclick = () => {
    setDrawerOpen(false);
    mapNav.goTo('casino_lounge');
    onMapChanged();
    openCasinoLobby();
  };
  document.getElementById('btnOpenCourse').onclick = () => {
    setDrawerOpen(false);
    mapNav.goTo('obstacle_course');
    onMapChanged();
    openCourseLobby();
  };
  document.getElementById('btnOpenRace').onclick = () => {
    setDrawerOpen(false);
    mapNav.goTo('derby_arena');
    onMapChanged();
    openRaceLobby();
  };

  document.querySelectorAll('#bagFilters [data-bag]').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('#bagFilters [data-bag]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      setBagFilter(btn.dataset.bag);
      refreshAll();
    };
  });

  document.querySelectorAll('.drawer-tab-btn').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('.drawer-tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      document.getElementById('paneCare').hidden = tab !== 'care';
      document.getElementById('paneSocial').hidden = tab !== 'social';
    };
  });

  btnFollow.onclick = () => {
    camera.state.followSelected = !camera.state.followSelected;
    btnFollow.classList.toggle('active-toggle', camera.state.followSelected);
  };
  document.getElementById('btnCenterIsland').onclick = () => {
    mapNav.goTo('overworld');
    onMapChanged();
    camera.state.followSelected = false;
    btnFollow.classList.remove('active-toggle');
    camera.focusOn(ISLAND_SPOTS.plaza.wx, ISLAND_SPOTS.plaza.wy);
  };
  document.getElementById('btnFocusTrack').onclick = () => {
    mapNav.goTo('derby_arena');
    onMapChanged();
    openRaceLobby();
  };
  document.getElementById('btnZoomIn').onclick = () => camera.zoomBy(1.18);
  document.getElementById('btnZoomOut').onclick = () => camera.zoomBy(0.84);

  document.getElementById('btnSleepVote').onclick = () => {
    const gameState = getState();
    const res = toggleSleepVote(gameState.clock, 'local');
    if (res.changed) {
      if (res.fastForwarding) pushMemory(gameState, 'Everyone tucked in — speeding gently toward Dawn...');
      refreshAll();
      saveGame(gameState);
    }
  };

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
    if (gameState.coins < 5) { speak(pet, 'Need 5 coins!', 0.8); return; }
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
    if (['WORKING', 'SLEEPING', 'RACING', 'SPARRING', 'PLAYING_SPORT', 'OBSTACLE_RUN'].includes(pet.runtime.state)) {
      speak(pet, 'Not right now!', 0.8); return;
    }
    if (pet.stats.energy < 15) { speak(pet, 'Too tired...', 0.75); return; }
    if (gameState.coins < 5) { speak(pet, 'Need 5 coins!', 0.8); return; }
    gameState.coins -= 5;
    const spawn = clampToIsland(pet.runtime.x + (Math.random() - 0.5) * 180, pet.runtime.y + (Math.random() - 0.5) * 140);
    ballRef.current = { x: spawn.x, y: spawn.y, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260 };
    pet.runtime.state = 'CHASING_BALL';
    pet.runtime.stateTimer = 8;
    driftTrait(pet, 'energy', 2.5);
    driftTrait(pet, 'social', 1.5);
    speak(pet, 'Ball time! 🎾', 1.35);
    refreshAll();
    saveGame(gameState);
  };

  document.getElementById('actTrain').onclick = () => {
    const gameState = getState();
    const pet = getSelectedPet(gameState);
    const res = trainPetOnTrack(gameState, pet);
    if (res.ok) {
      mapNav.goTo('derby_arena');
      onMapChanged();
      refreshAll();
      saveGame(gameState);
    }
  };

  document.getElementById('actNap').onclick = () => {
    const gameState = getState();
    const pet = getSelectedPet(gameState);
    if (['WORKING', 'RACING', 'SPARRING', 'PLAYING_SPORT', 'OBSTACLE_RUN'].includes(pet.runtime.state)) {
      speak(pet, 'Finish first!', 0.85); return;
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
    if (startJobShift(gameState, pet, jobId, WORLD_W, WORLD_H, gameState.clock)) {
      setDrawerOpen(false);
      camera.focusOn(pet.runtime.x, pet.runtime.y);
      refreshAll();
      saveGame(gameState);
    }
  };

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
    if (gameState.pets.length >= MAX_PETS) { alert(`Max ${MAX_PETS} islanders right now.`); return; }
    if (gameState.coins < 25) { alert('Need 25 coins to welcome a new islander.'); return; }
    gameState.coins -= 25;
    const idx = gameState.pets.length;
    const plaza = ISLAND_SPOTS.plaza;
    const newPet = createPetRecord(idx, plaza.wx + (idx - 2) * 55, plaza.wy + 35);
    newPet.equipped = { head: null, face: null, neck: null };
    newPet.raceStats = { speed: 12, stamina: 12, grit: 10, wins: 0, races: 0 };
    if (idx >= STARTER_PRESETS.length) newPet.dna.name = `${newPet.dna.name}_${idx + 1}`;
    gameState.pets.push(newPet);
    gameState.selectedId = newPet.id;
    pushMemory(gameState, `${newPet.dna.name} joined the island (-25c).`);
    speak(newPet, 'Hello island! 👋', 1.25);
    camera.focusOn(newPet.runtime.x, newPet.runtime.y);
    refreshAll();
    saveGame(gameState);
  };

  document.getElementById('btnSound').onclick = (e) => {
    const enabled = toggleSound();
    e.target.textContent = enabled ? '🔊 ON' : '🔇 OFF';
  };

  document.getElementById('btnReset').onclick = () => {
    if (confirm('Reset island, backpack, coins, clock, and all islanders?')) {
      const fresh = createDefaultState();
      setState(fresh);
      ballRef.current = null;
      saveGame(fresh);
      mapNav.goTo('overworld');
      onMapChanged();
      camera.focusOn(ISLAND_SPOTS.plaza.wx, ISLAND_SPOTS.plaza.wy, true);
      refreshAll();
    }
  };

  // --- UNIFIED CUSTOM-KEYBIND KEYBOARD ROUTER ---
  const heldKeys = new Set();
  window.addEventListener('keydown', (e) => {
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'SELECT') return;
    if (!document.getElementById('mainMenuOverlay')?.hidden) return;

    if (e.key === 'Escape') {
      setDrawerOpen(false);
      return;
    }

    const gameState = getState();

    // 1. Active Sparring Match (Custom Keybinds!)
    if (gameState.activeSpar?.status === 'FIGHTING') {
      if (matchesBind(e.key, 'moveLeft') || e.key === 'ArrowLeft') { e.preventDefault(); setFighterMoveInput(gameState, { left: true }); return; }
      if (matchesBind(e.key, 'moveRight') || e.key === 'ArrowRight') { e.preventDefault(); setFighterMoveInput(gameState, { right: true }); return; }
      if (matchesBind(e.key, 'moveUp') || matchesBind(e.key, 'jump') || e.key === 'ArrowUp') { e.preventDefault(); triggerFighterAction(gameState, 'jump'); return; }
      if (matchesBind(e.key, 'block') || e.key === 'Shift') { e.preventDefault(); setFighterMoveInput(gameState, { block: true }); return; }
      if (matchesBind(e.key, 'light')) { triggerFighterAction(gameState, 'light'); return; }
      if (matchesBind(e.key, 'heavy')) { triggerFighterAction(gameState, 'heavy'); return; }
      if (matchesBind(e.key, 'ability1')) { triggerFighterAction(gameState, 'ability1'); return; }
      if (matchesBind(e.key, 'ability2')) { triggerFighterAction(gameState, 'ability2'); return; }
      if (matchesBind(e.key, 'ultimate')) { triggerFighterAction(gameState, 'ultimate'); return; }
      return;
    }

    // 2. Active Sports Complex Match (Football, Basketball, Volleyball, Pool)
    if (gameState.activeSport?.status === 'PLAYING') {
      if (matchesBind(e.key, 'moveUp') || e.key === 'ArrowUp') { e.preventDefault(); setSportMoveInput(gameState, { up: true }); return; }
      if (matchesBind(e.key, 'moveDown') || e.key === 'ArrowDown') { e.preventDefault(); setSportMoveInput(gameState, { down: true }); return; }
      if (matchesBind(e.key, 'moveLeft') || e.key === 'ArrowLeft') { e.preventDefault(); setSportMoveInput(gameState, { left: true }); return; }
      if (matchesBind(e.key, 'moveRight') || e.key === 'ArrowRight') { e.preventDefault(); setSportMoveInput(gameState, { right: true }); return; }
      if (matchesBind(e.key, 'jump')) { e.preventDefault(); triggerSportAction(gameState, 'jump'); return; }
      if (matchesBind(e.key, 'light')) { e.preventDefault(); triggerSportAction(gameState, 'light'); return; }
      if (matchesBind(e.key, 'heavy')) { e.preventDefault(); triggerSportAction(gameState, 'heavy'); return; }
      return;
    }

    // 3. Active Obstacle Course (Crown Gauntlet)
    if (gameState.activeCourse?.status === 'RUNNING') {
      if (matchesBind(e.key, 'moveUp') || e.key === 'ArrowUp') { e.preventDefault(); setCourseMoveInput(gameState, { up: true }); return; }
      if (matchesBind(e.key, 'moveDown') || e.key === 'ArrowDown') { e.preventDefault(); setCourseMoveInput(gameState, { down: true }); return; }
      if (matchesBind(e.key, 'moveLeft') || e.key === 'ArrowLeft') { e.preventDefault(); setCourseMoveInput(gameState, { left: true }); return; }
      if (matchesBind(e.key, 'moveRight') || e.key === 'ArrowRight') { e.preventDefault(); setCourseMoveInput(gameState, { right: true }); return; }
      if (matchesBind(e.key, 'jump')) { e.preventDefault(); triggerCourseAction(gameState, 'jump'); return; }
      if (matchesBind(e.key, 'heavy') || matchesBind(e.key, 'light')) { e.preventDefault(); triggerCourseAction(gameState, 'dive'); return; }
      return;
    }

    // 4. Active Derby Race Cheering
    if (gameState.activeRace?.status === 'RACING' && matchesBind(e.key, 'jump')) {
      e.preventDefault();
      cheerActiveRace(gameState, particles);
      return;
    }

    // 5. Micro-shift
    const pet = getSelectedPet(gameState);
    if (pet?.runtime?.state === 'WORKING') {
      if (matchesBind(e.key, 'jump') || e.key === ' ') { e.preventDefault(); dispatchMicro('key', ' '); }
      else if (['1', '2', '3', '4'].includes(e.key)) dispatchMicro('key', e.key);
      return;
    }

    heldKeys.add(e.key === ' ' ? ' ' : e.key.toLowerCase());
  });

  window.addEventListener('keyup', (e) => {
    const norm = e.key === ' ' ? ' ' : e.key.toLowerCase();
    heldKeys.delete(norm);
    const gameState = getState();

    if (gameState.activeSpar?.status === 'FIGHTING') {
      if (matchesBind(e.key, 'moveLeft') || e.key === 'ArrowLeft') setFighterMoveInput(gameState, { left: false });
      if (matchesBind(e.key, 'moveRight') || e.key === 'ArrowRight') setFighterMoveInput(gameState, { right: false });
      if (matchesBind(e.key, 'block') || e.key === 'Shift') setFighterMoveInput(gameState, { block: false });
    }
    if (gameState.activeSport?.status === 'PLAYING') {
      if (matchesBind(e.key, 'moveUp') || e.key === 'ArrowUp') setSportMoveInput(gameState, { up: false });
      if (matchesBind(e.key, 'moveDown') || e.key === 'ArrowDown') setSportMoveInput(gameState, { down: false });
      if (matchesBind(e.key, 'moveLeft') || e.key === 'ArrowLeft') setSportMoveInput(gameState, { left: false });
      if (matchesBind(e.key, 'moveRight') || e.key === 'ArrowRight') setSportMoveInput(gameState, { right: false });
    }
    if (gameState.activeCourse?.status === 'RUNNING') {
      if (matchesBind(e.key, 'moveUp') || e.key === 'ArrowUp') setCourseMoveInput(gameState, { up: false });
      if (matchesBind(e.key, 'moveDown') || e.key === 'ArrowDown') setCourseMoveInput(gameState, { down: false });
      if (matchesBind(e.key, 'moveLeft') || e.key === 'ArrowLeft') setCourseMoveInput(gameState, { left: false });
      if (matchesBind(e.key, 'moveRight') || e.key === 'ArrowRight') setCourseMoveInput(gameState, { right: false });
    }
  });

  function updateKeyboardPan(dt) {
    if (mapNav.current().id !== 'overworld') return;
    const speed = 520 * dt;
    let dx = 0;
    let dy = 0;
    for (const k of heldKeys) {
      if (matchesBind(k, 'moveUp') || k === 'arrowup') dy += speed;
      if (matchesBind(k, 'moveDown') || k === 'arrowdown') dy -= speed;
      if (matchesBind(k, 'moveLeft') || k === 'arrowleft') dx += speed;
      if (matchesBind(k, 'moveRight') || k === 'arrowright') dx -= speed;
    }
    if (dx !== 0 || dy !== 0) {
      btnFollow.classList.remove('active-toggle');
      camera.panByScreenDelta(dx, dy);
    }
  }

  // Pointer pan, Pool aiming, and world picking
  let isPointerDown = false;
  let dragged = false;
  let lastX = 0, lastY = 0, startX = 0, startY = 0;

  canvas.addEventListener('pointerdown', (e) => {
    const gameState = getState();
    if (gameState.activeSport?.status === 'PLAYING' && gameState.activeSport.sportId === 'pool') {
      const rect = canvas.getBoundingClientRect();
      handlePoolPointer(gameState, (e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height, true);
      return;
    }
    isPointerDown = true;
    dragged = false;
    startX = lastX = e.clientX;
    startY = lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    const gameState = getState();
    if (gameState.activeSport?.status === 'PLAYING' && gameState.activeSport.sportId === 'pool') {
      const rect = canvas.getBoundingClientRect();
      handlePoolPointer(gameState, (e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height, false);
      return;
    }
    if (!isPointerDown || mapNav.current().id !== 'overworld') return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    if (Math.hypot(e.clientX - startX, e.clientY - startY) > 6) {
      dragged = true;
      canvas.classList.add('dragging');
      btnFollow.classList.remove('active-toggle');
      camera.panByScreenDelta(dx, dy);
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!isPointerDown) return;
    isPointerDown = false;
    canvas.classList.remove('dragging');
    if (dragged) return;

    const curScene = mapNav.current().id;
    if (curScene !== 'overworld') {
      if (curScene !== 'sports_complex' && curScene !== 'obstacle_course' && curScene !== 'sparring_dojo' && curScene !== 'casino_lounge') {
        setDrawerOpen(true);
      }
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const { wx, wy } = camera.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    const gameState = getState();

    // 1. Pet click
    let closestPet = null;
    let bestDist = 48;
    for (const pet of gameState.pets) {
      const d = Math.hypot(pet.runtime.x - wx, pet.runtime.y - wy);
      if (d < bestDist) { bestDist = d; closestPet = pet; }
    }
    if (closestPet) {
      gameState.selectedId = closestPet.id;
      particles.spawnClickRing(closestPet.runtime.x, closestPet.runtime.y + 28, '#e76f51');
      const zone = getZoneAt(closestPet.runtime.x, closestPet.runtime.y);
      const distToZone = Math.hypot(zone.wx - closestPet.runtime.x, zone.wy - closestPet.runtime.y);
      const mappedScene = distToZone < 220 ? SPOT_TO_SCENE[zone.id] : null;
      if (mappedScene && mappedScene !== 'overworld') {
        mapNav.goTo(mappedScene);
        onMapChanged();
        if (mappedScene === 'derby_arena') openRaceLobby();
        if (mappedScene === 'sparring_dojo') openDojoLobby();
        if (mappedScene === 'sports_complex') openSportsLobby();
        if (mappedScene === 'obstacle_course') openCourseLobby();
        if (mappedScene === 'casino_lounge') openCasinoLobby();
      }
      setDrawerOpen(true);
      refreshAll();
      return;
    }

    // 2. Derby Track click
    const raceSpot = ISLAND_SPOTS.race;
    if (Math.abs(wx - raceSpot.wx) < 230 && Math.abs(wy - raceSpot.wy) < 75) {
      mapNav.goTo('derby_arena');
      onMapChanged();
      openRaceLobby();
      return;
    }

    // 3. Other spots
    for (const spot of Object.values(ISLAND_SPOTS)) {
      if (spot.id === 'race') continue;
      if (Math.hypot(spot.wx - wx, spot.wy - wy) < 68) {
        const pet = getSelectedPet(gameState);
        if (!['WORKING', 'SLEEPING', 'RACING', 'SPARRING', 'PLAYING_SPORT', 'OBSTACLE_RUN'].includes(pet.runtime.state)) {
          pet.runtime.spotId = spot.id;
          pet.runtime.targetX = spot.id === 'pond' ? spot.wx + 122 : spot.wx;
          pet.runtime.targetY = spot.wy;
          pet.runtime.state = 'GOING_TO_SPOT';
          pet.runtime.stateTimer = 12;
          particles.spawnClickRing(spot.wx, spot.wy, '#2a9d8f');
          speak(pet, `Heading to ${spot.label}!`, 1.15);
        }
        const targetScene = SPOT_TO_SCENE[spot.id];
        if (targetScene && targetScene !== 'overworld') {
          mapNav.goTo(targetScene);
          onMapChanged();
          if (targetScene === 'sparring_dojo') openDojoLobby();
          if (targetScene === 'sports_complex') openSportsLobby();
          if (targetScene === 'obstacle_course') openCourseLobby();
          if (targetScene === 'casino_lounge') openCasinoLobby();
        }
        return;
      }
    }

    // 4. Open ground walk
    const pet = getSelectedPet(gameState);
    if (!['WORKING', 'SLEEPING', 'RACING', 'SPARRING', 'PLAYING_SPORT', 'OBSTACLE_RUN'].includes(pet.runtime.state)) {
      const target = clampToIsland(wx, wy);
      pet.runtime.spotId = null;
      pet.runtime.targetX = target.x;
      pet.runtime.targetY = target.y;
      pet.runtime.state = 'WANDERING';
      pet.runtime.stateTimer = 8;
      particles.spawnClickRing(target.x, target.y, '#f4d35e');
    }
  });

  canvas.addEventListener(
    'wheel',
    (e) => {
      if (mapNav.current().id !== 'overworld') return;
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      camera.zoomAt(e.deltaY < 0 ? 1.1 : 0.91, e.clientX - rect.left, e.clientY - rect.top);
    },
    { passive: false }
  );

  return { dispatchMicro, updateKeyboardPan, setDrawerOpen };
}