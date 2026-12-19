// A race track built from a definition in data/tracks.js: centre line, heights (bridges, overpass, dunes,
// jumps), walls, road and kerbs, tunnels, the start gantry, lamps and rain puddles.
// Theme scenery (grandstands, skyscrapers, mesas, ocean...) lives in scenery.js.
import * as THREE from "three";
import { glowTexture } from "./cars3d.js";
import { TRACKS, trackById } from "./data/tracks.js";
import { buildScenery, THEMES } from "./scenery.js";

export { TRACKS };

export function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function noise(g, w, h, base, spread, count, r = rng(7), size = 2) {
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < count; i++) {
    const v = Math.floor((r() - 0.5) * spread);
    g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 255})`;
    g.fillRect(r() * w, r() * h, size * r() + 0.5, size * r() + 0.5);
  }
}

export class Track {
  constructor(id = "gp") {
    this.def = typeof id === "string" ? trackById(id) : id;
    this.id = this.def.id;
    this.theme = THEMES[this.def.theme] || THEMES.gp;
    this.halfW = this.def.halfW || 8;
    this.wallOff = this.halfW + (this.def.runoff ?? 10.5);
    this.step = 2; // metres between samples
    this.build();
    this.buildFeatures();
    this.group = new THREE.Group();
    this.gantryLights = [];
    this.lampGlows = [];
    this.lampPools = [];
  }

  build() {
    const pts = this.def.control.map(([x, z]) => new THREE.Vector3(x, 0, z));
    const curve = new THREE.CatmullRomCurve3(pts, true, "centripetal");
    const len = curve.getLength();
    const n = Math.round(len / this.step);
    this.N = n;
    this.length = len;
    const sp = curve.getSpacedPoints(n);
    this.px = new Float32Array(n); this.pz = new Float32Array(n);
    this.tx = new Float32Array(n); this.tz = new Float32Array(n);
    this.nx = new Float32Array(n); this.nz = new Float32Array(n);
    this.curv = new Float32Array(n);
    for (let i = 0; i < n; i++) { this.px[i] = sp[i].x; this.pz[i] = sp[i].z; }
    for (let i = 0; i < n; i++) {
      const a = (i - 1 + n) % n, b = (i + 1) % n;
      let tx = this.px[b] - this.px[a], tz = this.pz[b] - this.pz[a];
      const l = Math.hypot(tx, tz);
      tx /= l; tz /= l;
      this.tx[i] = tx; this.tz[i] = tz;
      this.nx[i] = -tz; this.nz[i] = tx; // right-hand side
    }
    for (let i = 0; i < n; i++) {
      const a = (i - 3 + n) % n, b = (i + 3) % n;
      const h1 = Math.atan2(this.tx[a], this.tz[a]), h2 = Math.atan2(this.tx[b], this.tz[b]);
      let d = h2 - h1;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      this.curv[i] = d / (6 * this.step);
    }
    const c2 = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let k = -4; k <= 4; k++) s += this.curv[(i + k + n) % n];
      c2[i] = s / 9;
    }
    this.curv = c2;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < n; i++) { minX = Math.min(minX, this.px[i]); maxX = Math.max(maxX, this.px[i]); minZ = Math.min(minZ, this.pz[i]); maxZ = Math.max(maxZ, this.pz[i]); }
    this.bounds = { minX, maxX, minZ, maxZ, cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2, r: Math.max(maxX - minX, maxZ - minZ) / 2 };
  }

  /** sample index of a feature position: metres from the start, or the nearest point to [x, z] */
  featureIdx(f, key = "pt", metresKey = "at") {
    if (f[key]) return this.locate(f[key][0], f[key][1]).idx;
    return this.wrap(Math.round((f[metresKey] || 0) / this.step));
  }

  // ------------------------------------------------------------------------------ heights and zones
  waterAt(x, z) {
    const w = this.def.water;
    if (!w) return false;
    if (w.kind === "river") return (w.zMin === undefined || z > w.zMin - 4) && Math.abs(x - w.x(z)) < w.width / 2 + 3;
    return w.inside(x, z);
  }

  buildFeatures() {
    const n = this.N, d = this.def;
    this.hY = new Float32Array(n);
    this.zone = new Array(n).fill("normal");
    const hump = (c, H, plateau, ramp) => {
      for (let k = -(plateau + ramp); k <= plateau + ramp; k++) {
        const i = this.wrap(c + k), ak = Math.abs(k);
        const h = ak <= plateau ? H : H * 0.5 * (1 + Math.cos(Math.PI * (ak - plateau) / ramp));
        if (h >= this.hY[i]) this.hY[i] = h;
        if (ak <= plateau) this.zone[i] = "bridge";
        else if (this.zone[i] !== "bridge") this.zone[i] = "raised";
      }
    };
    // bridges over water: one per run of samples over the water
    this.bridges = [];
    if (d.water) {
      const wet = Array.from({ length: n }, (_, i) => this.waterAt(this.px[i], this.pz[i]));
      let start = -1;
      for (let k = 0; k <= n; k++) {
        const i = k % n;
        if (k < n && wet[i] && start < 0) start = k;
        if ((k === n || !wet[i]) && start >= 0) {
          const len = k - start;
          const c = this.wrap(start + Math.floor(len / 2));
          this.bridges.push({ c, half: Math.ceil(len / 2) + 6 });
          start = -1;
        }
      }
      for (const b of this.bridges) hump(b.c, d.bridgeH || 5.5, b.half, 34);
    }
    // figure-8: the second pass over the crossing goes over the first
    this.overpass = null;
    if (d.overpass) {
      let best = null;
      for (let i = 0; i < n; i += 1) for (let j = i + 120; j < n - 120 + i && j < n; j++) {
        const dd = Math.hypot(this.px[i] - this.px[j], this.pz[i] - this.pz[j]);
        if (dd < 4 && (!best || dd < best.d)) best = { i, j, d: dd };
      }
      if (best) {
        this.overpass = { lower: best.i, upper: best.j };
        const b = { c: best.j, half: 14 };
        this.bridges.push(b);
        hump(b.c, 8, b.half, 44);
      }
    }
    // dunes
    for (const h of d.hills || []) {
      const c = this.featureIdx(h), half = Math.round(h.len / 2 / this.step);
      for (let k = -half; k <= half; k++) {
        const i = this.wrap(c + k);
        if (this.zone[i] !== "normal") continue;
        this.hY[i] = h.h * 0.5 * (1 + Math.cos(Math.PI * k / half));
        this.zone[i] = "hill";
      }
    }
    // jump ramps
    this.jumps = [];
    for (const j of d.jumps || []) {
      const a = this.featureIdx(j), b = this.wrap(a + Math.round(j.len / this.step));
      this.jumps.push({ a, b, h: j.h });
      for (let k = 0; k <= b - a + (b < a ? n : 0); k++) {
        const i = this.wrap(a + k), f = k / (Math.round(j.len / this.step));
        this.hY[i] = j.h * Math.pow(f, 1.25);
        this.zone[i] = "jump";
      }
    }
    // tunnels
    this.tunnels = [];
    for (const t of d.tunnels || []) {
      let a = t.pt ? this.featureIdx(t) : this.featureIdx(t, "pt", "from");
      let b = t.pt2 ? this.featureIdx(t, "pt2") : this.featureIdx(t, "pt2", "to");
      if (this.ahead(a, b) < 0) [a, b] = [b, a];
      this.tunnels.push({ a, b, cover: t.cover });
      for (let k = 0; k <= this.ahead(a, b) / this.step; k++) this.zone[this.wrap(a + k)] = "tunnel";
    }
    // walls: close on bridges and in tunnels, wide elsewhere
    const target = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const z = this.zone[i];
      target[i] = z === "bridge" || z === "raised" ? this.halfW + 1.2 : z === "tunnel" ? this.halfW + 1.3 : this.wallOff;
    }
    this.wallAt = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let m = Infinity;
      for (let k = -10; k <= 10; k++) m = Math.min(m, target[this.wrap(i + k)] + Math.abs(k) * 0.9);
      this.wallAt[i] = Math.min(this.wallOff, m);
    }
  }

  /** ground height under a point near sample idx */
  groundAt(idx, x, z, lat) {
    const i = this.wrap(idx);
    const f = ((x - this.px[i]) * this.tx[i] + (z - this.pz[i]) * this.tz[i]) / this.step;
    const j = this.wrap(i + (f >= 0 ? 1 : -1));
    const h = this.hY[i] + (this.hY[j] - this.hY[i]) * Math.min(1, Math.abs(f));
    const off = Math.abs(lat) - this.halfW - 1.3;
    if (off > 0) {
      if (this.zone[i] === "jump") return 0;
      if (this.zone[i] === "hill") return Math.max(0, h - off / 3);
    }
    return h;
  }

  slopeAt(idx) {
    const a = this.wrap(idx - 1), b = this.wrap(idx + 1);
    return (this.hY[b] - this.hY[a]) / (2 * this.step);
  }

  inTunnel(idx) { return this.zone[this.wrap(idx)] === "tunnel"; }

  wrap(i) { return ((i % this.N) + this.N) % this.N; }
  idxAhead(i, metres) { return this.wrap(i + Math.round(metres / this.step)); }
  /** metres from index a forward to index b, in (-L/2, L/2] */
  ahead(a, b) {
    let d = (b - a) * this.step;
    if (d > this.length / 2) d -= this.length;
    if (d < -this.length / 2) d += this.length;
    return d;
  }

  /** nearest centre-line sample near a hint index */
  locate(x, z, hint = -1) {
    let best = -1, bd = Infinity;
    const scan = (i) => {
      const dx = x - this.px[i], dz = z - this.pz[i];
      const d = dx * dx + dz * dz;
      if (d < bd) { bd = d; best = i; }
    };
    if (hint >= 0) for (let k = -30; k <= 30; k++) scan(this.wrap(hint + k));
    if (hint < 0 || bd > 900) for (let i = 0; i < this.N; i++) scan(i);
    const lat = (x - this.px[best]) * this.nx[best] + (z - this.pz[best]) * this.nz[best];
    return { idx: best, lat };
  }

  pose(idx, lat = 0) {
    const i = this.wrap(idx);
    return { x: this.px[i] + this.nx[i] * lat, z: this.pz[i] + this.nz[i] * lat, yaw: Math.atan2(this.tx[i], this.tz[i]) };
  }

  gridSlot(k) {
    const row = Math.floor(k / 2), col = k % 2;
    const idx = this.wrap(-4 - row * 5 - col * 2);
    return this.pose(idx, col ? 3.5 : -3.5);
  }

  farFromTrack(x, z, min) {
    for (let i = 0; i < this.N; i += 4) {
      const dx = x - this.px[i], dz = z - this.pz[i];
      if (dx * dx + dz * dz < min * min) return false;
    }
    return true;
  }

  nearTunnel(x, z, d) {
    for (const t of this.tunnels) for (let k = 0; k <= this.ahead(t.a, t.b) / this.step; k += 4) {
      const i = this.wrap(t.a + k);
      if (Math.hypot(x - this.px[i], z - this.pz[i]) < d) return true;
    }
    return false;
  }

  /** a free spot for scenery: away from the track, tunnels and water */
  freeSpot(x, z, clear) {
    return this.farFromTrack(x, z, this.wallOff + clear) && !this.nearTunnel(x, z, 90) && !this.waterAt(x, z) && !this.waterAt(x + 12, z) && !this.waterAt(x - 12, z);
  }

  // ------------------------------------------------------------------------------------ geometry helpers
  /** a strip of quads along the track: pts(i) -> [x1,y1,z1, x2,y2,z2] for each sample */
  strip(pts, onlyIf, uvScale, mat, opts = {}) {
    const pos = [], uv = [], idx = [];
    let s = 0, vi = 0, open = false;
    const from = opts.from ?? 0, to = opts.to ?? this.N;
    const last = from + (to >= from ? to - from : to - from + this.N);
    for (let k = from; k <= last; k++) {
      const i = this.wrap(k);
      if (!onlyIf || onlyIf(i)) {
        const q = pts(i);
        pos.push(...q);
        uv.push(0, s / uvScale, 1, s / uvScale);
        if (open) idx.push(vi - 2, vi - 1, vi, vi - 1, vi + 1, vi);
        vi += 2; open = true;
      } else open = false;
      s += this.step;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    if (opts.up) {
      const nr = geo.attributes.normal;
      if (nr.count && nr.getY(0) < 0) { for (let q = 0; q < idx.length; q += 3) [idx[q + 1], idx[q + 2]] = [idx[q + 2], idx[q + 1]]; geo.setIndex(idx); geo.computeVertexNormals(); }
    }
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    m.castShadow = !!opts.shadow;
    this.group.add(m);
    return m;
  }

  at(i, lat, y) { return [this.px[i] + this.nx[i] * lat, y, this.pz[i] + this.nz[i] * lat]; }

  /** a flat shape (in lateral/up coordinates) standing across the track at sample i */
  across(i, geo, mat) {
    const m = new THREE.Mesh(geo, mat);
    const X = new THREE.Vector3(this.nx[i], 0, this.nz[i]), Y = new THREE.Vector3(0, 1, 0);
    const Z = new THREE.Vector3().crossVectors(X, Y);
    m.matrixAutoUpdate = false;
    m.matrix.makeBasis(X, Y, Z).setPosition(this.px[i], 0, this.pz[i]);
    this.group.add(m);
    return m;
  }

  // ------------------------------------------------------------------------------------------- scene
  createScene(env) {
    const g = this.group;
    const r = rng(42);
    const th = this.theme;

    const asphalt = canvasTex(512, 512, (c, w, h) => {
      noise(c, w, h, th.asphalt || "#3a3d42", 90, 26000, rng(3), 2);
      for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.08})`; c.fillRect(r() * w, r() * h, 20 + r() * 80, 6 + r() * 30); }
      c.fillStyle = th.line || "#c9cbcd";
      c.fillRect(0.035 * w, 0, 0.018 * w, h);
      c.fillRect(0.947 * w, 0, 0.018 * w, h);
      if (th.centreLine) { c.fillStyle = th.centreLine; c.fillRect(0.495 * w, 0, 0.012 * w, h * 0.5); }
    });
    const asphaltRough = canvasTex(256, 256, (c, w, h) => noise(c, w, h, "#d0d0d0", 120, 9000, rng(5), 2));
    const groundTex = canvasTex(512, 512, (c, w, h) => th.ground(c, w, h, rng(9)));
    const kerb = canvasTex(64, 64, (c, w, h) => {
      c.fillStyle = th.kerb[0]; c.fillRect(0, 0, w, h / 2);
      c.fillStyle = th.kerb[1]; c.fillRect(0, h / 2, w, h / 2);
    });
    const wallTex = canvasTex(256, 64, (c, w, h) => th.wall(c, w, h));

    // road and kerbs (they follow the track's height)
    this.roadMat = new THREE.MeshStandardMaterial({ map: asphalt, roughnessMap: asphaltRough, roughness: 0.9, metalness: 0.0 });
    this.strip((i) => [...this.at(i, -this.halfW, this.hY[i] + 0.02), ...this.at(i, this.halfW, this.hY[i] + 0.02)], null, 16, this.roadMat, { up: true });
    const kerbMat = new THREE.MeshStandardMaterial({ map: kerb, roughness: 0.7 });
    const isCorner = (i) => Math.abs(this.curv[i]) > 0.008 && this.zone[i] !== "tunnel";
    for (const s of [-1, 1]) {
      const a = s * this.halfW, b = s * (this.halfW + 1.3);
      this.strip((i) => [...this.at(i, Math.min(a, b), this.hY[i] + 0.04), ...this.at(i, Math.max(a, b), this.hY[i] + 0.04)], isCorner, 4, kerbMat, { up: true });
    }
    // ground
    const B = this.bounds;
    const size = B.r * 2 + 1800;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 }));
    groundTex.repeat.set(size / (th.groundRepeat || 13.6), size / (th.groundRepeat || 13.6));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(B.cx, 0, B.cz);
    ground.receiveShadow = true;
    g.add(ground);
    this.groundMat = ground.material;

    // walls (follow height; none in tunnels)
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8, side: THREE.DoubleSide });
    for (const side of [-1, 1]) {
      this.strip((i) => {
        const base = this.wallAt[i] < this.wallOff - 0.5 ? this.hY[i] : this.zone[i] === "hill" ? 0 : 0;
        const [x, , z] = this.at(i, side * this.wallAt[i], 0);
        return [x, base - 0.3, z, x, base + (th.wallH || 1.0), z];
      }, (i) => this.zone[i] !== "tunnel", 8, wallMat, { shadow: true });
    }

    // start line and grid
    const checker = canvasTex(256, 32, (c) => {
      for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { c.fillStyle = (x + y) % 2 ? "#111" : "#f5f5f5"; c.fillRect(x * 16, y * 16, 16, 16); }
    }, false);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(this.halfW * 2, 2), new THREE.MeshStandardMaterial({ map: checker, roughness: 0.8 }));
    const p0 = this.pose(0);
    line.rotation.x = -Math.PI / 2;
    line.rotation.z = p0.yaw + Math.PI / 2;
    line.position.set(p0.x, this.hY[0] + 0.035, p0.z);
    line.receiveShadow = true;
    g.add(line);
    const gridMat = new THREE.MeshBasicMaterial({ color: 0xeeeeee });
    for (let k = 0; k < 6; k++) {
      const gp = this.gridSlot(k);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.25), gridMat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = gp.yaw + Math.PI / 2;
      m.position.set(gp.x + Math.sin(gp.yaw) * 2.6, 0.036, gp.z + Math.cos(gp.yaw) * 2.6);
      g.add(m);
    }

    this.buildGantry(p0);
    this.buildLamps();
    this.buildHillsRing(r);
    if (this.def.water && this.def.water.kind === "river") this.buildRiver();
    this.buildRaised();
    this.buildDunes();
    for (const t of this.tunnels) this.buildTunnel(t);
    for (const j of this.jumps) this.buildJump(j);
    buildScenery(this, r);
    return g;
  }

  // ------------------------------------------------------------------------------------------ gantry
  buildGantry(p0) {
    const steel = new THREE.MeshStandardMaterial({ color: 0x2b2f36, metalness: 0.7, roughness: 0.4 });
    const gantry = new THREE.Group();
    const w = this.wallOff * 2;
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.8, 9, 0.8), steel);
      post.position.set(s * this.wallOff, 4.5, 0);
      post.castShadow = true;
      gantry.add(post);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(w, 1.6, 1.0), steel);
    beam.position.y = 8.4;
    beam.castShadow = true;
    gantry.add(beam);
    const text = this.def.banner || "RACING STARS";
    const col = this.theme.banner || ["#0b1d51", "#1f4fd6", "#ffd60a"];
    const banner = canvasTex(2048, 128, (c, W, H) => {
      const grd = c.createLinearGradient(0, 0, W, 0);
      grd.addColorStop(0, col[0]); grd.addColorStop(0.5, col[1]); grd.addColorStop(1, col[0]);
      c.fillStyle = grd; c.fillRect(0, 0, W, H);
      let size = 92;
      c.font = `900 ${size}px "Arial Black", Arial, "Hiragino Sans", "Noto Sans CJK JP", sans-serif`;
      while (c.measureText(text).width > W * 0.9 && size > 30) { size -= 2; c.font = `900 ${size}px "Arial Black", Arial, "Hiragino Sans", "Noto Sans CJK JP", sans-serif`; }
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillStyle = col[2]; c.fillText(text, W / 2, H / 2 + 4);
    }, false);
    const bw = Math.min(w * 0.82, 26);
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(bw, bw / 16), new THREE.MeshStandardMaterial({ map: banner, roughness: 0.6, emissive: 0xffffff, emissiveMap: banner, emissiveIntensity: 0.25 }));
    bm.position.set(0, 8.4, -0.52);
    bm.rotation.y = Math.PI;
    gantry.add(bm);
    const bm2 = bm.clone(); bm2.position.z = 0.52; bm2.rotation.y = 0; gantry.add(bm2);
    for (let k = 0; k < 5; k++) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.5), steel);
      pod.position.set((k - 2) * 1.3, 6.6, -0.6);
      gantry.add(pod);
      const mat = new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff0000, emissiveIntensity: 0 });
      for (const yy of [0.45, -0.45]) {
        const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), mat);
        lamp.position.set((k - 2) * 1.3, 6.6 + yy, -0.86);
        lamp.rotation.y = Math.PI;
        gantry.add(lamp);
      }
      this.gantryLights.push(mat);
    }
    gantry.position.set(p0.x, this.hY[0], p0.z);
    gantry.rotation.y = p0.yaw;
    this.group.add(gantry);
  }

  setStartLights(count, green = false) {
    this.gantryLights.forEach((m, k) => {
      m.emissive.set(green ? 0x00ff44 : 0xff0000);
      m.emissiveIntensity = green ? 3 : k < count ? 3 : 0;
    });
  }

  // ------------------------------------------------------------------------------------------- lamps
  buildLamps() {
    const th = this.theme;
    const poleGeo = new THREE.CylinderGeometry(0.12, 0.18, 10, 8);
    const headGeo = new THREE.BoxGeometry(1.6, 0.25, 0.6);
    const steel = new THREE.MeshStandardMaterial({ color: 0x6c757d, metalness: 0.6, roughness: 0.4 });
    this.lampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: th.lampColor || 0xfff1c1, emissiveIntensity: 0 });
    this.lampGlowMat = new THREE.SpriteMaterial({ map: glowTexture(), color: th.lampColor || 0xffe2a8, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    const poolMat = new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0xffd9a0, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false });
    const lamps = new THREE.Group();
    const every = th.lampEvery || 30;
    for (let i = 0; i < this.N; i += every) {
      if (this.zone[i] !== "normal" || this.wallAt[i] < this.wallOff - 0.5) continue;
      const side = th.lampBothSides ? 1 : (i / every) % 2 ? 1 : -1;
      for (const sd of th.lampBothSides ? [-1, 1] : [side]) {
        const off = (this.wallOff + 1.2) * sd;
        const [x, , z] = this.at(i, off, 0);
        const pole = new THREE.Mesh(poleGeo, steel);
        pole.position.set(x, 5, z);
        lamps.add(pole);
        const [hx, , hz] = this.at(i, off - sd * 2.5, 0);
        const head = new THREE.Mesh(headGeo, this.lampMat);
        head.position.set(hx, 9.9, hz);
        head.rotation.y = Math.atan2(this.tx[i], this.tz[i]);
        lamps.add(head);
        const gl = new THREE.Sprite(this.lampGlowMat);
        gl.position.set(hx, 9.6, hz);
        gl.scale.set(th.lampGlow || 6, th.lampGlow || 6, 1);
        lamps.add(gl);
        this.lampGlows.push(gl);
        const pool = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), poolMat);
        pool.rotation.x = -Math.PI / 2;
        const [px, , pz] = this.at(i, off * 0.45, 0);
        pool.position.set(px, 0.06, pz);
        lamps.add(pool);
        this.lampPools.push(pool);
      }
    }
    this.group.add(lamps);
    this.setLamps(false);
  }

  setLamps(on) {
    this.lampMat.emissiveIntensity = on ? 3 : 0;
    this.lampGlows.forEach((s) => (s.visible = on));
    this.lampPools.forEach((s) => (s.visible = on));
    if (this.onLamps) this.onLamps(on);
  }

  // ------------------------------------------------------------------------------- distant hills
  buildHillsRing(r) {
    const th = this.theme;
    const pos = [], col = [];
    const { cx, cz } = this.bounds;
    const c1 = new THREE.Color(th.hills[0]), c2 = new THREE.Color(th.hills[1]), c3 = new THREE.Color(th.hills[2]);
    const segs = 96, R0 = this.bounds.r + 600, R1 = R0 + 420;
    const hgt = (a) => (th.hillH || 1) * (60 + 140 * Math.abs(Math.sin(a * 3.3) * Math.cos(a * 1.7))) + r() * 40;
    for (let k = 0; k < segs; k++) {
      const a0 = (k / segs) * Math.PI * 2, a1 = ((k + 1) / segs) * Math.PI * 2;
      if (th.hillGap && th.hillGap(a0)) continue;
      const h0 = hgt(a0), h1 = hgt(a1);
      const p = (a, R, h) => [cx + Math.cos(a) * R, h, cz + Math.sin(a) * R];
      const A = p(a0, R0, 0), Bq = p(a1, R0, 0), C = p(a1, R1, h1), D = p(a0, R1, h0);
      pos.push(...A, ...C, ...Bq, ...A, ...D, ...C);
      for (const h of [0, h1, 0, 0, h0, h1]) { const cc = h > 120 ? c3 : h > 40 ? c2 : c1; col.push(cc.r, cc.g, cc.b); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    this.group.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide })));
  }

  // ------------------------------------------------------------------------------------------- river
  buildRiver() {
    const w = this.def.water;
    const pos = [], col = [], idx = [];
    const lava = !!this.theme.lava;
    const water = new THREE.Color(lava ? 0xff5a00 : 0x2a6e93), bank = new THREE.Color(lava ? 0x231e1c : 0x9c8b63);
    const uvs = [];
    const hw = w.width / 2;
    const rows = [[-hw - 7, bank, 0.03], [-hw, water, 0.05], [hw, water, 0.05], [hw + 7, bank, 0.03]];
    let v = 0;
    const B = this.bounds;
    for (let z = Math.max(B.minZ - 900, w.zMin ?? -1e9); z <= B.maxZ + 900; z += 8) {
      const x = w.x(z);
      const dx = w.x(z + 1) - x;
      const l = Math.hypot(dx, 1), nx = 1 / l, nz = -dx / l;
      for (const [o, c, y] of rows) { pos.push(x + nx * o, y, z + nz * o); col.push(c.r, c.g, c.b); uvs.push((o + hw + 7) / (w.width + 14), z / 40); }
      if (v > 0) for (let k = 0; k < 3; k++) { const a = v - 4 + k, b = v + k; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      v += 4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    if (geo.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; geo.setIndex(idx); geo.computeVertexNormals(); }
    let mat;
    if (lava) {
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      // glowing molten rock with dark crust plates, flowing downstream
      this.lavaTex = canvasTex(256, 512, (c, W, H) => {
        const g = c.createLinearGradient(0, 0, W, 0);
        g.addColorStop(0, "#1a1210"); g.addColorStop(0.2, "#3a1a0a"); g.addColorStop(0.27, "#ff7a00"); g.addColorStop(0.5, "#ffd23f");
        g.addColorStop(0.73, "#ff7a00"); g.addColorStop(0.8, "#3a1a0a"); g.addColorStop(1, "#1a1210");
        c.fillStyle = g; c.fillRect(0, 0, W, H);
        const r = rng(21);
        for (let k = 0; k < 70; k++) {
          const x = W * (0.28 + r() * 0.44), y = r() * H, s = 6 + r() * 18;
          c.fillStyle = `rgba(40,18,8,${0.5 + r() * 0.4})`;
          c.beginPath(); for (let q = 0; q < 7; q++) { const a = (q / 7) * 6.28; c.lineTo(x + Math.cos(a) * s * (0.6 + r() * 0.5), y + Math.sin(a) * s * (0.6 + r() * 0.5)); } c.fill();
        }
      });
      mat = new THREE.MeshStandardMaterial({ map: this.lavaTex, emissiveMap: this.lavaTex, emissive: 0xffffff, emissiveIntensity: 1.3, roughness: 0.9 });
    } else mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.35 });
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    this.group.add(m);
  }

  // ------------------------------------------------------------------------- bridges and embankments
  buildRaised() {
    const th = this.theme;
    const conc = new THREE.MeshStandardMaterial({ color: 0xa7adb3, roughness: 0.85 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x6f757b, roughness: 0.9, side: THREE.DoubleSide });
    const earth = new THREE.MeshStandardMaterial({ color: th.embankment || 0x5f7a3a, roughness: 1 });
    const raised = (i) => this.hY[i] > 0.04 && (this.zone[i] === "raised" || this.zone[i] === "bridge");
    const isBridge = (i) => this.zone[i] === "bridge";
    for (const side of [-1, 1]) {
      this.strip((i) => [...this.at(i, side * this.halfW, this.hY[i] + 0.015), ...this.at(i, side * this.wallAt[i], this.hY[i] + 0.015)], raised, 8, conc, { up: true });
      if (th.solidRamps) {
        // city: walled ramps instead of grass banks
        this.strip((i) => [...this.at(i, side * (this.wallAt[i] + 0.05), this.hY[i] + 0.1), ...this.at(i, side * (this.wallAt[i] + 0.05), -0.05)],
          (i) => raised(i) && !isBridge(i), 8, dark, { shadow: true });
      } else {
        this.strip((i) => [...this.at(i, side * this.wallAt[i], this.hY[i] - 0.3), ...this.at(i, side * (this.wallAt[i] + 0.6 + this.hY[i] * 1.6), -0.05)],
          (i) => raised(i) && !isBridge(i), 8, earth);
      }
      this.strip((i) => [...this.at(i, side * (this.wallAt[i] + 0.05), this.hY[i] + 0.1), ...this.at(i, side * (this.wallAt[i] + 0.05), this.hY[i] - 1.6)],
        isBridge, 8, dark, { shadow: true });
    }
    this.strip((i) => [...this.at(i, -this.wallAt[i], this.hY[i] - 1.6), ...this.at(i, this.wallAt[i], this.hY[i] - 1.6)], isBridge, 8, dark, { shadow: true });
    // piers every 20 m (never on the road below an overpass), lamps on the railings
    const postMat = new THREE.MeshStandardMaterial({ color: 0x2f3338, metalness: 0.6, roughness: 0.4 });
    for (const b of this.bridges) {
      for (let d = -b.half + 6; d <= b.half - 6; d += 10) {
        const i = this.wrap(b.c + d);
        if (this.overpass && b.c === this.overpass.upper && Math.abs(d) < 12) continue;
        const h = this.hY[i] - 1.6 + 0.6;
        const pier = this.across(i, new THREE.BoxGeometry(this.wallAt[i] * 1.7, h, 2.4), conc);
        pier.matrix.multiply(new THREE.Matrix4().makeTranslation(0, h / 2 - 0.6, 0));
        pier.castShadow = true;
      }
      for (let d = -b.half; d <= b.half; d += 12) for (const side of [-1, 1]) {
        const i = this.wrap(b.c + d);
        const [x, , z] = this.at(i, side * (this.wallAt[i] + 0.2), 0);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4, 8), postMat);
        post.position.set(x, this.hY[i] + 2, z);
        this.group.add(post);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), this.lampMat);
        lamp.position.set(x, this.hY[i] + 4.1, z);
        this.group.add(lamp);
        const gl = new THREE.Sprite(this.lampGlowMat);
        gl.position.copy(lamp.position);
        gl.scale.set(3.5, 3.5, 1);
        this.group.add(gl);
        this.lampGlows.push(gl);
      }
    }
    this.setLamps(false);
  }

  // ---------------------------------------------------------------------------------- dune sides
  buildDunes() {
    const th = this.theme;
    const sand = new THREE.MeshStandardMaterial({ color: th.embankment || 0xd2b07a, roughness: 1 });
    for (const side of [-1, 1]) {
      this.strip((i) => [...this.at(i, side * (this.halfW + 1.3), this.hY[i] + 0.01), ...this.at(i, side * (this.halfW + 1.3 + this.hY[i] * 3), -0.02)],
        (i) => this.zone[i] === "hill" && this.hY[i] > 0.05, 8, sand, { up: true });
    }
  }

  // ------------------------------------------------------------------------------------------ tunnel
  buildTunnel(t) {
    const { a, b, cover } = t;
    const len = Math.round(this.ahead(a, b) / this.step);
    const end = a + len;
    const rx = this.halfW + 1.6, ry = 7.6;
    const tiles = canvasTex(128, 128, (c, w, h) => {
      c.fillStyle = "#c9c4b6"; c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(0,0,0,0.18)"; c.lineWidth = 2;
      for (let y = 0; y <= h; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      for (let x = 0; x <= w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      c.fillStyle = "#e8a317"; c.fillRect(0, h - 10, w, 10);
    });
    const shellMat = new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.7, side: THREE.DoubleSide });
    const SEG = 14;
    for (let k = 0; k < SEG; k++) {
      const t0 = Math.PI * k / SEG, t1 = Math.PI * (k + 1) / SEG;
      this.strip((i) => [...this.at(i, Math.cos(t0) * rx, Math.sin(t0) * ry), ...this.at(i, Math.cos(t1) * rx, Math.sin(t1) * ry)],
        null, 6, shellMat, { from: a, to: end % this.N, shadow: true });
    }
    const floor = new THREE.MeshStandardMaterial({ color: 0x5c5f63, roughness: 0.9 });
    for (const side of [-1, 1]) this.strip((i) => [...this.at(i, side * this.halfW, 0.025), ...this.at(i, side * (rx + 0.2), 0.025)], null, 6, floor, { from: a, to: end % this.N, up: true });
    if (!this.tunnelLightMat) this.tunnelLightMat = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffa94d, emissiveIntensity: 2.5 });
    for (const off of [-2.2, 2.2]) {
      const y = ry * Math.sin(Math.acos(off / rx)) - 0.12;
      this.strip((i) => [...this.at(i, off - 0.25, y), ...this.at(i, off + 0.25, y)], (i) => i % 6 < 4, 4, this.tunnelLightMat, { from: a, to: end % this.N });
    }
    // what covers the tunnel
    const th = this.theme;
    const W = cover === "block" ? rx + 9 : 85;
    const LAT = cover === "block" ? 3 : 18;
    const profile = (i, lat) => {
      if (cover === "block") return 30 + 6 * Math.sin(i * 0.05);
      const base = 19 + 3 * Math.sin(i * 0.11);
      return Math.max(0, base * Math.pow(0.5 + 0.5 * Math.cos(Math.PI * lat / W), 0.85)) + (Math.abs(lat) < W - 5 ? Math.sin(i * 0.7 + lat) * 0.6 : 0);
    };
    const lats = cover === "block" ? [-W, -W, W, W] : Array.from({ length: LAT + 1 }, (_, k) => -W + (2 * W * k) / LAT);
    const heightAt = (i, k) => (cover === "block" && (k === 0 || k === 3) ? 0 : profile(i, lats[k]));
    const cols = cover === "lava" ? [0x231e1c, 0x3a322e, 0x2c2522] : cover === "mesa" ? [0xb5562c, 0xd9783f, 0x8e3b1f] : cover === "cliff" ? [0x6f8a4a, 0x8f8f84, 0x6c6c66] : cover === "block" ? [0x3a4a66, 0x3a4a66, 0x3a4a66] : [0x4f7a2f, 0x8a8a80, 0x8a8a80];
    const pos = [], col = [], idx = [], uvs = [];
    let v = 0;
    for (let q = a; q <= end; q++) {
      const i = this.wrap(q);
      for (let k = 0; k < lats.length; k++) {
        const h = heightAt(i, k);
        pos.push(...this.at(i, lats[k], h));
        const c = new THREE.Color(cover === "mesa" ? (Math.floor(h / 4) % 2 ? cols[0] : cols[1]) : h > 15 ? cols[1] : cols[0]);
        col.push(c.r, c.g, c.b);
        uvs.push(k < 2 ? 0 : 1, (q - a) * this.step / 12);
        if (q > a && k > 0) { const p0 = v - lats.length - 1, p1 = v - 1; idx.push(p0, p1, p0 + 1, p0 + 1, p1, v); }
        v++;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const coverMat = cover === "block" && th.windowsMat ? th.windowsMat() : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide });
    coverMat.side = THREE.DoubleSide;
    if (cover === "block") th.coverMat = coverMat;
    const hill = new THREE.Mesh(geo, coverMat);
    hill.castShadow = hill.receiveShadow = true;
    this.group.add(hill);
    // portal faces
    const rockMat = new THREE.MeshStandardMaterial({ color: cover === "mesa" ? 0xa64b25 : cover === "block" ? 0x2d3a52 : 0x77756c, roughness: 1, side: THREE.DoubleSide });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xb9b4a6, roughness: 0.8, side: THREE.DoubleSide });
    const arch = (sx, sy, rev) => {
      const pts = [];
      for (let k = 0; k <= 24; k++) { const tt = Math.PI * k / 24; pts.push(new THREE.Vector2(Math.cos(tt) * sx, Math.sin(tt) * sy)); }
      return rev ? pts.reverse() : pts;
    };
    const names = { ridge: "RIDGE TUNNEL", block: "CITY UNDERPASS", mesa: "CANYON TUNNEL", cliff: "CLIFF TUNNEL" };
    for (const i of [this.wrap(a), this.wrap(end)]) {
      const outline = lats.map((lat, k) => new THREE.Vector2(lat, heightAt(i, k)));
      const sh = new THREE.Shape([new THREE.Vector2(W, -0.2), new THREE.Vector2(-W, -0.2), ...outline]);
      sh.holes.push(new THREE.Path([new THREE.Vector2(rx + 1.4, -0.2), ...arch(rx + 1.4, ry + 1.3, false).slice(1, -1), new THREE.Vector2(-rx - 1.4, -0.2)]));
      this.across(i, new THREE.ShapeGeometry(sh), rockMat);
      const fr = new THREE.Shape([...arch(rx + 1.5, ry + 1.4, false), ...arch(rx, ry, true)]);
      const frame = this.across(i, new THREE.ExtrudeGeometry(fr, { depth: 1.2, bevelEnabled: false }), frameMat);
      frame.matrix.multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.6));
      const sign = canvasTex(512, 96, (c, w, h) => {
        c.fillStyle = "#1d3557"; c.fillRect(0, 0, w, h);
        c.fillStyle = "#fff"; c.font = "bold 52px Arial"; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(names[cover] || "TUNNEL", w / 2, h / 2 + 3);
      }, false);
      const sg = this.across(i, new THREE.PlaneGeometry(7, 1.3), new THREE.MeshStandardMaterial({ map: sign, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: sign, emissiveIntensity: 0.2 }));
      sg.matrix.multiply(new THREE.Matrix4().makeTranslation(0, ry + 2.3, i === this.wrap(a) ? 0.7 : -0.7));
    }
  }

  // -------------------------------------------------------------------------------------- jump ramp
  buildJump(j) {
    const { a, b } = j;
    const hazard = canvasTex(256, 64, (c, w, h) => {
      c.fillStyle = "#ffcc00"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#111";
      for (let x = -h; x < w + h; x += 48) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 24, 0); c.lineTo(x + 24 + h, h); c.lineTo(x + h, h); c.fill(); }
    });
    const sideMat = new THREE.MeshStandardMaterial({ map: hazard, roughness: 0.6, side: THREE.DoubleSide });
    for (const side of [-1, 1]) this.strip((i) => [...this.at(i, side * this.halfW, -0.05), ...this.at(i, side * this.halfW, this.hY[i] + 0.02)], null, 6, sideMat, { from: a, to: b });
    const face = this.across(b, new THREE.PlaneGeometry(this.halfW * 2, j.h), sideMat);
    face.matrix.multiply(new THREE.Matrix4().makeTranslation(0, j.h / 2, 0));
    const chev = canvasTex(128, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.strokeStyle = "#ffd60a"; c.lineWidth = 18;
      c.beginPath(); c.moveTo(16, 100); c.lineTo(64, 40); c.lineTo(112, 100); c.stroke();
    });
    const chevMat = new THREE.MeshStandardMaterial({ map: chev, transparent: true, roughness: 0.6, depthWrite: false });
    this.strip((k) => [...this.at(k, -3, this.hY[k] + 0.04), ...this.at(k, 3, this.hY[k] + 0.04)], null, 6, chevMat, { from: a, to: this.wrap(b - 1), up: true });
    const board = canvasTex(256, 128, (c, w, h) => {
      c.fillStyle = "#ffcc00"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#111"; c.font = "bold 70px Arial Black, Arial"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText("JUMP!", w / 2, h / 2 + 4);
    }, false);
    for (const side of [-1, 1]) {
      const k = this.wrap(a - 30);
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.2, 0.15), new THREE.MeshStandardMaterial({ color: 0x444444 }));
      post.position.y = 1.1;
      const bd = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshStandardMaterial({ map: board, side: THREE.DoubleSide }));
      bd.position.y = 2.4;
      g.add(post, bd);
      const [x, , z] = this.at(k, side * (this.halfW + 2.5), 0);
      g.position.set(x, this.hY[k], z);
      g.rotation.y = Math.atan2(this.tx[k], this.tz[k]) + Math.PI;
      this.group.add(g);
    }
  }

  // ------------------------------------------------------------------------------------ rain puddles
  makePuddles() {
    if (this.puddles) return;
    const r = rng(77);
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    this.rippleCanvas = c;
    this.rippleTex = new THREE.CanvasTexture(c);
    this.rippleTex.wrapS = this.rippleTex.wrapT = THREE.RepeatWrapping;
    this.ripples = [];
    const soft = canvasTex(128, 128, (g, w, h) => {
      const grd = g.createRadialGradient(64, 64, 20, 64, 64, 64);
      grd.addColorStop(0, "#fff"); grd.addColorStop(0.82, "#fff"); grd.addColorStop(1, "#000");
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
    }, false);
    this.puddleMat = new THREE.MeshStandardMaterial({
      color: 0x34506a, roughness: 0.0, metalness: 0.75, transparent: true, opacity: 0.95, alphaMap: soft, envMapIntensity: 1.6,
      bumpMap: this.rippleTex, bumpScale: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
    });
    this.puddles = [];
    const circle = new THREE.CircleGeometry(1, 28);
    circle.rotateX(-Math.PI / 2);
    let tries = 0;
    const want = Math.round(this.length / 50);
    while (this.puddles.length < want && tries++ < 800) {
      const i = Math.floor(r() * this.N);
      if (this.zone[i] === "tunnel" || this.zone[i] === "jump" || (i > this.N - 30 || i < 12)) continue;
      if (this.puddles.some((p) => Math.abs(this.ahead(p.i, i)) < 22)) continue;
      const rx = 1.6 + r() * 2.2, rz = 2.6 + r() * 4;
      const lat = (r() * 2 - 1) * (this.halfW - rx - 0.4);
      const m = new THREE.Mesh(circle, this.puddleMat);
      const [x, , z] = this.at(i, lat, 0);
      m.position.set(x, this.hY[i] + 0.04, z);
      m.rotation.y = Math.atan2(this.tx[i], this.tz[i]);
      m.renderOrder = 2;
      this.group.add(m);
      this.puddles.push({ i, lat, rx, rz, m, order: r() });
    }
    this.puddles.sort((p, q) => p.order - q.order);
    this.wetTime = 0;
    this.updatePuddles(0);
  }

  updatePuddles(dt) {
    if (!this.puddles) return;
    this.wetTime += dt * (this.rainRate || 1);
    const f = Math.min(1, this.wetTime / 120);
    const count = Math.round(12 + f * (this.puddles.length - 12));
    this.puddleSize = 0.45 + 0.75 * f;
    this.puddles.forEach((p, k) => {
      p.active = k < count;
      p.m.visible = p.active;
      p.m.scale.set(p.rx * this.puddleSize, 1, p.rz * this.puddleSize);
    });
    this.roadMat.roughness = 0.42 - 0.2 * f;
    this.rippleT = (this.rippleT || 0) + dt;
    if (this.rippleT > 0.05 || dt === 0) {
      this.rippleT = 0;
      const g = this.rippleCanvas.getContext("2d");
      g.fillStyle = "#808080"; g.fillRect(0, 0, 256, 256);
      if (this.ripples.length < 26) this.ripples.push({ x: Math.random() * 256, y: Math.random() * 256, r: 0 });
      g.lineWidth = 3;
      for (const q of this.ripples) {
        q.r += 3;
        const al = Math.max(0, 1 - q.r / 40);
        g.strokeStyle = `rgba(255,255,255,${al})`;
        g.beginPath(); g.arc(q.x, q.y, q.r, 0, Math.PI * 2); g.stroke();
        if (q.r > 40) { q.x = Math.random() * 256; q.y = Math.random() * 256; q.r = 0; }
      }
      this.rippleTex.needsUpdate = true;
    }
  }

  puddleAt(idx, lat) {
    if (!this.puddles) return 0;
    for (const p of this.puddles) {
      if (!p.active) continue;
      const ds = this.ahead(p.i, idx);
      const q = (ds / (p.rz * this.puddleSize)) ** 2 + ((lat - p.lat) / (p.rx * this.puddleSize)) ** 2;
      if (q < 1) return 1 - q;
    }
    return 0;
  }

  setWet(wet) {
    if (wet) this.makePuddles();
    this.roadMat.roughness = wet ? 0.4 : 0.9;
    this.roadMat.color.set(wet ? 0x6f747b : 0xffffff);
    this.roadMat.metalness = wet ? 0.15 : 0;
  }

  outline() { return this.bounds; }

  update(dt) { if (this.animate) this.animate(dt); if (this.lavaTex) this.lavaTex.offset.y = (this.lavaTex.offset.y - dt * 0.04) % 1; }
}
