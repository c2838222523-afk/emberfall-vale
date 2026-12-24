// minimap.js — the corner minimap and the full-screen map (M). Both are
// painted from the same tile grid the world is built from, so the map always
// matches the terrain; roads, landmark icons, the golden quest route, the
// navigation pin and explored fog are layered on top.

import { G } from './state.js';
import { WORLD, VIEW, LANDMARKS, PALETTE as P, clamp } from './config.js';
import { TILES, COLS, ROADS } from './terrain.js';
import { questRoute, questTarget } from './quests.js';

const BIOME_COLORS = {
  sea: '#2e7fa8', lake: '#3d97bd', river: '#4aa3c4', sand: '#ecd9a3',
  grass: '#79c25a', drygrass: '#a8c95e', forest: '#4c8f42', rock: '#8d8a99', snow: '#f4f7fa',
};

// Pre-rendered parchment terrain, one pixel per world tile.
let terrainImg = null;
function buildTerrainImage() {
  terrainImg = document.createElement('canvas');
  terrainImg.width = COLS; terrainImg.height = 95;
  const c = terrainImg.getContext('2d');
  for (let ty = 0; ty < 95; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const t = TILES[ty * COLS + tx];
      c.fillStyle = t.road && t.biome !== 'sea' ? P.road : BIOME_COLORS[t.biome];
      c.fillRect(tx, ty, 1, 1);
    }
  }
}
const sx = (x, rx, rw) => rx + (x / WORLD.w) * rw;
const sy = (y, ry, rh) => ry + (y / WORLD.h) * rh;

function drawMapBase(ctx, rx, ry, rw, rh, fog) {
  if (!terrainImg) buildTerrainImage();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(rx, ry, rw, rh, 14); ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(terrainImg, rx, ry, rw, rh);
  // Roads.
  ctx.strokeStyle = 'rgba(255,248,225,0.9)';
  ctx.lineWidth = Math.max(2, rw / 260); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const road of ROADS) {
    ctx.beginPath();
    road.pts.forEach(([x, y], i) => (i ? ctx.lineTo(sx(x, rx, rw), sy(y, ry, rh)) : ctx.moveTo(sx(x, rx, rw), sy(y, ry, rh))));
    ctx.stroke();
  }
  // Explored fog on the full map.
  if (fog) {
    ctx.fillStyle = 'rgba(24,36,54,0.55)';
    const cw = rw / 65, ch = rh / 48;
    for (let j = 0; j < 48; j++) for (let i = 0; i < 65; i++) {
      if (!G.explored[j * 65 + i]) ctx.fillRect(rx + i * cw, ry + j * ch, cw + 1, ch + 1);
    }
  }
  // Golden quest route.
  const pts = questRoute();
  if (pts.length > 1 && G.mode !== 'title') {
    ctx.strokeStyle = '#ffbe2e'; ctx.lineWidth = Math.max(3, rw / 200);
    ctx.setLineDash([2, 9]); ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(sx(p.x, rx, rw), sy(p.y, ry, rh)) : ctx.moveTo(sx(p.x, rx, rw), sy(p.y, ry, rh))));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (G.navMark) {
    ctx.fillStyle = '#3d9be9';
    ctx.beginPath(); ctx.arc(sx(G.navMark.x, rx, rw), sy(G.navMark.y, ry, rh), 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(sx(G.navMark.x, rx, rw), sy(G.navMark.y, ry, rh), 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(36,52,71,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(rx, ry, rw, rh, 14); ctx.stroke();
}

function drawPlayerArrow(ctx, x, y, r) {
  const p = G.player;
  const ang = p.moving ? Math.atan2(p.vy, p.vx) : (p.face > 0 ? 0 : Math.PI);
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#243447'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(r, 0); ctx.lineTo(-r * 0.75, r * 0.65); ctx.lineTo(-r * 0.35, 0); ctx.lineTo(-r * 0.75, -r * 0.65);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function drawMinimap(ctx) {
  const rw = 248, rh = 182, rx = VIEW.w - rw - 18, ry = 18;
  ctx.fillStyle = 'rgba(20,32,44,0.55)';
  ctx.beginPath(); ctx.roundRect(rx - 6, ry - 6, rw + 12, rh + 34, 16); ctx.fill();
  drawMapBase(ctx, rx, ry, rw, rh, false);
  // Landmark dots.
  for (const l of LANDMARKS) {
    ctx.fillStyle = '#fff7e6';
    ctx.strokeStyle = '#243447'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(sx(l.x, rx, rw), sy(l.y, ry, rh), 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  const t = questTarget();
  if (t && G.mode !== 'title') {
    const pulse = 0.5 + 0.5 * Math.sin(G.time * 4);
    ctx.fillStyle = '#ffcf4d';
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx(t.x, rx, rw), sy(t.y, ry, rh), 8 + pulse * 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5c3d00'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('!', sx(t.x, rx, rw), sy(t.y, ry, rh) + 5);
  }
  drawPlayerArrow(ctx, sx(G.player.x, rx, rw), sy(G.player.y, ry, rh), 10);
  ctx.fillStyle = '#fff7e6'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('EMBERFALL VALE', rx + 2, ry + rh + 24);
  ctx.textAlign = 'right';
  ctx.fillText('M — map', rx + rw - 2, ry + rh + 24);
  // North arrow.
  ctx.fillStyle = '#fff7e6';
  ctx.beginPath();
  ctx.moveTo(rx + rw - 14, ry + 8); ctx.lineTo(rx + rw - 7, ry + 24); ctx.lineTo(rx + rw - 21, ry + 24);
  ctx.closePath(); ctx.fill();
  ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('N', rx + rw - 14, ry + 38);
}

export function drawFullMap(ctx) {
  ctx.fillStyle = 'rgba(14,24,38,0.78)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const rw = 940, rh = 686, rx = 42, ry = 62;
  ctx.fillStyle = '#f3e5c8';
  ctx.beginPath(); ctx.roundRect(rx - 14, ry - 48, rw + 28, rh + 74, 18); ctx.fill();
  ctx.fillStyle = '#243447';
  ctx.font = 'bold 34px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('Map of Emberfall Vale', rx, ry - 12);
  ctx.font = '600 17px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText('M / Esc — close', rx + rw, ry - 14);
  drawMapBase(ctx, rx, ry, rw, rh, true);
  // Landmark icons and names.
  ctx.textAlign = 'center';
  for (const l of LANDMARKS) {
    const x = sx(l.x, rx, rw), y = sy(l.y, ry, rh);
    ctx.fillStyle = 'rgba(255,247,230,0.95)';
    ctx.strokeStyle = '#243447'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#243447'; ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(l.icon, x, y + 6);
    ctx.font = 'bold 16px system-ui, sans-serif';
    const w = ctx.measureText(l.name).width + 14;
    const ly = clamp(y + 24, ry + 18, ry + rh - 10);
    ctx.fillStyle = 'rgba(255,247,230,0.88)';
    ctx.beginPath(); ctx.roundRect(x - w / 2, ly - 14, w, 21, 8); ctx.fill();
    ctx.fillStyle = '#243447';
    ctx.fillText(l.name, x, ly + 2);
  }
  const t = questTarget();
  if (t) {
    const pulse = 0.5 + 0.5 * Math.sin(G.time * 4);
    ctx.strokeStyle = '#ffbe2e'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(sx(t.x, rx, rw), sy(t.y, ry, rh), 24 + pulse * 7, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffcf4d';
    ctx.beginPath(); ctx.arc(sx(t.x, rx, rw), sy(t.y, ry, rh), 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5c3d00'; ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('!', sx(t.x, rx, rw), sy(t.y, ry, rh) + 6);
  }
  drawPlayerArrow(ctx, sx(G.player.x, rx, rw), sy(G.player.y, ry, rh), 15);
  // Legend panel.
  const lx = 1010, ly = 62;
  ctx.fillStyle = '#f3e5c8';
  ctx.beginPath(); ctx.roundRect(lx, ly, 228, 686, 18); ctx.fill();
  ctx.fillStyle = '#243447'; ctx.textAlign = 'left';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('Legend', lx + 20, ly + 42);
  const rows = [
    ['#ffbe2e', 'Golden quest route'],
    ['#3d9be9', 'Navigation pin'],
    ['#ffffff', 'You (arrow)'],
    ['#ffcf4d', 'Quest destination'],
    ['#2e7fa8', 'Sea & lake'],
    ['#4c8f42', 'Forest'],
    ['#f4f7fa', 'Snow peak'],
    ['#e6cf9c', 'Roads'],
  ];
  ctx.font = '600 16.5px system-ui, sans-serif';
  rows.forEach(([color, label], i) => {
    const y = ly + 86 + i * 40;
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(36,52,71,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(lx + 20, y - 15, 26, 20, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#243447';
    ctx.fillText(label, lx + 56, y);
  });
  ctx.font = '600 16px system-ui, sans-serif';
  const tips = [
    'Click the world to drop',
    'a blue pin and route.',
    '',
    'Horses: village & mill.',
    'Boats: both docks.',
    '',
    'Dark areas are still',
    'unexplored — go see',
    'what glitters there.',
  ];
  tips.forEach((line, i) => ctx.fillText(line, lx + 20, ly + 396 + i * 24));
  // Compass rose.
  const cx = lx + 114, cy = ly + 648;
  ctx.strokeStyle = '#243447'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#c94f38';
  ctx.beginPath(); ctx.moveTo(cx, cy - 26); ctx.lineTo(cx + 9, cy); ctx.lineTo(cx - 9, cy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#243447'; ctx.font = 'bold 18px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - 34);
}
