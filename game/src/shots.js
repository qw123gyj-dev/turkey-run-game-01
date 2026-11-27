// Gobble Run — the screenshot scenes behind ?shot=start|play|kitchen|end.
// One job: play the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot, so each frame is what a
// short real game looks like — and the same seed always gives the same frame.
// The autopilot jumps when an obstacle is close, flaps for high feathers,
// hides when the farmer is near a haystack, and sprints when he falls back.
// The "end" scene's pilot is deliberately sloppy, so it gets caught.

import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 15;
// The kitchen starts at 900m; at ~6m/s that takes about two and a half
// minutes of play to reach, so the kitchen scene simulates a long run.
const KITCHEN_SECONDS = 200;
const END_LIMIT_SECONDS = 240;
const SAMPLE = STEP;

// How far ahead (px) the pilot starts a jump for each obstacle kind.
const JUMP_AT = { fence: 150, pumpkin: 140, bale: 150, barrel: 150, oven: 210, knife: 90 };

function pilotActions(world, skill) {
  const turkey = world.turkey;
  const actions = { left: false, right: false, jump: false, hide: false };

  // Hide when the farmer is closing in and a haystack is right here.
  // (Only when he is really close — hiding stops the run, so it is for
  // emergencies, not for every haystack.)
  const spot = world.hazards.hideSpotAt(turkey.box);
  if (spot && turkey.onGround && world.farmer.gap < 110 * skill) {
    actions.hide = true;
    return actions;
  }

  // A sloppy pilot (skill well under 1) misses jumps on a fixed rhythm:
  // every third two-second window it simply does not jump, and it never
  // sprints, so the farmer's pressure builds and the bird is caught, as a
  // hurried player is.
  const missesThisOne = skill < 0.5 && ((Math.floor(world.time * 2) % 3) === 0);

  // Jump for the next obstacle, and flap for a golden feather overhead.
  // When a second obstacle sits right behind the first, jump late so one
  // arc clears them both instead of landing on the second.
  const next = world.hazards.nextObstacleAhead(turkey.x);
  if (next && !missesThisOne) {
    let at = (JUMP_AT[next.kind] || 140) * skill;
    const second = world.hazards.items.find(
      (item) => item.active && item !== next && item.x > next.x && item.x < next.x + 200
        && ['fence', 'pumpkin', 'bale', 'barrel', 'oven', 'knife'].includes(item.kind),
    );
    if (second) at = Math.min(at, 75);
    const distanceTo = next.x - (turkey.x + turkey.width);
    if (distanceTo < at && distanceTo > -10) {
      if (turkey.onGround) actions.jump = true;
      else if (next.kind === 'oven' && turkey.vy > 0) actions.jump = true;
    }
  }
  let feather = null;
  for (const item of world.hazards.items) {
    if (item.active && item.kind === 'feather' && item.x > turkey.x && item.x < turkey.x + 260) {
      feather = item;
      break;
    }
  }
  if (feather && !turkey.onGround && turkey.airFlaps === 0) actions.jump = true;

  // Sprint whenever the farmer is anywhere near — the gap is the run's
  // real resource — and coast only once he has fallen well behind.
  if (skill >= 0.5 && world.farmer.gap < 300) actions.right = true;
  if (world.farmer.gap < 110) actions.left = false;

  return actions;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Names: start, play, kitchen, end; anything else
 * is start.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    world.reset(7);
    // Two passes over the same deterministic run: first find a dramatic
    // moment (the farmer close behind and an obstacle ahead), then replay
    // to exactly that moment and stop there.
    let frameAt = PLAY_SECONDS;
    let minGap = Infinity;
    let minGapAt = PLAY_SECONDS;
    for (let i = 0; i < 30 / STEP; i += 1) {
      world.step(STEP, pilotActions(world, 1));
      if (world.over || world.won) break;
      if (world.time > 8 && world.farmer.gap < minGap) {
        minGap = world.farmer.gap;
        minGapAt = world.time;
      }
      if (world.time > 8 && world.farmer.gap >= 60 && world.farmer.gap <= 150) {
        const next = world.hazards.nextObstacleAhead(world.turkey.x);
        if (next && next.x < world.turkey.x + 420) {
          frameAt = world.time;
          break;
        }
      }
    }
    if (frameAt === PLAY_SECONDS && minGap < Infinity) frameAt = minGapAt;
    world.reset(7);
    for (let i = 0; i < frameAt / STEP; i += 1) {
      world.step(STEP, pilotActions(world, 1));
      if (world.over || world.won) break;
    }
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.score) };
  }

  if (name === 'kitchen') {
    world.reset(21);
    for (let i = 0; i < KITCHEN_SECONDS / STEP; i += 1) {
      world.step(STEP, pilotActions(world, 1));
      if (world.over || world.won) break;
      if (world.stageIndex >= 2) {
        // A few more seconds inside the kitchen, until an oven or a knife
        // is on screen, so the shot shows what the kitchen is for.
        for (let j = 0; j < 8 / STEP; j += 1) {
          world.step(STEP, pilotActions(world, 1));
          if (world.over || world.won) break;
          const danger = world.hazards.items.find(
            (item) => item.active && (item.kind === 'oven' || item.kind === 'knife')
              && item.x > 300 && item.x < 900,
          );
          if (danger) break;
        }
        break;
      }
    }
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.score) };
  }

  if (name === 'end') {
    world.reset(13);
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      // The sloppy pilot (skill 0.35) jumps late and never hides.
      const actions = pilotActions(world, 0.35);
      actions.hide = false;
      world.step(STEP, actions);
      if (world.over) break;
    }
    return { screen: world.over ? SCREEN_OVER : SCREEN_WIN, best: Math.floor(world.score) };
  }

  // start: a fresh world, a few seconds in, so the farmyard, the turkey and
  // the farmer are all on screen behind the title.
  world.reset(3);
  for (let i = 0; i < START_SECONDS / STEP; i += 1) {
    world.step(STEP, pilotActions(world, 1));
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
