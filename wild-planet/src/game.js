// The playing field: hunter, companion, creatures and mission rules.
import * as THREE from "three";
import { PLANETS, RADIUS, buildWorld, rng } from "./planets.js";
import { makeHunter, makeDog, makeSkitter, makeBat, makeBoss, animHunter, animDog, animBeast, animBat } from "./creatures.js";
import { sfx, setBattle } from "./audio.js";

export const MISSIONS = [
  { id: "track", icon: "🐾", name: "Track the beast", text: "Follow your companion, scan 3 clues and face the young one." },
  { id: "night", icon: "🌙", name: "Survive the night", text: "Protect the ship's power core until sunrise. Use your goggles!" },
  { id: "hunt", icon: "👑", name: "Boss hunt", text: "Defeat the giant. Shoot its glowing crystals!" },
];
const V = THREE.Vector3, clamp = THREE.MathUtils.clamp;
const angleTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Game {
  constructor(planetIndex, missionIndex, profile, ui, input) {
    this.scene = new THREE.Scene(); this.ui = ui; this.input = input; this.profile = profile; this.gear = profile.gear;
    this.world = buildWorld(planetIndex); this.scene.add(this.world.group); this.scene.fog = this.world.fog;
    this.P = PLANETS[planetIndex]; this.pi = planetIndex; this.mission = MISSIONS[missionIndex];
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
    this.enemies = []; this.fx = []; this.pickups = []; this.clues = []; this.t = 0; this.state = "play";
    this.night = this.mission.id === "night" ? 0.55 : this.mission.id === "hunt" ? 0.3 : 0; this.goggles = false;
    this.earned = 0; this.kills = 0; this.shake = 0; this.R = rng(99 + planetIndex * 10 + missionIndex);

    const h = makeHunter(profile.suit); this.scene.add(h.group);
    this.player = { rig: h, pos: h.group.position, vel: new V(), yaw: 0.6, camYaw: 0.6, pitch: 0.06, hp: 100 + this.gear.armour * 40, fuel: 1, cool: 0, stunCool: 0, hurtT: 0, recoil: 0, speed: 0, air: false, stepT: 0 };
    this.player.max = this.player.hp; this.player.pos.set(0, this.world.height(0, 0), 0);
    const d = makeDog(profile.coat); this.scene.add(d.group);
    this.dog = { rig: d, pos: d.group.position, yaw: 0, speed: 0, mood: "happy", sniffing: false, biteT: 0, barkT: 0, petT: 0, dizzy: 0 };
    this.dog.pos.set(1.5, this.world.height(1.5, 1), 1);
    this.torch = new THREE.PointLight(0x9fd8ff, 0, 9, 1.6); this.scene.add(this.torch);
    this.setup();
  }

  // ---------- missions ----------
  setup() {
    const id = this.mission.id, spot = (a, r) => new V(Math.cos(a) * r, 0, Math.sin(a) * r);
    for (let i = 0; i < 26; i++) this.dropCrystal(spot(this.R() * 6.3, 10 + this.R() * 65));
    if (id === "track") {
      let a = this.R() * 6.3, r = 0;
      for (let i = 0; i < 3; i++) { a += (this.R() - 0.5) * 1.6; r += 17 + this.R() * 5; this.addClue(spot(a, r), i); }
      this.lair = spot(a + 0.3, Math.min(r + 16, RADIUS - 14));
      for (let i = 0; i < 2 + this.pi; i++) this.spawn("skitter", this.clues[1].pos.clone().add(spot(i * 2.1, 4)));
      this.goal("Press C: your companion will sniff out the first clue");
    } else if (id === "night") {
      this.core = { pos: spot(2.4, 3.5), hp: 100 }; this.core.pos.y = this.world.height(this.core.pos.x, this.core.pos.z);
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 0.5, 24), new THREE.MeshStandardMaterial({ color: 0x3a4354, metalness: 0.8, roughness: 0.3 })); base.position.y = 0.25; g.add(base);
      this.coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), new THREE.MeshStandardMaterial({ color: 0x113344, emissive: 0x4ad8ff, emissiveIntensity: 2 })); this.coreGem.position.y = 1.4; g.add(this.coreGem);
      const l = new THREE.PointLight(0x6fe0ff, 30, 16, 1.8); l.position.y = 2; g.add(l); this.coreLight = l;
      g.position.copy(this.core.pos); this.scene.add(g);
      this.timeLeft = 120 + this.pi * 20; this.total = this.timeLeft; this.waveT = 9; this.wave = 0;
      this.goal("Night is coming. Press G for night-vision goggles");
    } else {
      const a = this.R() * 6.3;
      this.boss = this.spawn("boss", spot(a, 42));
      this.goal(`Find ${this.P.boss}! Press C so your companion can lead you`);
    }
  }
  goal(text) { this.ui.goal(text); }

  addClue(pos, i) {
    pos.y = this.world.height(pos.x, pos.z);
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: this.P.glowA, transparent: true, opacity: 0.9, depthWrite: false });
    for (let k = 0; k < 5; k++) { // glowing paw prints
      const paw = new THREE.Group();
      const pad = new THREE.Mesh(new THREE.CircleGeometry(0.34, 14), m); pad.rotation.x = -Math.PI / 2; paw.add(pad);
      for (let j = 0; j < 3; j++) { const toe = new THREE.Mesh(new THREE.CircleGeometry(0.13, 10), m); toe.rotation.x = -Math.PI / 2; toe.position.set((j - 1) * 0.3, 0, 0.48 - Math.abs(j - 1) * 0.08); paw.add(toe); }
      const x = (k % 2 - 0.5) * 1.1, z = k * 1.0 - 2;
      paw.position.set(x, this.world.height(pos.x + x, pos.z + z) - pos.y + 0.12, z); g.add(paw);
    }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 12, 16, 1, true), new THREE.MeshBasicMaterial({ color: this.P.glowA, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.y = 6; g.add(beam); g.position.copy(pos); this.scene.add(g);
    g.visible = i === 0;
    this.clues.push({ pos, obj: g, done: false, scan: 0 });
  }

  dropCrystal(pos, value = 10) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.25), this.cmat ||= new THREE.MeshStandardMaterial({ color: 0x224455, emissive: 0xffd84a, emissiveIntensity: 1.6 }));
    m.scale.y = 1.6; m.position.set(pos.x, this.world.height(pos.x, pos.z) + 0.7, pos.z); this.scene.add(m);
    this.pickups.push({ obj: m, value });
  }

  spawn(kind, at) {
    const P = this.P; let rig, e;
    if (kind === "skitter") { rig = makeSkitter(P.skitter); e = { hp: 60 + this.pi * 20, r: 0.6, h: 0.55, speed: 5 + this.pi * 0.5, dmg: 7 + this.pi * 2 }; }
    else if (kind === "bat") { rig = makeBat(P.bat); e = { hp: 25 + this.pi * 8, r: 0.6, h: 0, speed: 6, dmg: 5 + this.pi }; rig.group.scale.setScalar(1.15); }
    else {
      rig = makeBoss(P.beast);
      const young = kind === "young", s = young ? 0.62 : 1.15;
      rig.group.scale.setScalar(s);
      e = { hp: young ? 900 + this.pi * 250 : P.bossHp, r: 1.9 * s, h: 1.7 * s, speed: (young ? 4 : 3.6) * P.bossSpeed, dmg: young ? 14 : 24, boss: true, young, s };
      if (young) rig.crystals.forEach((c) => (c.obj.visible = false, c.hp = 0));
      else rig.crystals.forEach((c) => (c.hp = 170 + this.pi * 50));
    }
    Object.assign(e, { kind, rig, pos: rig.group.position, max: e.hp, yaw: 0, state: kind === "boss" || kind === "young" ? "wander" : "chase", stateT: 0, stun: 0, cool: 1, seed: this.R() * 10, v: 0 });
    e.pos.set(at.x, this.world.height(at.x, at.z) + (kind === "bat" ? 5 : 0), at.z);
    e.home = e.pos.clone();
    rig.group.traverse((o) => (o.userData.enemy = e));
    this.scene.add(rig.group); this.enemies.push(e); return e;
  }

  // ---------- helpers ----------
  move(obj, dx, dz, radius) {
    let x = obj.x + dx, z = obj.z + dz;
    for (const c of this.world.colliders) {
      const ex = x - c.x, ez = z - c.z, min = c.r + radius;
      if (Math.abs(ex) > min || Math.abs(ez) > min) continue;
      const d = Math.hypot(ex, ez);
      if (d < min && d > 0.001) { x = c.x + (ex / d) * min; z = c.z + (ez / d) * min; }
    }
    const r = Math.hypot(x, z); if (r > RADIUS - 3) { x *= (RADIUS - 3) / r; z *= (RADIUS - 3) / r; }
    obj.x = x; obj.z = z;
  }

  spark(at, color, n = 14, speed = 6, size = 0.12) {
    const geo = this.sgeo ||= new THREE.OctahedronGeometry(1), mat = new THREE.MeshBasicMaterial({ color, transparent: true });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, mat); m.scale.setScalar(size * (0.5 + Math.random())); m.position.copy(at); this.scene.add(m);
      this.fx.push({ obj: m, life: 0.6, max: 0.6, v: new V(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).multiplyScalar(speed), g: 9 });
    }
  }
  bolt(a, b, color, w = 0.045) {
    const len = a.distanceTo(b), m = new THREE.Mesh(new THREE.CylinderGeometry(w, w, len, 6, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true }));
    m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new V(0, 1, 0), b.clone().sub(a).normalize()); this.scene.add(m);
    this.fx.push({ obj: m, life: 0.1, max: 0.1 });
  }
  center(e) { return new V(e.pos.x, e.pos.y + e.h, e.pos.z); }

  aimDir() {
    const p = this.player;
    return new V(Math.sin(p.camYaw) * Math.cos(p.pitch), Math.sin(p.pitch), Math.cos(p.camYaw) * Math.cos(p.pitch));
  }
  /** what the crosshair is on, with gentle aim assist for young players */
  target(maxDist = 55, assist = 0.1) {
    const from = this.camera.position, dir = this.camera.getWorldDirection(new V());
    let best = null, score = 1e9;
    const consider = (e, point, rad, crystal) => {
      const to = point.clone().sub(from), along = to.dot(dir);
      if (along < 2 || along > maxDist) return;
      const off = Math.sqrt(Math.max(0, to.lengthSq() - along * along));
      if (off > rad + along * assist) return;
      const s = Math.max(0, off - rad) * 4 + along * 0.05 - (crystal && off < rad + 0.5 ? 3 : 0);
      if (s < score) { score = s; best = { e, point, crystal }; }
    };
    for (const e of this.enemies) {
      consider(e, this.center(e), e.r);
      if (e.rig.crystals) for (const c of e.rig.crystals) if (c.hp > 0) consider(e, c.obj.getWorldPosition(new V()), 0.45 * e.s, c);
    }
    return best;
  }

  damage(e, amount, crystal) {
    if (crystal) {
      crystal.hp -= amount; amount *= 2; sfx.hit();
      if (crystal.hp <= 0) { crystal.obj.visible = false; sfx.crystal(); this.spark(crystal.obj.getWorldPosition(new V()), this.P.beast.crystal, 40, 9, 0.18); e.state = "dizzy"; e.stateT = 3; this.ui.toast("Crystal broken! It's dizzy!"); }
    } else if (e.kind === "boss" && e.state !== "dizzy") amount *= 0.55;
    e.hp -= amount; this.ui.hitMarker(!!crystal);
    if (e.state === "wander") { e.state = "roar"; e.stateT = 1.6; sfx.roar(); }
    if (e.hp <= 0) this.defeat(e);
  }

  defeat(e) {
    const i = this.enemies.indexOf(e); if (i < 0) return;
    this.enemies.splice(i, 1); sfx.die(); this.kills++;
    const c = this.center(e);
    this.spark(c, this.P.glowA, e.boss ? 120 : 24, e.boss ? 14 : 6, e.boss ? 0.25 : 0.12);
    this.spark(c, 0xffffff, e.boss ? 50 : 8, e.boss ? 9 : 4);
    this.scene.remove(e.rig.group); e.rig.mat.dispose();
    const drops = e.boss ? 12 : e.kind === "skitter" ? 2 : 1;
    for (let k = 0; k < drops; k++) this.dropCrystal(new V(e.pos.x + (Math.random() - 0.5) * 4, 0, e.pos.z + (Math.random() - 0.5) * 4), e.boss ? 25 : 10);
    if (e.boss) { setBattle(false); this.finish(true); }
  }

  hurt(amount, from) {
    const p = this.player;
    if (p.hurtT > 0 || this.state !== "play") return;
    p.hp -= amount; p.hurtT = 0.7; this.shake = 0.35; sfx.hurt(); this.ui.hurt();
    if (from) { const a = angleTo(from, p.pos); this.move(p.pos, Math.sin(a) * 1.2, Math.cos(a) * 1.2, 0.4); }
    if (p.hp <= 0) this.finish(false, "You were knocked out. Your companion dragged you back to the ship!");
  }

  finish(won, why) {
    if (this.state !== "play") return;
    this.state = "ending"; setBattle(false);
    this.endT = won ? 2.6 : 1.4; this.won = won; this.why = why;
  }
  result() {
    const p = this.player, health = this.mission.id === "night" ? this.core.hp / 100 : p.hp / p.max;
    const stars = !this.won ? 0 : health > 0.66 ? 3 : health > 0.33 ? 2 : 1;
    const bonus = this.won ? [150, 200, 350][MISSIONS.indexOf(this.mission)] + this.pi * 100 + stars * 30 : 0;
    return { won: this.won, why: this.why, stars, collected: this.earned, bonus, kills: this.kills };
  }

  // ---------- per-frame ----------
  update(dt) {
    this.t += dt;
    if (this.state === "ending") { this.endT -= dt; if (this.endT <= 0) { this.state = "over"; this.ui.end(this.result()); } }
    const t = this.t;
    if (this.mission.id === "night") this.night = this.timeLeft < 14 ? Math.max(0.35, this.timeLeft / 14) : Math.min(1, this.night + dt * 0.08);
    else if (this.mission.id === "hunt") this.night = Math.min(0.62, this.night + dt * 0.004);
    else this.night = Math.min(0.5, this.night + dt * 0.002);
    this.world.setTime(this.night);
    this.updatePlayer(dt); this.updateDog(dt); this.updateEnemies(dt); this.updateMission(dt);
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const c = this.pickups[i]; c.obj.rotation.y += dt * 2;
      const d = flat(c.obj.position, this.player.pos), dd = flat(c.obj.position, this.dog.pos);
      if (d < 3.5) c.obj.position.lerp(this.player.pos.clone().setY(this.player.pos.y + 1), dt * 7);
      if (d < 1.1 || dd < 0.8 + this.gear.pup * 0.5) { this.earned += c.value; this.scene.remove(c.obj); this.pickups.splice(i, 1); sfx.click(); }
    }
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i]; f.life -= dt;
      if (f.v) { f.v.y -= f.g * dt; f.obj.position.addScaledVector(f.v, dt); }
      if (f.grow) f.obj.scale.setScalar(1 + (f.max - f.life) * f.grow);
      f.obj.material.opacity = Math.max(0, f.life / f.max);
      if (f.life <= 0) { this.scene.remove(f.obj); this.fx.splice(i, 1); }
    }
    this.updateCamera(dt);
    this.world.update(t, dt, this.player.pos);
    this.ui.hud(this);
  }

  updatePlayer(dt) {
    const p = this.player, inp = this.input, alive = this.state === "play" || this.won;
    p.camYaw -= inp.lookX * 0.0024 + inp.turn * 2.4 * dt;
    p.pitch = clamp(p.pitch - inp.lookY * 0.002, -0.45, 0.6);
    let mx = alive ? inp.moveX : 0, mz = alive ? inp.moveZ : 0;
    const len = Math.hypot(mx, mz), speed = len ? (inp.run ? 8.5 : 5.5) : 0;
    if (len) { mx /= len; mz /= len; }
    const s = Math.sin(p.camYaw), c = Math.cos(p.camYaw);
    const wx = s * mz - c * mx, wz = c * mz + s * mx;
    const before = p.pos.clone();
    this.move(p.pos, wx * speed * dt, wz * speed * dt, 0.4);
    p.speed = before.distanceTo(p.pos) / Math.max(dt, 1e-4);
    const ground = this.world.height(p.pos.x, p.pos.z);
    if (inp.jumpPressed && !p.air && alive) { p.vel.y = 6.6; p.air = true; }
    if (inp.jump && p.air && p.fuel > 0 && p.vel.y < 3 && alive) {
      p.vel.y += 30 * dt; p.fuel -= dt / (0.9 + this.gear.jet * 0.6);
      if (Math.random() < 0.4) { sfx.jet(); this.spark(p.pos.clone().setY(p.pos.y + 0.9), 0x6fe0ff, 2, 2, 0.07); }
    }
    p.vel.y -= 17 * dt; p.pos.y += p.vel.y * dt;
    if (p.pos.y <= ground || (!p.air && p.pos.y - ground < 0.5)) { if (p.air) sfx.step(); p.pos.y = ground; p.vel.y = 0; p.air = false; p.fuel = Math.min(1, p.fuel + dt * 0.6); }
    else if (!p.air) p.air = true;
    if (!p.air && p.speed > 1 && (p.stepT -= dt * p.speed) < 0) { p.stepT = 2.2; sfx.step(); }

    p.cool -= dt; p.stunCool -= dt; p.hurtT -= dt; p.recoil = Math.max(0, p.recoil - dt * 6);
    const aiming = inp.fire || inp.stun || p.cool > -0.6;
    p.yaw = turn(p.yaw, aiming || !len ? p.camYaw : Math.atan2(wx, wz), dt * 14);
    p.rig.group.rotation.y = p.yaw;
    animHunter(p.rig, this.t, dt, p.speed, p.air, aiming ? p.pitch : -0.25, p.recoil);
    const gy = p.rig.gogglesY - (this.goggles ? 0.115 : 0);
    p.rig.goggles.position.y += (gy - p.rig.goggles.position.y) * Math.min(1, dt * 12);

    if (inp.gogglesPressed) { this.goggles = !this.goggles; sfx.goggles(this.goggles); }
    if (alive && inp.fire && p.cool <= 0) this.shoot(false);
    if (alive && inp.stunPressed && p.stunCool <= 0) this.shoot(true);
    if (inp.sniffPressed) this.sniff();
    if (inp.actPressed && flat(p.pos, this.dog.pos) < 2.2) {
      this.dog.petT = 2.2; sfx.yip(); this.ui.toast(`${this.profile.dogName} loves you ❤️`);
      for (let i = 0; i < 8; i++) this.spark(this.dog.pos.clone().setY(this.dog.pos.y + 1.3), 0xff5a8a, 1, 2, 0.09);
      if (p.hp < p.max && !(this.petHeal > this.t)) { p.hp = Math.min(p.max, p.hp + 25); this.petHeal = this.t + 20; }
    }
    this.torch.position.set(p.pos.x, p.pos.y + 2.2, p.pos.z); this.torch.intensity = this.night * 7;
  }

  shoot(isStun) {
    const p = this.player;
    p.yaw = p.camYaw; p.rig.group.rotation.y = p.yaw; p.rig.group.updateMatrixWorld(true);
    const from = p.rig.muzzle.getWorldPosition(new V());
    const hit = this.target();
    const to = hit ? hit.point : this.camera.position.clone().addScaledVector(this.camera.getWorldDirection(new V()), 45);
    p.recoil = 1;
    if (isStun) {
      p.stunCool = 6 - this.gear.stun; sfx.stun(); this.bolt(from, to, 0xfff05a, 0.1); this.spark(to, 0xfff05a, 24, 8);
      if (hit) { const e = hit.e; e.stun = (e.boss ? 1.5 : 3) + this.gear.stun * 0.7; if (e.state === "charge" || e.state === "windup" || e.state === "rear") e.state = "chase"; this.damage(e, 10); }
      p.cool = 0.4;
    } else {
      p.cool = 0.27 - this.gear.rifle * 0.035; sfx.shoot(); this.bolt(from, to, 0x6ff6ff); this.spark(from, 0x9ffaff, 3, 3, 0.05);
      if (hit) { this.spark(to, hit.crystal ? this.P.beast.crystal : 0xffffff, 8, 6, 0.08); this.damage(hit.e, 16 + this.gear.rifle * 6, hit.crystal); }
    }
  }

  objective() {
    const id = this.mission.id;
    if (id === "track") return this.clues.find((c) => !c.done)?.pos || this.enemies.find((e) => e.boss)?.pos || null;
    if (id === "night") return this.nearest(this.core.pos, 90)?.pos || null;
    return this.boss?.pos || null;
  }
  nearest(pos, max) { let best = null, d = max; for (const e of this.enemies) { const k = flat(e.pos, pos); if (k < d) { d = k; best = e; } } return best; }

  sniff() {
    const d = this.dog;
    if (!this.objective()) { sfx.whine(); this.ui.toast(`${this.profile.dogName} can't smell anything yet`); return; }
    d.sniffing = 9; sfx.yip(); this.ui.toast(`${this.profile.dogName} is sniffing… follow!`);
  }

  updateDog(dt) {
    const d = this.dog, p = this.player;
    let goal = null, speed = 0, mood = "happy", face = null;
    const foe = this.nearest(p.pos, 14);
    d.petT -= dt; d.barkT -= dt; d.biteT -= dt;
    const obj = d.sniffing > 0 ? this.objective() : null;
    if (d.petT > 0) { mood = "sit"; face = p.pos; }
    else if (obj && flat(d.pos, obj) > 3.5) {
      d.sniffing -= dt; mood = "sniff";
      if (flat(d.pos, p.pos) > 9) { mood = "bark"; face = p.pos; if (d.barkT <= 0) { sfx.bark(0.6); d.barkT = 1.6; } d.sniffing += dt; }
      else { goal = obj; speed = 6.5; }
    } else if (foe && flat(d.pos, p.pos) < 18) {
      const reach = foe.r + 0.7;
      face = foe.pos; mood = "bark";
      if (flat(d.pos, foe.pos) > reach) { goal = foe.pos; speed = 8; mood = "happy"; face = null; }
      else if (d.biteT <= 0) { d.biteT = 1.3; this.damage(foe, 7 + this.gear.pup * 5); sfx.growl(0.4); this.spark(this.center(foe), 0xffffff, 5, 4, 0.06); if (foe.kind === "skitter") foe.stun = Math.max(foe.stun, 0.6); }
      if (d.barkT <= 0) { sfx.bark(0.7); d.barkT = 2.5; }
    } else {
      const bx = p.pos.x - Math.sin(p.yaw) * 1.2 - Math.cos(p.yaw) * 1.5, bz = p.pos.z - Math.cos(p.yaw) * 1.2 + Math.sin(p.yaw) * 1.5;
      const spot = new V(bx, 0, bz), k = flat(d.pos, spot);
      if (k > 0.7) { goal = spot; speed = Math.min(10, k * 2.6); }
      else if (p.speed < 0.5) { mood = "sit"; face = p.pos; }
    }
    if (flat(d.pos, p.pos) > 30) d.pos.set(p.pos.x + 1.5, 0, p.pos.z);
    if (goal && speed > 0.3) { d.yaw = turn(d.yaw, angleTo(d.pos, goal), dt * 9); this.move(d.pos, Math.sin(d.yaw) * speed * dt, Math.cos(d.yaw) * speed * dt, 0.3); }
    else { speed = 0; if (face) d.yaw = turn(d.yaw, angleTo(d.pos, face), dt * 6); }
    d.pos.y = this.world.height(d.pos.x, d.pos.z);
    d.rig.group.rotation.y = d.yaw; d.mood = mood;
    animDog(d.rig, this.t, speed, mood);
  }

  updateEnemies(dt) {
    const p = this.player;
    for (const e of [...this.enemies]) {
      e.cool -= dt; e.stateT -= dt;
      const core = this.core && flat(e.pos, p.pos) > 9;
      const tgt = core ? this.core.pos : p.pos, dist = flat(e.pos, tgt), reach = e.r + (core ? 1 : 0.8);
      let speed = 0, mode = "idle";
      if (e.stun > 0) {
        e.stun -= dt; mode = "dizzy";
        if (Math.random() < dt * 8) this.spark(this.center(e).add(new V(0, e.boss ? 1.4 : 0.5, 0)), 0xfff05a, 2, 2, 0.06);
      } else if (e.kind === "bat") {
        const goal = new V(tgt.x, tgt.y + 1.3, tgt.z), dive = Math.sin(this.t * 0.7 + e.seed * 3) > 0.2 && e.cool <= 0;
        if (!dive) goal.add(new V(Math.cos(this.t * 1.4 + e.seed) * 6, 3, Math.sin(this.t * 1.4 + e.seed) * 6));
        const dir = goal.sub(e.pos), l = dir.length();
        e.pos.addScaledVector(dir.normalize(), Math.min(l, e.speed * (dive ? 1.5 : 1) * dt));
        e.yaw = turn(e.yaw, Math.atan2(dir.x, dir.z), dt * 6);
        if (e.pos.distanceTo(new V(tgt.x, tgt.y + 1.2, tgt.z)) < 1.1) { this.bite(e, core); e.cool = 2.5; sfx.screech(); }
      } else if (e.boss) {
        ({ speed, mode } = this.bossBrain(e, dt));
      } else {
        const aggro = dist < 22 || this.core || e.hp < e.max;
        if (aggro) {
          e.yaw = turn(e.yaw, angleTo(e.pos, tgt) + Math.sin(this.t * 2 + e.seed) * 0.5 * Math.min(1, dist / 8), dt * 6);
          if (dist > reach) speed = e.speed;
          else { mode = "bite"; if (e.cool <= 0) { this.bite(e, core); e.cool = 1.5; } }
          if (Math.random() < dt * 0.25) sfx.chirp(clamp(1 - dist / 30, 0, 1));
        } else { e.yaw += Math.sin(this.t * 0.5 + e.seed) * dt; speed = 0.8; if (flat(e.pos, e.home) > 6) e.yaw = angleTo(e.pos, e.home); }
      }
      if (e.kind !== "bat") {
        if (speed) this.move(e.pos, Math.sin(e.yaw) * speed * dt, Math.cos(e.yaw) * speed * dt, e.r * 0.6);
        e.pos.y = this.world.height(e.pos.x, e.pos.z);
      } else e.pos.y = Math.max(e.pos.y, this.world.height(e.pos.x, e.pos.z) + 0.7);
      // keep creatures from stacking
      for (const o of this.enemies) if (o !== e && o.kind === e.kind) { const k = flat(e.pos, o.pos); if (k < e.r + o.r && k > 0.01) { e.pos.x += (e.pos.x - o.pos.x) / k * dt * 2; e.pos.z += (e.pos.z - o.pos.z) / k * dt * 2; } }
      e.rig.group.rotation.y = e.yaw;
      if (e.kind === "bat") animBat(e.rig, this.t, e.seed);
      else animBeast(e.rig, this.t + e.seed, dt, speed, mode, e.boss ? 1.55 : 0.46);
    }
  }

  bite(e, core) {
    if (core) { this.core.hp -= e.dmg * 0.3; this.spark(this.core.pos.clone().setY(this.core.pos.y + 1.2), 0x4ad8ff, 6, 4); sfx.hit(); if (this.core.hp <= 0) this.finish(false, "The power core was destroyed. Try keeping creatures away from it!"); }
    else this.hurt(e.dmg, e.pos);
  }

  bossBrain(e, dt) {
    const p = this.player, dist = flat(e.pos, p.pos), angry = e.hp < e.max * 0.5;
    let speed = 0, mode = "idle";
    const face = (k) => (e.yaw = turn(e.yaw, angleTo(e.pos, p.pos), dt * k));
    switch (e.state) {
      case "wander":
        e.yaw += Math.sin(this.t * 0.3 + e.seed) * dt * 0.6; speed = 1.2;
        if (flat(e.pos, e.home) > 10) e.yaw = turn(e.yaw, angleTo(e.pos, e.home), dt * 2);
        if (dist < 20 * (e.young ? 0.8 : 1)) { e.state = "roar"; e.stateT = 1.8; sfx.roar(); this.shake = 0.4; setBattle(true); this.goal(e.young ? `The young ${this.P.boss}! Shoot it, and stun with R or right-click` : `${this.P.boss}! Break the glowing crystals. Jump over its stomp!`); }
        break;
      case "roar": mode = "roar"; face(3); setBattle(true); if (e.stateT <= 0) e.state = "chase"; break;
      case "chase":
        face(2.6); speed = e.speed * (angry ? 1.3 : 1);
        if (dist < e.r + 1.6) { speed = 0; mode = "bite"; if (e.cool <= 0) { this.hurt(e.dmg * 0.7, e.pos); sfx.growl(); e.cool = 1.6; } }
        if (e.stateT <= 0) {
          if (dist > 8) { e.state = "windup"; e.stateT = 1.15; sfx.growl(); this.ui.toast("It's going to charge — dodge sideways!"); }
          else if (!e.young) { e.state = "rear"; e.stateT = 1.1; sfx.growl(); this.ui.toast("Stomp coming — JUMP!"); }
          else e.stateT = 1;
        }
        break;
      case "windup": mode = "windup"; face(5); if (e.stateT <= 0) { e.state = "charge"; e.stateT = 1.5; sfx.roar(0.6); e.hitDone = false; } break;
      case "charge":
        mode = "charge"; speed = 13 * this.P.bossSpeed;
        if (Math.random() < 0.6) this.spark(e.pos.clone().setY(e.pos.y + 0.3), this.P.ground[1], 3, 4, 0.14);
        if (!e.hitDone && dist < e.r + 0.9 && p.pos.y - e.pos.y < 2) { this.hurt(e.dmg, e.pos); e.hitDone = true; }
        if (e.stateT <= 0) { e.state = "rest"; e.stateT = 1.6; }
        break;
      case "rear":
        mode = "rear"; face(2);
        if (e.stateT <= 0) {
          sfx.stomp(); this.shake = 0.7;
          const ring = new THREE.Mesh(new THREE.TorusGeometry(2, 0.22, 8, 48), new THREE.MeshBasicMaterial({ color: this.P.beast.crystal, transparent: true }));
          ring.rotation.x = Math.PI / 2; ring.position.copy(e.pos).y += 0.4; this.scene.add(ring);
          const fx = { obj: ring, life: 0.7, max: 0.7, grow: 0 }; this.fx.push(fx);
          ring.scale.setScalar(1); fx.grow = 6.5;
          if (dist < 11 && p.pos.y - this.world.height(p.pos.x, p.pos.z) < 0.6) this.hurt(e.dmg * 0.9, e.pos);
          if (angry && this.enemies.length < 4) for (let i = 0; i < 2; i++) this.spawn("skitter", e.pos.clone().add(new V(i ? 5 : -5, 0, 3)));
          e.state = "rest"; e.stateT = 1.4;
        }
        break;
      case "rest": mode = "idle"; if (e.stateT <= 0) { e.state = "chase"; e.stateT = angry ? 1.8 : 3; } break;
      case "dizzy": mode = "dizzy"; if (e.stateT <= 0) { e.state = "chase"; e.stateT = 2; } break;
    }
    return { speed, mode };
  }

  updateMission(dt) {
    if (this.state !== "play") return;
    const p = this.player;
    if (this.mission.id === "track") {
      const i = this.clues.findIndex((c) => !c.done), c = this.clues[i];
      if (c && flat(p.pos, c.pos) < 3.6) {
        c.scan += dt / 1.6; this.ui.scan(c.scan);
        if (c.scan >= 1) {
          c.done = true; c.obj.visible = false; sfx.clue(); this.ui.scan(0); this.dog.sniffing = 0;
          if (this.clues[i + 1]) { this.clues[i + 1].obj.visible = true; this.goal(`Clue ${i + 1} of 3 scanned. Press C to sniff out the next one`); }
          else { this.spawn("young", this.lair); this.goal("The trail leads to its lair. Press C and follow!"); }
        }
      } else if (c && c.scan > 0) { c.scan = Math.max(0, c.scan - dt); this.ui.scan(c.scan); }
    } else if (this.mission.id === "night") {
      this.coreGem.rotation.y += dt; this.coreGem.position.y = 1.4 + Math.sin(this.t * 2) * 0.12; this.coreLight.intensity = 12 + this.core.hp * 0.25;
      this.timeLeft -= dt; this.waveT -= dt;
      if (this.timeLeft <= 0) { for (const e of [...this.enemies]) { this.spark(this.center(e), 0xffe08a, 20, 6); this.scene.remove(e.rig.group); } this.enemies.length = 0; this.finish(true, "Sunrise! The creatures fled from the light."); return; }
      if (this.waveT <= 0 && this.timeLeft > 16) {
        this.wave++; this.waveT = 19;
        const a = this.R() * 6.3, n = Math.min(6, 2 + Math.floor(this.wave / 2) + Math.floor(this.pi / 2));
        for (let k = 0; k < n && this.enemies.length < 11; k++) {
          const kind = this.wave > 1 && k % 3 === 2 ? "bat" : "skitter";
          this.spawn(kind, new V(Math.cos(a + k * 0.13) * (28 + k), 0, Math.sin(a + k * 0.13) * (28 + k)));
        }
        sfx.growl(); this.ui.toast(`Wave ${this.wave}! Creatures are coming`);
      }
    }
  }

  updateCamera(dt) {
    const p = this.player, dir = this.aimDir(), right = new V(-Math.cos(p.camYaw), 0, Math.sin(p.camYaw));
    const head = new V(p.pos.x, p.pos.y + 1.75, p.pos.z).addScaledVector(right, 0.75);
    let back = 4.4;
    for (; back > 1.6; back -= 0.3) {
      const x = head.x - dir.x * back, z = head.z - dir.z * back;
      if (!this.world.colliders.some((c) => c.r > 0.8 && Math.hypot(x - c.x, z - c.z) < c.r)) break;
    }
    const want = head.clone().addScaledVector(dir, -back);
    want.y = Math.max(want.y, this.world.height(want.x, want.z) + 0.5);
    this.camera.position.lerp(want, this.camera.position.lengthSq() ? Math.min(1, dt * 18) : 1);
    this.camera.lookAt(head.addScaledVector(dir, 12));
    if (this.shake > 0) { this.shake -= dt; this.camera.position.x += (Math.random() - 0.5) * this.shake * 0.5; this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.5; }
  }

  dispose() {
    setBattle(false);
    this.scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.material) for (const m of [].concat(o.material)) { m.map?.dispose(); m.dispose(); } if (o.geometry && !o.isSkinnedMesh) o.geometry.dispose(); });
  }
}
