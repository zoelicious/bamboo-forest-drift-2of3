// Bamboo Forest Drift — race state.
// Countdown, checkpoints, lap counting, positions and the finish table.
// A lap only counts after the car has passed the quarter, half and
// three-quarter marks, so cutting a corner can never steal a lap.

import { TOTAL_LAPS, formatLapTime } from './config.js';
import { nearestOnTrack } from './track.js';

export function createRace() {
  return {
    phase: 'title', // title | countdown | race | finished
    countdownMs: 0,
    countdownShown: '',
    raceMs: 0,
    message: '',
    messageMs: 0,
    finishOrder: 0,
    results: [],
    winner: null,
    paused: false,
  };
}

export function startCountdown(race) {
  race.phase = 'countdown';
  race.countdownMs = 3200;
  race.countdownShown = '3';
  race.raceMs = 0;
  race.results = [];
  race.finishOrder = 0;
  race.winner = null;
  race.message = '';
}

export function countdownLabel(race) {
  if (race.phase !== 'countdown') return '';
  const t = race.countdownMs;
  if (t > 2200) return '3';
  if (t > 1200) return '2';
  if (t > 200) return '1';
  return 'GO!';
}

// Refresh one car's progress along the loop and count its laps.
export function updateCarProgress(car, track, nowMs) {
  const near = nearestOnTrack(track, car.x, car.y, car.sampleHint);
  car.sampleHint = near.index;
  car.prevDist = car.dist;
  let d = near.dist;
  // Unwrap the distance across the start line so it never jumps back.
  if (car.prevDist > track.length * 0.75 && d < track.length * 0.25) d += track.length;
  if (car.prevDist < track.length * 0.25 && d > track.length * 0.75) d -= track.length;
  car.dist = d;
  const frac = ((d % track.length) + track.length) % track.length / track.length;
  if (frac > 0.22 && frac < 0.3) car.checkpoints |= 1;
  if (frac > 0.47 && frac < 0.55) car.checkpoints |= 2;
  if (frac > 0.72 && frac < 0.8) car.checkpoints |= 4;

  // Crossing the line with all three checkpoints banked: a lap.
  if (car.prevDist > track.length * 0.75 && d >= track.length && car.checkpoints === 7) {
    car.dist = d - track.length;
    car.prevDist = car.dist;
    const lapMs = nowMs - car.lapStartMs;
    car.lastLapMs = lapMs;
    if (car.bestLapMs == null || lapMs < car.bestLapMs) car.bestLapMs = lapMs;
    car.lap += 1;
    car.lapStartMs = nowMs;
    car.checkpoints = 0;
    return 'lap';
  }
  if (car.prevDist > track.length * 0.75 && d >= track.length) {
    // Crossed without the checkpoints: no lap, keep the distance sane.
    car.dist = d - track.length;
    car.prevDist = car.dist;
  }
  return null;
}

export function totalDistance(car, track) {
  return (car.lap - 1) * track.length + car.dist;
}

// Rank the field by total distance; finished cars keep their order.
export function rankField(cars, track) {
  const scored = cars.map((c) => ({
    car: c,
    score: c.finished ? 1e12 - c.finishOrder * 1e6 + totalDistance(c, track) : totalDistance(c, track),
  }));
  scored.sort((a, b) => b.score - a.score);
  scored.forEach((s, i) => { s.car.position = i + 1; });
  return scored.map((s) => s.car);
}

// One tick of race logic. Returns an event string for the HUD/audio:
// 'lap' | 'final-lap' | 'player-finish' | 'go' | null.
export function updateRace(race, cars, track, dt, nowMs) {
  if (race.phase === 'countdown') {
    race.countdownMs -= dt * 1000;
    const label = countdownLabel(race);
    if (label !== race.countdownShown) {
      race.countdownShown = label;
      if (label === 'GO!') {
        race.phase = 'race';
        race.raceMs = 0;
        for (const c of cars) c.lapStartMs = nowMs;
        return 'go';
      }
    }
    return null;
  }
  if (race.phase !== 'race') return null;
  race.raceMs += dt * 1000;

  let event = null;
  for (const car of cars) {
    const ev = updateCarProgress(car, track, nowMs);
    car.totalDist = totalDistance(car, track);
    car.totalMs = nowMs - (cars[0].lapStartMs || nowMs);
    if (ev === 'lap' && !car.finished) {
      if (car.lap > TOTAL_LAPS) {
        car.finished = true;
        car.finishMs = nowMs - (cars[0].lapStartMs || nowMs);
        race.finishOrder += 1;
        car.finishOrder = race.finishOrder;
        race.results.push(car);
        if (car.name === 'YOU') event = 'player-finish';
      } else if (car.name === 'YOU') {
        event = car.lap === TOTAL_LAPS ? 'final-lap' : 'lap';
        race.message = car.lap === TOTAL_LAPS ? 'FINAL LAP!' : 'LAP ' + car.lap;
        race.messageMs = 1800;
      }
    }
  }
  rankField(cars, track);
  if (race.messageMs > 0) race.messageMs -= dt * 1000;

  // The player finishing opens the results panel, but the race keeps
  // running behind it so the rivals fill in their own times. Only
  // once the whole field is home does the phase itself finish.
  const player = cars[0];
  if (player.finished) {
    race.winner = race.results[0] || null;
    if (race.results.length >= cars.length) race.phase = 'finished';
  }
  return event;
}

export function resultsRows(cars) {
  const rows = cars.slice().sort((a, b) => {
    const fa = a.finished ? a.finishOrder : 99;
    const fb = b.finished ? b.finishOrder : 99;
    if (fa !== fb) return fa - fb;
    return b.totalDist - a.totalDist;
  });
  return rows.map((c) => ({
    pos: c.position,
    name: c.name,
    best: formatLapTime(c.bestLapMs),
    total: c.finished ? formatLapTime(c.finishMs) : '—',
    finished: c.finished,
  }));
}
