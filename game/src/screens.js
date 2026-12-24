// screens.js — the title screen over a living panorama of the vale, and the
// festival victory screen with the traveller's final tally.

import { G } from './state.js';
import { VIEW } from './config.js';
import { ui } from './input.js';
import { star } from './render.js';

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(14,26,40,${alpha})`;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}
function bigButton(ctx, x, y, w, h, label) {
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  const pulse = 1 + Math.sin(G.time * 3) * 0.012;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2); ctx.scale(pulse, pulse); ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = hover ? '#ffb62e' : '#ffcf4d';
  ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(0, 0, w, h, h / 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4a3200';
  ctx.font = 'bold 27px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, w / 2, h / 2 + 10);
  ctx.restore();
  return { x, y, w, h };
}

export function drawTitle(ctx) {
  dim(ctx, 0.28);
  ctx.textAlign = 'center';
  // Title with a warm gradient and star accents.
  ctx.fillStyle = '#ffcf4d';
  star(ctx, VIEW.w / 2 - 330, 118, 20, 9, G.time * 0.7);
  star(ctx, VIEW.w / 2 + 330, 118, 20, 9, -G.time * 0.7);
  const grad = ctx.createLinearGradient(0, 60, 0, 150);
  grad.addColorStop(0, '#fff3c4'); grad.addColorStop(1, '#ffb62e');
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(90,55,0,0.65)'; ctx.lineWidth = 7;
  ctx.font = 'bold 86px Georgia, serif';
  ctx.strokeText('Emberfall Vale', VIEW.w / 2, 142);
  ctx.fillText('Emberfall Vale', VIEW.w / 2, 142);
  ctx.font = 'italic 600 25px Georgia, serif';
  ctx.fillStyle = '#fff7e6';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8;
  ctx.fillText('An open world of roads, rivers and one very tall peak', VIEW.w / 2, 186);
  ctx.shadowBlur = 0;

  ui.startButton = bigButton(ctx, VIEW.w / 2 - 170, 222, 340, 64, '▶  Start exploring');

  // How to play card.
  const x = VIEW.w / 2 - 430, y = 318, w = 860, h = 318;
  ctx.fillStyle = 'rgba(20,32,44,0.78)';
  ctx.strokeStyle = 'rgba(255,233,163,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 20); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffcf4d'; ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('Five quests. One vale. Your route.', VIEW.w / 2, y + 44);
  ctx.font = '500 19px system-ui, sans-serif';
  ctx.fillStyle = '#fff7e6';
  const lines = [
    'Deliver the mayor\u2019s letter, gather moonherbs, light the beacon,',
    'collect fallen stardust, then plant the festival banner on Ember Peak.',
    '',
    'Walk, sprint, ride horses and sail boats — follow the golden route,',
    'or leave the road for chests, fishing spots and hidden shards.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.w / 2, y + 84 + i * 28));
  const controls = [
    ['WASD / Arrows', 'move'], ['Shift', 'sprint'], ['Space', 'interact'],
    ['E', 'boat / horse'], ['M', 'full map'], ['Click', 'nav pin'],
  ];
  controls.forEach(([key, label], i) => {
    const cx = x + 78 + (i % 3) * 272, cy = y + 248 + Math.floor(i / 3) * 44;
    ctx.fillStyle = 'rgba(255,247,230,0.14)';
    ctx.beginPath(); ctx.roundRect(cx - 62, cy - 22, 124, 32, 8); ctx.fill();
    ctx.fillStyle = '#ffe9a3'; ctx.font = 'bold 16.5px system-ui, sans-serif';
    ctx.fillText(key, cx, cy);
    ctx.fillStyle = '#fff7e6'; ctx.font = '500 17px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(label, cx + 72, cy);
    ctx.textAlign = 'center';
  });
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,247,230,0.75)';
  ctx.fillText('Wheel zooms the camera · N toggles sound · Day, night, rain and fog roll over the vale', VIEW.w / 2, y + h + 36);
}

export function drawVictory(ctx) {
  dim(ctx, 0.45);
  // Confetti rain.
  const cols = ['#c95f43', '#e0b13e', '#2f8f83', '#7a4fa3', '#e86a92'];
  for (let i = 0; i < 90; i++) {
    const fx = ((i * 167) % VIEW.w) + Math.sin(G.time * 2 + i) * 22;
    const fy = ((i * 211 + G.time * 130) % (VIEW.h + 40)) - 20;
    ctx.fillStyle = cols[i % 5];
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(G.time * 3 + i);
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf4d';
  star(ctx, VIEW.w / 2 - 360, 128, 22, 10, G.time);
  star(ctx, VIEW.w / 2 + 360, 128, 22, 10, -G.time);
  const grad = ctx.createLinearGradient(0, 80, 0, 160);
  grad.addColorStop(0, '#fff3c4'); grad.addColorStop(1, '#ffb62e');
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(90,55,0,0.65)'; ctx.lineWidth = 7;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.strokeText('The Festival Begins!', VIEW.w / 2, 152);
  ctx.fillText('The Festival Begins!', VIEW.w / 2, 152);
  ctx.font = 'italic 600 23px Georgia, serif';
  ctx.fillStyle = '#fff7e6';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8;
  ctx.fillText('The banner flies over Ember Peak and the beacon lights the sea.', VIEW.w / 2, 196);
  ctx.shadowBlur = 0;

  const p = G.player;
  const mins = Math.floor(G.finishedIn / 60), secs = Math.floor(G.finishedIn % 60);
  const rows = [
    ['Quests completed', '5 of 5'],
    ['Gold earned', `${p.gold}`],
    ['Stardust shards', `${p.shards}`],
    ['Treasure chests', `${G.stats.chests} of 6`],
    ['Fish caught', `${p.fish}`],
    ['Journeys by boat & horse', `${G.stats.rides}`],
    ['Distance travelled', `${(G.stats.distance / 1000).toFixed(1)} km`],
    ['Time in the vale', mins ? `${mins} min ${secs} s` : `${secs} s`],
  ];
  const x = VIEW.w / 2 - 300, y = 232, w = 600, h = rows.length * 42 + 36;
  ctx.fillStyle = 'rgba(20,32,44,0.82)';
  ctx.strokeStyle = 'rgba(255,233,163,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 20); ctx.fill(); ctx.stroke();
  rows.forEach(([label, value], i) => {
    const ry = y + 48 + i * 42;
    ctx.textAlign = 'left';
    ctx.font = '500 20px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,247,230,0.9)';
    ctx.fillText(label, x + 42, ry);
    ctx.textAlign = 'right';
    ctx.font = 'bold 21px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a3';
    ctx.fillText(value, x + w - 42, ry);
    if (i < rows.length - 1) {
      ctx.strokeStyle = 'rgba(255,247,230,0.14)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x + 42, ry + 14); ctx.lineTo(x + w - 42, ry + 14); ctx.stroke();
    }
  });
  ui.restartButton = bigButton(ctx, VIEW.w / 2 - 180, y + h + 28, 360, 62, '↻  Explore again');
}
