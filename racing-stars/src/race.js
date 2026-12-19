// One race: track + six cars (player + 5 computer drivers), countdown, laps, positions, effects, HUD, results.
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { CARS, carById } from "./data/cars.js";
import { makeCar, glowTexture } from "./cars3d.js";
import { Track } from "./track.js";
import { Environment, WEATHER } from "./env.js";
import { CarPhysics } from "./physics.js";
import { AIDriver } from "./ai.js";
import { readDriving, wasPressed } from "./input.js";
import * as audio from "./audio.js";
import { raceScore } from "./profiles.js";

const RIVAL_NAMES = ["Blaze", "Nova", "Turbo Tom", "Lightning Lily", "Max Drift", "Rocket Ria", "Speedy Sam", "Comet Kai"];
const RIVAL_PAINTS = ["#e63946", "#457b9d", "#2a9d8f", "#f4a261", "#8338ec", "#ff006e", "#06d6a0", "#ffbe0b"];
const REWARDS = [150, 110, 80, 55, 40, 30];

export class Race {
  constructor(renderer, ui, opts) {
    this.r = renderer;
    this.ui = ui;
    this.opts = opts; // { player, carId, config, time, weather, difficulty, laps, quality }
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.3, 6000);
    this.camMode = 0;
    this.state = "loading";
    this.t = 0;
    this.shake = 0;
    this.msgTimer = 0;
  }

  async init() {
    const o = this.opts;
    this.track = new Track(o.track || "gp");
    this.env = new Environment(this.r, this.scene);
    this.env.apply(o.time, o.weather, this.track.def.theme);
    this.scene.add(this.track.createScene(this.env));
    this.track.setLamps(this.env.lampsOn);
    this.track.setWet(o.weather === "rain" || o.weather === "typhoon");
    this.surfGrip = WEATHER[o.weather].grip;
    this.wet = o.weather === "rain" || o.weather === "typhoon";
    this.storm = o.weather === "typhoon";
    if (this.storm) {
      this.track.rainRate = 2;
      this.windAngle = Math.random() * Math.PI * 2;
      this.env.onBolt = () => setTimeout(() => audio.thunder(), 300 + Math.random() * 1200);
    }

    // grid. Quick race: 5 rivals in cars close to yours, you start 4th. Events bring their own rivals.
    this.mode = o.mode || "race";
    const myCar = o.car || carById(o.carId);
    let rivals = o.rivals;
    if (!rivals) {
      const near = CARS.filter((c) => c.id !== o.carId).sort((a, b) => Math.abs(a.specs.topKmh - myCar.specs.topKmh) - Math.abs(b.specs.topKmh - myCar.specs.topKmh));
      rivals = near.slice(0, 5).map((c) => ({ car: c.id }));
    }
    const n = rivals.length + 1;
    const playerSlot = this.mode === "boss" ? 1 : Math.min(3, n - 1);
    const lineup = [];
    let ri = 0;
    for (let k = 0; k < n; k++) {
      if (k === playerSlot) lineup.push({ car: myCar, player: true, name: o.player.name, paint: o.config.paint, rim: o.config.rimColor });
      else {
        const R = rivals[ri];
        lineup.push({ car: carById(R.car), player: false, boss: this.mode === "boss", name: R.name || RIVAL_NAMES[(ri * 3 + o.player.races) % RIVAL_NAMES.length], paint: R.paint || RIVAL_PAINTS[(ri + k) % RIVAL_PAINTS.length] });
        ri++;
      }
    }
    this.cars = [];
    this.wallHits = 0; this.worstPos = 1; this.airMax = 0; this.airCount = 0; this.coinsGot = 0; this.elimT = 0; this.outCount = 0;
    for (let k = 0; k < n; k++) {
      const L = lineup[k];
      const model = await makeCar(L.car, { paint: L.paint, rimColor: L.rim });
      model.setHeadlights(this.env.lightsOn);
      this.scene.add(model.group);
      const phys = new CarPhysics(L.car);
      const slot = this.track.gridSlot(k);
      phys.reset(slot.x, slot.z, slot.yaw);
      const c = {
        name: L.name, car: L.car, player: L.player, model, phys,
        ai: L.player ? null : new AIDriver(phys, this.track, o.difficulty, k + 1), boss: !!L.boss,
        idx: this.track.locate(slot.x, slot.z).idx, lat: 0, lap: -1, armed: true,
        finished: false, finishTime: 0, lapStart: 0, bestLap: Infinity, lastLap: 0, wrongWay: 0,
        color: L.player ? o.player.color : L.paint,
      };
      this.cars.push(c);
      if (L.player) this.player = c;
    }
    // the player's headlight beam: on at night, and in the tunnel
    this.spot = new THREE.SpotLight(0xfff2dd, this.env.lightsOn ? 60 : 0, 90, 0.45, 0.5, 1.2);
    this.spot.position.set(0, 1.0, 1.8);
    this.spot.target.position.set(0, 0, 25);
    this.player.model.group.add(this.spot, this.spot.target);
    this.tunnelF = 0;
    this.track.live = this; // the city's giant screens show the live race
    if (this.track.erupts) this.track.onErupt = () => {
      setTimeout(() => audio.thunder(), 400);
      if (this.state === "racing" && !this.eruptToldT) { this.ui.toast("🌋 The volcano is erupting!"); this.eruptToldT = true; }
      this.shake = Math.max(this.shake, 0.35);
    };
    this.buildEffects();
    if (this.mode === "coins") this.buildCoins(o.coinCount || 30);
    this.setupPost();
    this.ui.setupMinimap(this.track, this.cars);
    audio.startEngine(this.player.car);
    audio.setRainSound(this.wet, this.storm);
    audio.playMusic("race");
    audio.duckMusic(0.45);
    this.state = "intro";
    this.t = 0;
    this.ui.hud(true);
    this.ui.message("Get ready!", 2.2);
    this.ui.controlsCard(true, o.testDrive);
    this.track.setStartLights(0);
    this.updateCars(0);
  }

  setupPost() {
    this.composer = null;
    if (this.opts.quality !== "high" || !this.env.lightsOn) return;
    const size = this.r.getSize(new THREE.Vector2());
    this.composer = new EffectComposer(this.r);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.45, 0.35, 0.92);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
  }

  resize(w, h) {
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.composer) this.composer.setSize(w, h);
  }

  // ------------------------------------------------------------------------------------------ effects
  buildEffects() {
    // tyre smoke / rain spray particles
    const smokeTex = glowTexture();
    this.particles = [];
    this.smokeGroup = new THREE.Group();
    for (let i = 0; i < 160; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0xdddddd, transparent: true, opacity: 0, depthWrite: false }));
      m.visible = false;
      this.smokeGroup.add(m);
      this.particles.push({ s: m, life: 0, max: 1, vx: 0, vy: 0, vz: 0, grow: 1 });
    }
    this.scene.add(this.smokeGroup);
    this.pi = 0;
    // skid marks: a ring buffer of quads
    const MAX = 2400;
    this.skidMax = MAX;
    const pos = new Float32Array(MAX * 4 * 3);
    const idx = [];
    for (let q = 0; q < MAX; q++) { const v = q * 4; idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setIndex(idx);
    this.skid = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.skid.frustumCulled = false;
    this.skid.renderOrder = 2;
    this.scene.add(this.skid);
    this.skidQ = 0;
    this.lastSkid = new Map();
    // nitro flames on the player's car
    this.flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0x66aaff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    this.flame.scale.set(1.2, 1.2, 1);
    const L = this.player.car.dims.length;
    this.flame.position.set(0, 0.35, -L / 2 - 0.35);
    this.flame.visible = false;
    this.player.model.body.add(this.flame);
  }

  emit(x, y, z, color, size, life, vy = 0.8, alpha = 0.45) {
    const p = this.particles[this.pi];
    this.pi = (this.pi + 1) % this.particles.length;
    p.s.visible = true;
    p.s.position.set(x, y, z);
    p.s.material.color.set(color);
    p.s.scale.set(size, size, 1);
    p.life = 0; p.max = life;
    p.vx = (Math.random() - 0.5) * 1.5; p.vy = vy; p.vz = (Math.random() - 0.5) * 1.5;
    p.size = size;
    p.alpha = alpha;
  }

  addSkid(c, wheelIdx, x, z) {
    if (c.air) { this.lastSkid.delete(c.name + wheelIdx); return; }
    const y = (c.y || 0) + 0.045;
    const key = c.name + wheelIdx;
    const last = this.lastSkid.get(key);
    this.lastSkid.set(key, { x, z, t: this.t });
    if (!last || this.t - last.t > 0.1) return;
    const dx = x - last.x, dz = z - last.z;
    const l = Math.hypot(dx, dz);
    if (l < 0.05) return;
    const nx = (-dz / l) * 0.12, nz = (dx / l) * 0.12;
    const a = this.skid.geometry.attributes.position.array;
    const o = this.skidQ * 12;
    a.set([last.x + nx, y, last.z + nz, last.x - nx, y, last.z - nz, x + nx, y, z + nz, x - nx, y, z - nz], o);
    this.skidQ = (this.skidQ + 1) % this.skidMax;
    this.skid.geometry.attributes.position.needsUpdate = true;
  }

  // ------------------------------------------------------------------------------------------- update
  update(dt) {
    dt = Math.min(dt, 0.05);
    if (this.state === "loading") return;
    if (wasPressed("Escape") || wasPressed("KeyP")) {
      if (this.state === "paused") this.resume(); else if (this.state !== "results") this.pause();
    }
    if (this.state === "paused" || this.state === "results") { this.renderFrame(); return; }
    this.t += dt;
    if (wasPressed("KeyC")) this.camMode = (this.camMode + 1) % 3;

    if (this.state === "intro" && this.t > 2.4) { this.state = "countdown"; this.t = 0; }
    if (this.state === "countdown") {
      const n = Math.min(5, Math.floor(this.t / 0.75));
      if (n !== this.lightsShown) { this.lightsShown = n; if (n > 0 && n <= 5) { this.track.setStartLights(n); audio.beep(520, 0.15, 0.25); } }
      if (this.t > 4.4) {
        this.track.setStartLights(0, true);
        audio.beep(1040, 0.5, 0.3);
        this.ui.message("GO!", 1.2, "go");
        this.ui.controlsCard(false);
        this.state = "racing";
        this.raceTime = 0;
        this.cars.forEach((c) => (c.lapStart = 0));
        setTimeout(() => this.track.setStartLights(0), 3000);
      }
    }
    const racing = this.state === "racing" || this.state === "finished";
    if (racing) this.raceTime += dt;

    if (this.storm) {
      this.windAngle += dt * 0.05;
      const g = Math.max(0, Math.sin(this.t * 0.35) * Math.sin(this.t * 1.1 + 1) * 1.4);
      this.gust = Math.min(1, g) * (this.tunnelF > 0.5 ? 0 : 1);
      this.env.gust = this.gust;
      audio.setWind(this.gust);
      if (this.gust > 0.85 && !this.gustWarned && racing) { this.ui.toast("💨 Strong wind! Hold on"); this.gustWarned = true; }
      if (this.gust < 0.3) this.gustWarned = false;
    }
    // driving inputs
    const pin = readDriving(dt);
    const sub = 2, h = dt / sub;
    for (let s = 0; s < sub; s++) {
      for (const c of this.cars) {
        if (c.out) continue;
        let input;
        if (c.player && !c.finished && racing && window.__autopilot) input = (c.ai ||= new AIDriver(c.phys, this.track, "hard", 5)).update(h, c, this.active, 0);
        else if (c.player && !c.finished) input = racing ? pin : { hold: true, rev: pin.throttle, throttle: pin.throttle, brake: 0, steer: 0 };
        else if (racing && c.ai) input = c.ai.update(h, c, this.active, c.boss ? 0 : this.track.ahead(this.player.idx, c.idx) + (c.lap - this.player.lap) * this.track.length);
        else if (c.player && c.finished) input = c.ai ? c.ai.update(h, c, this.cars, 0) : (c.ai = new AIDriver(c.phys, this.track, "medium", 9)).update(h, c, this.cars, 0);
        else input = { hold: true, rev: Math.random() * 0.4, throttle: 0, brake: 0, steer: 0 };
        const offroad = Math.abs(c.lat) > this.track.halfW + 1.3 && !this.track.inTunnel(c.idx);
        const puddle = this.wet ? this.track.puddleAt(c.idx, c.lat) : 0;
        c.puddle = puddle;
        let grip = this.surfGrip * (offroad ? 0.75 : 1) * (1 - 0.55 * Math.min(1, puddle * 2));
        if (puddle > 0 && c.phys.vF > 5) c.phys.vF -= Math.min(c.phys.vF, 4 * h * c.phys.vF / 30);
        if (this.storm && racing) {
          // typhoon gusts push the car sideways (lighter cars more)
          const push = this.gust * 2.6 * Math.sqrt(1500 / c.car.specs.weightKg) * h;
          c.phys.impulse(Math.cos(this.windAngle) * push, Math.sin(this.windAngle) * push);
        }
        c.phys.step(h, input, { grip, offroad, air: c.air });
        c.input = input;
        c.offroad = offroad;
      }
      this.collisions();
      this.vertical(h);
    }
    if (wasPressed("KeyR") && racing) this.resetCar(this.player);
    if (this.coins) this.updateCoins(dt);
    if (this.wet && racing) this.track.updatePuddles(dt);
    // tunnel: dim the daylight, switch headlights on
    const inT = this.track.inTunnel(this.track.locate(this.camera.position.x, this.camera.position.z, this.player.idx).idx) && this.camera.position.y < 8;
    this.tunnelF += ((inT ? 1 : 0) - this.tunnelF) * Math.min(1, dt * 4);
    this.env.setTunnel(this.tunnelF);
    this.spot.intensity = this.env.lightsOn || this.tunnelF > 0.3 ? 60 : 0;
    for (const c of this.cars) {
      const on = this.env.lightsOn || this.track.inTunnel(c.idx);
      if (on !== c.lightsOn) { c.lightsOn = on; c.model.setHeadlights(on); }
    }
    this.updateCars(dt);
    this.updateRaceLogic(dt);
    this.updateEffects(dt);
    this.updateCamera(dt);
    this.env.update(dt, { x: this.player.phys.x, z: this.player.phys.z }, this.camera.position);
    this.track.update(dt);
    const p = this.player.phys;
    audio.updateEngine({ rpm: p.rpm, throttle: this.player.input ? this.player.input.throttle || 0 : 0, speed: p.speed, slip: p.slip, nitro: p.nitroOn, grass: this.player.offroad, gear: p.gear, wet: this.wet });
    audio.setReverb(this.tunnelF);
    this.updateRivalSound();
    this.ui.updateHud(this);
    this.renderFrame();
  }

  /** the nearest rival engines: distance, left/right and approach speed, seen from the camera */
  updateRivalSound() {
    const cam = this.camera, cp = cam.position;
    const e = cam.matrixWorld.elements, rx = e[0], rz = e[2];
    const P = this.player.phys;
    const list = [];
    for (const c of this.cars) {
      if (c.player || c.out) continue;
      const dx = c.phys.x - cp.x, dz = c.phys.z - cp.z, d = Math.hypot(dx, dz);
      if (d > 140) continue;
      const nx = dx / Math.max(1, d), nz = dz / Math.max(1, d);
      const closing = -((c.phys.vx - P.vx) * nx + (c.phys.vz - P.vz) * nz);
      list.push({ key: c.name, id: c.car.id, electric: !!c.car.electric, rpm: c.phys.rpm, dist: d, pan: nx * rx + nz * rz, closing });
    }
    list.sort((a, b) => a.dist - b.dist);
    audio.updateOthers(list);
  }

  renderFrame() {
    if (this.skipRender) return;
    if (this.composer) this.composer.render(); else this.r.render(this.scene, this.camera);
  }

  /** Height: follow the road, fly off the jump and bridge crests, land with a bump. */
  vertical(h) {
    const tr = this.track;
    for (const c of this.cars) {
      if (c.out) continue;
      const p = c.phys;
      const g = tr.groundAt(c.idx, p.x, p.z, c.lat);
      if (c.y === undefined) { c.y = g; c.vy = 0; c.air = false; c.airT = 0; c.lastG = g; }
      if (c.air) {
        c.vy -= 9.81 * h;
        c.y += c.vy * h;
        c.airT += h;
        if (c.y <= g) {
          const hit = -c.vy;
          c.y = g; c.vy = 0; c.air = false;
          if (c.player) {
            if (hit > 3) { audio.land(hit / 6); this.shake = Math.min(1, hit / 10); }
            if (c.airT > 0.55) { this.ui.toast(`Big air! ${c.airT.toFixed(1)} s ✈️`); this.airCount++; }
            this.airMax = Math.max(this.airMax, c.airT);
          }
          c.airT = 0;
        }
      } else {
        const vg = (g - c.lastG) / h; // how fast the road moves up or down under the car
        if (vg < c.vy - 9.81 * h * 1.6 && c.vy > 0.5) { c.air = true; c.airT = 0; } // road falls away faster than gravity: take off
        else { c.y = g; c.vy = Math.max(-20, Math.min(20, vg)); }
      }
      c.lastG = g;
    }
  }

  collisions() {
    const tr = this.track;
    for (const c of this.active) {
      const loc = tr.locate(c.phys.x, c.phys.z, c.idx);
      c.idx = loc.idx; c.lat = loc.lat;
      const lim = tr.wallAt[c.idx] - c.car.dims.width / 2 - 0.1;
      if (Math.abs(c.lat) > lim) {
        const s = Math.sign(c.lat), nx = tr.nx[c.idx] * s, nz = tr.nz[c.idx] * s;
        const over = Math.abs(c.lat) - lim;
        c.phys.x -= nx * over; c.phys.z -= nz * over;
        const vn = c.phys.vx * nx + c.phys.vz * nz;
        if (vn > 0) {
          c.phys.impulse(-nx * vn * 1.35, -nz * vn * 1.35);
          c.phys.vF *= 1 - Math.min(0.35, vn * 0.025);
          if (c.player && vn > 3) { audio.thump(vn / 8); this.shake = Math.min(1, vn / 15); if (this.state === "racing") this.wallHits++; }
        }
        c.lat = s * lim;
      }
    }
    // car to car: two circles per car
    const cs = this.active;
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const A = cs[i].phys, B = cs[j].phys;
      if (Math.abs((cs[i].y || 0) - (cs[j].y || 0)) > 2.5) continue;
      const dx0 = B.x - A.x, dz0 = B.z - A.z;
      if (dx0 * dx0 + dz0 * dz0 > 49) continue;
      for (const oa of [-1.15, 1.15]) for (const ob of [-1.15, 1.15]) {
        const ax = A.x + A.fx * oa, az = A.z + A.fz * oa, bx = B.x + B.fx * ob, bz = B.z + B.fz * ob;
        const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz), rad = 2.0;
        if (d < rad && d > 1e-4) {
          const nx = dx / d, nz = dz / d, push = (rad - d) / 2;
          A.x -= nx * push; A.z -= nz * push; B.x += nx * push; B.z += nz * push;
          const rv = (B.vx - A.vx) * nx + (B.vz - A.vz) * nz;
          if (rv < 0) {
            const ma = cs[i].car.specs.weightKg, mb = cs[j].car.specs.weightKg;
            const jimp = (-1.3 * rv) / (1 / ma + 1 / mb);
            A.impulse((-jimp / ma) * nx, (-jimp / ma) * nz);
            B.impulse((jimp / mb) * nx, (jimp / mb) * nz);
            if ((cs[i].player || cs[j].player) && -rv > 2.5) { audio.thump(-rv / 10); this.shake = Math.min(1, -rv / 12); }
          }
        }
      }
    }
  }

  resetCar(c) {
    const pose = this.track.pose(c.idx, 0);
    c.phys.reset(pose.x, pose.z, pose.yaw);
    c.phys.nitro = 0.5;
    if (c.ai) c.ai.stuck = 0;
  }

  get active() { return this._active || this.cars; }

  updateCars(dt) {
    for (const c of this.cars) {
      if (c.out) continue;
      const p = c.phys, m = c.model;
      m.group.position.set(p.x, c.y || 0, p.z);
      m.group.rotation.order = "YXZ";
      m.group.rotation.y = p.yaw;
      // nose follows the road slope; in the air it tips slowly with the flight path
      const along = Math.cos(Math.atan2(p.fx, p.fz) - Math.atan2(this.track.tx[c.idx], this.track.tz[c.idx]));
      const slopeT = c.air ? Math.atan2(c.vy, Math.max(8, p.speed)) * 0.6 : Math.atan(this.track.slopeAt(c.idx) * along);
      c.pitchV = (c.pitchV || 0) + (slopeT - (c.pitchV || 0)) * Math.min(1, dt * (c.air ? 3 : 12));
      m.group.rotation.x = -c.pitchV;
      m.body.rotation.x = p.pitch;
      m.body.rotation.z = p.roll;
      for (const w of m.wheels) {
        w.spin.rotation.x = p.wheelSpin;
        if (w.front) w.pivot.rotation.y = p.steerAngle;
      }
      m.setBrake(!!(c.input && c.input.brake > 0.1 && p.vF > 0.5));
      if (c.ai && c.ai.stuck > 3) this.resetCar(c);
    }
    this.flame.visible = this.player.phys.nitroOn;
    if (this.flame.visible) { const s = 1 + Math.random() * 0.6; this.flame.scale.set(s, s, 1); }
  }

  updateRaceLogic(dt) {
    if (this.state !== "racing" && this.state !== "finished") return;
    const tr = this.track, N = tr.N;
    for (const c of this.cars) {
      if (c.out) continue;
      if (c.prevIdx === undefined) c.prevIdx = c.idx;
      if (c.idx > N * 0.4 && c.idx < N * 0.6) c.armed = true;
      if (c.prevIdx > N * 0.85 && c.idx < N * 0.15 && c.armed) {
        c.lap += 1;
        c.armed = false;
        if (c.lap >= 1) {
          const lt = this.raceTime - c.lapStart;
          c.lastLap = lt;
          if (lt < c.bestLap) c.bestLap = lt;
          if (c.player) this.onPlayerLap(c, lt);
        }
        c.lapStart = this.raceTime;
        if (c.lap >= this.opts.laps && !c.finished) {
          c.finished = true;
          c.finishTime = this.raceTime;
          if (c.player) this.onPlayerFinish();
        }
      } else if (c.prevIdx < N * 0.15 && c.idx > N * 0.85 && c.lap >= 0 && !c.armed) {
        c.lap -= 1; // reversed back over the line
        c.armed = true;
      }
      c.prevIdx = c.idx;
      c.progress = c.lap * N + c.idx;
    }
    // positions
    const order = [...this.cars].sort((a, b) => {
      const ao = a.out || a.knocked, bo = b.out || b.knocked;
      if (ao || bo) return (ao ? 1 : 0) - (bo ? 1 : 0) || (b.outAt || 0) - (a.outAt || 0);
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
    order.forEach((c, i) => (c.pos = i + 1));
    this.order = order;
    if (this.state === "racing" && this.raceTime > 8 && this.cars.length > 1) this.worstPos = Math.max(this.worstPos, this.player.pos);
    if (this.mode === "elim" && this.state === "racing") this.updateElimination(dt, order);
    // wrong way
    const P = this.player;
    const along = P.phys.vx * tr.tx[P.idx] + P.phys.vz * tr.tz[P.idx];
    P.wrongWay = along < -4 ? P.wrongWay + dt : 0;
    if (P.wrongWay > 1.2 && this.msgTimer <= 0) { this.ui.message("Wrong way! Turn around", 1.5, "warn"); this.msgTimer = 2; }
    this.msgTimer -= dt;
    // drift score
    if (P.phys.drifting && !P.offroad) {
      this.driftScore = (this.driftScore || 0) + P.phys.slip * dt * 10;
      this.driftRun = (this.driftRun || 0) + P.phys.slip * dt * 10;
    } else if (this.driftRun > 40) {
      this.ui.toast(`Drift! +${Math.round(this.driftRun)} pts · nitro refilled`);
      this.driftRun = 0;
    } else this.driftRun = 0;
  }

  onPlayerLap(c, lt) {
    const laps = this.opts.laps;
    if (c.lap === laps - 1) { this.ui.message("Final lap!", 1.8); audio.chime(); }
    else if (c.lap < laps) this.ui.toast(`Lap ${c.lap}: ${fmt(lt)}`);
  }

  onPlayerFinish() {
    this.state = "finished";
    audio.chime();
    const solo = this.cars.length === 1;
    const msg = this.player.knocked ? `Knocked out! P${this.player.pos}` : solo ? "Finished! 🏁" : this.player.pos === 1 ? "YOU WIN! 🏆" : `Finished P${this.player.pos}`;
    this.ui.message(msg, 3, !this.player.knocked && (solo || this.player.pos === 1) ? "go" : this.player.knocked ? "warn" : "");
    this.finishT = this.t;
    setTimeout(() => this.showResults(), 3500);
  }

  showResults() {
    if (this.state === "results") return;
    this.state = "results";
    const el = this.raceTime;
    const res = this.cars.map((c) => {
      let time = c.finishTime;
      if (!c.finished) {
        const done = Math.max(1, c.progress);
        const total = this.opts.laps * this.track.N;
        time = el + ((total - done) / done) * el;
      }
      return { name: c.name, car: c.car.name, player: c.player, time, best: c.bestLap, color: c.color, boss: c.boss, out: c.out || c.knocked, outAt: c.outAt || 0, label: c.out || c.knocked ? `Out (${c.outAt}${["st", "nd", "rd"][c.outAt - 1] || "th"})` : null };
    }).sort((a, b) => (this.mode === "elim" ? (a.out ? 1 : 0) - (b.out ? 1 : 0) || b.outAt - a.outAt || a.time - b.time : a.time - b.time));
    const pos = res.findIndex((r) => r.player) + 1;
    const prevBest = this.opts.player.best[this.track.id] || Infinity;
    const best = this.player.bestLap;
    const record = best < prevBest;
    const drift = Math.round(this.driftScore || 0);
    const o = this.opts;
    const coins = o.testDrive || o.event ? 0 : REWARDS[pos - 1] + (record ? 25 : 0) + Math.min(50, Math.floor(drift / 40) * 5);
    const me = res[pos - 1], bossR = res.find((r) => r.boss);
    const bossGap = bossR ? Math.max(0, me.time - bossR.time) : 0;
    const score = raceScore({ pos, drift, record, difficulty: o.difficulty, laps: o.laps });
    audio.stopEngine();
    audio.setRainSound(false);
    audio.setWind(0);
    audio.playMusic(pos <= 3 ? "win" : "menu");
    audio.duckMusic(1);
    this.ui.showResults({
      res, pos, coins, record, best, drift, score, laps: o.laps, track: this.track.id, car: this.player.car.name,
      difficulty: o.difficulty, time: o.time, weather: o.weather, testDrive: !!o.testDrive,
      raceTime: res[pos - 1].time, mode: this.mode, event: o.event, solo: this.cars.length === 1,
      bossGap, coinsGot: this.coinsGot, coinsTotal: this.coins ? this.coins.length : 0, wallHits: this.wallHits,
      worstPos: this.worstPos, airMax: this.airMax, airCount: this.airCount, field: this.cars.length,
    });
  }

  // ------------------------------------------------------------------------------------- elimination
  updateElimination(dt, order) {
    this.elimT += dt;
    const left = order.filter((c) => !c.out && !c.knocked);
    this.elimLeft = Math.max(0, 25 - this.elimT);
    if (this.elimT < 25 || left.length < 2) return;
    this.elimT = 0;
    const last = left[left.length - 1];
    last.outAt = ++this.outCount;
    if (!last.player) { last.out = true; this._active = this.cars.filter((c) => !c.out); }
    audio.beep(220, 0.4, 0.3);
    if (last.player) {
      // the player's car stays on screen (it drives itself), but is out of the race
      last.knocked = true;
      this.player.pos = left.length;
      this.player.finished = true;
      this.player.finishTime = this.raceTime;
      this.onPlayerFinish();
      return;
    }
    last.model.group.visible = false;
    this.ui.message(`💥 ${last.name} is out!`, 1.8, "warn");
    if (this._active.length === 1) {
      this.player.finished = true;
      this.player.finishTime = this.raceTime;
      this.player.pos = 1;
      this.onPlayerFinish();
    }
  }

  // ---------------------------------------------------------------------------------------- coin rush
  buildCoins(count) {
    const tr = this.track;
    const geo = new THREE.CylinderGeometry(0.75, 0.75, 0.16, 24);
    geo.rotateZ(Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffc300, emissive: 0x8a5a00, emissiveIntensity: 0.6, metalness: 0.9, roughness: 0.25 });
    this.coins = [];
    this.coinGroup = new THREE.Group();
    const start = Math.floor(tr.N * 0.03);
    for (let i = 0; i < count; i++) {
      const idx = (start + Math.floor((i * tr.N) / count)) % tr.N;
      const lat = Math.sin(i * 0.9) * (tr.halfW - 2.2);
      const x = tr.px[idx] + tr.nx[idx] * lat, z = tr.pz[idx] + tr.nz[idx] * lat;
      const y = tr.groundAt(idx, x, z, lat) + 1.1;
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.y = i;
      this.coinGroup.add(m);
      this.coins.push({ m, x, y, z, got: false });
    }
    this.scene.add(this.coinGroup);
  }

  updateCoins(dt) {
    const P = this.player, p = P.phys, py = (P.y || 0) + 0.8;
    for (const c of this.coins) {
      if (c.got) { if (c.m.visible) { c.m.position.y += dt * 6; c.m.scale.multiplyScalar(1 - dt * 4); if (c.m.scale.x < 0.1) c.m.visible = false; } continue; }
      c.m.rotation.y += dt * 3;
      if (this.state !== "racing") continue;
      const dx = c.x - p.x, dz = c.z - p.z;
      if (dx * dx + dz * dz < 6.25 && Math.abs(c.y - py) < 2.6) {
        c.got = true;
        this.coinsGot++;
        audio.coin();
      }
    }
  }

  /** One line for the HUD that says how this event is going. */
  objective() {
    const o = this.opts, ev = o.event;
    if (this.mode === "elim") return this.state === "racing" ? `💥 Last car out in <b>${Math.ceil(this.elimLeft ?? 25)}</b> s · ${this.active.length} cars left` : "💥 Elimination";
    if (this.mode === "coins") return `🪙 Coins <b>${this.coinsGot}</b> / ${this.coins.length}` + (ev ? ` · ⭐⭐⭐ at ${ev.goals[2]}` : "");
    if (this.mode === "drift") {
      const d = Math.round(this.driftScore || 0);
      if (!ev) return `🌀 Drift <b>${d.toLocaleString()}</b>`;
      const k = ev.goals.findIndex((g) => d < g);
      return `🌀 Drift <b>${d.toLocaleString()}</b> · ` + (k < 0 ? "⭐⭐⭐ done!" : `next ⭐ at ${ev.goals[k].toLocaleString()}`);
    }
    if (this.mode === "time" && ev) {
      const best = this.player.bestLap, k = ev.goals.findIndex((g) => !(best <= g));
      return `⏱️ Best lap <b>${fmt(best)}</b> · ` + (k < 0 ? "⭐⭐⭐ done!" : `${"⭐".repeat(k + 1)} under ${fmt(ev.goals[k])}`);
    }
    if (this.mode === "boss" && ev) return `👑 Beat ${ev.boss.avatar} ${esc2(ev.boss.name)}`;
    return "";
  }

  pause() { this.prevState = this.state; this.state = "paused"; this.ui.pause(true); audio.stopEngine(); }
  resume() { this.state = this.prevState; this.ui.pause(false); audio.startEngine(this.player.car); }

  updateEffects(dt) {
    for (const c of this.cars) {
      if (c.out) continue;
      const p = c.phys;
      const sliding = (p.slip > 3 && p.speed > 8) || (c.input && c.input.handbrake && p.speed > 6);
      const near = Math.hypot(p.x - this.camera.position.x, p.z - this.camera.position.z) < 120;
      if (!near) continue;
      const rearX = p.x - p.fx * this.wbHalf(c), rearZ = p.z - p.fz * this.wbHalf(c);
      const tw = c.car.dims.width * 0.42;
      const cy = c.y || 0;
      if (c.puddle > 0.05 && p.speed > 6 && !c.air) {
        // splash!
        for (let k = 0; k < 3; k++) this.emit(p.x + p.rx * tw * (k - 1) * 1.6, cy + 0.4, p.z + p.rz * tw * (k - 1) * 1.6, 0xd6e4f0, 2 + Math.random() * 1.5, 0.7, 2.5 + p.speed * 0.05, 0.5);
        if (c.player && !c.wasPuddle) { audio.splash(Math.min(1.5, p.speed / 25)); this.shake = Math.max(this.shake, 0.25); }
      }
      c.wasPuddle = c.puddle > 0.05;
      if (c.air) continue;
      for (const s of [-1, 1]) {
        const wx = rearX + p.rx * tw * s, wz = rearZ + p.rz * tw * s;
        if (sliding && !c.offroad) {
          this.addSkid(c, s, wx, wz);
          if (Math.random() < 0.6) this.emit(wx, cy + 0.4, wz, this.env.lightsOn ? 0x8a8f96 : 0xd9d9d9, 1.6 + Math.random(), 1.4, 0.8, this.env.lightsOn ? 0.3 : 0.45);
        } else this.lastSkid.delete(c.name + s);
        if (c.offroad && p.speed > 6 && Math.random() < 0.35) this.emit(wx, cy + 0.3, wz, 0x8a6b45, 1.2, 0.9, 1.2);
        if (this.wet && p.speed > 12 && Math.random() < 0.35) this.emit(wx - p.fx * 0.5, cy + 0.3, wz - p.fz * 0.5, this.env.lightsOn ? 0x5a6068 : 0xb8c0c8, 1.3, 0.5, 1.5, 0.25);
      }
    }
    for (const q of this.particles) {
      if (!q.s.visible) continue;
      q.life += dt;
      const f = q.life / q.max;
      if (f >= 1) { q.s.visible = false; continue; }
      q.s.position.x += q.vx * dt; q.s.position.y += q.vy * dt; q.s.position.z += q.vz * dt;
      const sz = q.size * (1 + f * 2.5);
      q.s.scale.set(sz, sz, 1);
      q.s.material.opacity = q.alpha * (1 - f);
    }
  }

  wbHalf(c) { return c.car.dims.wheelbase / 2; }

  updateCamera(dt) {
    const p = this.player.phys, cam = this.camera;
    const f = new THREE.Vector3(p.fx, 0, p.fz);
    const pos = new THREE.Vector3(p.x, this.player.y || 0, p.z);
    const H = this.player.car.dims.height;
    let want, look;
    if (this.state === "intro") {
      const a = this.t * 0.9 + 0.6;
      want = pos.clone().add(new THREE.Vector3(Math.sin(p.yaw + a) * 9, 2.4 + this.t * 0.3, Math.cos(p.yaw + a) * 9));
      look = pos.clone().add(new THREE.Vector3(0, 0.8, 0));
      if (!this.camReady) { cam.position.copy(want); this.camReady = true; } else cam.position.lerp(want, 1 - Math.exp(-dt * 4));
      cam.lookAt(look);
      cam.fov = 55;
      cam.updateProjectionMatrix();
      return;
    }
    if (this.state === "finished" || this.state === "results") {
      const a = (this.t - (this.finishT || 0)) * 0.35;
      want = pos.clone().add(new THREE.Vector3(Math.sin(a) * 10, 3.5, Math.cos(a) * 10));
      cam.position.lerp(want, 1 - Math.exp(-dt * 2));
      cam.lookAt(pos.clone().add(new THREE.Vector3(0, 1, 0)));
      return;
    }
    const spd = Math.max(0, p.vF);
    if (this.camMode === 2) { // bonnet camera
      want = pos.clone().add(f.clone().multiplyScalar(0.4)).add(new THREE.Vector3(0, H * 0.82 + 0.2, 0));
      look = want.clone().add(f.clone().multiplyScalar(20)).add(new THREE.Vector3(0, -0.6, 0));
      cam.position.copy(want);
    } else {
      const far = this.camMode === 1;
      const back = (far ? 9.5 : 6.4) + spd * 0.025;
      const up = (far ? 3.6 : 2.25) + H * 0.25;
      // the chase camera swings out slightly in drifts
      const vdir = new THREE.Vector3(p.vx, 0, p.vz);
      const dir = vdir.length() > 4 ? f.clone().lerp(vdir.normalize(), 0.3).normalize() : f;
      want = pos.clone().add(dir.clone().multiplyScalar(-back)).add(new THREE.Vector3(0, up, 0));
      look = pos.clone().add(f.clone().multiplyScalar(4)).add(new THREE.Vector3(0, 1.0, 0));
      cam.position.lerp(want, 1 - Math.exp(-dt * 7));
    }
    if (this.shake > 0) {
      cam.position.add(new THREE.Vector3((Math.random() - 0.5) * this.shake * 0.4, (Math.random() - 0.5) * this.shake * 0.3, 0));
      this.shake = Math.max(0, this.shake - dt * 2.5);
    }
    if (p.nitroOn) cam.position.add(new THREE.Vector3((Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.05, 0));
    cam.lookAt(look);
    const fovT = 62 + Math.min(14, spd * 0.16) + (p.nitroOn ? 7 : 0);
    cam.fov += (fovT - cam.fov) * Math.min(1, dt * 3);
    cam.updateProjectionMatrix();
  }

  dispose() {
    audio.stopEngine();
    audio.setRainSound(false);
    audio.setWind(0);
    this.cars?.forEach((c) => c.model.dispose());
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.map?.dispose(); m.dispose(); });
    });
    this.env?.envMap?.dispose();
    this.composer?.dispose?.();
  }
}

function esc2(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

export function fmt(s) {
  if (!isFinite(s)) return "--:--.--";
  const m = Math.floor(s / 60), r = s - m * 60;
  return `${m}:${r < 10 ? "0" : ""}${r.toFixed(2)}`;
}
