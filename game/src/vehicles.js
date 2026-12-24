// vehicles.js — crossing the vale faster: two sailboats for the sea and
// Mirrorlake, two horses for the roads. Press E beside one to mount or
// dismount; boats only float on water, horses only run on land.

import { G, showToast } from './state.js';
import { sailable, walkable, isWater } from './terrain.js';
import { dist } from './config.js';
import { sfx } from './audio.js';

export const VEHICLES = [
  { id: 'boat-lake', kind: 'boat', name: 'Mirrorlake skiff', x: 1320, y: 2560, face: 1, speed: 330 },
  { id: 'boat-sea',  kind: 'boat', name: 'Gullcry sailboat', x: 640,  y: 1450, face: 1, speed: 350 },
  { id: 'horse-village', kind: 'horse', name: 'Bramble the horse', x: 2720, y: 2520, face: 1, speed: 430 },
  { id: 'horse-mill',    kind: 'horse', name: 'Barley the horse',  x: 3360, y: 2180, face: -1, speed: 430 },
];

export function resetVehicles() {
  const home = [[1320, 2560], [640, 1450], [2720, 2520], [3360, 2180]];
  VEHICLES.forEach((v, i) => { v.x = home[i][0]; v.y = home[i][1]; });
}

export function nearestVehicle(x, y, maxDist = 95) {
  let best = null, bd = maxDist;
  for (const v of VEHICLES) {
    const d = dist(x, y, v.x, v.y);
    if (d < bd) { bd = d; best = v; }
  }
  return best;
}

// E key: mount the nearest vehicle, or step off the one being ridden.
export function toggleVehicle() {
  const p = G.player;
  if (p.vehicle) {
    const v = p.vehicle;
    // Step ashore / onto the ground beside the vehicle.
    const spots = [[0, 55], [55, 0], [-55, 0], [0, -55], [45, 45], [-45, 45]];
    for (const [dx, dy] of spots) {
      if (walkable(v.x + dx, v.y + dy)) { p.x = v.x + dx; p.y = v.y + dy; break; }
    }
    p.vehicle = null;
    showToast(v.kind === 'boat' ? 'You step ashore.' : `You dismount ${v.name}.`);
    sfx.splash();
    return true;
  }
  const v = nearestVehicle(p.x, p.y);
  if (!v) return false;
  p.vehicle = v; p.x = v.x; p.y = v.y;
  G.stats.rides++;
  showToast(v.kind === 'boat' ? `Sailing the ${v.name} — WASD to steer, E to dock.`
                               : `Riding ${v.name} — Shift to gallop, E to dismount.`);
  sfx.mount();
  return true;
}

// While ridden, the vehicle follows the player exactly and leaves a wake.
export function syncVehicle(dt) {
  const p = G.player, v = p.vehicle;
  if (!v) return;
  v.x = p.x; v.y = p.y; v.face = p.face;
  if (v.kind === 'boat' && p.moving && Math.random() < dt * 14) {
    WAKE.push({ x: p.x - p.vx * 0.12, y: p.y + 14, r: 6, a: 0.5 });
  }
}
export const WAKE = [];
export function updateWake(dt) {
  for (let i = WAKE.length - 1; i >= 0; i--) {
    const w = WAKE[i];
    w.r += dt * 42; w.a -= dt * 0.55;
    if (w.a <= 0) WAKE.splice(i, 1);
  }
}

// Can this vehicle enter (x, y)? Boats need water, horses need dry land.
export function vehicleCanEnter(v, x, y) {
  return v.kind === 'boat' ? sailable(x, y) : walkable(x, y) && !isWater(x, y);
}
