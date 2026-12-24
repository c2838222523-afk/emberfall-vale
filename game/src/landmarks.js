// landmarks.js — drawing the places that pull you forward: the village,
// Gullcry Lighthouse, the stone bridge, Barleywind Mill, Castle Emberfall,
// the dock, the farm, standing stones and the Ember Peak summit flag.
// All vector shapes, oblique 2.5D: walls below, roofs lifted toward the sky.

import { G } from './state.js';
import { PALETTE as P, hash2 } from './config.js';

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(20,40,30,0.22)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function house(ctx, x, y, w, h, roof, seed) {
  shadow(ctx, x, y + 6, w * 0.62, 14);
  ctx.fillStyle = P.wall;
  ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = 'rgba(138,90,59,0.55)';
  ctx.fillRect(x - w / 2, y - h, 5, h); ctx.fillRect(x + w / 2 - 5, y - h, 5, h);
  ctx.fillRect(x - w / 2, y - 6, w, 6);
  // Roof: two slabs meeting at a ridge.
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 12, y - h); ctx.lineTo(x, y - h - w * 0.52); ctx.lineTo(x + w / 2 + 12, y - h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(x, y - h - w * 0.52); ctx.lineTo(x + w / 2 + 12, y - h); ctx.lineTo(x, y - h);
  ctx.closePath(); ctx.fill();
  // Door and glowing windows.
  ctx.fillStyle = P.timber;
  ctx.fillRect(x - 9, y - 34, 18, 34);
  const lit = G.clock > 17.5 || G.clock < 6.5;
  ctx.fillStyle = lit ? '#ffd97a' : '#9fc6d8';
  ctx.fillRect(x - w / 2 + 12, y - h + 16, 15, 15);
  ctx.fillRect(x + w / 2 - 27, y - h + 16, 15, 15);
  if (seed > 0.5) { // chimney with drifting smoke
    ctx.fillStyle = '#9a8f8a'; ctx.fillRect(x + w * 0.22, y - h - w * 0.42, 13, 26);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 3; i++) {
      const t = (G.time * 0.35 + i / 3 + seed) % 1;
      ctx.beginPath();
      ctx.arc(x + w * 0.22 + 6 + t * 26, y - h - w * 0.42 - t * 44, 6 + t * 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawVillage(ctx, x, y) {
  // Plaza, well, market stalls and houses ring the green.
  ctx.fillStyle = '#e9d8ab';
  ctx.beginPath(); ctx.ellipse(x, y + 30, 230, 120, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#dcc491';
  ctx.beginPath(); ctx.ellipse(x, y + 30, 170, 86, 0, 0, Math.PI * 2); ctx.fill();
  const roofs = [P.roof, P.roofTeal, '#b8452f', '#7a4fa3', P.roof, '#d97742'];
  const spots = [[-190, -60], [-70, -120], [90, -125], [205, -55], [-215, 70], [225, 75]];
  spots.forEach(([dx, dy], i) => house(ctx, x + dx, y + dy, 92 + (i % 3) * 14, 66, roofs[i], hash2(i, 3)));
  // Well at the centre.
  shadow(ctx, x, y + 42, 34, 10);
  ctx.fillStyle = '#8d8a99'; ctx.beginPath(); ctx.ellipse(x, y + 34, 30, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3d97bd'; ctx.beginPath(); ctx.ellipse(x, y + 32, 22, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.timber; ctx.fillRect(x - 28, y - 14, 6, 48); ctx.fillRect(x + 22, y - 14, 6, 48);
  ctx.fillStyle = P.roof;
  ctx.beginPath(); ctx.moveTo(x - 38, y - 12); ctx.lineTo(x, y - 40); ctx.lineTo(x + 38, y - 12); ctx.closePath(); ctx.fill();
  // Festival bunting between poles.
  for (const [ax, ay, bx, by] of [[x - 150, y + 90, x, y - 30], [x, y - 30, x + 160, y + 95]]) {
    ctx.strokeStyle = 'rgba(60,50,40,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 34, bx, by); ctx.stroke();
    const cols = ['#c95f43', '#e0b13e', '#2f8f83', '#7a4fa3'];
    for (let i = 1; i < 8; i++) {
      const t = i / 8, u = 1 - t;
      const px = u * u * ax + 2 * u * t * ((ax + bx) / 2) + t * t * bx;
      const py = u * u * ay + 2 * u * t * ((ay + by) / 2 + 34) + t * t * by;
      ctx.fillStyle = cols[i % 4];
      ctx.beginPath(); ctx.moveTo(px - 7, py); ctx.lineTo(px + 7, py); ctx.lineTo(px, py + 15); ctx.closePath(); ctx.fill();
    }
  }
  // Stable where Bramble waits.
  house(ctx, x + 185, y + 190, 110, 52, '#8a5a3b', 0.2);
}

export function drawLighthouse(ctx, x, y) {
  shadow(ctx, x, y + 8, 62, 16);
  // Keeper's cottage.
  house(ctx, x + 105, y + 55, 86, 58, '#b8452f', 0.8);
  // Striped tower, tapered.
  const topY = y - 235, baseW = 46, topW = 30;
  for (let i = 0; i < 6; i++) {
    const t0 = i / 6, t1 = (i + 1) / 6;
    const y0 = y - t0 * 235, y1 = y - t1 * 235;
    const w0 = baseW + (topW - baseW) * t0, w1 = baseW + (topW - baseW) * t1;
    ctx.fillStyle = i % 2 ? '#f6f1e3' : '#c94f38';
    ctx.beginPath();
    ctx.moveTo(x - w0, y0); ctx.lineTo(x + w0, y0); ctx.lineTo(x + w1, y1); ctx.lineTo(x - w1, y1);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + baseW, y); ctx.lineTo(x + topW, topY); ctx.lineTo(x, topY); ctx.closePath(); ctx.fill();
  // Gallery, lamp room and cap.
  ctx.fillStyle = '#39445c'; ctx.fillRect(x - 40, topY - 10, 80, 12);
  const lit = G.beaconLit;
  ctx.fillStyle = lit ? '#ffe9a3' : '#b9d4de';
  ctx.fillRect(x - 24, topY - 46, 48, 36);
  ctx.strokeStyle = '#39445c'; ctx.lineWidth = 4; ctx.strokeRect(x - 24, topY - 46, 48, 36);
  ctx.fillStyle = '#c94f38';
  ctx.beginPath(); ctx.moveTo(x - 34, topY - 46); ctx.lineTo(x, topY - 82); ctx.lineTo(x + 34, topY - 46); ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.timber; ctx.fillRect(x - 11, y - 40, 22, 40);
  if (lit) {
    // Rotating twin beams.
    const a = G.time * 0.55;
    for (const dir of [a, a + Math.PI]) {
      const grad = ctx.createLinearGradient(x, topY - 28, x + Math.cos(dir) * 560, topY - 28 + Math.sin(dir) * 150);
      grad.addColorStop(0, 'rgba(255,233,163,0.5)');
      grad.addColorStop(1, 'rgba(255,233,163,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x, topY - 28);
      ctx.lineTo(x + Math.cos(dir - 0.09) * 560, topY - 28 + Math.sin(dir - 0.09) * 170);
      ctx.lineTo(x + Math.cos(dir + 0.09) * 560, topY - 28 + Math.sin(dir + 0.09) * 170);
      ctx.closePath(); ctx.fill();
    }
    const glow = ctx.createRadialGradient(x, topY - 28, 4, x, topY - 28, 90);
    glow.addColorStop(0, 'rgba(255,240,180,0.85)'); glow.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, topY - 28, 90, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawBridge(ctx, x, y) {
  // Stone arch deck over the River Aurel, parapets and lamp posts.
  ctx.save();
  ctx.translate(x, y); ctx.rotate(-0.1);
  shadow(ctx, 0, 26, 165, 30);
  ctx.fillStyle = '#9b968c';
  ctx.beginPath(); ctx.ellipse(0, 8, 196, 40, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b5aea0';
  ctx.beginPath(); ctx.ellipse(0, 0, 196, 38, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9c2b2';
  ctx.beginPath(); ctx.ellipse(0, -3, 178, 31, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,84,74,0.5)'; ctx.lineWidth = 3;
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath(); ctx.moveTo(i * 24, -34 + Math.abs(i) * 2.4); ctx.lineTo(i * 24, 30 - Math.abs(i) * 2.4); ctx.stroke();
  }
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#8d877b'; ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(0, side * 30, 160, 26, 0, side < 0 ? Math.PI : 0, side < 0 ? Math.PI * 2 : Math.PI);
    ctx.stroke();
  }
  for (const dx of [-120, 0, 120]) {
    ctx.fillStyle = '#39445c'; ctx.fillRect(dx - 3, -58, 6, 34);
    const lit = G.clock > 17.5 || G.clock < 6.5;
    ctx.fillStyle = lit ? '#ffd97a' : '#d8e6ec';
    ctx.beginPath(); ctx.arc(dx, -64, 8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawWindmill(ctx, x, y) {
  shadow(ctx, x, y + 8, 66, 16);
  house(ctx, x + 120, y + 70, 88, 58, P.roofTeal, 0.7);
  // Tapered stone tower.
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath(); ctx.moveTo(x - 44, y); ctx.lineTo(x + 44, y); ctx.lineTo(x + 28, y - 165); ctx.lineTo(x - 28, y - 165); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 44, y); ctx.lineTo(x + 28, y - 165); ctx.lineTo(x, y - 165); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a4a2e';
  ctx.beginPath(); ctx.moveTo(x - 38, y - 162); ctx.lineTo(x, y - 215); ctx.lineTo(x + 38, y - 162); ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.timber; ctx.fillRect(x - 12, y - 44, 24, 44);
  ctx.fillStyle = G.clock > 17.5 || G.clock < 6.5 ? '#ffd97a' : '#9fc6d8';
  ctx.fillRect(x - 10, y - 118, 20, 24);
  // Four sails turning in the peak wind.
  const hubY = y - 172, a = G.time * 0.7;
  ctx.strokeStyle = '#6e4a2f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const ang = a + (i * Math.PI) / 2;
    const ex = x + Math.cos(ang) * 118, ey = hubY + Math.sin(ang) * 118;
    ctx.beginPath(); ctx.moveTo(x, hubY); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = 'rgba(250,244,224,0.92)';
    const px = Math.cos(ang + Math.PI / 2), py = Math.sin(ang + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * 34, hubY + Math.sin(ang) * 34);
    ctx.lineTo(ex, ey);
    ctx.lineTo(ex + px * 30, ey + py * 30);
    ctx.lineTo(x + Math.cos(ang) * 34 + px * 30, hubY + Math.sin(ang) * 34 + py * 30);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#39445c';
  ctx.beginPath(); ctx.arc(x, hubY, 11, 0, Math.PI * 2); ctx.fill();
  // Wheat field stripes.
  ctx.strokeStyle = 'rgba(224,177,62,0.75)'; ctx.lineWidth = 5;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 240 + i * 8, y + 150 + i * 26);
    ctx.quadraticCurveTo(x - 60, y + 120 + i * 26, x + 190, y + 160 + i * 24);
    ctx.stroke();
  }
}

export function drawCastle(ctx, x, y) {
  shadow(ctx, x, y + 14, 190, 34);
  const wall = '#b9b4c4', dark = '#9892a8';
  // Curtain wall with battlements.
  ctx.fillStyle = wall; ctx.fillRect(x - 165, y - 105, 330, 105);
  ctx.fillStyle = dark;
  for (let i = 0; i < 11; i++) ctx.fillRect(x - 165 + i * 31, y - 124, 18, 20);
  // Gatehouse.
  ctx.fillStyle = '#4a3b2c';
  ctx.beginPath(); ctx.moveTo(x - 30, y); ctx.lineTo(x - 30, y - 58);
  ctx.quadraticCurveTo(x, y - 86, x + 30, y - 58); ctx.lineTo(x + 30, y); ctx.closePath(); ctx.fill();
  // Corner towers with conical roofs and pennants.
  for (const dx of [-165, 165]) {
    ctx.fillStyle = wall; ctx.fillRect(x + dx - 38, y - 195, 76, 195);
    ctx.fillStyle = 'rgba(0,0,0,0.13)'; ctx.fillRect(x + dx, y - 195, 38, 195);
    ctx.fillStyle = '#5b6b8c';
    ctx.beginPath(); ctx.moveTo(x + dx - 50, y - 192); ctx.lineTo(x + dx, y - 268); ctx.lineTo(x + dx + 50, y - 192); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#39445c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + dx, y - 268); ctx.lineTo(x + dx, y - 300); ctx.stroke();
    const wave = Math.sin(G.time * 4 + dx) * 5;
    ctx.fillStyle = '#c94f38';
    ctx.beginPath(); ctx.moveTo(x + dx, y - 300); ctx.lineTo(x + dx + 40, y - 291 + wave); ctx.lineTo(x + dx, y - 282); ctx.closePath(); ctx.fill();
    ctx.fillStyle = G.clock > 17.5 || G.clock < 6.5 ? '#ffd97a' : '#39445c';
    ctx.fillRect(x + dx - 8, y - 160, 16, 26);
  }
  // Central keep.
  ctx.fillStyle = '#c6c0d2'; ctx.fillRect(x - 72, y - 235, 144, 140);
  ctx.fillStyle = dark;
  for (let i = 0; i < 5; i++) ctx.fillRect(x - 72 + i * 30, y - 254, 18, 20);
  ctx.fillStyle = '#5b6b8c';
  ctx.beginPath(); ctx.moveTo(x - 84, y - 232); ctx.lineTo(x, y - 308); ctx.lineTo(x + 84, y - 232); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#39445c'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y - 308); ctx.lineTo(x, y - 346); ctx.stroke();
  const wave = Math.sin(G.time * 4) * 6;
  ctx.fillStyle = '#e0b13e';
  ctx.beginPath(); ctx.moveTo(x, y - 346); ctx.lineTo(x + 52, y - 335 + wave); ctx.lineTo(x, y - 324); ctx.closePath(); ctx.fill();
  ctx.fillStyle = G.clock > 17.5 || G.clock < 6.5 ? '#ffd97a' : '#39445c';
  for (const dx of [-42, 0, 42]) ctx.fillRect(x + dx - 8, y - 205, 16, 28);
  // Ember crest banner over the gate.
  ctx.fillStyle = '#c94f38'; ctx.fillRect(x - 20, y - 148, 40, 56);
  ctx.fillStyle = '#ffe9a3';
  ctx.beginPath(); ctx.arc(x, y - 122, 11, 0, Math.PI * 2); ctx.fill();
}

export function drawDock(ctx, x, y) {
  // Timber pier reaching into Mirrorlake, crates, barrels and a rowboat sign.
  ctx.fillStyle = '#a97a4e';
  ctx.fillRect(x - 26, y - 120, 52, 150);
  ctx.strokeStyle = 'rgba(90,58,32,0.6)'; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath(); ctx.moveTo(x - 26, y - 112 + i * 19); ctx.lineTo(x + 26, y - 112 + i * 19); ctx.stroke();
  }
  ctx.fillStyle = '#7a5433';
  for (const [dx, dy] of [[-30, -110], [24, -110], [-30, -30], [24, -30], [-30, 22], [24, 22]])
    ctx.fillRect(x + dx, y + dy, 9, 26);
  house(ctx, x + 105, y + 45, 84, 56, '#3d7ea6', 0.3);
  ctx.fillStyle = '#b98a58';
  ctx.fillRect(x - 78, y + 8, 30, 30); ctx.fillRect(x - 72, y - 20, 24, 24);
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath(); ctx.ellipse(x + 62, y + 26, 15, 19, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 92, y + 30, 15, 19, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawFarm(ctx, x, y) {
  // Red barn, silo, crop rows and a fence.
  house(ctx, x - 40, y + 20, 150, 92, '#b8452f', 0.1);
  ctx.fillStyle = '#c9ccd4'; ctx.fillRect(x + 95, y - 130, 52, 150);
  ctx.fillStyle = '#9aa0ac';
  ctx.beginPath(); ctx.ellipse(x + 121, y - 130, 26, 13, 0, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,40,0.8)'; ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(x - 230, y + 90 + i * 30);
    ctx.quadraticCurveTo(x, y + 66 + i * 30, x + 230, y + 92 + i * 30); ctx.stroke();
  }
  ctx.strokeStyle = P.timber; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 240, y + 70); ctx.lineTo(x + 240, y + 70); ctx.stroke();
  for (let i = 0; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(x - 240 + i * 48, y + 54); ctx.lineTo(x - 240 + i * 48, y + 84); ctx.stroke(); }
}

export function drawStones(ctx, x, y) {
  shadow(ctx, x, y + 12, 110, 24);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const sx = x + Math.cos(a) * 92, sy = y + Math.sin(a) * 46;
    const hgt = 58 + hash2(i, 11) * 46;
    ctx.fillStyle = i % 2 ? '#8d8a99' : '#7b7789';
    ctx.beginPath();
    ctx.moveTo(sx - 17, sy); ctx.lineTo(sx - 12, sy - hgt); ctx.lineTo(sx + 10, sy - hgt - 8); ctx.lineTo(sx + 17, sy);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.moveTo(sx - 12, sy - hgt); ctx.lineTo(sx + 10, sy - hgt - 8); ctx.lineTo(sx + 4, sy); ctx.lineTo(sx - 6, sy); ctx.closePath(); ctx.fill();
  }
  // Rune glow at the centre.
  const pulse = 0.5 + 0.5 * Math.sin(G.time * 2.2);
  ctx.fillStyle = `rgba(150,220,255,${0.25 + pulse * 0.3})`;
  ctx.beginPath(); ctx.ellipse(x, y + 4, 34 + pulse * 8, 15 + pulse * 4, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawSummit(ctx, x, y) {
  shadow(ctx, x, y + 8, 70, 16);
  // Cairn of stones and the festival banner pole.
  ctx.fillStyle = '#8d8a99';
  ctx.beginPath(); ctx.ellipse(x, y, 52, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7b7789';
  ctx.beginPath(); ctx.ellipse(x, y - 16, 36, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5c4030'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.lineTo(x, y - 150); ctx.stroke();
  const planted = G.questIndex >= 5;
  const wave = Math.sin(G.time * 5) * 7;
  ctx.fillStyle = planted ? '#e0b13e' : 'rgba(224,177,62,0.45)';
  ctx.beginPath();
  ctx.moveTo(x, y - 150); ctx.lineTo(x + 86, y - 134 + wave); ctx.lineTo(x + 70, y - 112 + wave); ctx.lineTo(x, y - 104);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c94f38';
  ctx.beginPath(); ctx.arc(x + 30, y - 128 + wave * 0.5, 10, 0, Math.PI * 2); ctx.fill();
  if (planted) {
    for (let i = 0; i < 14; i++) {
      const t = (G.time * 0.4 + hash2(i, 5)) % 1;
      ctx.fillStyle = ['#c95f43', '#e0b13e', '#2f8f83', '#7a4fa3'][i % 4];
      ctx.fillRect(x - 90 + hash2(i, 9) * 180, y - 170 + t * 170, 7, 10);
    }
  }
}

export function drawGroveShrine(ctx, x, y) {
  // A great old oak over the moonherb grove, lanterns in its branches.
  shadow(ctx, x, y + 10, 95, 22);
  ctx.fillStyle = '#6e4a2f';
  ctx.beginPath();
  ctx.moveTo(x - 22, y); ctx.quadraticCurveTo(x - 12, y - 90, x - 30, y - 130);
  ctx.lineTo(x + 26, y - 130); ctx.quadraticCurveTo(x + 14, y - 80, x + 24, y);
  ctx.closePath(); ctx.fill();
  const blobs = [[0, -185, 92], [-78, -140, 62], [78, -142, 64], [-38, -215, 58], [44, -218, 56]];
  for (const [dx, dy, r] of blobs) {
    ctx.fillStyle = '#3f7d3a';
    ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(140,220,120,0.35)';
    ctx.beginPath(); ctx.arc(x + dx - r * 0.3, y + dy - r * 0.35, r * 0.55, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 6; i++) {
    const lx = x - 90 + i * 36, ly = y - 118 + Math.sin(G.time * 2 + i) * 4;
    ctx.strokeStyle = 'rgba(60,50,40,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, ly - 26); ctx.lineTo(lx, ly); ctx.stroke();
    ctx.fillStyle = '#ffe9a3';
    ctx.beginPath(); ctx.arc(lx, ly + 7, 8, 0, Math.PI * 2); ctx.fill();
  }
}

export const LANDMARK_DRAW = {
  village: drawVillage, lighthouse: drawLighthouse, bridge: drawBridge,
  grove: drawGroveShrine, windmill: drawWindmill, castle: drawCastle,
  peak: drawSummit, dock: drawDock, farm: drawFarm, shrine: drawStones,
};
