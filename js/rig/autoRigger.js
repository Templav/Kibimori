import { getSettings } from '../core/settings.js';

export const JOINT_ROLES = [
  { role: 'torso', label: 'Torso', color: '#e76f51', zIndex: 2, weight: 0.78 },
  { role: 'head', label: 'Head', color: '#2a9d8f', zIndex: 5, weight: 0.9 },
  { role: 'arm', label: 'Arm', color: '#4ea8de', zIndex: 4, weight: 1.05 },
  { role: 'hand', label: 'Hand', color: '#48cae4', zIndex: 5, weight: 1.12 },
  { role: 'leg', label: 'Leg', color: '#f4a261', zIndex: 1, weight: 1.05 },
  { role: 'foot', label: 'Foot', color: '#e9c46a', zIndex: 1, weight: 1.15 },
  { role: 'tail', label: 'Tail', color: '#9b5de5', zIndex: 0, weight: 1.08 },
  { role: 'wing', label: 'Wing', color: '#f15bb5', zIndex: 0, weight: 1.02 },
  { role: 'custom', label: 'Extra / Custom', color: '#52b788', zIndex: 3, weight: 1.05 }
];

// Kept for backward compatibility with older callers
export const BONE_DEFS = JOINT_ROLES;

const ROLE_META = Object.fromEntries(JOINT_ROLES.map((r) => [r.role, r]));

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function getRoleMeta(role) {
  return ROLE_META[role] || ROLE_META.custom;
}

let jointSeq = 1;
export function createJoint(role, x, y, parentId = null, existingJoints = []) {
  jointSeq += 1;
  const meta = getRoleMeta(role);
  const sameCount = existingJoints.filter((j) => j.role === role).length + 1;
  const sideTag =
    role === 'arm' || role === 'hand' || role === 'leg' || role === 'foot' || role === 'wing'
      ? (x < 128 ? 'L' : 'R')
      : '';
  const suffix = sameCount > 1 ? ` ${sameCount}` : (sideTag ? ` ${sideTag}` : '');
  return {
    id: `j_${role}_${Date.now().toString(36)}_${jointSeq}`,
    role,
    label: `${meta.label}${suffix}`,
    parentId,
    x: clamp(Math.round(x), 8, 248),
    y: clamp(Math.round(y), 8, 248),
    side: x < 128 ? -1 : 1
  };
}

// Quick starter skeletons for non-humanoid creatures
export function createPresetSkeleton(preset, bounds = null) {
  const b = bounds || { minX: 48, maxX: 208, minY: 36, maxY: 224, w: 160, h: 188 };
  const cx = (b.minX + b.maxX) * 0.5;
  const cy = (b.minY + b.maxY) * 0.5;

  if (preset === 'floating_head') {
    const head = createJoint('head', cx, cy, null, []);
    head.label = 'Head';
    return { joints: [head], walkStyle: 'float' };
  }

  if (preset === 'blob') {
    const torso = createJoint('torso', cx, b.minY + b.h * 0.56, null, []);
    torso.label = 'Body';
    const tail = createJoint('tail', b.maxX - b.w * 0.14, b.minY + b.h * 0.65, torso.id, [torso]);
    return { joints: [torso, tail], walkStyle: 'bouncy_hop' };
  }

  if (preset === 'one_leg') {
    const head = createJoint('head', cx, b.minY + b.h * 0.34, null, []);
    const leg = createJoint('leg', cx, b.minY + b.h * 0.72, head.id, [head]);
    const foot = createJoint('foot', cx, b.maxY - b.h * 0.08, leg.id, [head, leg]);
    return { joints: [head, leg, foot], walkStyle: 'bouncy_hop' };
  }

  if (preset === 'winged') {
    const torso = createJoint('torso', cx, b.minY + b.h * 0.55, null, []);
    const head = createJoint('head', cx, b.minY + b.h * 0.25, torso.id, [torso]);
    const wingL = createJoint('wing', b.minX + b.w * 0.16, b.minY + b.h * 0.45, torso.id, [torso, head]);
    const wingR = createJoint('wing', b.maxX - b.w * 0.16, b.minY + b.h * 0.45, torso.id, [torso, head, wingL]);
    const tail = createJoint('tail', cx, b.maxY - b.h * 0.12, torso.id, [torso, head, wingL, wingR]);
    return { joints: [torso, head, wingL, wingR, tail], walkStyle: 'float' };
  }

  // Default: flexible biped with hands & feet
  const torso = createJoint('torso', cx, b.minY + b.h * 0.52, null, []);
  const head = createJoint('head', cx, b.minY + b.h * 0.22, torso.id, [torso]);
  const armL = createJoint('arm', b.minX + b.w * 0.2, b.minY + b.h * 0.48, torso.id, [torso, head]);
  const armR = createJoint('arm', b.maxX - b.w * 0.2, b.minY + b.h * 0.48, torso.id, [torso, head, armL]);
  const legL = createJoint('leg', cx - b.w * 0.18, b.maxY - b.h * 0.16, torso.id, [torso, head, armL, armR]);
  const legR = createJoint('leg', cx + b.w * 0.18, b.maxY - b.h * 0.16, torso.id, [torso, head, armL, armR, legL]);
  return { joints: [torso, head, armL, armR, legL, legR], walkStyle: 'bouncy_hop' };
}

// Adaptive silhouette analyzer: ONLY places joints where pixels actually exist!
export function analyzeDrawingSkeleton(sourceCanvas) {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const ctx = sourceCanvas.getContext('2d');
  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;

  let minX = w, maxX = 0, minY = h, maxY = 0;
  let sumX = 0, sumY = 0, count = 0;
  let sumR = 0, sumG = 0, sumB = 0, colorVariance = 0;

  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const idx = (y * w + x) * 4;
      if (data[idx + 3] < 28) continue;
      count += 1;
      sumX += x;
      sumY += y;
      sumR += data[idx];
      sumG += data[idx + 1];
      sumB += data[idx + 2];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (count < 20) return null;

  const cx = sumX / count;
  const cy = sumY / count;
  const bw = Math.max(24, maxX - minX);
  const bh = Math.max(24, maxY - minY);
  const avgR = sumR / count;
  const avgG = sumG / count;
  const avgB = sumB / count;

  const topPts = [];
  const midLeft = [];
  const midRight = [];
  const botLeft = [];
  const botRight = [];
  let botGapEmpty = 0;
  let botMidFilled = 0;

  for (let y = minY; y <= maxY; y += 2) {
    for (let x = minX; x <= maxX; x += 2) {
      const idx = (y * w + x) * 4;
      const filled = data[idx + 3] >= 28;
      const ny = (y - minY) / bh;
      const nx = (x - minX) / bw;

      if (ny > 0.78 && nx > 0.42 && nx < 0.58) {
        if (filled) botMidFilled += 1;
        else botGapEmpty += 1;
      }
      if (!filled) continue;

      colorVariance += Math.abs(data[idx] - avgR) + Math.abs(data[idx] - avgR) + Math.abs(data[idx + 2] - avgB);
      if (ny < 0.34) topPts.push([x, y]);
      else if (ny < 0.7) {
        if (x < cx - bw * 0.24) midLeft.push([x, y]);
        else if (x > cx + bw * 0.24) midRight.push([x, y]);
      } else {
        if (x < cx - bw * 0.08) botLeft.push([x, y]);
        else if (x > cx + bw * 0.08) botRight.push([x, y]);
      }
    }
  }

  const avgPt = (arr, fx, fy) => {
    if (!arr.length) return { x: fx, y: fy };
    let sx = 0, sy = 0;
    for (const p of arr) { sx += p[0]; sy += p[1]; }
    return { x: sx / arr.length, y: sy / arr.length };
  };

  const aspect = bw / bh;
  const fillRatio = (count * 4) / (bw * bh);
  const hasDistinctLegs = botGapEmpty > botMidFilled * 0.65 && (botLeft.length > 10 || botRight.length > 10);
  const hasLeftArm = midLeft.length > count * 0.045;
  const hasRightArm = midRight.length > count * 0.045;
  const joints = [];

  // Compact round silhouette with no distinct legs -> single Head or Body blob!
  if (fillRatio > 0.62 && aspect > 0.78 && aspect < 1.32 && !hasDistinctLegs) {
    const root = createJoint('head', cx, cy, null, joints);
    root.label = 'Head / Core';
    joints.push(root);
    if (hasLeftArm && midLeft.length > count * 0.09) {
      const p = avgPt(midLeft, minX + bw * 0.16, cy);
      joints.push(createJoint('arm', p.x, p.y, root.id, joints));
    }
    if (hasRightArm && midRight.length > count * 0.09) {
      const p = avgPt(midRight, maxX - bw * 0.16, cy);
      joints.push(createJoint('arm', p.x, p.y, root.id, joints));
    }
  } else {
    const torso = createJoint('torso', cx, minY + bh * 0.54, null, joints);
    torso.label = 'Torso';
    joints.push(torso);

    if (topPts.length > 12 && bh > 64) {
      const hp = avgPt(topPts, cx, minY + bh * 0.22);
      const head = createJoint('head', hp.x, hp.y, torso.id, joints);
      head.label = 'Head';
      joints.push(head);
    }

    if (hasLeftArm) {
      const p = avgPt(midLeft, minX + bw * 0.18, minY + bh * 0.5);
      joints.push(createJoint('arm', p.x, p.y, torso.id, joints));
    }
    if (hasRightArm) {
      const p = avgPt(midRight, maxX - bw * 0.18, minY + bh * 0.5);
      joints.push(createJoint('arm', p.x, p.y, torso.id, joints));
    }

    if (hasDistinctLegs) {
      if (botLeft.length > 10) {
        const p = avgPt(botLeft, cx - bw * 0.2, maxY - bh * 0.14);
        joints.push(createJoint('leg', p.x, p.y, torso.id, joints));
      }
      if (botRight.length > 10) {
        const p = avgPt(botRight, cx + bw * 0.2, maxY - bh * 0.14);
        joints.push(createJoint('leg', p.x, p.y, torso.id, joints));
      }
    } else if (bh > bw * 1.15 && (botLeft.length + botRight.length) > 12) {
      // Single lower stalk/leg (e.g. one-legged or pogo creature)
      const allBot = [...botLeft, ...botRight];
      const p = avgPt(allBot, cx, maxY - bh * 0.14);
      joints.push(createJoint('leg', p.x, p.y, torso.id, joints));
    }
  }

  const vibrancy = (colorVariance / Math.max(1, count)) / 255;
  const hasLegs = joints.some((j) => j.role === 'leg' || j.role === 'foot');
  const hasWings = joints.some((j) => j.role === 'wing');

  let walkStyle = 'bouncy_hop';
  if (hasWings || (!hasLegs && joints.length <= 2)) walkStyle = 'float';
  else if (hasLegs && joints.filter((j) => j.role === 'leg').length >= 2 && bh > bw) walkStyle = 'waddle';
  else if (bw < 110 && bh < 110) walkStyle = 'scurry';

  const sizeNorm = clamp((bw * bh) / (w * h), 0.08, 0.85);
  const voicePitch = Math.round(clamp(540 - sizeNorm * 290, 200, 560));

  const inferredPersonality = {
    social: Math.round(clamp(40 + vibrancy * 45, 20, 90)),
    energy: Math.round(clamp(walkStyle === 'scurry' ? 82 : walkStyle === 'float' ? 46 : 64, 20, 92)),
    chaos: Math.round(clamp(30 + vibrancy * 55 + (!hasLegs ? 12 : 0), 15, 92)),
    logic: Math.round(clamp(55 - vibrancy * 18 + (aspect < 0.88 ? 14 : 0), 20, 88)),
    neatness: Math.round(clamp(50 + (1 - vibrancy) * 30, 20, 88))
  };

  return {
    bounds: { minX, maxX, minY, maxY, w: bw, h: bh, canvasW: w, canvasH: h },
    joints,
    walkStyle,
    voicePitch,
    inferredPersonality,
    dominantColor: `rgb(${Math.round(avgR)}, ${Math.round(avgG)}, ${Math.round(avgB)})`
  };
}

export async function analyzeDrawingWithOptionalAI(sourceCanvas) {
  const local = analyzeDrawingSkeleton(sourceCanvas);
  if (!local) return null;

  const endpoint = (getSettings().ai?.vlmEndpoint || '').trim();
  if (!endpoint) return { ...local, source: 'local_cv' };

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: sourceCanvas.toDataURL('image/png') })
    });
    if (res.ok) {
      const ai = await res.json();
      if (ai && Array.isArray(ai.joints) && ai.joints.length > 0) {
        return {
          ...local,
          joints: ai.joints,
          walkStyle: ai.walkStyle || local.walkStyle,
          voicePitch: ai.voicePitch || local.voicePitch,
          inferredPersonality: { ...local.inferredPersonality, ...(ai.personality || {}) },
          source: 'vlm_api'
        };
      }
    }
  } catch {
    // Seamless fallback to local CV analyzer
  }

  return { ...local, source: 'local_cv' };
}

// Normalize legacy v1 object-map rigs into dynamic v2 joint arrays
function normalizeJoints(rigOrAnalysis) {
  if (Array.isArray(rigOrAnalysis.joints)) return rigOrAnalysis.joints;
  if (rigOrAnalysis.joints && typeof rigOrAnalysis.joints === 'object') {
    const out = [];
    const roleMap = { torso: 'torso', head: 'head', armL: 'arm', armR: 'arm', legL: 'leg', legR: 'leg' };
    for (const [key, pt] of Object.entries(rigOrAnalysis.joints)) {
      out.push({
        id: key,
        role: roleMap[key] || 'custom',
        label: key,
        parentId: key === 'torso' ? null : 'torso',
        x: pt.x,
        y: pt.y,
        side: key.endsWith('L') ? -1 : key.endsWith('R') ? 1 : 0
      });
    }
    return out;
  }
  return [];
}

// Segment drawing across ANY number of user-placed joints (1 joint = whole intact sprite; N joints = soft seam Voronoi)
export function buildSegmentedRig(sourceCanvas, analysis, rigId) {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const srcCtx = sourceCanvas.getContext('2d');
  const src = srcCtx.getImageData(0, 0, w, h).data;
  const joints = normalizeJoints(analysis);

  if (!joints.length) {
    joints.push(createJoint('head', w * 0.5, h * 0.5, null, []));
  }

  const rootJoint = joints.find((j) => !j.parentId) || joints[0];
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const offCtx = off.getContext('2d');
  const parts = [];

  if (joints.length === 1) {
    const only = joints[0];
    const meta = getRoleMeta(only.role);
    parts.push({
      id: only.id,
      role: only.role,
      label: only.label,
      parentId: null,
      side: only.side || 0,
      pivot: { x: only.x, y: only.y },
      zIndex: meta.zIndex,
      imageData: sourceCanvas.toDataURL('image/png')
    });
  } else {
    const buffers = {};
    for (const j of joints) buffers[j.id] = new Uint8ClampedArray(src.length);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const alpha = src[idx + 3];
        if (alpha < 12) continue;

        let best = joints[0];
        let bestDist = Infinity;
        let second = null;
        let secondDist = Infinity;

        for (const j of joints) {
          const weight = getRoleMeta(j.role).weight;
          const d = Math.hypot(x - j.x, y - j.y) * weight;
          if (d < bestDist) {
            second = best;
            secondDist = bestDist;
            best = j;
            bestDist = d;
          } else if (d < secondDist) {
            second = j;
            secondDist = d;
          }
        }

        const dst = buffers[best.id];
        dst[idx] = src[idx];
        dst[idx + 1] = src[idx + 1];
        dst[idx + 2] = src[idx + 2];
        dst[idx + 3] = alpha;

        if (second && secondDist - bestDist < 8) {
          const dst2 = buffers[second.id];
          dst2[idx] = src[idx];
          dst2[idx + 1] = src[idx + 1];
          dst2[idx + 2] = src[idx + 2];
          dst2[idx + 3] = Math.round(alpha * 0.75);
        }
      }
    }

    for (const j of joints) {
      const meta = getRoleMeta(j.role);
      const imgData = new ImageData(buffers[j.id], w, h);
      offCtx.clearRect(0, 0, w, h);
      offCtx.putImageData(imgData, 0, 0);
      parts.push({
        id: j.id,
        role: j.role,
        label: j.label,
        parentId: j.parentId || null,
        side: j.side ?? (j.x < rootJoint.x ? -1 : 1),
        pivot: { x: j.x, y: j.y },
        zIndex: meta.zIndex,
        imageData: off.toDataURL('image/png')
      });
    }
  }

  return {
    id: rigId || `rig_${Date.now().toString(36)}`,
    rigVersion: 2,
    canvasW: w,
    canvasH: h,
    groundY: analysis.bounds?.maxY || h * 0.85,
    centerX: rootJoint.x,
    bounds: analysis.bounds || { minX: 20, maxX: w - 20, minY: 20, maxY: h - 20, w: w - 40, h: h - 40 },
    joints,
    walkStyle: analysis.walkStyle || 'bouncy_hop',
    voicePitch: analysis.voicePitch || 340,
    inferredPersonality: analysis.inferredPersonality || null,
    flatImage: sourceCanvas.toDataURL('image/png'),
    parts
  };
}

function computeLocalMotion(part, phase, speedAmp, isSleeping) {
  const role = part.role || 'custom';
  const side = part.side || (part.id.endsWith('L') ? -1 : 1);

  if (role === 'torso') {
    return { rot: isSleeping ? 0.1 : Math.sin(phase) * 0.06 * speedAmp, dy: 0 };
  }
  if (role === 'head') {
    return { rot: Math.sin(phase - 0.5) * 0.11 * speedAmp, dy: Math.sin(phase * 2) * 2.2 * speedAmp };
  }
  if (role === 'arm') {
    return { rot: side * Math.sin(phase) * 0.3 * speedAmp, dy: 0 };
  }
  if (role === 'hand') {
    return { rot: side * Math.sin(phase - 0.7) * 0.35 * speedAmp, dy: 0 };
  }
  if (role === 'leg') {
    return { rot: -side * Math.sin(phase) * 0.34 * speedAmp, dy: 0 };
  }
  if (role === 'foot') {
    return { rot: -side * Math.cos(phase) * 0.25 * speedAmp, dy: -Math.max(0, Math.sin(phase * (side < 0 ? 1 : -1))) * 3 * speedAmp };
  }
  if (role === 'tail') {
    return { rot: Math.sin(phase * 1.55) * 0.32 * speedAmp, dy: 0 };
  }
  if (role === 'wing') {
    return { rot: side * Math.sin(phase * 2.1) * 0.42 * speedAmp, dy: 0 };
  }
  return { rot: Math.sin(phase * 1.2) * 0.16 * speedAmp, dy: Math.sin(phase) * 1.5 * speedAmp };
}

// Render any dynamic custom-drawn rigged pet with hierarchical parent->child transforms!
export function drawRiggedPet(ctx, x, y, rig, rigImages, phase, isSleeping, scaleX = 1, scaleY = 1, isSelected = false, name = '') {
  if (!rig || !rigImages) return false;

  const targetHeight = 96;
  const fitScale = targetHeight / Math.max(64, rig.bounds?.h || 160);
  const sx = fitScale * scaleX;
  const sy = fitScale * scaleY;

  ctx.save();
  ctx.translate(x, y);

  if (isSelected) {
    ctx.strokeStyle = '#ff6b6b';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 36 * scaleY, 42 * scaleX, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.fillStyle = 'rgba(58, 51, 44, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 36 * scaleY, 32 * scaleX, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const walk = rig.walkStyle || 'bouncy_hop';
  const speedAmp = isSleeping ? 0.08 : 1;
  const hopY = isSleeping
    ? 6
    : walk === 'float'
      ? Math.sin(phase * 0.75) * 9 - 9
      : -Math.abs(Math.sin(phase)) * (walk === 'scurry' ? 5 : 9);
  const squash = isSleeping ? 0.03 : Math.sin(phase) * 0.065;

  ctx.translate(0, hopY + 34 * scaleY);
  ctx.scale(sx * (1 + squash), sy * (1 - squash));

  const rootX = rig.centerX || rig.canvasW * 0.5;
  const rootY = rig.groundY || rig.canvasH * 0.85;
  ctx.translate(-rootX, -rootY);

  const parts = rig.parts || [];
  const partById = Object.fromEntries(parts.map((p) => [p.id, p]));

  // Build ancestor chain (root -> ... -> part) safely without cycles
  function getChain(part) {
    const chain = [];
    const seen = new Set();
    let cur = part;
    while (cur && !seen.has(cur.id)) {
      chain.unshift(cur);
      seen.add(cur.id);
      const pid = cur.parentId ?? cur.parent;
      cur = pid ? partById[pid] : null;
    }
    return chain;
  }

  const ordered = [...parts].sort((a, b) => (a.zIndex ?? 2) - (b.zIndex ?? 2));
  for (const part of ordered) {
    const img = rigImages[part.id];
    if (!img) continue;

    const chain = getChain(part);
    ctx.save();
    for (const node of chain) {
      const m = computeLocalMotion(node, phase, speedAmp, isSleeping);
      ctx.translate(node.pivot.x, node.pivot.y + m.dy);
      ctx.rotate(m.rot);
      ctx.translate(-node.pivot.x, -node.pivot.y);
    }
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }

  ctx.restore();

  if (name) {
    ctx.save();
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isSelected ? '#d94848' : '#3a332c';
    ctx.fillText(name, x, y + 56 * scaleY);
    ctx.restore();
  }
  return true;
}