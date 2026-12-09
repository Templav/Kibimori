import { getSelectedPet } from '../core/state.js';
import { drawPet } from '../render/canvas2d.js';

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