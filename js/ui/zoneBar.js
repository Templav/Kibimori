import { playUiClick, speak } from '../core/audio.js';
import { getSelectedPet } from '../core/state.js';
import { getItemCount } from '../economy/backpack.js';
import { getItemsByCategory } from '../economy/itemCatalog.js';
import { SCENE_MAPS, getPetsInScene } from '../map/scenes.js';
import { ISLAND_SPOTS } from '../map/zones.js';
import {
  APARTMENT_THEMES,
  COOK_RECIPES,
  cookRecipe,
  farmSlotInteract,
  gatherInZone,
  placeDecorInApartment,
  runTownJob,
  setApartmentTheme,
  togglePetApartmentRest
} from '../world/zoneActivities.js';

let lastZoneToast = '';

export function renderZoneBar(gameState, sceneId, { getMentorInfo, refreshAll, saveGame, openCommunity }) {
  const bar = document.getElementById('zoneActionBar');
  if (!bar) return;

  if (!sceneId || sceneId === 'overworld' || sceneId === 'derby_arena' || sceneId === 'sparring_dojo' || sceneId === 'sports_complex' || sceneId === 'obstacle_course' || sceneId === 'casino_lounge') {
    bar.hidden = true;
    return;
  }

  bar.hidden = false;
  const scene = SCENE_MAPS[sceneId];
  const localPets = getPetsInScene(gameState, sceneId);
  const selectedPet = getSelectedPet(gameState);
  const mentor = getMentorInfo();

  const petPresence = localPets.length
    ? localPets.map((p) => p.dna.name).join(', ')
    : 'No pets wandering here right now';

  let actionsHtml = '';

  if (sceneId === 'forest' || sceneId === 'mines' || sceneId === 'lake' || sceneId === 'grove_market') {
    const gatherLabel =
      sceneId === 'forest'
        ? '🪓 Chop & Forage'
        : sceneId === 'mines'
          ? '⛏️ Mine Vein'
          : sceneId === 'lake'
            ? '🎣 Cast Line'
            : '🍓 Forage Berries';
    actionsHtml = `
      <button class="primary" id="zbGather">${gatherLabel}</button>
      <button class="teal" id="zbTownJob">📋 Town Duty</button>
    `;
  } else if (sceneId === 'farm_valley') {
    const plots = gameState.farm?.plots || [];
    actionsHtml = `
      <div class="farm-bed-btns">
        ${plots
          .map((p, idx) => {
            const label = p.state === 'empty' ? `Plant #${idx + 1}` : p.state === 'ready' ? `Harvest #${idx + 1}!` : p.watered ? `#${idx + 1} (${Math.round(p.progress)}%)` : `Water #${idx + 1}`;
            return `<button class="tiny-btn ${p.state === 'ready' ? 'secondary' : ''}" data-plot="${idx}">${label}</button>`;
          })
          .join('')}
      </div>
      <button class="teal" id="zbTownJob">📋 Farm Duty</button>
    `;
  } else if (sceneId === 'kitchen') {
    actionsHtml = `
      ${COOK_RECIPES.map((r) => `<button class="tiny-btn" data-cook="${r.id}">${r.icon} ${r.name}</button>`).join('')}
      <button class="teal" id="zbTownJob">📋 Lunch Rush Job</button>
    `;
  } else if (sceneId === 'apartments') {
    const resting = (gameState.apartment?.restingPetIds || []).includes(selectedPet?.id);
    const decorItems = getItemsByCategory('decor');
    actionsHtml = `
      <button class="primary" id="zbRestPet">${resting ? `☀️ Wake ${selectedPet?.dna.name}` : `🛏️ Rest ${selectedPet?.dna.name}`}</button>
      <select id="zbAptTheme" class="tiny-select">
        ${APARTMENT_THEMES.map((t) => `<option value="${t.id}" ${gameState.apartment?.theme === t.id ? 'selected' : ''}>Room: ${t.label}</option>`).join('')}
      </select>
      ${decorItems
        .map((d) => {
          const placed = (gameState.apartment?.placedDecor || []).includes(d.id);
          const inBag = getItemCount(gameState, d.id);
          return `<button class="tiny-btn" data-decor="${d.id}" ${placed || inBag <= 0 ? 'disabled' : ''}>${placed ? `${d.icon} Placed` : `Place ${d.icon} (${inBag})`}</button>`;
        })
        .join('')}
    `;
  } else {
    actionsHtml = `
      <button class="teal" id="zbTownJob">📋 Lantern Duty</button>
      <button class="secondary" id="zbOpenBoard">🏗️ Community Board</button>
    `;
  }

  bar.innerHTML = `
    <div class="zone-bar-top">
      <div>
        <strong>${scene.icon} ${scene.label}</strong>
        <small class="zone-presence">Present here: <strong>${petPresence}</strong></small>
      </div>
      <div class="zone-bar-right">
        <button class="tiny-btn" id="zbCallPet" title="Tell selected pet to walk over here">📢 Call ${selectedPet?.dna.name || 'Pet'}</button>
        <button class="tiny-btn" id="zbOpenProg">🏆 Skills</button>
      </div>
    </div>
    <div class="zone-bar-actions">${actionsHtml}</div>
    ${lastZoneToast ? `<div class="zone-toast">${lastZoneToast}</div>` : ''}
  `;

  const setToast = (msg) => {
    lastZoneToast = msg;
    refreshAll();
    saveGame(gameState);
  };

  document.getElementById('zbCallPet').onclick = () => {
    const spot = scene?.spotId ? ISLAND_SPOTS[scene.spotId] : null;
    if (!spot || !selectedPet) return;
    playUiClick(580);
    selectedPet.runtime.spotId = spot.id;
    selectedPet.runtime.targetX = spot.id === 'pond' ? spot.wx + 122 : spot.wx;
    selectedPet.runtime.targetY = spot.wy;
    selectedPet.runtime.state = 'GOING_TO_SPOT';
    selectedPet.runtime.stateTimer = 14;
    speak(selectedPet, `On my way to ${scene.label}!`, 1.25);
    setToast(`${selectedPet.dna.name} is walking over from the Hub...`);
  };

  document.getElementById('zbOpenProg').onclick = () => openCommunity('skills');
  const openBoardBtn = document.getElementById('zbOpenBoard');
  if (openBoardBtn) openBoardBtn.onclick = () => openCommunity('community');

  const gatherBtn = document.getElementById('zbGather');
  if (gatherBtn) {
    gatherBtn.onclick = () => {
      playUiClick(620);
      const res = gatherInZone(gameState, sceneId, localPets[0] || selectedPet, mentor);
      setToast(res.msg);
    };
  }

  const jobBtn = document.getElementById('zbTownJob');
  if (jobBtn) {
    jobBtn.onclick = () => {
      playUiClick(600);
      const res = runTownJob(gameState, sceneId, localPets[0] || selectedPet, mentor);
      setToast(res.msg);
    };
  }

  bar.querySelectorAll('[data-plot]').forEach((btn) => {
    btn.onclick = () => {
      playUiClick(590);
      const res = farmSlotInteract(gameState, Number(btn.dataset.plot), localPets[0] || selectedPet, mentor);
      setToast(res.msg);
    };
  });

  bar.querySelectorAll('[data-cook]').forEach((btn) => {
    btn.onclick = () => {
      playUiClick(640);
      const res = cookRecipe(gameState, btn.dataset.cook, localPets[0] || selectedPet, mentor);
      setToast(res.msg);
    };
  });

  const restBtn = document.getElementById('zbRestPet');
  if (restBtn) {
    restBtn.onclick = () => {
      playUiClick(540);
      const res = togglePetApartmentRest(gameState, selectedPet);
      setToast(res.msg);
    };
  }

  const themeSel = document.getElementById('zbAptTheme');
  if (themeSel) {
    themeSel.onchange = () => {
      setApartmentTheme(gameState, themeSel.value);
      setToast(`Updated bedroom style!`);
    };
  }

  bar.querySelectorAll('[data-decor]').forEach((btn) => {
    btn.onclick = () => {
      playUiClick(660);
      const res = placeDecorInApartment(gameState, btn.dataset.decor);
      setToast(res.msg);
    };
  });
}