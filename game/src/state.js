// state.js — the single mutable game state plus everything scattered in the
// world to find: stardust shards, treasure chests, moonherbs, fishing spots.

import { landmark } from './config.js';

export const G = {
  mode: 'title',            // title | play | map | victory
  time: 0,                  // seconds since start (animations)
  clock: 9.5,               // in-world hour, 0..24 (day/night cycle)
  weather: 'clear',         // clear | rain | fog
  weatherT: 70,             // seconds until weather may change
  cam: { x: 2550, y: 2350, zoom: 1 },
  player: {
    x: 2550, y: 2420, vx: 0, vy: 0, face: 1, walkPhase: 0, moving: false,
    stamina: 100, gold: 12, shards: 0, herbs: 0, fish: 0, fame: 0,
    vehicle: null,          // vehicle object being ridden, or null on foot
  },
  questIndex: 0,
  beaconLit: false,
  banner: null,             // {text, sub, t} centre-screen announcement
  toast: null,              // {text, t} small pickup message
  region: 'Emberfall Village',
  regionT: 0,               // region name banner timer
  navMark: null,            // {x, y} player-set navigation pin (mouse click)
  muted: false,
  startedAt: 0,
  finishedIn: 0,
  stats: { chests: 0, distance: 0, rides: 0 },
  explored: new Uint8Array(65 * 48), // fog-of-war cells for the full map
  shot: 0,                  // ?shot=N deterministic screenshot scene, 0 = off
  keys: new Set(),
  mouse: { x: 0, y: 0, clicked: null },
};

// Stardust shards: twelve hidden across beaches, woods, ruins and heights;
// the quest asks for eight, so the player chooses their own route.
export const SHARDS = [
  [700, 2050], [980, 760], [1450, 620], [2250, 980], [2900, 700], [3600, 900],
  [4150, 900], [4550, 800], [3450, 2600], [2100, 2950], [900, 3050], [3900, 1750],
].map(([x, y], i) => ({ id: i, x, y, taken: false }));

// Moonherbs glow in Whisperwood around the grove (quest 2 needs five of nine).
export const HERBS = [
  [1450, 830], [1320, 720], [1580, 760], [1380, 950], [1560, 930],
  [1240, 860], [1660, 860], [1450, 640], [1500, 1050],
].map(([x, y], i) => ({ id: i, x, y, taken: false }));

// Treasure chests reward detours off the road.
export const CHESTS = [
  { x: 1080, y: 1180, gold: 25 }, { x: 2480, y: 1420, gold: 30 },
  { x: 3750, y: 2400, gold: 35 }, { x: 4350, y: 1550, gold: 45 },
  { x: 1750, y: 3200, gold: 30 }, { x: 3050, y: 480, gold: 40 },
].map((c, i) => ({ ...c, id: i, opened: false }));

// Fishing spots: stand on the shore or pier and press Space.
export const FISHING = [
  { x: 1360, y: 2560, name: 'Mirrorlake shallows' },
  { x: 760, y: 1560, name: 'Gullcry pier' },
  { x: 2050, y: 1980, name: 'Bridge pool' },
  { x: 1150, y: 2050, name: 'Mirrorlake north shore' },
];

export function resetWorld() {
  for (const s of SHARDS) s.taken = false;
  for (const h of HERBS) h.taken = false;
  for (const c of CHESTS) c.opened = false;
  G.questIndex = 0; G.beaconLit = false; G.navMark = null;
  G.clock = 9.5; G.weather = 'clear';
  Object.assign(G.player, {
    x: landmark('village').x, y: landmark('village').y + 70,
    vx: 0, vy: 0, stamina: 100, gold: 12, shards: 0, herbs: 0, fish: 0,
    fame: 0, vehicle: null,
  });
  G.stats = { chests: 0, distance: 0, rides: 0 };
  G.explored.fill(0);
}

export function showBanner(text, sub = '') { G.banner = { text, sub, t: 3.6 }; }
export function showToast(text) { G.toast = { text, t: 2.6 }; }
