// quests.js — the five-quest story chain, the golden route plotted over the
// road graph, and every Space-key interaction: delivering the letter,
// picking moonherbs, lighting the beacon, chests, fishing and the summit.

import { QUESTS, landmark, dist } from './config.js';
import { G, SHARDS, HERBS, CHESTS, FISHING, showBanner, showToast } from './state.js';
import { roadRoute, nearestLandmark } from './terrain.js';
import { nearestNpc, talkTo } from './npcs.js';
import { sfx } from './audio.js';

export const currentQuest = () => QUESTS[G.questIndex] || null;

// Where the golden route leads right now (nearest shard during quest 4).
export function questTarget() {
  const q = currentQuest();
  if (!q) return null;
  if (q.id === 'shards') {
    const left = SHARDS.filter((s) => !s.taken);
    if (!left.length) return null;
    const p = G.player;
    const s = left.reduce((a, b) => (dist(p.x, p.y, a.x, a.y) < dist(p.x, p.y, b.x, b.y) ? a : b));
    return { x: s.x, y: s.y, name: 'Stardust shard' };
  }
  const l = landmark(q.target);
  return { x: l.x, y: l.y, name: l.name };
}

// Route polyline: player -> nearest landmark -> road graph -> target.
export function questRoute() {
  const t = questTarget();
  if (!t) return [];
  const p = G.player;
  const from = nearestLandmark(p.x, p.y);
  const q = currentQuest();
  const toId = q.id === 'shards' ? nearestLandmark(t.x, t.y).id : q.target;
  const via = roadRoute(from.id, toId) || [];
  const pts = [{ x: p.x, y: p.y }, ...via.map((l) => ({ x: l.x, y: l.y })), { x: t.x, y: t.y }];
  // Drop near-duplicate joints so the dashed line reads cleanly.
  return pts.filter((pt, i) => i === 0 || dist(pt.x, pt.y, pts[i - 1].x, pts[i - 1].y) > 60);
}

function completeQuest() {
  const q = currentQuest();
  if (!q) return;
  G.player.gold += q.reward;
  G.player.fame += 1;
  G.questIndex++;
  sfx.questDone();
  const next = currentQuest();
  if (next) {
    showBanner(`Quest complete: ${q.title}`, `+${q.reward} gold · Next: ${next.title}`);
  } else {
    G.finishedIn = G.time - G.startedAt;
    G.mode = 'victory';
    showBanner('The Ember Peak Festival begins!', 'The whole vale celebrates under the beacon light.');
  }
}

// Checked every frame: arrivals and pickups that need no key press.
export function updateQuests() {
  const q = currentQuest();
  if (!q || G.mode !== 'play') return;
  const p = G.player;
  if (q.id === 'letter' && dist(p.x, p.y, landmark('lighthouse').x, landmark('lighthouse').y) < 150) {
    showToast('Keeper Wren: “Bramble\u2019s letter! But the lamp needs moonherb oil…”');
    completeQuest();
  }
  if (q.id === 'shards' && p.shards >= q.need) completeQuest();
}

// Walking over a shard collects it, whatever the current quest.
export function collectShards() {
  const p = G.player;
  for (const s of SHARDS) {
    if (!s.taken && dist(p.x, p.y, s.x, s.y) < 46) {
      s.taken = true; p.shards++;
      showToast(`Stardust shard collected (${p.shards} carried) ✦`);
      sfx.pickup();
    }
  }
}

// Space key: context interaction, most specific first.
export function interact() {
  const p = G.player, q = currentQuest();
  // Light the beacon (quest 3) at the lighthouse lamp.
  if (q && q.id === 'beacon' && dist(p.x, p.y, landmark('lighthouse').x, landmark('lighthouse').y) < 170) {
    G.beaconLit = true;
    if (G.clock < 18 || G.clock > 6) G.clock = 19.6; // dusk falls for the lighting
    sfx.beacon();
    showBanner('The beacon is lit!', 'Its beam sweeps the Gullcry Sea once more.');
    completeQuest();
    return true;
  }
  // Plant the festival banner on Ember Peak (quest 5).
  if (q && q.id === 'summit' && dist(p.x, p.y, landmark('peak').x, landmark('peak').y) < 170) {
    sfx.beacon();
    completeQuest();
    return true;
  }
  // Pick a moonherb.
  for (const h of HERBS) {
    if (!h.taken && dist(p.x, p.y, h.x, h.y) < 62) {
      h.taken = true; p.herbs++;
      showToast(`Moonherb gathered (${p.herbs} of 5) ❀`);
      sfx.pickup();
      if (q && q.id === 'herbs' && p.herbs >= q.need) completeQuest();
      return true;
    }
  }
  // Open a treasure chest.
  for (const c of CHESTS) {
    if (!c.opened && dist(p.x, p.y, c.x, c.y) < 70) {
      c.opened = true; p.gold += c.gold; G.stats.chests++;
      showToast(`Treasure chest! +${c.gold} gold`);
      sfx.chest();
      return true;
    }
  }
  // Fish at a marked spot.
  for (const f of FISHING) {
    if (dist(p.x, p.y, f.x, f.y) < 110) {
      p.fish++;
      const kinds = ['Mirrorlake trout', 'silver dace', 'ember perch', 'a very proud minnow'];
      showToast(`Caught: ${kinds[Math.floor(Math.random() * kinds.length)]} (${p.fish} fish)`);
      sfx.fish();
      return true;
    }
  }
  // Otherwise, talk to whoever is near.
  const npc = nearestNpc(p.x, p.y);
  if (npc) { talkTo(npc); return true; }
  return false;
}

// What Space would do here, for the HUD prompt (null = nothing).
export function interactPrompt() {
  const p = G.player, q = currentQuest();
  if (q && q.id === 'beacon' && dist(p.x, p.y, landmark('lighthouse').x, landmark('lighthouse').y) < 170)
    return 'Space — light the beacon';
  if (q && q.id === 'summit' && dist(p.x, p.y, landmark('peak').x, landmark('peak').y) < 170)
    return 'Space — plant the festival banner';
  if (HERBS.some((h) => !h.taken && dist(p.x, p.y, h.x, h.y) < 62)) return 'Space — pick moonherb';
  if (CHESTS.some((c) => !c.opened && dist(p.x, p.y, c.x, c.y) < 70)) return 'Space — open chest';
  if (FISHING.some((f) => dist(p.x, p.y, f.x, f.y) < 110)) return 'Space — fish here';
  const npc = nearestNpc(p.x, p.y);
  if (npc) return `Space — talk to ${npc.name}`;
  return null;
}
