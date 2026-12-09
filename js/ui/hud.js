import { getMood } from '../core/petSchema.js';
import { getSelectedPet } from '../core/state.js';
import { getRelation, getRelationLabel } from '../social/relations.js';

export function renderPetTabs(gameState, onSelect) {
  const container = document.getElementById('petTabs');
  container.innerHTML = gameState.pets.map(p => `
    <button class="pet-tab ${p.id === gameState.selectedId ? 'active' : ''}" data-id="${p.id}">
      ${p.dna.name}
    </button>
  `).join('');
  container.querySelectorAll('.pet-tab').forEach(btn => {
    btn.onclick = () => onSelect(btn.dataset.id);
  });
}

export function renderHUD(gameState) {
  const pet = getSelectedPet(gameState);
  const s = pet.stats;
  const mood = getMood(pet);

  document.getElementById('hudCoins').textContent = `🪙 ${gameState.coins}`;

  const favLabel = pet.tastes.discoveredFav ? pet.tastes.favorite : '? (feed to find)';
  const hateLabel = pet.tastes.discoveredHated ? pet.tastes.hated : '? (feed to find)';
  document.getElementById('tasteSummary').innerHTML =
    `<strong>Mood:</strong> ${mood} &nbsp;|&nbsp; <strong>Fav:</strong> ${favLabel}<br><strong>Dislikes:</strong> ${hateLabel}`;

  const setBar = (id, val, color) => {
    document.getElementById('val' + id).textContent = Math.round(val) + '%';
    const el = document.getElementById('bar' + id);
    el.style.width = val + '%';
    el.style.background = val < 30 ? '#ff6b6b' : color;
  };
  setBar('Hunger', s.hunger, '#ff9f1c');
  setBar('Energy', s.energy, '#4ecdc4');
  setBar('Hygiene', s.hygiene, '#4ea8de');
  setBar('Happiness', s.happiness, '#ff6b6b');

  const extra = pet.runtime.job
    ? `Working ${pet.runtime.job.label} (${Math.ceil(pet.runtime.job.duration - pet.runtime.job.elapsed)}s)`
    : pet.runtime.state.replace('_', ' ');
  document.getElementById('hudSelected').textContent = `Selected: ${pet.dna.name} • ${mood} (${extra})`;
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
  document.getElementById('personalityContainer').innerHTML = traits.map(t => `
    <div class="trait-row">
      <div class="trait-ends"><span>${t.left}</span><span>${t.right}</span></div>
      <div class="trait-bar"><div class="trait-pip" style="left:${pet.personality[t.key]}%"></div></div>
    </div>
  `).join('');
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
          <span>${getRelationLabel(rel)} (${rel.affection}♥ / ${rel.rivalry}⚔)</span>
        </div>
      `);
    }
  }
  container.innerHTML = pairs.length ? pairs.join('') : '<div class="empty-hint">Add another islander to spark relationships!</div>';
}

export function renderMemories(gameState) {
  document.getElementById('memoryLog').innerHTML = gameState.memories.map(m => `
    <div class="memory-item">
      <span class="memory-time">${m.time}</span>
      ${m.text}
    </div>
  `).join('');
}

export function renderPhrases(gameState) {
  const pet = getSelectedPet(gameState);
  document.getElementById('phraseList').textContent = 'Vocab: ' + pet.catchphrases.join(' • ');
}