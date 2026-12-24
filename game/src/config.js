// config.js — world constants, landmarks, the road graph and quest definitions.
// Everything named here is drawn on the minimap and the full map, so the map
// always matches the world the player walks through.

export const WORLD = { w: 5200, h: 3800, tile: 40 };
export const VIEW = { w: 1280, h: 800 };

// Landmarks: id, display name, world position, map icon glyph, region name.
export const LANDMARKS = [
  { id: 'village',    name: 'Emberfall Village', x: 2550, y: 2350, icon: '⌂', region: 'Emberfall Village' },
  { id: 'lighthouse', name: 'Gullcry Lighthouse', x: 800,  y: 1400, icon: '▲', region: 'Gullcry Coast' },
  { id: 'bridge',     name: 'Old Stone Bridge',   x: 1930, y: 1880, icon: '⌒', region: 'River Aurel' },
  { id: 'grove',      name: 'Moonherb Grove',     x: 1450, y: 830,  icon: '♣', region: 'Whisperwood' },
  { id: 'windmill',   name: 'Barleywind Mill',    x: 3450, y: 2050, icon: '✳', region: 'Barleywind Fields' },
  { id: 'castle',     name: 'Castle Emberfall',   x: 4150, y: 1180, icon: '♜', region: 'Castle Emberfall' },
  { id: 'peak',       name: 'Ember Peak',         x: 4630, y: 540,  icon: '△', region: 'Ember Peak' },
  { id: 'dock',       name: 'Mirrorlake Dock',    x: 1320, y: 2680, icon: '⚓', region: 'Mirrorlake' },
  { id: 'farm',       name: 'Sunfield Farm',      x: 3120, y: 2900, icon: '✿', region: 'Sunfield Farm' },
  { id: 'shrine',     name: 'Standing Stones',    x: 2250, y: 1050, icon: '✦', region: 'Standing Stones' },
];
export const landmark = (id) => LANDMARKS.find((l) => l.id === id);

// Road graph edges between landmarks. Roads are drawn in the world, shown on
// both maps, and used to plot the golden quest route (shortest path).
export const ROAD_EDGES = [
  ['village', 'bridge'], ['bridge', 'lighthouse'], ['bridge', 'grove'],
  ['grove', 'shrine'], ['shrine', 'castle'], ['village', 'windmill'],
  ['windmill', 'castle'], ['castle', 'peak'], ['village', 'dock'],
  ['village', 'farm'], ['farm', 'windmill'], ['dock', 'lighthouse'],
  ['bridge', 'shrine'], ['windmill', 'shrine'],
];

// The five-quest story chain. Each quest names where its golden route leads.
export const QUESTS = [
  { id: 'letter', title: 'A Letter for the Keeper',
    text: 'Carry Mayor Bramble\u2019s letter west over the Old Stone Bridge to Keeper Wren at Gullcry Lighthouse.',
    target: 'lighthouse', reward: 30 },
  { id: 'herbs', title: 'Moonherbs for the Lamp',
    text: 'Gather 5 glowing moonherbs in Whisperwood\u2019s Moonherb Grove (Space to pick).',
    target: 'grove', need: 5, reward: 40 },
  { id: 'beacon', title: 'Light the Beacon',
    text: 'Return to Gullcry Lighthouse and light the beacon with the moonherb oil (Space at the lamp).',
    target: 'lighthouse', reward: 60 },
  { id: 'shards', title: 'Stardust of the Vale',
    text: 'Collect 8 stardust shards scattered across the vale \u2014 check beaches, woods and high places.',
    target: null, need: 8, reward: 80 },
  { id: 'summit', title: 'The Ember Peak Festival',
    text: 'Ride or hike past Castle Emberfall and plant the festival banner on Ember Peak (Space at the summit).',
    target: 'peak', reward: 150 },
];

// Palette shared by terrain, buildings and HUD so the style holds together.
export const PALETTE = {
  sea: '#2e7fa8', seaDeep: '#256b91', lake: '#3d97bd', river: '#4aa3c4',
  sand: '#ecd9a3', grass: '#79c25a', grassDry: '#a8c95e', meadow: '#84c95c',
  forestFloor: '#5da34e', rock: '#8d8a99', rockDark: '#767284', snow: '#f4f7fa',
  road: '#e6cf9c', roadEdge: '#cdb27e', roof: '#c95f43', roofTeal: '#2f8f83',
  wall: '#f3e5c8', timber: '#8a5a3b', ink: '#243447',
};

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

// Deterministic hash so terrain, trees and sparkles are identical every run.
export function hash2(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
