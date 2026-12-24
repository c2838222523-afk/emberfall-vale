// audio.js — all sound is synthesised with WebAudio: footsteps, pickups,
// quest fanfares, a boat splash, birdsong and wind. No audio files at all.

import { G } from './state.js';

let ctx = null, master = null, windGain = null, birdTimer = 3;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = G.muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startWind();
  } catch { ctx = null; }
}
export function setMuted(m) {
  G.muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || G.muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
function noiseBurst(dur, vol, filterFreq, delay = 0) {
  if (!ctx || G.muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}
function startWind() {
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 3; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = 420; filter.Q.value = 0.6;
  windGain = ctx.createGain(); windGain.gain.value = 0.05;
  src.connect(filter).connect(windGain).connect(master);
  src.start();
}

export const sfx = {
  step(grass = true) { noiseBurst(0.07, 0.05, grass ? 700 : 1400); },
  hoof() { tone(180, 0.06, 'triangle', 0.08, 90); },
  splash() { noiseBurst(0.35, 0.14, 900); },
  pickup() { tone(880, 0.12, 'sine', 0.16); tone(1318, 0.18, 'sine', 0.16, null, 0.07); },
  coin() { tone(1568, 0.09, 'square', 0.06); tone(2093, 0.16, 'square', 0.06, null, 0.06); },
  chest() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, null, i * 0.09)); },
  questDone() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.18, null, i * 0.11)); },
  beacon() { tone(196, 1.4, 'sine', 0.22, 392); tone(587, 1.1, 'sine', 0.12, 880, 0.15); },
  mount() { tone(440, 0.1, 'triangle', 0.12, 660); },
  talk() { tone(660 + Math.random() * 220, 0.07, 'sine', 0.07); },
  fish() { noiseBurst(0.2, 0.12, 1100); tone(740, 0.14, 'sine', 0.14, 1180, 0.08); },
  ui() { tone(700, 0.06, 'sine', 0.1); },
};

// Ambient birdsong by day, crickets by night, louder wind in rain.
export function updateAmbience(dt) {
  if (!ctx || G.muted) return;
  if (windGain) windGain.gain.value = G.weather === 'rain' ? 0.14 : G.weather === 'fog' ? 0.03 : 0.05;
  birdTimer -= dt;
  if (birdTimer > 0) return;
  birdTimer = 2.5 + Math.random() * 5;
  const day = G.clock > 6 && G.clock < 19;
  if (day && G.weather === 'clear') {
    const base = 2200 + Math.random() * 1400;
    tone(base, 0.12, 'sine', 0.045, base * 1.25);
    tone(base * 1.1, 0.1, 'sine', 0.04, base * 0.9, 0.16);
  } else if (!day) {
    for (let i = 0; i < 3; i++) tone(4200, 0.05, 'sine', 0.02, null, i * 0.12);
  }
}
