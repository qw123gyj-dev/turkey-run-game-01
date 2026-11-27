// Gobble Run — the turkey: physics, hiding and its own drawing.
// One job: how the bird moves (run, jump, flap, stumble, hide) and what it
// looks like. It knows nothing about hazards or the farmer; the world tells
// it when it is hit and where the nearest haystack is.

import { GROUND_Y, TURKEY, TURKEY_X, clamp } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = TURKEY_X;
    this.y = GROUND_Y - TURKEY.height;
    this.vy = 0;
    this.grounded = true;
    this.airFlaps = 0;
    this.runCycle = 0;
    this.stumbleTimer = 0;
    this.invulnTimer = 0;
    this.hidden = false;
    this.hideTimer = 0;
    this.hideSpot = null;
    this.feathers = 0;
  }

  get width() {
    return TURKEY.width;
  }

  get height() {
    return TURKEY.height;
  }

  get box() {
    return { x: this.x, y: this.y, w: this.width, h: this.height };
  }

  get onGround() {
    return this.grounded;
  }

  // Returns 'jump' | 'flap' | null so the world can play the right sound.
  tryJump() {
    if (this.hidden) return null;
    if (this.grounded) {
      this.vy = -TURKEY.jumpSpeed;
      this.grounded = false;
      this.airFlaps = 0;
      return 'jump';
    }
    if (this.airFlaps < TURKEY.maxAirFlaps) {
      this.airFlaps += 1;
      this.vy = -TURKEY.flapSpeed;
      return 'flap';
    }
    return null;
  }

  stumble() {
    if (this.invulnTimer > 0 || this.hidden) return;
    this.stumbleTimer = 0.45;
    this.feathers = 10;
  }

  get stumbled() {
    return this.stumbleTimer > 0;
  }

  // Slip into a haystack or bush. Returns true when the hide starts.
  tryHide(spot) {
    if (!spot || this.hidden || !this.grounded) return false;
    this.hidden = true;
    this.hideTimer = 0;
    this.hideSpot = spot;
    return true;
  }

  comeOut() {
    this.hidden = false;
    this.hideSpot = null;
    this.hideTimer = 0;
  }

  update(dt, actions) {
    if (this.stumbleTimer > 0) this.stumbleTimer -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.feathers > 0) this.feathers -= dt * 30;
    this.runCycle += dt * (this.grounded ? 14 : 4);

    if (this.hidden) {
      this.hideTimer += dt;
      return;
    }

    // Vertical physics.
    this.vy += TURKEY.gravity * dt;
    this.y += this.vy * dt;
    if (this.y >= GROUND_Y - this.height) {
      this.y = GROUND_Y - this.height;
      this.vy = 0;
      this.grounded = true;
      this.airFlaps = 0;
    } else {
      this.grounded = false;
    }

    // A stumble briefly drags the bird; the world reads this to slow the run.
    void actions;
  }

  // Horizontal speed the world should scroll at, from the player's keys.
  speedFactor(actions, baseSpeed) {
    let factor = 1;
    if (actions.right) factor += 0.28;
    if (actions.left) factor -= 0.36;
    if (this.stumbled) factor -= 0.45;
    return clamp(baseSpeed * factor, 120, baseSpeed * 1.35);
  }
}

// Draw the turkey at its screen position. `t` is the animation clock.
export function drawTurkey(ctx, turkey, t) {
  if (turkey.hidden) return;
  const x = turkey.x;
  const y = turkey.y;
  const w = turkey.width;
  const h = turkey.height;
  const bob = turkey.grounded ? Math.sin(turkey.runCycle) * 2 : 0;
  const blink = turkey.invulnTimer > 0 && Math.floor(t * 12) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;

  ctx.save();
  ctx.translate(x + w / 2, y + h + bob * 0.2);
  if (turkey.stumbled) ctx.rotate(-0.18);

  // Tail fan: five autumn feathers fanned behind the body.
  const fanColors = ['#b5651d', '#d97706', '#92400e', '#ea580c', '#78350f'];
  for (let i = 0; i < 5; i += 1) {
    const angle = (-0.9 + i * 0.45) * (turkey.grounded ? 1 : 0.7);
    ctx.save();
    ctx.translate(-14, -26);
    ctx.rotate(angle - 0.5);
    ctx.fillStyle = fanColors[i];
    ctx.beginPath();
    ctx.ellipse(0, -16, 7, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.ellipse(0, -24, 3.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legs: two quick orange sticks, mid-stride when running.
  const stride = turkey.grounded ? Math.sin(turkey.runCycle) * 7 : 4;
  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -8);
  ctx.lineTo(-4 + stride, 0);
  ctx.moveTo(6, -8);
  ctx.lineTo(6 - stride, 0);
  ctx.stroke();

  // Body: a plump brown oval.
  ctx.fillStyle = '#7c4a21';
  ctx.beginPath();
  ctx.ellipse(2, -24, 21, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a16207';
  ctx.beginPath();
  ctx.ellipse(6, -20, 15, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing, flapping a little in the air.
  const wingLift = turkey.grounded ? 0 : -8;
  ctx.fillStyle = '#5b3413';
  ctx.beginPath();
  ctx.ellipse(-2, -26 + wingLift, 13, 8, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Neck and head, held high and proud.
  ctx.fillStyle = '#7c4a21';
  ctx.beginPath();
  ctx.ellipse(16, -42, 7, 12, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.arc(19, -52, 9, 0, Math.PI * 2);
  ctx.fill();

  // Beak, wattle and a very worried eye.
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(26, -54);
  ctx.lineTo(36, -51);
  ctx.lineTo(26, -49);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.ellipse(22, -44, 3, 6, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(21, -55, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(22, -55, 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.globalAlpha = 1;

  // Loose feathers burst out on a stumble.
  if (turkey.feathers > 0) {
    for (let i = 0; i < 5; i += 1) {
      const fx = x + 10 + Math.sin(t * 3 + i * 2.1) * 22;
      const fy = y + 8 + ((i * 13) % 26) - turkey.feathers;
      ctx.fillStyle = i % 2 ? '#b5651d' : '#fde68a';
      ctx.beginPath();
      ctx.ellipse(fx, fy, 4, 7, 0.6 + i, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
