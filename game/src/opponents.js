// Bamboo Forest Drift — rival AI.
// Each rival chases a point ahead on the racing line, brakes early for
// the corners it can see coming, and rubber-bands gently so lap 3 is
// still a fight instead of a procession.

import { TOP_SPEED_PX, clamp, wrapAngle } from './config.js';
import { pointAtDistance, maxCurvatureAhead } from './track.js';
import { integrateCar } from './physics.js';

// Grid: two columns, staggered, player at the back of the front row
// so the opening straight is a proper fight, not a parade.
export function gridSpot(track, slot) {
  const row = Math.floor(slot / 2);
  const col = slot % 2;
  const back = 26 + row * 46;
  const side = col === 0 ? -30 : 30;
  const start = pointAtDistance(track, -back);
  const nx = -Math.sin(start.angle);
  const ny = Math.cos(start.angle);
  return {
    x: start.x + nx * side,
    y: start.y + ny * side,
    angle: start.angle,
  };
}

// Corner speed from curvature: a hairpin (tight radius) is slow,
// a sweeper stays quick. v = sqrt(a_lat / |curv|), clamped.
export function cornerSpeed(curv) {
  const a = Math.abs(curv);
  if (a < 0.0004) return TOP_SPEED_PX;
  return clamp(Math.sqrt(165 / a), 150, TOP_SPEED_PX);
}

export function updateRival(car, rivals, player, dt, track, posts) {
  // Where am I, and where should the nose point next?
  const look = 95 + car.speed * 0.38;
  const target = pointAtDistance(track, car.dist + look);
  // A gentle racing line: hug the inside of the corner ahead.
  const aheadCurv = pointAtDistance(track, car.dist + 170).curv;
  const lineOffset = clamp(-aheadCurv * 2600, -34, 34);
  const tx = target.x + -Math.sin(target.angle) * lineOffset;
  const ty = target.y + Math.cos(target.angle) * lineOffset;
  const wantAngle = Math.atan2(ty - car.y, tx - car.x);
  let steer = clamp(wrapAngle(wantAngle - car.angle) * 2.4, -1, 1);
  if (Math.abs(wrapAngle(wantAngle - car.angle)) > 1.9) steer = Math.sign(steer);

  // Brake early: the sharpest corner inside the braking distance sets
  // the target speed, not the corner under the nose.
  const brakeLook = 150 + car.speed * 0.75;
  const worst = maxCurvatureAhead(track, car.dist, brakeLook);
  let targetSpeed = cornerSpeed(worst);
  // Ease back in once the corner is behind the nose.
  const now = Math.abs(pointAtDistance(track, car.dist + 60).curv);
  targetSpeed = Math.max(targetSpeed, cornerSpeed(now) * 0.9);

  // Rubber-band: a rival far behind the player finds a little extra,
  // one far ahead lifts a little, so the pack never strings out.
  const gap = player.totalDist - car.totalDist;
  if (gap > 500) targetSpeed *= 1.07;
  else if (gap < -500) targetSpeed *= 0.94;
  targetSpeed = Math.min(targetSpeed, TOP_SPEED_PX * car.topFactor);

  // Throttle or brake toward the target speed, with a dead band so the
  // car does not saw at the pedal on the straights.
  let throttle = 0;
  let brake = 0;
  const fwd = car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle);
  if (fwd < targetSpeed - 14) throttle = 1;
  else if (fwd > targetSpeed + 14) brake = 0.85;
  else throttle = 0.25;

  // A rival that is about to punt the car ahead lifts instead of
  // ramming it: the pack stays a race, not a demolition derby.
  for (let i = 0; i < rivals.length; i++) {
    const o = rivals[i];
    if (o === car) continue;
    const dx = o.x - car.x;
    const dy = o.y - car.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < 62 * 62) {
      const ahead = dx * Math.cos(car.angle) + dy * Math.sin(car.angle);
      if (ahead > 0 && fwd > 60) { throttle = 0.15; brake = 0.35; }
      // Nudge sideways instead of overlapping the car ahead.
      const side = -dx * Math.sin(car.angle) + dy * Math.cos(car.angle);
      steer = clamp(steer + (side > 0 ? -0.3 : 0.3), -1, 1);
    }
  }

  // Rivals drift the S-curves like the player: a hard flick at speed.
  const wantDrift = Math.abs(steer) > 0.9 && car.speed > 330 && Math.abs(aheadCurv) > 0.0016;
  return integrateCar(car, steer, throttle, brake, wantDrift, dt, track, posts);
}

// The player's car on autopilot, used by the cover and action shots so
// the scene is alive without a hand on the keyboard.
export function updateAutopilot(car, rivals, dt, track, posts) {
  const ghost = { totalDist: car.totalDist + 900, dist: car.dist };
  return updateRival(car, rivals, ghost, dt, track, posts);
}
