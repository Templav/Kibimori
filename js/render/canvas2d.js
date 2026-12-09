import { getAssetImage } from '../assets/assetLoader.js';
import { getTimePhase, getWeatherPhase } from '../core/clock.js';
import { getCachedRig, getCachedRigImages } from '../core/rigStore.js';
import { getSettings } from '../core/settings.js';
import { SCENE_MAPS, getPetsInScene } from '../map/scenes.js';
import {
  FARM_BOUNDS,
  ISLAND_PATHS,
  ISLAND_PROPS,
  ISLAND_SPOTS,
  RACE_TRACK,
  TILE_SIZE,
  WORLD_H,
  WORLD_W
} from '../map/zones.js';
import { drawSparringArena } from '../combat/fighterEngine.js';
import { drawObstacleCourse } from '../sports/obstacleCourse.js';
import { drawCasinoLounge } from '../casino/casinoEngine.js';
import { drawSportsComplex } from '../sports/sportsEngine.js';
import { drawRiggedPet } from '../rig/autoRigger.js';
import { APARTMENT_THEMES } from '../world/zoneActivities.js';
import { drawLightingOverlay } from './lighting.js';

const INK = '#3a332c';

const BODY_EAR_ANCHORS = {
  pill: { x: 16, y: -27, topY: -33 },
  chonk: { x: 17, y: -24, topY: -33 },
  pear: { x: 11, y: -25, topY: -33 },
  bean: { x: 13, y: -26, topY: -34 },
  cloud: { x: 16, y: -24, topY: -31 },
  star: { x: 14, y: -19, topY: -31 },
  teardrop: { x: 9, y: -22, topY: -33 },
  boxy: { x: 18, y: -28, topY: -31 }
};

function drawEquippedAccessories(ctx, equipped) {
  if (!equipped) return;

  if (equipped.neck === 'red_bandana' || equipped.neck === 'turbo_scarf') {
    const isTurbo = equipped.neck === 'turbo_scarf';
    ctx.fillStyle = isTurbo ? '#ff595e' : '#e76f51';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(-24, 12, 48, 10, 5); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(16, 17);
    ctx.lineTo(isTurbo ? 38 : 28, isTurbo ? 22 : 26);
    ctx.lineTo(isTurbo ? 32 : 20, isTurbo ? 30 : 28);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  if (equipped.face === 'star_shades') {
    ctx.fillStyle = '#2b2d42';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(-21, -12, 18, 12, 4); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(3, -12, 18, 12, 4); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3, -6); ctx.lineTo(3, -6); ctx.stroke();
  }

  if (equipped.head === 'sun_hat') {
    ctx.fillStyle = '#f4d35e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, -32, 34, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -34, 17, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#e76f51';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-16, -34); ctx.lineTo(16, -34); ctx.stroke();
  } else if (equipped.head === 'flower_crown') {
    ctx.strokeStyle = '#52b788';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -28, 22, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    for (const [px, py, col] of [[-16, -34, '#ff758f'], [0, -40, '#ffd166'], [16, -34, '#a2d2ff']]) {
      ctx.fillStyle = col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  } else if (equipped.head === 'golden_crown') {
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-18, -32); ctx.lineTo(-14, -50); ctx.lineTo(-5, -39);
    ctx.lineTo(0, -54); ctx.lineTo(5, -39); ctx.lineTo(14, -50); ctx.lineTo(18, -32);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
}

function drawBackTail(ctx, dna, phase) {
  const tail = dna.tail || 'none';
  if (tail === 'none') return;
  const wag = Math.sin(phase * 1.3) * 0.25;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.fillStyle = dna.accentColor || dna.color;

  if (tail === 'puff') {
    ctx.beginPath(); ctx.arc(28, 16 + Math.sin(phase) * 2, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (tail === 'cat_tail') {
    ctx.save();
    ctx.translate(22, 18); ctx.rotate(wag);
    ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(22, -6, 18, -26); ctx.stroke();
    ctx.lineWidth = 3.5; ctx.strokeStyle = dna.accentColor || dna.color; ctx.stroke();
    ctx.restore();
  } else if (tail === 'wings') {
    const flap = Math.sin(phase * 1.8) * 0.28;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 24, -4); ctx.rotate(dir * (-0.35 + flap));
      ctx.fillStyle = dna.accentColor || '#fffcf4';
      ctx.beginPath(); ctx.ellipse(dir * 13, 0, 15, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  } else if (tail === 'fin') {
    ctx.beginPath(); ctx.moveTo(22, 6); ctx.lineTo(42, -4); ctx.lineTo(36, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (tail === 'cape') {
    ctx.fillStyle = dna.accentColor || '#e76f51';
    ctx.beginPath(); ctx.moveTo(-22, -8); ctx.lineTo(-34, 28); ctx.quadraticCurveTo(0, 34, 34, 28); ctx.lineTo(22, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawAnchoredEars(ctx, dna) {
  const ears = dna.ears || 'none';
  if (ears === 'none') return;
  const anchor = BODY_EAR_ANCHORS[dna.body] || BODY_EAR_ANCHORS.pill;
  const ax = anchor.x;
  const ay = anchor.y;
  const accent = dna.accentColor || '#ffb5a7';

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (ears === 'bunny') {
    for (const dir of [-1, 1]) {
      ctx.fillStyle = dna.color;
      ctx.beginPath(); ctx.ellipse(dir * (ax * 0.72), ay - 14, 7, 21, dir * 0.14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.ellipse(dir * (ax * 0.72), ay - 14, 3.2, 12, dir * 0.14, 0, Math.PI * 2); ctx.fill();
    }
  } else if (ears === 'cat') {
    for (const dir of [-1, 1]) {
      ctx.fillStyle = dna.color;
      ctx.beginPath(); ctx.moveTo(dir * (ax + 7), ay + 12); ctx.lineTo(dir * (ax + 2), ay - 18); ctx.lineTo(dir * (ax - 9), ay + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else if (ears === 'floppy') {
    for (const dir of [-1, 1]) {
      ctx.fillStyle = dna.color;
      ctx.beginPath(); ctx.ellipse(dir * (ax + 12), ay + 18, 8, 17, dir * -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  } else if (ears === 'bear') {
    for (const dir of [-1, 1]) {
      ctx.fillStyle = dna.color;
      ctx.beginPath(); ctx.arc(dir * (ax + 2), ay - 2, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.arc(dir * (ax + 2), ay - 2, 5.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (ears === 'sprout') {
    ctx.beginPath(); ctx.moveTo(0, anchor.topY + 6); ctx.quadraticCurveTo(0, anchor.topY - 14, 11, anchor.topY - 17); ctx.stroke();
    ctx.fillStyle = '#52b788';
    ctx.beginPath(); ctx.ellipse(13, anchor.topY - 17, 9, 5, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (ears === 'horns') {
    ctx.fillStyle = '#ffd166';
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(dir * (ax + 4), ay + 8); ctx.lineTo(dir * (ax + 9), ay - 15); ctx.lineTo(dir * (ax - 6), ay + 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else if (ears === 'antenna') {
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(dir * (ax * 0.5), anchor.topY + 6); ctx.quadraticCurveTo(dir * (ax * 0.9), anchor.topY - 14, dir * (ax * 1.1), anchor.topY - 18); ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(dir * (ax * 1.1), anchor.topY - 18, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
}

function traceBodyPath(ctx, body) {
  ctx.beginPath();
  if (body === 'chonk') ctx.arc(0, 0, 34, 0, Math.PI * 2);
  else if (body === 'pear') {
    ctx.moveTo(0, -34);
    ctx.bezierCurveTo(24, -34, 38, 32, 0, 32);
    ctx.bezierCurveTo(-38, 32, -24, -34, 0, -34);
  } else if (body === 'bean') ctx.ellipse(0, 0, 27, 35, 0.1, 0, Math.PI * 2);
  else if (body === 'cloud') {
    ctx.arc(0, -10, 22, 0, Math.PI * 2);
    ctx.arc(-18, 4, 18, 0, Math.PI * 2);
    ctx.arc(18, 4, 18, 0, Math.PI * 2);
    ctx.arc(-10, 16, 17, 0, Math.PI * 2);
    ctx.arc(10, 16, 17, 0, Math.PI * 2);
  } else if (body === 'star') {
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 37 : 21;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
  } else if (body === 'teardrop') {
    ctx.moveTo(0, -36);
    ctx.bezierCurveTo(32, -8, 36, 32, 0, 32);
    ctx.bezierCurveTo(-36, 32, -32, -8, 0, -36);
  } else if (body === 'boxy') ctx.roundRect(-30, -32, 60, 64, 14);
  else ctx.roundRect(-28, -34, 56, 66, 28);
}

function drawBodyPattern(ctx, dna) {
  const pattern = dna.pattern || 'none';
  if (pattern === 'none') return;
  const accent = dna.accentColor || '#fff5e4';

  ctx.save();
  traceBodyPath(ctx, dna.body);
  ctx.clip();

  if (pattern === 'belly') {
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.ellipse(0, 15, 19, 17, 0, 0, Math.PI * 2); ctx.fill();
  } else if (pattern === 'stripes') {
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.55;
    for (let sy = -24; sy <= 24; sy += 14) ctx.fillRect(-38, sy, 76, 6);
  } else if (pattern === 'spots') {
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.65;
    for (const [sx, sy, r] of [[-16, -16, 7], [18, -10, 6], [-14, 18, 8], [15, 16, 6]]) {
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (pattern === 'blush') {
    ctx.fillStyle = 'rgba(255, 117, 143, 0.55)';
    ctx.beginPath(); ctx.ellipse(-16, 2, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(16, 2, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  } else if (pattern === 'freckles') {
    ctx.fillStyle = 'rgba(139, 94, 60, 0.55)';
    for (const [fx, fy] of [[-17, 2], [-14, 4], [-19, 5], [17, 2], [14, 4], [19, 5]]) {
      ctx.beginPath(); ctx.arc(fx, fy, 1.3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawPet(ctx, x, y, dna, phase, isSleeping, isDirty, isSelected, equipped = null) {
  const showNames = getSettings().video.showNameplates !== false;

  if (dna?.customRigId) {
    const rig = getCachedRig(dna.customRigId);
    const imgs = getCachedRigImages(dna.customRigId);
    if (rig && imgs) {
      drawRiggedPet(ctx, x, y, rig, imgs, phase, isSleeping, dna.scaleX || 1, dna.scaleY || 1, isSelected, showNames ? dna.name : '');
      return;
    }
  }

  ctx.save();
  ctx.translate(x, y);

  if (isSelected) {
    ctx.strokeStyle = '#ff6b6b';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.ellipse(0, 34 * dna.scaleY, 40 * dna.scaleX, 14, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }

  const squash = isSleeping ? 0.03 : Math.sin(phase) * 0.08;
  const sx = dna.scaleX * (1 + squash);
  const sy = dna.scaleY * (1 - squash);
  const hopY = isSleeping ? 6 : -Math.abs(Math.sin(phase)) * 8;

  ctx.fillStyle = 'rgba(58, 51, 44, 0.16)';
  ctx.beginPath(); ctx.ellipse(0, 34 * dna.scaleY, 30 * dna.scaleX, 9.5, 0, 0, Math.PI * 2); ctx.fill();

  ctx.translate(0, hopY);
  ctx.scale(sx, sy);

  drawBackTail(ctx, dna, phase);

  ctx.fillStyle = INK;
  const footOffset = isSleeping ? 0 : Math.sin(phase) * 5;
  ctx.beginPath(); ctx.ellipse(-14, 30 + footOffset, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(14, 30 - footOffset, 8, 5, 0, 0, Math.PI * 2); ctx.fill();

  drawAnchoredEars(ctx, dna);

  ctx.fillStyle = dna.color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  traceBodyPath(ctx, dna.body);
  ctx.fill();
  drawBodyPattern(ctx, dna);
  traceBodyPath(ctx, dna.body);
  ctx.stroke();

  ctx.fillStyle = dna.color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(-30, 5, 7, 11, 0.38, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(30, 5, 7, 11, -0.38, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  if (isSleeping) {
    ctx.beginPath(); ctx.moveTo(-16, -4); ctx.lineTo(-6, -4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -4); ctx.lineTo(16, -4); ctx.stroke();
  } else if (dna.eyes === 'star') {
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', -11, 0); ctx.fillText('✦', 11, 0);
  } else if (dna.eyes === 'sleepy') {
    ctx.beginPath(); ctx.arc(-11, -4, 4.2, 0, Math.PI); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -4, 4.2, 0, Math.PI); ctx.fill();
  } else if (dna.eyes === 'derp') {
    for (const [ex, px, py] of [[-11, -13, -5], [11, 13, -4]]) {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(ex, -5, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(px, py, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (dna.eyes === 'sparkle') {
    for (const ex of [-11, 11]) {
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(ex, -5, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(ex - 1.8, -6.8, 1.9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + 1.5, -3.5, 1.0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (dna.eyes === 'angry') {
    ctx.beginPath(); ctx.arc(-11, -4, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -4, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-16, -11); ctx.lineTo(-6, -8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, -11); ctx.lineTo(6, -8); ctx.stroke();
  } else if (dna.eyes === 'happy') {
    ctx.beginPath(); ctx.arc(-11, -3, 5, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(11, -3, 5, Math.PI, 0); ctx.stroke();
  } else if (dna.eyes === 'cyclops') {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(0, -7, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(0, -7, 4.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(-11, -5, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -5, 4, 0, Math.PI * 2); ctx.fill();
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  if (dna.mouth === 'smile') {
    ctx.beginPath(); ctx.arc(0, 5, 6.5, 0.15, Math.PI - 0.15); ctx.stroke();
  } else if (dna.mouth === 'blep') {
    ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(6, 6); ctx.stroke();
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath(); ctx.arc(0, 8, 4.2, 0, Math.PI); ctx.fill(); ctx.stroke();
  } else if (dna.mouth === 'squiggle') {
    ctx.beginPath(); ctx.moveTo(-8, 7); ctx.quadraticCurveTo(-4, 3, 0, 7); ctx.quadraticCurveTo(4, 11, 8, 7); ctx.stroke();
  } else if (dna.mouth === 'open') {
    ctx.fillStyle = '#e76f51';
    ctx.beginPath(); ctx.arc(0, 6, 5.5, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (dna.mouth === 'beak') {
    ctx.fillStyle = '#f4a261';
    ctx.beginPath(); ctx.moveTo(-6, 5); ctx.lineTo(0, 11); ctx.lineTo(6, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (dna.mouth === 'fang') {
    ctx.beginPath(); ctx.arc(0, 5, 6.5, 0.1, Math.PI - 0.1); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(2, 7); ctx.lineTo(4.5, 12); ctx.lineTo(6.5, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(-4.2, 5.5, 4.2, 0.1, Math.PI - 0.1); ctx.stroke();
    ctx.beginPath(); ctx.arc(4.2, 5.5, 4.2, 0.1, Math.PI - 0.1); ctx.stroke();
  }

  if (isDirty) {
    ctx.fillStyle = 'rgba(121, 85, 72, 0.52)';
    ctx.beginPath(); ctx.arc(-14, 16, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -12, 3.8, 0, Math.PI * 2); ctx.fill();
  }

  drawEquippedAccessories(ctx, equipped);
  ctx.restore();

  if (showNames && dna.name) {
    ctx.save();
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isSelected ? '#d94848' : INK;
    ctx.fillText(dna.name, x, y + 54 * dna.scaleY);
    ctx.restore();
  }
}

function traceOrganicIsland(ctx, rxScale, ryScale) {
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.52;
  const rx = WORLD_W * rxScale;
  const ry = WORLD_H * ryScale;
  ctx.beginPath();
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const wobble = 1 + 0.05 * Math.sin(a * 3) + 0.03 * Math.cos(a * 5);
    const px = cx + Math.cos(a) * rx * wobble;
    const py = cy + Math.sin(a) * ry * wobble;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawProceduralBaseMap(ctx, animTime) {
  const pulse = Math.sin(animTime * 1.4) * 0.005;
  ctx.fillStyle = 'rgba(210, 244, 240, 0.45)';
  traceOrganicIsland(ctx, 0.425 + pulse, 0.395 + pulse);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 4;
  traceOrganicIsland(ctx, 0.415 - pulse, 0.385 - pulse);
  ctx.stroke();

  ctx.fillStyle = '#f5e4be';
  ctx.strokeStyle = '#d4be8d';
  ctx.lineWidth = 4;
  traceOrganicIsland(ctx, 0.395, 0.365);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#a8dca8';
  traceOrganicIsland(ctx, 0.365, 0.332);
  ctx.fill();

  // Whispering Forest darker glade
  ctx.fillStyle = '#8ac994';
  ctx.beginPath(); ctx.ellipse(550, 620, 180, 150, -0.2, 0, Math.PI * 2); ctx.fill();

  // Crystal Mines rocky plateau
  ctx.fillStyle = '#c9ccd1';
  ctx.beginPath(); ctx.ellipse(960, 420, 170, 90, -0.05, 0, Math.PI * 2); ctx.fill();

  // Berry Grove tint
  ctx.fillStyle = '#97d49c';
  ctx.beginPath(); ctx.ellipse(1830, 740, 190, 140, 0.15, 0, Math.PI * 2); ctx.fill();
}

function drawFarmsteadPlot(ctx) {
  const x = FARM_BOUNDS.colStart * TILE_SIZE;
  const y = FARM_BOUNDS.rowStart * TILE_SIZE;
  const w = FARM_BOUNDS.cols * TILE_SIZE;
  const h = FARM_BOUNDS.rows * TILE_SIZE;

  ctx.save();
  ctx.fillStyle = '#dfc89f';
  ctx.strokeStyle = '#8b6b4a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x - 10, y - 10, w + 20, h + 20, 16); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(139, 107, 74, 0.26)';
  ctx.lineWidth = 1.5;
  for (let c = 0; c <= FARM_BOUNDS.cols; c++) {
    ctx.beginPath(); ctx.moveTo(x + c * TILE_SIZE, y); ctx.lineTo(x + c * TILE_SIZE, y + h); ctx.stroke();
  }
  for (let r = 0; r <= FARM_BOUNDS.rows; r++) {
    ctx.beginPath(); ctx.moveTo(x, y + r * TILE_SIZE); ctx.lineTo(x + w, y + r * TILE_SIZE); ctx.stroke();
  }
  ctx.restore();
}

function drawDerbyTrack(ctx) {
  const x = RACE_TRACK.startX - 36;
  const y = RACE_TRACK.centerY - 62;
  const w = (RACE_TRACK.finishX - RACE_TRACK.startX) + 84;
  const h = 124;

  ctx.save();
  ctx.fillStyle = '#d99b66';
  ctx.strokeStyle = '#8b5e3c';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 26); ctx.fill(); ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 252, 244, 0.65)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 10]);
  for (const sep of [-17, 17]) {
    ctx.beginPath(); ctx.moveTo(RACE_TRACK.startX - 10, RACE_TRACK.centerY + sep); ctx.lineTo(RACE_TRACK.finishX + 20, RACE_TRACK.centerY + sep); ctx.stroke();
  }
  ctx.setLineDash([]);

  ctx.strokeStyle = '#fffcf4';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(RACE_TRACK.startX, y + 6); ctx.lineTo(RACE_TRACK.startX, y + h - 6); ctx.stroke();

  const sq = 10;
  for (let row = 0; row < Math.floor((h - 12) / sq); row++) {
    for (let col = 0; col < 2; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#fffcf4' : INK;
      ctx.fillRect(RACE_TRACK.finishX + col * sq, y + 6 + row * sq, sq, sq);
    }
  }
  ctx.restore();
}

function drawPathsAndWater(ctx, animTime) {
  ctx.save();
  ctx.strokeStyle = '#e6d3a7';
  ctx.lineWidth = 30;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [aId, bId] of ISLAND_PATHS) {
    const a = ISLAND_SPOTS[aId];
    const b = ISLAND_SPOTS[bId];
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.wx, a.wy);
    ctx.quadraticCurveTo((a.wx + b.wx) * 0.5 + 14, (a.wy + b.wy) * 0.5 - 12, b.wx, b.wy);
    ctx.stroke();
  }
  ctx.restore();

  const plaza = ISLAND_SPOTS.plaza;
  ctx.save();
  ctx.fillStyle = '#efe5cf';
  ctx.strokeStyle = '#c8b896';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(plaza.wx, plaza.wy, 115, 76, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  const pond = ISLAND_SPOTS.pond;
  ctx.save();
  ctx.fillStyle = '#5eb7e5';
  ctx.strokeStyle = '#3b7fa6';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(pond.wx, pond.wy, 118, 70, 0.14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  const rip = 16 + Math.sin(animTime * 2) * 5;
  ctx.beginPath(); ctx.ellipse(pond.wx - 22, pond.wy - 8, rip, rip * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#52b788';
  ctx.beginPath(); ctx.arc(pond.wx + 36, pond.wy + 12, 13, 0.25, Math.PI * 1.9); ctx.lineTo(pond.wx + 36, pond.wy + 12); ctx.fill();
  ctx.restore();
}

function drawPropEntity(ctx, prop, isNight) {
  ctx.save();
  ctx.translate(prop.wx, prop.wy);
  const s = prop.scale || 1;
  ctx.scale(s, s);
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';

  if (prop.kind === 'tree') {
    const customTree = getAssetImage('props.tree');
    if (customTree) { ctx.drawImage(customTree, -56, -110, 112, 120); ctx.restore(); return; }
    ctx.fillStyle = 'rgba(58, 51, 44, 0.14)';
    ctx.beginPath(); ctx.ellipse(0, 8, 38, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8b5e3c';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-8, -28, 16, 34, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = prop.color || '#4f9d69';
    ctx.beginPath(); ctx.arc(0, -54, 30, 0, Math.PI * 2); ctx.arc(-22, -38, 22, 0, Math.PI * 2); ctx.arc(22, -38, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (prop.kind === 'bush') {
    ctx.fillStyle = '#4f9d69';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(-12, -8, 15, 0, Math.PI * 2); ctx.arc(10, -10, 16, 0, Math.PI * 2); ctx.arc(0, -18, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (prop.berries) {
      ctx.fillStyle = '#ff595e';
      for (const [bx, by] of [[-12, -10], [4, -18], [14, -8], [-2, -6]]) {
        ctx.beginPath(); ctx.arc(bx, by, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (prop.kind === 'rock') {
    ctx.fillStyle = prop.color || '#9ca3af';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, -4, 24, 15, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (prop.kind === 'lantern') {
    ctx.fillStyle = '#5c4d42';
    ctx.lineWidth = 2;
    ctx.fillRect(-3, -34, 6, 36);
    ctx.fillStyle = isNight ? '#ffe066' : '#ffd166';
    ctx.beginPath(); ctx.arc(0, -38, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (prop.kind === 'apartments') {
    ctx.fillStyle = 'rgba(58, 51, 44, 0.16)';
    ctx.beginPath(); ctx.ellipse(0, 10, 76, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8edeb';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-58, -108, 116, 114, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#457b9d';
    ctx.beginPath(); ctx.roundRect(-64, -118, 128, 18, 8); ctx.fill(); ctx.stroke();
    // Apartment windows (2 floors)
    ctx.fillStyle = isNight ? '#ffe066' : '#a8dadc';
    for (const wy of [-86, -54]) {
      for (const wx of [-42, -10, 22]) {
        ctx.fillRect(wx, wy, 20, 20); ctx.strokeRect(wx, wy, 20, 20);
      }
    }
    ctx.fillStyle = '#8b5e3c';
    ctx.beginPath(); ctx.roundRect(-14, -26, 28, 32, [8, 8, 0, 0]); ctx.fill(); ctx.stroke();
  } else if (prop.kind === 'kitchen') {
    ctx.fillStyle = 'rgba(58, 51, 44, 0.16)';
    ctx.beginPath(); ctx.ellipse(0, 8, 66, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff5e4';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-50, -56, 100, 62, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f4a261';
    ctx.beginPath(); ctx.moveTo(-60, -50); ctx.lineTo(0, -92); ctx.lineTo(60, -50); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Chimney
    ctx.fillStyle = '#9c6644';
    ctx.fillRect(24, -90, 14, 26); ctx.strokeRect(24, -90, 14, 26);
    ctx.fillStyle = isNight ? '#ffe066' : '#ffd166';
    ctx.fillRect(-34, -36, 22, 18); ctx.strokeRect(-34, -36, 22, 18);
  } else if (prop.kind === 'mine_entrance') {
    ctx.fillStyle = '#6c757d';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -10, 48, Math.PI, 0); ctx.lineTo(48, 8); ctx.lineTo(-48, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#242933';
    ctx.beginPath(); ctx.arc(0, 6, 26, Math.PI, 0); ctx.closePath(); ctx.fill();
    // Timber arch + glowing crystals
    ctx.strokeStyle = '#8b5e3c';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-26, 8); ctx.lineTo(-26, -20); ctx.lineTo(26, -20); ctx.lineTo(26, 8); ctx.stroke();
    ctx.fillStyle = '#72efdd';
    ctx.beginPath(); ctx.moveTo(-36, -6); ctx.lineTo(-30, -20); ctx.lineTo(-24, -4); ctx.closePath(); ctx.fill();
  } else if (prop.kind === 'sports_arena') {
    ctx.fillStyle = 'rgba(58, 51, 44, 0.16)';
    ctx.beginPath(); ctx.ellipse(0, 10, 78, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#52b788';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-62, -52, 124, 58, 12); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#fffcf4';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(0, 4); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -23, 14, 0, Math.PI * 2); ctx.stroke();
  } else if (prop.kind === 'casino_hall') {
    ctx.fillStyle = 'rgba(58, 51, 44, 0.18)';
    ctx.beginPath(); ctx.ellipse(0, 10, 74, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a2346';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-58, -68, 116, 74, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.roundRect(-64, -84, 128, 22, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d62828';
    ctx.beginPath(); ctx.roundRect(-16, -32, 32, 38, [12, 12, 0, 0]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath(); ctx.arc(-36, -42, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(36, -42, 8, 0, Math.PI * 2); ctx.fill();
  } else if (prop.kind === 'gauntlet_gate') {
    ctx.fillStyle = '#f15bb5';
    ctx.lineWidth = 3;
    ctx.fillRect(-44, -66, 12, 72); ctx.strokeRect(-44, -66, 12, 72);
    ctx.fillRect(32, -66, 12, 72); ctx.strokeRect(32, -66, 12, 72);
    ctx.fillStyle = '#fee440';
    ctx.beginPath(); ctx.roundRect(-52, -82, 104, 24, 8); ctx.fill(); ctx.stroke();
  } else if (prop.kind === 'dojo') {
    ctx.fillStyle = 'rgba(58, 51, 44, 0.16)';
    ctx.beginPath(); ctx.ellipse(0, 10, 74, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff5e4';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-56, -58, 112, 64, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c1121f';
    ctx.beginPath(); ctx.moveTo(-72, -52); ctx.lineTo(-46, -86); ctx.lineTo(46, -86); ctx.lineTo(72, -52); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(0, -68, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(-16, -28, 32, 34); ctx.strokeRect(-16, -28, 32, 34);
  } else if (prop.kind === 'grandstand') {
    ctx.fillStyle = '#c89f72';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-84, -26, 168, 28, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e76f51';
    ctx.beginPath(); ctx.roundRect(-92, -52, 184, 22, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fffcf4';
    for (let sx = -76; sx < 76; sx += 34) ctx.fillRect(sx, -50, 14, 18);
  } else if (prop.kind === 'farmhouse') {
    const customHouse = getAssetImage('props.farmhouse');
    if (customHouse) { ctx.drawImage(customHouse, -96, -130, 192, 148); ctx.restore(); return; }
    ctx.fillStyle = 'rgba(58, 51, 44, 0.16)';
    ctx.beginPath(); ctx.ellipse(0, 8, 86, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff5e4';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-64, -64, 128, 70, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e07a5f';
    ctx.beginPath(); ctx.moveTo(-78, -56); ctx.lineTo(0, -112); ctx.lineTo(78, -56); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8b5e3c';
    ctx.beginPath(); ctx.roundRect(-14, -30, 28, 36, [8, 8, 0, 0]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = isNight ? '#ffe066' : '#a8dadc';
    ctx.fillRect(-48, -44, 22, 20); ctx.strokeRect(-48, -44, 22, 20);
    ctx.fillRect(26, -44, 22, 20); ctx.strokeRect(26, -44, 22, 20);
  } else if (prop.kind === 'shipping_bin') {
    ctx.fillStyle = '#b07d4f';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-24, -26, 48, 30, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d4a373';
    ctx.fillRect(-26, -32, 52, 9); ctx.strokeRect(-26, -32, 52, 9);
  } else if (prop.kind === 'pier') {
    ctx.fillStyle = '#b08968';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(-34, -20 + i * 18, 68, 14);
      ctx.strokeRect(-34, -20 + i * 18, 68, 14);
    }
  }
  ctx.restore();
}

function drawBubble(ctx, x, y, scaleY, text) {
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  const textW = ctx.measureText(text).width;
  const boxW = textW + 22;
  const bx = x - boxW * 0.5;
  const by = y - 96 * scaleY;

  ctx.fillStyle = '#fffdf8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(bx, by, boxW, 28, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.fillText(text, bx + 11, by + 19);
}

// Project ONLY pets currently wandering inside this scene's overworld zone radius!
function drawLocalZonePets(ctx, viewW, viewH, gameState, sceneId) {
  const scene = SCENE_MAPS[sceneId];
  const spot = scene?.spotId ? ISLAND_SPOTS[scene.spotId] : null;
  const localPets = getPetsInScene(gameState, sceneId);
  if (!spot || !localPets.length) return;

  const radius = spot.radius || 240;
  const restingIds = gameState.apartment?.restingPetIds || [];

  localPets.forEach((pet, idx) => {
    let px;
    let py;
    const isRestingInApt = sceneId === 'apartments' && (restingIds.includes(pet.id) || pet.runtime.state === 'APARTMENT_REST');

    if (isRestingInApt) {
      px = viewW * 0.36 + idx * 92;
      py = viewH * 0.56;
    } else {
      // Smooth proportional mapping from real-time overworld offset so pets visibly walk in and out!
      const nx = Math.max(-1.05, Math.min(1.05, (pet.runtime.x - spot.wx) / radius));
      const ny = Math.max(-1.05, Math.min(1.05, (pet.runtime.y - spot.wy) / radius));
      px = viewW * 0.5 + nx * Math.min(340, viewW * 0.34);
      py = viewH * 0.54 + ny * Math.min(155, viewH * 0.22);
    }

    drawPet(
      ctx,
      px,
      py,
      pet.dna,
      pet.runtime.bouncePhase,
      pet.runtime.state === 'SLEEPING' || isRestingInApt,
      pet.stats.hygiene < 40,
      pet.id === gameState.selectedId,
      pet.equipped
    );

    if (pet.runtime.bubbleTimer > 0 && pet.runtime.bubbleText) {
      drawBubble(ctx, px, py, pet.dna.scaleY, pet.runtime.bubbleText);
    }
  });
}

function drawDedicatedScene(ctx, viewW, viewH, gameState, sceneId, animTime) {
  const isNight = getTimePhase(gameState.clock) === 'Night';

  if (sceneId === 'sports_complex') {
    drawSportsComplex(ctx, viewW, viewH, gameState, animTime, drawPet);
    return;
  }
  if (sceneId === 'casino_lounge') {
    drawCasinoLounge(ctx, viewW, viewH, gameState, animTime, drawPet);
    return;
  }
  if (sceneId === 'obstacle_course') {
    drawObstacleCourse(ctx, viewW, viewH, gameState, animTime, drawPet);
    return;
  }
  if (sceneId === 'sparring_dojo') {
    drawSparringArena(ctx, viewW, viewH, gameState, animTime, drawPet);
    return;
  }

  if (sceneId === 'derby_arena') {
    ctx.fillStyle = isNight ? '#2e4c44' : '#9ed89e';
    ctx.fillRect(0, 0, viewW, viewH);

    const topBand = Math.max(95, viewH * 0.22);
    ctx.fillStyle = isNight ? '#3d5a52' : '#85c485';
    ctx.fillRect(0, 0, viewW, topBand);

    const standW = Math.min(760, viewW * 0.72);
    const standX = (viewW - standW) * 0.5;
    const standY = Math.max(66, topBand - 72);
    ctx.fillStyle = '#c89f72';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(standX, standY, standW, 56, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e76f51';
    ctx.beginPath(); ctx.roundRect(standX - 18, standY - 26, standW + 36, 30, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fffcf4';
    for (let sx = standX; sx < standX + standW - 20; sx += 52) ctx.fillRect(sx, standY - 24, 22, 26);

    const trackX = viewW * 0.1;
    const trackW = viewW * 0.8;
    const trackCenterY = viewH * 0.52;
    const trackH = Math.min(240, viewH * 0.36);
    const startX = trackX + 70;
    const finishX = trackX + trackW - 76;

    ctx.fillStyle = '#d99b66';
    ctx.strokeStyle = '#8b5e3c';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(trackX, trackCenterY - trackH * 0.5, trackW, trackH, 36); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 252, 244, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([18, 12]);
    for (const frac of [-0.17, 0.17]) {
      ctx.beginPath(); ctx.moveTo(startX - 20, trackCenterY + trackH * frac); ctx.lineTo(finishX + 20, trackCenterY + trackH * frac); ctx.stroke();
    }
    ctx.setLineDash([]);

    ctx.strokeStyle = '#fffcf4';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(startX, trackCenterY - trackH * 0.45); ctx.lineTo(startX, trackCenterY + trackH * 0.45); ctx.stroke();

    const sq = 14;
    for (let r = 0; r < Math.floor((trackH * 0.9) / sq); r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#fffcf4' : INK;
        ctx.fillRect(finishX + c * sq, trackCenterY - trackH * 0.45 + r * sq, sq, sq);
      }
    }

    const race = gameState.activeRace;
    const laneYs = [trackCenterY - trackH * 0.31, trackCenterY, trackCenterY + trackH * 0.31];
    if (race) {
      for (const r of race.racers) {
        const rx = startX + r.progress * (finishX - startX);
        const ry = laneYs[r.lane] || trackCenterY;
        const matchedPet = r.isPlayer ? gameState.pets.find((p) => p.id === race.petId) : null;
        drawPet(ctx, rx, ry, r.dna, r.bouncePhase, false, false, r.isPlayer, matchedPet?.equipped || null);
        if (matchedPet?.runtime?.bubbleTimer > 0 && matchedPet.runtime.bubbleText) {
          drawBubble(ctx, rx, ry, r.dna.scaleY || 1, matchedPet.runtime.bubbleText);
        }
      }
    } else {
      drawLocalZonePets(ctx, viewW, viewH, gameState, sceneId);
    }
    return;
  }

  if (sceneId === 'apartments') {
    const theme = APARTMENT_THEMES.find((t) => t.id === gameState.apartment?.theme) || APARTMENT_THEMES[0];
    const decor = gameState.apartment?.placedDecor || [];

    // Cozy Personal Bedroom Wall & Floor
    ctx.fillStyle = theme.wall;
    ctx.fillRect(0, 0, viewW, viewH * 0.48);
    ctx.fillStyle = theme.floor;
    ctx.fillRect(0, viewH * 0.48, viewW, viewH * 0.52);

    // Baseboard trim
    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(0, viewH * 0.47, viewW, 10);

    // Storybook Window showing live sky phase
    const winX = viewW * 0.5 - 110;
    const winY = viewH * 0.16;
    ctx.fillStyle = isNight ? '#1f2d47' : '#a8dadc';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(winX, winY, 220, 128, 12); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(winX + 110, winY); ctx.lineTo(winX + 110, winY + 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(winX, winY + 64); ctx.lineTo(winX + 220, winY + 64); ctx.stroke();

    // Rug (upgraded if cozy_rug placed)
    ctx.fillStyle = decor.includes('cozy_rug') ? theme.rug : 'rgba(231, 111, 81, 0.35)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(viewW * 0.5, viewH * 0.62, 220, 74, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Pet Bed Cushion on left
    ctx.fillStyle = decor.includes('plush_bed') ? '#fff5e4' : '#e9d8a6';
    ctx.beginPath(); ctx.roundRect(viewW * 0.25, viewH * 0.51, 210, 90, 24); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e76f51';
    ctx.beginPath(); ctx.roundRect(viewW * 0.26, viewH * 0.52, 60, 72, 16); ctx.fill(); ctx.stroke();

    // Optional Decor Items rendered live in bedroom
    if (decor.includes('potted_bonsai')) {
      drawPropEntity(ctx, { kind: 'tree', wx: viewW * 0.72, wy: viewH * 0.52, scale: 0.75, color: '#52b788' }, isNight);
    }
    if (decor.includes('star_lamp')) {
      drawPropEntity(ctx, { kind: 'lantern', wx: viewW * 0.2, wy: viewH * 0.54, scale: 1.35, color: '#ffe066' }, true);
    }

    drawLocalZonePets(ctx, viewW, viewH, gameState, sceneId);
    return;
  }

  if (sceneId === 'forest') {
    ctx.fillStyle = isNight ? '#1e3a2f' : '#74b87c';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.fillStyle = isNight ? '#284a3c' : '#96d296';
    ctx.beginPath(); ctx.ellipse(viewW * 0.5, viewH * 0.54, viewW * 0.38, viewH * 0.3, 0, 0, Math.PI * 2); ctx.fill();

    for (const [fx, fy, sc] of [[0.14, 0.32, 1.5], [0.26, 0.26, 1.3], [0.76, 0.28, 1.45], [0.88, 0.38, 1.55], [0.16, 0.72, 1.2], [0.84, 0.74, 1.25]]) {
      drawPropEntity(ctx, { kind: 'tree', wx: viewW * fx, wy: viewH * fy, scale: sc, color: '#2d6a4f' }, isNight);
    }
    drawLocalZonePets(ctx, viewW, viewH, gameState, sceneId);
    return;
  }

  if (sceneId === 'mines') {
    ctx.fillStyle = '#2d313b';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.fillStyle = '#434957';
    ctx.beginPath(); ctx.ellipse(viewW * 0.5, viewH * 0.55, viewW * 0.4, viewH * 0.3, 0, 0, Math.PI * 2); ctx.fill();

    // Glowing crystal clusters & lanterns
    for (const [cx, cy] of [[0.2, 0.36], [0.78, 0.34], [0.82, 0.64]]) {
      ctx.fillStyle = '#72efdd';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(viewW * cx - 16, viewH * cy + 12);
      ctx.lineTo(viewW * cx, viewH * cy - 28);
      ctx.lineTo(viewW * cx + 18, viewH * cy + 12);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    drawPropEntity(ctx, { kind: 'lantern', wx: viewW * 0.28, wy: viewH * 0.44, scale: 1.2, color: '#ffe066' }, true);
    drawPropEntity(ctx, { kind: 'lantern', wx: viewW * 0.72, wy: viewH * 0.44, scale: 1.2, color: '#ffe066' }, true);
    drawLocalZonePets(ctx, viewW, viewH, gameState, sceneId);
    return;
  }

  if (sceneId === 'lake') {
    ctx.fillStyle = isNight ? '#284540' : '#9ed9b8';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.fillStyle = isNight ? '#27668a' : '#5eb7e5';
    ctx.strokeStyle = '#3b7fa6';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(viewW * 0.5, viewH * 0.52, viewW * 0.34, viewH * 0.26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Wooden fishing dock
    drawPropEntity(ctx, { kind: 'pier', wx: viewW * 0.5, wy: viewH * 0.66, scale: 1.3 }, isNight);
    drawLocalZonePets(ctx, viewW, viewH, gameState, sceneId);
    return;
  }

  if (sceneId === 'kitchen') {
    ctx.fillStyle = '#f9ebd2';
    ctx.fillRect(0, 0, viewW, viewH * 0.42);
    ctx.fillStyle = '#e6cca7';
    ctx.fillRect(0, viewH * 0.42, viewW, viewH * 0.58);
    // Hearth stove & wooden prep island
    ctx.fillStyle = '#8b5e3c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(viewW * 0.5 - 170, viewH * 0.32, 340, 56, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e76f51';
    ctx.beginPath(); ctx.arc(viewW * 0.5 - 70, viewH * 0.35, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(viewW * 0.5 + 70, viewH * 0.35, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    drawLocalZonePets(ctx, viewW, viewH, gameState, sceneId);
    return;
  }

  if (sceneId === 'farm_valley') {
    ctx.fillStyle = isNight ? '#2d4739' : '#b7e4c7';
    ctx.fillRect(0, 0, viewW, viewH);

    // Draw the 6 live interactive garden beds!
    const plots = gameState.farm?.plots || [];
    const bw = 110;
    const bh = 86;
    const gap = 22;
    const totalW = bw * 3 + gap * 2;
    const startX = (viewW - totalW) * 0.5;
    const startY = viewH * 0.34;

    plots.forEach((plot, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const px = startX + col * (bw + gap);
      const py = startY + row * (bh + gap);

      ctx.fillStyle = plot.watered ? '#8d6346' : '#c99c6e';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(px, py, bw, bh, 14); ctx.fill(); ctx.stroke();

      ctx.font = '700 22px sans-serif';
      ctx.textAlign = 'center';
      if (plot.state === 'empty') {
        ctx.fillStyle = 'rgba(58,51,44,0.45)';
        ctx.font = '700 13px sans-serif';
        ctx.fillText(`Bed #${idx + 1}`, px + bw * 0.5, py + bh * 0.55);
      } else if (plot.state === 'growing') {
        ctx.fillText('🌱', px + bw * 0.5, py + bh * 0.48);
        ctx.font = '700 11px sans-serif';
        ctx.fillStyle = '#fff';
        ctx.fillText(`${Math.round(plot.progress)}%${plot.watered ? ' 💧' : ''}`, px + bw * 0.5, py + bh * 0.78);
      } else {
        ctx.fillText(plot.crop === 'sunberry_crop' ? '🫐' : '🥬', px + bw * 0.5, py + bh * 0.5);
        ctx.font = '700 11px sans-serif';
        ctx.fillStyle = '#ffe066';
        ctx.fillText('READY!', px + bw * 0.5, py + bh * 0.8);
      }
    });

    drawLocalZonePets(ctx, viewW, viewH, gameState, sceneId);
    return;
  }

  // Plaza & Berry Grove
  const isPlaza = sceneId === 'plaza_town';
  ctx.fillStyle = isNight ? '#2e3e52' : (isPlaza ? '#efe5cf' : '#a8dca8');
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.fillStyle = isPlaza ? '#e3d5b8' : '#e9d8a6';
  ctx.strokeStyle = 'rgba(58,51,44,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(viewW * 0.5, viewH * 0.54, viewW * 0.34, viewH * 0.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  drawPropEntity(ctx, { kind: 'lantern', wx: viewW * 0.24, wy: viewH * 0.44, scale: 1.15 }, isNight);
  drawPropEntity(ctx, { kind: 'lantern', wx: viewW * 0.76, wy: viewH * 0.44, scale: 1.15 }, isNight);
  drawLocalZonePets(ctx, viewW, viewH, gameState, sceneId);
}

function drawDrizzleScreen(ctx, w, h, animTime) {
  ctx.save();
  ctx.strokeStyle = 'rgba(224, 247, 250, 0.5)';
  ctx.lineWidth = 1.6;
  const drift = (animTime * 280) % 64;
  for (let x = 0; x < w + 64; x += 56) {
    for (let y = drift - 64; y < h; y += 64) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 14); ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawIsland(ctx, viewW, viewH, gameState, ball, camera, particles, animTime = 0, sceneId = 'overworld') {
  const settings = getSettings();
  ctx.imageSmoothingEnabled = settings.video.smoothArt !== false;
  ctx.imageSmoothingQuality = 'high';

  const clock = gameState.clock;
  const phase = getTimePhase(clock);
  const weather = getWeatherPhase(clock);
  const isNight = phase === 'Night';

  if (sceneId && sceneId !== 'overworld') {
    drawDedicatedScene(ctx, viewW, viewH, gameState, sceneId, animTime);
    if (settings.video.weatherParticles && weather === 'Drizzle' && sceneId !== 'apartments' && sceneId !== 'kitchen' && sceneId !== 'mines') {
      drawDrizzleScreen(ctx, viewW, viewH, animTime);
    }
    return;
  }

  ctx.fillStyle = isNight ? '#2b4764' : (phase === 'Sunset' ? '#70a9b8' : '#7ec8d9');
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(viewW * 0.5, viewH * 0.5);
  ctx.scale(camera.state.zoom, camera.state.zoom);
  ctx.translate(-camera.state.x, -camera.state.y);

  const customMap = getAssetImage('world.baseMap');
  if (customMap) ctx.drawImage(customMap, 0, 0, WORLD_W, WORLD_H);
  else drawProceduralBaseMap(ctx, animTime);

  drawFarmsteadPlot(ctx);
  drawPathsAndWater(ctx, animTime);
  drawDerbyTrack(ctx);

  ctx.save();
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const spot of Object.values(ISLAND_SPOTS)) {
    if (spot.id === 'race') {
      ctx.fillStyle = INK;
      ctx.fillText(`${spot.icon} ${spot.label}`, spot.wx, spot.wy + 82);
      continue;
    }
    ctx.fillStyle = 'rgba(255, 252, 244, 0.78)';
    ctx.strokeStyle = 'rgba(58, 51, 44, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(spot.wx, spot.wy, 36, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillText(`${spot.icon} ${spot.label}`, spot.wx, spot.wy + 30);
  }
  ctx.restore();

  const renderables = [];
  for (const prop of ISLAND_PROPS) {
    renderables.push({ sortY: prop.wy, draw: () => drawPropEntity(ctx, prop, isNight) });
  }
  if (ball) {
    renderables.push({
      sortY: ball.y,
      draw: () => {
        ctx.fillStyle = '#ffd166';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(ball.x, ball.y, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    });
  }

  const activeRace = gameState.activeRace;
  if (activeRace) {
    for (const runner of activeRace.racers) {
      if (runner.isPlayer) continue;
      renderables.push({
        sortY: runner.y + 20,
        draw: () => drawPet(ctx, runner.x, runner.y, runner.dna, runner.bouncePhase, false, false, false, null)
      });
    }
  }

  for (const pet of gameState.pets) {
    if (pet.runtime.state === 'APARTMENT_REST') continue;
    renderables.push({
      sortY: pet.runtime.y + 20,
      draw: () => {
        const r = pet.runtime;
        drawPet(ctx, r.x, r.y, pet.dna, r.bouncePhase, r.state === 'SLEEPING', pet.stats.hygiene < 40, pet.id === gameState.selectedId, pet.equipped);
      }
    });
  }

  renderables.sort((a, b) => a.sortY - b.sortY);
  for (const item of renderables) item.draw();

  if (particles && settings.video.weatherParticles) particles.drawWorld(ctx);

  const canopy = getAssetImage('world.foregroundCanopy');
  if (canopy) ctx.drawImage(canopy, 0, 0, WORLD_W, WORLD_H);

  for (const pet of gameState.pets) {
    if (pet.runtime.state === 'APARTMENT_REST') continue;
    const r = pet.runtime;
    if (r.state === 'WORKING' && r.job) {
      const pct = r.job.phase === 'MICRO' && r.job.micro
        ? Math.max(0, Math.min(1, r.job.micro.timeLeft / r.job.micro.duration))
        : (r.job.roundsCleared / r.job.maxRounds);
      ctx.fillStyle = INK;
      ctx.fillRect(r.x - 26, r.y - 72 * pet.dna.scaleY, 52, 7);
      ctx.fillStyle = '#4ecdc4';
      ctx.fillRect(r.x - 25, r.y - 71 * pet.dna.scaleY, 50 * pct, 5);
    }

    if (r.bubbleTimer > 0 && r.bubbleText) {
      drawBubble(ctx, r.x, r.y, pet.dna.scaleY, r.bubbleText);
    }
  }

  ctx.restore();

  if (settings.video.lightingPass !== false) {
    drawLightingOverlay(ctx, viewW, viewH, camera, clock);
  }
  if (settings.video.weatherParticles && weather === 'Drizzle') {
    drawDrizzleScreen(ctx, viewW, viewH, animTime);
  }
}