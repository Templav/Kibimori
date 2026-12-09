/**
 * KIBIMORI v0.2 — HUD Panels, Logs & DNA Creator Modal
 */

import { getRelation, getRelationLabel, getSelectedPet } from './storage.js';
import { drawPet } from './renderer2d.js';

// --- PANEL RENDERERS ---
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

export function updateUI(gameState) {
  const pet = getSelectedPet(gameState);
  const s = pet.stats;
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
  document.getElementById('hudSelected').textContent = `Selected: ${pet.dna.name} (${pet.runtime.state})`;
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
          <span><strong>${a.dna.name}</strong> & <strong>${b.dna.name}</strong></span>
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

export function renderSelectedPetUI(gameState, onSelect) {
  renderPetTabs(gameState, onSelect);
  updateUI(gameState);
  renderPersonality(gameState);
  renderPhrases(gameState);
}

// --- DNA CREATOR MODAL ---
export function setupCreatorModal(gameState, onSaved) {
  const modal = document.getElementById('creatorModal');
  const previewCanvas = document.getElementById('previewCanvas');
  const previewCtx = previewCanvas.getContext('2d');

  function getDraftDNA() {
    const base = getSelectedPet(gameState).dna;
    return {
      ...base,
      name: document.getElementById('dnaName').value.trim() || base.name,
      color: document.getElementById('dnaColor').value,
      body: document.getElementById('dnaBody').value,
      ears: document.getElementById('dnaEars').value,
      eyes: document.getElementById('dnaEyes').value,
      mouth: document.getElementById('dnaMouth').value,
      scaleX: parseFloat(document.getElementById('dnaScaleX').value),
      scaleY: parseFloat(document.getElementById('dnaScaleY').value)
    };
  }

  function renderPreview() {
    previewCtx.clearRect(0, 0, 180, 180);
    drawPet(previewCtx, 90, 96, getDraftDNA(), 0, false, false, false);
  }

  document.getElementById('btnOpenCreator').onclick = () => {
    const pet = getSelectedPet(gameState);
    const d = pet.dna;
    document.getElementById('modalTargetName').textContent = d.name;
    document.getElementById('dnaName').value = d.name;
    document.getElementById('dnaColor').value = d.color;
    document.getElementById('dnaBody').value = d.body;
    document.getElementById('dnaEars').value = d.ears;
    document.getElementById('dnaEyes').value = d.eyes;
    document.getElementById('dnaMouth').value = d.mouth;
    document.getElementById('dnaScaleX').value = d.scaleX;
    document.getElementById('dnaScaleY').value = d.scaleY;
    renderPreview();
    modal.showModal();
  };

  ['dnaName', 'dnaColor', 'dnaBody', 'dnaEars', 'dnaEyes', 'dnaMouth', 'dnaScaleX', 'dnaScaleY'].forEach(id => {
    document.getElementById(id).addEventListener('input', renderPreview);
  });

  document.getElementById('btnCloseCreator').onclick = () => modal.close();
  document.getElementById('btnSaveDNA').onclick = () => {
    const pet = getSelectedPet(gameState);
    pet.dna = getDraftDNA();
    modal.close();
    onSaved(pet);
  };
}