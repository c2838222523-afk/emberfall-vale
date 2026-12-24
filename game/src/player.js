// player.js — movement with weight: acceleration, terrain speed, sprinting
// on a stamina bar, swimming blocked, cliffs blocked, vehicles faster.
// Also the camera that frames the distance ahead of the traveller.

import { G } from './state.js';
import { walkable, groundSpeed, regionAt, tileAt } from './terrain.js';
import { vehicleCanEnter } from './vehicles.js';
import { clamp, lerp, WORLD, VIEW } from './config.js';
import { sfx } from './audio.js';

let stepAcc = 0;

export function updatePlayer(dt) {
  const p = G.player, k = G.keys;
  let ix = 0, iy = 0;
  if (k.has('a') || k.has('arrowleft')) ix -= 1;
  if (k.has('d') || k.has('arrowright')) ix += 1;
  if (k.has('w') || k.has('arrowup')) iy -= 1;
  if (k.has('s') || k.has('arrowdown')) iy += 1;
  const len = Math.hypot(ix, iy) || 1;
  ix /= len; iy /= len;

  const sprinting = (k.has('shift')) && p.stamina > 1 && (ix || iy);
  let speed;
  if (p.vehicle) {
    speed = p.vehicle.speed * (sprinting ? 1.35 : 1);
    p.stamina = clamp(p.stamina + dt * 14, 0, 100);
  } else {
    speed = 235 * groundSpeed(p.x, p.y) * (sprinting ? 1.65 : 1);
    p.stamina = clamp(p.stamina + (sprinting ? -dt * 26 : dt * 17), 0, 100);
  }

  // Smooth acceleration gives the movement weight.
  const accel = p.vehicle && p.vehicle.kind === 'boat' ? 2.2 : 9;
  p.vx = lerp(p.vx, ix * speed, clamp(accel * dt, 0, 1));
  p.vy = lerp(p.vy, iy * speed * 0.92, clamp(accel * dt, 0, 1));
  p.moving = Math.hypot(p.vx, p.vy) > 24;
  if (ix) p.face = ix > 0 ? 1 : -1;

  const canEnter = (x, y) => (p.vehicle ? vehicleCanEnter(p.vehicle, x, y) : walkable(x, y));
  const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
  if (canEnter(nx, p.y)) { G.stats.distance += Math.abs(nx - p.x); p.x = nx; } else p.vx *= 0.4;
  if (canEnter(p.x, ny)) { G.stats.distance += Math.abs(ny - p.y); p.y = ny; } else p.vy *= 0.4;
  p.x = clamp(p.x, 40, WORLD.w - 40);
  p.y = clamp(p.y, 40, WORLD.h - 40);

  if (p.moving) {
    p.walkPhase += dt * (p.vehicle ? 6 : sprinting ? 13 : 9.5);
    stepAcc += Math.hypot(p.vx, p.vy) * dt;
    if (stepAcc > 95) {
      stepAcc = 0;
      if (!p.vehicle) sfx.step(tileAt(p.x, p.y).biome !== 'rock');
      else if (p.vehicle.kind === 'horse') sfx.hoof();
    }
  }

  // Region name banner when crossing into somewhere new.
  const region = regionAt(p.x, p.y);
  if (region !== G.region) { G.region = region; G.regionT = 3.2; }
  G.regionT = Math.max(0, G.regionT - dt);

  // Fog of war: reveal map cells around the player.
  const cx = Math.floor(p.x / 80), cy = Math.floor(p.y / 80);
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
    const x = cx + i, y = cy + j;
    if (x >= 0 && x < 65 && y >= 0 && y < 48 && i * i + j * j <= 10) G.explored[y * 65 + x] = 1;
  }
}

// Camera follows with lookahead toward movement, clamped to the world.
export function updateCamera(dt) {
  const p = G.player, cam = G.cam;
  const tx = p.x + p.vx * 0.45, ty = p.y + p.vy * 0.45 - 30;
  cam.x = lerp(cam.x, tx, clamp(dt * 4.5, 0, 1));
  cam.y = lerp(cam.y, ty, clamp(dt * 4.5, 0, 1));
  const hw = VIEW.w / 2 / cam.zoom, hh = VIEW.h / 2 / cam.zoom;
  cam.x = hw * 2 >= WORLD.w ? WORLD.w / 2 : clamp(cam.x, hw - 220, WORLD.w - hw + 220);
  cam.y = hh * 2 >= WORLD.h ? WORLD.h / 2 : clamp(cam.y, hh - 180, WORLD.h - hh + 180);
}
