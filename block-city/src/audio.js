// All sound is generated live: no audio files.
let ctx, master, vol, level = 0.8, noiseBuf, amb = [], music;
export function setVolume(v) { level = v; if (vol) vol.gain.value = v; }
export function initAudio() {
  if (ctx) return ctx.resume();
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createDynamicsCompressor(); vol = ctx.createGain(); vol.gain.value = level; master.connect(vol).connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // soft open-air echo
  const rev = ctx.createConvolver(), ir = ctx.createBuffer(2, ctx.sampleRate * 2.2, ctx.sampleRate), wet = ctx.createGain(); wet.gain.value = 0.2;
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
export const sfx = {
  click: () => tone("triangle", 700, 1000, 0.07, 0.1), jump: () => { tone("triangle", 300, 620, 0.13, 0.12); }, land: () => { tone("sine", 150, 60, 0.1, 0.16); hiss(700, 250, 0.07, 0.1, "lowpass"); }, step: () => hiss(900, 380, 0.045, 0.04, "lowpass"),
  coin: () => { tone("square", 988, 988, 0.07, 0.045); tone("square", 1319, 1319, 0.2, 0.045, 0.07); }, gold: () => { [784, 988, 1175, 1568, 1976].forEach((f, i) => tone("triangle", f, f, 0.35, 0.15, i * 0.08)); }, smash: () => { hiss(2400, 500, 0.22, 0.3); for (let i = 0; i < 5; i++) tone("square", 500 + Math.random() * 900, 300, 0.04, 0.05, i * 0.045); }, bump: (v = 1) => { tone("sine", 130, 45, 0.18, 0.4 * v); hiss(900, 200, 0.14, 0.3 * v); },
  door: () => { hiss(900, 300, 0.08, 0.25); tone("sine", 180, 80, 0.1, 0.2, 0.05); }, horn: () => { tone("sawtooth", 392, 392, 0.3, 0.07); tone("sawtooth", 494, 494, 0.3, 0.07); }, tune: () => { [523, 659, 784, 659, 523, 659, 784, 1047].forEach((f, i) => tone("sine", f * 2, f * 2, 0.24, 0.07, i * 0.2)); }, siren: (k) => { const f = k ? 760 : 580; tone("triangle", f, f * (k ? 0.96 : 1.04), 0.42, 0.06); },
  splash: () => { hiss(1600, 300, 0.6, 0.45); hiss(4000, 1200, 0.3, 0.15); }, spray: () => hiss(2600, 2200, 0.16, 0.1), psss: () => hiss(5200, 1800, 0.35, 0.16), pop: () => { tone("sine", 420, 880, 0.08, 0.15); }, place: () => { for (let i = 0; i < 7; i++) { tone("square", 420 + i * 70, 300, 0.03, 0.05, i * 0.09); hiss(2600, 900, 0.03, 0.14, "bandpass", 1); } }, remove: () => { hiss(1800, 300, 0.25, 0.25); tone("square", 300, 120, 0.15, 0.06); }, pick: () => { [523, 784].forEach((f, i) => tone("triangle", f, f, 0.18, 0.14, i * 0.09)); }, drop: () => { [784, 659, 988].forEach((f, i) => tone("triangle", f, f, 0.2, 0.14, i * 0.09)); }, no: () => tone("square", 200, 150, 0.12, 0.06),
  go: () => { [523, 659, 784].forEach((f, i) => tone("triangle", f, f, 0.22, 0.14, i * 0.09)); }, win: () => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { tone("triangle", f, f, 0.4, 0.17, i * 0.13); tone("sine", f / 2, f / 2, 0.4, 0.1, i * 0.13); }); }, lose: () => { [392, 349, 311, 262].forEach((f, i) => tone("triangle", f, f * 0.97, 0.4, 0.15, i * 0.2)); }, trophy: () => { [784, 988, 1175, 1568].forEach((f, i) => tone("triangle", f, f, 0.4, 0.14, i * 0.1)); }, buy: () => { [660, 880, 1320].forEach((f, i) => tone("triangle", f, f, 0.2, 0.14, i * 0.07)); }, air: () => hiss(300, 1400, 0.5, 0.2), tick: () => tone("square", 880, 880, 0.06, 0.05),
};
/** motor of the thing you drive: speed 0-1, kind car | boat | heli */
let eng; export function engine(on, speed = 0, boost = 0) {
  if (!ctx) return; if (!on) { if (eng) { eng.stop.forEach((n) => n.stop()); eng = null; } return; }
  if (!eng) { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), nf = ctx.createBiquadFilter(), g = ctx.createGain(), ng = ctx.createGain(), am = ctx.createOscillator(), ag = ctx.createGain(); o.type = "sawtooth"; o2.type = "triangle"; f.type = "lowpass"; f.Q.value = 2; nf.type = "bandpass"; nf.Q.value = 0.7; n.buffer = noiseBuf; n.loop = true; am.frequency.value = 31; ag.gain.value = 0.012; am.connect(ag).connect(g.gain); g.gain.value = 0.03; ng.gain.value = 0.03; o.connect(f); o2.connect(f); f.connect(g).connect(master); n.connect(nf).connect(ng).connect(master); [o, o2, n, am].forEach((x) => x.start()); eng = { o, o2, f, nf, g, ng, am, stop: [o, o2, n, am] }; }
  const t = ctx.currentTime, k = (p, v) => p.setTargetAtTime(v, t, 0.12); k(eng.o.frequency, 92 + speed * 75); k(eng.o2.frequency, 185 + speed * 152); k(eng.f.frequency, 420 + speed * 900); k(eng.g.gain, 0.026 + speed * 0.016); k(eng.nf.frequency, 500 + speed * 900 + boost * 900); k(eng.ng.gain, 0.02 + speed * 0.045 + boost * 0.09);
}
// ---------- music: a cheerful tune for each world, written as chords and played live ----------
const SONG = [{ bpm: 104, root: 262, ch: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], lead: "triangle" }, { bpm: 112, root: 262, ch: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], lead: "triangle" }, { bpm: 120, root: 220, ch: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]], lead: "sawtooth" }, { bpm: 96, root: 247, ch: [[0, 4, 7], [4, 7, 11], [5, 9, 12], [7, 11, 14]], lead: "sine" }, { bpm: 132, root: 196, ch: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [-2, 2, 5]], lead: "square" }, { bpm: 100, root: 233, ch: [[0, 4, 11], [9, 12, 16], [2, 5, 12], [7, 11, 14]], lead: "sine" }];
let timer, wind = []; const MEL = [0, 2, 1, 2, 0, 1, 2, 1, 2, 0, 1, 2, 1, 0, 2, 1];
export function startMusic(w, fast) { stopMusic(); if (!ctx) return; const S = SONG[w], dt = 30 / (S.bpm * (fast ? 1.12 : 1)), n = (s) => S.root * 2 ** (s / 12); let i = 0, next = ctx.currentTime + 0.1;
  timer = setInterval(() => { if (document.hidden || ctx.state !== "running") { next = Math.max(next, ctx.currentTime); return; } while (next < ctx.currentTime + 0.25) { const bar = Math.floor(i / 8) % 4, c = S.ch[bar], k = i % 8, d = next - ctx.currentTime, v = S.lead === "sine" || S.lead === "triangle" ? 0.034 : 0.014; if (k === 0) { c.forEach((s) => tone("sine", n(s), n(s), dt * 7, 0.022, d)); } if (k % 2 === 0) tone("triangle", n(c[0]) / 4, n(c[0]) / 4, dt * 1.6, 0.06, d); if (Math.floor(i / 32) % 2 || k % 2 === 0) { const s = c[MEL[i % 16]] + (MEL[(i * 7 + 3) % 16] === 2 ? 12 : 0); tone(S.lead, n(s), n(s), dt * 1.5, v, d); } if (k === 0 || k === 4 || (fast && k % 2 === 0)) tone("sine", 120, 42, 0.13, 0.08, d); i++; next += dt; } }, 60);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = "lowpass"; f.frequency.value = 420; g.gain.value = w === 4 ? 0.012 : w === 2 ? 0.05 : 0.028; l.frequency.value = 0.13; lg.gain.value = 190; l.connect(lg).connect(f.frequency); s.connect(f).connect(g).connect(master); s.start(); l.start(); wind = [s, l]; }
export function stopMusic() { clearInterval(timer); wind.forEach((n) => n.stop()); wind = []; }
export function pauseAudio(p) { if (ctx) p ? ctx.suspend() : ctx.resume(); }
