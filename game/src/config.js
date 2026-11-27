// Gobble Run — shared constants, tuning and the seeded random source.
// One job: every number the rest of the game agrees on lives here, so tuning
// the feel means editing this file and nowhere else.

export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 452;
export const STEP = 1 / 60;

// How many world pixels make one metre of the distance counter.
export const PX_PER_METRE = 45;

// The turkey never moves on screen; the world scrolls past it.
export const TURKEY_X = 170;

// Distance (metres) where each stage begins. The kitchen ends the run.
export const ESCAPE_DISTANCE = 1200;

export const STAGES = [
  {
    id: 'farmyard',
    name: 'THE FARMYARD',
    start: 0,
    baseSpeed: 255,
    banner: 'THE FARMYARD — run, bird, run!',
    skyTop: '#f7b267',
    skyMid: '#f4845f',
    skyBot: '#e76f51',
    ground: '#8a5a2b',
    groundTop: '#c98f4e',
  },
  {
    id: 'barn',
    name: 'THE BARN',
    start: 400,
    baseSpeed: 315,
    banner: 'THE BARN — he knows your hiding spots!',
    skyTop: '#3d2b1f',
    skyMid: '#5a3a24',
    skyBot: '#7a4a26',
    ground: '#6b4423',
    groundTop: '#9c6b3f',
  },
  {
    id: 'kitchen',
    name: 'THE KITCHEN',
    start: 900,
    baseSpeed: 375,
    banner: 'THE KITCHEN — the oven is lit!',
    skyTop: '#2e3440',
    skyMid: '#4a3f35',
    skyBot: '#6d4c41',
    ground: '#4e342e',
    groundTop: '#8d6e63',
  },
];

export const TURKEY = {
  width: 46,
  height: 52,
  jumpSpeed: 900,
  flapSpeed: 760,
  gravity: 2600,
  // Extra flaps allowed while airborne (the second one is the "flap").
  maxAirFlaps: 1,
};

export const FARMER = {
  // Screen gap (px) behind the turkey when a run starts.
  startGap: 270,
  // Gap below which the farmer lunges and catches the turkey.
  catchGap: 30,
  // Gap above which the turkey is safe and the farmer falls back a little.
  safeGap: 330,
  // How fast the farmer closes when the turkey dawdles or stumbles.
  chaseGain: 46,
  // Gap the farmer is reset to after catching the turkey once.
  resetGap: 320,
  // Seconds the turkey cannot be caught again after a catch.
  invulnerableSeconds: 2.5,
};

export const SCORE = {
  corn: 10,
  feed: 25,
  goldenFeather: 50,
  // Points per metre run, on top of pickups.
  perMetre: 0.2,
  stageBonus: 150,
};

export const LIVES = 3;

// A deterministic random source, so the screenshot scenes always play the
// same way for the same seed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Clamp a number into [lo, hi].
export function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}

// True when two axis-aligned boxes overlap.
export function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
