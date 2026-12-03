// Bamboo Forest Drift — shared constants, palette, roster and track shape.
// One job: every number the rest of the game agrees on lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2800;
export const WORLD_H = 1800;
export const TOTAL_LAPS = 3;
export const TRACK_WIDTH = 124;
export const CAR_COUNT = 8;

// Canvas pixels per second at full tilt, and what the speedo shows for it.
export const TOP_SPEED_PX = 560;
export const KMH_PER_PX = 0.42;

// The loop, clockwise, starting on the east straight and heading south.
// West side holds the tight bamboo S-curves, north side the hairpin,
// east and south are the fast straights where the slipstream matters.
export const TRACK_POINTS = [
  [2150, 420],
  [2380, 760],
  [2400, 1150],
  [2200, 1480],
  [1750, 1620],
  [1300, 1580],
  [950, 1450],
  [620, 1500],
  [450, 1200],
  [620, 950],
  [430, 650],
  [650, 380],
  [1100, 300],
  [1500, 280],
  [1850, 330],
];

// The eight-car field. Index 0 is the player: a white-green drift coupe.
// Every rival has its own body colour and silhouette so the pack reads
// at a glance, even shrunk to a contact sheet.
export const ROSTER = [
  { name: 'YOU', body: '#f2f5ef', trim: '#1f9d55', glass: '#123a2a', top: 1.0, accel: 1.0, grip: 1.0 },
  { name: 'AKIRA', body: '#e5484d', trim: '#7a1010', glass: '#1c2733', top: 0.985, accel: 0.99, grip: 1.0 },
  { name: 'MEI', body: '#3b82f6', trim: '#123a6b', glass: '#101c2e', top: 0.975, accel: 1.0, grip: 0.99 },
  { name: 'KENJI', body: '#f5c542', trim: '#8a5a00', glass: '#20242a', top: 0.99, accel: 0.985, grip: 1.01 },
  { name: 'SORA', body: '#f97316', trim: '#7a2d05', glass: '#1c2733', top: 0.97, accel: 1.01, grip: 0.99 },
  { name: 'HANA', body: '#8b5cf6', trim: '#3b1d7a', glass: '#141a26', top: 0.98, accel: 0.99, grip: 1.0 },
  { name: 'YUKI', body: '#ec4899', trim: '#6b1040', glass: '#1c2733', top: 0.965, accel: 1.0, grip: 1.01 },
  { name: 'REN', body: '#22d3ee', trim: '#0a5563', glass: '#10202a', top: 0.975, accel: 0.985, grip: 1.0 },
];

// Bamboo green, lantern red and warm asphalt: the forest palette.
export const PALETTE = {
  floorDeep: '#17351f',
  floor: '#1e4a28',
  floorLight: '#276031',
  floorPatch: '#2c6b38',
  asphalt: '#3a3f46',
  asphaltLight: '#454b54',
  edgeLine: '#e8e6da',
  curbRed: '#d43d2a',
  curbWhite: '#f2efe4',
  bamboo: '#4f9e4a',
  bambooDark: '#2f6b2e',
  bambooLight: '#7cc46a',
  bambooTrunk: '#c9a86a',
  lanternRed: '#e23b2e',
  lanternGlow: 'rgba(255, 90, 60, 0.35)',
  leafGreen: '#8fce6e',
  leafYellow: '#e8d44d',
  smoke: 'rgba(235, 235, 225, 0.55)',
  hudPanel: 'rgba(10, 18, 12, 0.78)',
  hudLine: 'rgba(255, 255, 255, 0.16)',
  hudText: '#f4f6ef',
  hudDim: '#b9c4ae',
  hudAccent: '#7ee787',
  hudWarn: '#ffb454',
};

// Arcade handling numbers, shared by the player and the AI.
export const PHYS = {
  engineAccel: 430,
  brakeDecel: 760,
  reverseAccel: 300,
  maxReverse: 130,
  drag: 0.35,
  rollingDrag: 28,
  steerRate: 2.9,
  steerAtSpeed: 1.35,
  gripNormal: 7.5,
  gripDrift: 1.5,
  gripOffTrack: 4.2,
  offTrackMax: 250,
  driftMinSpeed: 210,
  driftKeep: 0.995,
};

// Deterministic random stream (mulberry32) so every screenshot setup
// and every world decoration lands the same way for the same seed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function formatLapTime(ms) {
  if (ms == null || !Number.isFinite(ms)) return '--:--.--';
  const total = Math.max(0, ms);
  const m = Math.floor(total / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const cc = Math.floor((total % 1000) / 10);
  return m + ':' + String(s).padStart(2, '0') + '.' + String(cc).padStart(2, '0');
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
