import { playUiClick } from '../core/audio.js';
import { saveCustomRig } from '../core/rigStore.js';
import { getSelectedPet } from '../core/state.js';
import { drawPet } from '../render/canvas2d.js';
import {
  JOINT_ROLES,
  analyzeDrawingSkeleton,
  analyzeDrawingWithOptionalAI,
  buildSegmentedRig,
  createJoint,
  createPresetSkeleton,
  drawRiggedPet,
  getRoleMeta
} from '../rig/autoRigger.js';

const BODIES = ['pill', 'chonk', 'pear', 'bean', 'cloud', 'star', 'teardrop', 'boxy'];
const EARS = ['none', 'bunny', 'cat', 'floppy', 'bear', 'sprout', 'horns', 'antenna'];
const EYES = ['dot', 'star', 'sleepy', 'derp', 'sparkle', 'angry', 'happy', 'cyclops'];
const MOUTHS = ['cat', 'smile', 'blep', 'squiggle', 'open', 'beak', 'fang'];
const PATTERNS = ['none', 'blush', 'freckles', 'belly', 'stripes', 'spots'];
const TAILS = ['none', 'puff', 'cat_tail', 'wings', 'fin', 'cape'];
const PALETTE = ['#ff9f9f', '#ffd166', '#80ed99', '#72efdd', '#90e0ef', '#c77dff', '#ffadad', '#fffcf4', '#8d5b4c', '#3a332c'];

export function setupCreatorModal(getGameStateOrState, onSave) {
  const getState = typeof getGameStateOrState === 'function' ? getGameStateOrState : () => getGameStateOrState;

  const dialog = document.getElementById('creatorModal');
  const previewCanvas = document.getElementById('previewCanvas');
  const previewCtx = previewCanvas.getContext('2d');

  const drawCanvas = document.getElementById('studioDrawCanvas');
  const drawCtx = drawCanvas.getContext('2d');
  const skelOverlay = document.getElementById('studioSkeletonCanvas');
  const skelCtx = skelOverlay.getContext('2d');
  const animCanvas = document.getElementById('studioAnimCanvas');
  const animCtx = animCanvas.getContext('2d');

  let creatorTab = 'modular';
  let previewPhase = 0;
  let rafId = null;

  let brushColor = '#3a332c';
  let brushSize = 10;
  let tool = 'brush'; // 'brush' | 'eraser' | 'add_joint' | 'pin'
  let symmetry = false;
  let undoStack = [];
  let currentAnalysis = null;
  let selectedJointId = null;
  let builtRigPreview = null;
  let builtRigImgs = null;
  let draggingJointId = null;

  function readDraftDna(pet) {
    return {
      ...pet.dna,
      name: document.getElementById('dnaName').value.trim() || pet.dna.name,
      color: document.getElementById('dnaColor').value,
      accentColor: document.getElementById('dnaAccent').value,
      body: document.getElementById('dnaBody').value,
      ears: document.getElementById('dnaEars').value,
      eyes: document.getElementById('dnaEyes').value,
      mouth: document.getElementById('dnaMouth').value,
      pattern: document.getElementById('dnaPattern').value,
      tail: document.getElementById('dnaTail').value,
      voicePitch: Number(document.getElementById('dnaPitch').value) || 340,
      scaleX: Number(document.getElementById('dnaScaleX').value) || 1,
      scaleY: Number(document.getElementById('dnaScaleY').value) || 1,
      customRigId: null
    };
  }

  function populateModularForm(pet) {
    document.getElementById('modalTargetName').textContent = pet.dna.name;
    document.getElementById('dnaName').value = pet.dna.name;
    document.getElementById('dnaColor').value = pet.dna.color || '#ffb5a7';
    document.getElementById('dnaAccent').value = pet.dna.accentColor || '#ffd166';
    document.getElementById('dnaBody').value = pet.dna.body || 'pill';
    document.getElementById('dnaEars').value = pet.dna.ears || 'none';
    document.getElementById('dnaEyes').value = pet.dna.eyes || 'dot';
    document.getElementById('dnaMouth').value = pet.dna.mouth || 'cat';
    document.getElementById('dnaPattern').value = pet.dna.pattern || 'none';
    document.getElementById('dnaTail').value = pet.dna.tail || 'none';
    document.getElementById('dnaPitch').value = pet.dna.voicePitch || 340;
    document.getElementById('dnaScaleX').value = pet.dna.scaleX || 1;
    document.getElementById('dnaScaleY').value = pet.dna.scaleY || 1;
  }

  function pushUndo() {
    undoStack.push(drawCtx.getImageData(0, 0, drawCanvas.width, drawCanvas.height));
    if (undoStack.length > 25) undoStack.shift();
  }

  function ensureAnalysisShell() {
    if (currentAnalysis && Array.isArray(currentAnalysis.joints)) return currentAnalysis;
    const base = analyzeDrawingSkeleton(drawCanvas);
    if (base) {
      currentAnalysis = { ...base, joints: [], source: 'manual' };
    } else {
      currentAnalysis = {
        bounds: { minX: 32, maxX: 224, minY: 32, maxY: 224, w: 192, h: 192, canvasW: 256, canvasH: 256 },
        joints: [],
        walkStyle: document.getElementById('rigWalkStyle')?.value || 'bouncy_hop',
        voicePitch: 360,
        inferredPersonality: { social: 55, energy: 65, chaos: 55, logic: 50, neatness: 50 },
        source: 'manual'
      };
    }
    return currentAnalysis;
  }

  function renderSkeletonOverlay() {
    skelCtx.clearRect(0, 0, skelOverlay.width, skelOverlay.height);
    if (!currentAnalysis || !Array.isArray(currentAnalysis.joints)) return;
    const joints = currentAnalysis.joints;
    const byId = Object.fromEntries(joints.map((j) => [j.id, j]));

    // Draw parent -> child bone connectors
    skelCtx.strokeStyle = '#3a332c';
    skelCtx.lineWidth = 3;
    for (const j of joints) {
      if (!j.parentId || !byId[j.parentId]) continue;
      const p = byId[j.parentId];
      skelCtx.beginPath();
      skelCtx.moveTo(p.x, p.y);
      skelCtx.lineTo(j.x, j.y);
      skelCtx.stroke();
    }

    // Draw joint pins
    for (const j of joints) {
      const meta = getRoleMeta(j.role);
      const isSel = j.id === selectedJointId;
      skelCtx.fillStyle = meta.color;
      skelCtx.strokeStyle = isSel ? '#ff006e' : '#ffffff';
      skelCtx.lineWidth = isSel ? 3 : 2;
      skelCtx.beginPath();
      skelCtx.arc(j.x, j.y, isSel ? 8.5 : 6.5, 0, Math.PI * 2);
      skelCtx.fill();
      skelCtx.stroke();

      skelCtx.font = '700 10px sans-serif';
      skelCtx.fillStyle = '#3a332c';
      skelCtx.fillText(j.label, j.x + 10, j.y + 3);
    }
  }

  function renderJointUI() {
    const inspector = document.getElementById('jointInspector');
    const listBox = document.getElementById('studioJointList');
    const joints = currentAnalysis?.joints || [];

    if (listBox) {
      if (!joints.length) {
        listBox.innerHTML = `<span class="empty-hint">No joints placed yet. Click <strong>🧠 AI Auto-Rig</strong> or <strong>➕ Add Joint</strong>.</span>`;
      } else {
        listBox.innerHTML = joints
          .map((j) => {
            const meta = getRoleMeta(j.role);
            const parent = joints.find((p) => p.id === j.parentId);
            return `
              <div class="joint-chip-row ${j.id === selectedJointId ? 'selected' : ''}" data-sel-joint="${j.id}">
                <span><span class="joint-color-dot" style="background:${meta.color}"></span>${j.label}</span>
                <small style="color:#6e665e">${parent ? `↳ ${parent.label}` : 'Root'}</small>
              </div>
            `;
          })
          .join('');
        listBox.querySelectorAll('[data-sel-joint]').forEach((row) => {
          row.onclick = () => {
            selectedJointId = row.dataset.selJoint;
            tool = 'pin';
            updateToolButtons();
            renderSkeletonOverlay();
            renderJointUI();
          };
        });
      }
    }

    if (!inspector) return;
    const sel = joints.find((j) => j.id === selectedJointId);
    if (!sel) {
      inspector.innerHTML = `<span class="empty-hint">Tip: Use <strong>➕ Add Joint</strong> to add Head, Torso, Arm, Hand, Leg, Foot, Tail, or Wing—or click a joint to edit its parent or delete it.</span>`;
      return;
    }

    inspector.innerHTML = `
      <strong>Selected: ${sel.label}</strong>
      <select id="editJointRole" class="tiny-select">
        ${JOINT_ROLES.map((r) => `<option value="${r.role}" ${sel.role === r.role ? 'selected' : ''}>${r.label}</option>`).join('')}
      </select>
      <select id="editJointParent" class="tiny-select">
        <option value="">Parent: Root (None)</option>
        ${joints
          .filter((other) => other.id !== sel.id)
          .map((other) => `<option value="${other.id}" ${sel.parentId === other.id ? 'selected' : ''}>Parent: ${other.label}</option>`)
          .join('')}
      </select>
      <button type="button" class="tiny-btn" id="btnDeleteJoint">🗑️ Remove</button>
    `;

    document.getElementById('editJointRole').onchange = async (e) => {
      sel.role = e.target.value;
      sel.label = getRoleMeta(sel.role).label;
      renderSkeletonOverlay();
      renderJointUI();
      await rebuildRigPreview();
    };

    document.getElementById('editJointParent').onchange = async (e) => {
      sel.parentId = e.target.value || null;
      renderSkeletonOverlay();
      renderJointUI();
      await rebuildRigPreview();
    };

    document.getElementById('btnDeleteJoint').onclick = async () => {
      playUiClick(450);
      const removedId = sel.id;
      currentAnalysis.joints = currentAnalysis.joints.filter((j) => j.id !== removedId);
      for (const j of currentAnalysis.joints) {
        if (j.parentId === removedId) j.parentId = currentAnalysis.joints[0]?.id || null;
      }
      selectedJointId = currentAnalysis.joints[0]?.id || null;
      renderSkeletonOverlay();
      renderJointUI();
      await rebuildRigPreview();
    };
  }

  async function rebuildRigPreview() {
    if (!currentAnalysis || !currentAnalysis.joints?.length) {
      builtRigPreview = null;
      builtRigImgs = null;
      return;
    }
    // Refresh pixel bounds from current drawing
    const fresh = analyzeDrawingSkeleton(drawCanvas);
    if (fresh) {
      currentAnalysis.bounds = fresh.bounds;
      currentAnalysis.voicePitch = fresh.voicePitch;
    }
    const walkSel = document.getElementById('rigWalkStyle');
    if (walkSel) currentAnalysis.walkStyle = walkSel.value;

    const rig = buildSegmentedRig(drawCanvas, currentAnalysis, `preview_${Date.now()}`);
    const imgs = {};
    for (const part of rig.parts) {
      const img = new Image();
      await new Promise((res) => {
        img.onload = res;
        img.onerror = res;
        img.src = part.imageData;
      });
      imgs[part.id] = img;
    }
    builtRigPreview = rig;
    builtRigImgs = imgs;

    const status = document.getElementById('studioAiStatus');
    if (status) {
      status.textContent = `${rig.joints.length} Joint${rig.joints.length === 1 ? '' : 's'} · ${rig.walkStyle.replace('_', ' ')} · ${rig.voicePitch}Hz`;
    }
  }

  function animatePreviewLoop() {
    if (!dialog.open) {
      rafId = null;
      return;
    }
    previewPhase += 0.1;
    const pet = getSelectedPet(getState());

    if (creatorTab === 'modular' && pet) {
      previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      const draft = readDraftDna(pet);
      drawPet(previewCtx, 95, 108, draft, previewPhase, false, false, false, null);
    } else if (creatorTab === 'draw') {
      animCtx.clearRect(0, 0, animCanvas.width, animCanvas.height);
      if (builtRigPreview && builtRigImgs) {
        drawRiggedPet(animCtx, 90, 96, builtRigPreview, builtRigImgs, previewPhase, false, 1, 1, false, '');
      } else {
        animCtx.font = '600 12px sans-serif';
        animCtx.fillStyle = '#6e665e';
        animCtx.textAlign = 'center';
        animCtx.fillText('Draw & Auto-Rig or', 90, 84);
        animCtx.fillText('place custom joints!', 90, 102);
      }
    }

    rafId = requestAnimationFrame(animatePreviewLoop);
  }

  function switchTab(next) {
    creatorTab = next;
    document.querySelectorAll('[data-creator-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.creatorTab === next);
    });
    document.getElementById('creatorPaneModular').hidden = next !== 'modular';
    document.getElementById('creatorPaneDraw').hidden = next !== 'draw';
  }

  const swatchRow = document.getElementById('studioSwatches');
  if (swatchRow) {
    swatchRow.innerHTML = PALETTE.map(
      (col) => `<button type="button" class="swatch-btn" data-col="${col}" style="background:${col}" title="${col}"></button>`
    ).join('');
    swatchRow.querySelectorAll('.swatch-btn').forEach((btn) => {
      btn.onclick = () => {
        brushColor = btn.dataset.col;
        tool = 'brush';
        document.getElementById('studioColorPicker').value = brushColor;
        updateToolButtons();
      };
    });
  }

  function updateToolButtons() {
    document.getElementById('toolBrush')?.classList.toggle('active', tool === 'brush');
    document.getElementById('toolEraser')?.classList.toggle('active', tool === 'eraser');
    document.getElementById('toolAddJoint')?.classList.toggle('active', tool === 'add_joint');
    document.getElementById('toolPin')?.classList.toggle('active', tool === 'pin');
    document.getElementById('toolSymmetry')?.classList.toggle('active', symmetry);
  }

  let drawing = false;
  let lastPt = null;

  function canvasCoords(e) {
    const rect = drawCanvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * drawCanvas.width,
      y: ((e.clientY - rect.top) / rect.height) * drawCanvas.height
    };
  }

  function strokeLine(a, b) {
    drawCtx.save();
    drawCtx.lineCap = 'round';
    drawCtx.lineJoin = 'round';
    drawCtx.lineWidth = brushSize;
    if (tool === 'eraser') {
      drawCtx.globalCompositeOperation = 'destination-out';
      drawCtx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      drawCtx.globalCompositeOperation = 'source-over';
      drawCtx.strokeStyle = brushColor;
    }
    drawCtx.beginPath();
    drawCtx.moveTo(a.x, a.y);
    drawCtx.lineTo(b.x, b.y);
    drawCtx.stroke();

    if (symmetry) {
      const w = drawCanvas.width;
      drawCtx.beginPath();
      drawCtx.moveTo(w - a.x, a.y);
      drawCtx.lineTo(w - b.x, b.y);
      drawCtx.stroke();
    }
    drawCtx.restore();
  }

  skelOverlay.addEventListener('pointerdown', async (e) => {
    const pt = canvasCoords(e);
    skelOverlay.setPointerCapture(e.pointerId);

    if (tool === 'add_joint') {
      const analysis = ensureAnalysisShell();
      const role = document.getElementById('addJointRole')?.value || 'custom';
      // Smart default parent: attach to currently selected joint, or torso/root if present
      const defaultParent =
        selectedJointId ||
        analysis.joints.find((j) => j.role === 'torso')?.id ||
        analysis.joints[0]?.id ||
        null;
      const newJoint = createJoint(role, pt.x, pt.y, defaultParent, analysis.joints);
      analysis.joints.push(newJoint);
      selectedJointId = newJoint.id;
      playUiClick(620);
      renderSkeletonOverlay();
      renderJointUI();
      await rebuildRigPreview();
      return;
    }

    if (tool === 'pin' && currentAnalysis?.joints?.length) {
      let closest = null;
      let best = 22;
      for (const j of currentAnalysis.joints) {
        const d = Math.hypot(j.x - pt.x, j.y - pt.y);
        if (d < best) { best = d; closest = j.id; }
      }
      if (closest) {
        selectedJointId = closest;
        draggingJointId = closest;
        renderSkeletonOverlay();
        renderJointUI();
      }
      return;
    }

    pushUndo();
    drawing = true;
    lastPt = pt;
    strokeLine(pt, { x: pt.x + 0.1, y: pt.y + 0.1 });
  });

  skelOverlay.addEventListener('pointermove', (e) => {
    const pt = canvasCoords(e);
    if (draggingJointId && currentAnalysis?.joints) {
      const j = currentAnalysis.joints.find((x) => x.id === draggingJointId);
      if (j) {
        j.x = Math.max(8, Math.min(drawCanvas.width - 8, Math.round(pt.x)));
        j.y = Math.max(8, Math.min(drawCanvas.height - 8, Math.round(pt.y)));
        renderSkeletonOverlay();
      }
      return;
    }
    if (!drawing || !lastPt) return;
    strokeLine(lastPt, pt);
    lastPt = pt;
  });

  skelOverlay.addEventListener('pointerup', async () => {
    if (draggingJointId) {
      draggingJointId = null;
      await rebuildRigPreview();
    }
    drawing = false;
    lastPt = null;
  });

  document.getElementById('toolBrush').onclick = () => { tool = 'brush'; updateToolButtons(); };
  document.getElementById('toolEraser').onclick = () => { tool = 'eraser'; updateToolButtons(); };
  document.getElementById('toolAddJoint').onclick = () => { tool = 'add_joint'; updateToolButtons(); };
  document.getElementById('toolPin').onclick = () => { tool = 'pin'; updateToolButtons(); };
  document.getElementById('toolSymmetry').onclick = () => { symmetry = !symmetry; updateToolButtons(); };
  document.getElementById('studioColorPicker').oninput = (e) => { brushColor = e.target.value; tool = 'brush'; updateToolButtons(); };
  document.getElementById('studioBrushSize').oninput = (e) => { brushSize = Number(e.target.value) || 10; };

  document.getElementById('rigWalkStyle').onchange = async () => {
    await rebuildRigPreview();
  };

  document.getElementById('rigPresetSelect').onchange = async (e) => {
    const preset = e.target.value;
    if (!preset) return;
    const shell = ensureAnalysisShell();
    const res = createPresetSkeleton(preset, shell.bounds);
    shell.joints = res.joints;
    shell.walkStyle = res.walkStyle;
    document.getElementById('rigWalkStyle').value = res.walkStyle;
    selectedJointId = res.joints[0]?.id || null;
    e.target.value = '';
    tool = 'pin';
    updateToolButtons();
    renderSkeletonOverlay();
    renderJointUI();
    await rebuildRigPreview();
  };

  document.getElementById('toolUndo').onclick = () => {
    if (undoStack.length) drawCtx.putImageData(undoStack.pop(), 0, 0);
  };

  document.getElementById('toolClear').onclick = () => {
    pushUndo();
    drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    currentAnalysis = null;
    selectedJointId = null;
    builtRigPreview = null;
    builtRigImgs = null;
    skelCtx.clearRect(0, 0, skelOverlay.width, skelOverlay.height);
    renderJointUI();
    document.getElementById('studioAiStatus').textContent = 'Canvas cleared — sketch any creature!';
  };

  document.getElementById('btnAnalyzeRig').onclick = async () => {
    playUiClick(620);
    const status = document.getElementById('studioAiStatus');
    status.textContent = 'Detecting silhouette & adaptive joints...';
    const analysis = await analyzeDrawingWithOptionalAI(drawCanvas);
    if (!analysis) {
      status.textContent = 'Draw a pet first before auto-rigging!';
      return;
    }
    currentAnalysis = analysis;
    selectedJointId = analysis.joints[0]?.id || null;
    document.getElementById('rigWalkStyle').value = analysis.walkStyle || 'bouncy_hop';
    tool = 'pin';
    updateToolButtons();
    renderSkeletonOverlay();
    renderJointUI();
    await rebuildRigPreview();
  };

  document.getElementById('btnRandomizeDna').onclick = () => {
    playUiClick(660);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    document.getElementById('dnaColor').value = pick(PALETTE.slice(0, 8));
    document.getElementById('dnaAccent').value = pick(PALETTE.slice(0, 8));
    document.getElementById('dnaBody').value = pick(BODIES);
    document.getElementById('dnaEars').value = pick(EARS);
    document.getElementById('dnaEyes').value = pick(EYES);
    document.getElementById('dnaMouth').value = pick(MOUTHS);
    document.getElementById('dnaPattern').value = pick(PATTERNS);
    document.getElementById('dnaTail').value = pick(TAILS);
    document.getElementById('dnaScaleX').value = (0.85 + Math.random() * 0.35).toFixed(2);
    document.getElementById('dnaScaleY').value = (0.85 + Math.random() * 0.35).toFixed(2);
    document.getElementById('dnaPitch').value = Math.round(240 + Math.random() * 260);
  };

  document.querySelectorAll('[data-creator-tab]').forEach((btn) => {
    btn.onclick = () => {
      playUiClick(520);
      switchTab(btn.dataset.creatorTab);
    };
  });

  document.getElementById('btnOpenCreator').onclick = () => {
    const pet = getSelectedPet(getState());
    if (!pet) return;
    populateModularForm(pet);
    switchTab('modular');
    updateToolButtons();
    renderJointUI();
    dialog.showModal();
    if (!rafId) animatePreviewLoop();
  };

  document.getElementById('btnCloseCreator').onclick = () => dialog.close();

  document.getElementById('btnSaveDNA').onclick = async () => {
    const pet = getSelectedPet(getState());
    if (!pet) return;

    if (creatorTab === 'draw') {
      if (!currentAnalysis || !currentAnalysis.joints?.length) {
        currentAnalysis = await analyzeDrawingWithOptionalAI(drawCanvas);
      }
      if (!currentAnalysis || !currentAnalysis.joints?.length) {
        alert('Sketch a character on the drawing canvas first!');
        return;
      }
      const walkSel = document.getElementById('rigWalkStyle');
      if (walkSel) currentAnalysis.walkStyle = walkSel.value;

      const rigId = `rig_${pet.id}_${Date.now().toString(36)}`;
      const finalRig = buildSegmentedRig(drawCanvas, currentAnalysis, rigId);
      await saveCustomRig(finalRig);

      pet.dna.name = document.getElementById('dnaName').value.trim() || pet.dna.name;
      pet.dna.customRigId = rigId;
      pet.dna.voicePitch = finalRig.voicePitch;
      if (finalRig.inferredPersonality) {
        pet.personality = { ...pet.personality, ...finalRig.inferredPersonality };
      }
      dialog.close();
      onSave(pet, 'custom_rig');
      return;
    }

    pet.dna = readDraftDna(pet);
    dialog.close();
    onSave(pet, 'modular');
  };
}