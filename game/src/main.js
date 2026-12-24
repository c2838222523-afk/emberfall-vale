// main.js — Emberfall Vale entry point: canvas setup, the game loop,
// day/night and weather cycles, title panorama, and wiring every system
// (player, NPCs, vehicles, quests, HUD, maps) together.

import { G, resetWorld, showBanner } from './state.js';
import { VIEW, clamp } from './config.js';
import { installInput, ui } from './input.js';
import { updatePlayer, updateCamera } from './player.js';
import { updateNpcs } from './npcs.js';
import { syncVehicle, updateWake, resetVehicles } from './vehicles.js';
import { updateQuests, collectShards } from './quests.js';
import { drawWorld } from './render.js';
import { drawMinimap, drawFullMap } from './minimap.js';
import { drawHud } from './hud.js';
import { drawTitle, drawVictory } from './screens.js';
import { initAudio, updateAmbience, sfx } from './audio.js';
import { applyShot, runSelfTest } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function startGame() {
  resetWorld(); resetVehicles();
  G.mode = 'play';
  G.startedAt = G.time;
  G.cam.x = G.player.x; G.cam.y = G.player.y - 40; G.cam.zoom = 1;
  G.region = 'Emberfall Village'; G.regionT = 3.2;
  showBanner('Quest 1: A Letter for the Keeper', 'Follow the golden route west, over the Old Stone Bridge.');
  status.textContent = 'Quest 1: carry the letter to Gullcry Lighthouse.';
  initAudio(); sfx.questDone();
}
ui.onStart = startGame;
ui.onRestart = startGame;
installInput(canvas);

// Screenshot scenes and the logic self-test (?shot=1..4, ?selftest=1).
const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 4) applyShot(shot);
if (params.get('selftest')) {
  try { runSelfTest(); } catch (err) { document.title = `SELFTEST ERROR ${err.message}`; }
  if (shot) applyShot(shot);
}
window.addEventListener('error', (e) => { document.title = `ERROR ${e.message}`; });

const DAY_LENGTH = 300; // seconds per full day/night cycle
function updateClockAndWeather(dt) {
  if (G.shot) return; // screenshot scenes keep their staged light
  G.clock = (G.clock + (dt / DAY_LENGTH) * 24) % 24;
  G.weatherT -= dt;
  if (G.weatherT <= 0) {
    G.weatherT = 55 + Math.random() * 70;
    const roll = Math.random();
    G.weather = roll < 0.62 ? 'clear' : roll < 0.82 ? 'rain' : 'fog';
  }
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!G.shot) G.time += dt;
  else G.time += dt * 0.25; // gentle motion in staged scenes

  if (G.mode === 'title') {
    // Slow panorama pan across the vale behind the title.
    const t = G.time * 0.045;
    G.cam.x = 2650 + Math.sin(t) * 780;
    G.cam.y = 1980 + Math.cos(t * 0.8) * 330;
    G.cam.zoom = 0.52;
    updateNpcs(dt);
  } else if (G.mode === 'play' && !G.shot) {
    updatePlayer(dt);
    syncVehicle(dt);
    updateNpcs(dt);
    updateQuests();
    collectShards();
    updateCamera(dt);
    if (G.navMark && Math.hypot(G.player.x - G.navMark.x, G.player.y - G.navMark.y) < 46) {
      G.navMark = null;
    }
  } else if (G.mode === 'victory') {
    updateNpcs(dt);
    G.cam.zoom = clamp(G.cam.zoom + dt * 0.05, 0, 0.62);
  }
  updateClockAndWeather(dt);
  updateWake(dt);
  updateAmbience(dt);
  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
  if (G.toast) { G.toast.t -= dt; if (G.toast.t <= 0) G.toast = null; }

  // Letterbox the 1280x800 stage into any window size.
  const scale = Math.min(canvas.width / VIEW.w, canvas.height / VIEW.h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#10222f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate((canvas.width - VIEW.w * scale) / 2, (canvas.height - VIEW.h * scale) / 2);
  ctx.scale(scale, scale);
  ctx.beginPath(); ctx.rect(0, 0, VIEW.w, VIEW.h); ctx.clip();

  drawWorld(ctx);
  if (G.mode === 'title') drawTitle(ctx);
  else if (G.mode === 'map') drawFullMap(ctx);
  else if (G.mode === 'victory') drawVictory(ctx);
  else { drawMinimap(ctx); drawHud(ctx); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
