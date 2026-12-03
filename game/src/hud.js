// Bamboo Forest Drift — HUD.
// Every screen carries the same top bar: LAP and best lap left, big
// SPEED centre, position and a track minimap right. The countdown, lap
// messages and the finish table sit on top of the race, never under it.

import { VIEW_W, VIEW_H, TOTAL_LAPS, PALETTE, KMH_PER_PX, formatLapTime, clamp } from './config.js';
import { countdownLabel, resultsRows } from './race.js';
import { CONTROL_HINT } from './input.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function bigSpeed(ctx, player) {
  const kmh = Math.round(player.speed * KMH_PER_PX);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillText(String(kmh), VIEW_W / 2, 52);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('km/h', VIEW_W / 2, 70);
  if (player.drifting) {
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('DRIFT!', VIEW_W / 2, 96);
  }
}

function drawMinimap(ctx, G) {
  const mw = 210;
  const mh = 132;
  const mx = VIEW_W - mw - 16;
  const my = 84;
  panel(ctx, mx, my, mw, mh);
  const s = G.track.samples;
  const scaleX = (mw - 24) / 2800;
  const scaleY = (mh - 24) / 1800;
  const scale = Math.min(scaleX, scaleY);
  const ox = mx + 12 + (mw - 24 - 2800 * scale) / 2;
  const oy = my + 12 + (mh - 24 - 1800 * scale) / 2;
  const px = (x) => ox + x * scale;
  const py = (y) => oy + y * scale;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(px(s[0].x), py(s[0].y));
  for (let i = 1; i < s.length; i++) ctx.lineTo(px(s[i].x), py(s[i].y));
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = '#e8e6da';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Finish tick on the minimap.
  const f = s[0];
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px(f.x) - 6, py(f.y));
  ctx.lineTo(px(f.x) + 6, py(f.y));
  ctx.stroke();
  for (const car of G.cars) {
    ctx.fillStyle = car === G.player ? '#7ee787' : car.body;
    ctx.beginPath();
    ctx.arc(px(car.x), py(car.y), car === G.player ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.textAlign = 'left';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('TRACK', mx + 10, my + 14);
}

export function drawHUD(ctx, G) {
  const race = G.race;
  const player = G.player;

  // Top bar: LAP + best lap, SPEED, position + minimap.
  panel(ctx, 16, 12, 250, 64);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText('LAP ' + Math.min(player.lap, TOTAL_LAPS) + '/' + TOTAL_LAPS, 30, 42);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('BEST LAP  ' + formatLapTime(player.bestLapMs), 30, 64);
  bigSpeed(ctx, player);

  panel(ctx, VIEW_W - 250 - 16, 12, 250, 64);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '800 26px system-ui, sans-serif';
  const posText = Math.max(1, player.position) + '/' + G.cars.length;
  ctx.fillText('P' + posText, VIEW_W - 30, 42);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  const last = player.lastLapMs;
  ctx.fillText('LAST LAP  ' + formatLapTime(last), VIEW_W - 30, 64);
  drawMinimap(ctx, G);

  // Bottom-left: the keys, always visible so the game is playable in
  // the first five seconds.
  ctx.textAlign = 'left';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244, 246, 239, 0.85)';
  ctx.fillText(CONTROL_HINT, 16, VIEW_H - 16);

  // Off-track warning, low and centred, out of the road's way.
  if (player.offTrack && (race.phase === 'race' || race.phase === 'countdown')) {
    ctx.textAlign = 'center';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.hudWarn;
    ctx.fillText('OFF TRACK — BACK TO THE ASPHALT!', VIEW_W / 2, VIEW_H - 44);
  }

  // Countdown numerals, huge and centred.
  if (race.phase === 'countdown') {
    const label = countdownLabel(race);
    ctx.textAlign = 'center';
    ctx.font = '900 120px system-ui, sans-serif';
    ctx.fillStyle = label === 'GO!' ? '#7ee787' : '#ffffff';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = 10;
    ctx.strokeText(label, VIEW_W / 2, VIEW_H / 2 + 40);
    ctx.fillText(label, VIEW_W / 2, VIEW_H / 2 + 40);
  }

  // Lap banners.
  if (race.messageMs > 0 && race.message) {
    ctx.textAlign = 'center';
    ctx.globalAlpha = clamp(race.messageMs / 600, 0, 1);
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = 8;
    ctx.strokeText(race.message, VIEW_W / 2, 190);
    ctx.fillText(race.message, VIEW_W / 2, 190);
    ctx.globalAlpha = 1;
  }

  // Title screen: name, hook and the keys.
  if (race.phase === 'title') {
    ctx.fillStyle = 'rgba(8, 16, 10, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f4f6ef';
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.fillText('BAMBOO FOREST DRIFT', VIEW_W / 2, 250);
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillStyle = '#cfe3c2';
    ctx.fillText('Drift the bamboo S-curves. Brake early, slide late, beat 7 rivals.', VIEW_W / 2, 292);
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillStyle = '#7ee787';
    ctx.fillText('Press ENTER to race — 3 laps, 8 cars', VIEW_W / 2, 340);
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillStyle = '#b9c4ae';
    ctx.fillText(CONTROL_HINT, VIEW_W / 2, 380);
  }

  // Results table once the player is home.
  if (player.finished) drawResults(ctx, G);

  // Pause veil.
  if (race.paused) {
    ctx.fillStyle = 'rgba(8, 16, 10, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f4f6ef';
    ctx.font = '900 56px system-ui, sans-serif';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('Press P to resume', VIEW_W / 2, VIEW_H / 2 + 36);
  }
}

function drawResults(ctx, G) {
  const rows = resultsRows(G.cars);
  const w = 560;
  const h = 116 + rows.length * 34;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2 - 20;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 30px system-ui, sans-serif';
  const title = G.player.position === 1 ? 'YOU WIN — BAMBOO CHAMPION!' : 'FINISH — P' + G.player.position + ' OF ' + G.cars.length;
  ctx.fillText(title, VIEW_W / 2, y + 42);
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('POS   DRIVER        BEST LAP      TOTAL', VIEW_W / 2, y + 70);
  ctx.textAlign = 'left';
  rows.forEach((r, i) => {
    const ry = y + 100 + i * 34;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillStyle = r.name === 'YOU' ? '#7ee787' : PALETTE.hudText;
    ctx.fillText('P' + r.pos, x + 24, ry);
    ctx.fillText(r.name, x + 90, ry);
    ctx.fillText(r.best, x + 250, ry);
    ctx.fillText(r.total, x + 400, ry);
  });
  ctx.textAlign = 'center';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('Press R to race again', VIEW_W / 2, y + h - 16);
}
