// characters.js — drawing people and vehicles: the traveller with swinging
// arms and legs, NPC villagers with speech bubbles, galloping horses and
// sailboats with billowing sails. Chibi proportions read at a glance.

import { G } from './state.js';

function shadow(ctx, x, y, rx) {
  ctx.fillStyle = 'rgba(20,40,30,0.28)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.34, 0, 0, Math.PI * 2); ctx.fill();
}

// One person: legs and arms swing with walkPhase, scarf trails behind.
export function drawPerson(ctx, x, y, opts) {
  const { face = 1, phase = 0, moving = false, tunic = '#c95f43', hat = '#2f8f83',
          skin = '#f0c8a0', scale = 1, scarf = null, name = null } = opts;
  ctx.save();
  ctx.translate(x, y); ctx.scale(face * scale, scale);
  shadow(ctx, 0, 2, 17);
  const swing = moving ? Math.sin(phase) : 0;
  const bob = moving ? Math.abs(Math.cos(phase)) * 3.5 : Math.sin(G.time * 2 + x * 0.01) * 1.2;
  ctx.translate(0, -bob);
  // Legs and boots.
  ctx.strokeStyle = '#4c4238'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -20); ctx.lineTo(-4 + swing * 11, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, -20); ctx.lineTo(5 - swing * 11, -2); ctx.stroke();
  ctx.fillStyle = '#5c4030';
  ctx.fillRect(-9 + swing * 11, -6, 12, 6);
  ctx.fillRect(0 - swing * 11, -6, 12, 6);
  // Tunic body with belt.
  ctx.fillStyle = tunic;
  ctx.beginPath();
  ctx.moveTo(-13, -18); ctx.lineTo(-11, -46); ctx.quadraticCurveTo(0, -52, 11, -46);
  ctx.lineTo(13, -18); ctx.quadraticCurveTo(0, -13, -13, -18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-12, -27, 24, 6);
  ctx.fillStyle = '#e0b13e'; ctx.fillRect(-3, -27, 7, 6);
  // Arms.
  ctx.strokeStyle = tunic; ctx.lineWidth = 7.5;
  ctx.beginPath(); ctx.moveTo(-10, -44); ctx.lineTo(-16 - swing * 8, -26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -44); ctx.lineTo(16 + swing * 8, -26); ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(-16 - swing * 8, -25, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(16 + swing * 8, -25, 4.5, 0, Math.PI * 2); ctx.fill();
  if (scarf) {
    ctx.fillStyle = scarf;
    const flap = Math.sin(G.time * 6 + phase) * 4;
    ctx.beginPath();
    ctx.moveTo(-6, -48); ctx.lineTo(-26, -42 + flap); ctx.lineTo(-24, -33 + flap); ctx.lineTo(-5, -40);
    ctx.closePath(); ctx.fill();
  }
  // Head, hair, hat and face.
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(0, -60, 14.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5c4030';
  ctx.beginPath(); ctx.arc(-2, -66, 13, Math.PI * 0.95, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.ellipse(1, -70, 19, 6, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -71, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#243447';
  ctx.beginPath(); ctx.arc(6, -60, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a05a3a'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(6, -54, 4, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  ctx.fillStyle = 'rgba(240,140,120,0.55)';
  ctx.beginPath(); ctx.arc(11, -55, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (name) {
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(name).width + 16;
    ctx.fillStyle = 'rgba(20,32,44,0.62)';
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 104 * scale, w, 22, 11); ctx.fill();
    ctx.fillStyle = '#fff7e6';
    ctx.fillText(name, x, y - 104 * scale + 16);
  }
}

export function drawSpeechBubble(ctx, x, y, text) {
  ctx.font = '600 16px system-ui, sans-serif';
  const w = Math.min(300, ctx.measureText(text).width + 26);
  const h = 34;
  ctx.fillStyle = 'rgba(255,252,244,0.96)';
  ctx.strokeStyle = 'rgba(60,50,40,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h, w, h, 12); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 2); ctx.lineTo(x + 8, y - 2); ctx.lineTo(x, y + 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#243447'; ctx.textAlign = 'center';
  ctx.fillText(text, x, y - 12, w - 18);
}

export function drawHorse(ctx, x, y, face, phase, moving, ridden) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(face, 1);
  shadow(ctx, 0, 4, 46);
  const gallop = moving ? Math.sin(phase * 1.6) : 0;
  const bob = moving ? Math.abs(Math.sin(phase * 1.6)) * 5 : 0;
  ctx.translate(0, -bob);
  // Legs.
  ctx.strokeStyle = '#7a4a2e'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  const legs = [[-30, gallop], [-18, -gallop], [26, -gallop], [38, gallop]];
  for (const [lx, sw] of legs) {
    ctx.beginPath(); ctx.moveTo(lx, -34); ctx.lineTo(lx + sw * 16, -2); ctx.stroke();
  }
  // Tail.
  ctx.strokeStyle = '#4c2f1c'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-46, -58);
  ctx.quadraticCurveTo(-64, -40 + gallop * 6, -58, -12); ctx.stroke();
  // Body.
  ctx.fillStyle = '#9a6238';
  ctx.beginPath(); ctx.ellipse(0, -52, 50, 25, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.ellipse(-6, -62, 38, 14, 0, 0, Math.PI * 2); ctx.fill();
  // Saddle blanket.
  ctx.fillStyle = '#c94f38'; ctx.fillRect(-20, -76, 40, 26);
  ctx.fillStyle = '#e0b13e'; ctx.fillRect(-20, -56, 40, 5);
  ctx.fillStyle = '#6e4a2f'; ctx.fillRect(-15, -80, 30, 10);
  // Neck, head, mane, ear.
  ctx.fillStyle = '#9a6238';
  ctx.beginPath();
  ctx.moveTo(34, -66); ctx.lineTo(58, -98); ctx.lineTo(76, -90); ctx.lineTo(52, -48);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(72, -92, 21, 12, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a2e';
  ctx.beginPath(); ctx.ellipse(88, -84, 9, 7, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4c2f1c';
  ctx.beginPath();
  ctx.moveTo(58, -100); ctx.quadraticCurveTo(38, -84, 34, -58); ctx.lineTo(46, -60);
  ctx.quadraticCurveTo(50, -82, 66, -94); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(56, -102); ctx.lineTo(60, -116); ctx.lineTo(66, -103); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#243447';
  ctx.beginPath(); ctx.arc(68, -96, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (!ridden) drawVehicleTag(ctx, x, y - 128, 'E — ride');
}

export function drawBoat(ctx, x, y, face, moving, ridden) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(face * 1.28, 1.28);
  const bob = Math.sin(G.time * 2.1 + x * 0.01) * 3;
  const tilt = Math.sin(G.time * 1.7 + y * 0.01) * 0.03 + (moving ? 0.02 : 0);
  ctx.rotate(tilt); ctx.translate(0, bob);
  ctx.fillStyle = 'rgba(16,50,70,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 16, 58, 14, 0, 0, Math.PI * 2); ctx.fill();
  // Hull.
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath();
  ctx.moveTo(-56, -6); ctx.lineTo(58, -6); ctx.lineTo(40, 18); ctx.lineTo(-38, 18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a97a4e'; ctx.fillRect(-56, -13, 114, 9);
  ctx.strokeStyle = 'rgba(70,44,24,0.6)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-50, 4); ctx.lineTo(50, 4); ctx.stroke();
  // Mast and billowing sail with an ember sun.
  ctx.strokeStyle = '#5c4030'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(2, -8); ctx.lineTo(2, -118); ctx.stroke();
  const billow = 16 + Math.sin(G.time * 2.6) * 5 + (moving ? 10 : 0);
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath();
  ctx.moveTo(6, -114);
  ctx.quadraticCurveTo(6 + 52 + billow, -72, 6, -22);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(160,130,90,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#e07840';
  ctx.beginPath(); ctx.arc(26, -68, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath(); ctx.arc(26, -68, 6, 0, Math.PI * 2); ctx.fill();
  // Pennant.
  const wave = Math.sin(G.time * 6) * 4;
  ctx.fillStyle = '#c94f38';
  ctx.beginPath(); ctx.moveTo(2, -118); ctx.lineTo(30, -112 + wave); ctx.lineTo(2, -105); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (!ridden) drawVehicleTag(ctx, x, y - 148, 'E — sail');
}

function drawVehicleTag(ctx, x, y, text) {
  ctx.font = 'bold 15px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = 'rgba(20,32,44,0.66)';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 12, w, 24, 12); ctx.fill();
  ctx.fillStyle = '#ffe9a3'; ctx.textAlign = 'center';
  ctx.fillText(text, x, y + 5);
}
