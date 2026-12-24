// terrain.js — procedural geography of the vale: value-noise elevation and
// moisture shaped by hand into a western sea, Mirrorlake, the River Aurel,
// Whisperwood forest and the snowy Ember Peak range in the north-east.
// Builds the tile grid, the road ribbons and every tree/rock/flower once.

import { WORLD, LANDMARKS, ROAD_EDGES, landmark, clamp, lerp, dist, hash2, mulberry } from './config.js';

const { w: W, h: H, tile: TILE } = WORLD;
export const COLS = Math.ceil(W / TILE), ROWS = Math.ceil(H / TILE);

// --- value noise -----------------------------------------------------------
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(
    lerp(hash2(xi, yi), hash2(xi + 1, yi), u),
    lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}
export function fbm(x, y, oct = 4) {
  let s = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += amp * noise(x * f, y * f); amp *= 0.5; f *= 2.03; }
  return s; // ~0..1
}

// --- water shapes ----------------------------------------------------------
// River Aurel: from the peak foothills, past the bridge, into Mirrorlake.
export const RIVER = [
  [4480, 760], [4200, 1050], [3750, 1380], [3250, 1620], [2680, 1780],
  [2200, 1860], [1930, 1880], [1680, 2000], [1500, 2160],
];
export const LAKE = { x: 1280, y: 2320, rx: 500, ry: 310 };

function distToPolyline(x, y, pts) {
  let best = 1e9;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / len2, 0, 1);
    best = Math.min(best, dist(x, y, ax + dx * t, ay + dy * t));
  }
  return best;
}
export const riverDist = (x, y) => distToPolyline(x, y, RIVER);
export const lakeNorm = (x, y) => {
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  return dx * dx + dy * dy;
};
// Wavy western and southern coasts.
export const coastX = (y) => 560 + 150 * Math.sin(y * 0.0016 + 1.2) + 90 * (fbm(3, y * 0.0011) - 0.5) * 2;
export const coastY = (x) => 3380 + 110 * Math.sin(x * 0.0013) + 70 * (fbm(x * 0.0011, 7) - 0.5) * 2;

export function isWater(x, y) {
  if (x < coastX(y) || y > coastY(x)) return true;          // sea
  if (lakeNorm(x, y) < 1) return true;                      // Mirrorlake
  if (riverDist(x, y) < 52) return true;                    // River Aurel
  return false;
}
export function isSea(x, y) { return x < coastX(y) || y > coastY(x); }

// --- elevation & biome -----------------------------------------------------
export function elevation(x, y) {
  let e = 0.32 + 0.34 * (fbm(x * 0.00045, y * 0.00045) - 0.5) * 2;
  // Ember Peak massif in the north-east, castle ridge below it.
  const dp = dist(x, y, 4630, 540);
  e += 0.85 * Math.exp(-(dp * dp) / (2 * 620 * 620));
  const dc = dist(x, y, 4150, 1180);
  e += 0.34 * Math.exp(-(dc * dc) / (2 * 700 * 700));
  const dn = dist(x, y, 2900, 420); // northern hills
  e += 0.22 * Math.exp(-(dn * dn) / (2 * 800 * 800));
  // Flatten near landmarks so villages and roads sit level.
  for (const l of LANDMARKS) {
    const d = dist(x, y, l.x, l.y);
    if (d < 340) e = lerp(0.36, e, clamp((d - 130) / 210, 0, 1));
  }
  if (x < coastX(y) + 60 || y > coastY(x) - 60) e = Math.min(e, 0.1);
  return e;
}
export const moisture = (x, y) => fbm(x * 0.0006 + 40, y * 0.0006 + 9);

export function biomeAt(x, y) {
  if (isSea(x, y)) return 'sea';
  if (lakeNorm(x, y) < 1) return 'lake';
  if (riverDist(x, y) < 52) return 'river';
  const e = elevation(x, y), m = moisture(x, y);
  const nearWater = x < coastX(y) + 95 || y > coastY(x) - 95 || lakeNorm(x, y) < 1.22 || riverDist(x, y) < 82;
  if (e > 1.04) return 'snow';
  if (e > 0.72) return 'rock';
  if (nearWater && e < 0.42) return 'sand';
  if (m > 0.56 && e < 0.62) return 'forest';
  if (m < 0.4) return 'drygrass';
  return 'grass';
}

// --- roads -----------------------------------------------------------------
// Each edge becomes a gently curved ribbon of sampled points.
const ROAD_VIA = { 'dock-lighthouse': [720, 2120], 'village-dock': [1960, 2820] };
export const ROADS = ROAD_EDGES.map(([a, b]) => {
  const A = landmark(a), B = landmark(b);
  const via = ROAD_VIA[`${a}-${b}`] || ROAD_VIA[`${b}-${a}`];
  if (via) {
    // Two gentle arcs through a hand-placed waypoint (around Mirrorlake).
    const pts = [];
    for (const [P0, P1] of [[A, { x: via[0], y: via[1] }], [{ x: via[0], y: via[1] }, B]]) {
      const mx = (P0.x + P1.x) / 2, my = (P0.y + P1.y) / 2;
      const steps = 14;
      for (let i = pts.length ? 1 : 0; i <= steps; i++) {
        const t = i / steps, u = 1 - t;
        pts.push([u * u * P0.x + 2 * u * t * mx + t * t * P1.x,
                  u * u * P0.y + 2 * u * t * my + t * t * P1.y]);
      }
    }
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += dist(pts[i][0], pts[i][1], pts[i - 1][0], pts[i - 1][1]);
    return { a, b, pts, len };
  }
  const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
  const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
  const bend = (hash2(A.x, B.y) - 0.5) * Math.min(420, len * 0.35);
  const cx = mx + (-dy / len) * bend, cy = my + (dx / len) * bend;
  const pts = [];
  const steps = Math.max(8, Math.floor(len / 60));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    pts.push([u * u * A.x + 2 * u * t * cx + t * t * B.x,
              u * u * A.y + 2 * u * t * cy + t * t * B.y]);
  }
  return { a, b, pts, len };
});
export function roadDist(x, y) {
  let best = 1e9;
  for (const r of ROADS) best = Math.min(best, distToPolyline(x, y, r.pts));
  return best;
}
// Shortest road route between two landmarks (Dijkstra over the graph).
export function roadRoute(fromId, toId) {
  if (fromId === toId) return [landmark(fromId)];
  const prev = new Map(), seen = new Map([[fromId, 0]]);
  const queue = [[0, fromId]];
  while (queue.length) {
    queue.sort((p, q) => p[0] - q[0]);
    const [d, id] = queue.shift();
    if (id === toId) break;
    for (const r of ROADS) {
      const other = r.a === id ? r.b : r.b === id ? r.a : null;
      if (!other) continue;
      const nd = d + r.len;
      if (nd < (seen.get(other) ?? 1e18)) { seen.set(other, nd); prev.set(other, id); queue.push([nd, other]); }
    }
  }
  if (!prev.has(toId) && toId !== fromId) return null;
  const ids = [toId];
  while (ids[0] !== fromId) ids.unshift(prev.get(ids[0]));
  return ids.map(landmark);
}
export const nearestLandmark = (x, y) =>
  LANDMARKS.reduce((best, l) => (dist(x, y, l.x, l.y) < dist(x, y, best.x, best.y) ? l : best));

// --- tile grid + decorations ----------------------------------------------
export const TILES = [];   // {biome, elev, shade, road}
export const DECOR = [];   // trees, pines, rocks, flowers, reeds, stumps
{
  const rng = mulberry(20261224);
  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const x = tx * TILE + TILE / 2, y = ty * TILE + TILE / 2;
      const biome = biomeAt(x, y);
      const rd = roadDist(x, y);
      TILES.push({ biome, elev: elevation(x, y), shade: hash2(tx * 3.1, ty * 7.7), road: rd < 34 && biome !== 'sea' && biome !== 'lake' });
      // Scatter decorations by biome, kept off roads and landmark plazas.
      const r = rng();
      const clear = rd > 70 && LANDMARKS.every((l) => dist(x, y, l.x, l.y) > 150);
      if (!clear) continue;
      const jx = x + (rng() - 0.5) * 30, jy = y + (rng() - 0.5) * 30;
      if (biome === 'forest' && r < 0.62) DECOR.push({ kind: rng() < 0.45 ? 'pine' : 'oak', x: jx, y: jy, s: 0.8 + rng() * 0.55, seed: rng() });
      else if (biome === 'grass' && r < 0.1) DECOR.push({ kind: 'oak', x: jx, y: jy, s: 0.75 + rng() * 0.5, seed: rng() });
      else if (biome === 'grass' && r < 0.3) DECOR.push({ kind: 'flowers', x: jx, y: jy, s: 1, seed: rng() });
      else if (biome === 'drygrass' && r < 0.16) DECOR.push({ kind: 'bush', x: jx, y: jy, s: 0.8 + rng() * 0.4, seed: rng() });
      else if ((biome === 'rock' || biome === 'snow') && r < 0.3) DECOR.push({ kind: biome === 'snow' ? 'pineSnow' : 'rock', x: jx, y: jy, s: 0.7 + rng() * 0.7, seed: rng() });
      else if (biome === 'sand' && r < 0.14) DECOR.push({ kind: 'reed', x: jx, y: jy, s: 1, seed: rng() });
    }
  }
  DECOR.sort((a, b) => a.y - b.y);
}
export const tileAt = (x, y) => {
  const tx = clamp(Math.floor(x / TILE), 0, COLS - 1), ty = clamp(Math.floor(y / TILE), 0, ROWS - 1);
  return TILES[ty * COLS + tx];
};

// Can the player stand here? Bridges and docks are walkable decks over water.
export const DECKS = [
  { x: 1930, y: 1880, rx: 150, ry: 62 },   // Old Stone Bridge deck
  { x: 1320, y: 2620, rx: 46, ry: 130 },   // Mirrorlake dock pier
  { x: 700, y: 1450, rx: 130, ry: 44 },    // lighthouse pier
];
export const onDeck = (x, y) => DECKS.some((d) => ((x - d.x) / d.rx) ** 2 + ((y - d.y) / d.ry) ** 2 < 1);

export function walkable(x, y) {
  if (x < 30 || y < 30 || x > W - 30 || y > H - 30) return false;
  if (onDeck(x, y)) return true;
  if (isWater(x, y)) return false;
  if (elevation(x, y) > 1.12 && roadDist(x, y) > 60) return false; // sheer cliffs off-path
  return true;
}
export function sailable(x, y) {
  if (x < 30 || y < 30 || x > W - 30 || y > H - 30) return false;
  return isWater(x, y) || onDeck(x, y);
}
// Speed multiplier from terrain: roads fast, forest and slopes slow.
export function groundSpeed(x, y) {
  if (roadDist(x, y) < 40) return 1.18;
  const b = tileAt(x, y).biome;
  if (b === 'forest') return 0.78;
  if (b === 'sand') return 0.85;
  if (b === 'snow') return 0.8;
  if (b === 'rock') return 0.72;
  return 1;
}
export function regionAt(x, y) {
  const l = nearestLandmark(x, y);
  if (dist(x, y, l.x, l.y) < 430) return l.region;
  const b = biomeAt(x, y);
  return { sea: 'The Gullcry Sea', lake: 'Mirrorlake', river: 'River Aurel', forest: 'Whisperwood',
           snow: 'Ember Peak', rock: 'The Cinder Slopes', sand: 'The Shallows Shore' }[b] || 'Emberfall Vale';
}
