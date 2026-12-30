// More original creatures: ambusher, rammer, spitter, spiders, and four different giant bosses.
import * as THREE from "three";
import { buildCreature } from "./creature.js";
import { std, glow, ball, cone, speckle, B, quadBones, quadLegs, teeth, animBeast, animBat, makeSkitter, makeBat, makeBoss } from "./creatures.js";

const col = (x) => new THREE.Color(x);
const quadAnim = (c, y) => (c.animate = (t, dt, s, m) => animBeast(c, t, dt, s, m, y), c);

export function crystals(c, list, pal, size = 1) {
  c.crystals = list.map(([bone, p]) => {
    const g = new THREE.Group(), m = glow(pal.crystal, 1.7); m.roughness = 0.15;
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry((0.19 - i * 0.022) * size), m); s.scale.y = 2; s.position.set((i % 2 - 0.5) * 0.22 * size, (i > 1 ? 0.14 : -0.04) * size, (i - 2) * 0.12 * size); s.rotation.set((i - 2) * 0.25, 0, -Math.sign(p[0]) * 0.8); g.add(s); }
    c.attach(bone, g, p); return { obj: g, hp: 1, mat: m };
  });
}

/** sleek ambusher: nearly invisible without goggles */
export function makeStalker(pal) {
  const bones = quadBones({ h: 0.82, len: 1.25, w: 0.24, neckY: 0.95, neckZ: 0.66, headY: 1.05, headZ: 0.95, jawDrop: 0.12, tail: 1.1, tailUp: 0.3 });
  const c = buildCreature({ key: "stalker-" + pal.id, bones, step: 0.036, smooth: 0.12, roughness: 0.35, skin: "scale", blobs: [
    B("chest", [0, 0.86, 0.45], [0, 0.88, 0.1], 0.25, 0.2, pal.body), B("hips", [0, 0.84, -0.05], [0, 0.84, -0.5], 0.17, 0.21, pal.body),
    B("neck", [0, 0.92, 0.6], [0, 1.05, 0.9], 0.17, 0.13, pal.body), B("head", [0, 1.08, 0.95], [0, 1.0, 1.32], 0.155, 0.08, pal.body, 0.09), B("jaw", [0, 0.94, 0.98], [0, 0.91, 1.24], 0.08, 0.045, pal.belly, 0.04),
    B("tail1", [0, 0.86, -0.6], [0, 0.95, -1.1], 0.1, 0.07, pal.body), B("tail2", [0, 0.95, -1.1], [0, 1.1, -1.5], 0.07, 0.05, pal.body), B("tail3", [0, 1.1, -1.5], [0, 1.3, -1.75], 0.05, 0.015, pal.accent),
    ...quadLegs(bones, 0.13, 0.068, 0.055, pal.body, pal.dark)],
    paint: (p, k) => { if (Math.sin(p[2] * 15 + Math.sin(p[1] * 11) * 1.6) > 0.62) k.set(pal.dark); speckle(p, k, 0.2); } });
  for (const s of [1, -1]) {
    for (let i = 0; i < 3; i++) c.attach("head", ball(0.032 - i * 0.007, glow(pal.eye, 2.4), 0.8, 0.7, 1.4), [(0.1 + i * 0.022) * s, 1.13 - i * 0.012, 1.13 - i * 0.075]);
    for (let i = 0; i < 3; i++) c.attach("neck", cone(0.03, 0.42 - i * 0.07, std(pal.accent, { roughness: 0.3 }), -1.25 - i * 0.15, -0.35 * s), [0.09 * s, 1.12 - i * 0.05, 0.84 - i * 0.12]);
  }
  teeth(c, "jaw", 0.96, 1.08, 0.055, 4, 0.06, true); teeth(c, "head", 0.985, 1.12, 0.065, 3, 0.07, false);
  return quadAnim(c, 0.82);
}

/** armoured charger, about the size of a rhino calf */
export function makeRammer(pal) {
  const bones = quadBones({ h: 0.8, len: 1.3, w: 0.36, neckY: 0.92, neckZ: 0.7, headY: 0.85, headZ: 1.0, jawDrop: 0.18, tail: 0.5, tailUp: -0.1 });
  const c = buildCreature({ key: "rammer-" + pal.id, bones, step: 0.045, smooth: 0.18, roughness: 0.7, skin: "bigscale", blobs: [
    B("chest", [0, 0.95, 0.42], [0, 1.0, 0.05], 0.47, 0.42, pal.body), B("hips", [0, 0.88, -0.1], [0, 0.85, -0.5], 0.36, 0.36, pal.body), B("neck", [0, 0.95, 0.65], [0, 0.88, 0.98], 0.34, 0.27, pal.body),
    B("head", [0, 0.88, 1.05], [0, 0.72, 1.45], 0.26, 0.15, pal.dark, 0.1), B("jaw", [0, 0.62, 1.05], [0, 0.58, 1.38], 0.13, 0.09, pal.belly, 0.05),
    B("tail1", [0, 0.85, -0.7], [0, 0.75, -1.0], 0.14, 0.09, pal.body), B("tail2", [0, 0.75, -1.0], [0, 0.72, -1.18], 0.1, 0.12, pal.dark), ...quadLegs(bones, 0.2, 0.13, 0.115, pal.body, pal.dark)],
    paint: (p, k) => { if (p[1] < 0.62 && Math.abs(p[0]) < 0.25) k.set(pal.belly); speckle(p, k, 0.3); } });
  const plate = std(pal.dark, { roughness: 0.4, metalness: 0.15 }), horn = std(0xe9dcc0, { roughness: 0.35 });
  for (let i = 0; i < 5; i++) { const pl = new THREE.Mesh(new THREE.SphereGeometry(0.42 - Math.abs(i - 1) * 0.035, 18, 8, 0, 6.3, 0, 1.05), plate); pl.scale.set(1.12, 0.62, 0.55); pl.castShadow = true; c.attach(i < 2 ? "chest" : "hips", pl, [0, 1.12 - Math.max(0, i - 1) * 0.055, 0.42 - i * 0.24]); }
  c.attach("head", cone(0.1, 0.62, horn, 0.75), [0, 0.86, 1.36]); c.attach("head", cone(0.07, 0.3, horn, 0.5), [0, 1.03, 1.14]);
  for (const s of [1, -1]) { c.attach("head", ball(0.045, glow(pal.eye, 2.2)), [0.2 * s, 0.93, 1.2]); c.attach("head", cone(0.06, 0.35, horn, 0.9, -1.0 * s), [0.17 * s, 0.68, 1.32]); }
  return quadAnim(c, 0.8);
}

/** squat toad-like creature that spits glowing globs */
export function makeSpitter(pal) {
  const bones = quadBones({ h: 0.42, len: 0.8, w: 0.36, neckY: 0.58, neckZ: 0.3, headY: 0.68, headZ: 0.42, jawDrop: 0.14, tail: 0.3, tailUp: 0 });
  const c = buildCreature({ key: "spitter-" + pal.id, bones, step: 0.034, smooth: 0.14, roughness: 0.28, skin: "chitin", blobs: [
    B("chest", [0, 0.55, 0.15], [0, 0.5, -0.05], 0.36, 0.34, pal.body), B("hips", [0, 0.45, -0.1], [0, 0.4, -0.35], 0.31, 0.24, pal.body), B("head", [0.14, 0.72, 0.42], [-0.14, 0.72, 0.42], 0.23, 0.23, pal.body, 0.12),
    B("jaw", [0.1, 0.48, 0.46], [-0.1, 0.48, 0.46], 0.17, 0.17, pal.belly, 0.05), B("head", [0.2, 0.95, 0.4], [0.2, 0.97, 0.42], 0.1, 0.1, pal.body, 0.06), B("head", [-0.2, 0.95, 0.4], [-0.2, 0.97, 0.42], 0.1, 0.1, pal.body, 0.06),
    ...quadLegs(bones, 0.15, 0.085, 0.08, pal.body, pal.dark)],
    paint: (p, k) => { if (Math.sin(p[0] * 17) * Math.sin(p[2] * 15 + 1) * Math.sin(p[1] * 13) > 0.32) k.set(pal.accent); speckle(p, k, 0.15); } });
  for (const s of [1, -1]) { c.attach("head", ball(0.075, glow(pal.eye, 1.2)), [0.2 * s, 0.99, 0.47]); c.attach("head", ball(0.03, std(0x050505, { roughness: 0.1 }), 0.6, 1.5, 0.8), [0.2 * s, 0.99, 0.54]); }
  const sac = glow(pal.accent, 0.9); for (let i = 0; i < 7; i++) c.attach(i < 3 ? "chest" : "hips", ball(0.07 + (i % 3) * 0.02, sac), [((i % 3) - 1) * 0.19, 0.84 - i * 0.03, 0.1 - i * 0.075]);
  return quadAnim(c, 0.42);
}

/** eight-legged creature; the big one is a boss */
export function makeSpider(pal, boss) {
  const bones = [["root", null, [0, 0.95, 0]], ["abd", "root", [0, 1.0, -0.35]], ["head", "root", [0, 0.95, 0.4]], ["jaw", "head", [0, 0.85, 0.65]]], legs = [];
  for (let i = 0; i < 8; i++) {
    const s = i < 4 ? 1 : -1, k = i % 4, a = [0.95, 0.35, -0.3, -0.95][k], dx = Math.cos(a) * s, dz = Math.sin(a), L = k === 0 || k === 3 ? 1.12 : 1;
    const p = [[0.25 * dx, 0.92, 0.12 + 0.28 * dz], [0.95 * dx * L, 1.5, 0.12 + 0.95 * dz * L], [1.65 * dx * L, 0.02, 0.12 + 1.65 * dz * L]];
    bones.push([`a${i}`, "root", p[0]], [`b${i}`, `a${i}`, p[1]]); legs.push(p);
  }
  const blobs = [B("root", [0, 0.95, 0.2], [0, 0.95, -0.02], 0.3, 0.26, pal.body), B("abd", [0, 1.12, -0.6], [0, 1.18, -1.05], 0.42, 0.5, pal.body, 0.1), B("abd", [0, 1.1, -1.5], [0, 1.02, -1.62], 0.16, 0.05, pal.dark), B("head", [0, 0.95, 0.45], [0, 0.92, 0.6], 0.24, 0.17, pal.dark, 0.08),
    ...legs.flatMap((p, i) => [B(`a${i}`, p[0], p[1], 0.1, 0.075, pal.body, 0.06), B(`b${i}`, p[1], p[2], 0.08, 0.022, pal.dark, 0.05)])];
  const c = buildCreature({ key: "spider-" + pal.id, bones, blobs, step: 0.05, smooth: 0.1, roughness: 0.4, skin: "chitin", paint: (p, k) => { if (p[2] < -0.5 && Math.sin(p[2] * 13 + Math.abs(p[0]) * 7) > 0.35 && p[1] > 1) k.set(pal.accent); speckle(p, k, 0.3); } });
  for (const s of [1, -1]) { for (let i = 0; i < 4; i++) c.attach("head", ball(0.055 - i * 0.008, glow(pal.eye, 2)), [(0.055 + i * 0.045) * s, 1.05 - i * 0.012 + (i % 2) * 0.06, 0.72 - i * 0.035]); c.attach("jaw", cone(0.05, 0.3, std(0x18100c, { roughness: 0.15 }), Math.PI - 0.35, 0.12 * s), [0.09 * s, 0.86, 0.72]); }
  for (let i = 0; i < 6; i++) c.attach("abd", cone(0.055, 0.3, std(pal.accent, { roughness: 0.4 }), -0.5, (i % 2 - 0.5) * -0.9), [(i % 2 - 0.5) * 0.36, 1.52, -0.6 - Math.floor(i / 2) * 0.28]);
  if (boss) crystals(c, [["abd", [0.42, 1.36, -0.85]], ["abd", [-0.42, 1.36, -0.85]], ["abd", [0, 1.62, -1.1]], ["root", [0, 1.22, 0.1]]], pal, 0.75);
  const rest = legs.map((p) => ({ s: Math.sign(p[1][0]) }));
  c.animate = (t, dt, speed, mode) => {
    const b = c.bones, ph = (c.phase = (c.phase || 0) + speed * (boss ? 1.7 : 4) * dt), run = Math.min(1, speed / 2);
    b.root.position.y = 0.95 + Math.sin(t * 2.2) * 0.025 + (mode === "rear" ? 0.35 : mode === "dizzy" ? -0.4 : mode === "windup" ? -0.3 : 0);
    b.root.rotation.x = mode === "rear" || mode === "spit" ? -0.45 : mode === "windup" ? 0.15 : 0; b.root.rotation.z = mode === "dizzy" ? Math.sin(t * 6) * 0.12 : 0;
    b.abd.rotation.x = Math.sin(t * 1.7) * 0.06 + (mode === "roar" ? 0.5 : 0); b.jaw.rotation.x = Math.sin(t * 9) * 0.15 * (mode === "idle" ? 0.4 : 1.6);
    for (let i = 0; i < 8; i++) {
      const p = ph + ((i % 4) + (i < 4 ? 0 : 1)) * Math.PI, up = Math.max(0, Math.cos(p)) * run, s = rest[i].s, f = i % 4 === 0 && (mode === "rear" || mode === "roar" || mode === "spit");
      b[`a${i}`].rotation.y = Math.sin(p) * 0.3 * run * s; b[`a${i}`].rotation.z = s * (up * 0.35 + (f ? 0.7 + Math.sin(t * 9 + i) * 0.15 : 0) + (mode === "leap" ? 0.35 : 0) + (mode === "dizzy" ? 0.3 : 0));
      b[`b${i}`].rotation.z = s * (up * 0.25 - (mode === "leap" ? 0.5 : 0));
    }
  };
  return c;
}

/** two-legged giant */
export function makeTyrant(pal) {
  const bones = [["root", null, [0, 2.1, 0]], ["chest", "root", [0, 2.25, 0.6]], ["neck", "chest", [0, 2.6, 1.15]], ["head", "neck", [0, 3.1, 1.65]], ["jaw", "head", [0, 2.88, 1.72]], ["tail1", "root", [0, 2.05, -0.7]], ["tail2", "tail1", [0, 1.95, -1.7]], ["tail3", "tail2", [0, 1.9, -2.6]]];
  const blobs = [B("chest", [0, 2.3, 0.75], [0, 2.2, 0.1], 0.72, 0.68, pal.body), B("root", [0, 2.1, 0.1], [0, 2.05, -0.55], 0.66, 0.56, pal.body), B("neck", [0, 2.55, 1.05], [0, 3.05, 1.6], 0.5, 0.38, pal.body),
    B("head", [0, 3.18, 1.65], [0, 3.02, 2.6], 0.43, 0.25, pal.body, 0.18), B("head", [0.24, 3.42, 1.9], [-0.24, 3.42, 1.9], 0.16, 0.16, pal.dark, 0.12), B("jaw", [0, 2.74, 1.75], [0, 2.66, 2.48], 0.24, 0.16, pal.belly, 0.07),
    B("tail1", [0, 2.05, -0.8], [0, 1.95, -1.7], 0.46, 0.31, pal.body), B("tail2", [0, 1.95, -1.7], [0, 1.9, -2.6], 0.31, 0.18, pal.body), B("tail3", [0, 1.9, -2.6], [0, 2.0, -3.4], 0.18, 0.05, pal.dark)];
  for (const [n, s] of [["L", 1], ["R", -1]]) {
    bones.push([`leg${n}`, "root", [0.5 * s, 2.0, -0.1]], [`knee${n}`, `leg${n}`, [0.58 * s, 1.2, 0.3]], [`ank${n}`, `knee${n}`, [0.58 * s, 0.55, -0.25]], [`foot${n}`, `ank${n}`, [0.58 * s, 0.14, 0.02]], [`arm${n}`, "chest", [0.5 * s, 2.0, 1.1]], [`fore${n}`, `arm${n}`, [0.6 * s, 1.65, 1.25]]);
    blobs.push(B(`leg${n}`, [0.48 * s, 1.95, -0.1], [0.58 * s, 1.2, 0.3], 0.42, 0.25, pal.body), B(`knee${n}`, [0.58 * s, 1.2, 0.3], [0.58 * s, 0.55, -0.25], 0.24, 0.14, pal.body, 0.12), B(`ank${n}`, [0.58 * s, 0.55, -0.25], [0.58 * s, 0.16, 0.0], 0.14, 0.13, pal.dark, 0.1),
      B(`foot${n}`, [0.58 * s, 0.13, 0.05], [0.58 * s, 0.09, 0.5], 0.17, 0.1, pal.dark, 0.08), B(`arm${n}`, [0.48 * s, 2.02, 1.05], [0.6 * s, 1.65, 1.25], 0.15, 0.09, pal.body, 0.1), B(`fore${n}`, [0.6 * s, 1.65, 1.25], [0.52 * s, 1.52, 1.55], 0.09, 0.055, pal.dark, 0.06));
  }
  const c = buildCreature({ key: "tyrant-" + pal.id, bones, blobs, step: 0.085, smooth: 0.3, roughness: 0.7, skin: "bigscale",
    paint: (p, k) => { if (p[1] < 2.0 && Math.abs(p[0]) < 0.35 && p[2] > -0.6) k.lerp(col(pal.belly), 0.85); else if (Math.sin(p[2] * 5.5 + Math.sin(p[1] * 5) * 1.4) > 0.55) k.set(pal.dark); speckle(p, k, 0.4); } });
  const horn = std(0x2a1a14, { roughness: 0.3 }), spine = glow(pal.crystal, 0.5); spine.color.set(pal.dark);
  for (const s of [1, -1]) { c.attach("head", ball(0.09, glow(pal.eye, 2.4), 0.7, 0.8, 1.1), [0.31 * s, 3.36, 2.08]); c.attach("head", ball(0.03, std(0x050505), 0.6, 1.8, 1), [0.36 * s, 3.36, 2.14]); c.attach("head", cone(0.11, 0.75, horn, -0.5, -0.5 * s), [0.25 * s, 3.5, 1.75]);
    for (let i = 0; i < 3; i++) c.attach(`foot${s > 0 ? "L" : "R"}`, cone(0.055, 0.22, horn, 1.7), [(0.58 + (i - 1) * 0.1) * s, 0.09, 0.55]); }
  for (let i = 0; i < 12; i++) { const z = 1.1 - i * 0.33; c.attach(z > 0.4 ? "chest" : z > -0.7 ? "root" : z > -1.7 ? "tail1" : "tail2", cone(0.13 - i * 0.005, 0.6 - Math.abs(i - 3) * 0.04, spine, -0.5), [0, (z > 0.2 ? 2.92 : z > -0.7 ? 2.72 : 2.46 + (z + 0.7) * 0.18), z]); }
  teeth(c, "jaw", 2.82, 1.95, 0.17, 6, 0.13, true); teeth(c, "head", 2.88, 1.95, 0.23, 6, 0.16, false);
  crystals(c, [["chest", [0.68, 2.55, 0.6]], ["chest", [-0.68, 2.55, 0.6]], ["root", [0.6, 2.35, -0.3]], ["root", [-0.6, 2.35, -0.3]]], pal, 1);
  c.animate = (t, dt, speed, mode) => {
    const b = c.bones, ph = (c.phase = (c.phase || 0) + speed * 0.95 * dt), run = Math.min(1, speed / 4);
    b.root.position.y = 2.1 + Math.abs(Math.sin(ph)) * 0.12 * run + Math.sin(t * 1.8) * 0.025; b.root.rotation.set(mode === "rear" ? -0.5 : mode === "windup" ? 0.2 : 0.02, 0, mode === "sweep" ? Math.sin(t * 9) * 0.1 : Math.sin(ph) * 0.05 * run);
    for (const [n, o] of [["L", 0], ["R", Math.PI]]) { const p = ph + o, l = Math.max(0, -Math.cos(p)); b[`leg${n}`].rotation.x = Math.sin(p) * 0.65 * run + (mode === "leap" ? 0.6 : 0); b[`knee${n}`].rotation.x = l * 0.8 * run; b[`ank${n}`].rotation.x = -l * 0.7 * run; b[`arm${n}`].rotation.x = -0.2 + Math.sin(t * 2.5 + o) * 0.15; }
    b.neck.rotation.x = { roar: -0.45, windup: 0.35, charge: 0.4, spit: 0.15, dizzy: 0.5, rear: -0.2 }[mode] ?? Math.sin(t * 1.3) * 0.06; b.neck.rotation.y = mode === "spit" ? Math.sin(t * 5) * 0.3 : Math.sin(t * 0.7) * 0.1 * (1 - run);
    b.head.rotation.z = mode === "dizzy" ? Math.sin(t * 5) * 0.3 : 0; b.jaw.rotation.x = { roar: 0.8, charge: 0.4, spit: 0.75, bite: 0.3 + Math.max(0, Math.sin(t * 10)) * 0.5 }[mode] ?? 0.08 + Math.sin(t * 2) * 0.04;
    ["tail1", "tail2", "tail3"].forEach((n, i) => (b[n].rotation.y = Math.sin(t * 1.8 - i * 0.9 + ph * 0.5) * (0.16 + i * 0.07)));
  };
  return c;
}

/** ice giant: long-legged, maned, with sabre teeth */
export function makeFrostfang(pal) {
  const bones = quadBones({ h: 1.75, len: 2.5, w: 0.52, neckY: 2.1, neckZ: 1.3, headY: 2.5, headZ: 1.85, jawDrop: 0.28, tail: 1.5, tailUp: 0.5 });
  const c = buildCreature({ key: "frost-" + pal.id, bones, step: 0.085, smooth: 0.3, roughness: 0.9, skin: "bigfur", blobs: [
    B("chest", [0, 1.95, 0.9], [0, 1.95, 0.2], 0.68, 0.55, pal.body), B("hips", [0, 1.85, -0.1], [0, 1.85, -1.0], 0.46, 0.52, pal.body),
    B("neck", [0, 2.1, 1.1], [0, 2.45, 1.75], 0.62, 0.42, pal.belly), B("chest", [0.3, 1.75, 1.25], [-0.3, 1.75, 1.25], 0.42, 0.42, pal.belly), B("chest", [0, 2.5, 0.8], [0, 2.45, 0.2], 0.3, 0.2, pal.belly),
    B("head", [0, 2.6, 1.85], [0, 2.42, 2.55], 0.38, 0.2, pal.body, 0.16), B("head", [0.2, 2.42, 2.1], [-0.2, 2.42, 2.1], 0.2, 0.2, pal.body, 0.12), B("jaw", [0, 2.18, 1.95], [0, 2.12, 2.42], 0.18, 0.11, pal.belly, 0.07),
    B("head", [0.25, 2.9, 1.75], [0.36, 3.2, 1.65], 0.13, 0.03, pal.dark, 0.08), B("head", [-0.25, 2.9, 1.75], [-0.36, 3.2, 1.65], 0.13, 0.03, pal.dark, 0.08),
    B("tail1", [0, 1.9, -1.2], [0, 2.1, -1.95], 0.24, 0.27, pal.body), B("tail2", [0, 2.1, -1.95], [0, 2.4, -2.6], 0.3, 0.26, pal.body), B("tail3", [0, 2.4, -2.6], [0, 2.75, -3.0], 0.24, 0.06, pal.belly), ...quadLegs(bones, 0.32, 0.18, 0.17, pal.body, pal.belly)],
    paint: (p, k) => { if (p[1] > 2.1 && p[2] < 0.3 && Math.sin(p[2] * 7) > 0.3) k.set(pal.dark); speckle(p, k, 0.18); } });
  const ice = std(0xbfeaff, { roughness: 0.08, emissive: 0x3aa8e0, emissiveIntensity: 0.35 }), tusk = std(0xf4f0e4, { roughness: 0.3 });
  for (const s of [1, -1]) { c.attach("head", ball(0.085, glow(pal.eye, 2.4), 0.7, 0.75, 1), [0.26 * s, 2.72, 2.17]); c.attach("head", cone(0.075, 0.75, tusk, Math.PI - 0.15, 0.05 * s), [0.16 * s, 2.3, 2.4]); }
  c.attach("head", ball(0.09, std(0x1a2230, { roughness: 0.2 }), 1.2, 0.8, 0.8), [0, 2.48, 2.74]);
  for (let i = 0; i < 12; i++) { const z = 0.95 - Math.floor(i / 2) * 0.36, s = i % 2 ? 1 : -1; c.attach(z > 0 ? "chest" : "hips", cone(0.11, 0.8 - Math.floor(i / 2) * 0.07, ice, -0.55, -0.4 * s), [0.2 * s, z > 0 ? 2.55 : 2.25, z]); }
  crystals(c, [["chest", [0.6, 2.25, 0.5]], ["chest", [-0.6, 2.25, 0.5]], ["hips", [0.45, 2.15, -0.75]], ["hips", [-0.45, 2.15, -0.75]]], pal, 1);
  return quadAnim(c, 1.75);
}

/** winged giant, the last boss */
export function makeWyrm(pal) {
  const bones = [["root", null, [0, 1.7, 0]], ["chest", "root", [0, 1.8, 0.5]], ["neck", "chest", [0, 2.05, 1.1]], ["neck2", "neck", [0, 2.5, 1.65]], ["head", "neck2", [0, 2.9, 2.1]], ["jaw", "head", [0, 2.76, 2.2]], ["tail1", "root", [0, 1.65, -0.7]], ["tail2", "tail1", [0, 1.6, -1.8]], ["tail3", "tail2", [0, 1.65, -2.9]]];
  const blobs = [B("chest", [0, 1.8, 0.7], [0, 1.75, 0.1], 0.62, 0.55, pal.body), B("root", [0, 1.7, 0.1], [0, 1.65, -0.6], 0.5, 0.42, pal.body), B("neck", [0, 2.0, 1.0], [0, 2.5, 1.62], 0.42, 0.3, pal.body), B("neck2", [0, 2.5, 1.62], [0, 2.9, 2.05], 0.3, 0.26, pal.body),
    B("head", [0, 2.96, 2.12], [0, 2.82, 2.95], 0.3, 0.15, pal.body, 0.14), B("jaw", [0, 2.7, 2.2], [0, 2.64, 2.85], 0.16, 0.09, pal.belly, 0.05), B("tail1", [0, 1.65, -0.7], [0, 1.6, -1.8], 0.36, 0.23, pal.body), B("tail2", [0, 1.6, -1.8], [0, 1.65, -2.9], 0.23, 0.13, pal.body), B("tail3", [0, 1.65, -2.9], [0, 1.8, -3.9], 0.13, 0.04, pal.dark)];
  for (const [n, s] of [["L", 1], ["R", -1]]) {
    bones.push([`wing${n}`, "chest", [0.42 * s, 2.15, 0.55]], [`mid${n}`, `wing${n}`, [2.2 * s, 2.75, 0.75]], [`tip${n}`, `mid${n}`, [4.3 * s, 2.45, 0.1]], [`leg${n}`, "root", [0.4 * s, 1.5, -0.25]], [`knee${n}`, `leg${n}`, [0.5 * s, 0.85, 0.1]], [`foot${n}`, `knee${n}`, [0.5 * s, 0.13, -0.1]]);
    blobs.push(B(`wing${n}`, [0.42 * s, 2.15, 0.55], [2.2 * s, 2.75, 0.75], 0.2, 0.11, pal.body, 0.1), B(`mid${n}`, [2.2 * s, 2.75, 0.75], [4.3 * s, 2.45, 0.1], 0.1, 0.065, pal.dark, 0.08), B(`tip${n}`, [4.3 * s, 2.45, 0.1], [5.3 * s, 2.0, -0.9], 0.065, 0.02, pal.dark, 0.05),
      B(`leg${n}`, [0.38 * s, 1.5, -0.25], [0.5 * s, 0.85, 0.1], 0.27, 0.16, pal.body, 0.14), B(`knee${n}`, [0.5 * s, 0.85, 0.1], [0.5 * s, 0.18, -0.1], 0.15, 0.1, pal.dark, 0.1), B(`foot${n}`, [0.5 * s, 0.12, -0.05], [0.5 * s, 0.08, 0.35], 0.13, 0.07, pal.dark, 0.07));
  }
  const c = buildCreature({ key: "wyrm-" + pal.id, bones, blobs, step: 0.085, smooth: 0.24, roughness: 0.35, metalness: 0.15, skin: "bigscale", paint: (p, k) => { if (p[1] < 1.6 && Math.abs(p[0]) < 0.35) k.set(pal.belly); else if (Math.sin(p[2] * 6 + p[1] * 3) > 0.6) k.set(pal.dark); speckle(p, k, 0.3); } });
  const mem = new THREE.MeshStandardMaterial({ color: pal.wing, emissive: pal.crystal, emissiveIntensity: 0.18, side: 2, transparent: true, opacity: 0.88, roughness: 0.5 });
  const fan = (pts) => { const g = new THREE.BufferGeometry(), v = []; for (let i = 1; i < pts.length - 1; i++) v.push(...pts[0], ...pts[i], ...pts[i + 1]); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mem); m.castShadow = true; return m; };
  const horn = std(0xf4e8ff, { roughness: 0.2 });
  for (const [n, s] of [["L", 1], ["R", -1]]) {
    c.bones[`wing${n}`].add(fan([[1.78 * s, 0.6, 0.2], [0, 0, 0], [0, -0.25, -1.3], [0.7 * s, -0.1, -1.45], [1.5 * s, 0.1, -1.9]]));
    c.bones[`mid${n}`].add(fan([[0, 0, 0], [-0.28 * s, -0.5, -2.1], [0.6 * s, -0.4, -1.9], [1.3 * s, -0.4, -2.3], [2.1 * s, -0.3, -0.65]]));
    c.bones[`tip${n}`].add(fan([[0, 0, 0], [-0.8 * s, -0.1, -1.65], [0.2 * s, -0.25, -1.3], [1.0 * s, -0.45, -1.0]]));
    c.attach("head", ball(0.075, glow(pal.eye, 2.5), 0.7, 0.8, 1.1), [0.23 * s, 3.06, 2.38]); c.attach("head", cone(0.08, 0.9, horn, -0.95, -0.25 * s), [0.17 * s, 3.14, 2.1]); c.attach("head", cone(0.055, 0.5, horn, -1.1, -0.7 * s), [0.25 * s, 2.98, 2.08]);
  }
  for (let i = 0; i < 9; i++) { const z = 0.9 - i * 0.42; c.attach(z > 0.2 ? "chest" : z > -0.7 ? "root" : z > -1.8 ? "tail1" : "tail2", cone(0.09, 0.45 - i * 0.02, horn, -0.6), [0, z > -0.7 ? 2.2 + z * 0.12 : 1.95 + (z + 0.7) * 0.1, z]); }
  teeth(c, "jaw", 2.74, 2.4, 0.1, 5, 0.09, true); teeth(c, "head", 2.76, 2.42, 0.13, 5, 0.11, false);
  crystals(c, [["chest", [0.58, 1.85, 0.6]], ["chest", [-0.58, 1.85, 0.6]], ["root", [0.45, 1.7, -0.35]], ["root", [-0.45, 1.7, -0.35]]], pal, 1);
  c.animate = (t, dt, speed, mode) => {
    const b = c.bones, up = c.airborne || 0, f = Math.sin(t * (mode === "swoop" ? 3 : 5.2)), run = Math.min(1, speed / 5) * (1 - up), ph = (c.phase = (c.phase || 0) + speed * 1.2 * dt);
    b.root.position.y = 1.7 - f * 0.16 * up; b.root.rotation.x = mode === "swoop" ? 0.25 : -0.12 * up;
    for (const [n, s, o] of [["L", 1, 0], ["R", -1, Math.PI]]) {
      b[`wing${n}`].rotation.z = s * (up * f * 0.55 + (1 - up) * 0.55); b[`mid${n}`].rotation.z = s * (up * Math.sin(t * 5.2 - 0.9) * 0.45 - (1 - up) * 1.5); b[`tip${n}`].rotation.z = s * (up * Math.sin(t * 5.2 - 1.6) * 0.4 - (1 - up) * 0.4);
      b[`leg${n}`].rotation.x = up * 0.9 + Math.sin(ph + o) * 0.6 * run; b[`knee${n}`].rotation.x = up * 0.7 + Math.max(0, -Math.cos(ph + o)) * 0.7 * run;
    }
    b.neck.rotation.x = (mode === "roar" ? -0.3 : mode === "dizzy" ? 0.5 : 0.1 * up) + Math.sin(t * 1.4) * 0.05; b.neck2.rotation.x = (mode === "spit" ? 0.45 : 0.25 * up) + Math.sin(t * 1.4 - 0.7) * 0.06; b.head.rotation.x = (mode === "roar" ? -0.2 : 0.15 * up); b.head.rotation.z = mode === "dizzy" ? Math.sin(t * 5) * 0.3 : 0;
    b.jaw.rotation.x = mode === "roar" || mode === "spit" ? 0.7 : 0.08 + Math.sin(t * 2) * 0.04; ["tail1", "tail2", "tail3"].forEach((n, i) => { b[n].rotation.y = Math.sin(t * 1.9 - i * 0.9) * 0.22; b[n].rotation.x = Math.sin(t * 1.5 - i * 0.8) * 0.1; });
  };
  return c;
}

export const skitter = (p) => quadAnim(makeSkitter(p), 0.46);
export const bat = (p) => { const c = makeBat(p); c.animate = (t) => animBat(c, t, 0); return c; };
export const thornback = (p) => { const c = makeBoss(p); return quadAnim(c, 1.55); };
/** glowing egg cluster that keeps hatching creatures */
export function makeNest(pal) {
  const group = new THREE.Group(), mat = glow(pal.crystal, 0.8); mat.color.set(0x334433); mat.roughness = 0.25; const eggs = [];
  const mud = std(pal.dark, { roughness: 1 }); const base = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.42, 10, 28), mud); base.rotation.x = Math.PI / 2; base.position.y = 0.15; base.castShadow = base.receiveShadow = true; group.add(base);
  for (let i = 0; i < 8; i++) { const a = i * 0.9, r = i ? 0.72 : 0, e = ball(0.42 + (i % 3) * 0.07, mat, 1, 1.4, 1); e.position.set(Math.cos(a) * r, 0.5, Math.sin(a) * r); e.castShadow = true; eggs.push(e); group.add(e); }
  for (let i = 0; i < 11; i++) { const s = cone(0.12, 1.3 + (i % 3) * 0.4, mud, 0, 0); s.position.set(Math.cos(i * 0.571) * 1.45, 0, Math.sin(i * 0.571) * 1.45); s.rotation.set(Math.sin(i * 0.571) * -0.35, 0, Math.cos(i * 0.571) * 0.35); group.add(s); }
  return { group, mat, bones: {}, animate: (t) => { eggs.forEach((e, i) => (e.scale.y = 1.4 + Math.sin(t * 3 + i) * 0.09)); mat.emissiveIntensity = 0.7 + Math.sin(t * 3) * 0.35; } };
}

// ---------- pack hunter, snake, scorpion and river lurker ----------
const COATS = {
  hyena: { v: [0xb08a56, 0xe0c898, 0x3a2818, 0xffc23a], e: [0x9a4a2c, 0xe0a468, 0x2a120c, 0xffe23a], f: [0xb8c6d4, 0xf0f5fa, 0x46586e, 0x5ad2ff], u: [0x5a5548, 0x9a946a, 0x1c1a18, 0xff4ad0], c: [0x8a6ab8, 0xecc8f4, 0x30205c, 0xffe06a] },
  snake: { v: [0x4f8a34, 0xe0d880, 0x1f3a18, 0xffd23a], e: [0xb8482a, 0xf0b868, 0x2e100c, 0xffe23a], f: [0x9ab8d0, 0xf4f9ff, 0x3a5878, 0x5ad2ff], u: [0x3a3a44, 0x9aa85a, 0x141418, 0x9dff3a], c: [0x6a4ab8, 0xf0b8f0, 0x24185a, 0x5af0ff] },
  croc: { v: [0x66784a, 0xd0c890, 0x36442a, 0xffb020], e: [0x6a3226, 0xc88a58, 0x28120e, 0xffd23a], f: [0x7890a8, 0xe0ecf4, 0x34485e, 0x5ad2ff], u: [0x5c664c, 0x9aa278, 0x2c3426, 0x9dff3a], c: [0x544a8a, 0xc8a8dc, 0x221a48, 0x5af0ff] },
  scorp: { v: [0x5a4a2c, 0x9a8450, 0x2a2214, 0x9dff3a], e: [0x4a1c18, 0xa84a2c, 0x1c0c0a, 0xff8a1a], f: [0x4a6484, 0x9ab8d0, 0x22344c, 0x5ad2ff], u: [0x2c2a34, 0x5a6a48, 0x121116, 0x9dff3a], c: [0x4a3a8c, 0xa87ad0, 0x1c1444, 0xff6af0] },
};

/** laughing pack hunter with high shoulders, a mane and spots */
export function makeHyena(pal) {
  const [body, belly, dark, eye] = COATS.hyena[pal.id], bones = quadBones({ h: 0.74, len: 1.02, w: 0.2, neckY: 0.98, neckZ: 0.5, headY: 1.12, headZ: 0.8, jawDrop: 0.13, tail: 0.34, tailUp: 0.02 });
  bones.push(["earL", "head", [0.12, 1.24, 0.74]], ["earR", "head", [-0.12, 1.24, 0.74]]);
  const c = buildCreature({ key: "hyena-" + pal.id, bones, step: 0.032, smooth: 0.11, roughness: 0.95, skin: "bigfur", blobs: [
    B("chest", [0, 0.86, 0.38], [0, 0.82, 0.08], 0.25, 0.22, body), B("hips", [0, 0.74, -0.08], [0, 0.68, -0.4], 0.185, 0.185, body), B("neck", [0, 0.92, 0.45], [0, 1.1, 0.74], 0.19, 0.145, body),
    B("head", [0, 1.15, 0.78], [0, 1.13, 0.84], 0.165, 0.15, body, 0.07), B("head", [0, 1.12, 0.95], [0, 1.09, 1.12], 0.09, 0.07, dark, 0.06), B("jaw", [0, 0.96, 0.84], [0, 0.945, 1.06], 0.055, 0.038, dark, 0.012),
    B("earL", [0.12, 1.25, 0.74], [0.18, 1.37, 0.71], 0.065, 0.05, dark, 0.04), B("earR", [-0.12, 1.25, 0.74], [-0.18, 1.37, 0.71], 0.065, 0.05, dark, 0.04),
    B("neck", [0, 1.22, 0.62], [0, 1.1, 0.4], 0.07, 0.075, dark, 0.05), B("chest", [0, 1.1, 0.38], [0, 1.0, 0.02], 0.075, 0.05, dark, 0.05),
    B("tail1", [0, 0.72, -0.5], [0, 0.6, -0.66], 0.055, 0.06, body), B("tail2", [0, 0.6, -0.66], [0, 0.45, -0.76], 0.075, 0.05, dark), B("tail3", [0, 0.45, -0.76], [0, 0.4, -0.78], 0.04, 0.015, dark), ...quadLegs(bones, 0.12, 0.062, 0.055, body, dark)],
    paint: (p, k) => { if (p[1] < 0.66 && Math.abs(p[0]) < 0.12) k.set(belly); else if (p[2] < 0.55 && p[1] > 0.35 && Math.sin(p[0] * 21 + p[1] * 9) * Math.sin(p[1] * 23) * Math.sin(p[2] * 19 + 1) > 0.26) k.set(dark); speckle(p, k, 0.12); } });
  for (const s of [1, -1]) { c.attach("head", ball(0.028, glow(eye, 1.8)), [0.085 * s, 1.185, 0.93]); }
  c.attach("head", ball(0.035, std(0x120c0a, { roughness: 0.2 }), 1.2, 0.8, 0.8), [0, 1.115, 1.175]); teeth(c, "jaw", 0.98, 0.95, 0.045, 4, 0.05, true); teeth(c, "head", 1.035, 0.97, 0.055, 3, 0.055, false);
  return quadAnim(c, 0.74);
}

/** hooded snake that slithers, coils and strikes */
export function makeSnake(pal) {
  const [body, belly, dark, eye] = COATS.snake[pal.id], N = 9, bones = [["root", null, [0, 0.14, 0.75]], ["n1", "root", [0, 0.2, 1.0]], ["n2", "n1", [0, 0.52, 1.14]], ["head", "n2", [0, 0.92, 1.2]], ["jaw", "head", [0, 0.88, 1.26]]], seg = [];
  for (let i = 0; i < N; i++) { bones.push([`s${i}`, i ? `s${i - 1}` : "root", [0, 0.14, 0.6 - i * 0.32]]); const r = (k) => 0.045 + 0.105 * Math.sin(Math.min(1, (N - k) / 5) * 1.571); seg.push(B(`s${i}`, [0, 0.14, 0.6 - i * 0.32], [0, i === N - 1 ? 0.06 : 0.13, 0.28 - i * 0.32], r(i), i === N - 1 ? 0.015 : r(i + 1), body, 0.08)); }
  const c = buildCreature({ key: "snake-" + pal.id, bones, step: 0.028, smooth: 0.08, roughness: 0.32, skin: "scale", blobs: [...seg, B("root", [0, 0.14, 0.62], [0, 0.17, 0.98], 0.14, 0.135, body), B("n1", [0, 0.19, 1.0], [0, 0.52, 1.14], 0.13, 0.11, body), B("n2", [0, 0.52, 1.14], [0, 0.9, 1.19], 0.105, 0.085, body),
    B("n2", [0.1, 0.62, 1.12], [0.12, 0.8, 1.13], 0.075, 0.075, body, 0.07), B("n2", [-0.1, 0.62, 1.12], [-0.12, 0.8, 1.13], 0.075, 0.075, body, 0.07), B("head", [0, 0.97, 1.21], [0, 0.94, 1.42], 0.115, 0.065, body, 0.05), B("jaw", [0, 0.87, 1.26], [0, 0.865, 1.41], 0.055, 0.04, belly, 0.03)],
    paint: (p, k) => { if (p[2] > 1.17 && p[1] < 0.84 && p[1] > 0.3) k.set(belly); else if (p[2] < 1.0 && Math.sin(p[2] * 17 + Math.cos(p[0] * 14)) > 0.35 && p[1] > 0.1) k.set(dark); speckle(p, k, 0.12); } });
  for (const s of [1, -1]) { c.attach("head", ball(0.026, glow(eye, 2)), [0.08 * s, 1.01, 1.31]); c.attach("head", cone(0.013, 0.09, std(0xfff4dc, { roughness: 0.2 }), Math.PI), [0.035 * s, 0.9, 1.42]); c.attach("n2", ball(0.03, glow(eye, 0.7), 1, 1.5, 0.3), [0.115 * s, 0.73, 1.055]); }
  const tongue = c.attach("jaw", new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.006, 0.18), std(0xd8284a)), [0, 0.9, 1.5]);
  c.animate = (t, dt, speed, mode) => {
    const b = c.bones, run = Math.min(1, Math.abs(speed) / 3), ph = (c.phase = (c.phase || 0) + (1.2 + Math.abs(speed) * 1.7) * dt), coil = mode === "windup" ? 1 : 0; c.co = (c.co || 0) + (coil - (c.co || 0)) * Math.min(1, dt * 9);
    for (let i = 0; i < N; i++) b[`s${i}`].rotation.y = Math.sin(ph - i * 0.85) * (0.2 + 0.3 * run) * (1 - c.co) + c.co * 0.75;
    b.root.rotation.y = Math.sin(ph + 0.8) * 0.16 * run; b.n1.rotation.y = -b.root.rotation.y; const strike = mode === "charge" || mode === "bite" || mode === "leap";
    b.n1.rotation.x = strike ? 0.75 : -0.12 * c.co + Math.sin(t * 1.6) * 0.05 + run * 0.12; b.n2.rotation.x = strike ? 0.35 : -0.35 * c.co; b.n2.rotation.z = mode === "dizzy" ? Math.sin(t * 5) * 0.35 : Math.sin(t * 1.3) * 0.08; b.head.rotation.x = strike ? -0.95 : 0.4 * c.co - Math.sin(t * 1.6) * 0.05;
    b.jaw.rotation.x = strike ? 0.85 : 0.04; tongue.visible = Math.sin(t * 2.3) > 0.55; tongue.rotation.x = Math.sin(t * 24) * 0.2;
  };
  return c;
}

/** low, wide-jawed river creature */
export function makeCroc(pal) {
  const [body, belly, dark, eye] = COATS.croc[pal.id], bones = quadBones({ h: 0.4, len: 1.7, w: 0.42, neckY: 0.44, neckZ: 0.92, headY: 0.46, headZ: 1.2, jawDrop: 0.1, tail: 1.9, tailUp: -0.12 });
  const c = buildCreature({ key: "croc-" + pal.id, bones, step: 0.042, smooth: 0.14, roughness: 0.6, skin: "scale", blobs: [
    B("chest", [0.1, 0.44, 0.6], [0.1, 0.46, 0.1], 0.27, 0.29, body), B("chest", [-0.1, 0.44, 0.6], [-0.1, 0.46, 0.1], 0.27, 0.29, body), B("hips", [0, 0.44, 0], [0, 0.42, -0.75], 0.34, 0.26, body), B("neck", [0, 0.44, 0.8], [0, 0.46, 1.2], 0.26, 0.21, body),
    B("head", [0, 0.53, 1.22], [0, 0.52, 1.6], 0.2, 0.11, body, 0.1), B("head", [0.05, 0.52, 1.6], [0.045, 0.52, 2.05], 0.085, 0.075, body, 0.06), B("head", [-0.05, 0.52, 1.6], [-0.045, 0.52, 2.05], 0.085, 0.075, body, 0.06), B("head", [0, 0.56, 2.07], [0, 0.56, 2.09], 0.075, 0.07, dark, 0.05), B("head", [0.12, 0.63, 1.33], [0.12, 0.64, 1.35], 0.07, 0.07, body, 0.05), B("head", [-0.12, 0.63, 1.33], [-0.12, 0.64, 1.35], 0.07, 0.07, body, 0.05),
    B("jaw", [0, 0.27, 1.3], [0, 0.29, 2.02], 0.085, 0.06, belly, 0.01), B("tail1", [0, 0.42, -0.8], [0, 0.38, -1.75], 0.25, 0.15, body), B("tail2", [0, 0.38, -1.75], [0, 0.32, -2.4], 0.15, 0.09, body), B("tail3", [0, 0.32, -2.4], [0, 0.28, -2.85], 0.09, 0.03, dark), ...quadLegs(bones, 0.14, 0.09, 0.08, body, dark)],
    paint: (p, k) => { if (p[1] < 0.3 && Math.abs(p[0]) < 0.3) k.set(belly); else if (Math.sin(p[2] * 7.5 + Math.sin(p[0] * 9)) > 0.5) k.set(dark); speckle(p, k, 0.3); } });
  const plate = std(dark, { roughness: 0.55 });
  for (let i = 0; i < 13; i++) { const z = 0.7 - i * 0.25; for (const s of z > -1.6 ? [1, -1] : [0]) c.attach(z > 0 ? "chest" : z > -0.8 ? "hips" : z > -1.75 ? "tail1" : "tail2", cone(0.07, 0.19, plate, -0.45, -0.2 * s), [0.12 * s * Math.min(1, 1.3 + z * 0.4), (z > -0.8 ? 0.71 : 0.61 + (z + 0.8) * 0.13), z]); }
  for (const s of [1, -1]) { c.attach("head", ball(0.045, glow(eye, 1.7)), [0.15 * s, 0.66, 1.38]); c.attach("head", ball(0.014, std(0x050505), 0.6, 2, 1), [0.178 * s, 0.665, 1.41]); }
  teeth(c, "jaw", 0.33, 1.45, 0.085, 7, 0.08, true); teeth(c, "head", 0.45, 1.48, 0.105, 7, 0.08, false);
  quadAnim(c, 0.4); const walk = c.animate; c.animate = (t, dt, s, m) => { walk(t, dt, s, m); if (m === "windup") { c.bones.neck.rotation.x = -0.25; c.bones.jaw.rotation.x = 0.75; } if (m === "charge") { c.bones.neck.rotation.x = 0; c.bones.jaw.rotation.x = 0.35 + Math.sin(t * 22) * 0.3; } };
  return c;
}

/** armoured stinger with claws and a glowing tail */
export function makeScorpion(pal) {
  const [body, belly, dark, eye] = COATS.scorp[pal.id], bones = [["root", null, [0, 0.4, 0]], ["jaw", "root", [0, 0.38, 0.5]]], blobs = [B("root", [0, 0.42, 0.4], [0, 0.44, -0.1], 0.23, 0.29, body), B("root", [0, 0.43, -0.15], [0, 0.4, -0.65], 0.27, 0.17, body)];
  const T = [[0, 0.42, -0.7], [0, 0.6, -1.0], [0, 0.95, -1.17], [0, 1.32, -1.08], [0, 1.56, -0.78], [0, 1.6, -0.45]]; T.slice(0, 5).forEach((p, i) => { bones.push([`t${i}`, i ? `t${i - 1}` : "root", p]); blobs.push(B(`t${i}`, p, T[i + 1].map((v, k) => v + (p[k] - v) * 0.25), 0.125 - i * 0.012, 0.1 - i * 0.01, i % 2 ? belly : body, 0.035)); }); blobs.push(B("t4", [0, 1.6, -0.55], [0, 1.6, -0.45], 0.12, 0.11, dark, 0.04));
  for (const [n, s] of [["L", 1], ["R", -1]]) { const a = [0.2 * s, 0.4, 0.45], b = [0.55 * s, 0.5, 0.7], h = [0.42 * s, 0.42, 1.1]; bones.push([`arm${n}`, "root", a], [`cl${n}`, `arm${n}`, b], [`pin${n}`, `cl${n}`, h]); blobs.push(B(`arm${n}`, a, b, 0.08, 0.085, body, 0.05), B(`cl${n}`, b, h, 0.1, 0.17, belly, 0.05), B(`cl${n}`, [0.48 * s, 0.42, 1.15], [0.42 * s, 0.41, 1.55], 0.1, 0.02, dark, 0.05), B(`pin${n}`, [0.32 * s, 0.42, 1.18], [0.3 * s, 0.41, 1.48], 0.065, 0.018, dark, 0.03)); }
  const legs = []; for (let i = 0; i < 8; i++) { const s = i < 4 ? 1 : -1, z = 0.28 - (i % 4) * 0.2, sp = 0.35 - (i % 4) * 0.27, p = [[0.2 * s, 0.4, z], [0.62 * s, 0.68, z + sp * 0.7], [0.95 * s, 0.02, z + sp * 1.5]]; bones.push([`a${i}`, "root", p[0]], [`b${i}`, `a${i}`, p[1]]); legs.push(s); blobs.push(B(`a${i}`, p[0], p[1], 0.06, 0.048, body, 0.04), B(`b${i}`, p[1], p[2], 0.05, 0.018, dark, 0.03)); }
  const c = buildCreature({ key: "scorp-" + pal.id, bones, blobs, step: 0.036, smooth: 0.07, roughness: 0.3, skin: "chitin", metalness: 0.1, paint: (p, k) => { if (Math.abs(p[0]) < 0.3 && p[1] > 0.45 && p[2] < 0.35 && p[2] > -0.75 && Math.sin(p[2] * 34) > 0.6) k.set(dark); speckle(p, k, 0.2); } });
  for (const s of [1, -1]) { c.attach("root", ball(0.035, glow(eye, 2)), [0.07 * s, 0.63, 0.45]); c.attach("root", ball(0.02, glow(eye, 2)), [0.15 * s, 0.57, 0.52]); }
  const st = cone(0.055, 0.34, glow(eye, 1.3), 2.3); c.attach("t4", st, [0, 1.56, -0.38]);
  c.animate = (t, dt, speed, mode) => {
    const b = c.bones, ph = (c.phase = (c.phase || 0) + Math.abs(speed) * 4 * dt), run = Math.min(1, Math.abs(speed) / 2); b.root.position.y = 0.4 + Math.sin(t * 2.4) * 0.012 - (mode === "dizzy" ? 0.16 : 0); b.root.rotation.z = mode === "dizzy" ? Math.sin(t * 6) * 0.12 : 0;
    const w = mode === "windup" ? -0.16 : mode === "charge" ? 0.36 : Math.sin(t * 1.5) * 0.03; c.tw = (c.tw || 0) + (w - (c.tw || 0)) * Math.min(1, dt * (mode === "charge" ? 26 : 9)); for (let i = 0; i < 5; i++) { b[`t${i}`].rotation.x = c.tw * (mode === "charge" ? 1.1 : 1); b[`t${i}`].rotation.z = Math.sin(t * 1.2 - i * 0.5) * 0.03; }
    for (const [n, s] of [["L", 1], ["R", -1]]) { b[`arm${n}`].rotation.y = s * (mode === "windup" ? 0.35 : Math.sin(t * 1.7 + s) * 0.08); b[`arm${n}`].rotation.x = mode === "windup" ? -0.35 : 0; b[`pin${n}`].rotation.y = s * -(0.15 + Math.max(0, Math.sin(t * (mode === "bite" ? 14 : 3) + s)) * 0.45); }
    for (let i = 0; i < 8; i++) { const p = ph + ((i % 4) + (i < 4 ? 0 : 1)) * Math.PI, s = legs[i]; b[`a${i}`].rotation.y = Math.sin(p) * 0.32 * run * s; b[`a${i}`].rotation.z = s * Math.max(0, Math.cos(p)) * 0.3 * run; }
  };
  return c;
}
