// Gobble Run — the entry point: loop, screens and wiring.
// One job: own the frame loop and the screen state machine (title -> play ->
// pause -> caught/escaped -> restart), translate input into the actions the
// world understands, and play the sounds the world's events ask for.
// With ?shot=start|play|kitchen|end in the URL it instead stages one fixed
// scene and draws a single frame, for screenshots.

import { STEP, VIEW_H, VIEW_W } from './config.js';
import {
  EVENT_CAUGHT, EVENT_FLAP, EVENT_GOLDEN, EVENT_HIDDEN, EVENT_JUMP,
  EVENT_OVER, EVENT_PICKUP, EVENT_SPOTTED, EVENT_STAGE, EVENT_STUMBLE,
  EVENT_WIN, World,
} from './world.js';
import { SoundBank } from './audio.js';
import {
  KEY_HIDE, KEY_JUMP, KEY_LEFT, KEY_MUTE, KEY_PAUSE, KEY_RESTART, KEY_RIGHT,
  Input,
} from './input.js';
import {
  SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN,
  buttonAt, render,
} from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') || 0);
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 1;

const world = new World(seed);
const input = new Input();
const sounds = new SoundBank();
input.attach(canvas);

let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(window.localStorage.getItem('gobble-run-best') || 0) || 0;
} catch {
  best = 0;
}
let accumulator = 0;
let lastTime = 0;
let clock = 0;

function saveBest() {
  const score = Math.floor(world.score);
  if (score > best) {
    best = score;
    try {
      window.localStorage.setItem('gobble-run-best', String(best));
    } catch {
      // Storage may be unavailable; the best score is a nicety, not a rule.
    }
  }
}

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function startRun() {
  world.reset(seed);
  screen = SCREEN_PLAY;
  sounds.ensure();
  sounds.gobble();
  announce('The run begins. Run from the farmer!');
}

function endRun(won) {
  saveBest();
  screen = won ? SCREEN_WIN : SCREEN_OVER;
  if (won) sounds.win();
  else sounds.caught();
  announce(won
    ? `Escaped! Final score ${Math.floor(world.score)}.`
    : `Caught! Final score ${Math.floor(world.score)}. Press R to run again.`);
}

// Fit the 960x540 view into the window, letterboxed, keeping the aspect.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
}

function toGameCoords(click) {
  // The click is already relative to the canvas element (input.js subtracts
  // the bounding rect); only the CSS-to-game scale is left to apply.
  const rect = canvas.getBoundingClientRect();
  return {
    x: click.x / (rect.width / VIEW_W),
    y: click.y / (rect.height / VIEW_H),
  };
}

// The hover position, in the same game coordinates as the button rects.
function mouseInGameCoords() {
  const rect = canvas.getBoundingClientRect();
  return {
    x: input.mouse.x / (rect.width / VIEW_W),
    y: input.mouse.y / (rect.height / VIEW_H),
  };
}

function readActions() {
  return {
    left: input.held(KEY_LEFT),
    right: input.held(KEY_RIGHT),
    jump: input.wasPressed(KEY_JUMP),
    hide: input.held(KEY_HIDE),
  };
}

function playEventSounds(events) {
  if (events & EVENT_JUMP) sounds.jump();
  if (events & EVENT_FLAP) sounds.flap();
  if (events & EVENT_PICKUP) sounds.pickup();
  if (events & EVENT_GOLDEN) sounds.golden();
  if (events & EVENT_STUMBLE) sounds.stumble();
  if (events & EVENT_SPOTTED) sounds.spotted();
  if (events & EVENT_HIDDEN) sounds.gobble();
  if (events & EVENT_STAGE) sounds.stage();
  if (events & EVENT_CAUGHT) sounds.caught();
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!lastTime) lastTime = now;
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  clock += dt;

  // Global keys, whatever the screen.
  if (input.wasPressed(KEY_MUTE)) {
    sounds.ensure();
    const muted = sounds.toggleMute();
    announce(muted ? 'Sound muted.' : 'Sound on.');
  }

  // Mouse clicks on the current screen's buttons.
  const click = input.takeClick();
  if (click) {
    sounds.ensure();
    const at = toGameCoords(click);
    const id = buttonAt(at.x, at.y);
    if (id === 'start' && screen === SCREEN_TITLE) startRun();
    else if (id === 'resume' && screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
    else if (id === 'restart' && (screen === SCREEN_OVER || screen === SCREEN_WIN)) startRun();
  }

  if (screen === SCREEN_TITLE) {
    // Let the farmyard idle behind the title: the turkey trots in place.
    if (input.wasPressed(KEY_RESTART)) startRun();
    world.step(STEP, { left: false, right: false, jump: false, hide: false });
    if (world.over || world.won) world.reset(seed);
  } else if (screen === SCREEN_PLAY) {
    if (input.wasPressed(KEY_PAUSE)) {
      screen = SCREEN_PAUSE;
      announce('Paused.');
    } else {
      const actions = readActions();
      accumulator += dt;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const events = world.step(STEP, actions);
        actions.jump = false;
        playEventSounds(events);
        if (events & EVENT_OVER) { endRun(false); break; }
        if (events & EVENT_WIN) { endRun(true); break; }
      }
    }
  } else if (screen === SCREEN_PAUSE) {
    if (input.wasPressed(KEY_PAUSE)) screen = SCREEN_PLAY;
  } else if (screen === SCREEN_OVER || screen === SCREEN_WIN) {
    if (input.wasPressed(KEY_RESTART)) startRun();
  }

  render(ctx, world, screen, clock, best, mouseInGameCoords());
  input.endFrame();
}

window.addEventListener('resize', fitCanvas);
fitCanvas();

// --- Screenshot mode: stage one fixed scene, draw one frame, stop. ---
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  if (staged.screen === SCREEN_OVER || staged.screen === SCREEN_WIN) {
    best = staged.best;
  }
  render(ctx, world, screen, 3.2, best, null);
  announce(`Screenshot scene: ${shotName}.`);
  document.title = `Gobble Run — shot ${shotName}`;
  window.__shotReady = true;
} else {
  announce('Gobble Run. Press Enter or click Start the Run.');
  requestAnimationFrame(frame);
}

// A tiny handle for automated play-tests (never used by the game itself).
window.__gobble = { world, get screen() { return screen; } };
