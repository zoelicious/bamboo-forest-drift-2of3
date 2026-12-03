// Bamboo Forest Drift — screenshot setups.
// ?shot=cover|start|action|finish composes one real race state, then
// freezes the simulation so the screenshot is exactly that state.
// Nothing here draws anything the game cannot draw while racing.

import { ROSTER, TOTAL_LAPS, formatLapTime } from './config.js';
import { pointAtDistance } from './track.js';
import { gridSpot } from './opponents.js';
import { createCar } from './physics.js';
import { startCountdown } from './race.js';

function placeOnTrack(G, car, dist, lateral) {
  const p = pointAtDistance(G.track, dist);
  const nx = -Math.sin(p.angle);
  const ny = Math.cos(p.angle);
  car.x = p.x + nx * lateral;
  car.y = p.y + ny * lateral;
  car.angle = p.angle;
  car.vx = Math.cos(p.angle) * 300;
  car.vy = Math.sin(p.angle) * 300;
  car.speed = 300;
  car.dist = dist;
  car.prevDist = dist;
  car.sampleHint = p.index;
  car.totalDist = (car.lap - 1) * G.track.length + dist;
}

function setLap(G, car, lap, bestMs) {
  car.lap = lap;
  car.bestLapMs = bestMs;
  car.lastLapMs = bestMs;
  car.lapStartMs = 0;
  car.checkpoints = 0;
  car.totalDist = (lap - 1) * G.track.length + car.dist;
}

export function readShotParams() {
  const q = new URLSearchParams(window.location.search);
  return { shot: q.get('shot') || '', seed: Number(q.get('seed') || 371) };
}

// The cover: lap 2, the pack spread through the bamboo S-curves, the
// whole loop framed so its shape reads in one glance.
function setupCover(G) {
  const L = G.track.length;
  const spots = [
    [0.44, -18], [0.435, 26], [0.43, -34], [0.425, 8],
    [0.415, -24], [0.41, 30], [0.40, -8], [0.395, 18],
  ];
  G.cars.forEach((car, i) => {
    setLap(G, car, 2, 52100 + i * 1400);
    placeOnTrack(G, car, L * spots[i][0], spots[i][1]);
    car.drifting = i === 0;
  });
  G.race.phase = 'race';
  G.race.raceMs = 104000;
  G.cameraMode = 'overview';
  G.camera = { x: 1400, y: 900, zoom: 0.42 };
  G.shotFrozen = true;
}

// The start: all eight cars on the grid under the countdown "3",
// the east straight and the lanterns behind them.
function setupStart(G) {
  G.cars.forEach((car, i) => {
    const s = gridSpot(G.track, i);
    car.x = s.x;
    car.y = s.y;
    car.angle = s.angle;
    car.vx = 0;
    car.vy = 0;
    car.speed = 0;
    car.lap = 1;
    car.dist = 0;
    car.prevDist = 0;
    car.sampleHint = 0;
    car.totalDist = -i * 12;
    car.bestLapMs = null;
    car.lastLapMs = null;
  });
  startCountdown(G.race);
  G.race.countdownMs = 3100;
  G.race.countdownShown = '3';
  G.cameraMode = 'close';
  const g = gridSpot(G.track, 0);
  G.camera = { x: g.x + 60, y: g.y - 40, zoom: 0.62 };
  G.shotFrozen = true;
}

// The action shot: the player drifting through the bamboo S-curves
// on lap 3, smoke out, two rivals tight on either side.
function setupAction(G) {
  const L = G.track.length;
  const spots = [
    [0.545, -14], [0.541, 30], [0.549, 34], [0.536, -32],
    [0.530, 10], [0.525, -26], [0.520, 28], [0.514, -6],
  ];
  G.cars.forEach((car, i) => {
    setLap(G, car, 3, 49800 + i * 1600);
    placeOnTrack(G, car, L * spots[i][0], spots[i][1]);
    car.drifting = i === 0;
    car.driftTime = 0.8;
  });
  // A fresh smoke trail behind the player's rear wheels.
  for (let k = 0; k < 14; k++) {
    const back = 26 + k * 9;
    const p = pointAtDistance(G.track, L * 0.545 - back);
    G.particles.smoke.push({
      x: p.x + (k % 3 - 1) * 10, y: p.y + (k % 2 ? 14 : -14),
      vx: -20, vy: -8, life: 0.85 - k * 0.03, maxLife: 0.9,
      size: 8 + k * 1.6,
    });
  }
  G.race.phase = 'race';
  G.race.raceMs = 151000;
  G.race.message = 'FINAL LAP!';
  G.race.messageMs = 1800;
  G.cameraMode = 'close';
  const p = G.player;
  G.camera = { x: p.x + 40, y: p.y, zoom: 0.66 };
  G.shotFrozen = true;
}

// The finish: the player a nose past the checkered line, the results
// table up, camera framed so the car sits left of the table.
function setupFinish(G) {
  const L = G.track.length;
  G.cars.forEach((car, i) => {
    setLap(G, car, 3, 51200 + i * 2100);
    placeOnTrack(G, car, L + 30 - i * 55, i % 2 ? 26 : -26);
    car.lastLapMs = 50100 + i * 1900;
    if (i === 0) {
      car.finished = true;
      car.finishMs = 152300;
      car.finishOrder = 1;
      car.position = 1;
      car.lap = TOTAL_LAPS + 1;
    } else {
      car.finished = i < 4;
      car.finishMs = i < 4 ? 152300 + i * 2400 : null;
      car.finishOrder = i < 4 ? i + 1 : 0;
      car.position = i + 1;
    }
  });
  G.race.phase = 'race';
  G.race.results = G.cars.filter((c) => c.finished).sort((a, b) => a.finishOrder - b.finishOrder);
  G.race.finishOrder = 4;
  G.race.winner = G.cars[0];
  G.cameraMode = 'close';
  const p = G.player;
  // Frame the car at the left third, clear of the centred table:
  // the camera sits east of the car so the road lands left on screen.
  G.camera = { x: p.x + 590, y: p.y + 30, zoom: 0.66 };
  G.shotFrozen = true;
}

export function applyShot(G, name) {
  if (name === 'cover') setupCover(G);
  else if (name === 'start') setupStart(G);
  else if (name === 'action') setupAction(G);
  else if (name === 'finish') setupFinish(G);
  else return false;
  // Rank the field once so the HUD positions are true.
  const sorted = G.cars.slice().sort((a, b) => b.totalDist - a.totalDist);
  sorted.forEach((c, i) => { c.position = i + 1; });
  return true;
}
