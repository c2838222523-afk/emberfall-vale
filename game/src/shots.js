// shots.js — deterministic screenshot scenes (?shot=1..4) used to capture the
// entry's screenshots from the real game, plus a ?selftest=1 logic check
// that walks the whole quest chain and reports into the page title.

import { G, resetWorld, SHARDS, HERBS } from './state.js';
import { landmark } from './config.js';
import { VEHICLES, resetVehicles, toggleVehicle } from './vehicles.js';
import { NPCS } from './npcs.js';
import { interact, updateQuests } from './quests.js';

function place(x, y, zoom, clock, weather = 'clear') {
  G.mode = 'play';
  G.player.x = x; G.player.y = y;
  G.player.vx = 0; G.player.vy = 0; G.player.face = 1;
  G.cam.x = x; G.cam.y = y; G.cam.zoom = zoom;
  G.clock = clock; G.weather = weather;
  G.regionT = 0; G.banner = null; G.toast = null;
  // Reveal the whole map for map screenshots and a lived-in feel.
  G.explored.fill(1);
}

export function applyShot(n) {
  resetWorld(); resetVehicles();
  G.shot = n;
  G.time = 12.35; // fixed animation phase for repeatable frames
  if (n === 1) {
    // Cover panorama: traveller in the village, lighthouse west, castle and
    // snowy Ember Peak east, golden route and minimap all in frame.
    place(2520, 2400, 0.28, 10.2);
    G.cam.x = 2500; G.cam.y = 1850;
    G.player.moving = true; G.player.walkPhase = 1.2;
    const pip = NPCS.find((npc) => npc.name === 'Child Pip');
    pip.x = 2380; pip.y = 2530;
    G.region = 'Emberfall Vale'; G.regionT = 2.6;
  } else if (n === 2) {
    // On foot crossing the Old Stone Bridge, route arrow and an NPC chat.
    G.questIndex = 0;
    place(2010, 1915, 1.12, 11.4);
    G.cam.x = 1960; G.cam.y = 1840;
    G.player.moving = true; G.player.walkPhase = 2.1; G.player.face = -1;
    G.player.vx = -180;
    const rue = NPCS.find((npc) => npc.name === 'Herbalist Rue');
    rue.x = 1845; rue.y = 1825; rue.face = 1; rue.bubbleT = 9; rue.lineIdx = 0;
    G.navMark = { x: 1450, y: 830 };
  } else if (n === 3) {
    // Sailing Mirrorlake toward the dock, windmill and village beyond.
    G.questIndex = 2; G.beaconLit = false; G.player.herbs = 5;
    place(1250, 2280, 0.6, 16.8);
    G.cam.x = 1350; G.cam.y = 2000;
    const boat = VEHICLES[0];
    boat.x = G.player.x; boat.y = G.player.y; boat.face = 1;
    G.player.vehicle = boat; G.player.moving = true; G.player.vx = 240;
    G.navMark = { x: 2550, y: 2350 };
  } else if (n === 4) {
    // The full map: every landmark named, roads, route and legend.
    G.questIndex = 3; G.player.shards = 5; G.beaconLit = true;
    for (let i = 0; i < 5; i++) SHARDS[i].taken = true;
    place(2900, 2050, 1, 13.5);
    G.player.x = 2900; G.player.y = 2050;
    G.mode = 'map';
  }
}

// Logic self-check: teleport through the quest chain and verify each step,
// vehicle mounting and map mode. Result lands in document.title.
export function runSelfTest() {
  const results = [];
  const check = (name, ok) => results.push(`${name}:${ok ? 'ok' : 'FAIL'}`);
  resetWorld(); resetVehicles();
  G.mode = 'play'; G.startedAt = G.time;
  // Quest 1: arrive at the lighthouse.
  G.player.x = landmark('lighthouse').x; G.player.y = landmark('lighthouse').y;
  updateQuests();
  check('letter', G.questIndex === 1);
  // Quest 2: pick five moonherbs via interact.
  for (let i = 0; i < 5; i++) {
    G.player.x = HERBS[i].x; G.player.y = HERBS[i].y;
    interact();
  }
  check('herbs', G.questIndex === 2 && G.player.herbs === 5);
  // Quest 3: light the beacon at the lighthouse.
  G.player.x = landmark('lighthouse').x; G.player.y = landmark('lighthouse').y;
  interact();
  check('beacon', G.questIndex === 3 && G.beaconLit);
  // Quest 4: eight shards completes via updateQuests.
  G.player.shards = 8;
  updateQuests();
  check('shards', G.questIndex === 4);
  // Quest 5: plant the banner on the summit -> victory.
  G.player.x = landmark('peak').x; G.player.y = landmark('peak').y;
  interact();
  check('summit-victory', G.questIndex === 5 && G.mode === 'victory');
  G.mode = 'play';
  // Mount and dismount the village horse.
  G.player.x = VEHICLES[2].x + 30; G.player.y = VEHICLES[2].y;
  check('mount-horse', toggleVehicle() && G.player.vehicle === VEHICLES[2]);
  check('dismount', toggleVehicle() && !G.player.vehicle);
  // Sail the lake boat.
  G.player.x = VEHICLES[0].x; G.player.y = VEHICLES[0].y + 40;
  check('mount-boat', toggleVehicle() && G.player.vehicle === VEHICLES[0]);
  toggleVehicle();
  // Interact with nothing nearby must not throw.
  G.player.x = 2550; G.player.y = 2350;
  interact();
  check('interact-safe', true);
  const failed = results.filter((r) => r.endsWith('FAIL'));
  document.title = failed.length ? `SELFTEST FAIL ${results.join(' ')}` : `SELFTEST OK ${results.join(' ')}`;
  return results;
}
