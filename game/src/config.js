// NEON STRIKERS — central tuning: pitch geometry, colours, speeds, match rules.
// One file holds every magic number so the rest of the game reads as intent.

export const VIEW = { width: 1280, height: 720 };

// The pitch sits between the stands. Goals open on the left and right edges.
export const PITCH = {
  left: 90,
  top: 108,
  right: 1190,
  bottom: 668,
};
PITCH.width = PITCH.right - PITCH.left;
PITCH.height = PITCH.bottom - PITCH.top;
PITCH.centerX = (PITCH.left + PITCH.right) / 2;
PITCH.centerY = (PITCH.top + PITCH.bottom) / 2;

// Goal mouth: a vertical opening on each short edge, with a shallow net box behind it.
export const GOAL = { mouthTop: 318, mouthBottom: 458, depth: 30 };
GOAL.centerY = (GOAL.mouthTop + GOAL.mouthBottom) / 2;
GOAL.mouthHeight = GOAL.mouthBottom - GOAL.mouthTop;

export const MATCH = {
  durationSeconds: 120, // a two-minute match
  goalCelebrationSeconds: 2.6,
  kickoffPauseSeconds: 0.9,
  powerChargeToFullSeconds: 2.2, // seconds of dribbling to a full power shot
  powerShotMinCharge: 55, // charge needed before a shot becomes a super shot
};

export const PLAYER = {
  radius: 17,
  walkSpeed: 235,
  sprintSpeed: 325,
  dribbleSpeed: 215,
  accel: 2600,
  staminaMax: 100,
  sprintDrainPerSecond: 34,
  staminaRegenPerSecond: 22,
  tackleCooldownSeconds: 0.9,
  passCooldownSeconds: 0.45,
};

export const BALL = {
  radius: 9,
  frictionPerSecond: 0.55, // velocity kept per second while rolling
  dribbleOffset: 24, // how far ahead of the carrier's feet the ball sits
  passSpeed: 620,
  shotSpeed: 540,
  superShotSpeed: 980,
  shotLift: 150, // starting upward (z) speed of a normal shot
  superShotLift: 230,
  gravity: 520, // pulls the ball's height back to the grass
};

export const TEAMS = {
  magenta: {
    name: 'NEON',
    short: 'NEO',
    kit: '#ff2e88',
    kitDark: '#a3134f',
    trim: '#ffd166',
    attacksRight: true,
  },
  cyan: {
    name: 'VOLT',
    short: 'VOL',
    kit: '#19d3ff',
    kitDark: '#0a6f8f',
    trim: '#e8feff',
    attacksRight: false,
  },
};

export const COLORS = {
  pitchGreen: '#1d9e4b',
  pitchStripe: '#1a8f43',
  pitchLine: '#eafbf0',
  nightSky: '#070b1e',
  standDark: '#0d1230',
  standSeatA: '#232c5c',
  standSeatB: '#2e3a7a',
  adBoard: '#101736',
  hudBar: '#0a0e24',
  hudText: '#f4f7ff',
  gold: '#ffd166',
  ballWhite: '#ffffff',
  ballPanel: '#101736',
  trailMagenta: 'rgba(255,46,136,0.85)',
  trailCyan: 'rgba(25,211,255,0.85)',
};

// Deterministic random numbers, so screenshot staging and replays are exact.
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
