// All original creatures, the hunter and the dog companion, plus their procedural animation.
import * as THREE from "three";
import { buildCreature } from "./creature.js";

export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o });
export const glow = (color, i = 2) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: i });
export const ball = (r, m, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m); o.scale.set(sx, sy, sz); return o; };
export const cone = (r, h, m, rx = 0, rz = 0) => { const g = new THREE.ConeGeometry(r, h, 8); g.translate(0, h / 2, 0); const o = new THREE.Mesh(g, m); o.rotation.set(rx, 0, rz); o.castShadow = true; return o; };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export const speckle = (p, c, amt) => c.multiplyScalar(1 + (hash(Math.round(p[0] * 14), Math.round(p[1] * 14), Math.round(p[2] * 14)) - 0.5) * amt);
export const B = (bone, a, b, ra, rb, color, k) => ({ bone, a, b, ra, rb, color, k });

// ---------- shared four-legged skeleton ----------
export function quadBones(o) {
  const { h, len, w, neckY, neckZ, headY, headZ } = o;
  const hz = len / 2, bones = [
    ["root", null, [0, h, 0]], ["chest", "root", [0, h, hz * 0.6]], ["hips", "root", [0, h, -hz * 0.6]],
    ["neck", "chest", [0, neckY, neckZ]], ["head", "neck", [0, headY, headZ]], ["jaw", "head", [0, headY - o.jawDrop, headZ + 0.05]],
    ["tail1", "hips", [0, h + 0.05, -hz]], ["tail2", "tail1", [0, h + o.tailUp * 0.5, -hz - o.tail * 0.5]], ["tail3", "tail2", [0, h + o.tailUp, -hz - o.tail]],
  ];
  for (const [side, x] of [["L", w], ["R", -w]]) for (const [end, z, par] of [["F", hz * 0.65, "chest"], ["B", -hz * 0.65, "hips"]]) {
    bones.push([`leg${end}${side}`, par, [x, h - 0.05 * h, z]], [`knee${end}${side}`, `leg${end}${side}`, [x, h * 0.5, z + (end === "F" ? -0.04 : 0.07) * len]], [`foot${end}${side}`, `knee${end}${side}`, [x, h * 0.08, z]]);
  }
  return bones;
}
export function quadLegs(bones, rTop, rMid, rFoot, color, sock) {
  const at = Object.fromEntries(bones.map((b) => [b[0], b[2]])), out = [];
  for (const s of ["FL", "FR", "BL", "BR"]) {
    const l = at[`leg${s}`], k = at[`knee${s}`], f = at[`foot${s}`];
    out.push(B(`leg${s}`, l, k, rTop, rMid, color), B(`knee${s}`, k, f, rMid, rFoot, color),
      B(`foot${s}`, f, [f[0], f[1], f[2] + rFoot * 1.6], rFoot * 1.15, rFoot, sock, 0.06));
  }
  return out;
}

// ---------- the dog companion ----------
export const PUPS = [
  { id: "gold", name: "Goldie", c: [0xe0a04a, 0xfff1d8, 0x9a5a26], ear: "floppy" }, { id: "snow", name: "Snowy", c: [0xccd4dc, 0xdfe5ea, 0x8fa4bd], ear: "floppy" },
  { id: "midnight", name: "Midnight", c: [0x3b3f63, 0xc9d2ff, 0x23253d], ear: "floppy" }, { id: "cocoa", name: "Cocoa", c: [0x7a4a2c, 0xf0d9bd, 0x45281a], ear: "floppy" },
  { id: "fox", name: "Ember", c: [0xe0641f, 0xfff4e6, 0x3a1a10], ear: "pointy" }, { id: "husky", name: "Storm", c: [0x66758a, 0xffffff, 0x2f3a4c], ear: "pointy", eye: 0x2f8fe0 },
  { id: "panda", name: "Bao", c: [0xd8d4cc, 0xe4e0d8, 0x1d1d22], ear: "round" }, { id: "nebula", name: "Nebula", c: [0x6a3fb8, 0xf2c8ff, 0x35e0d8], ear: "pointy", eye: 0x20d8c8 },
];
export function makeDog(coat = "gold", acc = "none") {
  const K = PUPS.find((p) => p.id === coat) || PUPS[0], [fur, cream, dark] = K.c;
  const bones = quadBones({ h: 0.5, len: 0.74, w: 0.17, neckY: 0.66, neckZ: 0.34, headY: 0.86, headZ: 0.48, jawDrop: 0.1, tail: 0.36, tailUp: 0.34 });
  bones.push(["earL", "head", [0.17, 1.04, 0.45]], ["earR", "head", [-0.17, 1.04, 0.45]]);
  const sock = coat === "panda" ? dark : cream, ears = [];
  for (const [s, n] of [[1, "earL"], [-1, "earR"]]) ears.push(
    K.ear === "floppy" ? B(n, [0.19 * s, 1.07, 0.45], [0.34 * s, 0.86, 0.43], 0.085, 0.105, dark, 0.05)
    : K.ear === "round" ? B(n, [0.19 * s, 1.1, 0.45], [0.21 * s, 1.13, 0.45], 0.095, 0.095, dark, 0.04)
    : B(n, [0.16 * s, 1.06, 0.45], [0.24 * s, 1.32, 0.42], 0.1, 0.02, fur, 0.05));
  const bushy = K.ear === "pointy" ? 1.45 : 1;
  const blobs = [
    B("chest", [0, 0.52, 0.2], [0, 0.52, 0.05], 0.23, 0.21, fur), B("hips", [0, 0.52, -0.08], [0, 0.52, -0.24], 0.19, 0.2, fur),
    B("chest", [0, 0.45, 0.26], [0, 0.62, 0.34], 0.17, 0.13, cream), B("neck", [0, 0.6, 0.3], [0, 0.82, 0.46], 0.15, 0.14, fur),
    B("head", [0, 0.89, 0.49], [0, 0.89, 0.5], 0.27, 0.27, fur, 0.08),
    B("head", [0, 0.8, 0.66], [0, 0.79, 0.8], 0.13, 0.085, cream, 0.07), B("head", [0.09, 0.8, 0.62], [-0.09, 0.8, 0.62], 0.11, 0.11, cream, 0.06),
    B("jaw", [0, 0.73, 0.6], [0, 0.72, 0.74], 0.07, 0.045, cream, 0.04), ...ears,
    B("tail1", [0, 0.56, -0.36], [0, 0.72, -0.54], 0.08 * bushy, 0.095 * bushy, fur), B("tail2", [0, 0.72, -0.54], [0, 0.9, -0.66], 0.095 * bushy, 0.07 * bushy, fur), B("tail3", [0, 0.9, -0.66], [0, 0.98, -0.62], 0.07 * bushy, 0.035, cream),
    ...quadLegs(bones, 0.11, 0.072, 0.062, coat === "panda" ? dark : fur, sock),
  ];
  const d = buildCreature({ key: "dog-" + coat, bones, blobs, step: 0.022, smooth: 0.09, roughness: 0.95, skin: "fur",
    paint: (p, c) => {
      const ax = Math.abs(p[0]);
      if (coat === "panda") { if (Math.hypot(ax - 0.12, p[1] - 0.93) < 0.085 && p[2] > 0.6) c.set(dark); }
      else if (ax < 0.045 && p[1] > 0.9 && p[2] > 0.6) c.set(cream);
      if (coat === "husky" && p[1] > 0.95 && ax > 0.045 && p[2] > 0.55) c.set(dark);
      if (coat === "nebula" && Math.sin(p[2] * 17 + p[1] * 9) > 0.8 && p[1] > 0.45) c.set(dark);
      speckle(p, c, 0.12);
    } });
  for (const x of [0.115, -0.115]) {
    d.attach("head", ball(0.072, std(0x140b08, { roughness: 0.06 }), 1, 1.12, 0.62), [x, 0.93, 0.725]);
    if (K.eye) d.attach("head", ball(0.055, std(K.eye, { roughness: 0.1 }), 1, 1.1, 0.5), [x, 0.93, 0.746]), d.attach("head", ball(0.034, std(0x05060a, { roughness: 0.05 }), 1, 1.1, 0.5), [x, 0.93, 0.762]);
    d.attach("head", ball(0.018, glow(0xffffff, 1.1)), [x + 0.02, 0.962, 0.778]);
    d.attach("head", ball(0.009, glow(0xffffff, 1)), [x - 0.022, 0.91, 0.778]);
    d.attach("head", ball(0.028, std(dark, { roughness: 1 }), 1.5, 0.5, 0.6), [x, 1.025, 0.7]);
  }
  d.attach("head", ball(0.042, std(0x1a1212, { roughness: 0.25 }), 1.25, 0.9, 0.9), [0, 0.825, 0.89]);
  d.tongue = d.attach("jaw", ball(0.045, std(0xff6f86), 0.85, 0.3, 1.5), [0, 0.735, 0.75]);
  d.attach("neck", new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.025, 8, 24), std(0x27c7ff, { metalness: 0.6 })), [0, 0.68, 0.37]).rotation.x = 1.0;
  d.attach("neck", ball(0.035, glow(0x6ff6ff, 1.6)), [0, 0.57, 0.48]);
  const cyl = (a, b, h, m, n = 24) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, n), m); o.castShadow = true; return o; };
  if (acc === "scarf") { const m = std(0xe0342f, { roughness: 0.95 }), t = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 10, 24), m); d.attach("neck", t, [0, 0.68, 0.36]).rotation.x = 1.0; const e = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 0.03), m); d.attach("chest", e, [0.12, 0.54, 0.47]).rotation.z = 0.25; }
  if (acc === "cap") { const m = std(0x2f6fe0), g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 10, 0, 6.3, 0, 1.5), m)); const v = cyl(0.13, 0.13, 0.02, m); v.position.set(0, 0.02, 0.17); g.add(v); g.rotation.x = 0.1; d.attach("head", g, [0, 1.09, 0.5]); }
  if (acc === "visor") { const o = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.055, 10, 32, Math.PI), std(0x12e0ff, { emissive: 0x0a90c0, emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.1, transparent: true, opacity: 0.6 })); d.attach("head", o, [0, 0.93, 0.52]).rotation.x = Math.PI / 2; }
  if (acc === "crown") { const m = std(0xffc83a, { metalness: 0.9, roughness: 0.2 }), g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.07, 20, 1, true), Object.assign(m, { side: 2 }))); for (let i = 0; i < 6; i++) { const k = cone(0.03, 0.08, m); k.position.set(Math.cos(i * 1.047) * 0.115, 0.03, Math.sin(i * 1.047) * 0.115); g.add(k); } d.attach("head", g, [0, 1.18, 0.48]); }
  if (acc === "jetpack") { const m = std(0xdfe4ea, { metalness: 0.5 }); for (const x of [0.09, -0.09]) { d.attach("chest", cyl(0.06, 0.07, 0.26, m), [x, 0.79, 0.1]).rotation.x = Math.PI / 2; d.attach("chest", ball(0.05, glow(0xff8a2a, 1.6)), [x, 0.79, -0.04]); } }
  if (acc === "wings") { const m = new THREE.MeshStandardMaterial({ color: 0xbfe8ff, emissive: 0x4fb8e0, emissiveIntensity: 0.25, side: 2, transparent: true, opacity: 0.85 }); for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.2 - i * 0.03, 10, 6), m); f.scale.set(0.3, 1.3, 0.06); f.rotation.set(-0.5, 0, -s * (0.5 + i * 0.33)); d.attach("chest", f, [s * (0.17 + i * 0.05), 0.88 - i * 0.05, 0.02 - i * 0.04]); } }
  return d;
}

export function animDog(d, t, speed, mood) {
  const b = d.bones, run = Math.min(1, speed / 6), ph = d.phase = (d.phase || 0) + (speed * 2.2) * (1 / 60);
  gait(b, ph, run, 0.75, speed > 4);
  const sit = mood === "sit" ? 1 : 0;
  b.root.position.y = 0.5 + Math.abs(Math.sin(ph)) * 0.07 * run - sit * 0.1 + Math.sin(t * 2.4) * 0.006;
  b.root.rotation.x = -sit * 0.5;
  if (sit) for (const s of ["BL", "BR"]) { b[`leg${s}`].rotation.x = -0.8; b[`knee${s}`].rotation.x = 1.7; }
  if (sit) for (const s of ["FL", "FR"]) b[`leg${s}`].rotation.x = 0.5;
  const happy = mood === "happy" || mood === "sit" ? 1 : 0.45;
  b.tail1.rotation.y = Math.sin(t * (6 + happy * 9)) * 0.55 * happy;
  b.tail2.rotation.y = Math.sin(t * (6 + happy * 9) - 0.8) * 0.5 * happy;
  b.neck.rotation.x = mood === "sniff" ? 0.75 : mood === "bark" ? -0.35 : sit * 0.35;
  b.head.rotation.z = mood === "sit" ? Math.sin(t * 0.9) * 0.22 : 0;
  b.head.rotation.x = Math.sin(t * 1.7) * 0.04;
  b.jaw.rotation.x = mood === "bark" ? Math.max(0, Math.sin(t * 16)) * 0.55 : 0.12 + Math.sin(t * 7) * 0.05;
  b.earL.rotation.z = Math.sin(ph * 2) * 0.25 * run + Math.sin(t * 1.3) * 0.03;
  b.earR.rotation.z = -b.earL.rotation.z;
}

function gait(b, ph, run, amp, gallop) {
  const off = gallop ? { FL: 0, FR: 0.5, BL: Math.PI, BR: Math.PI + 0.5 } : { FL: 0, FR: Math.PI, BL: Math.PI, BR: 0 };
  for (const s in off) {
    const p = ph + off[s], lift = Math.max(0, -Math.cos(p));
    b[`leg${s}`].rotation.x = Math.sin(p) * amp * run;
    b[`knee${s}`].rotation.x = lift * run * (s[0] === "F" ? 1.1 : -0.7);
    b[`foot${s}`].rotation.x = -b[`leg${s}`].rotation.x * 0.5;
  }
}

// ---------- the hunter ----------
export const HUNTERS = [
  ["Kai", "m", 0xd9a071, "spiky", 0x1c1512, 0x4a2f1a], ["Maya", "f", 0xc98d5e, "long", 0x20130f, 0x4a2f1a], ["Leo", "m", 0xf0c29a, "short", 0x9a6a34, 0x3a78b8], ["Zara", "f", 0x8a5a3a, "curly", 0x17100e, 0x3a2415],
  ["Arjun", "m", 0xb97d50, "short", 0x120d0c, 0x2e1b10], ["Mia", "f", 0xf4cdaa, "pony", 0xc98a3a, 0x3f9a5a], ["Jay", "m", 0x74482e, "curly", 0x120d0c, 0x2e1b10], ["Yuki", "f", 0xf0cba8, "bob", 0x1a1a2e, 0x2a1c14],
  ["Finn", "m", 0xf2c6a0, "wavy", 0xb8431f, 0x3f9a5a], ["Nova", "f", 0xe6b48c, "pony", 0xff5aa8, 0x7a4ad0], ["Rex", "m", 0xc48a5c, "mohawk", 0x23c8e8, 0x4a2f1a], ["Luna", "f", 0xdca57a, "bun", 0xd9dfff, 0x3a78b8],
].map(([name, body, skin, hair, hairColor, eye], id) => ({ id, name, body, skin, hair, hairColor, eye }));

function makeHead(L) {
  const f = L.body === "f", H = (a, b, ra, rb, k) => B("h", a, b, ra, rb, L.skin, k);
  const g = new THREE.Group(), one = [["h", null, [0, 0, 0]]];
  g.add(buildCreature({ key: `head-${L.body}-${L.skin}`, rigid: true, bones: one, step: 0.0105, smooth: 0.05, roughness: 0.62, blobs: [
    H([0, 0.03, -0.012], [0, 0.035, -0.02], 0.132, 0.132), H([0, -0.02, 0.03], [0, -0.07, 0.045], 0.102, f ? 0.064 : 0.074),
    H([0.024, -0.104, 0.055], [-0.024, -0.104, 0.055], f ? 0.034 : 0.042, f ? 0.034 : 0.042, 0.05), H([0, 0.005, 0.128], [0, -0.03, 0.142], 0.012, 0.018, 0.03),
    H([0.13, -0.01, -0.01], [0.138, 0.02, -0.018], 0.02, 0.026, 0.02), H([-0.13, -0.01, -0.01], [-0.138, 0.02, -0.018], 0.02, 0.026, 0.02),
    H([0.014, -0.078, 0.112], [-0.014, -0.078, 0.112], 0.012, 0.012, 0.03), H([0.052, -0.045, 0.07], [0.056, -0.04, 0.066], 0.04, 0.04, 0.05), H([-0.052, -0.045, 0.07], [-0.056, -0.04, 0.066], 0.04, 0.04, 0.05), H([0, -0.1, -0.045], [0, -0.22, -0.045], 0.05, 0.056, 0.022)],
    paint: (p, c) => { const ax = Math.abs(p[0]); if (p[2] > 0.06 && Math.hypot(ax - 0.07, p[1] + 0.035) < 0.028) c.lerp(new THREE.Color(0xe07060), 0.16); } }));
  for (const s of [1, -1]) {
    const add = (o, x, y, z) => { o.position.set(x * s, y, z); g.add(o); return o; };
    add(ball(0.0285, std(0xf6f6f4, { roughness: 0.15 }), 1.15, 0.85, 0.8), 0.047, 0.012, 0.103);
    add(ball(0.0165, std(L.eye, { roughness: 0.08 }), 1, 1, 0.5), 0.046, 0.011, 0.121);
    add(ball(0.0075, std(0x050505, { roughness: 0.05 }), 1, 1, 0.5), 0.046, 0.011, 0.1265);
    add(ball(0.0032, glow(0xffffff, 1)), 0.05, 0.017, 0.13);
    const lid = add(new THREE.Mesh(new THREE.SphereGeometry(0.0285, 14, 8, 0, 6.3, 0, 0.95), std(L.skin)), 0.047, 0.0125, 0.102); lid.scale.set(1.15, 0.9, 0.85);
    const brow = add(new THREE.Mesh(new THREE.CapsuleGeometry(f ? 0.0045 : 0.007, 0.036, 3, 8), std(L.hairColor, { roughness: 1 })), 0.049, 0.052, 0.117); brow.rotation.set(0, 0.35 * s, Math.PI / 2 - 0.1 * s);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0046, 8, 24, 1.45), std(f ? 0xb84a56 : new THREE.Color(L.skin).lerp(new THREE.Color(0x7a2a28), 0.5), { roughness: 0.55 })); smile.rotation.z = -Math.PI / 2 - 0.725; smile.scale.z = 2; smile.position.set(0, -0.043, 0.122); g.add(smile);
  const C = (a, b, ra, rb, k) => B("h", a, b, ra, rb, L.hairColor, k);
  const cap = [C([0, 0.062, -0.034], [0, 0.03, -0.055], 0.138, 0.13), C([0.1, 0.06, 0.0], [0.115, 0.0, -0.03], 0.05, 0.035), C([-0.1, 0.06, 0.0], [-0.115, 0.0, -0.03], 0.05, 0.035)];
  const S = { short: [C([0.07, 0.135, 0.075], [-0.06, 0.142, 0.078], 0.03, 0.036)], wavy: [C([0.09, 0.12, 0.08], [-0.03, 0.15, 0.09], 0.035, 0.045), C([-0.04, 0.15, 0.08], [-0.1, 0.09, 0.075], 0.045, 0.022)],
    spiky: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const a = (i % 3 - 1) * 0.07, z = 0.075 - Math.floor(i / 3) * 0.08; return C([a, 0.14, z], [a * 1.7, 0.235, z + 0.025], 0.042, 0.006, 0.03); }),
    mohawk: [0, 1, 2, 3, 4, 5].map((i) => { const a = 1.0 + i * 0.42; return C([0, 0.04 + Math.sin(a) * 0.13, -0.02 + Math.cos(a) * 0.13], [0, 0.04 + Math.sin(a) * 0.235, -0.03 + Math.cos(a) * 0.23], 0.04, 0.012, 0.03); }),
    curly: Array.from({ length: 22 }, (_, i) => { const y = 1 - (i / 21) * 1.25, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, z = Math.sin(a) * r; return C([Math.cos(a) * r * 0.15, 0.05 + y * 0.15, -0.03 + (z > 0.4 && y < 0.55 ? -0.2 : z) * 0.14], [Math.cos(a) * r * 0.16, 0.06 + y * 0.15, -0.035 + (z > 0.4 && y < 0.55 ? -0.2 : z) * 0.14], 0.055, 0.05, 0.02); }),
    long: [C([0, 0.02, -0.1], [0, -0.27, -0.12], 0.115, 0.07), C([0.115, 0.05, 0.01], [0.12, -0.2, 0.0], 0.04, 0.025), C([-0.115, 0.05, 0.01], [-0.12, -0.2, 0.0], 0.04, 0.025), C([0.03, 0.15, 0.075], [-0.08, 0.1, 0.09], 0.03, 0.022)],
    bob: [C([0, 0.0, -0.08], [0, -0.09, -0.07], 0.13, 0.11), C([0.118, 0.05, 0.02], [0.12, -0.09, 0.03], 0.04, 0.036), C([-0.118, 0.05, 0.02], [-0.12, -0.09, 0.03], 0.04, 0.036), C([0.075, 0.105, 0.088], [-0.075, 0.105, 0.088], 0.032, 0.032)],
    pony: [C([0, 0.1, -0.15], [0, 0.04, -0.23], 0.045, 0.055, 0.02), C([0, 0.04, -0.23], [0, -0.22, -0.21], 0.055, 0.015), C([0.03, 0.15, 0.075], [-0.085, 0.09, 0.085], 0.03, 0.02)],
    bun: [C([0, 0.2, -0.08], [0, 0.21, -0.08], 0.07, 0.07, 0.02), C([0.06, 0.14, 0.07], [-0.07, 0.12, 0.08], 0.028, 0.024)] }[L.hair];
  if (L.hair !== "mohawk") g.add(buildCreature({ key: `hair-${L.hair}-${L.hairColor}`, rigid: true, bones: one, step: 0.0125, smooth: 0.035, roughness: 0.55, skin: "fur", blobs: [...cap, ...S] }));
  else g.add(buildCreature({ key: `hair-m-${L.hairColor}`, rigid: true, bones: one, step: 0.0125, smooth: 0.035, roughness: 0.55, skin: "fur", blobs: S }));
  return g;
}

export const OUTFITS = [
  { id: "scout", name: "Scout blue", c: [0x2f6fc0, 0xe8edf4, 0x6ff6ff], cost: 0 }, { id: "ranger", name: "Ranger green", c: [0x3c7a45, 0xc9b27a, 0x9dff6a], cost: 0 }, { id: "blaze", name: "Blaze red", c: [0xb8322a, 0x2a2a30, 0xffb03a], cost: 0 },
  { id: "sakura", name: "Sakura pink", c: [0xd85a98, 0xffffff, 0xff9ad0], cost: 800 }, { id: "stealth", name: "Stealth black", c: [0x23262e, 0x4a5262, 0xff3a4a], cost: 1500 }, { id: "arctic", name: "Arctic white", c: [0xdfe8f0, 0x5a86b8, 0x6fd8ff], cost: 2500 },
  { id: "neon", name: "Neon violet", c: [0x5a2ab8, 0x18e0c8, 0xff4af0], cost: 4500 }, { id: "legend", name: "Golden legend", c: [0xd89a2a, 0x3a2410, 0xfff08a], cost: 10000, metal: 0.6 },
];

/** look: { hunter: preset index, outfit: id } */
export function makeHunter(look = {}, weapon = 0) {
  const L = HUNTERS[look.hunter] || HUNTERS[0], O = OUTFITS.find((o) => o.id === look.outfit) || OUTFITS[0], [suit, trim, light] = O.c, f = L.body === "f";
  const sh = f ? 0.195 : 0.23, wst = f ? 0.105 : 0.13;
  const bones = [["hips", null, [0, 0.86, 0]], ["spine", "hips", [0, 1.03, 0]], ["chest", "spine", [0, 1.2, 0]], ["head", "chest", [0, 1.46, 0]]];
  for (const [s, x] of [["L", 1], ["R", -1]]) bones.push(
    [`arm${s}`, "chest", [sh * x, 1.35, 0]], [`fore${s}`, `arm${s}`, [(sh + 0.08) * x, 1.07, 0]], [`hand${s}`, `fore${s}`, [(sh + 0.11) * x, 0.81, 0.03]],
    [`leg${s}`, "hips", [0.1 * x, 0.86, 0]], [`shin${s}`, `leg${s}`, [0.11 * x, 0.47, 0.01]], [`boot${s}`, `shin${s}`, [0.11 * x, 0.09, 0]]);
  const dark = 0x1f2530, pad = 0x343c4c;
  const blobs = [
    B("hips", [0.06, 0.88, 0], [-0.06, 0.88, 0], f ? 0.125 : 0.12, f ? 0.125 : 0.12, dark), B("spine", [0, 0.98, 0], [0, 1.1, 0], wst, wst + 0.015, suit),
    B("chest", [0.075, 1.26, 0.01], [-0.075, 1.26, 0.01], f ? 0.13 : 0.15, f ? 0.13 : 0.15, suit), B("chest", [0, 1.36, 0], [0, 1.43, 0], 0.075, 0.06, dark),
  ];
  for (const [s, x] of [["L", 1], ["R", -1]]) { const w = f ? 0.87 : 1; blobs.push(
    B(`arm${s}`, [sh * x, 1.34, 0], [(sh + 0.08) * x, 1.07, 0], 0.078 * w, 0.055 * w, suit, 0.06), B(`fore${s}`, [(sh + 0.08) * x, 1.07, 0], [(sh + 0.11) * x, 0.84, 0.03], 0.056 * w, 0.043 * w, pad, 0.05),
    B(`hand${s}`, [(sh + 0.11) * x, 0.8, 0.035], [(sh + 0.115) * x, 0.735, 0.05], 0.047 * w, 0.038 * w, dark, 0.04),
    B(`leg${s}`, [0.09 * x, 0.84, 0], [0.11 * x, 0.47, 0.01], 0.1 * w, 0.066 * w, dark, 0.06), B(`shin${s}`, [0.11 * x, 0.47, 0.01], [0.11 * x, 0.15, -0.01], 0.07 * w, 0.055 * w, pad, 0.05),
    B(`boot${s}`, [0.11 * x, 0.07, -0.02], [0.11 * x, 0.055, 0.12], 0.075, 0.058, dark, 0.04)); }
  const h = buildCreature({ key: `body-${L.body}-${O.id}`, bones, blobs, step: 0.02, smooth: 0.07, roughness: 0.7, metalness: O.metal || 0.05, skin: "cloth",
    paint: (p, c) => { const ax = Math.abs(p[0]); if (p[1] > 0.98 && p[1] < 1.4 && ax > wst * 0.62 && ax < sh - 0.03 && p[2] > 0) c.set(trim); if (p[1] > 0.55 && p[1] < 0.6 && ax > 0.02) c.set(light).multiplyScalar(0.6); } });
  const armour = std(suit, { metalness: 0.45, roughness: 0.38 }), white = std(trim, { metalness: 0.3, roughness: 0.4 }), metal = std(0x2c3442, { metalness: 0.5, roughness: 0.4 }), lit = glow(light, 1.6);
  const R = (w, hh, d, m, r = 0.02) => { const s = new THREE.Shape(), x = w / 2 - r, y = hh / 2 - r; s.absarc(x, y, r, 0, 1.571); s.absarc(-x, y, r, 1.571, 3.142); s.absarc(-x, -y, r, 3.142, 4.712); s.absarc(x, -y, r, 4.712, 6.283); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }); g.translate(0, 0, -d / 2); const o = new THREE.Mesh(g, m); o.castShadow = true; return o; };
  h.attach("head", makeHead(L), [0, 1.62, 0.01]);
  const gog = new THREE.Group();
  for (const x of [0.047, -0.047]) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.041, 0.055, 18), metal); tube.rotation.x = Math.PI / 2; tube.position.x = x; gog.add(tube);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.028, 18), glow(0x49ff7a, 0.45)); lens.position.set(x, 0, 0.029); gog.add(lens);
  }
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.011, 6, 28), metal); strap.rotation.x = Math.PI / 2; strap.position.z = -0.135; gog.add(strap);
  h.goggles = h.attach("head", gog, [0, 1.735, 0.135]); h.gogglesY = h.goggles.position.y;
  for (const x of [1, -1]) {
    h.attach(x > 0 ? "armL" : "armR", ball(0.088, armour, 1, 0.85, 1.1), [(sh + 0.022) * x, 1.375, 0]);
    h.attach(x > 0 ? "armL" : "armR", ball(0.02, lit, 1, 1, 2), [(sh + 0.102) * x, 1.38, 0]);
    h.attach(x > 0 ? "foreL" : "foreR", R(0.08, 0.17, 0.09, white), [(sh + 0.1) * x, 0.95, 0.01]);
    h.attach(x > 0 ? "shinL" : "shinR", R(0.1, 0.12, 0.05, armour), [0.11 * x, 0.46, 0.065]);
    h.attach(x > 0 ? "shinL" : "shinR", R(0.085, 0.2, 0.03, white), [0.11 * x, 0.27, 0.06]);
    h.attach("hips", R(0.05, 0.1, 0.07, metal), [0.15 * x, 0.84, 0.03]);
  }
  h.attach("chest", R(0.21, 0.17, 0.05, armour, 0.04), [0, 1.265, 0.135]); h.attach("chest", ball(0.028, lit, 1, 1, 0.5), [0, 1.27, 0.172]);
  h.attach("chest", R(0.25, 0.3, 0.1, metal, 0.04), [0, 1.23, -0.175]); h.attach("chest", R(0.12, 0.14, 0.03, white, 0.03), [0, 1.26, -0.24]);
  for (const x of [0.085, -0.085]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.24, 16), armour); h.attach("chest", t, [x, 1.2, -0.25]); h.attach("chest", new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.06, 16), metal), [x, 1.05, -0.25]); h.attach("chest", ball(0.024, lit, 1, 0.6, 1), [x, 1.03, -0.25]); }
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.024, 8, 28), metal); belt.scale.y = 0.9; h.attach("hips", belt, [0, 0.945, 0]).rotation.x = Math.PI / 2;
  h.gun = new THREE.Group(); h.muzzle = new THREE.Object3D(); h.group.add(h.gun);
  h.setWeapon = (i) => { h.gun.clear(); h.gun.add(makeGun(i, R), h.muzzle); h.muzzle.position.set(0, 0.03, [0.6, 0.55, 0.62, 0.66, 0.78][i]); };
  h.setWeapon(weapon);
  return h;
}

function makeGun(i, R) {
  const g = new THREE.Group(), body = std([0x38414f, 0x5a3a26, 0xdfeaf2, 0x4a5236, 0x2a2140][i], { metalness: 0.45, roughness: 0.4 }), steel = std(0x8d97a5, { metalness: 0.7, roughness: 0.3 }), c = [0x6ff6ff, 0xffb03a, 0x9fd8ff, 0xff5a2a, 0xff6af0][i], lit = glow(c, 1.8);
  const add = (o, x, y, z, rx = 0) => { o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; g.add(o); return o; }, tube = (r, l, m) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 18), m), P = Math.PI / 2;
  const box = (w, h, d, m) => R(w, h, d, m, Math.min(w, h) * 0.25);
  add(box(0.075, 0.11, 0.38, body), 0, 0, 0); add(box(0.05, 0.13, 0.06, body), 0, -0.1, -0.08, 0.25); add(box(0.055, 0.09, 0.14, body), 0, -0.015, -0.26); add(box(0.03, 0.03, 0.16, steel), 0, 0.075, 0.02);
  if (i === 0) { add(tube(0.024, 0.32, steel), 0, 0.03, 0.34, P); for (const z of [0.26, 0.34, 0.42]) add(new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.008, 8, 18), lit), 0, 0.03, z); add(box(0.04, 0.12, 0.07, steel), 0, -0.1, 0.08); }
  if (i === 1) { for (const x of [0.03, -0.03]) add(tube(0.03, 0.36, steel), x, 0.03, 0.34, P); add(box(0.1, 0.06, 0.15, body), 0, -0.02, 0.33); add(box(0.082, 0.02, 0.2, lit), 0, 0.0, 0.0); }
  if (i === 2) { add(tube(0.05, 0.24, body), 0, 0.03, 0.28, P); add(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 18), lit), 0, 0.03, 0.48, P); add(tube(0.045, 0.2, lit), 0, 0.12, 0.0, P); }
  if (i === 3) { add(tube(0.075, 0.62, body), 0, 0.05, 0.26, P); add(tube(0.085, 0.07, steel), 0, 0.05, 0.56, P); add(tube(0.055, 0.01, lit), 0, 0.05, 0.6, P); }
  if (i === 4) { for (const s of [1, -1]) add(box(0.018, 0.05, 0.5, steel), 0.04 * s, 0.03, 0.44); for (let k = 0; k < 5; k++) add(ball(0.02, lit), 0, 0.03, 0.26 + k * 0.1); add(tube(0.06, 0.12, lit), 0, 0.03, 0.16, P); }
  return g;
}

export function animHunter(h, t, dt, speed, air, pitch, recoil) {
  const b = h.bones, run = Math.min(1, speed / 7), ph = h.phase = (h.phase || 0) + speed * 1.55 * dt;
  for (const [s, o] of [["L", 0], ["R", Math.PI]]) {
    const p = ph + o;
    b[`leg${s}`].rotation.x = air ? (s === "L" ? -0.6 : 0.25) : Math.sin(p) * 0.85 * run;
    b[`shin${s}`].rotation.x = air ? 0.9 : Math.max(0, -Math.cos(p)) * 1.25 * run;
  }
  b.hips.position.y = 0.86 + Math.abs(Math.cos(ph)) * 0.055 * run + Math.sin(t * 2) * 0.004;
  b.spine.rotation.x = 0.16 * run;
  b.chest.rotation.y = -0.18; b.head.rotation.y = 0.18; b.head.rotation.x = pitch * 0.5;
  const aim = -pitch - recoil * 0.12;
  b.armR.rotation.set(-0.55 + aim, 0, 0.12); b.foreR.rotation.set(-1.0, 0, 0.15);
  b.armL.rotation.set(-1.0 + aim, 0, -0.55); b.foreL.rotation.set(-0.6, 0, -0.45);
  h.gun.position.set(-0.15, b.hips.position.y + 0.33 + Math.sin(pitch) * 0.12, 0.3 - recoil * 0.07);
  h.gun.rotation.x = -pitch;
}

// ---------- hostile creatures ----------
export function teeth(c, bone, y, z, w, n, size, up) {
  const m = std(0xfff4dc, { roughness: 0.3 });
  for (let i = 0; i < n; i++) for (const s of [1, -1]) c.attach(bone, cone(size * 0.35, size, m, up ? 0 : Math.PI, 0), [s * w * (1 - i / (n * 1.6)), y, z + i * size * 0.9]);
}

/** small fast lizard that hunts in packs */
export function makeSkitter(pal) {
  const bones = quadBones({ h: 0.46, len: 0.7, w: 0.24, neckY: 0.54, neckZ: 0.34, headY: 0.64, headZ: 0.54, jawDrop: 0.09, tail: 0.7, tailUp: 0.12 });
  const blobs = [
    B("chest", [0, 0.48, 0.2], [0, 0.48, 0], 0.2, 0.17, pal.body), B("hips", [0, 0.47, -0.05], [0, 0.46, -0.28], 0.15, 0.17, pal.body),
    B("neck", [0, 0.5, 0.28], [0, 0.63, 0.5], 0.13, 0.1, pal.body), B("head", [0, 0.65, 0.55], [0, 0.62, 0.84], 0.14, 0.06, pal.body, 0.07),
    B("jaw", [0, 0.54, 0.57], [0, 0.53, 0.8], 0.075, 0.035, pal.belly, 0.03),
    B("tail1", [0, 0.48, -0.32], [0, 0.5, -0.68], 0.12, 0.08, pal.body), B("tail2", [0, 0.5, -0.68], [0, 0.56, -0.96], 0.08, 0.045, pal.body), B("tail3", [0, 0.56, -0.96], [0, 0.66, -1.14], 0.045, 0.012, pal.accent),
    ...quadLegs(bones, 0.085, 0.05, 0.04, pal.body, pal.dark),
  ];
  const c = buildCreature({ key: "skitter-" + pal.id, bones, blobs, step: 0.028, smooth: 0.09, roughness: 0.5, skin: "scale",
    paint: (p, col) => { if (p[1] < 0.42 && Math.abs(p[0]) < 0.12) col.set(pal.belly); else if (Math.sin(p[2] * 24) > 0.55 && p[1] > 0.5) col.set(pal.dark); speckle(p, col, 0.3); } });
  for (const x of [0.1, -0.1]) c.attach("head", ball(0.042, glow(pal.eye, 2.2), 0.8, 1, 1), [x, 0.71, 0.66]);
  const spine = std(pal.accent, { roughness: 0.35 });
  for (let i = 0; i < 6; i++) { const z = 0.26 - i * 0.13; c.attach(z > 0 ? "chest" : "hips", cone(0.035, 0.2 - Math.abs(i - 2) * 0.025, spine, -0.55), [0, 0.64 - Math.max(0, i - 3) * 0.03, z]); }
  teeth(c, "jaw", 0.57, 0.66, 0.05, 3, 0.05, true);
  return c;
}

/** flying night creature */
export function makeBat(pal) {
  const bones = [["root", null, [0, 0, 0]], ["head", "root", [0, 0.06, 0.2]], ["wingL", "root", [0.14, 0.04, 0]], ["tipL", "wingL", [0.55, 0.04, 0]], ["wingR", "root", [-0.14, 0.04, 0]], ["tipR", "wingR", [-0.55, 0.04, 0]]];
  const blobs = [B("root", [0, 0, 0.08], [0, -0.02, -0.18], 0.15, 0.06, pal.dark), B("head", [0, 0.07, 0.22], [0, 0.07, 0.26], 0.12, 0.11, pal.dark),
    B("wingL", [0.12, 0.04, 0.03], [0.55, 0.06, 0.05], 0.045, 0.03, pal.dark, 0.04), B("tipL", [0.55, 0.06, 0.05], [1.0, 0.04, -0.12], 0.03, 0.01, pal.dark, 0.03),
    B("wingR", [-0.12, 0.04, 0.03], [-0.55, 0.06, 0.05], 0.045, 0.03, pal.dark, 0.04), B("tipR", [-0.55, 0.06, 0.05], [-1.0, 0.04, -0.12], 0.03, 0.01, pal.dark, 0.03)];
  const c = buildCreature({ key: "bat-" + pal.id, bones, blobs, step: 0.025, smooth: 0.07, skin: "fur", paint: (p, col) => speckle(p, col, 0.3) });
  const mem = new THREE.MeshStandardMaterial({ color: pal.accent, emissive: pal.eye, emissiveIntensity: 0.35, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  const tri = (pts) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); return new THREE.Mesh(g, mem); };
  for (const s of [1, -1]) {
    c.bones[s > 0 ? "wingL" : "wingR"].add(tri([[0, 0, 0.04], [0.41 * s, 0, 0.05], [0.3 * s, -0.02, -0.34], [0, 0, 0.04], [0.3 * s, -0.02, -0.34], [0, -0.02, -0.2]]));
    c.bones[s > 0 ? "tipL" : "tipR"].add(tri([[0, 0, 0.05], [0.45 * s, 0, -0.14], [0.12 * s, -0.01, -0.3], [0, 0, 0.05], [0.12 * s, -0.01, -0.3], [-0.25 * s, -0.02, -0.34]]));
    c.attach("head", ball(0.035, glow(pal.eye, 2.5)), [0.055 * s, 0.1, 0.32]);
    c.attach("head", cone(0.035, 0.16, std(pal.accent), -0.2, -0.45 * s), [0.07 * s, 0.14, 0.2]);
  }
  return c;
}

/** big armoured boss with glowing crystal weak spots */
export function makeBoss(pal) {
  const bones = quadBones({ h: 1.55, len: 2.6, w: 0.82, neckY: 1.75, neckZ: 1.45, headY: 1.7, headZ: 2.1, jawDrop: 0.34, tail: 1.9, tailUp: -0.35 });
  const blobs = [
    B("chest", [0, 1.75, 0.85], [0, 1.8, 0.2], 0.82, 0.74, pal.body), B("hips", [0, 1.62, -0.2], [0, 1.55, -1.0], 0.62, 0.64, pal.body),
    B("neck", [0, 1.75, 1.2], [0, 1.72, 1.9], 0.54, 0.4, pal.body), B("head", [0, 1.78, 2.1], [0, 1.55, 2.85], 0.46, 0.24, pal.body, 0.2),
    B("head", [0.27, 2.0, 2.3], [-0.27, 2.0, 2.3], 0.17, 0.17, pal.dark, 0.14),
    B("jaw", [0, 1.26, 2.05], [0, 1.18, 2.72], 0.26, 0.13, pal.belly, 0.08),
    B("tail1", [0, 1.55, -1.2], [0, 1.35, -2.1], 0.42, 0.28, pal.body), B("tail2", [0, 1.35, -2.1], [0, 1.15, -2.9], 0.28, 0.17, pal.body), B("tail3", [0, 1.15, -2.9], [0, 1.2, -3.4], 0.17, 0.08, pal.dark),
    ...quadLegs(bones, 0.4, 0.23, 0.2, pal.body, pal.dark),
  ];
  const c = buildCreature({ key: "boss-" + pal.id, bones, blobs, step: 0.085, smooth: 0.34, roughness: 0.75, skin: "bigscale",
    paint: (p, col) => { if (p[1] < 1.3 && Math.abs(p[0]) < 0.45 && p[2] > -1) col.lerp(new THREE.Color(pal.belly), 0.8); else if (Math.sin(p[2] * 6 + Math.sin(p[1] * 4) * 2) > 0.6 && p[1] > 1.6) col.set(pal.dark); speckle(p, col, 0.45); } });
  for (const s of [1, -1]) {
    c.attach("head", ball(0.1, glow(pal.eye, 2.4), 0.7, 0.85, 1), [0.33 * s, 1.88, 2.47]);
    c.attach("head", ball(0.035, std(0x050505), 0.6, 1.7, 1), [0.385 * s, 1.88, 2.54]);
    const horn = std(0xe9dcc0, { roughness: 0.4 });
    c.attach("head", cone(0.13, 0.85, horn, 0.5, -0.75 * s), [0.3 * s, 2.1, 2.15]);
    c.attach("head", cone(0.08, 0.5, horn, 1.3, -0.4 * s), [0.3 * s, 1.55, 2.5]);
  }
  const plate = std(pal.dark, { roughness: 0.45, metalness: 0.2 });
  for (let i = 0; i < 9; i++) {
    const z = 1.2 - i * 0.34, y = z > 0 ? 2.45 : 2.14 + z * 0.06, bone = z > 0.2 ? "chest" : "hips";
    for (const s of [1, -1]) c.attach(bone, cone(0.15, 0.62 - Math.abs(i - 2.5) * 0.045, plate, -0.6, -0.4 * s), [0.2 * s, y - 0.08, z]);
  }
  c.crystals = [];
  const at = [["chest", [0.8, 2.0, 0.6]], ["chest", [-0.8, 2.0, 0.6]], ["hips", [0.6, 1.9, -0.65]], ["hips", [-0.6, 1.9, -0.65]]];
  for (const [bone, p] of at) {
    const g = new THREE.Group(), m = glow(pal.crystal, 2);
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.17 - i * 0.025), m); s.scale.y = 1.9; s.position.set((i % 2 - 0.5) * 0.2, (i > 1 ? 0.14 : -0.04), (i - 1.5) * 0.11); s.rotation.z = -Math.sign(p[0]) * 0.8; g.add(s); }
    c.attach(bone, g, p); c.crystals.push({ obj: g, hp: 1, mat: m });
  }
  teeth(c, "jaw", 1.36, 2.3, 0.18, 5, 0.13, true);
  teeth(c, "head", 1.45, 2.36, 0.22, 4, 0.14, false);
  return c;
}

export function animBeast(c, t, dt, speed, mode, baseY) {
  const b = c.bones, big = baseY > 1, run = Math.min(1, speed / (big ? 5 : 3)), ph = c.phase = (c.phase || 0) + speed * (big ? 1.3 : 3.4) * dt;
  gait(b, ph, run, big ? 0.5 : 0.8, speed > (big ? 8 : 9));
  b.root.position.y = baseY + Math.abs(Math.sin(ph)) * baseY * 0.07 * run + Math.sin(t * 2) * baseY * 0.012;
  b.root.rotation.x = 0; b.neck.rotation.x = Math.sin(t * 1.4) * 0.07; b.head.rotation.y = Math.sin(t * 0.8) * 0.15 * (1 - run);
  b.jaw.rotation.x = 0.06 + Math.max(0, Math.sin(t * 3)) * 0.08;
  if (mode === "roar") { b.neck.rotation.x = -0.6; b.jaw.rotation.x = 0.85 + Math.sin(t * 40) * 0.05; }
  if (mode === "windup") { b.neck.rotation.x = 0.55; b.root.rotation.x = 0.1; b.legFR.rotation.x = Math.sin(t * 14) * 0.6; b.kneeFR.rotation.x = 0.7; }
  if (mode === "charge") { b.neck.rotation.x = 0.45; b.jaw.rotation.x = 0.4; }
  if (mode === "rear") { b.root.rotation.x = -0.55; b.root.position.y += 0.7; for (const s of ["BL", "BR"]) b[`leg${s}`].rotation.x = 0.55; for (const s of ["FL", "FR"]) { b[`leg${s}`].rotation.x = -0.9; b[`knee${s}`].rotation.x = 1.2; } }
  if (mode === "leap") { b.root.rotation.x = -0.25; for (const s of ["FL", "FR"]) { b[`leg${s}`].rotation.x = -1.1; b[`knee${s}`].rotation.x = 0.3; } for (const s of ["BL", "BR"]) { b[`leg${s}`].rotation.x = 0.9; b[`knee${s}`].rotation.x = 0.2; } b.jaw.rotation.x = 0.6; }
  if (mode === "spit") { b.neck.rotation.x = -0.35; b.jaw.rotation.x = 0.8; }
  if (mode === "bite") { b.neck.rotation.x = 0.2; b.jaw.rotation.x = 0.7; }
  if (mode === "dizzy") { b.neck.rotation.x = 0.7; b.head.rotation.z = Math.sin(t * 5) * 0.3; b.jaw.rotation.x = 0.3; } else b.head.rotation.z = 0;
  b.tail1.rotation.y = Math.sin(t * 2 + ph * 0.5) * 0.28; b.tail2.rotation.y = Math.sin(t * 2 - 1 + ph * 0.5) * 0.35; b.tail3.rotation.y = Math.sin(t * 2 - 2 + ph * 0.5) * 0.4;
}

export function animBat(c, t, seed) {
  const f = Math.sin(t * 13 + seed);
  c.bones.wingL.rotation.z = f * 0.65; c.bones.wingR.rotation.z = -f * 0.65;
  const f2 = Math.sin(t * 13 + seed - 1);
  c.bones.tipL.rotation.z = f2 * 0.6; c.bones.tipR.rotation.z = -f2 * 0.6;
  c.bones.root.position.y = -f * 0.07;
}
