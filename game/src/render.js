// render.js — drawing the world: terrain tiles with soft biome colours,
// animated water, road ribbons, the golden quest route, trees and rocks,
// collectibles, then every character and landmark sorted by depth.
// Day/night tint, rain, fog, drifting cloud shadows and birds finish it.

import { G, SHARDS, HERBS, CHESTS, FISHING } from './state.js';
import { WORLD, VIEW, LANDMARKS, PALETTE as P, clamp, hash2, dist } from './config.js';
import { TILES, DECOR, COLS, ROADS, RIVER } from './terrain.js';
import { LANDMARK_DRAW } from './landmarks.js';
import { drawPerson, drawSpeechBubble, drawHorse, drawBoat } from './characters.js';
import { NPCS } from './npcs.js';
import { VEHICLES, WAKE } from './vehicles.js';
import { questRoute, questTarget } from './quests.js';

const BIOME_COLORS = {
  sea: P.sea, lake: P.lake, river: P.river, sand: P.sand, grass: P.grass,
  drygrass: P.grassDry, forest: P.forestFloor, rock: P.rock, snow: P.snow,
};
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) * f, 0, 255), g = clamp(((n >> 8) & 255) * f, 0, 255), b = clamp((n & 255) * f, 0, 255);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
export const worldToScreen = (x, y) => ({
  x: (x - G.cam.x) * G.cam.zoom + VIEW.w / 2,
  y: (y - G.cam.y) * G.cam.zoom + VIEW.h / 2,
});

export function drawWorld(ctx) {
  const { cam } = G;
  ctx.fillStyle = P.seaDeep;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.save();
  ctx.translate(VIEW.w / 2, VIEW.h / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  const hw = VIEW.w / 2 / cam.zoom + 90, hh = VIEW.h / 2 / cam.zoom + 90;
  const x0 = cam.x - hw, x1 = cam.x + hw, y0 = cam.y - hh, y1 = cam.y + hh;

  drawTerrain(ctx, x0, y0, x1, y1);
  drawRoute(ctx);
  drawWake(ctx);
  drawCollectibles(ctx, x0, y0, x1, y1);
  drawEntities(ctx, x0, y0, x1, y1);
  drawQuestMarker(ctx);
  drawNavPin(ctx);
  ctx.restore();

  drawCloudShadows(ctx);
  drawDayNight(ctx);
  drawWeather(ctx);
  drawBirds(ctx);
}

// Terrain and roads are painted once into an off-screen layer at half
// scale, then blitted each frame — smooth even zoomed out over the vale.
let terrainLayer = null;
function buildTerrainLayer() {
  const S = 0.5;
  terrainLayer = document.createElement('canvas');
  terrainLayer.width = WORLD.w * S; terrainLayer.height = WORLD.h * S;
  const c = terrainLayer.getContext('2d');
  c.scale(S, S);
  const T = WORLD.tile;
  for (let ty = 0; ty < 95; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const tile = TILES[ty * COLS + tx];
      let color = BIOME_COLORS[tile.biome];
      if (tile.biome === 'grass' && tile.shade > 0.8) color = P.meadow;
      const f = 0.972 + tile.shade * 0.05 + (tile.biome === 'rock' || tile.biome === 'snow' ? tile.elev * 0.08 : 0);
      c.fillStyle = shade(color, f);
      c.fillRect(tx * T - 1, ty * T - 1, T + 2, T + 2);
      if (tile.biome === 'grass' && tile.shade < 0.16) {
        c.strokeStyle = 'rgba(60,130,50,0.6)'; c.lineWidth = 2;
        const gx = tx * T + 8 + tile.shade * 120, gy = ty * T + 26;
        c.beginPath();
        c.moveTo(gx, gy); c.lineTo(gx - 3, gy - 9);
        c.moveTo(gx + 6, gy); c.lineTo(gx + 8, gy - 11);
        c.stroke();
      }
    }
  }
  // River highlight down the middle.
  c.strokeStyle = 'rgba(190,230,245,0.35)';
  c.lineWidth = 16; c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath();
  RIVER.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
  drawRoads(c, 0, 0, WORLD.w, WORLD.h);
}

function drawTerrain(ctx, x0, y0, x1, y1) {
  if (!terrainLayer) buildTerrainLayer();
  const S = 0.5;
  const sx0 = Math.max(0, x0), sy0 = Math.max(0, y0);
  const sx1 = Math.min(WORLD.w, x1), sy1 = Math.min(WORLD.h, y1);
  if (sx1 > sx0 && sy1 > sy0) {
    ctx.drawImage(terrainLayer, sx0 * S, sy0 * S, (sx1 - sx0) * S, (sy1 - sy0) * S,
                  sx0, sy0, sx1 - sx0, sy1 - sy0);
  }
  // Animated water sparkle when close enough to see it.
  if (G.cam.zoom < 0.55) return;
  const T = WORLD.tile;
  const tx0 = clamp(Math.floor(x0 / T), 0, COLS - 1), tx1 = clamp(Math.floor(x1 / T), 0, COLS - 1);
  const ty0 = clamp(Math.floor(y0 / T), 0, 94), ty1 = clamp(Math.floor(y1 / T), 0, 94);
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const tile = TILES[ty * COLS + tx];
      if (tile.biome !== 'sea' && tile.biome !== 'lake' && tile.biome !== 'river') continue;
      const tw = Math.sin(G.time * 1.8 + tx * 1.7 + ty * 2.3);
      if (tw > 0.55) {
        ctx.fillStyle = `rgba(255,255,255,${(tw - 0.55) * 0.55})`;
        ctx.fillRect(tx * T + 6 + tile.shade * 20, ty * T + 10 + tile.shade * 18, 13, 3);
      }
    }
  }
}

function drawRoads(ctx, x0, y0, x1, y1) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const pass of [[52, P.roadEdge], [42, P.road]]) {
    ctx.strokeStyle = pass[1]; ctx.lineWidth = pass[0];
    for (const road of ROADS) {
      ctx.beginPath();
      road.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
  }
  // Stepping-stone dashes along the road centres.
  ctx.fillStyle = 'rgba(160,130,84,0.5)';
  for (const road of ROADS) {
    for (let i = 0; i < road.pts.length; i += 2) {
      const [x, y] = road.pts[i];
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      ctx.beginPath(); ctx.ellipse(x, y, 7, 4.5, hash2(x, y) * 3, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// The golden dashed route to the quest target, marching toward the goal.
function drawRoute(ctx) {
  if (G.mode === 'title' || G.showRoute === false) return;
  const pts = questRoute();
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,196,64,0.95)';
  ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.setLineDash([4, 26]);
  ctx.lineDashOffset = -G.time * 90;
  ctx.shadowColor = 'rgba(255,170,0,0.8)'; ctx.shadowBlur = 8;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
  // Blue route to the player's own navigation pin.
  if (G.navMark) {
    ctx.save();
    ctx.strokeStyle = 'rgba(90,180,255,0.9)';
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.setLineDash([3, 22]); ctx.lineDashOffset = -G.time * 70;
    ctx.beginPath(); ctx.moveTo(G.player.x, G.player.y); ctx.lineTo(G.navMark.x, G.navMark.y); ctx.stroke();
    ctx.restore();
  }
}

function drawWake(ctx) {
  for (const w of WAKE) {
    ctx.strokeStyle = `rgba(255,255,255,${w.a})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(w.x, w.y, w.r, w.r * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawCollectibles(ctx, x0, y0, x1, y1) {
  const inView = (x, y) => x > x0 - 60 && x < x1 + 60 && y > y0 - 60 && y < y1 + 60;
  for (const s of SHARDS) {
    if (s.taken || !inView(s.x, s.y)) continue;
    const bobY = Math.sin(G.time * 2.4 + s.id * 1.7) * 6;
    const glow = ctx.createRadialGradient(s.x, s.y + bobY - 22, 2, s.x, s.y + bobY - 22, 44);
    glow.addColorStop(0, 'rgba(255,230,150,0.85)'); glow.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(s.x, s.y + bobY - 22, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe9a3';
    star(ctx, s.x, s.y + bobY - 22, 17, 7, G.time * 0.8 + s.id);
    ctx.fillStyle = 'rgba(20,40,30,0.25)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y + 4, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (const h of HERBS) {
    if (h.taken || !inView(h.x, h.y)) continue;
    const pulse = 0.6 + 0.4 * Math.sin(G.time * 3 + h.id * 2);
    ctx.fillStyle = `rgba(170,225,255,${0.35 * pulse})`;
    ctx.beginPath(); ctx.arc(h.x, h.y - 14, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4e7a3a'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(h.x, h.y + 4);
      ctx.quadraticCurveTo(h.x + i * 7, h.y - 12, h.x + i * 11, h.y - 24 - Math.abs(i) * -3);
      ctx.stroke();
    }
    ctx.fillStyle = '#cfeaff';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.arc(h.x + i * 11, h.y - 26 + Math.abs(i) * 3, 5.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const c of CHESTS) {
    if (!inView(c.x, c.y)) continue;
    ctx.fillStyle = 'rgba(20,40,30,0.28)';
    ctx.beginPath(); ctx.ellipse(c.x, c.y + 6, 30, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.opened ? '#7a5a38' : '#9a6238';
    ctx.fillRect(c.x - 26, c.y - 24, 52, 30);
    ctx.fillStyle = c.opened ? '#8a6a42' : '#b57e46';
    if (c.opened) { ctx.save(); ctx.translate(c.x - 26, c.y - 24); ctx.rotate(-0.7); ctx.fillRect(0, -14, 52, 14); ctx.restore(); }
    else ctx.fillRect(c.x - 26, c.y - 38, 52, 15);
    ctx.fillStyle = '#e0b13e';
    ctx.fillRect(c.x - 5, c.y - 30, 10, 16);
    if (!c.opened) {
      const tw = 0.5 + 0.5 * Math.sin(G.time * 3.4 + c.id * 2.2);
      ctx.fillStyle = `rgba(255,233,163,${tw})`;
      star(ctx, c.x + 22, c.y - 44, 9, 4, G.time);
    }
  }
  for (const f of FISHING) {
    if (!inView(f.x, f.y)) continue;
    const r = 16 + ((G.time * 22 + f.x) % 26);
    ctx.strokeStyle = `rgba(255,255,255,${0.65 - (r - 16) / 60})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(f.x, f.y, r, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#e07840';
    ctx.beginPath(); ctx.ellipse(f.x, f.y - 4 + Math.sin(G.time * 2.6 + f.x) * 3, 11, 5, 0.4, 0, Math.PI * 2); ctx.fill();
  }
}
export function star(ctx, x, y, outer, inner, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const a = rot + (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

function drawDecor(ctx, d) {
  const { x, y, s, seed } = d;
  if (d.kind === 'oak' || d.kind === 'pine' || d.kind === 'pineSnow') {
    ctx.fillStyle = 'rgba(20,40,30,0.24)';
    ctx.beginPath(); ctx.ellipse(x + 6 * s, y + 4, 30 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6e4a2f';
    ctx.fillRect(x - 5 * s, y - 34 * s, 10 * s, 36 * s);
    if (d.kind === 'oak') {
      const greens = ['#3f7d3a', '#4c8f42', '#5da34e'];
      [[0, -72, 40], [-28, -52, 28], [28, -54, 29], [0, -46, 30]].forEach(([dx, dy, r], i) => {
        ctx.fillStyle = greens[(i + (seed * 3 | 0)) % 3];
        ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = 'rgba(170,235,140,0.4)';
      ctx.beginPath(); ctx.arc(x - 14 * s, y - 84 * s, 20 * s, 0, Math.PI * 2); ctx.fill();
      if (seed > 0.72) { // apples
        ctx.fillStyle = '#d94f3d';
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.arc(x + (hash2(seed, i) - 0.5) * 62 * s, y - (46 + hash2(i, seed) * 44) * s, 4.5 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const w = (46 - i * 11) * s, top = y - (52 + i * 34) * s;
        ctx.fillStyle = ['#2e5d3a', '#35704a', '#3f7d52'][i];
        ctx.beginPath();
        ctx.moveTo(x - w, top + 40 * s); ctx.lineTo(x, top); ctx.lineTo(x + w, top + 40 * s);
        ctx.closePath(); ctx.fill();
        if (d.kind === 'pineSnow') {
          ctx.fillStyle = 'rgba(244,247,250,0.9)';
          ctx.beginPath();
          ctx.moveTo(x - w * 0.45, top + 18 * s); ctx.lineTo(x, top); ctx.lineTo(x + w * 0.45, top + 18 * s);
          ctx.closePath(); ctx.fill();
        }
      }
    }
  } else if (d.kind === 'rock') {
    ctx.fillStyle = 'rgba(20,40,30,0.22)';
    ctx.beginPath(); ctx.ellipse(x, y + 4, 26 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8d8a99';
    ctx.beginPath();
    ctx.moveTo(x - 24 * s, y); ctx.lineTo(x - 12 * s, y - 30 * s); ctx.lineTo(x + 8 * s, y - 38 * s);
    ctx.lineTo(x + 24 * s, y - 12 * s); ctx.lineTo(x + 20 * s, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(x - 12 * s, y - 30 * s); ctx.lineTo(x + 8 * s, y - 38 * s); ctx.lineTo(x + 4 * s, y); ctx.lineTo(x - 8 * s, y);
    ctx.closePath(); ctx.fill();
  } else if (d.kind === 'flowers') {
    const cols = ['#e86a92', '#ffd97a', '#ffffff', '#b48ce0'];
    for (let i = 0; i < 6; i++) {
      const fx = x + (hash2(seed, i * 3) - 0.5) * 52, fy = y + (hash2(i * 7, seed) - 0.5) * 30;
      ctx.strokeStyle = '#4c8f42'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 9); ctx.stroke();
      ctx.fillStyle = cols[(i + (seed * 9 | 0)) % 4];
      ctx.beginPath(); ctx.arc(fx, fy - 12, 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath(); ctx.arc(fx, fy - 12, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  } else if (d.kind === 'bush') {
    ctx.fillStyle = '#5da34e';
    ctx.beginPath(); ctx.arc(x, y - 14 * s, 20 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x - 16 * s, y - 8 * s, 14 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 16 * s, y - 8 * s, 14 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(170,235,140,0.45)';
    ctx.beginPath(); ctx.arc(x - 6 * s, y - 22 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
  } else if (d.kind === 'reed') {
    ctx.strokeStyle = '#6f9a4e'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      const sway = Math.sin(G.time * 1.8 + x * 0.05 + i) * 4;
      ctx.beginPath(); ctx.moveTo(x + i * 7, y);
      ctx.quadraticCurveTo(x + i * 7, y - 22, x + i * 7 + sway, y - 38);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a5a3b';
    ctx.fillRect(x - 3, y - 44, 6, 14);
  }
}

// Everything with height, painter-sorted by ground y.
function drawEntities(ctx, x0, y0, x1, y1) {
  const items = [];
  const farOut = G.cam.zoom < 0.5;
  for (const d of DECOR) {
    if (farOut && (d.kind === 'flowers' || d.kind === 'bush' || d.kind === 'reed')) continue;
    if (d.x > x0 - 80 && d.x < x1 + 80 && d.y > y0 - 60 && d.y < y1 + 160)
      items.push({ y: d.y, draw: () => drawDecor(ctx, d) });
  }
  for (const l of LANDMARKS) {
    if (l.x > x0 - 420 && l.x < x1 + 420 && l.y > y0 - 300 && l.y < y1 + 420)
      items.push({ y: l.y + (l.id === 'bridge' ? -40 : 60), draw: () => LANDMARK_DRAW[l.id](ctx, l.x, l.y) });
  }
  for (const v of VEHICLES) {
    const ridden = G.player.vehicle === v;
    items.push({
      y: v.y + 6,
      draw: () => (v.kind === 'boat'
        ? drawBoat(ctx, v.x, v.y, v.face, ridden && G.player.moving, ridden)
        : drawHorse(ctx, v.x, v.y, v.face, G.player.walkPhase, ridden && G.player.moving, ridden)),
    });
  }
  for (const n of NPCS) {
    if (n.x < x0 - 120 || n.x > x1 + 120 || n.y < y0 - 120 || n.y > y1 + 160) continue;
    items.push({
      y: n.y,
      draw: () => {
        const near = dist(G.player.x, G.player.y, n.x, n.y) < 340;
        drawPerson(ctx, n.x, n.y, {
          face: n.face, phase: n.walkPhase, moving: n.moving,
          tunic: n.tunic, hat: n.hat, skin: n.skin, name: near ? n.name : null,
        });
        if (n.bubbleT > 0) drawSpeechBubble(ctx, n.x, n.y - 118, n.lines[n.lineIdx % n.lines.length]);
      },
    });
  }
  const p = G.player;
  items.push({
    y: p.y + (p.vehicle ? 14 : 2),
    draw: () => {
      const lift = p.vehicle ? (p.vehicle.kind === 'boat' ? -16 : -52) : 0;
      drawPerson(ctx, p.x + (p.vehicle && p.vehicle.kind === 'boat' ? -22 * p.face : 0), p.y + lift, {
        face: p.face, phase: p.walkPhase, moving: p.moving && !p.vehicle,
        tunic: '#c95f43', hat: '#2f8f83', scarf: '#ffd97a', scale: 1.12,
      });
    },
  });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();
}

// A pillar of golden light over the quest target, visible across the vale.
function drawQuestMarker(ctx) {
  if (G.mode === 'title') return;
  const t = questTarget();
  if (!t) return;
  const pulse = 0.5 + 0.5 * Math.sin(G.time * 3);
  const grad = ctx.createLinearGradient(0, t.y - 340, 0, t.y);
  grad.addColorStop(0, 'rgba(255,214,90,0)');
  grad.addColorStop(1, `rgba(255,214,90,${0.34 + pulse * 0.2})`);
  ctx.fillStyle = grad;
  ctx.fillRect(t.x - 26, t.y - 340, 52, 340);
  ctx.strokeStyle = `rgba(255,196,64,${0.7 + pulse * 0.3})`;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(t.x, t.y + 6, 52 + pulse * 14, 20 + pulse * 5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffcf4d';
  const bobY = Math.sin(G.time * 3.2) * 8;
  ctx.beginPath();
  ctx.moveTo(t.x - 20, t.y - 150 + bobY); ctx.lineTo(t.x + 20, t.y - 150 + bobY); ctx.lineTo(t.x, t.y - 112 + bobY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,80,0,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff7e6';
  ctx.font = 'bold 30px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('!', t.x, t.y - 128 + bobY);
}

function drawNavPin(ctx) {
  if (!G.navMark) return;
  const { x, y } = G.navMark;
  const bobY = Math.sin(G.time * 3.6) * 6;
  ctx.fillStyle = 'rgba(20,40,60,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 4, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3d9be9';
  ctx.beginPath(); ctx.arc(x, y - 44 + bobY, 19, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 13, y - 32 + bobY); ctx.lineTo(x + 13, y - 32 + bobY); ctx.lineTo(x, y - 2 + bobY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x, y - 44 + bobY, 8, 0, Math.PI * 2); ctx.fill();
}

// --- atmosphere -------------------------------------------------------------
function drawCloudShadows(ctx) {
  ctx.fillStyle = 'rgba(30,60,80,0.10)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 397 + G.time * 14) % (VIEW.w + 480)) - 240;
    const cy = 90 + ((i * 173) % 620);
    ctx.beginPath(); ctx.ellipse(cx, cy, 190, 52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 110, cy + 18, 130, 40, 0, 0, Math.PI * 2); ctx.fill();
  }
}

// Night darkness factor 0 (noon) .. 1 (midnight), with dawn/dusk warmth.
export function darkness() {
  const h = G.clock;
  if (h > 7.5 && h < 17.5) return 0;
  if (h >= 17.5 && h < 20) return (h - 17.5) / 2.5;
  if (h >= 20 || h < 5) return 1;
  return 1 - (h - 5) / 2.5;
}
function drawDayNight(ctx) {
  const d = darkness();
  if (d <= 0.01) return;
  ctx.fillStyle = `rgba(16,24,64,${d * 0.42})`;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const dusk = (G.clock > 17 && G.clock < 20) || (G.clock > 5 && G.clock < 8);
  if (dusk) {
    ctx.fillStyle = 'rgba(255,140,70,0.13)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  if (d > 0.55) { // stars
    ctx.fillStyle = `rgba(255,255,240,${(d - 0.55) * 1.6})`;
    for (let i = 0; i < 90; i++) {
      const sx = hash2(i, 31) * VIEW.w, sy = hash2(17, i) * VIEW.h * 0.7;
      const tw = 0.6 + 0.4 * Math.sin(G.time * 2 + i * 2.4);
      ctx.globalAlpha = tw;
      ctx.fillRect(sx, sy, 2.4, 2.4);
    }
    ctx.globalAlpha = 1;
    // Moon.
    ctx.fillStyle = '#f6f1d8';
    ctx.beginPath(); ctx.arc(VIEW.w - 150, 92, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(16,24,64,0.85)';
    ctx.beginPath(); ctx.arc(VIEW.w - 136, 84, 26, 0, Math.PI * 2); ctx.fill();
  }
  // Warm light pools around the player and lit windows at night.
  const p = worldToScreen(G.player.x, G.player.y);
  const glow = ctx.createRadialGradient(p.x, p.y - 40, 10, p.x, p.y - 40, 230);
  glow.addColorStop(0, `rgba(255,214,130,${d * 0.3})`);
  glow.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(p.x - 230, p.y - 270, 460, 460);
}

function drawWeather(ctx) {
  if (G.weather === 'rain') {
    ctx.strokeStyle = 'rgba(190,220,245,0.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const rx = (hash2(i, 3) * (VIEW.w + 200) + G.time * 260) % (VIEW.w + 200) - 100;
      const ry = (hash2(5, i) * VIEW.h + G.time * 780) % VIEW.h;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 24);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,90,120,0.16)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  } else if (G.weather === 'fog') {
    for (let i = 0; i < 7; i++) {
      const fx = ((i * 311 + G.time * 22) % (VIEW.w + 560)) - 280;
      const fy = 80 + ((i * 149) % 660);
      const grad = ctx.createRadialGradient(fx, fy, 20, fx, fy, 300);
      grad.addColorStop(0, 'rgba(235,242,246,0.34)');
      grad.addColorStop(1, 'rgba(235,242,246,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(fx - 300, fy - 300, 600, 600);
    }
  }
}

function drawBirds(ctx) {
  if (darkness() > 0.4) return;
  ctx.strokeStyle = 'rgba(36,52,71,0.75)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const bx = ((i * 263 + G.time * (26 + i * 4)) % (VIEW.w + 160)) - 80;
    const by = 70 + ((i * 97) % 240) + Math.sin(G.time * 1.4 + i * 2) * 14;
    const flap = Math.sin(G.time * 9 + i * 1.8) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
}
