// Gobble Run — the farmer: chase, search and corner.
// One job: the hunter's behaviour. He runs behind the turkey, closes in when
// it dawdles, searches a haystack when the bird hides, and lunges when he
// spots it. The world owns the catch itself; the farmer only reports his gap.

import { FARMER, GROUND_Y, clamp } from './config.js';

export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';
export const FARMER_LUNGE = 'lunge';
export const FARMER_GIVEUP = 'giveup';

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.gap = FARMER.startGap;
    this.state = FARMER_CHASE;
    this.stateTimer = 0;
    this.runCycle = 0;
    this.searchSpot = null;
    this.spotted = false;
  }

  // Screen x of the farmer, from the turkey's fixed screen x and the gap.
  get x() {
    return 170 - this.gap - 44;
  }

  get y() {
    return GROUND_Y - 78;
  }

  // How close the farmer is, 0 (caught) to 1 (far away). The HUD reads this.
  get closeness() {
    return clamp(1 - this.gap / FARMER.safeGap, 0, 1);
  }

  get searching() {
    return this.state === FARMER_SEARCH;
  }

  // The turkey just ducked into a haystack. The farmer runs up to it and
  // starts searching — unless he was already close enough to spot the dive.
  beginSearch(spot) {
    if (this.gap < 95) {
      this.state = FARMER_LUNGE;
      this.stateTimer = 0.5;
      this.spotted = true;
      return 'spotted';
    }
    this.state = FARMER_SEARCH;
    this.stateTimer = 1.7;
    this.searchSpot = spot;
    return 'hidden';
  }

  // The search is over: he gives up, turns away and trudges back, leaving
  // a comfortable gap behind him.
  giveUp() {
    this.state = FARMER_GIVEUP;
    this.stateTimer = 1.2;
    this.searchSpot = null;
  }

  update(dt, world) {
    this.runCycle += dt * 13;
    if (this.stateTimer > 0) this.stateTimer -= dt;

    if (this.state === FARMER_SEARCH) {
      // Creep up to the haystack and poke it with the pitchfork: stop just
      // left of the spot, which in gap terms is 186 - spot.screenX.
      const targetGap = Math.max(120, 186 - this.searchSpot.screenX);
      this.gap = Math.max(targetGap, this.gap - 160 * dt);
      if (this.stateTimer <= 0) {
        this.giveUp();
        world.onFarmerGaveUp();
      }
      return;
    }

    if (this.state === FARMER_GIVEUP) {
      // Trudge away, muttering. The gap opens back up.
      this.gap = Math.min(FARMER.resetGap, this.gap + 150 * dt);
      if (this.stateTimer <= 0) {
        this.state = FARMER_CHASE;
        this.spotted = false;
      }
      return;
    }

    if (this.state === FARMER_LUNGE) {
      this.gap = Math.max(0, this.gap - 320 * dt);
      if (this.stateTimer <= 0) this.state = FARMER_CHASE;
      return;
    }

    // Chase: the gap is the distance the farmer trails behind. When the
    // turkey outruns him the gap opens; when he outruns the turkey — the
    // turkey dawdling, stumbling, or his pressure built up — it closes.
    const turkeySpeed = world.currentSpeed;
    const farmerSpeed = world.stage.baseSpeed * 1.02 + FARMER.chaseGain * world.pressure;
    const drift = (turkeySpeed - farmerSpeed) * dt;
    this.gap = clamp(this.gap + drift, 0, FARMER.safeGap + 60);
    if (this.gap > FARMER.safeGap) {
      this.gap = Math.max(FARMER.safeGap, this.gap - 30 * dt);
    }
  }
}

// Draw the farmer at his screen position, pitchfork and all.
export function drawFarmer(ctx, farmer, t) {
  const x = farmer.x;
  const y = farmer.y;
  const stride = Math.sin(farmer.runCycle) * 8;
  const searching = farmer.state === FARMER_SEARCH;
  const lunging = farmer.state === FARMER_LUNGE;

  ctx.save();
  ctx.translate(x + 22, y + 78);

  // Legs: blue overalls, pounding the dirt.
  ctx.strokeStyle = '#1e3a5f';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -34);
  ctx.lineTo(-6 + stride, 0);
  ctx.moveTo(8, -34);
  ctx.lineTo(8 - stride, 0);
  ctx.stroke();

  // Body: red plaid shirt under denim overalls.
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.roundRect(-16, -66, 34, 34, 6);
  ctx.fill();
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 1.5;
  for (let i = -12; i < 16; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, -66);
    ctx.lineTo(i, -32);
    ctx.stroke();
  }
  ctx.fillStyle = '#1e3a5f';
  ctx.beginPath();
  ctx.roundRect(-14, -58, 30, 26, 4);
  ctx.fill();

  // Arm + pitchfork, raised high when he is searching or lunging.
  const armAngle = searching || lunging ? -1.1 : -0.25;
  ctx.save();
  ctx.translate(12, -58);
  ctx.rotate(armAngle);
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(26, -6);
  ctx.stroke();
  // The pitchfork itself.
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(26, -6);
  ctx.lineTo(52, -14);
  ctx.stroke();
  ctx.strokeStyle = '#d1d5db';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(52, -14);
    ctx.lineTo(60, -20 + i * 6);
    ctx.stroke();
  }
  ctx.restore();

  // Head: straw hat, moustache, and very determined eyes.
  ctx.fillStyle = '#f5c98a';
  ctx.beginPath();
  ctx.arc(4, -76, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(4, -84, 19, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(4, -86, 10, 7, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#5b3413';
  ctx.beginPath();
  ctx.ellipse(6, -71, 7, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(1, -78, 1.6, 0, Math.PI * 2);
  ctx.arc(9, -78, 1.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // A big red "!" when he spots the turkey diving for cover.
  if (farmer.spotted || lunging) {
    const bounce = Math.sin(t * 10) * 3;
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x + 22, y - 18 + bounce);
  }
}
