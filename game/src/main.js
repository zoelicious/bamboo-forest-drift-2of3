// Bamboo Forest Drift — game loop and wiring.
// Builds the world, owns the state machine (title → countdown →
// race → results), and steps physics, AI, race, particles and sound
// in that order every frame. Screenshot mode freezes the simulation
// and renders one composed state instead.

import { VIEW_W, VIEW_H, ROSTER, TRACK_POINTS, TRACK_WIDTH, KMH_PER_PX } from './config.js';
import { buildTrack } from './track.js';
import { createCar, stepPlayerCar } from './physics.js';
import { gridSpot, updateRival, updateAutopilot } from './opponents.js';
import { createRace, startCountdown, updateRace } from './race.js';
import { createInput, pressed, anyKey } from './input.js';
import { createAudio } from './audio.js';
import { createParticles, spawnSmoke, updateParticles } from './particles.js';
import { buildScenery, cameraFor, drawWorld } from './render.js';
import { drawHUD } from './hud.js';
import { readShotParams, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = readShotParams();
const seed = params.seed || 371;

const G = {
  time: 0,
  track: buildTrack(TRACK_POINTS, TRACK_WIDTH),
  cars: [],
  player: null,
  race: createRace(),
  input: createInput(),
  audio: createAudio(),
  particles: createParticles(seed),
  scenery: null,
  camera: { x: 1400, y: 900, zoom: 0.42 },
  cameraMode: 'follow',
  shotFrozen: false,
  statusEl: document.getElementById('status'),
};

G.scenery = buildScenery(G.track, seed);

function resetField() {
  G.cars = ROSTER.map((entry, i) => {
    const spot = gridSpot(G.track, i);
    const car = createCar(entry, spot.x, spot.y, spot.angle);
    car.gridSlot = i;
    car.sampleHint = 0;
    car.dist = 0;
    car.prevDist = 0;
    car.totalDist = -i * 12;
    return car;
  });
  G.player = G.cars[0];
  G.race = createRace();
  G.particles.smoke.length = 0;
}

resetField();

function setStatus(text) {
  if (G.statusEl) G.statusEl.textContent = text;
}

function step(dt) {
  const race = G.race;
  const player = G.player;
  const nowMs = Math.round(G.time * 1000);

  // Menu keys work in every phase.
  if (pressed(G.input, 'mute')) G.audio.setMuted(!G.audio.muted);
  if (pressed(G.input, 'restart') && race.phase !== 'title') {
    resetField();
    startCountdown(G.race);
    return;
  }
  if (pressed(G.input, 'pause') && (race.phase === 'race' || race.phase === 'countdown')) {
    race.paused = !race.paused;
  }
  if (race.paused) return;

  if (race.phase === 'title') {
    if (pressed(G.input, 'enter') || anyKey(G.input)) {
      G.audio.unlock();
      startCountdown(race);
    }
    // The title screen still shows the forest breathing behind it.
    updateParticles(G.particles, dt, G.time);
    G.camera = cameraFor('overview', player, G.track);
    return;
  }

  // Countdown: cars hold the grid, the engine revs, beeps mark the
  // numbers. The race clock only runs after GO.
  const event = updateRace(race, G.cars, G.track, dt, nowMs);
  if (race.phase === 'countdown' && race.countdownShown !== G._lastCount) {
    G._lastCount = race.countdownShown;
    G.audio.countBeep(race.countdownShown);
  }

  const racing = race.phase === 'race' || race.phase === 'finished';
  if (racing) {
    if (race.phase === 'race' && !player.finished) {
      stepPlayerCar(player, G.input, dt, G.track, G.scenery.posts);
      if (player.wantSmoke) {
        const bx = player.x - Math.cos(player.angle) * 20;
        const by = player.y - Math.sin(player.angle) * 20;
        spawnSmoke(G.particles, bx, by, -player.vx, -player.vy);
      }
    } else if (player.finished) {
      // After the line the player coasts on autopilot.
      updateAutopilot(player, G.cars, dt, G.track, G.scenery.posts);
    }
    for (let i = 1; i < G.cars.length; i++) {
      const rival = G.cars[i];
      updateRival(rival, G.cars, player, dt, G.track, G.scenery.posts);
      if (rival.wantSmoke) {
        const bx = rival.x - Math.cos(rival.angle) * 20;
        const by = rival.y - Math.sin(rival.angle) * 20;
        spawnSmoke(G.particles, bx, by, -rival.vx, -rival.vy);
      }
    }
    if (event === 'player-finish') G.audio.fanfare();
  }

  updateParticles(G.particles, dt, G.time);
  G.audio.setEngine(
    Math.min(1, player.speed / 560),
    player.drifting,
    racing,
  );

  // Camera follows the player with a look-ahead, unless a shot set
  // its own framing.
  if (!G.shotCamera) G.camera = cameraFor('follow', player, G.track);

  setStatus(
    'Bamboo Forest Drift. Lap ' + player.lap + ' of 3. Position ' +
    player.position + ' of 8. Speed ' + Math.round(player.speed * KMH_PER_PX) + ' km/h.',
  );
}

function frame(now) {
  requestAnimationFrame(frame);
  const t = now / 1000;
  let dt = Math.min(0.05, t - (G._lastT || t));
  G._lastT = t;
  if (dt < 0) dt = 0;
  G.time += dt;
  if (!G.shotFrozen) step(dt);
  drawWorld(ctx, G);
  drawHUD(ctx, G);
}

// Screenshot setups run before the first frame: a real race state,
// frozen, so the capture is exactly the composed moment.
if (params.shot) {
  G.shotCamera = applyShot(G, params.shot);
  if (G.shotCamera) {
    // The shot chose its camera; the loop must not move it.
    G.shotFrozen = true;
  }
}

requestAnimationFrame(frame);
