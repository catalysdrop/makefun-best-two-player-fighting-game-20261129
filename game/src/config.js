// Ember & Gale — Rooftop Rumble: tuning, palette and move data.
// One job: every number the fight runs on, in one place.

export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 452;
export const STAGE = { left: 46, right: 914 };
export const ROUND_TIME_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const STEP = 1 / 60;
export const GRAVITY = 0.55;
export const WALK_PUSH = 26; // minimum gap between the two fighters

export const PALETTE = {
  skyTop: '#1b1440',
  skyMid: '#3b2360',
  skyLow: '#7a3b5e',
  moon: '#ffe9b0',
  buildingFar: '#241a44',
  buildingNear: '#171029',
  windowLit: '#ffd97a',
  roof: '#2c2140',
  roofEdge: '#4a3566',
  stringLight: '#ffcf6e',
  floor: '#3a2c52',
  floorLine: '#54437a',
  p1: '#ff5a3c', // Ember — crimson fire
  p1Dark: '#a12718',
  p1Trim: '#ffc46b',
  p2: '#2fd4c4', // Gale — teal wind
  p2Dark: '#0e6f66',
  p2Trim: '#b8fff4',
  healthFull: '#7ee787',
  healthLow: '#ff6b5e',
  healthBack: '#241a33',
  spark: '#ffe066',
  sparkHot: '#ff9a3c',
  text: '#f5efe0',
  textDim: '#c9b8d8',
};

// A move: frames of startup / active / recovery, reach from the fighter's
// centre, damage, knockback, hitstun and hitstop, in 60 fps frames.
export const MOVES = {
  punch: { startup: 4, active: 3, recovery: 7, range: 64, damage: 6, knockback: 3, hitstun: 12, hitstop: 3 },
  kick: { startup: 8, active: 4, recovery: 12, range: 90, damage: 10, knockback: 6, hitstun: 16, hitstop: 4 },
  // Ember's special: a fireball that travels across the stage.
  fireball: { startup: 12, active: 2, recovery: 16, range: 70, damage: 8, knockback: 5, hitstun: 15, hitstop: 4, cooldown: 150, speed: 7 },
  // Gale's special: a lunging whirlwind slash that carries him forward.
  whirlwind: { startup: 10, active: 8, recovery: 18, range: 112, damage: 12, knockback: 8, hitstun: 18, hitstop: 5, cooldown: 150, lunge: 7 },
};

export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'the rooftop flame',
    color: PALETTE.p1,
    dark: PALETTE.p1Dark,
    trim: PALETTE.p1Trim,
    walkSpeed: 2.9,
    jumpSpeed: 11.4,
    special: 'fireball',
    specialName: 'Fireball',
    height: 96,
    width: 44,
  },
  gale: {
    id: 'gale',
    name: 'GALE',
    title: 'the night wind',
    color: PALETTE.p2,
    dark: PALETTE.p2Dark,
    trim: PALETTE.p2Trim,
    walkSpeed: 2.4,
    jumpSpeed: 11.0,
    special: 'whirlwind',
    specialName: 'Whirlwind',
    height: 102,
    width: 46,
  },
};

// Keyboard map. P1 on the left half of the keyboard, P2 on the right.
export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', punch: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', punch: 'Comma', kick: 'Period', special: 'Slash' },
};
