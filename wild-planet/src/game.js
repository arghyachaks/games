// The playing field: hunter, companion, creatures, weapons and mission rules.
import * as THREE from "three";
import { PLANETS, RADIUS, buildWorld, rng } from "./planets.js";
import { makeHunter, makeDog, animHunter, animDog, PUPS } from "./creatures.js";
import * as K from "./beasts.js";
import { TYPES, WEAPONS } from "./data.js";
import { sfx, setBattle } from "./audio.js";

const V = THREE.Vector3, clamp = THREE.MathUtils.clamp;
const angleTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const LEVEL = { easy: { dmg: 0.55, hp: 0.75, assist: 0.15 }, normal: { dmg: 1, hp: 1, assist: 0.1 }, hard: { dmg: 1.45, hp: 1.25, assist: 0.05 } };
const KINDS = {
  skitter: { make: K.skitter, pal: "small", hp: 60, r: 0.6, h: 0.55, speed: 5, dmg: 7, drops: 2 },
  crawler: { make: (p) => K.makeSpider(p), pal: "small", hp: 65, r: 0.65, h: 0.45, speed: 5.4, dmg: 8, drops: 2, scale: 0.45 },
  bat: { make: K.bat, pal: "fly", hp: 32, r: 0.6, h: 0, speed: 6, dmg: 6, drops: 1, scale: 1.2, fly: true },
  spitter: { make: K.makeSpitter, pal: "small", hp: 85, r: 0.75, h: 0.6, speed: 3.2, dmg: 9, drops: 2, scale: 1.15 },
  rammer: { make: K.makeRammer, pal: "beast", hp: 210, r: 0.95, h: 0.95, speed: 3.2, dmg: 15, drops: 4 },
  hyena: { make: K.makeHyena, pal: "small", hp: 80, r: 0.7, h: 0.8, speed: 6.4, dmg: 9, drops: 2 },
  snake: { make: K.makeSnake, pal: "small", hp: 70, r: 0.6, h: 0.5, speed: 4.6, dmg: 8, drops: 2, poison: 4, scale: 1.3 },
  scorpion: { make: K.makeScorpion, pal: "small", hp: 170, r: 0.8, h: 0.55, speed: 3.6, dmg: 12, drops: 4, poison: 5, scale: 1.15 },
  croc: { make: K.makeCroc, pal: "small", hp: 190, r: 0.95, h: 0.5, speed: 2.4, dmg: 17, drops: 4, scale: 1.1 },
  stalker: { make: K.makeStalker, pal: "small", hp: 120, r: 0.75, h: 0.9, speed: 6.2, dmg: 13, drops: 3 },
};
const BOSSES = [
  { make: K.thornback, r: 1.9, h: 1.7, attacks: ["charge", "stomp"] }, { make: K.makeTyrant, r: 1.7, h: 2.2, attacks: ["fire", "charge", "stomp"] }, { make: K.makeFrostfang, r: 1.8, h: 1.9, attacks: ["pounce", "shards", "charge"] },
  { make: (p) => K.makeSpider(p, true), r: 1.0, h: 1.05, attacks: ["web", "pounce", "summon"], scale: 2.5 }, { make: K.makeWyrm, r: 1.6, h: 1.9, attacks: ["bombs", "swoop", "fire"], fly: true },
];

export class Game {
  /** o: { planet, type, legend, mod, seed, daily } */
  constructor(o, profile, ui) {
    Object.assign(this, { o, ui, profile, gear: profile.gear, pi: o.planet, type: o.type, mission: TYPES[o.type], mod: o.mod || "none", P: PLANETS[o.planet] });
    this.lv = { ...LEVEL[profile.level] || LEVEL.normal }; if (o.legend) { this.lv.hp *= 2.1; this.lv.dmg *= 1.6; }
    this.scene = new THREE.Scene(); this.world = buildWorld(o.planet); this.scene.add(this.world.group); this.scene.fog = this.world.fog;
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
    this.enemies = []; this.fx = []; this.pickups = []; this.clues = []; this.shots = []; this.hazards = []; this.pups = []; this.t = 0; this.state = "play";
    this.stats = {}; this.book = {}; this.goggles = false; this.earned = 0; this.kills = 0; this.shake = 0; this.revived = false; this.R = rng(o.seed || 99 + o.planet * 100 + Object.keys(TYPES).indexOf(o.type) * 7);
    const dark = this.P.dark || 0;
    this.night = this.mod === "dark" || this.type === "shadow" ? 1 : Math.max(dark, { night: 0.55, hunt: 0.3, horde: 0.35, endless: 0.4 }[this.type] || 0);
    this.owned = WEAPONS.map((w, i) => (profile.weapons.includes(w.id) ? i : -1)).filter((i) => i >= 0);
    const w = this.owned.includes(profile.weapon) ? profile.weapon : 0, h = makeHunter(profile.look, w); this.scene.add(h.group);
    this.player = { rig: h, pos: h.group.position, vel: new V(), yaw: 0.6, camYaw: 0.6, pitch: -0.1, hp: 100 + this.gear.armour * 30, fuel: 1, cool: 0, stunCool: 0, hurtT: 0, recoil: 0, speed: 0, air: false, stepT: 0, weapon: w, heat: 0, hot: false, bombs: 2 + this.gear.bomb, slow: 0 };
    this.player.max = this.player.hp; this.player.pos.set(0, this.world.height(0, 0), 0);
    const d = makeDog(profile.coat, profile.charm); this.scene.add(d.group);
    this.dog = { rig: d, pos: d.group.position, yaw: 0, mood: "happy", sniffing: false, biteT: 0, barkT: 0, petT: 0 };
    this.dog.pos.set(1.5, this.world.height(1.5, 1), 1);
    this.torch = new THREE.PointLight(0xcfe4ff, 0, 13, 1.5); this.scene.add(this.torch);
    this.flash = new THREE.PointLight(0xffffff, 0, 14, 1.6); this.scene.add(this.flash);
    this.buildNav(); this.setup();
  }
  count(k, n = 1) { this.stats[k] = (this.stats[k] || 0) + n; }
  goal(t) { this.ui.goal(t); }

  // ---------- missions ----------
  spot(r0, r1, near) { // a dry, open place
    for (let i = 0; i < 160; i++) { const a = near && i < 90 ? near.a + (this.R() - 0.5) * near.w : this.R() * 6.283, r = r0 + this.R() * (r1 - r0), x = Math.cos(a) * r, z = Math.sin(a) * r; if (this.world.clear(x, z, 1.6) && this.reachable(x, z)) return Object.assign(new V(x, this.world.height(x, z), z), { a }); }
    return Object.assign(new V(r0, this.world.height(r0, 0), 0), { a: 0 });
  }
  pack(at, n, kinds = this.P.kinds) { const k = kinds[Math.floor(this.R() * kinds.length)]; for (let i = 0; i < (KINDS[k].hp > 150 ? Math.ceil(n / 2) : k === "hyena" ? n + 1 : n); i++) { const e = this.spawn(k, new V(at.x + Math.cos(i * 2.1) * 3, 0, at.z + Math.sin(i * 2.1) * 3)); e.calm = true; } }

  setup() {
    const T = this.type; for (let i = 0; i < 30; i++) this.dropCrystal(this.spot(10, 82));
    const groups = { track: 3, cells: 5, nests: 2, rescue: 1, alpha: 2, shadow: 0 }[T] ?? 0;
    for (let i = 0; i < groups; i++) this.pack(this.spot(30, 78), 2 + Math.floor(this.pi / 2));
    if (T === "track") {
      let a = this.R() * 6.3; for (let i = 0; i < 3; i++) { const p = this.spot(24 + i * 17, 28 + i * 17, { a, w: 1.1 }); a = p.a + (this.R() - 0.5) * 0.8; this.addClue(p, i); }
      this.lair = this.spot(70, 78, { a, w: 1 }); this.goal("Press C: your companion will sniff out the first trail");
    } else if (T === "cells") {
      this.items = []; this.need = 8; for (let i = 0; i < 8; i++) this.items.push(this.addItem(this.spot(22, 74, { a: i * 0.785, w: 0.7 }), "cell")); this.timeLeft = 190 + this.pi * 5; this.goal("Collect 8 energy cells. Press C for a hint");
    } else if (T === "nests") {
      this.need = 4; for (let i = 0; i < 4; i++) this.addNest(this.spot(34, 74, { a: i * 1.57, w: 1 })); this.goal("Destroy 4 nests. Press C to find one");
    } else if (T === "safari") {
      this.need = 5; for (let i = 0; i < 4; i++) this.pack(this.spot(24, 62, { a: i * 1.57, w: 1 }), 2, this.P.kinds.filter((k) => k !== "bat")); this.goal("Goggles on (G), then keep the crosshair on a creature to scan it");
    } else if (T === "night") {
      this.makeCore(); this.timeLeft = 130 + this.pi * 12; this.waveT = 8; this.wave = 0; this.goal("Protect the power core until sunrise. Press G for goggles");
    } else if (T === "rescue") {
      this.need = 3; for (let i = 0; i < 3; i++) { const p = this.spot(38, 74, { a: i * 2.09, w: 1.3 }); this.addCage(p, i); this.pack(p, 2 + Math.floor(this.pi / 2)); } this.goal("Find the 3 cages. Press C to sniff one out");
    } else if (T === "alpha") {
      this.need = 3; const ks = this.P.kinds.filter((k) => k !== "bat"); for (let i = 0; i < 3; i++) { const p = this.spot(38, 74, { a: i * 2.09, w: 1.2 }), k = ks[(i + 1) % ks.length], e = this.spawn(k, p, { scale: 1.75, hp: KINDS[k].hp > 150 ? 4 : 8, dmg: 1.4 }); e.alpha = true; e.calm = true; this.crown(e); } this.goal("Defeat 3 giant alphas. Press C to track one");
    } else if (T === "shadow") {
      this.need = 5; for (let i = 0; i < 5; i++) this.spawn("stalker", this.spot(28, 66, { a: i * 1.257, w: 1 })).calm = true; this.goal("Goggles on (G)! Find 5 invisible stalkers");
    } else if (T === "horde" || T === "endless") { this.wave = 0; this.waveT = 4; this.goal("Get ready…"); }
    else { this.boss = this.spawnBoss(this.spot(42, 55)); this.goal(`Find ${this.P.boss}! Press C so ${this.profile.dogName} can lead you`); }
    if (this.mod !== "none") this.modT = 6;
  }
  makeCore() {
    this.core = { pos: new V(-2.6, 0, 3), hp: 100 }; this.core.pos.y = this.world.height(-2.6, 3);
    const g = new THREE.Group(), base = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 0.5, 32), new THREE.MeshStandardMaterial({ color: 0x3a4354, metalness: 0.6, roughness: 0.35 })); base.position.y = 0.25; base.castShadow = true; g.add(base);
    this.coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), new THREE.MeshStandardMaterial({ color: 0x113344, emissive: 0x4ad8ff, emissiveIntensity: 1.3, roughness: 0.1 })); g.add(this.coreGem);
    for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 1.5, 4, 10), base.material); p.position.set(Math.cos(i * 2.09) * 0.75, 1.15, Math.sin(i * 2.09) * 0.75); p.rotation.set(Math.sin(i * 2.09) * -0.25, 0, Math.cos(i * 2.09) * 0.25); g.add(p); }
    this.coreLight = new THREE.PointLight(0x6fe0ff, 16, 15, 1.8); this.coreLight.position.y = 2; g.add(this.coreLight); g.position.copy(this.core.pos); this.scene.add(g);
  }
  beam(color, h = 14, r = 0.5) { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, side: 2, depthWrite: false })); b.position.y = h / 2; return b; }
  addClue(pos, i) {
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: this.P.glowA, transparent: true, opacity: 0.85, depthWrite: false });
    for (let k = 0; k < 5; k++) {
      const paw = new THREE.Group(), pad = new THREE.Mesh(new THREE.CircleGeometry(0.34, 18), m); pad.rotation.x = -Math.PI / 2; paw.add(pad);
      for (let j = 0; j < 3; j++) { const toe = new THREE.Mesh(new THREE.CircleGeometry(0.13, 12), m); toe.rotation.x = -Math.PI / 2; toe.position.set((j - 1) * 0.3, 0, 0.48 - Math.abs(j - 1) * 0.08); paw.add(toe); }
      const x = (k % 2 - 0.5) * 1.1, z = k - 2; paw.position.set(x, this.world.height(pos.x + x, pos.z + z) - pos.y + 0.12, z); g.add(paw);
    }
    g.add(this.beam(this.P.glowA)); g.position.copy(pos); g.visible = i === 0; this.scene.add(g); this.clues.push({ pos, obj: g, done: false, scan: 0 });
  }
  addItem(pos) {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.5, 6, 16), new THREE.MeshStandardMaterial({ color: 0x224422, emissive: 0x6fff7a, emissiveIntensity: 1.3 })), metal = new THREE.MeshStandardMaterial({ color: 0x9aa6b4, metalness: 0.7, roughness: 0.3 });
    m.position.y = 1; g.add(m); for (const y of [0.62, 1.38]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 18), metal); c.position.y = y; g.add(c); } g.add(this.beam(0x6fff7a, 12, 0.3)); g.position.copy(pos); this.scene.add(g); return { pos, obj: g, done: false };
  }
  addCage(pos, i) {
    const g = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ color: 0x5a6472, metalness: 0.7, roughness: 0.4 });
    for (let k = 0; k < 12; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 8), metal); b.position.set(Math.cos(k * 0.5236) * 0.75, 0.65, Math.sin(k * 0.5236) * 0.75); b.castShadow = true; g.add(b); }
    for (const y of [0.03, 1.3]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 8, 28), metal); r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r); } g.add(this.beam(0xffd86a, 14, 0.4)); g.position.copy(pos); this.scene.add(g);
    const rig = makeDog(PUPS[(i * 3 + this.pi + 1) % PUPS.length].id); rig.group.scale.setScalar(0.62); rig.group.position.copy(pos); this.scene.add(rig.group);
    this.pups.push({ rig, pos: rig.group.position, cage: g, home: pos, open: 0, free: false, safe: false, yaw: i, i });
  }
  addNest(pos) {
    const rig = K.makeNest(this.P.small), e = { kind: "nest", rig, pos: rig.group.position, hp: 300 * (1 + this.pi * 0.25) * this.lv.hp, r: 1.4, h: 0.7, speed: 0, dmg: 0, yaw: 0, state: "nest", stateT: 0, stun: 0, cool: 3, seed: 0, slow: 0, ice: 0, s: 1, drops: 6 };
    e.max = e.hp; e.pos.copy(pos); rig.group.add(this.beam(this.P.glowA, 14, 0.5)); this.scene.add(rig.group); this.enemies.push(e); return e;
  }
  crown(e) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffc83a })); m.rotation.x = Math.PI / 2; e.halo = m; this.scene.add(m); }

  dropCrystal(pos, value = 10) {
    const m = new THREE.Mesh(this.cgeo ||= new THREE.OctahedronGeometry(0.2), this.cmat ||= new THREE.MeshStandardMaterial({ color: 0x224455, emissive: 0xffd84a, emissiveIntensity: 0.9, roughness: 0.1 }));
    m.scale.set(1, 1.6, 1); if (value > 10) m.scale.multiplyScalar(1.35); m.position.set(pos.x, this.world.height(pos.x, pos.z) + 0.7, pos.z); this.scene.add(m); this.pickups.push({ obj: m, value });
  }
  dropHeart(pos) { const m = new THREE.Mesh(this.hgeo ||= new THREE.SphereGeometry(0.22, 14, 10), this.hmat ||= new THREE.MeshStandardMaterial({ color: 0x551122, emissive: 0xff3a5a, emissiveIntensity: 1 })); m.position.set(pos.x, this.world.height(pos.x, pos.z) + 0.7, pos.z); this.scene.add(m); this.pickups.push({ obj: m, heal: 25 }); }

  spawn(kind, at, x = {}) {
    const D = KINDS[kind], rig = D.make(this.P[D.pal]), giant = this.mod === "giants" ? 1.45 : 1, s = (D.scale || 1) * (x.scale || 1) * giant, up = 1 + this.pi * 0.22;
    rig.group.scale.setScalar(s); const q = s / (D.scale || 1), hp = D.hp * up * this.lv.hp * (x.hp || 1) * (giant > 1 ? 1.4 : 1);
    const e = { kind, rig, pos: rig.group.position, hp, max: hp, r: D.r * q, h: D.h * q, s: q, speed: D.speed * (1 + this.pi * 0.05) * (this.mod === "swift" ? 1.35 : 1), dmg: D.dmg * (1 + this.pi * 0.14) * (x.dmg || 1), drops: D.drops, fly: D.fly, yaw: this.R() * 6.3, state: "chase", stateT: 0, stun: 0, cool: 1 + this.R(), seed: this.R() * 10, slow: 0, ice: 0, vis: 1 };
    e.pos.set(at.x, this.world.height(at.x, at.z) + (D.fly ? 5 : 0), at.z); e.home = e.pos.clone();
    if (kind === "stalker") { rig.mat.transparent = true; }
    this.scene.add(rig.group); this.enemies.push(e); return e;
  }
  spawnBoss(at, young) {
    const D = BOSSES[this.pi], rig = D.make(this.P.beast), s = (D.scale || 1.5) * (young ? 0.5 : 1) * (this.mod === "giants" ? 1.25 : 1); rig.group.scale.setScalar(s);
    const hp = (young ? this.P.bossHp * 0.2 : this.P.bossHp) * this.lv.hp;
    const e = { kind: "boss", boss: true, young, rig, D, pos: rig.group.position, hp, max: hp, r: D.r * s, h: D.h * s, s, speed: 3.7 * this.P.bossSpeed, dmg: (young ? 13 : 21) * (1 + this.pi * 0.07), drops: young ? 8 : 16, yaw: 0, state: "wander", stateT: 0, stun: 0, cool: 1, seed: this.R() * 10, slow: 0, ice: 0, alt: D.fly ? 7 : 0, n: 0, fly2: D.fly, airT: 0 };
    if (young) rig.crystals.forEach((c) => (c.obj.visible = false, c.hp = 0)); else rig.crystals.forEach((c) => (c.hp = (260 + this.pi * 70) * this.lv.hp));
    e.pos.set(at.x, this.world.height(at.x, at.z), at.z); e.home = e.pos.clone(); this.scene.add(rig.group); this.enemies.push(e); return e;
  }

  // ---------- helpers ----------
  /** map of safe ground (2 m squares), used on the lava planet to find a way round */
  buildNav() {
    if (this.P.liquid.kind !== "lava") return; const n = RADIUS + 1 | 0, safe = new Uint8Array(n * n), W = this.world;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * 2 - n + 1, z = j * 2 - n + 1; if (Math.hypot(x, z) > RADIUS - 6) continue; safe[j * n + i] = [[0, 0], [0.9, 0.9], [-0.9, 0.9], [0.9, -0.9], [-0.9, -0.9]].every(([a, b]) => W.ground(x + a, z + b) > W.liquidY + 0.15) && !W.colliders.some((c) => c.r > 0.6 && Math.hypot(c.x - x, c.z - z) < c.r + 0.5) ? 1 : 0; }
    this.nav = { n, safe }; this.nav.home = this.flood(0, 0);
  }
  cell(x, z) { const n = this.nav.n, c = (v) => clamp(Math.round((v + n - 1) / 2), 0, n - 1); return c(z) * n + c(x); }
  flood(x, z) { // steps from every safe square to (x, z)
    const { n, safe } = this.nav, d = new Float32Array(n * n).fill(1e9), q = [this.cell(x, z)]; d[q[0]] = 0;
    for (let h = 0; h < q.length; h++) { const a = q[h], i = a % n, j = (a / n) | 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { if (!u && !v) continue; const I = i + u, J = j + v; if (I < 0 || J < 0 || I >= n || J >= n) continue; const b = J * n + I; if (!safe[b] || (u && v && !(safe[j * n + I] && safe[J * n + i]))) continue; const e = d[a] + (u && v ? 1.414 : 1); if (e < d[b] - 1e-3) { d[b] = e; q.push(b); } } }
    return d;
  }
  reachable(x, z) { return !this.nav || this.nav.home[this.cell(x, z)] < 1e8; }
  openLine(ax, az, bx, bz) { const l = Math.hypot(bx - ax, bz - az), k = Math.ceil(l); for (let i = 1; i < k; i++) if (this.world.ground(ax + (bx - ax) * i / k, az + (bz - az) * i / k) < this.world.liquidY + 0.15) return false; return true; }
  /** direction to walk from pos to goal, going around lava */
  steer(who, pos, goal) {
    if (!this.nav || this.openLine(pos.x, pos.z, goal.x, goal.z)) return angleTo(pos, goal); const { n } = this.nav, g = this.cell(goal.x, goal.z);
    if (who.goalCell !== g) { who.goalCell = g; who.field = this.flood(goal.x, goal.z); }
    let c = this.cell(pos.x, pos.z), aim = null; for (let s = 0; s < 7; s++) { const i = c % n, j = (c / n) | 0; let b = c, m = who.field[c]; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const I = i + u, J = j + v; if (I >= 0 && J >= 0 && I < n && J < n && who.field[J * n + I] < m) { m = who.field[J * n + I]; b = J * n + I; } } if (b === c) break; c = b; const q = { x: (c % n) * 2 - n + 1, z: ((c / n) | 0) * 2 - n + 1 }; if (aim && !this.openLine(pos.x, pos.z, q.x, q.z)) break; aim = q; }
    return angleTo(pos, aim || goal);
  }
  move(obj, dx, dz, radius) {
    let x = obj.x + dx, z = obj.z + dz;
    for (const c of this.world.colliders) { const ex = x - c.x, ez = z - c.z, min = c.r + radius; if (Math.abs(ex) > min || Math.abs(ez) > min) continue; const d = Math.hypot(ex, ez); if (d < min && d > 0.001) { x = c.x + (ex / d) * min; z = c.z + (ez / d) * min; } }
    const r = Math.hypot(x, z); if (r > RADIUS - 5) { x *= (RADIUS - 5) / r; z *= (RADIUS - 5) / r; } obj.x = x; obj.z = z;
  }
  spark(at, color, n = 14, speed = 6, size = 0.12) {
    if (this.fx.length > 260) n = Math.ceil(n / 5);
    const geo = this.sgeo ||= new THREE.IcosahedronGeometry(1, 1), mat = new THREE.MeshBasicMaterial({ color, transparent: true });
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mat); m.scale.setScalar(size * (0.4 + Math.random())); m.position.copy(at); this.scene.add(m); const life = 0.35 + Math.random() * 0.45; this.fx.push({ obj: m, life, max: life, shared: i > 0, shrink: m.scale.x, v: new V(Math.random() - 0.5, Math.random() - 0.25, Math.random() - 0.5).multiplyScalar(speed), g: 9 }); }
  }
  light(at, color, power) { this.flash.position.copy(at); this.flash.color.set(color); this.flash.intensity = Math.max(this.flash.intensity, power); }
  bolt(a, b, color, w = 0.045, life = 0.1) { const m = new THREE.Mesh(new THREE.CylinderGeometry(w, w, a.distanceTo(b), 6, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true })); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new V(0, 1, 0), b.clone().sub(a).normalize()); this.scene.add(m); this.fx.push({ obj: m, life, max: life, own: true }); }
  ring(at, color, size, life = 0.6) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.1, 8, 48), new THREE.MeshBasicMaterial({ color, transparent: true })); m.rotation.x = Math.PI / 2; m.position.copy(at); m.position.y += 0.35; this.scene.add(m); this.fx.push({ obj: m, life, max: life, grow: size, own: true }); }
  center(e) { return new V(e.pos.x, e.pos.y + e.h, e.pos.z); }
  /** a red circle on the ground, then a blast: gives players time to get out */
  hazard(at, r, time, dmg, color, done) {
    const g = new THREE.Group(), y = this.world.height(at.x, at.z), mk = (geo, o) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: o, depthWrite: false, depthTest: false, side: 2 })); m.rotation.x = -Math.PI / 2; g.add(m); return m; };
    mk(new THREE.RingGeometry(r * 0.94, r, 40), 0.85); const fill = mk(new THREE.CircleGeometry(r, 40), 0.3); g.position.set(at.x, y + 0.12, at.z); g.renderOrder = 2; this.scene.add(g);
    this.hazards.push({ g, fill, r, t: time, max: time, dmg, color, done, pos: g.position });
  }
  explode(at, r, dmg, color, hurtsPlayer) {
    sfx.boom(clamp(1.2 - at.distanceTo(this.player.pos) / 45, 0.15, 1)); this.spark(at, color, 40, 13, 0.22); this.spark(at, 0xffe0a0, 16, 7, 0.3); this.ring(at, color, r); this.light(at, color, 120); this.shake = Math.max(this.shake, clamp(0.7 - at.distanceTo(this.player.pos) / 40, 0, 0.5));
    if (hurtsPlayer) { const p = this.player; if (flat(at, p.pos) < r && p.pos.y - this.world.height(p.pos.x, p.pos.z) < 1.3) this.hurt(dmg, at); }
    else for (const e of [...this.enemies]) { const c = this.center(e), d = c.distanceTo(at) - e.r; if (d < r) this.damage(e, dmg * (1 - Math.max(0, d) / r * 0.5), this.nearCrystal(e, at, r)); }
  }
  nearCrystal(e, at, r) { return e.rig.crystals?.find((c) => c.hp > 0 && c.obj.getWorldPosition(new V()).distanceTo(at) < r * 0.6); }
  shot(from, to, speed, o) { const m = new THREE.Mesh(new THREE.SphereGeometry(o.size || 0.25, 14, 10), new THREE.MeshStandardMaterial({ color: 0x221100, emissive: o.color, emissiveIntensity: 1.8 })); m.position.copy(from); this.scene.add(m); this.shots.push({ obj: m, v: to.clone().sub(from).normalize().multiplyScalar(speed), life: 4, ...o }); }

  /** what the crosshair is on, with gentle aim assist for young players */
  target(maxDist = 60) {
    const from = this.camera.position, dir = this.camera.getWorldDirection(new V()), ahead = 3.5; let best = null, score = 1e9;
    const consider = (e, point, rad, crystal) => {
      const to = point.clone().sub(from), along = to.dot(dir); if (along < ahead - rad || along > maxDist) return; const off = Math.sqrt(Math.max(0, to.lengthSq() - along * along)); if (off > rad + along * this.lv.assist) return;
      const s = Math.max(0, off - rad) * 4 + along * 0.05 - (crystal && off < rad + 0.5 ? 3 : 0); if (s < score) { score = s; best = { e, point, crystal, along }; }
    };
    for (const e of this.enemies) { if (e.vis < 0.3 && e.state !== "bite") continue; consider(e, this.center(e), e.r); if (e.rig.crystals) for (const c of e.rig.crystals) if (c.hp > 0) consider(e, c.obj.getWorldPosition(new V()), 0.45 * e.s, c); }
    return best;
  }

  damage(e, amount, crystal, byDog) {
    if (!this.enemies.includes(e)) return;
    if (crystal) {
      crystal.hp -= amount; amount *= 2;
      if (crystal.hp <= 0) { crystal.obj.visible = false; sfx.crystal(); this.count("crystals"); const at = crystal.obj.getWorldPosition(new V()); this.spark(at, this.P.beast.crystal, 45, 10, 0.18); this.light(at, this.P.beast.crystal, 80); e.state = "dizzy"; e.stateT = e.fly2 ? 5 : 3.5; this.ui.toast(e.fly2 ? "Crystal broken! It's falling!" : "Crystal broken! It's dizzy — shoot!"); }
    } else if (e.boss && !e.young && e.state !== "dizzy") amount *= 0.55;
    if (e.ice >= 1) amount *= 1.3;
    e.hp -= amount; e.flashT = 0.09; if (!byDog) this.ui.hitMarker(!!crystal);
    this.alert(e); if (e.hp <= 0) this.defeat(e);
  }
  alert(e) { if (e.state === "wander") this.wake(e); if (e.calm) { e.calm = false; for (const o of this.enemies) if (o.calm && !o.alpha && flat(o.pos, e.pos) < 11) o.calm = false; } }
  defeat(e) {
    const i = this.enemies.indexOf(e); if (i < 0) return; this.enemies.splice(i, 1); sfx.die(); this.kills++;
    const key = e.boss ? (e.young ? null : this.P.bossKey) : e.kind; if (key && key !== "nest") this.book[key] = (this.book[key] || 0) + 1; if (e.kind === "nest") this.count("nests");
    const c = this.center(e); this.spark(c, this.P.glowA, e.boss ? 110 : 24, e.boss ? 14 : 6, e.boss ? 0.25 : 0.11); this.spark(c, 0xffffff, e.boss ? 50 : 8, e.boss ? 9 : 4); this.light(c, this.P.glowA, e.boss ? 150 : 25); if (e.kind === "nest") sfx.boom(0.6);
    this.scene.remove(e.rig.group); if (e.halo) this.scene.remove(e.halo); e.rig.mat.dispose();
    const near = (w) => new V(e.pos.x + (Math.random() - 0.5) * w, 0, e.pos.z + (Math.random() - 0.5) * w), n = e.alpha ? 8 : e.drops; for (let k = 0; k < n; k++) this.dropCrystal(near(e.boss ? 6 : 2.5), e.boss ? 25 : 10);
    if (e.alpha || e.boss || Math.random() < 0.12) this.dropHeart(near(2));
    if (e.alpha) this.progress("Alpha defeated!"); if (e.kind === "nest" && this.type === "nests") this.progress("Nest destroyed!"); if (this.type === "shadow" && e.kind === "stalker") this.progress("Stalker defeated!");
    if (e.boss) setBattle(false); if (e.boss && this.type !== "endless") { this.finish(true, e.young ? "The young giant is beaten!" : `${this.P.boss} has been defeated!`); }
  }
  progress(msg) { this.need--; sfx.clue(); this.ui.toast(msg); this.dog.sniffing = 0; if (this.need > 0) this.goal(`${this.need} to go. Press C to find the next`); else this.finish(true); }

  hurt(amount, from) {
    const p = this.player; if (p.hurtT > 0 || this.state !== "play") return;
    p.hp -= amount * this.lv.dmg; p.hurtT = 0.75; this.shake = Math.max(this.shake, 0.3); sfx.hurt(); this.ui.hurt();
    if (from) { const a = angleTo(from, p.pos); this.move(p.pos, Math.sin(a) * 0.9, Math.cos(a) * 0.9, 0.4); }
    if (p.hp <= 0) {
      if (!this.revived) { this.revived = true; p.hp = p.max * 0.6; p.hurtT = 3; sfx.revive(); this.ui.toast(`${this.profile.dogName} revived you! One more chance!`); this.dog.pos.set(p.pos.x + 1, 0, p.pos.z + 1); this.dog.petT = 1.5; this.spark(p.pos.clone().setY(p.pos.y + 1), 0xff7a9a, 40, 7, 0.1); this.ring(p.pos, 0xffc0d0, 8); for (const e of this.enemies) if (flat(e.pos, p.pos) < 9 && !e.boss) e.stun = 2.5; }
      else this.finish(false, `You were knocked out. ${this.profile.dogName} dragged you back to the ship!`);
    }
  }
  finish(won, why) { if (this.state !== "play") return; this.state = "ending"; setBattle(false); this.endT = won ? 2.6 : 1.5; this.won = won; this.why = why; for (const h of this.hazards) this.scene.remove(h.g); this.hazards.length = 0; if (this.type === "endless") this.stats.wave = Math.max(0, this.wave - 1); }
  result() {
    const p = this.player, T = this.type, won = this.won, par = this.mission.par;
    const s2 = won && (T === "night" ? this.core.hp >= 50 : p.hp / p.max >= 0.5 && !this.revived);
    const s3 = won && (T === "cells" ? this.timeLeft >= 45 : T === "night" ? this.core.hp >= 80 : T === "safari" ? this.kills === 0 : par ? this.t <= par : !this.revived);
    const n = this.o.legend ? 2 : 1, base = { track: 130, cells: 150, nests: 170, safari: 150, night: 190, rescue: 190, alpha: 210, shadow: 220, horde: 230, hunt: 350, endless: 0 }[T];
    if (won) { if (T === "night") this.count("nights"); this.count("missions"); }
    const bonus = T === "endless" ? this.stats.wave * 35 : won ? Math.round((base + this.pi * 45 + (s2 + s3) * 40) * n) : 0;
    return { won, why: this.why, checks: [won, s2, s3], stars: won + s2 + s3, collected: this.earned, bonus, kills: this.kills, secs: Math.round(this.t), wave: this.stats.wave };
  }

  // ---------- per-frame ----------
  update(dt) {
    this.t += dt; const t = this.t, p = this.player;
    if (this.state === "ending") { this.endT -= dt; if (this.endT <= 0) { this.state = "over"; this.ui.end(this.result()); } }
    const base = this.P.dark || 0;
    if (this.type === "night") this.night = this.timeLeft < 14 ? Math.max(0.3, this.timeLeft / 14) : Math.min(1, this.night + dt * 0.08);
    else if (this.type === "horde" || this.type === "endless") this.night = Math.min(0.95, this.night + dt * 0.006);
    else if (this.night < 0.6) this.night = Math.min(Math.max(0.6, base), this.night + dt * 0.0022);
    this.world.setTime(this.night);
    if (this.world.state.flash === 1) sfx.thunder();
    this.updatePlayer(dt); this.updateDog(dt); this.updatePups(dt); this.updateEnemies(dt); this.updateShots(dt); if (this.state === "play") this.updateMission(dt);
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const c = this.pickups[i]; c.obj.rotation.y += dt * 2; const d = flat(c.obj.position, p.pos), dd = flat(c.obj.position, this.dog.pos);
      if (d < 3.8) c.obj.position.lerp(p.pos.clone().setY(p.pos.y + 1), dt * 7);
      if (d < 1.1 || (dd < 0.8 + this.gear.pup * 0.4 && !c.heal)) { if (c.heal) { p.hp = Math.min(p.max, p.hp + c.heal); sfx.revive(); } else { this.earned += c.value; sfx.click(); } this.scene.remove(c.obj); this.pickups.splice(i, 1); }
    }
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i]; f.life -= dt; if (f.v) { f.v.y -= f.g * dt; f.obj.position.addScaledVector(f.v, dt); f.obj.scale.setScalar(Math.max(0.001, f.shrink * f.life / f.max)); } if (f.grow) f.obj.scale.setScalar(1 + (1 - f.life / f.max) * f.grow); if (f.own) f.obj.material.opacity = Math.max(0, f.life / f.max);
      if (f.life <= 0) { this.scene.remove(f.obj); if (f.own) f.obj.geometry.dispose(); if (!f.shared) f.obj.material.dispose(); this.fx.splice(i, 1); }
    }
    this.flash.intensity *= Math.exp(-dt * 11);
    this.updateCamera(dt); this.world.update(t, dt, p.pos); this.ui.hud(this);
  }

  updatePlayer(dt) {
    const p = this.player, inp = this.input, alive = this.state === "play" || this.won, W = WEAPONS[p.weapon];
    p.camYaw -= inp.lookX * 0.0024 + inp.turn * 2.4 * dt; p.pitch = clamp(p.pitch - inp.lookY * 0.002 + (inp.tilt || 0) * 1.3 * dt, -0.6, 0.85);
    if (p.poison > 0) { p.poison -= dt; if (this.state === "play") p.hp = Math.max(Math.min(p.hp, 5), p.hp - 3 * dt * this.lv.dmg); if (Math.random() < dt * 9) this.spark(p.pos.clone().setY(p.pos.y + 1.2), 0x9dff3a, 1, 1.5, 0.07); }
    p.slow = Math.max(0, p.slow - dt); const deep = this.world.ground(p.pos.x, p.pos.z) < this.world.liquidY - 0.1 && p.pos.y < this.world.liquidY + 0.3, ice = this.P.liquid.kind === "ice", lava = this.P.liquid.kind === "lava";
    if (!deep && !p.air) (p.safe ||= new V()).copy(p.pos);
    if (deep && lava && alive && p.hurtT <= 0) { // ouch: hop back towards the last safe ground
      this.ui.toast("Hot! Stay out of the lava!"); this.hurt(8); this.spark(p.pos.clone().setY(p.pos.y + 0.3), 0xff7a2a, 16, 6, 0.12);
      if (p.safe) { const d = p.safe.clone().sub(p.pos).setY(0), l = d.length() || 1; p.push = d.multiplyScalar(Math.min(l + 1.6, 6) / l / 0.45); p.pushT = 0.45; } p.vel.y = 6; p.air = true;
    }
    if (p.pushT > 0) { p.pushT -= dt; this.move(p.pos, p.push.x * dt, p.push.z * dt, 0.4); }
    let mx = alive ? inp.moveX : 0, mz = alive ? inp.moveZ : 0; const len = Math.hypot(mx, mz), speed = len ? (inp.run ? 8.7 : 5.6) * (p.slow > 0 ? 0.45 : 1) * (deep && !ice ? 0.68 : 1) : 0; if (len) { mx /= len; mz /= len; }
    const s = Math.sin(p.camYaw), c = Math.cos(p.camYaw), wx = s * mz - c * mx, wz = c * mz + s * mx, before = p.pos.clone(); if (!(p.pushT > 0)) this.move(p.pos, wx * speed * dt, wz * speed * dt, 0.4);
    p.speed = before.distanceTo(p.pos) / Math.max(dt, 1e-4); const ground = this.world.height(p.pos.x, p.pos.z), low = this.mod === "lowgrav";
    if (inp.jumpPressed && !p.air && alive) { p.vel.y = low ? 8 : 6.8; p.air = true; }
    if (inp.jump && p.air && p.fuel > 0 && p.vel.y < 3 && alive) { p.vel.y += 30 * dt; p.fuel -= dt / (0.9 + this.gear.jet * 0.4); if (Math.random() < 0.4) { sfx.jet(); this.spark(p.pos.clone().setY(p.pos.y + 0.9), 0x6fe0ff, 2, 2, 0.07); } }
    p.vel.y -= (low ? 7 : 17) * dt; p.pos.y += p.vel.y * dt;
    if (p.pos.y <= ground || (!p.air && p.pos.y - ground < 0.5)) { if (p.air) sfx.step(); p.pos.y = ground; p.vel.y = 0; p.air = false; p.fuel = Math.min(1, p.fuel + dt * (0.5 + this.gear.jet * 0.1)); } else if (!p.air) p.air = true;
    if (!p.air && p.speed > 1 && (p.stepT -= dt * p.speed) < 0) { p.stepT = 2.2; deep && !ice ? sfx.splash() : sfx.step(); }
    p.cool -= dt; p.stunCool -= dt; p.hurtT -= dt; p.recoil = Math.max(0, p.recoil - dt * 6); p.heat = Math.max(0, p.heat - dt * (p.hot ? 0.6 : p.cool < -0.15 ? 0.5 : 0.1)); if (p.hot && p.heat < 0.05) p.hot = false;
    const aiming = inp.fire || inp.stun || p.cool > -0.6; p.yaw = turn(p.yaw, aiming || !len ? p.camYaw : Math.atan2(wx, wz), dt * 14); p.rig.group.rotation.y = p.yaw;
    animHunter(p.rig, this.t, dt, p.speed, p.air, aiming ? p.pitch : -0.25, p.recoil);
    const gy = p.rig.gogglesY - (this.goggles ? 0.103 : 0); p.rig.goggles.position.y += (gy - p.rig.goggles.position.y) * Math.min(1, dt * 12);
    p.rig.group.visible = !(p.hurtT > 0 && this.revived && Math.sin(this.t * 30) > 0.6 && p.hurtT > 0.8);
    if (inp.gogglesPressed) { this.goggles = !this.goggles; sfx.goggles(this.goggles); }
    if (inp.weapon !== undefined && inp.weapon >= 0) this.swap(inp.weapon); if (inp.cycle) this.swap(this.owned[(this.owned.indexOf(p.weapon) + inp.cycle + this.owned.length) % this.owned.length]);
    if (alive && inp.fire && p.cool <= 0 && !p.hot) this.shoot(W); if (alive && inp.stunPressed && p.stunCool <= 0) this.stunShot(); if (alive && inp.bombPressed) this.throwBomb();
    if (inp.sniffPressed) this.sniff();
    if (inp.actPressed && flat(p.pos, this.dog.pos) < 3) { p.poison = 0; this.dog.petT = 2.2; this.count("pets"); sfx.yip(); this.ui.toast(`${this.profile.dogName} loves you ❤️`); this.spark(this.dog.pos.clone().setY(this.dog.pos.y + 1.3), 0xff5a8a, 9, 2.5, 0.08); if (p.hp < p.max && !(this.petHeal > this.t)) { p.hp = Math.min(p.max, p.hp + 25); this.petHeal = this.t + 20; } }
    this.torch.position.set(p.pos.x + Math.sin(p.yaw) * 1.6, p.pos.y + 2.3, p.pos.z + Math.cos(p.yaw) * 1.6); this.torch.intensity = this.night * 9;
  }
  swap(i) { const p = this.player; if (i === p.weapon) return; if (!this.owned.includes(i)) { this.ui.toast(`${WEAPONS[i].name}: buy it in the armoury`); return; } p.weapon = i; p.rig.setWeapon(i); p.cool = 0.25; p.heat = 0; p.hot = false; this.profile.weapon = i; sfx.swap(); }
  aimAt() { const p = this.player; p.yaw = p.camYaw; p.rig.group.rotation.y = p.yaw; p.rig.group.updateMatrixWorld(true); const hit = this.target(), dir = this.camera.getWorldDirection(new V()); return { hit, dir, from: p.rig.muzzle.getWorldPosition(new V()), to: hit ? hit.point.clone() : this.camera.position.clone().addScaledVector(dir, 48) }; }
  shoot(W) {
    const p = this.player, { hit, dir, from, to } = this.aimAt(), k = 1 + this.gear.rifle * 0.22, near = hit && hit.point.distanceTo(p.pos) < (W.range || 60) + hit.e.r; p.recoil = 1; p.cool = W.cd; p.heat += W.heat; if (p.heat >= 1) { p.hot = true; p.heat = 1; sfx.overheat(); this.ui.toast("Weapon too hot! Let it cool down"); }
    if (W.id === "pulse") { sfx.shoot(); this.bolt(from, to, 0x6ff6ff); this.light(from, 0x6ff6ff, 14); if (hit) { this.spark(to, hit.crystal ? this.P.beast.crystal : 0xffffff, 6, 5, 0.07); sfx.hit(); this.damage(hit.e, W.dmg * k, hit.crystal); } }
    else if (W.id === "scatter") {
      sfx.scatter(); this.shake = Math.max(this.shake, 0.12); this.light(from, 0xffb03a, 40); const right = new V(-dir.z, 0, dir.x).normalize(), end = near ? to : from.clone().addScaledVector(dir, 14); for (let i = 0; i < 7; i++) this.bolt(from, end.clone().addScaledVector(right, (Math.random() - 0.5) * 3).add(new V(0, (Math.random() - 0.5) * 1.6, 0)), 0xffc46a, 0.03);
      for (const e of [...this.enemies]) { const v = this.center(e).sub(p.pos.clone().setY(p.pos.y + 1.2)), d = v.length(); if (d < W.range + e.r && v.normalize().dot(dir) > (d < 4 ? 0.6 : 0.9)) { this.spark(this.center(e), 0xffd08a, 6, 6, 0.08); this.damage(e, W.dmg * k * clamp(1.25 - d / (W.range + 3), 0.3, 1), hit && hit.e === e && near ? hit.crystal : null); } }
    } else if (W.id === "frost") { sfx.frost(); const end = near ? to : from.clone().addScaledVector(dir, 26); this.bolt(from, end, 0xbfeaff, 0.06, 0.13); this.spark(end, 0xdff6ff, 4, 3, 0.09); if (near) { const e = hit.e; this.damage(e, W.dmg * k, hit.crystal); e.slow = 1.5; e.ice += e.boss ? 0.012 : e.alpha ? 0.03 : 0.09; if (e.ice >= 1 && !e.frozen) { e.frozen = true; e.stun = e.boss ? 2 : 4; sfx.freeze(); this.ui.toast("Frozen!"); } } }
    else if (W.id === "rocket") { sfx.rocket(); this.light(from, 0xff8a3a, 50); this.shot(from, to, 30, { color: 0xff7a2a, size: 0.17, mine: true, dmg: W.dmg * k, r: 5 }); }
    else { sfx.star(); this.bolt(from, to, 0xff8af4, 0.07, 0.07); this.bolt(from, to, 0xffffff, 0.03, 0.07); this.light(to, 0xff6af0, 16); this.spark(to, 0xffc0fa, 3, 5, 0.07); if (hit) this.damage(hit.e, W.dmg * k, hit.crystal); }
  }
  stunShot() { const p = this.player, { hit, from, to } = this.aimAt(); p.recoil = 1; p.cool = Math.max(p.cool, 0.35); p.stunCool = 6 - this.gear.stun * 0.6; sfx.stun(); this.bolt(from, to, 0xfff05a, 0.09, 0.2); this.spark(to, 0xfff05a, 22, 8); this.light(to, 0xfff05a, 50); if (hit) { const e = hit.e; e.stun = Math.max(e.stun, (e.boss ? 1.4 : e.alpha ? 2 : 3) + this.gear.stun * 0.4); if (["charge", "windup", "rear", "aim"].includes(e.state)) { e.state = "chase"; e.stateT = 2; } this.damage(e, 10); } }
  throwBomb() { const p = this.player; if (p.bombs <= 0) { this.ui.toast("No grenades left"); return; } p.bombs--; const { from, dir } = this.aimAt(); sfx.swoosh(0.6); this.shot(from, from.clone().add(dir).add(new V(0, 0.35, 0)), 17, { color: 0x7affc0, size: 0.15, mine: true, dmg: 170 * (1 + this.gear.rifle * 0.15), r: 7, g: 13 }); }

  updateShots(dt) {
    const p = this.player, body = p.pos.clone().setY(p.pos.y + 1);
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i], o = s.obj.position; s.life -= dt; if (s.g) s.v.y -= s.g * dt; o.addScaledVector(s.v, dt); let hit = s.life <= 0; if (Math.random() < 0.5) this.spark(o, s.color, 1, 1, 0.07);
      if (o.y < this.world.height(o.x, o.z) + 0.1) hit = true;
      if (s.mine) { for (const e of this.enemies) if (this.center(e).distanceTo(o) < e.r + 0.35) hit = true; if (hit) this.explode(o.clone(), s.r, s.dmg, s.color); }
      else if (o.distanceTo(body) < (s.size || 0.25) + 0.62) { this.hurt(s.dmg, o); if (s.slow) { p.slow = s.slow; this.ui.toast("Sticky! Keep moving"); } hit = true; }
      else if (this.core && flat(o, this.core.pos) < 1) { this.core.hp -= s.dmg * 0.2; hit = true; }
      if (hit) { if (!s.mine) this.spark(o, s.color, 8, 4, 0.1); this.scene.remove(s.obj); s.obj.geometry.dispose(); s.obj.material.dispose(); this.shots.splice(i, 1); }
    }
    for (let i = this.hazards.length - 1; i >= 0; i--) { const h = this.hazards[i]; h.t -= dt; h.fill.scale.setScalar(Math.max(0.01, 1 - h.t / h.max)); if (h.t <= 0) { this.scene.remove(h.g); this.hazards.splice(i, 1); this.explode(h.pos.clone(), h.r, h.dmg, h.color, true); h.done?.(); } }
  }

  objective() {
    const T = this.type, p = this.player.pos, closest = (l) => l.sort((a, b) => flat(a.pos, p) - flat(b.pos, p))[0]?.pos || null;
    if (T === "track") return this.clues.find((c) => !c.done)?.pos || this.enemies.find((e) => e.boss)?.pos || null;
    if (T === "cells") return closest(this.items.filter((c) => !c.done)); if (T === "nests") return closest(this.enemies.filter((e) => e.kind === "nest")); if (T === "alpha") return closest(this.enemies.filter((e) => e.alpha));
    if (T === "shadow") return closest(this.enemies.filter((e) => e.kind === "stalker")); if (T === "safari") return closest(this.enemies.filter((e) => !e.scanned && !e.fly));
    if (T === "rescue") { if (this.pups.some((u) => u.free && !u.safe) && !this.pups.some((u) => !u.free)) return new V(0, 0, 0); return closest(this.pups.filter((u) => !u.free)); }
    if (T === "hunt") return this.boss?.pos || null; return this.nearest(this.core ? this.core.pos : p, 90)?.pos || null;
  }
  nearest(pos, max, f) { let best = null, d = max; for (const e of this.enemies) { if (f && !f(e)) continue; const k = flat(e.pos, pos); if (k < d) { d = k; best = e; } } return best; }
  sniff() { const d = this.dog; if (!this.objective()) { sfx.whine(); this.ui.toast(`${this.profile.dogName} can't smell anything yet`); return; } d.sniffing = 10; sfx.yip(); this.ui.toast(`${this.profile.dogName} is sniffing… follow!`); }

  updateDog(dt) {
    const d = this.dog, p = this.player; let goal = null, speed = 0, mood = "happy", face = null; const foe = this.type === "safari" && this.kills === 0 ? this.nearest(p.pos, 9, (e) => !e.calm) : this.nearest(p.pos, 14, (e) => !e.calm && !(e.rig.airborne > 0.5) && !(e.fly && e.pos.y - p.pos.y > 2));
    d.petT -= dt; d.barkT -= dt; d.biteT -= dt; const obj = d.sniffing > 0 ? this.objective() : null;
    if (d.petT > 0) { mood = "sit"; face = p.pos; }
    else if (obj && flat(d.pos, obj) > 3.5) { d.sniffing -= dt; mood = "sniff"; if (flat(d.pos, p.pos) > 9) { mood = "bark"; face = p.pos; if (d.barkT <= 0) { sfx.bark(0.6); d.barkT = 1.6; } d.sniffing += dt; } else { goal = obj; speed = 7; } }
    else if (foe && flat(d.pos, p.pos) < 18) {
      const reach = foe.r + 0.7; face = foe.pos; mood = "bark"; if (flat(d.pos, foe.pos) > reach) { goal = foe.pos; speed = 8.4; mood = "happy"; face = null; }
      else if (d.biteT <= 0) { d.biteT = 1.3; this.count("bites"); sfx.growl(0.4); this.spark(this.center(foe), 0xffffff, 5, 4, 0.06); if (!foe.boss && !foe.alpha && foe.kind !== "nest") foe.stun = Math.max(foe.stun, 0.6); this.damage(foe, 8 + this.gear.pup * 6, null, true); }
      if (d.barkT <= 0) { sfx.bark(0.7); d.barkT = 2.5; }
    } else { const spot = new V(p.pos.x - Math.sin(p.yaw) * 1.2 - Math.cos(p.yaw) * 1.5, 0, p.pos.z - Math.cos(p.yaw) * 1.2 + Math.sin(p.yaw) * 1.5), k = flat(d.pos, spot); if (k > 0.7) { goal = spot; speed = Math.min(10.5, k * 2.6); } else if (p.speed < 0.5) { mood = "sit"; face = p.pos; } }
    if (flat(d.pos, p.pos) > 30) d.pos.set(p.pos.x + 1.5, 0, p.pos.z);
    if (goal && speed > 0.3) { d.yaw = turn(d.yaw, this.steer(d, d.pos, goal), dt * 9); this.move(d.pos, Math.sin(d.yaw) * speed * dt, Math.cos(d.yaw) * speed * dt, 0.3); } else { speed = 0; if (face) d.yaw = turn(d.yaw, angleTo(d.pos, face), dt * 6); }
    d.pos.y = this.world.height(d.pos.x, d.pos.z); d.rig.group.rotation.y = d.yaw; d.mood = mood; animDog(d.rig, this.t, speed, mood);
  }
  updatePups(dt) {
    const p = this.player; let line = 0;
    for (const u of this.pups) {
      if (!u.free) {
        if (flat(p.pos, u.pos) < 2.8 && this.state === "play") { u.open += dt / 1.8; this.ui.scan(u.open, "Opening cage…"); if (u.open >= 1) { u.free = true; this.scene.remove(u.cage); this.ui.scan(0); sfx.yip(); this.count("pups"); this.dog.sniffing = 0; const left = this.pups.filter((x) => !x.free).length; this.goal(left ? `${left} cage${left > 1 ? "s" : ""} left. Or bring the pups to the ship first` : "All free! Lead the pups back to the ship (C shows the way)"); } } else if (u.open > 0) { u.open = Math.max(0, u.open - dt); this.ui.scan(u.open, "Opening cage…"); }
        animDog(u.rig, this.t + u.i, 0, "sit"); continue;
      }
      let speed = 0; if (!u.safe) { line++; const back = 1.6 + line * 0.9, spot = new V(p.pos.x - Math.sin(p.yaw) * back, 0, p.pos.z - Math.cos(p.yaw) * back), k = flat(u.pos, spot); if (k > 0.6) { speed = Math.min(9.5, k * 2.5); u.yaw = turn(u.yaw, angleTo(u.pos, spot), dt * 8); this.move(u.pos, Math.sin(u.yaw) * speed * dt, Math.cos(u.yaw) * speed * dt, 0.2); } if (k > 25) u.pos.set(spot.x, 0, spot.z);
        if (Math.hypot(u.pos.x, u.pos.z) < 9 && Math.hypot(p.pos.x, p.pos.z) < 11) { u.safe = true; sfx.clue(); this.need--; this.ui.toast("A pup is safe at the ship!"); if (this.need <= 0) this.finish(true, "All the pups are home!"); } }
      else { const spot = new V(-3 + u.i * 1.1, 0, -1.5), k = flat(u.pos, spot); if (k > 0.5) { speed = 4; u.yaw = turn(u.yaw, angleTo(u.pos, spot), dt * 8); this.move(u.pos, Math.sin(u.yaw) * speed * dt, Math.cos(u.yaw) * speed * dt, 0.2); } }
      u.pos.y = this.world.height(u.pos.x, u.pos.z); u.rig.group.rotation.y = u.yaw; animDog(u.rig, this.t + u.i, speed, speed ? "happy" : "sit");
    }
  }

  updateEnemies(dt0) {
    const p = this.player;
    for (const e of [...this.enemies]) {
      e.slow = Math.max(0, e.slow - dt0); const dt = e.slow > 0 ? dt0 * 0.5 : dt0; if (e.slow <= 0) e.ice = Math.max(0, e.ice - dt0 * 0.3); if (e.stun <= 0) { if (e.frozen) e.ice = 0; e.frozen = false; }
      e.cool -= dt; e.stateT -= dt; e.flashT = Math.max(0, (e.flashT || 0) - dt0);
      const core = !!this.core && flat(e.pos, p.pos) > 9, tgt = core ? this.core.pos : p.pos, dist = flat(e.pos, tgt), reach = e.r + (core ? 1 : 0.8); let speed = 0, mode = "idle", alt = 0;
      if (e.kind === "nest") { e.rig.animate(this.t); if (e.cool <= 0 && dist < 28 && this.enemies.length < 13) { e.cool = 7.5; const n = this.spawn(this.P.kinds[0], new V(e.pos.x + 1.8, 0, e.pos.z)); this.spark(this.center(n), this.P.glowA, 14, 5); sfx.chirp(0.7); } }
      else if (e.stun > 0) { e.stun -= dt0; mode = "dizzy"; if (e.frozen) { if (Math.random() < dt0 * 6) this.spark(this.center(e), 0xdff6ff, 2, 2, 0.08); } else if (Math.random() < dt0 * 8) this.spark(this.center(e).add(new V(0, e.r * 0.8, 0)), 0xfff05a, 2, 2, 0.06); }
      else if (e.fly) {
        const calm = e.calm && dist > 10, goal = calm ? e.home.clone() : new V(tgt.x, tgt.y + 1.3, tgt.z), dive = !calm && Math.sin(this.t * 0.7 + e.seed * 3) > 0.2 && e.cool <= 0; if (!dive) goal.add(new V(Math.cos(this.t * 1.4 + e.seed) * 6, 3, Math.sin(this.t * 1.4 + e.seed) * 6)); if (!calm) e.calm = false;
        const dir = goal.sub(e.pos), l = dir.length(); e.pos.addScaledVector(dir.normalize(), Math.min(l, e.speed * (dive ? 1.6 : 1) * dt)); e.yaw = turn(e.yaw, Math.atan2(dir.x, dir.z), dt * 6); if (e.pos.distanceTo(new V(tgt.x, tgt.y + 1.2, tgt.z)) < 1.2) { this.bite(e, core); e.cool = 2.5; sfx.screech(); }
      } else if (e.boss) ({ speed, mode, alt = 0 } = this.bossBrain(e, dt));
      else ({ speed, mode } = this.smallBrain(e, dt, tgt, dist, reach, core));
      if (e.kind === "nest") { /* stays put */ }
      else if (!e.fly) {
        if (speed) this.move(e.pos, Math.sin(e.yaw) * speed * dt, Math.cos(e.yaw) * speed * dt, e.r * 0.6);
        if (e.fly2) { const want = e.stun > 0 || e.state === "dizzy" || e.state === "wander" ? 0 : alt; e.alt += clamp(want - e.alt, -9 * dt0, 6 * dt0); e.rig.airborne = clamp(e.alt / 2, 0, 1); }
        if (e.leap) { e.leap.t += dt; const k = clamp(e.leap.t / e.leap.dur, 0, 1); e.pos.x = e.leap.a.x + (e.leap.b.x - e.leap.a.x) * k; e.pos.z = e.leap.a.z + (e.leap.b.z - e.leap.a.z) * k; e.hop = Math.sin(k * Math.PI) * e.leap.h; mode = "leap"; if (k >= 1) { e.leap = null; e.hop = 0; } }
        e.pos.y = this.world.height(e.pos.x, e.pos.z) + (e.alt || 0) + (e.hop || 0);
      } else e.pos.y = Math.max(e.pos.y, this.world.height(e.pos.x, e.pos.z) + 0.7);
      for (const o of this.enemies) if (o !== e && !o.boss && !e.boss && e.kind !== "nest") { const k = flat(e.pos, o.pos), m = (e.r + o.r) * 0.9; if (k < m && k > 0.01) { e.pos.x += (e.pos.x - o.pos.x) / k * dt0 * 2; e.pos.z += (e.pos.z - o.pos.z) / k * dt0 * 2; } }
      if (e.kind !== "nest") { e.rig.group.rotation.y = e.yaw; if (!e.frozen) e.rig.animate(this.t + e.seed, dt, speed, mode); }
      if (e.halo) { e.halo.position.copy(this.center(e)); e.halo.position.y += e.r + 0.9 + Math.sin(this.t * 3) * 0.08; }
      if (e.kind === "stalker") { const want = this.goggles || e.stun > 0 || e.flashT > 0 || mode === "bite" ? 1 : 0.13; e.vis += (want - e.vis) * Math.min(1, dt0 * 6); const op = e.vis; if (e.vm !== op) { e.vm = op; e.rig.mat.opacity = op; e.rig.mesh.castShadow = op > 0.5; e.rig.parts ||= (() => { const l = []; e.rig.mesh.traverse((o) => { if (o.isMesh && o !== e.rig.mesh) l.push(o); }); return l; })(); e.rig.parts.forEach((o) => (o.visible = op > 0.35)); } }
    }
  }
  smallBrain(e, dt, tgt, dist, reach, core) {
    let speed = 0, mode = "idle"; const safari = this.type === "safari", wake = safari ? 6 : e.alpha ? 17 : e.kind === "stalker" ? 16 : 20;
    if (e.calm) {
      if (dist < wake && this.state === "play") { this.alert(e); if (e.alpha) sfx.roar(0.6); else sfx.chirp(0.8); }
      else { if (e.stateT <= 0) { e.stateT = 2 + this.R() * 4; e.walk = this.R() < 0.6; e.dir = this.R() * 6.3; } if (flat(e.pos, e.home) > 8) e.dir = angleTo(e.pos, e.home); e.yaw = turn(e.yaw, e.dir || 0, dt * 2); return { speed: e.walk ? 0.9 : 0, mode }; }
    }
    const face = (k) => (e.yaw = turn(e.yaw, angleTo(e.pos, tgt), dt * k)), bite = () => { mode = "bite"; if (e.cool <= 0) { this.bite(e, core); e.cool = 1.5; } };
    if (Math.random() < dt * 0.2) sfx.chirp(clamp(1 - dist / 30, 0, 1));
    if (e.kind === "stalker" && !this.goggles && dist < 13 && !(this.hintT > this.t)) { this.hintT = this.t + 14; this.ui.toast("Something invisible is close! Goggles on: G"); sfx.growl(0.5); }
    if (e.kind === "spitter") {
      face(5); if (e.state === "aim") { mode = "spit"; if (e.stateT <= 0) { const from = this.center(e).add(new V(0, 0.3, 0)), to = new V(tgt.x, tgt.y + 1.0 + dist * 0.09, tgt.z); this.shot(from, to, 13, { color: this.P.small.accent, dmg: e.dmg, size: 0.2 * e.s, g: 3.2 }); sfx.spit(clamp(1.2 - dist / 30, 0.1, 1)); e.state = "chase"; e.cool = 2.4; } }
      else if (dist > 15) speed = e.speed * 1.3; else if (dist < 5) { speed = -e.speed * 0.8; } if (e.state !== "aim" && dist < 18 && e.cool <= 0) { e.state = "aim"; e.stateT = 0.6; }
    } else if (e.kind === "hyena") { // circle, laugh, then rush in one at a time
      if (e.state === "dash") { speed = 10.5; face(7); if (dist < reach + 0.2) { bite(); e.state = "chase"; e.cool = 2 + this.R() * 1.6; } else if (e.stateT <= 0) { e.state = "chase"; e.cool = 1.5; } }
      else { const side = e.seed > 5 ? 1 : -1; e.yaw = turn(e.yaw, angleTo(e.pos, tgt) + side * clamp(1.9 - dist * 0.16, 0, 1.75), dt * 6); speed = e.speed * (dist < 8 ? 0.8 : 1.1); if (dist < 11 && e.cool <= 0 && !this.enemies.some((o) => o !== e && o.kind === "hyena" && o.state === "dash" && !o.alpha)) { e.state = "dash"; e.stateT = 1.3; } if (Math.random() < dt * 0.16) sfx.laugh(clamp(1.1 - dist / 30, 0, 1)); }
    } else if (e.kind === "snake" || e.kind === "scorpion") { // warn, then a quick poisonous strike
      const snake = e.kind === "snake", near = (snake ? 4.6 : 2.6) + e.r;
      if (e.state === "windup") { mode = "windup"; face(4); if (e.stateT <= 0) { e.state = "strike"; e.stateT = snake ? 0.42 : 0.3; e.hitDone = false; sfx.swoosh(0.5); } }
      else if (e.state === "strike") { mode = "charge"; speed = snake && dist > reach * 0.8 ? 12 : 0; if (!e.hitDone && dist < reach + (snake ? 0.25 : 1.5) && this.player.pos.y - e.pos.y < 1.3) { e.hitDone = true; const p = this.player; if (!core && p.hurtT <= 0) { p.poison = KINDS[e.kind].poison; this.ui.toast(`Poisoned! Pet ${this.profile.dogName} (V) to cure it`); } this.bite(e, core); } if (e.stateT <= 0) { e.state = "chase"; e.cool = snake ? 1.9 : 2.3; } }
      else { e.yaw = turn(e.yaw, angleTo(e.pos, tgt) + (snake ? Math.sin(this.t * 2.6 + e.seed) * 0.55 * Math.min(1, dist / 6) : 0), dt * 5); if (dist > (e.cool <= 0 ? near * 0.85 : near)) speed = e.speed; else if (e.cool <= 0) { e.state = "windup"; e.stateT = snake ? 0.55 : 0.75; snake ? sfx.snake() : sfx.rattle(); } else if (snake) speed = -1.6; }
    } else if (e.kind === "croc") {
      if (e.state === "windup") { mode = "windup"; face(3); if (e.stateT <= 0) { e.state = "charge"; e.stateT = 0.8; e.hitDone = false; sfx.growl(); } }
      else if (e.state === "charge") { mode = "charge"; speed = 11.5; if (!e.hitDone && dist < reach + 0.7 && this.player.pos.y - e.pos.y < 1.2) { this.bite(e, core); e.hitDone = true; } if (e.stateT <= 0) { e.state = "chase"; e.cool = 2.6; } }
      else { face(1.8); if (dist > reach + 0.6) speed = e.speed; else if (e.cool <= 0) { e.state = "windup"; e.stateT = 0.5; } if (e.cool <= 0 && dist < 8.5) { e.state = "windup"; e.stateT = 0.7; sfx.growl(0.5); } }
    } else if (e.kind === "rammer") {
      if (e.state === "windup") { mode = "windup"; face(4); if (e.stateT <= 0) { e.state = "charge"; e.stateT = 1.25; e.hitDone = false; sfx.growl(0.8); } }
      else if (e.state === "charge") { mode = "charge"; speed = 12; if (Math.random() < 0.4) this.spark(e.pos.clone().setY(e.pos.y + 0.2), this.P.ground[1], 2, 3, 0.1); if (!e.hitDone && dist < reach + 0.3 && this.player.pos.y - e.pos.y < 1.4) { this.bite(e, core); e.hitDone = true; } if (e.stateT <= 0) { e.state = "chase"; e.stateT = 2.4; } }
      else { face(3); if (dist > reach) speed = e.speed; else bite(); if (e.stateT <= 0 && dist > 5 && dist < 18) { e.state = "windup"; e.stateT = 0.85; } }
    } else {
      e.yaw = turn(e.yaw, angleTo(e.pos, tgt) + Math.sin(this.t * 2 + e.seed) * 0.5 * Math.min(1, dist / 8), dt * 6); if (dist > reach) speed = e.speed; else bite();
      if ((e.kind === "crawler" || e.kind === "stalker") && !e.leap && dist > 3.5 && dist < 7.5 && e.cool <= 0) { const b = e.pos.clone().lerp(tgt, 0.85); e.leap = { t: 0, dur: 0.55, h: 1.6, a: e.pos.clone(), b }; e.cool = 1.2; sfx.swoosh(0.5); }
    }
    return { speed, mode };
  }
  bite(e, core) { if (core) { this.core.hp -= e.dmg * 0.19 * this.lv.dmg; this.spark(this.core.pos.clone().setY(this.core.pos.y + 1.2), 0x4ad8ff, 6, 4); sfx.hit(); if (this.core.hp <= 0) this.finish(false, "The power core was destroyed. Stay close to it next time!"); } else this.hurt(e.dmg, e.pos); }

  wake(e) { e.state = "roar"; e.stateT = 1.8; sfx.roar(); this.shake = 0.4; setBattle(true); this.goal(e.young ? `A young ${this.P.boss}! Dodge the red circles and keep shooting` : `${this.P.boss}! Break the glowing crystals. Jump over ground shakes!`); }
  bossBrain(e, dt) {
    const p = this.player, dist = flat(e.pos, p.pos), angry = e.hp < e.max * 0.5, A = e.D.attacks, C = this.P.beast.crystal; let speed = 0, mode = "idle", alt = e.fly2 && e.airT > 0 ? 6.5 : 0;
    const face = (k) => (e.yaw = turn(e.yaw, angleTo(e.pos, p.pos), dt * k)), rest = (t) => { e.state = "rest"; e.stateT = t; };
    if (e.fly2 && !["dizzy", "wander", "roar"].includes(e.state)) { e.airT -= dt; if (e.airT < -7) e.airT = angry ? 17 : 13; }
    switch (e.state) {
      case "wander": e.yaw += Math.sin(this.t * 0.3 + e.seed) * dt * 0.6; speed = 1.2; if (flat(e.pos, e.home) > 10) e.yaw = turn(e.yaw, angleTo(e.pos, e.home), dt * 2); if (dist < (e.young ? 17 : 24)) this.wake(e); break;
      case "roar": mode = "roar"; face(3); setBattle(true); if (e.stateT <= 0) { e.state = "chase"; e.stateT = 1.2; e.airT = 12; } break;
      case "chase":
        if (alt) { const a = angleTo(p.pos, e.pos) + dt * 0.5, g = new V(p.pos.x + Math.sin(a + 0.5) * 13, 0, p.pos.z + Math.cos(a + 0.5) * 13); e.pos.x += clamp(g.x - e.pos.x, -7 * dt, 7 * dt); e.pos.z += clamp(g.z - e.pos.z, -7 * dt, 7 * dt); face(4); }
        else { face(2.6); speed = e.speed * (angry ? 1.3 : 1); if (dist < e.r + 1.5) { speed = 0; mode = "bite"; if (e.cool <= 0) { this.hurt(e.dmg * 0.7, e.pos); sfx.growl(); e.cool = 1.7; } } }
        if (e.stateT <= 0) {
          let a = A[e.n++ % A.length]; if (a === "charge" && dist < 7) a = A.includes("stomp") ? "stomp" : "charge"; if (a === "stomp" && (dist > 11 || e.young)) a = "charge"; if (a === "swoop" && !alt) a = "fire"; if (a === "summon" && (e.young || this.enemies.length > 5)) a = "web"; e.act = a;
          if (a === "charge") { e.state = "windup"; e.stateT = 1.1; this.ui.toast("It's going to charge — run sideways!"); } else if (a === "stomp") { e.state = "rear"; e.stateT = 1.1; this.ui.toast("Ground shake coming — JUMP!"); }
          else if (a === "pounce") { e.state = "crouch"; e.stateT = 0.5; } else if (a === "swoop") { e.state = "aim"; e.stateT = 0.8; this.ui.toast("It's diving — run sideways!"); } else { e.state = "cast"; e.stateT = 0.75; e.castN = { fire: angry ? 3 : 2, shards: angry ? 3 : 2, web: 3, bombs: 1, summon: 1 }[a]; } sfx.growl();
        } break;
      case "windup": mode = "windup"; face(5); if (e.stateT <= 0) { e.state = "charge"; e.stateT = 1.4; sfx.roar(0.6); e.hitDone = false; } break;
      case "charge": mode = "charge"; speed = 13 * this.P.bossSpeed; if (Math.random() < 0.6) this.spark(e.pos.clone().setY(e.pos.y + 0.3), this.P.ground[1], 3, 4, 0.14); if (!e.hitDone && dist < e.r + 0.9 && p.pos.y - e.pos.y < 2) { this.hurt(e.dmg, e.pos); e.hitDone = true; } if (e.stateT <= 0) rest(1.5); break;
      case "rear": mode = "rear"; face(2); if (e.stateT <= 0) { sfx.stomp(); this.shake = 0.7; this.ring(e.pos, C, 12, 0.7); if (dist < 12 && p.pos.y - this.world.height(p.pos.x, p.pos.z) < 0.6) this.hurt(e.dmg * 0.9, e.pos); if (angry && this.enemies.length < 4) for (let i = 0; i < 2; i++) this.spawn(this.P.kinds[0], e.pos.clone().add(new V(i ? 5 : -5, 0, 3))); rest(1.3); } break;
      case "crouch": mode = "windup"; face(6); if (e.stateT <= 0) { const b = p.pos.clone(); e.leap = { t: 0, dur: 0.95, h: 6, a: e.pos.clone(), b }; sfx.roar(0.6); sfx.swoosh(); this.hazard(b, e.young ? 3.2 : 4.6, 0.95, e.dmg, C); e.state = "leaping"; e.stateT = 1.05; } break;
      case "leaping": mode = "leap"; if (e.stateT <= 0) rest(1.2); break;
      case "aim": mode = "roar"; face(6); alt = 5; if (e.stateT <= 0) { const v = p.pos.clone().sub(e.pos).setY(0).normalize(); e.yaw = Math.atan2(v.x, v.z); e.state = "swoop"; e.stateT = 1.6; e.hitDone = false; sfx.roar(0.7); sfx.swoosh(); } break;
      case "swoop": mode = "swoop"; alt = 0.4; speed = 18; if (!e.hitDone && dist < e.r + 1 && Math.abs(e.pos.y - p.pos.y) < 2.2) { this.hurt(e.dmg, e.pos); e.hitDone = true; } if (e.stateT <= 0) { e.state = "chase"; e.stateT = 2.4; } break;
      case "cast": mode = "spit"; face(5); if (e.stateT <= 0) { e.castN--; e.stateT = 0.55; this.cast(e, e.act, angry); if (e.castN <= 0) { e.state = "chase"; e.stateT = angry ? 1.6 : 2.6; } } break;
      case "rest": if (e.stateT <= 0) { e.state = "chase"; e.stateT = angry ? 1.5 : 2.6; } break;
      case "dizzy": mode = "dizzy"; alt = 0; if (e.stateT <= 0) { e.state = "chase"; e.stateT = 2; if (e.fly2) e.airT = 12; } break;
    }
    return { speed, mode, alt };
  }
  cast(e, a, angry) {
    const p = this.player, f = new V(Math.sin(e.yaw), 0, Math.cos(e.yaw)), from = e.pos.clone().addScaledVector(f, e.r * 1.2).setY(e.pos.y + e.h * 1.25), aim = p.pos.clone().setY(p.pos.y + 1), C = this.P.beast.crystal, d = e.dmg;
    if (a === "fire") { const n = e.young ? 1 : 2; for (let i = -n; i <= n; i++) this.shot(from, from.clone().add(aim.clone().sub(from).applyAxisAngle(new V(0, 1, 0), i * 0.2)), 14, { color: this.pi === 1 ? 0xff6a1a : C, dmg: d * 0.65, size: 0.32 }); sfx.fire(); }
    else if (a === "shards") { const n = e.young ? 7 : 13, off = Math.random(); for (let i = 0; i < n; i++) { const k = (i + off) / n * 6.283; this.shot(e.pos.clone().setY(e.pos.y + 1), e.pos.clone().add(new V(Math.sin(k), 0, Math.cos(k))).setY(e.pos.y + 1), 10, { color: 0x8fe0ff, dmg: d * 0.6, size: 0.27 }); } sfx.freeze(); }
    else if (a === "web") { const lead = aim.clone().addScaledVector(new V(Math.sin(p.camYaw), 0, Math.cos(p.camYaw)), (Math.random() - 0.5) * 3); this.shot(from, lead, 15, { color: 0xe8ffd0, dmg: d * 0.4, size: 0.38, slow: 2.2 }); sfx.spit(); }
    else if (a === "summon") { for (let i = 0; i < 3; i++) this.spawn("crawler", e.pos.clone().add(new V(Math.cos(i * 2.1) * 4, 0, Math.sin(i * 2.1) * 4))); this.ui.toast("It called its young!"); sfx.screech(); }
    else if (a === "bombs") { const n = angry ? 7 : 5; for (let i = 0; i < n; i++) { const k = i * 2.4, r = i ? 2.5 + i * 1.1 : 0; this.hazard(new V(p.pos.x + Math.cos(k) * r, 0, p.pos.z + Math.sin(k) * r), 2.8, 1.25 + i * 0.16, d * 0.8, C); } this.ui.toast("Get out of the red circles!"); sfx.fire(); }
  }

  updateMission(dt) {
    const p = this.player, T = this.type;
    if (this.mod === "meteors" && (this.modT -= dt) < 0) { this.modT = 5; for (let i = 0; i < 3; i++) this.hazard(new V(p.pos.x + (Math.random() - 0.5) * 16, 0, p.pos.z + (Math.random() - 0.5) * 16), 3, 1.6 + i * 0.3, 14, 0xff7a2a); }
    if (T === "track") {
      const i = this.clues.findIndex((c) => !c.done), c = this.clues[i];
      if (c && flat(p.pos, c.pos) < 3.6) { c.scan += dt / 1.6; this.ui.scan(c.scan); if (c.scan >= 1) { c.done = true; c.obj.visible = false; sfx.clue(); this.ui.scan(0); this.dog.sniffing = 0; if (this.clues[i + 1]) { this.clues[i + 1].obj.visible = true; this.goal(`Trail ${i + 1} of 3 found. Press C to sniff out the next`); this.pack(this.spot(8, 14, { a: Math.atan2(p.pos.z, p.pos.x), w: 0.3 }).set(p.pos.x + 13, 0, p.pos.z + 6), 2); } else { this.spawnBoss(this.lair, true); this.goal("The trail leads to its lair. Press C and follow!"); } } } else if (c && c.scan > 0) { c.scan = Math.max(0, c.scan - dt); this.ui.scan(c.scan); }
    } else if (T === "cells") {
      this.timeLeft -= dt; for (const c of this.items) { if (c.done) continue; c.obj.rotation.y += dt * 1.5; if (flat(c.pos, p.pos) < 1.7) { c.done = true; this.scene.remove(c.obj); if ((this.need - 1) % 2) this.pack(new V(p.pos.x + 12, 0, p.pos.z + 5), 1 + Math.floor((this.pi + 1) / 2)); this.progress("Energy cell collected!"); } } if (this.timeLeft <= 0) this.finish(false, "The energy ran out. Sprint with Shift and follow your companion!");
    } else if (T === "safari") {
      const aim = this.goggles ? this.target(24) : null, e = aim && !aim.e.scanned && aim.e.kind !== "nest" ? aim.e : null;
      if (e) { e.scan = (e.scan || 0) + dt / 1.7; this.ui.scan(e.scan, "Scanning creature…"); if (e.scan >= 1) { e.scanned = true; this.count("scans"); sfx.photo(); this.ui.scan(0); this.progress("Creature scanned!"); } this.scanning = true; } else if (this.scanning) { this.scanning = false; this.ui.scan(0); }
      if (this.state === "play" && this.enemies.filter((x) => !x.scanned && !x.fly).length < this.need) this.pack(this.spot(30, 60), 2, this.P.kinds.filter((k) => k !== "bat"));
    } else if (T === "night") {
      this.coreGem.rotation.y += dt; this.coreGem.position.y = 1.35 + Math.sin(this.t * 2) * 0.1; this.coreLight.intensity = 6 + this.core.hp * 0.12; this.timeLeft -= dt; this.waveT -= dt;
      if (this.timeLeft <= 0) { for (const e of this.enemies) { this.spark(this.center(e), 0xffe08a, 16, 6); this.scene.remove(e.rig.group); } this.enemies.length = 0; this.finish(true, "Sunrise! The creatures fled from the light."); return; }
      if (this.waveT <= 0 && this.timeLeft > 16) { this.wave++; this.waveT = 18; const n = Math.min(6, 2 + Math.floor(this.wave / 2)), a = this.R() * 6.3; for (let k = 0; k < n && this.enemies.length < 10; k++) this.spawn(this.wave > 1 && k % 3 === 2 ? "bat" : this.wave > 3 && k === 0 ? this.P.kinds[2] : this.P.kinds[0], new V(Math.cos(a + k * 0.13) * (28 + k), 0, Math.sin(a + k * 0.13) * (28 + k))); sfx.growl(); this.ui.toast(`Wave ${this.wave}! Creatures are coming`); }
    } else if (T === "horde" || T === "endless") {
      if (!this.enemies.length) { if (this.waiting) { this.waiting = false; this.waveT = 4; if (T === "horde" && this.wave >= 6) { this.finish(true, "You held the line!"); return; } p.hp = Math.min(p.max, p.hp + 15); this.goal(`Wave ${this.wave} cleared! Get ready…`); sfx.clue(); }
        this.waveT -= dt; if (this.waveT <= 0) this.nextWave(); }
      else for (const e of this.enemies) e.calm = false;
    }
  }
  nextWave() {
    this.wave++; this.waiting = true; const T = this.type, w = this.wave, ks = this.P.kinds, n = Math.min(12, 2 + Math.floor(w * 0.9)); sfx.wave(); this.goal(T === "horde" ? `Wave ${w} of 6` : `Wave ${w}`); this.ui.toast(`Wave ${w}!`); if (T === "endless" && w > 6) this.lv.hp *= 1.06, this.lv.dmg *= 1.04;
    if (T === "endless" && w % 5 === 0) { const b = this.spawnBoss(this.spot(24, 30), true); this.wake(b); }
    for (let i = 0; i < n; i++) { const q = this.spot(22, 34); this.spawn(w === 1 ? ks[0] : i % 4 === 3 && w > 2 ? "bat" : ks[Math.floor(this.R() * Math.min(ks.length, 1 + w))], q); }
    if (T === "horde" && w === 6) { const k = ks.find((x) => x === "rammer") || "spitter", e = this.spawn(k, this.spot(24, 30), { scale: 1.7, hp: 3.5, dmg: 1.3 }); this.crown(e); }
  }

  updateCamera(dt) {
    const p = this.player, dir = new V(Math.sin(p.camYaw) * Math.cos(p.pitch), Math.sin(p.pitch), Math.cos(p.camYaw) * Math.cos(p.pitch)), right = new V(-Math.cos(p.camYaw), 0, Math.sin(p.camYaw)), head = new V(p.pos.x, p.pos.y + 1.78, p.pos.z).addScaledVector(right, 0.72); let back = 4.7;
    for (; back > 1.6; back -= 0.3) { const x = head.x - dir.x * back, z = head.z - dir.z * back; if (!this.world.colliders.some((c) => c.r > 0.8 && Math.hypot(x - c.x, z - c.z) < c.r)) break; }
    const want = head.clone().addScaledVector(dir, -back); want.y = Math.max(want.y, this.world.height(want.x, want.z) + 0.45); this.camera.position.lerp(want, this.camera.position.lengthSq() ? Math.min(1, dt * 18) : 1); this.camera.lookAt(head.addScaledVector(dir, 12));
    for (const u of [{ rig: this.dog.rig, pos: this.dog.pos }, ...this.pups]) u.rig.group.visible = Math.hypot(u.pos.x - this.camera.position.x, u.pos.z - this.camera.position.z) > 1.5; // never block the view
    if (this.shake > 0) { this.shake -= dt; this.camera.position.x += (Math.random() - 0.5) * this.shake * 0.45; this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.45; } this.camera.updateMatrixWorld();
  }
  dispose() { setBattle(false); this.scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); if (o.material) for (const m of [].concat(o.material)) { m.map?.dispose(); m.dispose(); } if (o.geometry && !o.isSkinnedMesh) o.geometry.dispose(); }); }
}
