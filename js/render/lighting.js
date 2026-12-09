import { getTimePhase } from '../core/clock.js';
import { ISLAND_PROPS } from '../map/zones.js';

let lightCanvas = null;
let lightCtx = null;

function ensureLightBuffer(w, h) {
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCtx = lightCanvas.getContext('2d');
  }
  if (lightCanvas.width !== w || lightCanvas.height !== h) {
    lightCanvas.width = w;
    lightCanvas.height = h;
  }
  return lightCtx;
}

export function drawLightingOverlay(ctx, viewW, viewH, camera, clock) {
  const phase = getTimePhase(clock);
  if (phase === 'Day') return;

  const lctx = ensureLightBuffer(viewW, viewH);
  lctx.clearRect(0, 0, viewW, viewH);

  let tint = 'rgba(255, 196, 145, 0.14)'; // Dawn
  let punchLights = false;
  if (phase === 'Sunset') {
    tint = 'rgba(224, 112, 68, 0.22)';
    punchLights = true;
  } else if (phase === 'Night') {
    tint = 'rgba(23, 33, 62, 0.54)';
    punchLights = true;
  }

  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = tint;
  lctx.fillRect(0, 0, viewW, viewH);

  if (punchLights) {
    lctx.globalCompositeOperation = 'destination-out';
    for (const prop of ISLAND_PROPS) {
      if (prop.kind !== 'lantern' && prop.kind !== 'farmhouse') continue;
      const ly = prop.kind === 'farmhouse' ? prop.wy - 22 : prop.wy - 26;
      const screen = camera.worldToScreen(prop.wx, ly);
      const radius = (prop.kind === 'farmhouse' ? 190 : 145) * camera.state.zoom;
      const grad = lctx.createRadialGradient(screen.sx, screen.sy, radius * 0.1, screen.sx, screen.sy, radius);
      grad.addColorStop(0, 'rgba(0,0,0,0.92)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.arc(screen.sx, screen.sy, radius, 0, Math.PI * 2);
      lctx.fill();
    }
  }

  ctx.save();
  ctx.drawImage(lightCanvas, 0, 0);

  // Subtle warm additive halo around lit lanterns at Sunset/Night
  if (punchLights) {
    ctx.globalCompositeOperation = 'lighter';
    for (const prop of ISLAND_PROPS) {
      if (prop.kind !== 'lantern') continue;
      const screen = camera.worldToScreen(prop.wx, prop.wy - 26);
      const r = 72 * camera.state.zoom;
      const halo = ctx.createRadialGradient(screen.sx, screen.sy, 2, screen.sx, screen.sy, r);
      halo.addColorStop(0, 'rgba(255, 214, 102, 0.35)');
      halo.addColorStop(1, 'rgba(255, 214, 102, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(screen.sx, screen.sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}