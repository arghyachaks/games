// All original creatures, the hunter and the dog companion, plus their procedural animation.
import * as THREE from "three";
import { buildCreature } from "./creature.js";

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o });
const glow = (color, i = 2) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: i });
const ball = (r, m, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m); o.scale.set(sx, sy, sz); return o; };
const cone = (r, h, m, rx = 0, rz = 0) => { const g = new THREE.ConeGeometry(r, h, 8); g.translate(0, h / 2, 0); const o = new THREE.Mesh(g, m); o.rotation.set(rx, 0, rz); o.castShadow = true; return o; };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const speckle = (p, c, amt) => c.multiplyScalar(1 + (hash(Math.round(p[0] * 14), Math.round(p[1] * 14), Math.round(p[2] * 14)) - 0.5) * amt);
const B = (bone, a, b, ra, rb, color, k) => ({ bone, a, b, ra, rb, color, k });

// ---------- shared four-legged skeleton ----------
function quadBones(o) {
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
function quadLegs(bones, rTop, rMid, rFoot, color, sock) {
  const at = Object.fromEntries(bones.map((b) => [b[0], b[2]])), out = [];
  for (const s of ["FL", "FR", "BL", "BR"]) {
    const l = at[`leg${s}`], k = at[`knee${s}`], f = at[`foot${s}`];
    out.push(B(`leg${s}`, l, k, rTop, rMid, color), B(`knee${s}`, k, f, rMid, rFoot, color),
      B(`foot${s}`, f, [f[0], f[1], f[2] + rFoot * 1.6], rFoot * 1.15, rFoot, sock, 0.06));
  }
  return out;
}

// ---------- the dog companion ----------
export function makeDog(coat = "gold") {
  const C = { gold: [0xe0a04a, 0xfff1d8, 0x9a5a26], snow: [0xe8eef4, 0xffffff, 0x8fa4bd], midnight: [0x3b3f63, 0xc9d2ff, 0x23253d], cocoa: [0x7a4a2c, 0xf0d9bd, 0x45281a] }[coat];
  const [fur, cream, dark] = C;
  const bones = quadBones({ h: 0.5, len: 0.74, w: 0.17, neckY: 0.66, neckZ: 0.34, headY: 0.86, headZ: 0.48, jawDrop: 0.1, tail: 0.36, tailUp: 0.34 });
  bones.push(["earL", "head", [0.17, 1.04, 0.45]], ["earR", "head", [-0.17, 1.04, 0.45]]);
  const blobs = [
    B("chest", [0, 0.52, 0.2], [0, 0.52, 0.05], 0.23, 0.21, fur), B("hips", [0, 0.52, -0.08], [0, 0.52, -0.24], 0.19, 0.2, fur),
    B("chest", [0, 0.45, 0.26], [0, 0.62, 0.34], 0.17, 0.13, cream), B("neck", [0, 0.6, 0.3], [0, 0.82, 0.46], 0.15, 0.14, fur),
    B("head", [0, 0.89, 0.49], [0, 0.89, 0.5], 0.27, 0.27, fur, 0.08),
    B("head", [0, 0.8, 0.66], [0, 0.79, 0.8], 0.13, 0.085, cream, 0.07), B("head", [0.09, 0.8, 0.62], [-0.09, 0.8, 0.62], 0.11, 0.11, cream, 0.06),
    B("jaw", [0, 0.73, 0.6], [0, 0.72, 0.74], 0.07, 0.045, cream, 0.04),
    B("earL", [0.19, 1.07, 0.45], [0.34, 0.86, 0.43], 0.085, 0.105, dark, 0.05), B("earR", [-0.19, 1.07, 0.45], [-0.34, 0.86, 0.43], 0.085, 0.105, dark, 0.05),
    B("tail1", [0, 0.56, -0.36], [0, 0.72, -0.54], 0.08, 0.095, fur), B("tail2", [0, 0.72, -0.54], [0, 0.9, -0.66], 0.095, 0.07, fur), B("tail3", [0, 0.9, -0.66], [0, 0.98, -0.62], 0.07, 0.035, cream),
    ...quadLegs(bones, 0.11, 0.072, 0.062, fur, cream),
  ];
  const d = buildCreature({ key: "dog-" + coat, bones, blobs, step: 0.022, smooth: 0.09, roughness: 0.95,
    paint: (p, c) => { if (Math.abs(p[0]) < 0.045 && p[1] > 0.9 && p[2] > 0.6) c.set(cream); speckle(p, c, 0.16); } });
  for (const x of [0.115, -0.115]) {
    d.attach("head", ball(0.072, std(0x1b0f0a, { roughness: 0.08 }), 1, 1.12, 0.62), [x, 0.93, 0.725]);
    d.attach("head", ball(0.019, glow(0xffffff, 1.2)), [x + 0.02, 0.962, 0.775]);
    d.attach("head", ball(0.009, glow(0xffffff, 1)), [x - 0.022, 0.91, 0.774]);
    d.attach("head", ball(0.028, std(dark, { roughness: 1 }), 1.5, 0.5, 0.6), [x, 1.025, 0.7]);
  }
  d.attach("head", ball(0.042, std(0x1a1212, { roughness: 0.25 }), 1.25, 0.9, 0.9), [0, 0.825, 0.89]);
  d.tongue = d.attach("jaw", ball(0.045, std(0xff6f86), 0.85, 0.3, 1.5), [0, 0.735, 0.75]);
  d.attach("neck", new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.025, 8, 24), std(0x27c7ff, { metalness: 0.6 })), [0, 0.68, 0.37]).rotation.x = 1.0;
  d.attach("neck", ball(0.035, glow(0x6ff6ff, 2.5)), [0, 0.57, 0.48]);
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
export function makeHunter(suit = 0x2f7fd0) {
  const bones = [["hips", null, [0, 0.82, 0]], ["spine", "hips", [0, 1.0, 0]], ["chest", "spine", [0, 1.18, 0]], ["head", "chest", [0, 1.42, 0]]];
  for (const [s, x] of [["L", 1], ["R", -1]]) bones.push(
    [`arm${s}`, "chest", [0.23 * x, 1.3, 0]], [`fore${s}`, `arm${s}`, [0.33 * x, 1.02, 0]], [`hand${s}`, `fore${s}`, [0.36 * x, 0.76, 0.03]],
    [`leg${s}`, "hips", [0.12 * x, 0.82, 0]], [`shin${s}`, `leg${s}`, [0.13 * x, 0.45, 0.01]], [`boot${s}`, `shin${s}`, [0.13 * x, 0.08, 0]]);
  const dark = 0x1d2433, pad = 0x39435a;
  const blobs = [
    B("hips", [0.07, 0.83, 0], [-0.07, 0.83, 0], 0.13, 0.13, dark), B("spine", [0, 0.93, 0], [0, 1.08, 0], 0.13, 0.14, suit),
    B("chest", [0.08, 1.22, 0.01], [-0.08, 1.22, 0.01], 0.16, 0.16, suit), B("chest", [0, 1.32, 0], [0, 1.4, 0], 0.07, 0.065, dark),
    B("head", [0, 1.56, 0.01], [0, 1.6, 0], 0.175, 0.18, 0xf0c29a, 0.04),
  ];
  for (const [s, x] of [["L", 1], ["R", -1]]) blobs.push(
    B(`arm${s}`, [0.23 * x, 1.29, 0], [0.33 * x, 1.02, 0], 0.085, 0.06, suit, 0.06), B(`fore${s}`, [0.33 * x, 1.02, 0], [0.36 * x, 0.78, 0.03], 0.062, 0.05, pad, 0.05),
    B(`hand${s}`, [0.36 * x, 0.75, 0.035], [0.365 * x, 0.69, 0.05], 0.055, 0.045, dark, 0.04),
    B(`leg${s}`, [0.11 * x, 0.8, 0], [0.13 * x, 0.45, 0.01], 0.105, 0.075, dark, 0.06), B(`shin${s}`, [0.13 * x, 0.45, 0.01], [0.13 * x, 0.14, 0], 0.075, 0.062, pad, 0.05),
    B(`boot${s}`, [0.13 * x, 0.08, -0.01], [0.13 * x, 0.06, 0.13], 0.085, 0.065, dark, 0.04));
  const h = buildCreature({ key: "hunter-" + suit, bones, blobs, step: 0.02, smooth: 0.07, roughness: 0.6, metalness: 0.15, paint: (p, c) => speckle(p, c, 0.08) });
  const armour = std(suit, { metalness: 0.25, roughness: 0.35 }), metal = std(0x222a38, { metalness: 0.3, roughness: 0.45 });
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.215, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), armour);
  helmet.rotation.x = -0.28; helmet.castShadow = true;
  h.attach("head", helmet, [0, 1.59, -0.012]);
  for (const x of [0.065, -0.065]) {
    h.attach("head", ball(0.027, std(0x182030, { roughness: 0.1 })), [x, 1.58, 0.168]);
    h.attach("head", ball(0.008, glow(0xffffff, 1)), [x + 0.008, 1.59, 0.194]);
  }
  // night-vision goggles: two lenses that slide down over the eyes
  const gog = new THREE.Group();
  for (const x of [0.07, -0.07]) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.075, 16), metal); tube.rotation.x = Math.PI / 2; tube.position.set(x, 0, 0); gog.add(tube);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.038, 16), glow(0x49ff7a, 1.6)); lens.position.set(x, 0, 0.04); gog.add(lens);
  }
  gog.add(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.03), metal));
  h.goggles = h.attach("head", gog, [0, 1.7, 0.175]);
  h.gogglesY = h.goggles.position.y;
  for (const x of [0.25, -0.25]) h.attach("chest", ball(0.095, armour, 1.15, 0.75, 1.1), [x, 1.34, 0]);
  h.attach("chest", new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.14), metal), [0, 1.17, -0.2]);
  for (const x of [0.08, -0.08]) h.attach("chest", new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.16, 12), armour), [x, 1.02, -0.25]);
  h.attach("chest", ball(0.035, glow(0x6ff6ff, 2)), [0, 1.24, 0.17]);
  h.attach("hips", new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.028, 8, 24), metal), [0, 0.88, 0]).rotation.x = Math.PI / 2;
  const gun = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.14, 0.46), metal); gun.add(body);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.34, 12), armour); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.025, 0.38); gun.add(barrel);
  for (const z of [0.3, 0.4, 0.5]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 16), glow(0x6ff6ff, 2)); r.position.set(0, 0.025, z); gun.add(r); }
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.025, 0.58); gun.add(muzzle);
  gun.traverse((o) => (o.castShadow = true));
  h.gun = gun; h.muzzle = muzzle; h.group.add(gun);
  return h;
}

export function animHunter(h, t, dt, speed, air, pitch, recoil) {
  const b = h.bones, run = Math.min(1, speed / 7), ph = h.phase = (h.phase || 0) + speed * 1.55 * dt;
  for (const [s, o] of [["L", 0], ["R", Math.PI]]) {
    const p = ph + o;
    b[`leg${s}`].rotation.x = air ? (s === "L" ? -0.6 : 0.25) : Math.sin(p) * 0.85 * run;
    b[`shin${s}`].rotation.x = air ? 0.9 : Math.max(0, -Math.cos(p)) * 1.25 * run;
  }
  b.hips.position.y = 0.82 + Math.abs(Math.cos(ph)) * 0.055 * run + Math.sin(t * 2) * 0.004;
  b.spine.rotation.x = 0.16 * run;
  b.chest.rotation.y = -0.18; b.head.rotation.y = 0.18; b.head.rotation.x = pitch * 0.5;
  const aim = -pitch - recoil * 0.12;
  b.armR.rotation.set(-0.55 + aim, 0, 0.12); b.foreR.rotation.set(-1.0, 0, 0.15);
  b.armL.rotation.set(-1.0 + aim, 0, -0.55); b.foreL.rotation.set(-0.6, 0, -0.45);
  h.gun.position.set(-0.17, b.hips.position.y + 0.3 - Math.sin(pitch) * -0.12, 0.3 - recoil * 0.07);
  h.gun.rotation.x = -pitch;
}

// ---------- hostile creatures ----------
function teeth(c, bone, y, z, w, n, size, up) {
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
  const c = buildCreature({ key: "skitter-" + pal.id, bones, blobs, step: 0.028, smooth: 0.09, roughness: 0.55,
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
  const c = buildCreature({ key: "bat-" + pal.id, bones, blobs, step: 0.025, smooth: 0.07, paint: (p, col) => speckle(p, col, 0.3) });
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
  const c = buildCreature({ key: "boss-" + pal.id, bones, blobs, step: 0.085, smooth: 0.34, roughness: 0.8,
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
