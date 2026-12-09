export function drawPet(ctx, x, y, dna, phase, isSleeping, isDirty, isSelected) {
  ctx.save();
  ctx.translate(x, y);

  if (isSelected) {
    ctx.strokeStyle = '#e05a47';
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

  ctx.fillStyle = 'rgba(31, 36, 45, 0.15)';
  ctx.beginPath();
  ctx.ellipse(0, 34 * dna.scaleY, 30 * dna.scaleX, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, hopY);
  ctx.scale(sx, sy);

  ctx.fillStyle = '#1f242d';
  const footShift = isSleeping ? 0 : Math.sin(phase) * 5;
  ctx.beginPath();
  ctx.ellipse(-14, 30 + footShift, 8, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(14, 30 - footShift, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = dna.color;
  ctx.strokeStyle = '#1f242d';
  ctx.lineWidth = 3;

  if (dna.ears === 'bunny') {
    ctx.beginPath();
    ctx.ellipse(-14, -46, 7, 20, -0.15, 0, Math.PI * 2);
    ctx.ellipse(14, -46, 7, 20, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (dna.ears === 'cat') {
    ctx.beginPath();
    ctx.moveTo(-26, -22); ctx.lineTo(-18, -46); ctx.lineTo(-4, -28);
    ctx.moveTo(26, -22); ctx.lineTo(18, -46); ctx.lineTo(4, -28);
    ctx.fill();
    ctx.stroke();
  } else if (dna.ears === 'sprout') {
    ctx.beginPath();
    ctx.moveTo(0, -32); ctx.quadraticCurveTo(0, -48, 12, -50);
    ctx.stroke();
    ctx.fillStyle = '#4c956c';
    ctx.beginPath();
    ctx.ellipse(14, -50, 9, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (dna.ears === 'horns') {
    ctx.fillStyle = '#e9c46a';
    ctx.beginPath();
    ctx.moveTo(-20, -26); ctx.lineTo(-26, -44); ctx.lineTo(-10, -30);
    ctx.moveTo(20, -26); ctx.lineTo(26, -44); ctx.lineTo(10, -30);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = dna.color;
  ctx.beginPath();
  if (dna.body === 'chonk') {
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
  } else if (dna.body === 'pear') {
    ctx.moveTo(0, -34);
    ctx.bezierCurveTo(26, -34, 38, 32, 0, 32);
    ctx.bezierCurveTo(-38, 32, -26, -34, 0, -34);
  } else if (dna.body === 'bean') {
    ctx.ellipse(0, 0, 27, 36, 0.12, 0, Math.PI * 2);
  } else {
    ctx.roundRect(-28, -34, 56, 66, 28);
  }
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = dna.color;
  ctx.beginPath();
  ctx.ellipse(-30, 4, 7, 11, 0.4, 0, Math.PI * 2);
  ctx.ellipse(30, 4, 7, 11, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1f242d';
  if (isSleeping) {
    ctx.beginPath();
    ctx.moveTo(-16, -4); ctx.lineTo(-6, -4);
    ctx.moveTo(6, -4); ctx.lineTo(16, -4);
    ctx.stroke();
  } else if (dna.eyes === 'star') {
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('*', -15, 0);
    ctx.fillText('*', 9, 0);
  } else if (dna.eyes === 'sleepy') {
    ctx.beginPath();
    ctx.arc(-11, -4, 4, 0, Math.PI);
    ctx.arc(11, -4, 4, 0, Math.PI);
    ctx.fill();
  } else if (dna.eyes === 'derp') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-11, -5, 6, 0, Math.PI * 2);
    ctx.arc(11, -5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1f242d';
    ctx.beginPath();
    ctx.arc(-13, -5, 2.5, 0, Math.PI * 2);
    ctx.arc(13, -4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(-11, -5, 4, 0, Math.PI * 2);
    ctx.arc(11, -5, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.beginPath();
  if (dna.mouth === 'smile') {
    ctx.arc(0, 5, 7, 0, Math.PI);
    ctx.stroke();
  } else if (dna.mouth === 'blep') {
    ctx.moveTo(-6, 6); ctx.lineTo(6, 6);
    ctx.stroke();
    ctx.fillStyle = '#e05a47';
    ctx.beginPath();
    ctx.arc(0, 8, 4, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
  } else if (dna.mouth === 'squiggle') {
    ctx.moveTo(-8, 7); ctx.quadraticCurveTo(-4, 3, 0, 7); ctx.quadraticCurveTo(4, 11, 8, 7);
    ctx.stroke();
  } else {
    ctx.arc(-4, 6, 4, 0, Math.PI);
    ctx.arc(4, 6, 4, 0, Math.PI);
    ctx.stroke();
  }

  if (isDirty) {
    ctx.fillStyle = 'rgba(110, 80, 62, 0.5)';
    ctx.beginPath();
    ctx.arc(-14, 14, 5, 0, Math.PI * 2);
    ctx.arc(16, -12, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  ctx.save();
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = isSelected ? '#e05a47' : '#1f242d';
  ctx.fillText(dna.name, x, y + 52 * dna.scaleY);
  ctx.restore();
}

export function drawIsland(ctx, width, height, state, ball) {
  ctx.fillStyle = '#9ac6d4';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#efe2be';
  ctx.beginPath();
  ctx.ellipse(width / 2, height / 2 + 20, width * 0.44, height * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#a8d5ba';
  ctx.beginPath();
  ctx.ellipse(width / 2, height / 2 + 16, width * 0.38, height * 0.31, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5fa8d3';
  ctx.beginPath();
  ctx.ellipse(width * 0.22, height * 0.65, 36, 18, 0.2, 0, Math.PI * 2);
  ctx.fill();

  if (ball) {
    ctx.fillStyle = '#e9c46a';
    ctx.strokeStyle = '#1f242d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  for (const pet of state.pets) {
    const r = pet.runtime;
    drawPet(
      ctx,
      r.x,
      r.y,
      pet.dna,
      r.phase,
      r.state === 'SLEEPING',
      pet.stats.hygiene < 40,
      pet.id === state.selectedId
    );

    if (r.bubbleTimer > 0 && r.bubbleText) {
      ctx.font = '600 12px system-ui, sans-serif';
      const textWidth = ctx.measureText(r.bubbleText).width;
      const boxW = textWidth + 20;
      const bx = Math.max(12, Math.min(width - boxW - 12, r.x - boxW / 2));
      const by = r.y - 80 * pet.dna.scaleY;

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1f242d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, 26, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1f242d';
      ctx.fillText(r.bubbleText, bx + 10, by + 17);
    }
  }
}