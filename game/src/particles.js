// Bamboo Forest Drift — particles.
// Two kinds, both cheap: grey drift smoke that puffs from the rear
// wheels, and bamboo leaves that fall and sway across the whole forest
// whether or not anyone is racing.

import { mulberry32 } from './config.js';

export function createParticles(seed) {
  const rng = mulberry32(seed || 371);
  const leaves = [];
  for (let i = 0; i < 90; i++) {
    leaves.push({
      x: rng() * 2800,
      y: rng() * 1800,
      size: 3 + rng() * 5,
      fall: 14 + rng() * 26,
      sway: 0.6 + rng() * 1.4,
      phase: rng() * Math.PI * 2,
      rot: rng() * Math.PI,
      spin: (rng() - 0.5) * 1.2,
      green: rng() > 0.3,
    });
  }
  return { smoke: [], leaves, rng };
}

export function spawnSmoke(particles, x, y, vx, vy) {
  if (particles.smoke.length > 240) particles.smoke.shift();
  particles.smoke.push({
    x, y,
    vx: vx * 0.25 + (Math.random() - 0.5) * 26,
    vy: vy * 0.25 + (Math.random() - 0.5) * 26 - 12,
    life: 0.55 + Math.random() * 0.35,
    maxLife: 0.9,
    size: 7 + Math.random() * 8,
  });
}

export function updateParticles(particles, dt, time) {
  const smoke = particles.smoke;
  for (let i = smoke.length - 1; i >= 0; i--) {
    const p = smoke[i];
    p.life -= dt;
    if (p.life <= 0) { smoke.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.size += 26 * dt;
  }
  for (const leaf of particles.leaves) {
    leaf.y += leaf.fall * dt;
    leaf.x += Math.sin(time * leaf.sway + leaf.phase) * 22 * dt;
    leaf.rot += leaf.spin * dt;
    if (leaf.y > 1800) { leaf.y = -12; leaf.x = Math.random() * 2800; }
    if (leaf.x < -20) leaf.x = 2820;
    if (leaf.x > 2820) leaf.x = -20;
  }
}

export function drawSmoke(ctx, particles) {
  for (const p of particles.smoke) {
    const a = Math.max(0, (p.life / p.maxLife) * 0.5);
    ctx.fillStyle = 'rgba(232, 232, 222, ' + a.toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawLeaves(ctx, particles, cam) {
  // Only the leaves inside the camera view are drawn; the rest cost
  // nothing, which keeps the frame cheap on a big world.
  const vw = 1280 / cam.zoom;
  const vh = 720 / cam.zoom;
  const x0 = cam.x - vw / 2 - 20;
  const x1 = cam.x + vw / 2 + 20;
  const y0 = cam.y - vh / 2 - 20;
  const y1 = cam.y + vh / 2 + 20;
  for (const leaf of particles.leaves) {
    if (leaf.x < x0 || leaf.x > x1 || leaf.y < y0 || leaf.y > y1) continue;
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.rot);
    ctx.fillStyle = leaf.green ? '#8fce6e' : '#e8d44d';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.size, leaf.size * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
