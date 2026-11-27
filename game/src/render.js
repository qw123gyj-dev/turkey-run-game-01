// Gobble Run — everything the eye sees.
// One job: draw the world (stage backgrounds, turkey, farmer, hazards, HUD)
// and the menus (title, pause, caught, escaped). It reads state, never
// changes it. Buttons are drawn here and their rects are exported so main.js
// can answer clicks on them.

import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';
import { drawFarmer } from './farmer.js';
import { drawItem } from './hazards.js';
import { drawTurkey } from './turkey.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

// Buttons drawn on the current screen, as {id, x, y, w, h}.
export const buttons = [];

function clearButtons() {
  buttons.length = 0;
}

export function buttonAt(x, y) {
  for (let i = buttons.length - 1; i >= 0; i -= 1) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}

function drawButton(ctx, id, x, y, w, h, label, opts = {}) {
  const hover = opts.hover || false;
  ctx.save();
  ctx.fillStyle = hover ? '#f59e0b' : '#d97706';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff7ed';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  buttons.push({ id, x, y, w, h });
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(28, 16, 8, 0.82)';
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// --- Backgrounds ----------------------------------------------------------

function drawFarmyard(ctx, world, t) {
  const stage = world.stage;
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(0.55, stage.skyMid);
  sky.addColorStop(1, stage.skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

  // Low autumn sun and drifting clouds.
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(790, 92, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(253, 230, 138, 0.35)';
  ctx.beginPath();
  ctx.arc(790, 92, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 247, 237, 0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((i * 360 + t * 8) % (VIEW_W + 240)) - 120;
    const cy = 60 + i * 36;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 44, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling hills and a far-off barn.
  ctx.fillStyle = '#9a3412';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(240, 330, 520, GROUND_Y);
  ctx.quadraticCurveTo(760, 360, VIEW_W, GROUND_Y - 30);
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(660, 330, 110, 90);
  ctx.beginPath();
  ctx.moveTo(650, 332);
  ctx.lineTo(715, 292);
  ctx.lineTo(780, 332);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(700, 372, 18, 22);
  ctx.fillRect(736, 372, 18, 22);

  // Fence posts scrolling past, parallax-light.
  ctx.fillStyle = '#6b4423';
  const offset = (world.distance * 0.9) % 90;
  for (let x = -offset; x < VIEW_W; x += 90) {
    ctx.fillRect(x, GROUND_Y - 56, 8, 56);
    ctx.fillRect(x + 30, GROUND_Y - 48, 60, 6);
    ctx.fillRect(x + 30, GROUND_Y - 30, 60, 6);
  }

  drawGround(ctx, world, t);
}

function drawBarn(ctx, world, t) {
  const stage = world.stage;
  ctx.fillStyle = stage.skyTop;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
  // Wooden wall planks.
  ctx.fillStyle = '#5a3a24';
  for (let y = 0; y < GROUND_Y; y += 46) {
    ctx.fillRect(0, y, VIEW_W, 3);
  }
  ctx.fillStyle = '#4a2e1c';
  for (let x = 0; x < VIEW_W; x += 130) {
    ctx.fillRect(x, 0, 12, GROUND_Y);
  }
  // Roof beams and hanging lanterns.
  ctx.fillStyle = '#3d2b1f';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(VIEW_W, 0);
  ctx.lineTo(VIEW_W, 60);
  ctx.lineTo(0, 120);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    const lx = 120 + i * 240;
    const sway = Math.sin(t * 1.4 + i) * 4;
    ctx.strokeStyle = '#2d1f14';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, 70);
    ctx.lineTo(lx + sway, 108);
    ctx.stroke();
    const glow = ctx.createRadialGradient(lx + sway, 118, 4, lx + sway, 118, 60);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.5)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx + sway, 118, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.roundRect(lx + sway - 9, 108, 18, 22, 5);
    ctx.fill();
  }
  // Hay bales stacked at the back.
  ctx.fillStyle = '#a16207';
  ctx.beginPath();
  ctx.ellipse(120, GROUND_Y - 22, 70, 24, 0, 0, Math.PI * 2);
  ctx.ellipse(830, GROUND_Y - 18, 60, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  drawGround(ctx, world, t);
}

function drawKitchen(ctx, world, t) {
  const stage = world.stage;
  ctx.fillStyle = stage.skyTop;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
  // Wall tiles.
  ctx.fillStyle = '#57534e';
  for (let y = 0; y < GROUND_Y; y += 54) {
    for (let x = 0; x < VIEW_W; x += 54) {
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + ((y / 54) % 2) * 27 - 27, y, 54, 54);
    }
  }
  // A window with night outside and a table with the dreaded carving board.
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.roundRect(60, 70, 150, 120, 8);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(68, 78, 134, 104);
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(160, 110, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.roundRect(560, 300, 330, 22, 6);
  ctx.fill();
  ctx.fillRect(580, 322, 14, 130);
  ctx.fillRect(850, 322, 14, 130);
  // The carving board, waiting. Empty — for now.
  ctx.fillStyle = '#d6c7a8';
  ctx.beginPath();
  ctx.roundRect(660, 276, 130, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#92400e';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CARVING BOARD', 725, 292);
  // Oven glow from the right edge.
  const flicker = 0.5 + Math.sin(t * 7) * 0.15;
  const glow = ctx.createRadialGradient(960, 380, 20, 960, 380, 260);
  glow.addColorStop(0, `rgba(249, 115, 22, ${flicker})`);
  glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(700, 120, 260, 332);
  drawGround(ctx, world, t);
}

function drawGround(ctx, world, t) {
  const stage = world.stage;
  void t;
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = stage.groundTop;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
  // Scattered leaves and straw scrolling past.
  const offset = world.distance % 70;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = -offset; x < VIEW_W; x += 70) {
    ctx.beginPath();
    ctx.ellipse(x + 20, GROUND_Y + 34, 12, 4, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 52, GROUND_Y + 62, 9, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (world.stage.id === 'farmyard') {
    ctx.fillStyle = '#65a30d';
    for (let x = -offset; x < VIEW_W; x += 110) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y);
      ctx.lineTo(x + 4, GROUND_Y - 12);
      ctx.lineTo(x + 8, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// --- The world ------------------------------------------------------------

function drawWorld(ctx, world, t) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake * 10, (Math.random() - 0.5) * world.shake * 10);
  }

  if (world.stage.id === 'farmyard') drawFarmyard(ctx, world, t);
  else if (world.stage.id === 'barn') drawBarn(ctx, world, t);
  else drawKitchen(ctx, world, t);

  for (const item of world.hazards.items) {
    if (item.active) drawItem(ctx, item, t);
  }

  // Dust puffs at the turkey's feet while it runs.
  if (!world.turkey.hidden && world.turkey.grounded && !world.over && !world.won) {
    ctx.fillStyle = 'rgba(214, 180, 140, 0.6)';
    for (let i = 0; i < 3; i += 1) {
      const px = world.turkey.x + 8 - ((world.time * 90 + i * 14) % 46);
      ctx.beginPath();
      ctx.arc(px, GROUND_Y - 2 - (i % 2) * 4, 4 + i, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawTurkey(ctx, world.turkey, t);
  drawFarmer(ctx, world.farmer, t);

  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life * 2);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Hide prompt: the bird is next to a haystack and can duck in.
  if (world.hidePrompt) {
    ctx.save();
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    const pulse = 0.75 + Math.sin(t * 6) * 0.25;
    ctx.fillStyle = `rgba(255, 247, 237, ${pulse})`;
    ctx.fillText('HOLD ↓ TO HIDE!', world.turkey.x + 23, world.turkey.y - 66);
    ctx.restore();
  }

  // The farmer is searching a haystack: show his thought bubble.
  if (world.farmer.searching) {
    ctx.save();
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath();
    ctx.ellipse(world.farmer.x + 30, world.farmer.y - 46, 46, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1917';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('where’d it go…?', world.farmer.x + 30, world.farmer.y - 41);
    ctx.restore();
  }

  ctx.restore();

  // Red danger vignette while the farmer is breathing down the turkey's neck.
  const danger = world.farmer.closeness;
  if (danger > 0.55 && !world.over && !world.won) {
    const alpha = (danger - 0.55) * 0.9;
    const grad = ctx.createRadialGradient(
      VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.32,
      VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.72,
    );
    grad.addColorStop(0, 'rgba(220, 38, 38, 0)');
    grad.addColorStop(1, `rgba(220, 38, 38, ${alpha})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (world.flashRed > 0) {
    ctx.fillStyle = `rgba(220, 38, 38, ${world.flashRed * 0.25})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

// --- HUD ------------------------------------------------------------------

function drawHud(ctx, world) {
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(28, 16, 8, 0.72)';
  ctx.beginPath();
  ctx.roundRect(12, 10, VIEW_W - 24, 46, 12);
  ctx.fill();
  ctx.fillStyle = '#fff7ed';
  ctx.font = 'bold 19px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE ${Math.floor(world.score)}`, 28, 34);
  ctx.fillText(`DIST ${world.metres}m / ${1200}m`, 250, 34);
  ctx.fillText(world.stageName, 520, 34);

  // Lives as little feathers.
  for (let i = 0; i < 3; i += 1) {
    const lx = 770 + i * 34;
    const ly = 33;
    ctx.fillStyle = i < world.lives ? '#fbbf24' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 7, 13, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff7ed';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`CORN ${world.corn}`, 856, 34);
  ctx.restore();

  // Farmer proximity meter along the bottom.
  ctx.save();
  ctx.fillStyle = 'rgba(28, 16, 8, 0.72)';
  ctx.beginPath();
  ctx.roundRect(12, VIEW_H - 34, 300, 22, 10);
  ctx.fill();
  ctx.fillStyle = '#fff7ed';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('FARMER', 22, VIEW_H - 22);
  const meterW = 190;
  const frac = world.farmer.closeness;
  ctx.fillStyle = '#44403c';
  ctx.fillRect(92, VIEW_H - 30, meterW, 12);
  ctx.fillStyle = frac > 0.75 ? '#dc2626' : frac > 0.5 ? '#f59e0b' : '#65a30d';
  ctx.fillRect(92, VIEW_H - 30, meterW * frac, 12);
  if (frac > 0.75) {
    ctx.fillStyle = '#fecaca';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('HE’S RIGHT BEHIND YOU!', 296, VIEW_H - 22);
  }
  ctx.restore();

  // Stage banner, fading in the middle of the screen.
  if (world.banner && world.bannerTimer > 0) {
    const alpha = Math.min(1, world.bannerTimer);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fff7ed';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 8;
    ctx.fillText(world.banner, VIEW_W / 2, 150);
    ctx.restore();
  }
}

// --- Screens --------------------------------------------------------------

function drawTitle(ctx, world, t, mouse) {
  drawWorld(ctx, world, t);
  ctx.fillStyle = 'rgba(28, 16, 8, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 74px sans-serif';
  ctx.fillText('GOBBLE RUN', VIEW_W / 2, 118);
  ctx.fillStyle = '#fff7ed';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('A turkey’s Thanksgiving escape', VIEW_W / 2, 158);
  ctx.font = '19px sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.fillText('Thanksgiving is coming. The farmer has the oven lit.', VIEW_W / 2, 192);
  ctx.fillText('Run the farmyard, slip through the barn, dodge the kitchen — and live.', VIEW_W / 2, 218);
  ctx.restore();

  panel(ctx, VIEW_W / 2 - 320, 250, 640, 92);
  ctx.save();
  ctx.fillStyle = '#fff7ed';
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LEFT / RIGHT or A / D — slow down / sprint', VIEW_W / 2, 280);
  ctx.fillText('SPACE / UP — jump, twice to flap      DOWN / S near a haystack — hide', VIEW_W / 2, 306);
  ctx.fillText('Grab corn, dodge fences, pumpkins and knives. Don’t let him catch you 3 times!', VIEW_W / 2, 332);
  ctx.restore();

  drawButton(ctx, 'start', VIEW_W / 2 - 110, 372, 220, 54, 'START THE RUN', { hover: mouseIn(mouse, VIEW_W / 2 - 110, 372, 220, 54) });
  ctx.save();
  ctx.fillStyle = '#fde68a';
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('or press ENTER', VIEW_W / 2, 452);
  ctx.restore();
}

function drawPause(ctx, world, t, mouse) {
  drawWorld(ctx, world, t);
  ctx.fillStyle = 'rgba(28, 16, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 210, 170, 420, 200);
  ctx.save();
  ctx.fillStyle = '#fff7ed';
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, 222);
  ctx.font = '18px sans-serif';
  ctx.fillText('The farmer waits. He is patient. He is not kind.', VIEW_W / 2, 258);
  ctx.restore();
  drawButton(ctx, 'resume', VIEW_W / 2 - 100, 286, 200, 50, 'RESUME', { hover: mouseIn(mouse, VIEW_W / 2 - 100, 286, 200, 50) });
}

function drawEnd(ctx, world, won, best, mouse) {
  drawWorld(ctx, world, 0);
  ctx.fillStyle = won ? 'rgba(20, 60, 20, 0.55)' : 'rgba(60, 10, 10, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 10;
  if (won) {
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 68px sans-serif';
    ctx.fillText('ESCAPED!', VIEW_W / 2, 130);
    ctx.fillStyle = '#fff7ed';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('You made it past the kitchen door — no turkey dinner tonight!', VIEW_W / 2, 172);
  } else {
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 68px sans-serif';
    ctx.fillText('CAUGHT!', VIEW_W / 2, 130);
    ctx.fillStyle = '#fff7ed';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('The farmer got you. The oven was already warm…', VIEW_W / 2, 172);
  }
  ctx.restore();

  panel(ctx, VIEW_W / 2 - 230, 210, 460, 130);
  ctx.save();
  ctx.fillStyle = '#fff7ed';
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`SCORE  ${Math.floor(world.score)}`, VIEW_W / 2, 248);
  ctx.font = '19px sans-serif';
  ctx.fillText(`Distance  ${world.metres}m   •   Corn  ${world.corn}   •   Best  ${Math.floor(best)}`, VIEW_W / 2, 282);
  ctx.fillStyle = '#fde68a';
  ctx.font = '17px sans-serif';
  ctx.fillText(won ? 'Three stages, one very lucky bird.' : 'Tip: hide in the haystacks when he closes in.', VIEW_W / 2, 314);
  ctx.restore();

  drawButton(ctx, 'restart', VIEW_W / 2 - 110, 372, 220, 54, 'RUN AGAIN', { hover: mouseIn(mouse, VIEW_W / 2 - 110, 372, 220, 54) });
  ctx.save();
  ctx.fillStyle = '#fde68a';
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('or press R / ENTER', VIEW_W / 2, 452);
  ctx.restore();
}

function mouseIn(mouse, x, y, w, h) {
  return mouse && mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
}

// --- Entry point ----------------------------------------------------------

export function render(ctx, world, screen, t, best, mouse) {
  clearButtons();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, world, t, mouse);
  } else if (screen === SCREEN_PAUSE) {
    drawPause(ctx, world, t, mouse);
  } else if (screen === SCREEN_OVER) {
    drawEnd(ctx, world, false, best, mouse);
  } else if (screen === SCREEN_WIN) {
    drawEnd(ctx, world, true, best, mouse);
  } else {
    drawWorld(ctx, world, t);
    drawHud(ctx, world);
  }
  ctx.save();
  ctx.fillStyle = 'rgba(255, 247, 237, 0.75)';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('GOBBLE RUN — a turkey escape game', VIEW_W - 12, VIEW_H - 8);
  ctx.restore();
}
