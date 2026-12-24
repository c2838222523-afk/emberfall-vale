// input.js — keyboard and mouse: WASD/arrows move, Shift sprints, Space
// interacts, E mounts a vehicle, M opens the map, N mutes, wheel zooms,
// and clicking the world drops a blue navigation pin with its own route.

import { G, showToast } from './state.js';
import { VIEW, clamp } from './config.js';
import { interact } from './quests.js';
import { toggleVehicle, nearestVehicle } from './vehicles.js';
import { initAudio, setMuted, sfx } from './audio.js';

export const ui = { startButton: null, restartButton: null, onStart: null, onRestart: null };

export function screenToWorld(sx, sy) {
  return {
    x: G.cam.x + (sx - VIEW.w / 2) / G.cam.zoom,
    y: G.cam.y + (sy - VIEW.h / 2) / G.cam.zoom,
  };
}
const inRect = (x, y, r) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

export function installInput(canvas) {
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) e.preventDefault();
    initAudio();
    if (e.repeat) return;
    G.keys.add(key === ' ' ? 'space' : key);
    if (key === 'shift') G.keys.add('shift');

    if (G.mode === 'title' && (key === 'enter' || key === ' ')) { ui.onStart && ui.onStart(); return; }
    if (G.mode === 'victory' && (key === 'enter' || key === ' ')) { ui.onRestart && ui.onRestart(); return; }
    if (key === 'm' && (G.mode === 'play' || G.mode === 'map')) {
      G.mode = G.mode === 'map' ? 'play' : 'map';
      sfx.ui();
      return;
    }
    if (key === 'escape' && G.mode === 'map') { G.mode = 'play'; return; }
    if (key === 'n') { setMuted(!G.muted); showToast(G.muted ? 'Sound off (N)' : 'Sound on (N)'); return; }
    if (key === 'q' && G.mode === 'play') {
      G.showRoute = G.showRoute === false;
      showToast(G.showRoute ? 'Golden quest route shown (Q)' : 'Golden quest route hidden — navigate by map and landmarks (Q)');
      sfx.ui();
      return;
    }
    if (G.mode !== 'play') return;
    if (key === ' ') interact();
    if (key === 'e') {
      if (!toggleVehicle()) {
        const v = nearestVehicle(G.player.x, G.player.y, 260);
        showToast(v ? `The ${v.name} is nearby — walk closer and press E.` : 'No boat or horse nearby. Horses wait at the village and mill; boats at the docks.');
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    G.keys.delete(key === ' ' ? 'space' : key);
    if (key === 'shift') G.keys.delete('shift');
  });
  window.addEventListener('blur', () => G.keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    G.mouse.x = ((e.clientX - r.left) / r.width) * VIEW.w;
    G.mouse.y = ((e.clientY - r.top) / r.height) * VIEW.h;
  });
  canvas.addEventListener('click', (e) => {
    initAudio();
    const r = canvas.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * VIEW.w;
    const sy = ((e.clientY - r.top) / r.height) * VIEW.h;
    if (G.mode === 'title' && inRect(sx, sy, ui.startButton)) { ui.onStart && ui.onStart(); return; }
    if (G.mode === 'victory' && inRect(sx, sy, ui.restartButton)) { ui.onRestart && ui.onRestart(); return; }
    if (G.mode === 'play') {
      const w = screenToWorld(sx, sy);
      G.navMark = { x: clamp(w.x, 40, 5160), y: clamp(w.y, 40, 3760) };
      showToast('Navigation pin set — follow the blue route. Click again to move it.');
      sfx.ui();
    }
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    G.cam.zoom = clamp(G.cam.zoom * (e.deltaY < 0 ? 1.1 : 0.9), 0.45, 1.7);
  }, { passive: false });
}
