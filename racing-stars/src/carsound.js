// Realistic car sound, all generated live (no recordings):
//  - each engine is a loop of real firing pulses (4, 6, 8 or 10 cylinders, with the uneven "burble" of a
//    cross-plane V8), played faster as the revs rise, through fixed exhaust and intake resonances, so the tone
//    keeps its character from idle to the rev limiter
//  - load: full throttle is loud and raspy, lifting off is soft with crackles and pops from the exhaust
//  - gear changes cut the power for a moment; turbo cars whistle and blow off, the supercharged V8 whines
//  - electric cars: motor whine and inverter tone
//  - tyres: rolling roar that grows with speed, squeal when sliding, gravel rumble on grass, hiss in the wet
//  - the 3 nearest rival cars have their own engines, panned left/right, quieter with distance, with a Doppler
//    pitch drop as they pass
//  - echo in tunnels; crashes with a thud, crunch and metal clang; landings with a suspension thump

const PROFILES = {
  // cyl: cylinders, idle/red: rpm, pattern: pulse loudness per firing, f: exhaust resonances [Hz], turbo, sc
  zippy: { cyl: 4, idle: 850, red: 6800, pattern: [1, 0.92, 0.97, 0.9], f: [140, 420, 1900], turbo: 0.7, rasp: 0.25 },
  comet: { cyl: 6, idle: 800, red: 7200, pattern: [1, 0.95, 0.9, 1, 0.93, 0.9], f: [120, 380, 1600], turbo: 0.8, rasp: 0.35 },
  ridgeback: { cyl: 8, idle: 650, red: 6000, pattern: [1, 0.62, 0.92, 0.7, 1, 0.66, 0.85, 0.6], jitter: 0.06, f: [85, 260, 1100], rasp: 0.45 },
  bolt: { cyl: 4, idle: 1000, red: 7600, pattern: [1, 0.9, 0.95, 0.88], f: [150, 480, 2200], turbo: 1, rasp: 0.5, antilag: true },
  thunder: { cyl: 8, idle: 700, red: 6500, pattern: [1, 0.55, 0.95, 0.68, 1, 0.6, 0.88, 0.62], jitter: 0.07, f: [80, 240, 1000], sc: true, rasp: 0.7 },
  mammoth: { cyl: 8, idle: 600, red: 5300, pattern: [1, 0.6, 0.9, 0.7, 1, 0.65, 0.85, 0.62], jitter: 0.05, f: [70, 210, 900], turbo: 0.9, rasp: 0.5 },
  phantom: { cyl: 8, idle: 1000, red: 9000, pattern: [1, 0.95, 0.98, 0.93, 1, 0.94, 0.97, 0.92], f: [130, 520, 2400], turbo: 0.6, rasp: 0.55 },
  stallion: { cyl: 10, idle: 1100, red: 8700, pattern: [1, 0.96, 0.98, 0.94, 1, 0.95, 0.97, 0.93, 0.99, 0.95], f: [160, 640, 2800], rasp: 0.6 },
  vortex: { cyl: 6, idle: 1200, red: 9500, pattern: [1, 0.95, 0.97, 1, 0.94, 0.96], f: [170, 560, 2600], turbo: 0.8, rasp: 0.55 },
};
const BASE_RPM = 1200; // the pulse loops are made at this speed; playbackRate = rpm / BASE_RPM

let ctx = null, out = null;
const bufCache = {};
let noiseBuf = null, brownBuf = null;

export function setup(audioCtx, destination) { ctx = audioCtx; out = destination; }

function noise() {
  if (noiseBuf) return noiseBuf;
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
function brown() {
  if (brownBuf) return brownBuf;
  brownBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = brownBuf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  return brownBuf;
}
function loopSrc(buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * buf.duration); return s; }
function biquad(type, f, q = 1, gain = 0) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gain; return b; }
function gainNode(v = 0) { const g = ctx.createGain(); g.gain.value = v; return g; }
const set = (param, v, tc = 0.05) => param.setTargetAtTime(v, ctx.currentTime, tc);

/** One loop of an engine at BASE_RPM: 24 four-stroke cycles of combustion pulses with natural variation. */
function pulseBuffer(id) {
  if (bufCache[id]) return bufCache[id];
  const P = PROFILES[id];
  const sr = ctx.sampleRate;
  const cycle = 120 / BASE_RPM; // 2 revolutions
  const cycles = 24;
  const len = Math.round(cycle * cycles * sr);
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  const per = cycle / P.cyl;
  const tau = 0.0016 * (8 / Math.max(4, P.cyl)) ** 0.3;
  for (let c = 0; c < cycles; c++) {
    for (let k = 0; k < P.cyl; k++) {
      const amp = P.pattern[k % P.pattern.length] * (0.88 + Math.random() * 0.24);
      const jit = (Math.random() - 0.5) * (P.jitter || 0.025) * per;
      const t0 = Math.round((c * cycle + k * per + jit) * sr);
      const n = Math.round(tau * 9 * sr);
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        // pressure pulse: sharp rise, exponential fall, plus a little combustion noise and a negative rebound
        const v = amp * (Math.exp(-t / tau) * (1 - Math.exp(-t / (tau * 0.15))) - 0.35 * Math.exp(-t / (tau * 3)) * Math.sin(t / (tau * 2.2)))
          + amp * P.rasp * 0.35 * (Math.random() * 2 - 1) * Math.exp(-t / (tau * 1.5));
        d[(t0 + i + len) % len] += v;
      }
    }
  }
  // remove DC and normalise
  let mean = 0; for (let i = 0; i < len; i++) mean += d[i]; mean /= len;
  let peak = 0; for (let i = 0; i < len; i++) { d[i] -= mean; peak = Math.max(peak, Math.abs(d[i])); }
  for (let i = 0; i < len; i++) d[i] /= peak;
  bufCache[id] = buf;
  return buf;
}

function shaperCurve(k) {
  const n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
  return c;
}

// ----------------------------------------------------------------------------------------- player car
let car = null;

export function start(carData) {
  if (!ctx) return;
  stop();
  const id = carData.id;
  const electric = !!carData.electric;
  const P = PROFILES[id] || PROFILES.comet;
  const bus = gainNode(1);
  bus.connect(out);
  const c = { id, electric, P, bus, nodes: [], gear: 1, lastThrottle: 0, boost: 0, popUntil: 0, nextPop: 0, cut: 0, rpmS: 0.15 };
  const keep = (...n) => { c.nodes.push(...n); return n[0]; };

  if (!electric) {
    // engine: pulses -> saturation -> exhaust resonances -> tone filter -> gain
    c.src = keep(loopSrc(pulseBuffer(id)));
    c.shaper = keep(ctx.createWaveShaper()); c.shaper.curve = shaperCurve(1.5); c.shaper.oversample = "2x";
    c.pre = keep(gainNode(0.8));
    const r1 = keep(biquad("peaking", P.f[0], 1.2, 9)), r2 = keep(biquad("peaking", P.f[1], 1.5, 5));
    c.intake = keep(biquad("peaking", P.f[2], 1.4, 2));
    c.tone = keep(biquad("lowpass", 1500, 0.8));
    c.eng = keep(gainNode(0));
    c.src.connect(c.pre).connect(c.shaper).connect(r1).connect(r2).connect(c.intake).connect(c.tone).connect(c.eng).connect(bus);
    // a sub-octave rumble so big engines feel big
    c.sub = keep(biquad("lowpass", 120, 0.7)); c.subG = keep(gainNode(0));
    c.src.connect(c.sub).connect(c.subG).connect(bus);
    if (P.turbo) {
      c.turbo = keep(ctx.createOscillator()); c.turbo.type = "sine"; c.turboG = keep(gainNode(0));
      const tb = keep(biquad("bandpass", 4000, 6));
      c.turbo.connect(c.turboG).connect(bus); c.turbo.start();
      c.turboN = keep(loopSrc(noise())); c.turboNG = keep(gainNode(0));
      c.turboN.connect(tb).connect(c.turboNG).connect(bus);
      c.turboBP = tb;
    }
    if (P.sc) {
      c.whine = keep(ctx.createOscillator()); c.whine.type = "triangle"; c.whineG = keep(gainNode(0));
      c.whine.connect(c.whineG).connect(bus); c.whine.start();
    }
  } else {
    // electric: motor whine (two gears of harmonics), inverter tone, low hum
    c.m1 = keep(ctx.createOscillator()); c.m1.type = "sine";
    c.m2 = keep(ctx.createOscillator()); c.m2.type = "sine";
    c.inv = keep(ctx.createOscillator()); c.inv.type = "square";
    c.mG = keep(gainNode(0)); c.invG = keep(gainNode(0));
    const invF = keep(biquad("bandpass", 6000, 4)), m2g = keep(gainNode(0.22)), soft = keep(biquad("lowpass", 3500, 0.7));
    c.m1.connect(c.mG); c.m2.connect(m2g).connect(c.mG); c.mG.connect(soft).connect(bus);
    c.inv.connect(invF).connect(c.invG).connect(bus);
    c.m1.start(); c.m2.start(); c.inv.start();
  }
  // tyres and air
  c.roll = keep(loopSrc(brown())); c.rollF = keep(biquad("lowpass", 300, 0.6)); c.rollG = keep(gainNode(0));
  c.roll.connect(c.rollF).connect(c.rollG).connect(bus);
  c.squealN = keep(loopSrc(noise())); c.sq1 = keep(biquad("bandpass", 1100, 14)); c.sq2 = keep(biquad("bandpass", 1750, 16));
  c.squealG = keep(gainNode(0));
  c.squealN.connect(c.sq1).connect(c.squealG); c.squealN.connect(c.sq2).connect(c.squealG); c.squealG.connect(bus);
  c.squealT = keep(ctx.createOscillator()); c.squealT.type = "sine"; c.squealTG = keep(gainNode(0));
  c.squealT.connect(c.squealTG).connect(bus); c.squealT.start();
  c.gravel = keep(loopSrc(noise())); c.gravelF = keep(biquad("bandpass", 260, 0.9)); c.gravelG = keep(gainNode(0));
  c.gravel.connect(c.gravelF).connect(c.gravelG).connect(bus);
  c.hiss = keep(loopSrc(noise())); c.hissF = keep(biquad("highpass", 3000, 0.5)); c.hissG = keep(gainNode(0));
  c.hiss.connect(c.hissF).connect(c.hissG).connect(bus);
  c.air = keep(loopSrc(noise())); c.airF = keep(biquad("lowpass", 500, 0.5)); c.airG = keep(gainNode(0));
  c.air.connect(c.airF).connect(c.airG).connect(bus);
  c.nitro = keep(loopSrc(noise())); c.nitroF = keep(biquad("bandpass", 900, 0.8)); c.nitroG = keep(gainNode(0));
  c.nitro.connect(c.nitroF).connect(c.nitroG).connect(bus);
  car = c;
}

export function stop() {
  if (!car) return;
  for (const n of car.nodes) { try { n.stop && n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} }
  car.bus.disconnect();
  car = null;
}

/** s: { rpm 0..1, throttle, speed m/s, slip, nitro, grass, gear, wet } */
export function update(s) {
  const c = car;
  if (!c || !ctx) return;
  const t = ctx.currentTime;
  const thr = s.throttle || 0;
  c.rpmS += (s.rpm - c.rpmS) * 0.5;
  if (!c.electric) {
    const P = c.P;
    const rpm = P.idle + Math.max(0, Math.min(1.05, (c.rpmS - 0.15) / 0.82)) * (P.red - P.idle);
    const rn = (rpm - P.idle) / (P.red - P.idle);
    // gear change: a short power cut, a blow-off on turbo cars
    if (s.gear > c.gear && s.gear > 1 && thr > 0.5) {
      c.cut = t + 0.11;
      if (P.turbo && c.boost > 0.4) blowOff(c.bus, c.boost);
      if (P.antilag || rn > 0.8) pops(c.bus, 2, P);
    }
    c.gear = s.gear;
    const cutNow = t < c.cut;
    const load = cutNow ? 0.15 : thr;
    c.src.playbackRate.setTargetAtTime(rpm / BASE_RPM, t, cutNow ? 0.05 : 0.025);
    set(c.pre.gain, 0.5 + load * 1.6, 0.04);              // harder hits -> more saturation and rasp
    set(c.intake.gain, 1 + load * 8 + rn * 3, 0.06);      // intake roar on load
    set(c.tone.frequency, 700 + load * 3800 + rn * 3500, 0.05);
    set(c.eng.gain, (0.09 + load * 0.18 + rn * 0.07) * (cutNow ? 0.45 : 1), cutNow ? 0.02 : 0.05);
    set(c.subG.gain, (0.05 + load * 0.12) * (P.cyl >= 8 ? 1.4 : 0.8), 0.08);
    if (P.turbo) {
      c.boost += ((thr > 0.5 && !cutNow ? Math.min(1, rn * 1.3) : 0) - c.boost) * (thr > 0.5 ? 0.04 : 0.25);
      set(c.turbo.frequency, 2200 + c.boost * 5200, 0.1);
      set(c.turboG.gain, c.boost * 0.012 * P.turbo, 0.1);
      set(c.turboNG.gain, c.boost * 0.03 * P.turbo, 0.1);
      set(c.turboBP.frequency, 2500 + c.boost * 3000, 0.1);
    }
    if (P.sc) { set(c.whine.frequency, rpm * 0.55, 0.03); set(c.whineG.gain, 0.008 + thr * 0.03 * rn, 0.05); }
    // lifting off at high revs: exhaust crackles for a moment
    if (c.lastThrottle > 0.6 && thr < 0.2 && rn > 0.45) c.popUntil = t + 0.5 + Math.random() * 0.6;
    if (t < c.popUntil && t > c.nextPop) { pops(c.bus, 1, P); c.nextPop = t + 0.05 + Math.random() * 0.14; }
  } else {
    const f = 120 + c.rpmS * 2600;
    set(c.m1.frequency, f, 0.03); set(c.m2.frequency, f * 2.98, 0.03);
    set(c.inv.frequency, 3200 + c.rpmS * 900, 0.05);
    set(c.mG.gain, 0.015 + thr * 0.05 + c.rpmS * 0.03, 0.05);
    set(c.invG.gain, s.speed < 12 ? 0.006 * thr + 0.002 : 0.001, 0.1);
  }
  c.lastThrottle = thr;
  const v = s.speed;
  // tyres: rolling roar, squeal, grass/gravel rumble, wet hiss, wind
  set(c.rollG.gain, Math.min(0.22, v * 0.004) * (s.grass ? 0.4 : 1), 0.1);
  set(c.rollF.frequency, 180 + v * 7, 0.1);
  const sq = s.grass ? 0 : Math.min(1, Math.max(0, s.slip - 2.0) / 5) * Math.min(1, v / 8);
  set(c.squealG.gain, sq * 0.4, 0.04);
  set(c.squealTG.gain, sq * 0.03, 0.04);
  c.squealT.frequency.setTargetAtTime(950 + Math.random() * 180 + s.slip * 12, t, 0.02);
  set(c.sq1.frequency, 1000 + s.slip * 25 + Math.random() * 60, 0.03);
  set(c.gravelG.gain, s.grass ? Math.min(0.4, v * 0.012) * (0.7 + Math.random() * 0.6) : 0, 0.03);
  set(c.hissG.gain, s.wet ? Math.min(0.12, v * 0.0025) : 0, 0.1);
  set(c.airG.gain, Math.min(0.16, v * v * 0.00006), 0.1);
  set(c.airF.frequency, 300 + v * 9, 0.1);
  set(c.nitroG.gain, s.nitro ? 0.16 : 0, 0.05);
}

function burst(dest, { type = "bandpass", f = 800, q = 1, gain = 0.3, dur = 0.1, attack = 0.002, at = 0, fEnd }) {
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource(); src.buffer = noise();
  const b = biquad(type, f, q);
  if (fEnd) b.frequency.exponentialRampToValueAtTime(fEnd, t + dur);
  const g = gainNode(0);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  src.connect(b).connect(g).connect(dest);
  src.start(t, Math.random()); src.stop(t + dur + 0.05);
}
function tone(dest, { f = 100, fEnd, gain = 0.3, dur = 0.2, at = 0, type = "sine" }) {
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (fEnd) o.frequency.exponentialRampToValueAtTime(fEnd, t + dur);
  const g = gainNode(0);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  o.connect(g).connect(dest);
  o.start(t); o.stop(t + dur + 0.02);
}
function pops(dest, n, P) {
  for (let k = 0; k < n; k++) {
    const at = k * (0.04 + Math.random() * 0.05);
    burst(dest, { type: "bandpass", f: 500 + Math.random() * 500, q: 1.2, gain: 0.22 + Math.random() * 0.2, dur: 0.05 + Math.random() * 0.04, at });
    tone(dest, { f: P.f[0] * 1.2, fEnd: P.f[0] * 0.6, gain: 0.25, dur: 0.06, at });
  }
}
function blowOff(dest, boost) {
  burst(dest, { type: "highpass", f: 2500, q: 0.7, gain: 0.12 * boost, attack: 0.01, dur: 0.35, fEnd: 1200 });
  burst(dest, { type: "bandpass", f: 5200, q: 3, gain: 0.08 * boost, attack: 0.005, dur: 0.18, fEnd: 2600 });
}

// ------------------------------------------------------------------------------------- impacts
/** crash into a wall or another car */
export function crash(strength) {
  if (!ctx) return;
  const s = Math.min(1.6, strength);
  tone(out, { f: 85, fEnd: 38, gain: Math.min(0.8, 0.35 * s), dur: 0.3 });
  burst(out, { type: "lowpass", f: 380, q: 0.8, gain: Math.min(0.7, 0.32 * s), dur: 0.25 });
  if (s > 0.45) {
    burst(out, { type: "bandpass", f: 1900, q: 1.5, gain: Math.min(0.5, 0.22 * s), dur: 0.16 }); // crunch
    for (let k = 0; k < 2 + Math.floor(s * 2); k++) {
      const f = 1800 + Math.random() * 2600;
      tone(out, { f, fEnd: f * 0.97, gain: 0.045 * s, dur: 0.18 + Math.random() * 0.2, at: Math.random() * 0.08, type: "triangle" }); // metal clang
    }
  }
}
/** landing after a jump */
export function land(strength) {
  if (!ctx) return;
  const s = Math.min(1.5, strength);
  tone(out, { f: 70, fEnd: 32, gain: Math.min(0.8, 0.4 * s), dur: 0.35 });
  burst(out, { type: "lowpass", f: 220, q: 1, gain: Math.min(0.6, 0.3 * s), dur: 0.3 });
  burst(out, { type: "bandpass", f: 900, q: 2, gain: 0.08 * s, dur: 0.12, at: 0.03 }); // suspension knock
}

// ------------------------------------------------------------------------------------ rival engines
const voices = [];
export function others(list) {
  // list: [{ key, id, electric, rpm, dist, pan, closing }] sorted nearest first
  if (!ctx) return;
  while (voices.length < 3) {
    const pan = ctx.createStereoPanner(), g = gainNode(0), lp = biquad("lowpass", 1500, 0.7), r = biquad("peaking", 120, 1, 8);
    r.connect(lp).connect(g).connect(pan).connect(out);
    voices.push({ key: null, src: null, pan, g, lp, r });
  }
  const want = list.slice(0, 3);
  for (const v of voices) if (v.key && !want.some((w) => w.key === v.key)) { set(v.g.gain, 0, 0.08); v.key = null; v.dead = ctx.currentTime + 0.4; }
  for (const w of want) {
    let v = voices.find((q) => q.key === w.key);
    if (!v) {
      v = voices.find((q) => !q.key);
      if (!v) continue;
      if (v.src) { try { v.src.stop(ctx.currentTime + 0.3); } catch (e) {} }
      const id = PROFILES[w.id] ? w.id : "comet";
      v.src = loopSrc(w.electric ? pulseBuffer("zippy") : pulseBuffer(id));
      v.src.connect(v.r);
      v.electric = w.electric;
      v.P = PROFILES[id];
      v.key = w.key;
      v.g.gain.value = 0;
    }
    const P = v.P;
    const rpm = P.idle + Math.max(0, Math.min(1, (w.rpm - 0.15) / 0.82)) * (P.red - P.idle);
    const doppler = Math.max(0.7, Math.min(1.4, 343 / (343 - Math.max(-80, Math.min(80, w.closing)))));
    v.src.playbackRate.setTargetAtTime((v.electric ? rpm * 2.2 : rpm) / BASE_RPM * doppler, ctx.currentTime, 0.05);
    v.r.frequency.value = P.f[0];
    const near = 1 / (1 + (w.dist / 14) ** 2);
    set(v.g.gain, (v.electric ? 0.05 : 0.32) * near, 0.06);
    set(v.lp.frequency, 500 + 4000 * near, 0.1);
    set(v.pan.pan, Math.max(-0.9, Math.min(0.9, w.pan)), 0.05);
  }
}
export function stopOthers() {
  for (const v of voices) { try { v.src && v.src.stop(); } catch (e) {} v.src = null; v.key = null; v.g.gain.value = 0; }
}
