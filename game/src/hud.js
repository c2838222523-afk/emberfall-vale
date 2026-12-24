// hud.js — everything readable at a glance: the quest card with distance
// and direction arrow, gold/shard/herb/fish counters, stamina bar, clock
// and weather, region banners, toasts and the controls hint bar.

import { G } from './state.js';
import { VIEW, clamp, dist } from './config.js';
import { currentQuest, questTarget, interactPrompt } from './quests.js';
import { nearestVehicle } from './vehicles.js';
import { star } from './render.js';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = 'rgba(20,32,44,0.72)';
  ctx.strokeStyle = 'rgba(255,233,163,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}
function wrapText(ctx, text, x, y, maxW, lineH, maxLines = 3) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH);
      line = word; lines++;
      if (lines >= maxLines) return lines;
    } else line = test;
  }
  if (line && lines < maxLines) { ctx.fillText(line, x, y + lines * lineH); lines++; }
  return lines;
}

export function drawHud(ctx) {
  drawQuestCard(ctx);
  drawStats(ctx);
  drawClock(ctx);
  drawControlsBar(ctx);
  drawPrompts(ctx);
  drawBanners(ctx);
}

function drawQuestCard(ctx) {
  const q = currentQuest();
  const x = 18, y = 18, w = 408;
  panel(ctx, x, y, w, q ? 166 : 92);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(q ? `QUEST ${G.questIndex + 1} OF 5` : 'ALL QUESTS COMPLETE', x + 18, y + 28);
  if (!q) {
    ctx.fillStyle = '#fff7e6'; ctx.font = 'bold 23px Georgia, serif';
    ctx.fillText('Hero of Emberfall Vale', x + 18, y + 60);
    return;
  }
  ctx.fillStyle = '#fff7e6'; ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText(q.title, x + 18, y + 60);
  ctx.font = '500 16.5px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,247,230,0.92)';
  wrapText(ctx, q.text, x + 18, y + 86, w - 36, 20, 3);
  // Distance + direction arrow to the target.
  const t = questTarget();
  if (t) {
    const p = G.player;
    const d = Math.round(dist(p.x, p.y, t.x, t.y) / 10);
    const ang = Math.atan2(t.y - p.y, t.x - p.x);
    const ax = x + 34, ay = y + 146;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
    ctx.fillStyle = '#ffcf4d';
    ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-9, 9); ctx.lineTo(-4, 0); ctx.lineTo(-9, -9); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffe9a3'; ctx.font = 'bold 17px system-ui, sans-serif';
    let progress = '';
    if (q.id === 'herbs') progress = ` · Moonherbs ${p.herbs}/5`;
    if (q.id === 'shards') progress = ` · Shards ${p.shards}/8`;
    ctx.fillText(`${t.name} — ${d} m${progress}`, x + 58, y + 152);
  }
}

function drawStats(ctx) {
  const p = G.player;
  const x = 18, y = VIEW.h - 154;
  panel(ctx, x, y, 408, 100);
  ctx.textAlign = 'left';
  // Stamina bar.
  ctx.fillStyle = '#fff7e6'; ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(p.vehicle ? (p.vehicle.kind === 'boat' ? 'SAILING' : 'RIDING') : 'STAMINA', x + 18, y + 26);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(x + 104, y + 14, 282, 15, 7); ctx.fill();
  const frac = p.vehicle ? 1 : p.stamina / 100;
  ctx.fillStyle = frac > 0.3 ? '#7ed957' : '#e86a5a';
  ctx.beginPath(); ctx.roundRect(x + 104, y + 14, 282 * clamp(frac, 0, 1), 15, 7); ctx.fill();
  // Counters: gold, shards, herbs, fish, fame.
  const items = [
    ['●', '#ffcf4d', `${p.gold} gold`],
    ['✦', '#ffe9a3', `${p.shards} shards`],
    ['❀', '#a8dcff', `${p.herbs} herbs`],
    ['><>', '#8fd0e8', `${p.fish} fish`],
    ['★', '#ffb3c8', `${p.fame} fame`],
  ];
  ctx.font = 'bold 15px system-ui, sans-serif';
  let cx = x + 16;
  for (const [glyph, color, label] of items) {
    ctx.fillStyle = color;
    ctx.fillText(glyph, cx, y + 60);
    cx += ctx.measureText(glyph).width + 6;
    ctx.fillStyle = '#fff7e6';
    ctx.fillText(label, cx, y + 60);
    cx += ctx.measureText(label).width + 12;
  }
  ctx.font = '500 15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,247,230,0.8)';
  ctx.fillText(p.vehicle ? `Aboard: ${p.vehicle.name}` : 'On foot — E mounts boats & horses', x + 18, y + 86);
}

function drawClock(ctx) {
  const x = VIEW.w / 2 - 118, y = 18;
  panel(ctx, x, y, 236, 56);
  const h = Math.floor(G.clock), m = Math.floor((G.clock - h) * 60);
  const label = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const daypart = G.clock < 5 ? 'Night' : G.clock < 8 ? 'Dawn' : G.clock < 12 ? 'Morning'
    : G.clock < 17 ? 'Afternoon' : G.clock < 20 ? 'Dusk' : 'Night';
  const weatherIcon = G.weather === 'rain' ? 'Rain' : G.weather === 'fog' ? 'Fog' : 'Clear';
  const isDay = G.clock > 6.5 && G.clock < 18.5;
  // Sun / moon dial.
  ctx.fillStyle = isDay ? '#ffcf4d' : '#f6f1d8';
  ctx.beginPath(); ctx.arc(x + 34, y + 28, 14, 0, Math.PI * 2); ctx.fill();
  if (!isDay) {
    ctx.fillStyle = 'rgba(20,32,44,0.9)';
    ctx.beginPath(); ctx.arc(x + 41, y + 23, 12, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = '#ffcf4d'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + G.time * 0.15;
      ctx.beginPath();
      ctx.moveTo(x + 34 + Math.cos(a) * 18, y + 28 + Math.sin(a) * 18);
      ctx.lineTo(x + 34 + Math.cos(a) * 23, y + 28 + Math.sin(a) * 23);
      ctx.stroke();
    }
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff7e6'; ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(label, x + 62, y + 36);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,247,230,0.85)';
  ctx.fillText(`${daypart} · ${weatherIcon}`, x + 132, y + 35);
}

function drawControlsBar(ctx) {
  const text = 'WASD move · Shift sprint · Space interact · E boat/horse · M map · Click set pin · Wheel zoom · N sound';
  ctx.font = '600 16px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 36;
  const x = VIEW.w / 2 - w / 2, y = VIEW.h - 44;
  panel(ctx, x, y, w, 32, 16);
  ctx.fillStyle = 'rgba(255,247,230,0.95)'; ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.w / 2, y + 22);
}

function drawPrompts(ctx) {
  const p = G.player;
  let prompt = interactPrompt();
  if (!prompt) {
    if (p.vehicle) prompt = p.vehicle.kind === 'boat' ? 'E — step ashore' : 'E — dismount';
    else {
      const v = nearestVehicle(p.x, p.y, 95);
      if (v) prompt = v.kind === 'boat' ? `E — sail the ${v.name}` : `E — ride ${v.name}`;
    }
  }
  if (!prompt) return;
  ctx.font = 'bold 19px system-ui, sans-serif';
  const w = ctx.measureText(prompt).width + 40;
  const x = VIEW.w / 2 - w / 2, y = VIEW.h - 108;
  ctx.fillStyle = 'rgba(255,207,77,0.95)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 40, 20); ctx.fill();
  ctx.fillStyle = '#4a3200'; ctx.textAlign = 'center';
  ctx.fillText(prompt, VIEW.w / 2, y + 27);
}

function drawBanners(ctx) {
  ctx.textAlign = 'center';
  if (G.regionT > 0) {
    const a = clamp(G.regionT / 1.2, 0, 1) * clamp((3.2 - G.regionT) / 0.4 + 0.2, 0, 1);
    ctx.globalAlpha = clamp(a, 0, 1);
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillStyle = 'rgba(20,32,44,0.55)';
    const w = ctx.measureText(G.region).width + 70;
    ctx.beginPath(); ctx.roundRect(VIEW.w / 2 - w / 2, 92, w, 58, 16); ctx.fill();
    ctx.fillStyle = '#fff7e6';
    ctx.fillText(G.region, VIEW.w / 2, 133);
    ctx.globalAlpha = 1;
  }
  if (G.banner) {
    const t = G.banner.t;
    const a = clamp(Math.min(t, 3.6 - t + 0.3), 0, 1);
    ctx.globalAlpha = a;
    panel(ctx, VIEW.w / 2 - 340, 168, 680, G.banner.sub ? 104 : 76, 18);
    ctx.fillStyle = '#ffcf4d';
    star(ctx, VIEW.w / 2 - 292, 206, 17, 8, G.time);
    star(ctx, VIEW.w / 2 + 292, 206, 17, 8, -G.time);
    ctx.fillStyle = '#fff7e6'; ctx.font = 'bold 31px Georgia, serif';
    ctx.fillText(G.banner.text, VIEW.w / 2, 216, 560);
    if (G.banner.sub) {
      ctx.font = '600 18px system-ui, sans-serif';
      ctx.fillStyle = '#ffe9a3';
      ctx.fillText(G.banner.sub, VIEW.w / 2, 248, 620);
    }
    ctx.globalAlpha = 1;
  }
  if (G.toast) {
    const a = clamp(G.toast.t, 0, 1);
    ctx.globalAlpha = a;
    ctx.font = '600 18px system-ui, sans-serif';
    const w = Math.min(880, ctx.measureText(G.toast.text).width + 44);
    panel(ctx, VIEW.w / 2 - w / 2, VIEW.h - 162, w, 40, 20);
    ctx.fillStyle = '#fff7e6';
    ctx.fillText(G.toast.text, VIEW.w / 2, VIEW.h - 136, w - 30);
    ctx.globalAlpha = 1;
  }
}
