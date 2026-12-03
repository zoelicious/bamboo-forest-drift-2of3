// Bamboo Forest Drift — car movement.
// One arcade integrator shared by the player and the AI: forward drive
// plus a lateral velocity that only strong grip bleeds away, so holding
// the drift key lets the tail step out instead of snapping back.

import { PHYS, TOP_SPEED_PX, clamp, wrapAngle } from './config.js';
import { nearestOnTrack } from './track.js';

export function createCar(entry, x, y, angle) {
  return {
    name: entry.name,
    body: entry.body,
    trim: entry.trim,
    glass: entry.glass,
    topFactor: entry.top,
    accelFactor: entry.accel,
    gripFactor: entry.grip,
    x, y, angle,
    vx: 0, vy: 0,
    speed: 0,
    steer: 0,
    drifting: false,
    driftTime: 0,
    driftScore: 0,
    offTrack: false,
    smokeTimer: 0,
    // Race bookkeeping, filled in by race.js.
    sampleHint: 0,
    dist: 0,
    prevDist: 0,
    lap: 1,
    lapStartMs: 0,
    lastLapMs: null,
    bestLapMs: null,
    totalMs: 0,
    finished: false,
    finishMs: null,
    finishOrder: 0,
    checkpoints: 0,
    position: 0,
    gridSlot: 0,
  };
}

export function forwardSpeed(car) {
  return car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle);
}

export function lateralSpeed(car) {
  return -car.vx * Math.sin(car.angle) + car.vy * Math.cos(car.angle);
}

// steer: -1..1, throttle: 0..1, brake: 0..1, wantDrift: boolean.
export function integrateCar(car, steer, throttle, brake, wantDrift, dt, track, posts) {
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const fwd = forwardSpeed(car);
  const top = TOP_SPEED_PX * car.topFactor;

  // Engine and brakes work along the nose.
  let accel = 0;
  if (throttle > 0) accel += PHYS.engineAccel * car.accelFactor * throttle;
  if (brake > 0) {
    accel -= (fwd > 12 ? PHYS.brakeDecel : PHYS.reverseAccel) * brake;
  }
  // Drag: rolling resistance plus air drag, opposing motion.
  const sp0 = Math.hypot(car.vx, car.vy);
  if (sp0 > 0.01) {
    const dec = Math.min(sp0, (PHYS.rollingDrag + PHYS.drag * sp0) * dt);
    car.vx -= (car.vx / sp0) * dec;
    car.vy -= (car.vy / sp0) * dec;
  }
  car.vx += fx * accel * dt;
  car.vy += fy * accel * dt;

  // Soft top speed: the engine stops pulling past it instead of a wall.
  const fwdAfter = forwardSpeed(car);
  if (fwdAfter > top) {
    const over = fwdAfter - top;
    car.vx -= fx * over * Math.min(1, 3.2 * dt);
    car.vy -= fy * over * Math.min(1, 3.2 * dt);
  }
  if (fwdAfter < -PHYS.maxReverse) {
    const over = -PHYS.maxReverse - fwdAfter;
    car.vx += fx * over * Math.min(1, 3.2 * dt);
    car.vy += fy * over * Math.min(1, 3.2 * dt);
  }

  // Steering bites harder the slower the car goes, and fades near top
  // speed so the straights stay stable.
  const speedRatio = clamp(Math.abs(fwdAfter) / top, 0, 1);
  const steerAuthority = PHYS.steerRate - (PHYS.steerRate - PHYS.steerAtSpeed) * speedRatio;
  const turn = steer * steerAuthority * clamp(Math.abs(fwdAfter) / 90, 0, 1) * (fwdAfter < 0 ? -1 : 1);
  car.angle = wrapAngle(car.angle + turn * dt);
  car.steer = steer;

  // Drift: with the key held (or a hard flick at speed) the rear grip
  // collapses, the tail slides, and speed is kept, not killed.
  const speedAbs = Math.abs(fwdAfter);
  const flick = Math.abs(steer) > 0.92 && speedAbs > 330;
  const want = wantDrift && speedAbs > PHYS.driftMinSpeed;
  car.drifting = (want || (car.drifting && flick)) && speedAbs > 150;
  if (car.drifting) {
    car.driftTime += dt;
    car.driftScore += dt;
  } else {
    car.driftTime = 0;
  }

  // Split velocity into forward / lateral and bleed the lateral part.
  // Normal grip kills it fast; drifting, off-track and grass let it live.
  const near = nearestOnTrack(track, car.x, car.y, car.sampleHint);
  car.sampleHint = near.index;
  const half = track.width / 2;
  car.offTrack = Math.abs(near.lateral) > half + 4;
  let grip = PHYS.gripNormal * car.gripFactor;
  if (car.drifting) grip = PHYS.gripDrift;
  if (car.offTrack) grip = Math.min(grip, PHYS.gripOffTrack);
  const nfx = Math.cos(car.angle);
  const nfy = Math.sin(car.angle);
  const nf = car.vx * nfx + car.vy * nfy;
  const nl = -car.vx * nfy + car.vy * nfx;
  const keep = Math.exp(-grip * dt);
  const nl2 = nl * keep;
  car.vx = nfx * nf - nfy * nl2;
  car.vy = nfy * nf + nfx * nl2;

  // Roll the car forward, then keep it inside the world.
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  if (car.x < 30) { car.x = 30; car.vx = Math.abs(car.vx) * 0.4; }
  if (car.x > 2770) { car.x = 2770; car.vx = -Math.abs(car.vx) * 0.4; }
  if (car.y < 30) { car.y = 30; car.vy = Math.abs(car.vy) * 0.4; }
  if (car.y > 1770) { car.y = 1770; car.vy = -Math.abs(car.vy) * 0.4; }

  // Off the asphalt the car bogs down: a soft cap instead of a wall.
  if (car.offTrack) {
    const sp = Math.hypot(car.vx, car.vy);
    if (sp > PHYS.offTrackMax) {
      const k = PHYS.offTrackMax / sp;
      car.vx *= k;
      car.vy *= k;
    }
  }

  // Bamboo posts stand just off the track edge. Clipping one shoves the
  // car back onto the road and halves its speed — no full stop, no spin.
  if (posts) {
    for (let i = 0; i < posts.length; i++) {
      const p = posts[i];
      const dx = car.x - p.x;
      const dy = car.y - p.y;
      const d2 = dx * dx + dy * dy;
      const rr = p.r + 15;
      if (d2 < rr * rr && d2 > 0.01) {
        const d = Math.sqrt(d2);
        const push = rr - d;
        car.x += (dx / d) * push;
        car.y += (dy / d) * push;
        car.vx *= 0.5;
        car.vy *= 0.5;
        car.bumped = true;
      }
    }
  }

  // Smoke while the tail is out, throttled so the trail stays readable.
  car.smokeTimer -= dt;
  if (car.drifting && car.smokeTimer <= 0) {
    car.smokeTimer = 0.045;
    car.wantSmoke = true;
  } else {
    car.wantSmoke = false;
  }

  car.speed = Math.hypot(car.vx, car.vy);
  return near;
}

// Player step: translate the keyboard into steer / throttle / brake.
export function stepPlayerCar(car, input, dt, track, posts) {
  const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  const throttle = input.up ? 1 : 0;
  const brake = input.down ? 1 : 0;
  const drift = !!input.drift;
  return integrateCar(car, steer, throttle, brake, drift, dt, track, posts);
}
