// All sound is synthesised live (no audio files): music, engine, tyres, wind, rain, nitro, beeps, crashes.
import * as carsound from "./carsound.js";
let ctx = null, master = null, sfx = null, musicBus = null, analyser = null;
let rainN = null;
let volume = 0.9, musicVolume = 0.6, muted = false;
let noiseBuf = null;

function noiseBuffer() {
  if (noiseBuf) return noiseBuf;
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

function noiseVoice(type, freq, q, out = sfx) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer();
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = 0;
  src.connect(f).connect(g).connect(out);
  src.start();
  return { src, f, g };
}

/** Create or wake the audio engine. Browsers only allow this inside a click or key press. */
export function initAudio() {
  if (ctx) { if (ctx.state !== "running") ctx.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try { ctx = new AC(); } catch (e) { return; }
  master = ctx.createGain();
  master.gain.value = muted ? 0 : volume;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  master.connect(comp).connect(analyser).connect(ctx.destination);
  sfx = ctx.createGain();
  sfx.gain.value = 1;
  sfx.connect(master);
  musicBus = ctx.createGain();
  musicBus.gain.value = musicVolume;
  musicBus.connect(master);
  if (ctx.state !== "running") ctx.resume().catch(() => {});
  if (pendingMusic) playMusic(pendingMusic);
}

// wake the audio on the first (and any later) click or key press, wherever it happens
for (const ev of ["pointerdown", "keydown", "touchstart"]) addEventListener(ev, () => initAudio(), { capture: true, passive: true });

export function audioState() { return ctx ? ctx.state : "none"; }
export function debugGains() { return ctx ? { master: master.gain.value, sfx: sfx.gain.value, music: musicBus.gain.value, muted, volume, state: ctx.state, sr: ctx.sampleRate } : null; }
export function audioTime() { return ctx ? ctx.currentTime : -1; }
export function musicInfo() { return { songName, step, nextT: nextT, timer: !!timer }; }
/** loudness 0..1 of what is playing right now (for tests and the speaker icon) */
export function level() {
  if (!analyser) return 0;
  const a = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(a);
  let m = 0;
  for (const v of a) m = Math.max(m, Math.abs(v - 128));
  return m / 128;
}

export function setVolume(v) { volume = v; if (master && !muted) master.gain.value = v; }
export function setMusicVolume(v) { musicVolume = v; if (musicBus) musicBus.gain.setTargetAtTime(v * duck, ctx.currentTime, 0.1); }
export function isMuted() { return muted; }
export function setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : volume, ctx.currentTime, 0.05); }
export function toggleMute() { setMuted(!muted); return muted; }

// ------------------------------------------------------------------------------------------- engine
// The car sounds (engine, tyres, rivals, crashes) live in carsound.js; they all go through "carBus",
// which also feeds an echo (reverb) that gets louder inside tunnels.
let carBus = null, verbSend = null;
function carChain() {
  if (carBus) return;
  carBus = ctx.createGain(); carBus.gain.value = 1;
  carBus.connect(sfx);
  const conv = ctx.createConvolver();
  const len = Math.round(ctx.sampleRate * 1.8), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) * (i < 400 ? i / 400 : 1); }
  conv.buffer = ir;
  verbSend = ctx.createGain(); verbSend.gain.value = 0;
  carBus.connect(verbSend).connect(conv).connect(sfx);
  carsound.setup(ctx, carBus);
}
export function startEngine(car) {
  if (!ctx) return;
  carChain();
  carsound.start(typeof car === "object" ? car : { id: "comet", electric: !!car });
}
export function stopEngine() { if (ctx) { carsound.stop(); carsound.stopOthers(); } }
/** s: { rpm, throttle, speed, slip, nitro, grass, gear, wet } */
export function updateEngine(s) { if (ctx) carsound.update(s); }
export function updateOthers(list) { if (ctx && carBus) carsound.others(list); }
/** echo amount: 0 in the open, about 1 inside a tunnel */
export function setReverb(f) { if (verbSend) verbSend.gain.setTargetAtTime(f * 0.55, ctx.currentTime, 0.15); }

export function setRainSound(on, storm = false) {
  if (!ctx) return;
  if (on && !rainN) { rainN = noiseVoice("highpass", storm ? 1800 : 2500, 0.3); rainN.g.gain.value = storm ? 0.16 : 0.1; }
  if (!on && rainN) { rainN.src.stop(); rainN.g.disconnect(); rainN = null; }
}

let windN = null;
export function setWind(g) {
  if (!ctx) return;
  if (g > 0 && !windN) windN = noiseVoice("bandpass", 400, 1.2);
  if (!windN) return;
  if (g <= 0) { windN.src.stop(); windN.g.disconnect(); windN = null; return; }
  windN.g.gain.setTargetAtTime(0.05 + g * 0.22, ctx.currentTime, 0.2);
  windN.f.frequency.setTargetAtTime(250 + g * 500, ctx.currentTime, 0.3);
}

export function thunder() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const v = noiseVoice("lowpass", 180, 0.8);
  v.g.gain.setValueAtTime(0.0001, t);
  v.g.gain.linearRampToValueAtTime(0.7, t + 0.08);
  v.g.gain.exponentialRampToValueAtTime(0.25, t + 0.8);
  v.g.gain.exponentialRampToValueAtTime(0.001, t + 3);
  v.f.frequency.setValueAtTime(400, t);
  v.f.frequency.exponentialRampToValueAtTime(90, t + 2.5);
  v.src.stop(t + 3.1);
}

// -------------------------------------------------------------------------------------- short sounds
export function beep(freq = 660, dur = 0.18, vol = 0.3) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = "square"; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(sfx);
  o.start(); o.stop(ctx.currentTime + dur);
}

export function thump(strength = 1) { if (ctx) { carChain(); carsound.crash(strength); } }
export function land(strength = 1) { if (ctx) { carChain(); carsound.land(strength); } }

export function splash(strength = 1) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const v = noiseVoice("bandpass", 1100, 0.7);
  v.g.gain.setValueAtTime(0.0001, t);
  v.g.gain.linearRampToValueAtTime(Math.min(0.6, 0.3 * strength), t + 0.03);
  v.g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
  v.f.frequency.setValueAtTime(1600, t);
  v.f.frequency.exponentialRampToValueAtTime(500, t + 0.5);
  v.src.stop(t + 0.65);
}

export function chime() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.25, 0.2), i * 110)); }
export function click() { beep(880, 0.05, 0.12); }
export function coin() { beep(988, 0.07, 0.18); setTimeout(() => beep(1319, 0.16, 0.18), 70); }
export function fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, i === 5 ? 0.5 : 0.18, 0.22), i * 120)); }

// -------------------------------------------------------------------------------------------- music
// A small synth band: kick, snare, hi-hat, bass and an arpeggio, scheduled slightly ahead of time.
const SONGS = {
  menu: { bpm: 112, chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], arp: [0, 1, 2, 1, 0, 2, 1, 2], drums: "chill" },
  race: { bpm: 140, chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62], [57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]], arp: [0, 1, 2, 3, 2, 1, 0, 1], drums: "drive" },
  win: { bpm: 126, chords: [[48, 52, 55], [53, 57, 60], [55, 59, 62], [48, 52, 55]], arp: [0, 1, 2, 3, 2, 3, 1, 2], drums: "chill" },
};
let song = null, songName = null, pendingMusic = null, step = 0, nextT = 0, timer = null, duck = 1;
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

export function playMusic(name) {
  pendingMusic = name;
  if (!ctx) return;
  if (songName === name && timer) return;
  stopMusic();
  songName = name;
  song = SONGS[name];
  step = 0;
  nextT = ctx.currentTime + 0.1;
  timer = setInterval(schedule, 25);
}

export function stopMusic() {
  if (timer) clearInterval(timer);
  timer = null;
  songName = null;
}

/** quieter music while racing so the engine can be heard */
export function duckMusic(f) {
  duck = f;
  if (musicBus) musicBus.gain.setTargetAtTime(musicVolume * f, ctx.currentTime, 0.3);
}

function schedule() {
  if (!ctx || !song) return;
  const s16 = 60 / song.bpm / 4;
  while (nextT < ctx.currentTime + 0.12) {
    playStep(step, nextT, s16);
    step++;
    nextT += s16;
  }
}

function playStep(i, t, s16) {
  const bar = Math.floor(i / 16) % song.chords.length;
  const chord = song.chords[bar];
  const p = i % 16;
  const drive = song.drums === "drive";
  // drums
  if (drive ? p % 4 === 0 : p === 0 || p === 8 || p === 11) kick(t);
  if (p === 4 || p === 12) snare(t, drive ? 0.22 : 0.14);
  if (drive ? p % 2 === 1 : p % 4 === 2) hat(t, drive ? 0.06 : 0.04);
  // bass: eighth notes, root with octave jumps
  if (p % 2 === 0) {
    const root = chord[0] - 24 + ((drive && p % 4 === 2) ? 12 : 0);
    tone("sawtooth", midi(root), t, s16 * 1.8, drive ? 0.16 : 0.12, 600 + (drive ? 500 : 0));
  }
  // arpeggio
  const a = song.arp[p % song.arp.length];
  const note = a === 3 ? chord[0] + 12 : chord[a];
  if (drive || p % 2 === 0) tone("square", midi(note + 12), t, s16 * 0.9, drive ? 0.045 : 0.05, 2200);
  // pad on the first beat of the bar
  if (p === 0) for (const n of chord) tone("triangle", midi(n), t, s16 * 15, 0.035, 1400);
}

function tone(type, f, t, dur, vol, cutoff) {
  const o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
  o.type = type; o.frequency.value = f;
  fl.type = "lowpass"; fl.frequency.value = cutoff;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(fl).connect(g).connect(musicBus);
  o.start(t); o.stop(t + dur + 0.05);
}

function kick(t) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  g.gain.setValueAtTime(0.5, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
  o.connect(g).connect(musicBus);
  o.start(t); o.stop(t + 0.25);
}

function noiseHit(t, type, freq, vol, dur) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer();
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(musicBus);
  src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.02);
}
function snare(t, v) { noiseHit(t, "bandpass", 1800, v, 0.16); }
function hat(t, v) { noiseHit(t, "highpass", 7000, v, 0.04); }
