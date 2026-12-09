import { describeRelation, getPairRelation, getSelectedPet } from './storage.js';
import { drawPet } from './renderer2d.js';

const PERSONALITY_AXES = [
  { key: 'social', low: 'Shy', high: 'Outgoing' },
  { key: 'energy', low: 'Chill', high: 'Hyper' },
  { key: 'chaos', low: 'Calm', high: 'Chaotic' },
  { key: 'logic', low: 'Goofy', high: 'Logical' },
  { key: 'neatness', low: 'Messy', high: 'Neat' }
];

const VITAL_COLORS = {
  Hunger: '#e09f3e',
  Energy: '#2a9d8f',
  Hygiene: '#457b9d',
  Happiness: '#e05a47'
};

function renderTabs(state, onSelect) {
  const container = document.getElementById('petTabs');
  container.replaceChildren(
    ...state.pets.map((pet) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tab${pet.id === state.selectedId ? ' active' : ''}`;
      btn.textContent = pet.dna.name;
      btn.addEventListener('click', () => onSelect(pet.id));
      return btn;
    })
  );
}

export function renderVitals(state) {
  const pet = getSelectedPet(state);
  for (const [label, color] of Object.entries(VITAL_COLORS)) {
    const raw = pet.stats[label.toLowerCase()];
    const pct = Math.round(raw);
    document.getElementById(`val${label}`).textContent = `${pct}%`;
    const bar = document.getElementById(`bar${label}`);
    bar.style.width = `${raw}%`;
    bar.style.background = raw < 30 ? '#e05a47' : color;
  }
  document.getElementById('hudSelected').textContent = `${pet.dna.name} · ${pet.runtime.state.replace('_', ' ')}`;
}

export function renderPersonality(state) {
  const pet = getSelectedPet(state);
  const container = document.getElementById('personalityContainer');
  container.innerHTML = PERSONALITY_AXES.map(
    (axis) => `
      <div>
        <div class="trait-labels"><span>${axis.low}</span><span>${axis.high}</span></div>
        <div class="trait-track">
          <div class="trait-marker" style="left:${pet.personality[axis.key]}%"></div>
        </div>
      </div>
    `
  ).join('');
}

export function renderPhrases(state) {
  const pet = getSelectedPet(state);
  document.getElementById('phraseList').textContent = `Phrases: ${pet.catchphrases.join(', ')}`;
}

export function renderRelations(state) {
  const container = document.getElementById('relationLog');
  const rows = [];
  for (let i = 0; i < state.pets.length; i++) {
    for (let j = i + 1; j < state.pets.length; j++) {
      const a = state.pets[i];
      const b = state.pets[j];
      const rel = getPairRelation(state, a.id, b.id);
      const row = document.createElement('div');
      row.className = 'feed-row';
      row.innerHTML = `<span>${a.dna.name} &amp; ${b.dna.name}</span><span>${describeRelation(rel)} (${Math.round(rel.affection)} / ${Math.round(rel.rivalry)})</span>`;
      rows.push(row);
    }
  }
  if (!rows.length) {
    const empty = document.createElement('p');
    empty.className = 'muted-text';
    empty.textContent = 'Add another islander to track relationships.';
    container.replaceChildren(empty);
    return;
  }
  container.replaceChildren(...rows);
}

export function renderLogs(state) {
  const container = document.getElementById('memoryLog');
  container.replaceChildren(
    ...state.logs.map((entry) => {
      const item = document.createElement('div');
      item.className = 'log-entry';
      const time = document.createElement('span');
      time.className = 'log-time';
      time.textContent = entry.time;
      const body = document.createTextNode(entry.text);
      item.append(time, body);
      return item;
    })
  );
}

export function renderSelectedPet(state, onSelect) {
  renderTabs(state, onSelect);
  renderVitals(state);
  renderPersonality(state);
  renderPhrases(state);
}

export function bindAppearanceModal(state, onSave) {
  const dialog = document.getElementById('creatorModal');
  const form = document.getElementById('creatorForm');
  const preview = document.getElementById('previewCanvas');
  const pCtx = preview.getContext('2d');

  const fields = {
    name: document.getElementById('dnaName'),
    color: document.getElementById('dnaColor'),
    body: document.getElementById('dnaBody'),
    ears: document.getElementById('dnaEars'),
    eyes: document.getElementById('dnaEyes'),
    mouth: document.getElementById('dnaMouth'),
    scaleX: document.getElementById('dnaScaleX'),
    scaleY: document.getElementById('dnaScaleY')
  };

  function readDraft() {
    const current = getSelectedPet(state).dna;
    return {
      ...current,
      name: fields.name.value.trim() || current.name,
      color: fields.color.value,
      body: fields.body.value,
      ears: fields.ears.value,
      eyes: fields.eyes.value,
      mouth: fields.mouth.value,
      scaleX: Number(fields.scaleX.value),
      scaleY: Number(fields.scaleY.value)
    };
  }

  function paintPreview() {
    pCtx.clearRect(0, 0, preview.width, preview.height);
    drawPet(pCtx, 90, 96, readDraft(), 0, false, false, false);
  }

  document.getElementById('btnOpenCreator').addEventListener('click', () => {
    const pet = getSelectedPet(state);
    const dna = pet.dna;
    document.getElementById('modalTargetName').textContent = `Editing ${dna.name}`;
    fields.name.value = dna.name;
    fields.color.value = dna.color;
    fields.body.value = dna.body;
    fields.ears.value = dna.ears;
    fields.eyes.value = dna.eyes;
    fields.mouth.value = dna.mouth;
    fields.scaleX.value = dna.scaleX;
    fields.scaleY.value = dna.scaleY;
    paintPreview();
    dialog.showModal();
  });

  Object.values(fields).forEach((input) => input.addEventListener('input', paintPreview));
  document.getElementById('btnCancelCreator').addEventListener('click', () => dialog.close());

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const pet = getSelectedPet(state);
    pet.dna = readDraft();
    dialog.close();
    onSave(pet);
  });
}