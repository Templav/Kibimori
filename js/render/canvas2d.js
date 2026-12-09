import { ISLAND_PATHS, ISLAND_PROPS, ISLAND_SPOTS, getTimePhase } from '../map/islandMap.js';

export function drawPet(ctx, x, y, dna, phase, isSleeping, isDirty, isSelected) {
  ctx.save();
  ctx.translate(x, y);

  if (isSelected) {
    ctx.strokeStyle = '#ff6b6b';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 34 * dna.scaleY, 38 * dna.scaleX, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const squash = isSleeping ? 0.03 : Math.sin(phase) * 0.08;
  const sx = dna.scaleX * (1 + squash);
  const sy = dna.scaleY * (1 - squash);
  const hopY = isSleeping ? 6 : -Math.abs(Math.sin(phase)) * 8;

  ctx.fillStyle = 'rgba(43, 45, 66, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 34 * dna.scaleY, 30 * dna.scaleX, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, hopY);
  ctx.scale(sx, sy);

  ctx.fillStyle = '#2b2d42';
  const footOffset = isSleeping ? 0 : Math.sin(phase) * 5;
  ctx.beginPath();
  ctx.ellipse(-14, 30 + footOffset, 8, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(14, 30 - footOffset, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = dna.color;
  ctx.strokeStyle = '#2b2d42';
  ctx.lineWidth = 3;
  if (dna.ears === 'bunny') {
    ctx.beginPath();
    ctx.ellipse(-14, -46, 7, 20, -0.15, 0, Math.PI * 2);
    ctx.ellipse(14, -46, 7, 20, 0.15, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  } else if (dna.ears === 'cat') {
    ctx.beginPath();
    ctx.moveTo(-26, -22); ctx.lineTo(-18, -46); ctx.lineTo(-4, -28);
    ctx.moveTo(26, -22); ctx.lineTo(18, -46); ctx.lineTo(4, -28);
    ctx.fill(); ctx.stroke();
  } else if (dna.ears === 'sprout') {
    ctx.beginPath();
    ctx.moveTo(0, -32); ctx.quadraticCurveTo(0, -48, 12, -50);
    ctx.stroke();
    ctx.fillStyle = '#52b788';
    ctx.beginPath();
    ctx.ellipse(14, -50, 9, 5, -0.3, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  } else if (dna.ears === 'horns') {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(-20, -26); ctx.lineTo(-26, -44); ctx.lineTo(-10, -30);
    ctx.moveTo(20, -26); ctx.lineTo(26, -44); ctx.lineTo(10, -30);
    ctx.fill(); ctx.stroke();
  }

  ctx.fillStyle = dna.color;
  ctx.beginPath();
  if (dna.body === 'chonk') ctx.arc(0, 0, 34, 0, Math.PI * 2);
  else if (dna.body === 'pear') {
    ctx.moveTo(0, -34);
    ctx.bezierCurveTo(26, -34, 38, 32, 0, 32);
    ctx.bezierCurveTo(-38, 32, -26, -34, 0, -34);
  } else if (dna.body === 'bean') ctx.ellipse(0, 0, 27, 36, 0.12, 0, Math.PI * 2);
  else ctx.roundRect(-28, -34, 56, 66, 28);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = dna.color;
  ctx.beginPath();
  ctx.ellipse(-30, 4, 7, 11, 0.4, 0, Math.PI * 2);
  ctx.ellipse(30, 4, 7, 11, -0.4, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#2b2d42';
  if (isSleeping) {
    ctx.beginPath();
    ctx.moveTo(-16, -4); ctx.lineTo(-6, -4);
    ctx.moveTo(6, -4); ctx.lineTo(16, -4);
    ctx.stroke();
  } else if (dna.eyes === 'star') {
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('✦', -17, 0);
    ctx.fillText('✦', 7, 0);
  } else if (dna.eyes === 'sleepy') {
    ctx.beginPath();
    ctx.arc(-11, -4, 4, 0, Math.PI);
    ctx.arc(11, -4, 4, 0, Math.PI);
    ctx.fill();
  } else if (dna.eyes === 'derp') {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-11, -5, 6, 0, Math.PI * 2); ctx.arc(11, -5, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2b2d42';
    ctx.beginPath(); ctx.arc(-13, -5, 2.5, 0, Math.PI * 2); ctx.arc(13, -4, 2.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(-11, -5, 4, 0, Math.PI * 2);
    ctx.arc(11, -5, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.beginPath();
  if (dna.mouth === 'smile') {
    ctx.arc(0, 5, 7, 0, Math.PI); ctx.stroke();
  } else if (dna.mouth === 'blep') {
    ctx.moveTo(-6, 6); ctx.lineTo(6, 6); ctx.stroke();
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath(); ctx.arc(0, 8, 4, 0, Math.PI); ctx.fill(); ctx.stroke();
  } else if (dna.mouth === 'squiggle') {
    ctx.moveTo(-8, 7); ctx.quadraticCurveTo(-4, 3, 0, 7); ctx.quadraticCurveTo(4, 11, 8, 7); ctx.stroke();
  } else {
    ctx.arc(-4, 6, 4, 0, Math.PI); ctx.arc(4, 6, 4, 0, Math.PI); ctx.stroke();
  }

  if (isDirty) {
    ctx.fillStyle = 'rgba(121, 85, 72, 0.55)';
    ctx.beginPath();
    ctx.arc(-14, 14, 5, 0, Math.PI * 2);
    ctx.arc(16, -12, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  ctx.save();
  ctx.font = 'bold 11px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = isSelected ? '#ff6b6b' : '#2b2d42';
  ctx.fillText(dna.name, x, y + 52 * dna.scaleY);
  ctx.restore();
}

function drawProps(ctx, w, h, isNight) {
  for (const prop of ISLAND_PROPS) {
    const px = prop.nx * w;
    const py = prop.ny * h;
    const s = prop.scale || 1;

    ctx.save();
    ctx.translate(px, py);
    ctx.scale(s, s);

    if (prop.kind === 'tree') {
      ctx.fillStyle = '#8d5b4c';
      ctx.fillRect(-4, -4, 8, 16);
      ctx.fillStyle = prop.color;
      ctx.strokeStyle = '#2b2d42';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -14, 18, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (prop.kind === 'rock') {
      ctx.fillStyle = prop.color;
      ctx.strokeStyle = '#2b2d42';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 9, -0.2, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (prop.kind === 'lantern') {
      ctx.fillStyle = '#2b2d42';
      ctx.fillRect(-2, -16, 4, 18);
      if (isNight) {
        ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
        ctx.beginPath();
        ctx.arc(0, -18, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = prop.color;
      ctx.beginPath();
      ctx.arc(0, -18, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export function drawIsland(ctx, w, h, gameState, ball, cycleSeconds = 0) {
  const phase = getTimePhase(cycleSeconds);
  const isNight = phase === 'Night';

  ctx.fillStyle = isNight ? '#2b3a55' : (phase === 'Sunset' ? '#f4a261' : '#a8dadc');
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = isNight ? '#d8c3a5' : '#faedcd';
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2 + 20, w * 0.44, h * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isNight ? '#52796f' : '#b7e4c7';
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2 + 16, w * 0.38, h * 0.31, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.strokeStyle = isNight ? 'rgba(216, 195, 165, 0.45)' : 'rgba(233, 216, 166, 0.85)';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  for (const [fromId, toId] of ISLAND_PATHS) {
    const a = ISLAND_SPOTS[fromId];
    const b = ISLAND_SPOTS[toId];
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.nx * w, a.ny * h);
    ctx.lineTo(b.nx * w, b.ny * h);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = isNight ? '#277da1' : '#4ea8de';
  ctx.strokeStyle = '#2b2d42';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(w * 0.25, h * 0.64, 44, 24, 0.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  drawProps(ctx, w, h, isNight);

  ctx.save();
  ctx.font = 'bold 11px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  for (const spot of Object.values(ISLAND_SPOTS)) {
    const sx = spot.nx * w;
    const sy = spot.ny * h;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.strokeStyle = 'rgba(43, 45, 66, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = isNight ? '#ffffff' : 'rgba(43, 45, 66, 0.85)';
    ctx.fillText(spot.label, sx, sy + 20);
  }
  ctx.restore();

  if (ball) {
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = '#2b2d42';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 11, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  for (const pet of gameState.pets) {
    const r = pet.runtime;
    drawPet(
      ctx,
      r.x,
      r.y,
      pet.dna,
      r.bouncePhase,
      r.state === 'SLEEPING',
      pet.stats.hygiene < 40,
      pet.id === gameState.selectedId
    );

    if (r.state === 'WORKING' && r.job) {
      const pct = r.job.phase === 'MICRO' && r.job.micro
        ? Math.max(0, Math.min(1, r.job.micro.timeLeft / r.job.micro.duration))
        : (r.job.roundsCleared / r.job.maxRounds);
      ctx.fillStyle = '#2b2d42';
      ctx.fillRect(r.x - 24, r.y - 68 * pet.dna.scaleY, 48, 6);
      ctx.fillStyle = '#4ecdc4';
      ctx.fillRect(r.x - 23, r.y - 67 * pet.dna.scaleY, 46 * pct, 4);
    }

    if (r.bubbleTimer > 0 && r.bubbleText) {
      ctx.font = 'bold 12px Segoe UI, sans-serif';
      const textW = ctx.measureText(r.bubbleText).width;
      const boxW = textW + 20;
      const bx = Math.max(12, Math.min(w - boxW - 12, r.x - boxW / 2));
      const by = r.y - 84 * pet.dna.scaleY;

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#2b2d42';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, 26, 11);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#2b2d42';
      ctx.fillText(r.bubbleText, bx + 10, by + 17);
    }
  }
}