import {
  formatClockTime,
  getSeasonName,
  getTimePhase,
  getWeatherPhase,
  isNightForSleep
} from '../core/clock.js';
import { getMood } from '../core/petSchema.js';
import { getSelectedPet } from '../core/state.js';
import { getRelation, getRelationLabel } from '../social/relations.js';

function vitalColor(pet) {
  const minStat = Math.min(pet.stats.hunger, pet.stats.energy, pet.stats.hygiene, pet.stats.happiness);
  if (minStat < 30) return '#e76f51';
  if (minStat < 60) return '#f4a261';
  return '#52b788';
}

export function renderPetTabs(gameState, onSelect) {
  const container = document.getElementById('petTabs');
  container.innerHTML = gameState.pets
    .map(
      (p) => `
      <button class="pet-tab ${p.id === gameState.selectedId ? 'active' : ''}" data-id="${p.id}">
        <span class="vital-dot" style="background:${vitalColor(p)}"></span>
        ${p.dna.name}
      </button>
    `
    )
    .join('');
  container.querySelectorAll('.pet-tab').forEach((btn) => {
    btn.onclick = () => onSelect(btn.dataset.id);
  });
}

export function renderClockHUD(gameState) {
  const clock = gameState.clock;
  if (!clock) return;
  const phase = getTimePhase(clock);
  const weather = getWeatherPhase(clock);
  const weatherIcon = weather === 'Drizzle' ? '🌧️' : weather === 'Breeze' ? '🍃' : phase === 'Night' ? '🌙' : '☀️';

  document.getElementById('hudClock').textContent =
    `Day ${clock.day} · ${getSeasonName(clock)} · ${formatClockTime(clock)} · ${weatherIcon} ${weather}`;

  const sleepBtn = document.getElementById('btnSleepVote');
  if (sleepBtn) {
    const canSleep = isNightForSleep(clock);
    const votes = clock.sleepVotes.length;
    const needed = Math.max(1, clock.activePlayers || 1);
    sleepBtn.disabled = !canSleep;
    sleepBtn.classList.toggle('active-toggle', votes > 0);
    sleepBtn.textContent = clock.fastForwardingSleep
      ? '⏩ Sleeping...'
      : `🌙 Sleep (${votes}/${needed})`;
  }
}

export function renderHUD(gameState) {
  const pet = getSelectedPet(gameState);
  const s = pet.stats;
  const mood = getMood(pet);

  document.getElementById('hudCoins').textContent = `🪙 ${gameState.coins}`;
  document.getElementById('tasteSummary').textContent = `Mood: ${mood} · Tomorrow: ${gameState.clock?.tomorrowWeather || 'Clear'}`;

  const setBar = (id, val, color) => {
    document.getElementById('val' + id).textContent = Math.round(val) + '%';
    const el = document.getElementById('bar' + id);
    el.style.width = val + '%';
    el.style.background = val < 30 ? '#e76f51' : color;
  };
  setBar('Hunger', s.hunger, '#f4a261');
  setBar('Energy', s.energy, '#2a9d8f');
  setBar('Hygiene', s.hygiene, '#4ea8de');
  setBar('Happiness', s.happiness, '#e76f51');

  const extra = pet.runtime.job
    ? `${pet.runtime.job.label}`
    : pet.runtime.state.toLowerCase().replace(/_/g, ' ');
  document.getElementById('hudSelected').textContent = `${pet.dna.name} • ${extra}`;
  renderClockHUD(gameState);
}

export function renderPersonality(gameState) {
  const pet = getSelectedPet(gameState);
  const traits = [
    { key: 'social', left: 'Shy', right: 'Outgoing' },
    { key: 'energy', left: 'Chill', right: 'Hyper' },
    { key: 'chaos', left: 'Sweet', right: 'Chaotic' },
    { key: 'logic', left: 'Goofy', right: 'Logical' },
    { key: 'neatness', left: 'Messy', right: 'Neat' }
  ];
  document.getElementById('personalityContainer').innerHTML = traits
    .map(
      (t) => `
      <div class="trait-row">
        <div class="trait-ends"><span>${t.left}</span><span>${t.right}</span></div>
        <div class="trait-bar"><div class="trait-pip" style="left:${pet.personality[t.key]}%"></div></div>
      </div>
    `
    )
    .join('');
}

export function renderRelations(gameState) {
  const container = document.getElementById('relationLog');
  const pairs = [];
  for (let i = 0; i < gameState.pets.length; i++) {
    for (let j = i + 1; j < gameState.pets.length; j++) {
      const a = gameState.pets[i];
      const b = gameState.pets[j];
      const rel = getRelation(gameState, a.id, b.id);
      pairs.push(`
        <div class="rel-item">
          <span><strong>${a.dna.name}</strong> &amp; <strong>${b.dna.name}</strong></span>
          <span>${getRelationLabel(rel)}</span>
        </div>
      `);
    }
  }
  container.innerHTML = pairs.length
    ? pairs.join('')
    : '<div class="empty-hint">Add another islander for bonds.</div>';
}

export function renderMemories(gameState) {
  document.getElementById('memoryLog').innerHTML = gameState.memories
    .map(
      (m) => `
      <div class="memory-item">
        <span class="memory-time">${m.time}</span>
        ${m.text}
      </div>
    `
    )
    .join('');
}

export function renderPhrases(gameState) {
  const pet = getSelectedPet(gameState);
  document.getElementById('phraseList').textContent = pet.catchphrases.join(' · ');
}