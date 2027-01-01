// All sound is generated live: no audio files.
let ctx, master, vol, level = 0.8, noiseBuf, amb = [], music;
export function setVolume(v) { level = v; if (vol) vol.gain.value = v; }
export function initAudio() {
  if (ctx) return ctx.resume();
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createDynamicsCompressor(); vol = ctx.createGain(); vol.gain.value = level; master.connect(vol).connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // outdoor echo, so shots and roars sound like they are in a big valley
  const rev = ctx.createConvolver(), ir = ctx.createBuffer(2, ctx.sampleRate * 2.2, ctx.sampleRate), wet = ctx.createGain(); wet.gain.value = 0.32;
  for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); let lp = 0; for (let i = 0; i < x.length; i++) { const k = i / x.length; lp += ((Math.random() * 2 - 1) - lp) * (0.5 - k * 0.42); x[i] = lp * Math.pow(1 - k, 3) * (i < 1500 ? 0 : 1); } }
  rev.buffer = ir; master.connect(rev).connect(wet).connect(vol);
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
  // breath and chest rumble make it sound like an animal, not a machine
  hiss(base * 3.2, base * 1.6, dur * 0.95, vol * 0.9, "bandpass", 4); hiss(base * 16, base * 7, dur * 0.6, vol * 0.25, "bandpass", 6); tone("sine", base * 0.62, base * 0.4, dur, vol * 0.7);
}
export const sfx = {
  cannon: () => { hiss(4200, 600, 0.07, 0.2); tone("square", 240, 90, 0.07, 0.09); tone("sine", 120, 50, 0.08, 0.2); },
  launch: (v = 1) => { hiss(700, 3200, 0.9, 0.4 * v); hiss(200, 90, 0.5, 0.4 * v, "lowpass"); },
  morph: () => { hiss(400, 2600, 0.5, 0.25); for (let i = 0; i < 6; i++) { tone("square", 130 + i * 55, 90 + i * 70, 0.07, 0.07, i * 0.085); hiss(2200 - i * 200, 700, 0.05, 0.22); } tone("sine", 70, 46, 0.45, 0.35, 0.5); }, radio: (v = 1) => { hiss(2600, 1900, 0.09, 0.09); tone("sine", 1180 * v, 1180 * v, 0.06, 0.05, 0.08); }, babble: (f) => tone("square", f, f * (0.8 + Math.random() * 0.5), 0.045, 0.022),
  lockTick: () => tone("square", 1250, 1250, 0.035, 0.045), locked: () => { tone("square", 1750, 1750, 0.16, 0.06); }, alarm: () => { tone("square", 880, 880, 0.09, 0.06); tone("square", 660, 660, 0.09, 0.06, 0.11); },
  flare: () => { for (let i = 0; i < 4; i++) { tone("sine", 700 - i * 60, 300, 0.12, 0.05, i * 0.05); } hiss(3000, 1200, 0.5, 0.16); }, emp: () => { tone("sine", 60, 900, 0.35, 0.35); tone("sawtooth", 1400, 60, 0.9, 0.12, 0.3); hiss(6000, 300, 1, 0.25); },
  laser: (v = 1) => { tone("sawtooth", 420, 410, 0.1, 0.035 * v); tone("sine", 840, 835, 0.1, 0.04 * v); }, build: () => { [330, 440, 660].forEach((f, i) => tone("triangle", f, f * 1.5, 0.14, 0.13, i * 0.08)); hiss(1200, 500, 0.25, 0.14); }, siren: () => { tone("sawtooth", 300, 620, 1.1, 0.06); tone("sawtooth", 620, 300, 1.1, 0.06, 1.1); }, ping: () => { tone("sine", 1480, 1470, 0.5, 0.07); }, ring: () => { tone("triangle", 880, 1320, 0.16, 0.16); tone("triangle", 1320, 1760, 0.2, 0.12, 0.08); }, no: () => tone("square", 200, 150, 0.12, 0.06), clunk: () => { hiss(500, 200, 0.1, 0.25); tone("sine", 200, 90, 0.1, 0.15); },
  shoot: () => { tone("sawtooth", 760, 90, 0.15, 0.13); tone("sine", 190, 55, 0.14, 0.32); hiss(3800, 400, 0.13, 0.26); hiss(9000, 5000, 0.03, 0.2); },
  scatter: () => { hiss(2600, 180, 0.35, 0.6, "lowpass"); tone("sine", 160, 40, 0.3, 0.5); hiss(6000, 1500, 0.08, 0.3); },
  frost: () => { hiss(7000, 5200, 0.16, 0.13, "bandpass", 3); tone("sine", 2400, 1900, 0.1, 0.03); },
  rocket: () => { hiss(500, 1800, 0.7, 0.4); tone("sawtooth", 120, 60, 0.4, 0.2); },
  star: () => { tone("sawtooth", 660, 640, 0.09, 0.06); tone("sine", 1320, 1310, 0.09, 0.06); tone("sine", 165, 165, 0.09, 0.09); },
  boom: (v = 1) => { tone("sine", 130, 26, 1.0, 0.75 * v); hiss(1400, 60, 0.9, 0.7 * v, "lowpass"); hiss(5000, 700, 0.12, 0.35 * v); },
  overheat: () => { hiss(4000, 900, 0.7, 0.2); tone("square", 300, 180, 0.25, 0.06); },
  swap: () => { hiss(3000, 2400, 0.04, 0.2); tone("square", 240, 420, 0.07, 0.05, 0.06); },
  freeze: () => { [2093, 2637, 3136, 4186].forEach((f, i) => tone("sine", f, f * 1.01, 0.3, 0.07, i * 0.03)); hiss(8000, 4000, 0.3, 0.12); },
  spit: (v = 1) => { tone("sine", 260, 90, 0.2, 0.16 * v); hiss(900, 300, 0.15, 0.2 * v); },
  fire: (v = 1) => { hiss(700, 200, 0.6, 0.35 * v); tone("sawtooth", 110, 55, 0.5, 0.12 * v); },
  swoosh: (v = 1) => hiss(300, 1500, 0.45, 0.3 * v),
  laugh: (v = 1) => { for (let i = 0; i < 6; i++) { const f = 520 + Math.sin(i * 1.4) * 130 + i * 38; tone("sawtooth", f, f * 1.45, 0.09, 0.075 * v, i * 0.125); tone("triangle", f * 2, f * 2.7, 0.07, 0.05 * v, i * 0.125 + 0.01); } },
  snake: (v = 1) => { hiss(6500, 4800, 0.75, 0.2 * v, "highpass", 0.8); hiss(3200, 4200, 0.6, 0.1 * v); },
  rattle: (v = 1) => { for (let i = 0; i < 7; i++) tone("square", 1700 - i * 60, 900, 0.025, 0.06 * v, i * 0.05); },
  splash: () => hiss(1400, 500, 0.18, 0.09),
  thunder: () => { hiss(300, 45, 2.4, 0.5, "lowpass"); hiss(3000, 300, 0.2, 0.25); },
  revive: () => { [392, 523, 659, 784].forEach((f, i) => tone("sine", f, f, 0.5, 0.16, i * 0.12)); },
  photo: () => { hiss(5000, 3000, 0.05, 0.3); hiss(4000, 2500, 0.05, 0.25); },
  wave: () => { [196, 196, 262].forEach((f, i) => { tone("sawtooth", f, f, 0.3, 0.12, i * 0.18); tone("sawtooth", f * 1.5, f * 1.5, 0.3, 0.06, i * 0.18); }); },
  trophy: () => { [784, 988, 1175, 1568].forEach((f, i) => tone("triangle", f, f, 0.4, 0.15, i * 0.1)); },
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
export function startAmbience(night, weather) { // wind, distant city hum, rain
  stopAmbience(); if (!ctx) return; const loop = (type, f, v) => { const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = noiseBuf; n.loop = true; b.type = type; b.frequency.value = f; g.gain.value = v; n.connect(b).connect(g).connect(master); n.start(0, Math.random()); amb.push(() => n.stop()); return b; };
  const w = loop("lowpass", 320, 0.045), lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.11; lg.gain.value = 150; lfo.connect(lg).connect(w.frequency); lfo.start(); amb.push(() => lfo.stop()); if (weather === "rain" || weather === "storm") loop("highpass", 2600, 0.03); if (weather === "snow") loop("bandpass", 700, 0.03);
  const t = setInterval(() => { if (document.hidden || ctx.state !== "running" || music) return; if (Math.random() < 0.35) { const n = (night ? 98 : 131) * [1, 1.2, 1.5, 1.8, 2][Math.floor(Math.random() * 5)]; tone("triangle", n, n, 3.4, 0.04); tone("sine", n * 2, n * 2, 2.8, 0.018, 0.5); } }, 1300); amb.push(() => clearInterval(t));
}
/** your drone's motor: rotors plus jet, follows speed and boost */
let eng; export function engine(on, speed = 0, boost = 0) {
  if (!ctx) return; if (!on) { if (eng) { eng.stop.forEach((n) => n.stop()); eng = null; } return; }
  if (!eng) { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), nf = ctx.createBiquadFilter(), g = ctx.createGain(), ng = ctx.createGain(), am = ctx.createOscillator(), ag = ctx.createGain(); o.type = "sawtooth"; o2.type = "triangle"; f.type = "lowpass"; f.Q.value = 2; nf.type = "bandpass"; nf.Q.value = 0.7; n.buffer = noiseBuf; n.loop = true; am.frequency.value = 31; ag.gain.value = 0.012; am.connect(ag).connect(g.gain); g.gain.value = 0.03; ng.gain.value = 0.03; o.connect(f); o2.connect(f); f.connect(g).connect(master); n.connect(nf).connect(ng).connect(master); [o, o2, n, am].forEach((x) => x.start()); eng = { o, o2, f, nf, g, ng, am, stop: [o, o2, n, am] }; }
  const t = ctx.currentTime, k = (p, v) => p.setTargetAtTime(v, t, 0.12); k(eng.o.frequency, 92 + speed * 75); k(eng.o2.frequency, 185 + speed * 152); k(eng.f.frequency, 420 + speed * 900); k(eng.g.gain, 0.026 + speed * 0.016); k(eng.nf.frequency, 500 + speed * 900 + boost * 900); k(eng.ng.gain, 0.02 + speed * 0.045 + boost * 0.09);
}
export function stopAmbience() { amb.forEach((f) => f()); amb = []; engine(false); setBattle(false); }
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
