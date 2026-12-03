// Bamboo Forest Drift — track geometry.
// A closed Catmull-Rom loop through the control points, sampled densely
// so the race logic, the AI and the renderer all agree on one centreline.

import { clamp } from './config.js';

const SAMPLES_PER_SEGMENT = 26;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    2 * p1 +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

export function buildTrack(points, width) {
  const n = points.length;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s++) {
      const t = s / SAMPLES_PER_SEGMENT;
      raw.push({
        x: catmullRom(p0[0], p1[0], p2[0], p3[0], t),
        y: catmullRom(p0[1], p1[1], p2[1], p3[1], t),
      });
    }
  }
  // Cumulative distance along the loop, then tangent angle and curvature.
  let length = 0;
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i];
    const b = raw[(i + 1) % raw.length];
    a.dist = length;
    length += Math.hypot(b.x - a.x, b.y - a.y);
  }
  const samples = raw.map((p, i) => {
    const prev = raw[(i - 1 + raw.length) % raw.length];
    const next = raw[(i + 1) % raw.length];
    const angle = Math.atan2(next.y - prev.y, next.x - prev.x);
    const prevAngle = Math.atan2(p.y - prev.y, p.x - prev.x);
    const nextAngle = Math.atan2(next.y - p.y, next.x - p.x);
    let turn = nextAngle - prevAngle;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    const seg = Math.max(1, Math.hypot(next.x - p.x, next.y - p.y));
    return { x: p.x, y: p.y, dist: p.dist, angle, curv: turn / seg };
  });
  return { samples, length, width, points };
}

// Point on the centreline at a distance along the loop (wraps).
export function pointAtDistance(track, dist) {
  const d = ((dist % track.length) + track.length) % track.length;
  const s = track.samples;
  let lo = 0;
  let hi = s.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (s[mid].dist <= d) lo = mid; else hi = mid - 1;
  }
  const a = s[lo];
  const b = s[(lo + 1) % s.length];
  const span = (b.dist - a.dist + track.length) % track.length || 1;
  const t = clamp((d - a.dist) / span, 0, 1);
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    angle: a.angle,
    curv: a.curv,
    index: lo,
    dist: d,
  };
}

// Nearest centreline sample to a point. A hint index (the car's last
// sample) keeps the search local; a wide miss falls back to a full scan.
export function nearestOnTrack(track, x, y, hint) {
  const s = track.samples;
  const count = s.length;
  let best = -1;
  let bestD2 = Infinity;
  const scan = (from, to) => {
    for (let k = from; k < to; k++) {
      const i = ((k % count) + count) % count;
      const dx = s[i].x - x;
      const dy = s[i].y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) { bestD2 = d2; best = i; }
    }
  };
  if (Number.isFinite(hint)) {
    scan(hint - 70, hint + 70);
    if (bestD2 > 220 * 220) { bestD2 = Infinity; scan(0, count); }
  } else {
    scan(0, count);
  }
  const p = s[best];
  const nx = Math.cos(p.angle);
  const ny = Math.sin(p.angle);
  const along = (x - p.x) * nx + (y - p.y) * ny;
  const lateral = (x - p.x) * -ny + (y - p.y) * nx;
  return { index: best, dist: p.dist + along, lateral, point: p, gap: Math.sqrt(bestD2) };
}

// Sharpest |curvature| in the stretch ahead of a distance: the AI reads
// this to brake early, and the renderer reads it for the red curbs.
export function maxCurvatureAhead(track, dist, ahead) {
  const step = 18;
  let worst = 0;
  for (let d = 0; d <= ahead; d += step) {
    const c = Math.abs(pointAtDistance(track, dist + d).curv);
    if (c > worst) worst = c;
  }
  return worst;
}

// Signed lateral offset of a point from the centreline, in pixels.
// Negative is left of the driving direction, positive is right.
export function lateralAt(track, x, y, hint) {
  return nearestOnTrack(track, x, y, hint).lateral;
}
