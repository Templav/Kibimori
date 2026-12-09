export function createParticleSystem() {
  const particles = [];
  const rings = [];

  function spawnClickRing(wx, wy, color = '#ff6b6b') {
    rings.push({ wx, wy, r: 8, maxR: 38, alpha: 0.9, color });
  }

  function spawnAmbient(dt, weather, cam) {
    if (weather === 'Breeze' && Math.random() < dt * 4.5 && particles.length < 70) {
      particles.push({
        kind: 'leaf',
        wx: cam.x - (cam.viewW * 0.6) / cam.zoom,
        wy: cam.y + (Math.random() - 0.5) * (cam.viewH / cam.zoom),
        vx: 75 + Math.random() * 55,
        vy: 14 + Math.random() * 20,
        life: 6,
        maxLife: 6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 3,
        color: Math.random() < 0.35 ? '#ffb7c5' : '#74c69d'
      });
    }
  }

  function update(dt, weather, cam) {
    spawnAmbient(dt, weather, cam);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.wx += p.vx * dt;
      p.wy += p.vy * dt + Math.sin(p.life * 4) * 8 * dt;
      p.rot += p.vrot * dt;
    }

    for (let i = rings.length - 1; i >= 0; i--) {
      const ring = rings[i];
      ring.r += dt * 75;
      ring.alpha -= dt * 1.9;
      if (ring.alpha <= 0) rings.splice(i, 1);
    }
  }

  function drawWorld(ctx) {
    for (const ring of rings) {
      ctx.save();
      ctx.strokeStyle = ring.color;
      ctx.globalAlpha = Math.max(0, ring.alpha);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(ring.wx, ring.wy, ring.r, ring.r * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of particles) {
      ctx.save();
      ctx.translate(p.wx, p.wy);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.min(1, p.life / 1.2);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  return { spawnClickRing, update, drawWorld };
}