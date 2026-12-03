// Bamboo Forest Drift — world rendering.
// Forest floor, asphalt loop with red-white curbs, checkered finish,
// lanterns, bamboo walls and the camera that frames them. Everything
// decorative is placed once at build time, off the asphalt.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PALETTE, mulberry32, clamp } from './config.js';
import { nearestOnTrack, pointAtDistance } from './track.js';
import { drawCar, drawCarDot } from './car.js';
import { drawSmoke, drawLeaves } from './particles.js';

export function buildScenery(track, seed) {
  const rng = mulberry32(seed || 371);
  const posts = [];
  const stalks = [];
  const lanterns = [];
  const patches = [];
  // Ground patches: soft darker/lighter blobs for a forest floor that
  // is not one flat green.
  for (let i = 0; i < 260; i++) {
    patches.push({
      x: rng() * WORLD_W, y: rng() * WORLD_H,
      r: 40 + rng() * 130,
      light: rng() > 0.5,
    });
  }
  // Bamboo: rings of stalks that never stand on the asphalt. A stalk
  // close to the road edge is also a collision post.
  let guard = 0;
  while (stalks.length < 520 && guard++ < 9000) {
    const x = 60 + rng() * (WORLD_W - 120);
    const y = 60 + rng() * (WORLD_H - 120);
    const near = nearestOnTrack(track, x, y, 0);
    const gap = near.gap;
    if (gap < track.width / 2 + 26) continue;
    const stalk = {
      x, y,
      h: 90 + rng() * 150,
      lean: (rng() - 0.5) * 0.35,
      w: 5 + rng() * 5,
      shade: rng(),
    };
    stalks.push(stalk);
    if (gap < track.width / 2 + 60 && posts.length < 90) {
      posts.push({ x, y, r: 7 });
    }
  }
  // Red lanterns on poles along both edges of the track, every ~260 px.
  for (let d = 0; d < track.length; d += 260) {
    const p = pointAtDistance(track, d);
    const nx = -Math.sin(p.angle);
    const ny = Math.cos(p.angle);
    const off = track.width / 2 + 26;
    lanterns.push({ x: p.x + nx * off, y: p.y + ny * off, phase: d * 0.01 });
    lanterns.push({ x: p.x - nx * off, y: p.y - ny * off, phase: d * 0.01 + 2 });
  }
  return { posts, stalks, lanterns, patches };
}

function drawGround(ctx, scenery, cam) {
  const vw = VIEW_W / cam.zoom + 60;
  const vh = VIEW_H / cam.zoom + 60;
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(cam.x - vw / 2, cam.y - vh / 2, vw, vh);
  for (const p of scenery.patches) {
    if (Math.abs(p.x - cam.x) > vw / 2 + 160 || Math.abs(p.y - cam.y) > vh / 2 + 160) continue;
    ctx.fillStyle = p.light ? PALETTE.floorLight : PALETTE.floorDeep;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTrack(ctx, track, time) {
  const s = track.samples;
  const half = track.width / 2;
  // Asphalt ribbon, drawn as a thick polyline through the samples.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = PALETTE.asphalt;
  ctx.lineWidth = track.width;
  ctx.beginPath();
  ctx.moveTo(s[0].x, s[0].y);
  for (let i = 1; i < s.length; i++) ctx.lineTo(s[i].x, s[i].y);
  ctx.closePath();
  ctx.stroke();
  // Lighter inner ribbon so the road reads as a road, not a slab.
  ctx.strokeStyle = PALETTE.asphaltLight;
  ctx.lineWidth = track.width - 26;
  ctx.stroke();
  // Edge lines, both sides.
  ctx.strokeStyle = PALETTE.edgeLine;
  ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= s.length; i++) {
      const p = s[i % s.length];
      const nx = -Math.sin(p.angle) * side * (half - 8);
      const ny = Math.cos(p.angle) * side * (half - 8);
      if (i === 0) ctx.moveTo(p.x + nx, p.y + ny);
      else ctx.lineTo(p.x + nx, p.y + ny);
    }
    ctx.closePath();
    ctx.stroke();
  }
  // Centre dashes.
  ctx.strokeStyle = 'rgba(232, 230, 218, 0.55)';
  ctx.lineWidth = 4;
  ctx.setLineDash([26, 34]);
  ctx.beginPath();
  ctx.moveTo(s[0].x, s[0].y);
  for (let i = 1; i < s.length; i++) ctx.lineTo(s[i].x, s[i].y);
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
  // Red-white curbs where the road bends hard: the corners the game
  // is about, flagged in the same red as the lanterns.
  for (let i = 0; i < s.length; i += 2) {
    const p = s[i];
    if (Math.abs(p.curv) < 0.0011) continue;
    const side = p.curv > 0 ? 1 : -1;
    const nx = -Math.sin(p.angle) * side;
    const ny = Math.cos(p.angle) * side;
    const red = Math.floor(i / 2) % 2 === 0;
    ctx.fillStyle = red ? PALETTE.curbRed : PALETTE.curbWhite;
    ctx.fillRect(p.x + nx * (half - 2) - 5, p.y + ny * (half - 2) - 5, 10, 10);
  }
}

function drawFinishLine(ctx, track) {
  const p = pointAtDistance(track, 0);
  const half = track.width / 2;
  const nx = -Math.sin(p.angle);
  const ny = Math.cos(p.angle);
  const tx = Math.cos(p.angle);
  const ty = Math.sin(p.angle);
  const cols = 8;
  const rows = 2;
  const cw = track.width / cols;
  const ch = 13;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lat = -half + (c + 0.5) * cw;
      const along = (r - 0.5) * ch;
      const cx = p.x + nx * lat + tx * along;
      const cy = p.y + ny * lat + ty * along;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(p.angle);
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f2f2f2' : '#141414';
      ctx.fillRect(-ch / 2, -cw / 2, ch, cw);
      ctx.restore();
    }
  }
}

function drawBamboo(ctx, scenery, cam) {
  const vw = VIEW_W / cam.zoom;
  const vh = VIEW_H / cam.zoom;
  for (const s of scenery.stalks) {
    if (Math.abs(s.x - cam.x) > vw / 2 + 40 || Math.abs(s.y - cam.y) > vh / 2 + 160) continue;
    const topX = s.x + s.lean * s.h;
    const topY = s.y - s.h;
    ctx.strokeStyle = s.shade > 0.6 ? PALETTE.bambooLight : PALETTE.bamboo;
    ctx.lineWidth = s.w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y + 30);
    ctx.lineTo(topX, topY);
    ctx.stroke();
    // Segment rings down the stalk.
    ctx.strokeStyle = PALETTE.bambooDark;
    ctx.lineWidth = Math.max(1, s.w * 0.28);
    for (let k = 1; k <= 4; k++) {
      const t = k / 5;
      const rx = s.x + (topX - s.x) * t;
      const ry = s.y + 30 + (topY - s.y - 30) * t;
      ctx.beginPath();
      ctx.moveTo(rx - s.w / 2, ry);
      ctx.lineTo(rx + s.w / 2, ry);
      ctx.stroke();
    }
    // A tuft of leaves at the top.
    ctx.fillStyle = PALETTE.bambooLight;
    ctx.beginPath();
    ctx.ellipse(topX, topY, 16, 7, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(topX, topY, 7, 15, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Collision posts get a pale ring so the player can see the hitbox.
  for (const p of scenery.posts) {
    if (Math.abs(p.x - cam.x) > vw / 2 + 40 || Math.abs(p.y - cam.y) > vh / 2 + 40) continue;
    ctx.fillStyle = 'rgba(232, 220, 180, 0.25)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLanterns(ctx, scenery, cam, time) {
  const vw = VIEW_W / cam.zoom;
  const vh = VIEW_H / cam.zoom;
  for (const l of scenery.lanterns) {
    if (Math.abs(l.x - cam.x) > vw / 2 + 40 || Math.abs(l.y - cam.y) > vh / 2 + 40) continue;
    const flicker = 0.85 + Math.sin(time * 2.2 + l.phase) * 0.15;
    ctx.fillStyle = PALETTE.lanternGlow;
    ctx.globalAlpha = 0.5 * flicker;
    ctx.beginPath();
    ctx.arc(l.x, l.y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(l.x - 2, l.y - 22, 4, 16);
    ctx.fillStyle = PALETTE.lanternRed;
    ctx.beginPath();
    ctx.ellipse(l.x, l.y, 11, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.ellipse(l.x, l.y, 5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(l.x - 6, l.y - 16, 12, 3);
    ctx.fillRect(l.x - 6, l.y + 13, 12, 3);
  }
}

// Camera: follow the player with a look-ahead, or frame the whole
// loop for the cover shot. Zoom is clamped so the HUD never covers
// the road the player is about to drive.
export function cameraFor(mode, player, track) {
  if (mode === 'overview') {
    return { x: WORLD_W / 2, y: WORLD_H / 2, zoom: 0.42 };
  }
  const look = 70;
  const tx = player.x + Math.cos(player.angle) * look;
  const ty = player.y + Math.sin(player.angle) * look;
  return { x: tx, y: ty, zoom: mode === 'close' ? 0.72 : 0.6 };
}

export function drawWorld(ctx, G) {
  const cam = G.camera;
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  drawGround(ctx, G.scenery, cam);
  drawTrack(ctx, G.track, G.time);
  drawFinishLine(ctx, G.track);
  drawLanterns(ctx, G.scenery, cam, G.time);
  drawBamboo(ctx, G.scenery, cam);
  drawLeaves(ctx, G.particles, cam);
  // Cars, slowest first so the leader draws on top of the pack.
  const order = G.cars.slice().sort((a, b) => a.position - b.position).reverse();
  for (const car of order) {
    drawCar(ctx, car, { isPlayer: car === G.player });
  }
  drawSmoke(ctx, G.particles);
  ctx.restore();
}

export { drawCarDot };
