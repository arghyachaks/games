// All sound is generated live: no audio files.
let ctx, master, noiseBuf, amb = [], music;
export function initAudio() {
  if (ctx) return ctx.resume();
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createDynamicsCompressor(); master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function env(g, v, a, dur) { const t = ctx.currentTime; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function tone(type, f0, f1, dur, vol, delay = 0) {
  if (!ctx || vol < 0.005) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function hiss(f0, f1, dur, vol, type = "bandpass", q = 1) {
  if (!ctx || vol < 0.005) return;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, vol, 0.01, dur); s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
function growl(base, dur, vol) {
  if (!ctx || vol < 0.01) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), o2 = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = o2.type = "sawtooth"; o.frequency.setValueAtTime(base * 1.3, t); o.frequency.exponentialRampToValueAtTime(base * 0.6, t + dur);
  o2.frequency.setValueAtTime(base * 1.97, t); o2.frequency.exponentialRampToValueAtTime(base * 0.93, t + dur);
  lfo.frequency.value = 27; lg.gain.value = base * 0.35; lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
  f.type = "lowpass"; f.frequency.setValueAtTime(base * 14, t); f.frequency.exponentialRampToValueAtTime(base * 4, t + dur); f.Q.value = 5;
  env(g, vol, 0.08, dur); o.connect(f); o2.connect(f); f.connect(g).connect(master);
  for (const n of [o, o2, lfo]) { n.start(t); n.stop(t + dur + 0.05); }
  hiss(base * 9, base * 3, dur * 0.8, vol * 0.5);
}
export const sfx = {
  shoot: () => { tone("sawtooth", 900, 110, 0.16, 0.16); tone("square", 1800, 300, 0.08, 0.06); hiss(3000, 500, 0.12, 0.16); },
  stun: () => { tone("sine", 300, 1400, 0.3, 0.2); tone("square", 90, 60, 0.35, 0.08); },
  hit: () => { hiss(900, 200, 0.12, 0.3); tone("square", 180, 60, 0.1, 0.12); },
  crystal: () => { [1320, 1760, 2640].forEach((f, i) => tone("triangle", f, f * 0.98, 0.35, 0.14, i * 0.06)); hiss(6000, 2000, 0.3, 0.2); },
  bark: (v = 1) => { for (let i = 0; i < 2; i++) { tone("sawtooth", 620, 300, 0.11, 0.17 * v, i * 0.17); tone("triangle", 930, 500, 0.09, 0.12 * v, i * 0.17); } },
  whine: () => tone("triangle", 800, 1300, 0.35, 0.12),
  yip: () => { tone("triangle", 900, 1500, 0.12, 0.14); tone("triangle", 1100, 1700, 0.12, 0.12, 0.14); },
  roar: (v = 1) => growl(75, 1.6, 0.55 * v),
  growl: (v = 1) => growl(110, 0.7, 0.3 * v),
  chirp: (v = 1) => { tone("square", 700, 1300, 0.09, 0.07 * v); tone("square", 1300, 500, 0.12, 0.06 * v, 0.1); },
  screech: (v = 1) => tone("sawtooth", 2600, 1500, 0.22, 0.06 * v),
  die: () => { tone("sine", 900, 90, 0.7, 0.18); [660, 880, 1100].forEach((f, i) => tone("triangle", f, f, 0.3, 0.08, i * 0.09)); },
  hurt: () => { tone("sawtooth", 220, 90, 0.25, 0.22); hiss(500, 150, 0.2, 0.3); },
  stomp: () => { tone("sine", 110, 28, 0.8, 0.6); hiss(400, 60, 0.6, 0.45, "lowpass"); },
  step: () => hiss(500, 200, 0.07, 0.07, "lowpass"),
  jet: () => hiss(900, 700, 0.14, 0.09),
  goggles: (on) => { tone("square", on ? 500 : 1100, on ? 1500 : 400, 0.18, 0.08); tone("sine", on ? 2400 : 900, on ? 3200 : 500, 0.3, 0.05, 0.1); },
  clue: () => { [520, 660, 780, 1040].forEach((f, i) => tone("sine", f, f, 0.25, 0.13, i * 0.09)); },
  win: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone("triangle", f, f, 0.35, 0.2, i * 0.14)); },
  lose: () => { [392, 349, 311, 262].forEach((f, i) => tone("triangle", f, f * 0.97, 0.4, 0.18, i * 0.2)); },
  click: () => tone("triangle", 700, 1000, 0.07, 0.1),
};
export function startAmbience(planet) {
  stopAmbience(); if (!ctx) return;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = "lowpass"; f.frequency.value = [500, 350, 800][planet]; g.gain.value = [0.03, 0.045, 0.06][planet];
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.13; lg.gain.value = f.frequency.value * 0.5; lfo.connect(lg).connect(f.frequency);
  s.connect(f).connect(g).connect(master); s.start(); lfo.start();
  const t = setInterval(() => {
    if (document.hidden || ctx.state !== "running") return;
    if (planet === 0 && Math.random() < 0.55) { const b = 1800 + Math.random() * 2000; for (let i = 0; i < 3; i++) tone("sine", b, b * 1.25, 0.08, 0.025, i * 0.11); }
    else if (planet === 1 && Math.random() < 0.35) tone("sine", 70, 45, 1.4, 0.12);
    else if (planet === 2 && Math.random() < 0.25) tone("sine", 2200 + Math.random() * 900, 1800, 1.2, 0.02);
  }, 900);
  amb = [() => { s.stop(); lfo.stop(); }, () => clearInterval(t)];
}
export function stopAmbience() { amb.forEach((f) => f()); amb = []; setBattle(false); }
export function setBattle(on) {
  if (!on) { clearInterval(music); music = null; return; }
  if (music || !ctx) return;
  let i = 0; const bass = [55, 55, 65, 55, 82, 73, 65, 49];
  music = setInterval(() => {
    if (document.hidden) return;
    tone("sine", 130, 40, 0.18, 0.3);
    if (i % 2) hiss(5000, 4000, 0.05, 0.06, "highpass");
    tone("sawtooth", bass[(i >> 1) % 8], bass[(i >> 1) % 8], 0.22, 0.07);
    if (i % 8 === 6) tone("square", bass[(i >> 1) % 8] * 4, bass[(i >> 1) % 8] * 4, 0.3, 0.04);
    i++;
  }, 250);
}
export function pauseAudio(p) { if (ctx) p ? ctx.suspend() : ctx.resume(); }
