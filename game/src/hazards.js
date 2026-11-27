// Gobble Run — everything the turkey runs into, runs past or hides in.
// One job: spawn, move and draw the obstacles (fences, pumpkins, hay bales,
// barrels, ovens, swinging knives), the pickups (corn, feed, golden
// feathers) and the hide spots (haystacks, bushes), and answer collision
// questions. Positions are screen x; the world scrolls them left.

import { GROUND_Y, VIEW_W, mulberry32 } from './config.js';

export const KIND_FENCE = 'fence';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_BALE = 'bale';
export const KIND_BARREL = 'barrel';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_CORN = 'corn';
export const KIND_FEED = 'feed';
export const KIND_FEATHER = 'feather';
export const KIND_HAYSTACK = 'haystack';
export const KIND_BUSH = 'bush';

export const OBSTACLES = new Set([KIND_FENCE, KIND_PUMPKIN, KIND_BALE, KIND_BARREL, KIND_OVEN, KIND_KNIFE]);
export const PICKUPS = new Set([KIND_CORN, KIND_FEED, KIND_FEATHER]);
export const HIDES = new Set([KIND_HAYSTACK, KIND_BUSH]);

// Which obstacles each stage throws at the turkey.
const STAGE_OBSTACLES = {
  farmyard: [KIND_FENCE, KIND_PUMPKIN, KIND_BALE],
  barn: [KIND_BALE, KIND_BARREL, KIND_FENCE],
  kitchen: [KIND_OVEN, KIND_KNIFE, KIND_BARREL],
};

function obstacleSize(kind) {
  switch (kind) {
    case KIND_FENCE: return { w: 34, h: 52 };
    case KIND_PUMPKIN: return { w: 40, h: 36 };
    case KIND_BALE: return { w: 52, h: 44 };
    case KIND_BARREL: return { w: 40, h: 52 };
    case KIND_OVEN: return { w: 92, h: 66 };
    case KIND_KNIFE: return { w: 26, h: 74 };
    default: return { w: 30, h: 30 };
  }
}

function makeItem(kind, x, rng) {
  const size = obstacleSize(kind);
  const item = { kind, x, active: true, bob: rng ? rng() * Math.PI * 2 : 0 };
  if (kind === KIND_CORN) {
    item.w = 26; item.h = 30; item.y = GROUND_Y - 30 - (rng ? rng() * 40 : 0);
  } else if (kind === KIND_FEED) {
    item.w = 34; item.h = 34; item.y = GROUND_Y - 34;
  } else if (kind === KIND_FEATHER) {
    item.w = 24; item.h = 30; item.y = GROUND_Y - 150 - (rng ? rng() * 50 : 0);
  } else if (kind === KIND_HAYSTACK) {
    item.w = 74; item.h = 62; item.y = GROUND_Y - 62;
  } else if (kind === KIND_BUSH) {
    item.w = 66; item.h = 44; item.y = GROUND_Y - 44;
  } else if (kind === KIND_KNIFE) {
    // Knives hang from the kitchen ceiling and swing; y is the blade tip's
    // rest position, the swing animates it in draw().
    item.w = size.w; item.h = size.h; item.y = 150; item.swing = rng ? rng() * Math.PI * 2 : 0;
  } else if (kind === KIND_PUMPKIN) {
    item.w = size.w; item.h = size.h; item.y = GROUND_Y - size.h; item.roll = 0;
  } else {
    item.w = size.w; item.h = size.h; item.y = GROUND_Y - size.h;
  }
  return item;
}

export class Hazards {
  constructor(seed = 1) {
    this.rng = mulberry32(seed);
    this.items = [];
    this.nextSpawnAt = 700;
    this.distanceSinceHide = 0;
  }

  reset(seed = 1) {
    this.rng = mulberry32(seed);
    this.items = [];
    this.nextSpawnAt = 700;
    this.distanceSinceHide = 0;
  }

  // Screen x of an item is stored directly; the world moves everything left
  // by speed * dt each step, and spawns ahead when the turkey has covered
  // enough ground.
  update(dt, speed, distance, stageId) {
    const scroll = speed * dt;
    for (const item of this.items) {
      item.x -= scroll;
      if (item.kind === KIND_PUMPKIN) item.roll += scroll / 20;
      if (item.kind === KIND_KNIFE) item.swing += dt * 2.2;
      if (item.kind === KIND_CORN || item.kind === KIND_FEATHER) item.bob += dt * 3;
    }
    this.items = this.items.filter((item) => item.active && item.x + item.w > -80);

    if (distance >= this.nextSpawnAt) {
      this.spawn(distance, stageId);
      // Spawn spacing tightens as the run goes on.
      const tighten = Math.min(260, distance * 0.12);
      this.nextSpawnAt = distance + 430 - tighten + this.rng() * 260;
    }
  }

  spawn(distance, stageId) {
    const rng = this.rng;
    const roll = rng();
    const pool = STAGE_OBSTACLES[stageId] || STAGE_OBSTACLES.farmyard;

    // A hide spot every so often, never right on top of an obstacle.
    this.distanceSinceHide += 1;
    if (roll < 0.16 && this.distanceSinceHide >= 2) {
      const kind = stageId === 'kitchen' ? KIND_BUSH : KIND_HAYSTACK;
      this.items.push(makeItem(kind, VIEW_W + 60, rng));
      this.distanceSinceHide = 0;
      return;
    }

    // A pickup line: corn most often, feed sometimes, a golden feather rare.
    if (roll < 0.48) {
      const kind = rng() < 0.12 ? KIND_FEATHER : rng() < 0.3 ? KIND_FEED : KIND_CORN;
      const count = kind === KIND_CORN ? 3 : 1;
      for (let i = 0; i < count; i += 1) {
        this.items.push(makeItem(kind, VIEW_W + 60 + i * 46, rng));
      }
      return;
    }

    // Otherwise an obstacle, sometimes two close together late in a stage.
    const kind = pool[Math.floor(rng() * pool.length)];
    this.items.push(makeItem(kind, VIEW_W + 60, rng));
    if (distance > 250 && rng() < 0.25) {
      const kind2 = pool[Math.floor(rng() * pool.length)];
      this.items.push(makeItem(kind2, VIEW_W + 190, rng));
    }
  }

  // The first obstacle whose box overlaps the turkey's (ignoring pickups
  // and hide spots). Knives only hurt at the bottom of their swing.
  obstacleHit(turkeyBox) {
    for (const item of this.items) {
      if (!item.active || !OBSTACLES.has(item.kind)) continue;
      if (item.kind === KIND_KNIFE) {
        const swing = Math.sin(item.swing);
        // The blade only reaches the turkey near the bottom of its swing.
        if (swing < 0.55) continue;
        const blade = { x: item.x + 4, y: item.y + 30, w: item.w - 8, h: 44 };
        if (this._overlaps(turkeyBox, blade)) return item;
        continue;
      }
      if (this._overlaps(turkeyBox, item)) return item;
    }
    return null;
  }

  // Pickups the turkey just collected (marked inactive).
  collectPickups(turkeyBox) {
    const got = [];
    for (const item of this.items) {
      if (!item.active || !PICKUPS.has(item.kind)) continue;
      const box = { ...item, y: item.y + Math.sin(item.bob) * 3 };
      if (this._overlaps(turkeyBox, box)) {
        item.active = false;
        got.push(item);
      }
    }
    return got;
  }

  // The nearest hide spot overlapping the turkey, if any.
  hideSpotAt(turkeyBox) {
    for (const item of this.items) {
      if (!item.active || !HIDES.has(item.kind)) continue;
      if (this._overlaps(turkeyBox, { x: item.x - 8, y: item.y, w: item.w + 16, h: item.h })) {
        return { ...item, screenX: item.x };
      }
    }
    return null;
  }

  // The next obstacle ahead of the turkey, for the autopilot and the HUD.
  nextObstacleAhead(x) {
    let best = null;
    for (const item of this.items) {
      if (!item.active || !OBSTACLES.has(item.kind)) continue;
      if (item.x + item.w < x) continue;
      if (best === null || item.x < best.x) best = item;
    }
    return best;
  }

  _overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
}

// --- Drawing: every hazard is plain canvas shapes, autumn palette. ---

export function drawItem(ctx, item, t) {
  switch (item.kind) {
    case KIND_FENCE: drawFence(ctx, item); break;
    case KIND_PUMPKIN: drawPumpkin(ctx, item); break;
    case KIND_BALE: drawBale(ctx, item); break;
    case KIND_BARREL: drawBarrel(ctx, item); break;
    case KIND_OVEN: drawOven(ctx, item, t); break;
    case KIND_KNIFE: drawKnife(ctx, item); break;
    case KIND_CORN: drawCorn(ctx, item, t); break;
    case KIND_FEED: drawFeed(ctx, item); break;
    case KIND_FEATHER: drawFeather(ctx, item, t); break;
    case KIND_HAYSTACK: drawHaystack(ctx, item); break;
    case KIND_BUSH: drawBush(ctx, item); break;
    default: break;
  }
}

function drawFence(ctx, item) {
  ctx.fillStyle = '#8b5e34';
  ctx.fillRect(item.x, item.y + 8, 6, item.h - 8);
  ctx.fillRect(item.x + item.w - 6, item.y + 8, 6, item.h - 8);
  ctx.fillRect(item.x - 4, item.y + 12, item.w + 8, 7);
  ctx.fillRect(item.x - 4, item.y + 30, item.w + 8, 7);
  ctx.fillStyle = '#a9713f';
  ctx.fillRect(item.x - 4, item.y, item.w + 8, 6);
}

function drawPumpkin(ctx, item) {
  ctx.save();
  ctx.translate(item.x + item.w / 2, item.y + item.h / 2);
  ctx.rotate(item.roll * 0.12);
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c2410c';
  ctx.beginPath();
  ctx.ellipse(-8, 0, 6, 15, 0, 0, Math.PI * 2);
  ctx.ellipse(8, 0, 6, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#166534';
  ctx.fillRect(-2, -22, 5, 8);
  // A grinning jack-o'-lantern face: it rolled here on purpose.
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.moveTo(-10, -6); ctx.lineTo(-5, -1); ctx.lineTo(-10, 2); ctx.closePath();
  ctx.moveTo(10, -6); ctx.lineTo(5, -1); ctx.lineTo(10, 2); ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-9, 7); ctx.lineTo(-3, 10); ctx.lineTo(3, 7); ctx.lineTo(9, 10); ctx.lineTo(9, 13); ctx.lineTo(-9, 13);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBale(ctx, item) {
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(item.x + item.w / 2, item.y + item.h / 2, item.w / 2, item.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(item.x + item.w / 2, item.y + item.h / 2, item.w / 2 - 8, item.h / 2 - 7, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(item.x + item.w / 2, item.y + item.h / 2, item.w / 4, item.h / 4, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawBarrel(ctx, item) {
  ctx.fillStyle = '#7c4a21';
  ctx.beginPath();
  ctx.roundRect(item.x, item.y, item.w, item.h, 8);
  ctx.fill();
  ctx.fillStyle = '#96602f';
  ctx.fillRect(item.x + 4, item.y, item.w - 8, item.h);
  ctx.fillStyle = '#44403c';
  ctx.fillRect(item.x, item.y + 8, item.w, 4);
  ctx.fillRect(item.x, item.y + item.h - 12, item.w, 4);
}

function drawOven(ctx, item, t) {
  // A big farmhouse oven, door glowing, handle on top.
  const flicker = 0.75 + Math.sin(t * 9) * 0.25;
  ctx.fillStyle = '#292524';
  ctx.beginPath();
  ctx.roundRect(item.x, item.y, item.w, item.h, 8);
  ctx.fill();
  ctx.fillStyle = '#57534e';
  ctx.fillRect(item.x + 6, item.y + 6, item.w - 12, 10);
  ctx.fillStyle = `rgba(249, 115, 22, ${flicker})`;
  ctx.beginPath();
  ctx.roundRect(item.x + 12, item.y + 24, item.w - 24, item.h - 34, 5);
  ctx.fill();
  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.arc(item.x + item.w / 2, item.y + item.h / 2 + 6, 7, 0, Math.PI * 2);
  ctx.fill();
  // Heat shimmer lines above the oven.
  ctx.strokeStyle = `rgba(251, 146, 60, ${0.5 * flicker})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const hx = item.x + 18 + i * 28;
    ctx.beginPath();
    ctx.moveTo(hx, item.y - 4);
    ctx.quadraticCurveTo(hx + 4, item.y - 14, hx, item.y - 22);
    ctx.stroke();
  }
}

function drawKnife(ctx, item) {
  // A carving knife swinging from a ceiling hook on a string.
  const swing = Math.sin(item.swing) * 0.55;
  const pivotX = item.x + item.w / 2;
  const pivotY = 40;
  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(swing);
  ctx.strokeStyle = '#a8a29e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 96);
  ctx.stroke();
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.roundRect(-5, 92, 10, 22, 4);
  ctx.fill();
  ctx.fillStyle = '#e7e5e4';
  ctx.beginPath();
  ctx.moveTo(-4, 114);
  ctx.lineTo(4, 114);
  ctx.lineTo(2, 168);
  ctx.lineTo(-2, 168);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f5f5f4';
  ctx.beginPath();
  ctx.moveTo(-4, 114);
  ctx.lineTo(0, 114);
  ctx.lineTo(-1, 168);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCorn(ctx, item, t) {
  const y = item.y + Math.sin(item.bob + t) * 3;
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(item.x + 13, y + 15, 8, 13, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eab308';
  for (let i = 0; i < 3; i += 1) {
    ctx.fillRect(item.x + 8, y + 8 + i * 7, 10, 2);
  }
  ctx.fillStyle = '#65a30d';
  ctx.beginPath();
  ctx.ellipse(item.x + 6, y + 26, 8, 4, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawFeed(ctx, item) {
  ctx.fillStyle = '#d6c7a8';
  ctx.beginPath();
  ctx.roundRect(item.x, item.y + 6, item.w, item.h - 6, 5);
  ctx.fill();
  ctx.fillStyle = '#a16207';
  ctx.beginPath();
  ctx.moveTo(item.x + 4, item.y + 8);
  ctx.lineTo(item.x + item.w - 4, item.y + 8);
  ctx.lineTo(item.x + item.w - 8, item.y);
  ctx.lineTo(item.x + 8, item.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#92400e';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FEED', item.x + item.w / 2, item.y + 24);
}

function drawFeather(ctx, item, t) {
  const y = item.y + Math.sin(item.bob + t) * 4;
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.ellipse(item.x + 12, y + 15, 6, 14, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.ellipse(item.x + 12, y + 8, 3, 6, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(item.x + 12, y + 2);
  ctx.lineTo(item.x + 12, y + 28);
  ctx.stroke();
}

function drawHaystack(ctx, item) {
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.moveTo(item.x, item.y + item.h);
  ctx.quadraticCurveTo(item.x + item.w / 2, item.y - 14, item.x + item.w, item.y + item.h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const hx = item.x + 10 + i * 13;
    ctx.beginPath();
    ctx.moveTo(hx, item.y + item.h - 6);
    ctx.quadraticCurveTo(hx + 4, item.y + 22, hx + 2, item.y + item.h - 26);
    ctx.stroke();
  }
}

function drawBush(ctx, item) {
  ctx.fillStyle = '#166534';
  ctx.beginPath();
  ctx.arc(item.x + 16, item.y + item.h - 8, 16, 0, Math.PI * 2);
  ctx.arc(item.x + 34, item.y + item.h - 18, 18, 0, Math.PI * 2);
  ctx.arc(item.x + 52, item.y + item.h - 8, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#15803d';
  ctx.beginPath();
  ctx.arc(item.x + 28, item.y + item.h - 12, 12, 0, Math.PI * 2);
  ctx.fill();
}
