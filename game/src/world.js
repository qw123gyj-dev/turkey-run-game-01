// Gobble Run — the world: one step of the run, and the rules that decide it.
// One job: own the whole run state (score, distance, lives, stage, farmer,
// hazards, particles) and advance it by a fixed step from an actions object
// {left, right, jump, hide}. main.js and shots.js both drive it this way, so
// a screenshot scene is just a real run played by an autopilot.

import {
  ESCAPE_DISTANCE, FARMER, GROUND_Y, LIVES, PX_PER_METRE, SCORE, STAGES, STEP,
} from './config.js';
import { Turkey } from './turkey.js';
import { Farmer, FARMER_CHASE } from './farmer.js';
import { Hazards } from './hazards.js';

export const EVENT_NONE = 0;
export const EVENT_JUMP = 1 << 0;
export const EVENT_FLAP = 1 << 1;
export const EVENT_PICKUP = 1 << 2;
export const EVENT_GOLDEN = 1 << 3;
export const EVENT_STUMBLE = 1 << 4;
export const EVENT_SPOTTED = 1 << 5;
export const EVENT_HIDDEN = 1 << 6;
export const EVENT_CAUGHT = 1 << 7;
export const EVENT_STAGE = 1 << 8;
export const EVENT_OVER = 1 << 9;
export const EVENT_WIN = 1 << 10;

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.hazards = new Hazards(seed);
    this.reset(seed);
  }

  reset(seed = this.seed) {
    this.seed = seed;
    this.time = 0;
    this.distance = 0;
    this.score = 0;
    this.corn = 0;
    this.lives = LIVES;
    this.stageIndex = 0;
    this.currentSpeed = STAGES[0].baseSpeed;
    this.pressure = 0;
    this.over = false;
    this.won = false;
    this.banner = null;
    this.bannerTimer = 0;
    this.shake = 0;
    this.flashRed = 0;
    this.particles = [];
    this.hidePrompt = false;
    this.turkey.reset();
    this.farmer.reset();
    this.hazards.reset(seed);
    this.showBanner(STAGES[0]);
  }

  get stage() {
    return STAGES[this.stageIndex];
  }

  get metres() {
    return Math.floor(this.distance / PX_PER_METRE);
  }

  get stageName() {
    return this.stage.name;
  }

  showBanner(stage) {
    this.banner = stage.banner;
    this.bannerTimer = 2.4;
  }

  // Called by the farmer when his search of a haystack ends empty.
  onFarmerGaveUp() {
    this.turkey.comeOut();
  }

  addParticles(x, y, count, color) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 260,
        vy: -Math.random() * 220 - 40,
        life: 0.5 + Math.random() * 0.4,
        color,
        size: 2 + Math.random() * 3,
      });
    }
  }

  step(dt, actions) {
    if (this.over || this.won) return EVENT_NONE;
    let events = EVENT_NONE;
    this.time += dt;
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.2);
    if (this.flashRed > 0) this.flashRed = Math.max(0, this.flashRed - dt * 1.6);

    const turkey = this.turkey;
    const farmer = this.farmer;

    // --- Hiding: holding down near a haystack or bush slips the bird in.
    const spot = this.hazards.hideSpotAt(turkey.box);
    this.hidePrompt = Boolean(spot) && !turkey.hidden && turkey.onGround;
    if (actions.hide && spot && !turkey.hidden && turkey.onGround) {
      const result = turkey.tryHide(spot);
      if (result) {
        const outcome = farmer.beginSearch(spot);
        if (outcome === 'spotted') {
          events |= EVENT_SPOTTED;
          this.flashRed = 0.7;
          turkey.comeOut();
          turkey.stumble();
          farmer.gap = Math.max(0, farmer.gap - 90);
          events |= EVENT_STUMBLE;
        } else {
          events |= EVENT_HIDDEN;
        }
      }
    }

    // --- Movement: the turkey sets the scroll speed; hidden, the world stops.
    const baseSpeed = this.stage.baseSpeed;
    let speed = 0;
    if (!turkey.hidden) {
      speed = turkey.speedFactor(actions, baseSpeed);
      this.currentSpeed = speed;
    } else {
      this.currentSpeed = 0;
    }

    // Jumping and flapping.
    if (actions.jump) {
      const kind = turkey.tryJump();
      if (kind === 'jump') events |= EVENT_JUMP;
      if (kind === 'flap') events |= EVENT_FLAP;
    }
    turkey.update(dt, actions);

    // --- Distance, score and the stage ladder.
    if (!turkey.hidden) {
      const moved = speed * dt;
      this.distance += moved;
      this.score += (moved / PX_PER_METRE) * SCORE.perMetre;
    }
    const metres = this.metres;
    let nextStage = this.stageIndex;
    for (let i = 0; i < STAGES.length; i += 1) {
      if (metres >= STAGES[i].start) nextStage = i;
    }
    if (nextStage !== this.stageIndex) {
      this.stageIndex = nextStage;
      this.showBanner(this.stage);
      this.score += SCORE.stageBonus;
      events |= EVENT_STAGE;
    }

    // --- The world scrolls; new hazards spawn ahead.
    this.hazards.update(dt, speed, this.distance, this.stage.id);

    // --- Pickups.
    const got = this.hazards.collectPickups(turkey.box);
    for (const item of got) {
      if (item.kind === 'corn') { this.score += SCORE.corn; this.corn += 1; events |= EVENT_PICKUP; }
      if (item.kind === 'feed') { this.score += SCORE.feed; this.corn += 1; events |= EVENT_PICKUP; }
      if (item.kind === 'feather') { this.score += SCORE.goldenFeather; events |= EVENT_GOLDEN; }
      this.addParticles(item.x + 12, item.y + 12, 6, '#facc15');
    }

    // --- Obstacles: a hit stumbles the bird and lets the farmer close in.
    if (!turkey.hidden && turkey.invulnTimer <= 0) {
      const hit = this.hazards.obstacleHit(turkey.box);
      if (hit) {
        hit.active = false;
        turkey.stumble();
        farmer.gap = Math.max(0, farmer.gap - 50);
        this.shake = 0.6;
        this.flashRed = 0.5;
        this.addParticles(turkey.x + 20, turkey.y + 20, 12, '#b5651d');
        events |= EVENT_STUMBLE;
      }
    }

    // --- The farmer: pressure grows the longer the turkey dawdles.
    this.pressure = Math.min(1, this.pressure + dt * 0.02);
    if (speed > baseSpeed * 1.1) this.pressure = Math.max(0, this.pressure - dt * 0.05);
    farmer.update(dt, this);

    // --- Caught! He grabs the bird, a life goes, the bird bursts ahead.
    if (farmer.gap <= FARMER.catchGap && turkey.invulnTimer <= 0 && !turkey.hidden) {
      this.lives -= 1;
      turkey.invulnTimer = FARMER.invulnerableSeconds;
      turkey.stumble();
      farmer.gap = FARMER.resetGap;
      farmer.state = FARMER_CHASE;
      farmer.spotted = false;
      this.shake = 1;
      this.flashRed = 0.9;
      this.addParticles(turkey.x + 20, turkey.y + 20, 18, '#dc2626');
      events |= EVENT_CAUGHT;
      if (this.lives <= 0) {
        this.over = true;
        events |= EVENT_OVER;
        return events;
      }
    }

    // --- Escape: past the kitchen door, the turkey is free.
    if (metres >= ESCAPE_DISTANCE) {
      this.won = true;
      this.score += 500;
      events |= EVENT_WIN;
      return events;
    }

    // --- Particles.
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    return events;
  }
}

export { STEP, GROUND_Y };
