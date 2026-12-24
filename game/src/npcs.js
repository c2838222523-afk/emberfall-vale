// npcs.js — the vale's inhabitants: villagers, the lighthouse keeper, the
// miller and a castle guard. They stroll around their home landmark, pause,
// and chat in speech bubbles; Space near one starts a conversation.

import { G, showToast } from './state.js';
import { walkable } from './terrain.js';
import { dist, hash2 } from './config.js';
import { sfx } from './audio.js';

export const NPCS = [
  { name: 'Mayor Bramble', home: [2480, 2300], tunic: '#7a4fa3', hat: '#4c2f6e', skin: '#e8b48c',
    lines: ['The festival banner must reach Ember Peak!', 'Keeper Wren waits for my letter, west past the bridge.', 'Roads are faster than fields, traveller.'] },
  { name: 'Keeper Wren', home: [860, 1490], tunic: '#b8452f', hat: '#f3e5c8', skin: '#c98a5e',
    lines: ['The lamp is dark without moonherb oil.', 'Whisperwood glows at the grove, north of the bridge.', 'Mind the gulls. They judge.'] },
  { name: 'Miller Fen', home: [3380, 2120], tunic: '#2f8f83', hat: '#e6cf9c', skin: '#e8b48c',
    lines: ['Barley the horse loves a gallop to the castle.', 'Wind from the peak today — good milling weather.', 'Stardust fell all over the vale last spring.'] },
  { name: 'Guard Sella', home: [4080, 1260], tunic: '#5b6b8c', hat: '#39445c', skin: '#8a5a3b',
    lines: ['Castle Emberfall stands watch over the vale.', 'The peak path is steep. Follow the road.', 'Plant that banner high, for all to see.'] },
  { name: 'Fisher Moss', home: [1400, 2620], tunic: '#3d7ea6', hat: '#e6cf9c', skin: '#c98a5e',
    lines: ['Mirrorlake trout bite at dawn. Space to cast!', 'Take my skiff if the far shore calls.', 'Something glitters under the bridge pool…'] },
  { name: 'Baker Poppy', home: [2620, 2280], tunic: '#d97742', hat: '#fff4e0', skin: '#f0c8a0',
    lines: ['Fresh barley rolls! The mill keeps us fed.', 'Sunfield Farm grows the sweetest wheat.', 'You look like festival material.'] },
  { name: 'Herbalist Rue', home: [1520, 900], tunic: '#4e7a3a', hat: '#2f4d24', skin: '#e8b48c',
    lines: ['Moonherbs glow silver-blue. Pick five, gently.', 'The Standing Stones hum when stardust is near.', 'Whisperwood keeps its own counsel.'] },
  { name: 'Child Pip', home: [2550, 2480], tunic: '#e0b13e', hat: '#c95f43', skin: '#f0c8a0',
    lines: ['I saw a shard sparkle by the beach!', 'Race you to the windmill! …You have a horse?', 'The lighthouse beam looks like a sword at night.'] },
].map((n, i) => ({
  ...n, id: i, x: n.home[0], y: n.home[1], tx: n.home[0], ty: n.home[1],
  face: 1, walkPhase: hash2(i, 7) * 6, moving: false, pauseT: i * 1.3, lineIdx: 0, bubbleT: 0,
}));

export function updateNpcs(dt) {
  for (const n of NPCS) {
    n.bubbleT = Math.max(0, n.bubbleT - dt);
    const d = dist(n.x, n.y, n.tx, n.ty);
    if (d < 8) {
      n.moving = false;
      n.pauseT -= dt;
      if (n.pauseT <= 0) {
        n.pauseT = 2 + Math.random() * 4;
        const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 190;
        const tx = n.home[0] + Math.cos(a) * r, ty = n.home[1] + Math.sin(a) * r * 0.7;
        if (walkable(tx, ty)) { n.tx = tx; n.ty = ty; }
        if (Math.random() < 0.4) n.bubbleT = 3.2; // idle chatter
      }
    } else {
      n.moving = true;
      const sp = 62 * dt;
      n.x += ((n.tx - n.x) / d) * sp;
      n.y += ((n.ty - n.y) / d) * sp;
      n.face = n.tx >= n.x ? 1 : -1;
      n.walkPhase += dt * 7;
    }
  }
}

export function nearestNpc(x, y, maxDist = 95) {
  let best = null, bd = maxDist;
  for (const n of NPCS) {
    const d = dist(x, y, n.x, n.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

// Space near an NPC: they say their next line in a bubble and a toast.
export function talkTo(npc) {
  npc.bubbleT = 4;
  npc.face = G.player.x >= npc.x ? 1 : -1;
  const line = npc.lines[npc.lineIdx % npc.lines.length];
  npc.lineIdx++;
  showToast(`${npc.name}: “${line}”`);
  sfx.talk();
}
