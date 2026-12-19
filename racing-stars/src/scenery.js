// Scenery and look for each track theme: Green Valley (grand prix), Tokyo, Red Desert, Sunny Coast, Volcano Island.
import * as THREE from "three";
import { tokyoScenery } from "./tokyo.js";
import { volcanoScenery, VOLCANO_THEME } from "./volcano.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTex, noise, rng } from "./track.js";
import { glowTexture } from "./cars3d.js";

const stripes = (c, w, h, a, b) => { c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; c.fillRect(0, 0, w / 2, h); c.fillStyle = "rgba(0,0,0,0.15)"; c.fillRect(0, h - 6, w, 6); };

// ------------------------------------------------------------------------------------------- themes
export const THEMES = {
  volcano: VOLCANO_THEME,
  gp: {
    ground: (c, w, h, r) => { noise(c, w, h, "#4c7a2e", 70, 30000, r, 2); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"; c.fillRect(0, (i * h) / 8, w, h / 8); } },
    kerb: ["#d81e1e", "#f3f3f3"],
    wall: (c, w, h) => stripes(c, w, h, "#e8e8e8", "#c62828"),
    hills: [0x3d5a3a, 0x6b7f5a, 0x8a9aa6],
  },
  city: {
    asphalt: "#2f3237", line: "#e8e8e8", centreLine: "#f2c94c",
    ground: (c, w, h, r) => {
      noise(c, w, h, "#6d7076", 50, 20000, r, 2);
      c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = 3;
      for (let k = 0; k <= 4; k++) { c.beginPath(); c.moveTo(0, k * h / 4); c.lineTo(w, k * h / 4); c.stroke(); c.beginPath(); c.moveTo(k * w / 4, 0); c.lineTo(k * w / 4, h); c.stroke(); }
    },
    groundRepeat: 24,
    kerb: ["#f2c94c", "#222222"],
    wall: (c, w, h) => { c.fillStyle = "#a9adb2"; c.fillRect(0, 0, w, h); c.fillStyle = "#f2c94c"; for (let x = 0; x < w; x += 64) c.fillRect(x, 8, 32, 10); c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(0, h - 8, w, 8); },
    wallH: 1.1,
    hills: [0x1e2533, 0x2b3447, 0x3b4660], hillH: 0.6,
    banner: ["#2a0845", "#ff2fa8", "#4cf3ff"],
    lampColor: 0xcfe3ff, lampEvery: 14, lampBothSides: true, lampGlow: 3,
    solidRamps: true,
    windowsMat: () => buildingMaterial(),
  },
  desert: {
    asphalt: "#4a4440", line: "#e9e2d0",
    ground: (c, w, h, r) => {
      noise(c, w, h, "#d6b27a", 60, 26000, r, 2);
      c.strokeStyle = "rgba(120,80,30,0.12)"; c.lineWidth = 3;
      for (let y = 0; y < h; y += 22) { c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x / 40 + y) * 5); c.stroke(); }
    },
    kerb: ["#c2410c", "#f5efe0"],
    wall: (c, w, h) => stripes(c, w, h, "#f5efe0", "#e2611f"),
    hills: [0xb8743c, 0xc8854a, 0xd9a066], hillH: 1.2,
    banner: ["#5a1e04", "#e2611f", "#ffe8a3"],
    embankment: 0xd2a96f,
    lampEvery: 60,
  },
  coast: {
    ground: (c, w, h, r) => { noise(c, w, h, "#5d8f3a", 70, 28000, r, 2); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(230,210,150,${0.05 + r() * 0.08})`; c.fillRect(r() * w, r() * h, 10 + r() * 30, 6 + r() * 20); } },
    kerb: ["#1d4ed8", "#f5f5f5"],
    wall: (c, w, h) => stripes(c, w, h, "#f5f5f5", "#1d6fd8"),
    hills: [0x4d7a3a, 0x7b8f62, 0x9aa8b0],
    hillGap: (a) => Math.sin(a) < -0.2, // no hills over the sea
    banner: ["#07345c", "#1d9bd8", "#fff3b0"],
    lampEvery: 34,
  },
};

export function buildScenery(T, r) {
  ({ gp: gpScenery, city: tokyoScenery, volcano: volcanoScenery, desert: desertScenery, coast: coastScenery }[T.def.theme] || gpScenery)(T, r);
}

// ------------------------------------------------------------------------------------- shared bits
function scatter(T, r, count, clear, area = 450, extra) {
  const B = T.bounds, out = [];
  let tries = 0;
  while (out.length < count && tries++ < count * 12) {
    const x = B.minX - area + r() * (B.maxX - B.minX + area * 2), z = B.minZ - area + r() * (B.maxZ - B.minZ + area * 2);
    if (!T.freeSpot(x, z, clear)) continue;
    if (extra && !extra(x, z)) continue;
    out.push([x, z, 0.75 + r() * 0.8, r()]);
  }
  return out;
}

function trees(T, r, count, palette = { pine: [0.3, 0.45, 0.2], round: [0.22, 0.5, 0.25] }, extra) {
  const spots = scatter(T, r, count, 8, 450, extra);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.4, 3, 6), new THREE.MeshStandardMaterial({ color: 0x5b3a1e, roughness: 1 }), spots.length);
  spots.forEach(([x, z, s], i) => { m.compose(new THREE.Vector3(x, 1.5 * s, z), q, new THREE.Vector3(s, s, s)); trunk.setMatrixAt(i, m); });
  const pines = spots.filter((p) => p[3] < 0.55), rounds = spots.filter((p) => p[3] >= 0.55);
  const pineGeo = new THREE.ConeGeometry(2.6, 8, 7); pineGeo.translate(0, 6.5, 0);
  const pine = new THREE.InstancedMesh(pineGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), Math.max(1, pines.length));
  pines.forEach(([x, z, s, v], i) => { m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s * (0.9 + v * 0.4), s)); pine.setMatrixAt(i, m); pine.setColorAt(i, c.setHSL(palette.pine[0] + v * 0.06, palette.pine[1], palette.pine[2] + v * 0.08)); });
  const roundGeo = new THREE.IcosahedronGeometry(3.2, 1); roundGeo.translate(0, 5.5, 0);
  const round = new THREE.InstancedMesh(roundGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), Math.max(1, rounds.length));
  rounds.forEach(([x, z, s, v], i) => { m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s * 1.1, s, s * 1.1)); round.setMatrixAt(i, m); round.setColorAt(i, c.setHSL(palette.round[0] + v * 0.1, palette.round[1], palette.round[2] + v * 0.1)); });
  trunk.castShadow = pine.castShadow = round.castShadow = true;
  T.group.add(trunk, pine, round);
}

/** something standing beside the track at sample i, facing the road */
function besideTrack(T, i, lat, obj) {
  const [x, , z] = T.at(i, lat, 0);
  obj.position.set(x, 0, z);
  obj.lookAt(T.px[i], 0, T.pz[i]); // front (+z) faces the road
  T.group.add(obj);
  return obj;
}

// ------------------------------------------------------------------------------------ grand prix
function gpScenery(T, r) {
  const conc = new THREE.MeshStandardMaterial({ color: 0x9aa1a8, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.5, metalness: 0.3 });
  const people = [];
  for (const sx of [-170, -20, 130]) {
    const len = 110, tiers = 8;
    const base = T.locate(sx, 0);
    const pose = T.pose(base.idx, 0);
    const st = new THREE.Group();
    for (let t = 0; t < tiers; t++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(len, 0.9 * (t + 1), 1.4), conc);
      step.position.set(0, 0.45 * (t + 1), t * 1.4);
      step.castShadow = step.receiveShadow = true;
      st.add(step);
      for (let k = 0; k < len / 0.7; k++) if (r() < 0.82) people.push([(-len / 2 + k * 0.7 + 0.35), 0.9 * (t + 1) + 0.45, t * 1.4 + 0.1, st]);
    }
    const back = new THREE.Mesh(new THREE.BoxGeometry(len, 12, 0.6), conc);
    back.position.set(0, 6, tiers * 1.4);
    st.add(back);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(len + 2, 0.4, tiers * 1.4 + 4), roofMat);
    roof.position.set(0, 12.2, tiers * 1.4 / 2 - 1);
    roof.rotation.x = 0.06;
    roof.castShadow = true;
    st.add(roof);
    for (let k = -2; k <= 2; k++) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.4, 12, 0.4), roofMat);
      col.position.set(k * len / 4.2, 6, tiers * 1.4 - 0.2);
      st.add(col);
    }
    const off = -(T.wallOff + 6);
    st.position.set(pose.x + T.nx[base.idx] * off, 0, pose.z + T.nz[base.idx] * off);
    st.rotation.y = pose.yaw + Math.PI / 2;
    T.group.add(st);
    st.updateMatrixWorld(true);
  }
  crowd(T, r, people);
  // pit building
  const i = T.locate(30, 0).idx, p = T.pose(i);
  const win = canvasTex(512, 128, (c, W) => {
    c.fillStyle = "#e9ecef"; c.fillRect(0, 0, W, 128);
    for (let k = 0; k < 16; k++) { c.fillStyle = "#2b3a55"; c.fillRect(8 + k * 32, 16, 24, 40); c.fillStyle = "#adb5bd"; c.fillRect(6 + k * 32, 70, 28, 52); }
  });
  win.repeat.set(4, 1);
  const pits = new THREE.Mesh(new THREE.BoxGeometry(200, 9, 16), [
    new THREE.MeshStandardMaterial({ color: 0xdee2e6 }), new THREE.MeshStandardMaterial({ color: 0xdee2e6 }),
    new THREE.MeshStandardMaterial({ color: 0x495057 }), new THREE.MeshStandardMaterial({ color: 0x343a40 }),
    new THREE.MeshStandardMaterial({ map: win }), new THREE.MeshStandardMaterial({ map: win }),
  ]);
  const off = T.wallOff + 14;
  pits.position.set(p.x + T.nx[i] * off, 4.5, p.z + T.nz[i] * off);
  pits.rotation.y = p.yaw + Math.PI / 2;
  pits.castShadow = pits.receiveShadow = true;
  T.group.add(pits);
  trees(T, r, 700, undefined, (x, z) => !(Math.abs(z + 25) < 40 && x > -260 && x < 200));
}

function crowd(T, r, people) {
  const crowdMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.9, 0.5), new THREE.MeshStandardMaterial({ roughness: 0.8 }), people.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  const shirt = ["#e63946", "#f1faee", "#457b9d", "#ffb703", "#2a9d8f", "#ff006e", "#8338ec", "#fb8500", "#1d3557"];
  people.forEach(([x, y, z, st], k) => {
    m.makeTranslation(x, y, z);
    m.premultiply(st.matrixWorld);
    crowdMesh.setMatrixAt(k, m);
    crowdMesh.setColorAt(k, c.set(shirt[Math.floor(r() * shirt.length)]));
  });
  T.group.add(crowdMesh);
}

// ------------------------------------------------------------------------------------------- city
let windowTex = null, windowLit = null;
function windowTextures() {
  if (windowTex) return [windowTex, windowLit];
  // one facade tile = 8 bays x 8 storeys; light wall (tinted per building), dark glass with frames
  const r = rng(11);
  const lit = [];
  const S = 512, cw = S / 8;
  windowTex = canvasTex(S, S, (c) => {
    c.fillStyle = "#c9ccd0"; c.fillRect(0, 0, S, S);
    for (let y = 0; y < 8; y++) {
      c.fillStyle = "rgba(0,0,0,0.10)"; c.fillRect(0, y * cw + cw - 6, S, 6); // floor slab line
      for (let x = 0; x < 8; x++) {
        const on = r() < 0.28;
        lit.push(on);
        const gx = x * cw + 7, gy = y * cw + 12, gw = cw - 14, gh = cw - 24;
        const g = c.createLinearGradient(gx, gy, gx + gw, gy + gh);
        g.addColorStop(0, "#5d6f84"); g.addColorStop(0.5, "#2c3a4b"); g.addColorStop(1, "#3f5166");
        c.fillStyle = g; c.fillRect(gx, gy, gw, gh);
        c.fillStyle = "#8e959c"; c.fillRect(gx + gw / 2 - 1, gy, 2, gh); // mullion
        if (r() < 0.3) { c.fillStyle = "rgba(230,230,220,0.35)"; c.fillRect(gx, gy, gw * (0.3 + r() * 0.6), gh); } // curtain
      }
    }
  });
  windowLit = canvasTex(S, S, (c) => {
    c.fillStyle = "#000"; c.fillRect(0, 0, S, S);
    let k = 0;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      if (lit[k++]) { c.fillStyle = ["#ffd68a", "#fff2c8", "#cfe8ff", "#ffe0a8"][(x * 3 + y) % 4]; c.fillRect(x * cw + 7, y * cw + 12, cw - 14, cw - 24); }
    }
  });
  return [windowTex, windowLit];
}

export function buildingMaterial() {
  const [map, lit] = windowTextures();
  return new THREE.MeshStandardMaterial({ map, emissiveMap: lit, emissive: 0xffffff, emissiveIntensity: 0.12, vertexColors: true, roughness: 0.55, metalness: 0.35 });
}

export function boxBuilding(w, h, d, x, z, yaw, color) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const sizes = [[d, h], [d, h], [0, 0], [0, 0], [w, h], [w, h]]; // +x -x +y -y +z -z
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const vi = f * 4 + k;
    const [fw, fh] = sizes[f];
    if (!fw) uv.setXY(vi, 0.005, 0.995); else uv.setXY(vi, uv.getX(vi) * fw / 26, uv.getY(vi) * fh / 28); // ~3.5 m storeys
  }
  g.translate(0, h / 2, 0);
  g.rotateY(yaw);
  g.translate(x, 0, z);
  const col = new Float32Array(g.attributes.position.count * 3);
  for (let k = 0; k < col.length; k += 3) { col[k] = color.r; col[k + 1] = color.g; col[k + 2] = color.b; }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}

function cityScenery(T, r) {
  const th = T.theme;
  const geos = [];
  const tints = [0xb8c4d6, 0x8fa3bf, 0xd6cfc4, 0x9bb0a4, 0xc4b6d6, 0xa7b6c9, 0xe0e4ea];
  const placed = [];
  for (const side of [-1, 1]) for (let i = 0; i < T.N; i += 13) {
    if (T.zone[i] === "tunnel" || T.zone[i] === "raised" || T.zone[i] === "bridge") continue;
    for (const row of [0, 1]) {
      const w = 18 + r() * 16, d = 16 + r() * 16;
      const h = row ? 40 + r() * 110 : 14 + r() * 60;
      const lat = side * (T.wallOff + 7 + d / 2 + row * 42);
      const [x, , z] = T.at(i, lat, 0);
      const rad = Math.max(w, d) * 0.62;
      if (!T.farFromTrack(x, z, T.wallOff + rad + 2) || T.nearTunnel(x, z, rad + 14)) continue;
      if (placed.some(([px, pz, pr]) => Math.hypot(px - x, pz - z) < pr + rad)) continue;
      placed.push([x, z, rad]);
      geos.push(boxBuilding(w, h, d, x, z, Math.atan2(T.tx[i], T.tz[i]), new THREE.Color(tints[Math.floor(r() * tints.length)])));
    }
  }
  // far skyline
  const B = T.bounds;
  for (let k = 0; k < 90; k++) {
    const a = r() * Math.PI * 2, R = B.r + 260 + r() * 380;
    const x = B.cx + Math.cos(a) * R, z = B.cz + Math.sin(a) * R;
    geos.push(boxBuilding(30 + r() * 40, 60 + r() * 220, 30 + r() * 40, x, z, r() * 3, new THREE.Color(tints[Math.floor(r() * tints.length)]).multiplyScalar(0.8)));
  }
  const mat = buildingMaterial();
  const city = new THREE.Mesh(mergeGeometries(geos), mat);
  city.castShadow = city.receiveShadow = true;
  T.group.add(city);
  // neon signs on the buildings nearest the track
  const NAMES = [["ROBO BURGER", "#ff3fa4"], ["STAR MALL", "#4cf3ff"], ["PIXEL ARCADE", "#b388ff"], ["MOON CAFE", "#ffd166"], ["TURBO TOYS", "#3dffa2"],
    ["SKY HOTEL", "#ff7a3d"], ["NOODLE BAR", "#ff3f5b"], ["GALAXY CINEMA", "#58a6ff"], ["ICE CREAM", "#ffb3e6"], ["GAME ZONE", "#7cff4c"]];
  const signs = [];
  let n = 0;
  for (let i = 20; i < T.N && n < 18; i += Math.round(T.N / 18)) {
    if (T.zone[i] !== "normal") continue;
    const [name, color] = NAMES[n % NAMES.length];
    const tex = canvasTex(512, 128, (c, w, h) => {
      c.fillStyle = "#07060c"; c.fillRect(0, 0, w, h);
      c.strokeStyle = color; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
      c.font = "900 64px Arial Black, Arial"; c.textAlign = "center"; c.textBaseline = "middle";
      c.shadowColor = color; c.shadowBlur = 18; c.fillStyle = color; c.fillText(name, w / 2, h / 2 + 3);
    }, false);
    const sm = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.6, side: THREE.DoubleSide });
    signs.push(sm);
    const side = n % 2 ? 1 : -1;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), sm);
    const g = new THREE.Group();
    g.add(sign);
    sign.position.y = 9 + (n % 3) * 3;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, sign.position.y, 0.3), new THREE.MeshStandardMaterial({ color: 0x333333 }));
    post.position.y = sign.position.y / 2;
    g.add(post);
    besideTrack(T, i, side * (T.wallOff + 3), g);
    n++;
  }
  // traffic lights on poles
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a2d33, metalness: 0.5 });
  const red = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff2020, emissiveIntensity: 1.5 });
  const green = new THREE.MeshStandardMaterial({ color: 0x003300, emissive: 0x20ff60, emissiveIntensity: 1.5 });
  for (let i = 60; i < T.N; i += 140) {
    if (T.zone[i] !== "normal") continue;
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 6, 8), poleMat);
    pole.position.y = 3;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.4), poleMat);
    box.position.y = 6.3;
    const l1 = new THREE.Mesh(new THREE.CircleGeometry(0.15, 12), (i / 140) % 2 ? red : green);
    l1.position.set(0, 6.6, 0.21);
    g.add(pole, box, l1);
    besideTrack(T, i, T.wallOff + 1.5, g);
  }
  // street-level glow at night
  T.onLamps = (on) => {
    mat.emissiveIntensity = on ? 0.5 : 0.12;
    mat.color.setScalar(on ? 0.55 : 1);
    if (th.coverMat) { th.coverMat.emissiveIntensity = on ? 0.5 : 0.12; th.coverMat.color.setScalar(on ? 0.55 : 1); }
    signs.forEach((s) => (s.emissiveIntensity = on ? 2.2 : 0.6));
  };
}

// ----------------------------------------------------------------------------------------- desert
function desertScenery(T, r) {
  // mesas: stacked rock layers
  const geos = [];
  const bands = [0xb5562c, 0xd9783f, 0xc4612f, 0xe39456];
  const spots = scatter(T, r, 46, 70, 700);
  for (const [x, z, s] of spots) {
    const rad = 25 + s * 35, layers = 3 + Math.floor(r() * 3);
    let y = 0;
    for (let k = 0; k < layers; k++) {
      const h = 8 + r() * 12;
      const g = new THREE.CylinderGeometry(rad * (1 - k * 0.12) * 0.92, rad * (1 - k * 0.12), h, 7 + Math.floor(r() * 3), 1);
      g.translate(x, y + h / 2, z);
      const c = new THREE.Color(bands[(k + Math.floor(r() * 2)) % bands.length]);
      const col = new Float32Array(g.attributes.position.count * 3);
      for (let q = 0; q < col.length; q += 3) { col[q] = c.r; col[q + 1] = c.g; col[q + 2] = c.b; }
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      geos.push(g.toNonIndexed());
      y += h;
    }
  }
  const mesas = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  mesas.castShadow = mesas.receiveShadow = true;
  T.group.add(mesas);
  // cacti (saguaro) and rocks
  const arm = (y, side) => { const g1 = new THREE.CylinderGeometry(0.28, 0.3, 1.6, 7); g1.rotateZ(Math.PI / 2); g1.translate(side * 0.8, y, 0); const g2 = new THREE.CylinderGeometry(0.26, 0.28, 2, 7); g2.translate(side * 1.5, y + 1, 0); return [g1, g2]; };
  const trunk = new THREE.CylinderGeometry(0.42, 0.5, 6, 8); trunk.translate(0, 3, 0);
  const cactusGeo = mergeGeometries([trunk, ...arm(2.8, 1), ...arm(3.6, -1)].map((g) => g.toNonIndexed()));
  const cs = scatter(T, r, 320, 6, 500);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const cacti = new THREE.InstancedMesh(cactusGeo, new THREE.MeshStandardMaterial({ color: 0x4f7d3a, roughness: 0.9, flatShading: true }), cs.length);
  cs.forEach(([x, z, s, v], k) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), v * 6); m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s)); cacti.setMatrixAt(k, m); });
  cacti.castShadow = true;
  const rs = scatter(T, r, 260, 4, 500);
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.2, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), rs.length);
  rs.forEach(([x, z, s, v], k) => { q.setFromEuler(new THREE.Euler(v * 3, v * 7, v * 5)); m.compose(new THREE.Vector3(x, 0.4 * s, z), q, new THREE.Vector3(s * 1.6, s, s * 1.3)); rocks.setMatrixAt(k, m); rocks.setColorAt(k, c.setHSL(0.05 + v * 0.03, 0.45, 0.4 + v * 0.15)); });
  rocks.castShadow = true;
  T.group.add(cacti, rocks);
  // a few spectators' tents by the start
  const tentCols = [0xff6b35, 0xf7c548, 0x2ec4b6, 0xe71d36];
  for (let k = 0; k < 6; k++) {
    const i = T.wrap(-30 + k * 12);
    const tent = new THREE.Mesh(new THREE.ConeGeometry(3.4, 3.2, 4), new THREE.MeshStandardMaterial({ color: tentCols[k % 4], roughness: 0.8, flatShading: true }));
    tent.position.y = 1.6;
    const g = new THREE.Group(); g.add(tent);
    besideTrack(T, i, -(T.wallOff + 8), g);
  }
}

// ------------------------------------------------------------------------------------------ coast
function coastScenery(T, r) {
  const B = T.bounds;
  const shore = (x) => -75 + 12 * Math.sin(x / 90);
  // ocean and beach
  const sea = new THREE.MeshStandardMaterial({ color: 0x1b6fa8, roughness: 0.06, metalness: 0.3 });
  const sand = new THREE.MeshStandardMaterial({ color: 0xe6cf98, roughness: 1 });
  const x0 = B.minX - 1600, x1 = B.maxX + 1600;
  const band = (zTop, zBot, y, mat) => {
    const pos = [], idx = [];
    let v = 0;
    for (let x = x0; x <= x1; x += 20) {
      pos.push(x, y, zTop(x), x, y, zBot(x));
      if (v) idx.push(v - 2, v, v - 1, v - 1, v, v + 1);
      v += 2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
    const mesh = new THREE.Mesh(g, mat);
    mesh.receiveShadow = true;
    T.group.add(mesh);
  };
  band((x) => shore(x) + 30, (x) => shore(x) - 4, 0.03, sand);
  band((x) => shore(x), () => -3200, 0.07, sea);
  // the lagoon the long bridge crosses
  const lag = new THREE.Mesh(new THREE.CircleGeometry(1, 48), sea);
  lag.rotation.x = -Math.PI / 2;
  lag.scale.set(115, 50, 1);
  lag.position.set(0, 0.065, -28);
  const rim = new THREE.Mesh(new THREE.CircleGeometry(1, 48), sand);
  rim.rotation.x = -Math.PI / 2;
  rim.scale.set(128, 61, 1);
  rim.position.set(0, 0.035, -28);
  T.group.add(rim, lag);
  // lighthouse on the point
  const lh = new THREE.Group();
  for (let k = 0; k < 6; k++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(2.6 - k * 0.22 - 0.22, 2.6 - k * 0.22, 4, 20), new THREE.MeshStandardMaterial({ color: k % 2 ? 0xffffff : 0xd62828, roughness: 0.6 }));
    seg.position.y = 2 + k * 4;
    seg.castShadow = true;
    lh.add(seg);
  }
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 2.6, 16), new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffe08a, emissiveIntensity: 0.6, transparent: true, opacity: 0.85 }));
  lantern.position.y = 25.3;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.2, 2.4, 16), new THREE.MeshStandardMaterial({ color: 0x222222 }));
  cap.position.y = 27.8;
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beamGeo = new THREE.ConeGeometry(14, 160, 24, 1, true);
  beamGeo.rotateZ(Math.PI / 2); beamGeo.translate(80, 0, 0);
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.y = 25.3;
  beam.visible = false;
  const house = new THREE.Mesh(new THREE.BoxGeometry(7, 4, 6), new THREE.MeshStandardMaterial({ color: 0xf1f1f1 }));
  house.position.set(5, 2, 0);
  const roofH = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.6, 4), new THREE.MeshStandardMaterial({ color: 0xb5462a, flatShading: true }));
  roofH.position.set(5, 5.3, 0); roofH.rotation.y = Math.PI / 4;
  lh.add(lantern, cap, beam, house, roofH);
  lh.position.set(-640, 0, -55);
  T.group.add(lh);
  // palms along the beach and around
  const leaves = [];
  for (let k = 0; k < 7; k++) {
    const g = new THREE.BoxGeometry(0.5, 0.08, 4.2);
    g.translate(0, 0, 2.1);
    g.rotateX(0.45);
    g.rotateY((k / 7) * Math.PI * 2);
    g.translate(0, 8, 0);
    leaves.push(g);
  }
  const crownGeo = mergeGeometries(leaves);
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.35, 8, 7); trunkGeo.translate(0, 4, 0);
  const ps = scatter(T, r, 260, 6, 380, (x, z) => z < 140 || r() < 0.3);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const pt = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: 0x8b6a43, roughness: 1 }), ps.length);
  const pc = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide }), ps.length);
  ps.forEach(([x, z, s, v], k) => {
    q.setFromEuler(new THREE.Euler((v - 0.5) * 0.25, v * 6, (v - 0.5) * 0.2));
    m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s));
    pt.setMatrixAt(k, m); pc.setMatrixAt(k, m);
    pc.setColorAt(k, c.setHSL(0.27 + v * 0.06, 0.55, 0.28 + v * 0.1));
  });
  pt.castShadow = pc.castShadow = true;
  T.group.add(pt, pc);
  trees(T, r, 260, undefined, (x, z) => z > 200);
  // sailboats
  for (let k = 0; k < 9; k++) {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    hull.position.y = 0.4;
    const sailGeo = new THREE.BufferGeometry();
    sailGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0.8, -2, 0, 7, 0, 0, 0.8, 2], 3));
    sailGeo.computeVertexNormals();
    const sail = new THREE.Mesh(sailGeo, new THREE.MeshStandardMaterial({ color: [0xffffff, 0xffd166, 0xef476f][k % 3], side: THREE.DoubleSide }));
    g.add(hull, sail);
    const x = B.minX + r() * (B.maxX - B.minX);
    g.position.set(x, 0.05, shore(x) - 80 - r() * 400);
    g.rotation.y = r() * 6;
    T.group.add(g);
  }
  // beach umbrellas near the start
  for (let k = 0; k < 14; k++) {
    const x = -420 + k * 45, z = shore(x) + 14 + (k % 2) * 6;
    if (T.waterAt(x, z)) continue;
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4), new THREE.MeshStandardMaterial({ color: 0xdddddd }));
    pole.position.y = 1.2;
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.7, 10), new THREE.MeshStandardMaterial({ color: [0xef476f, 0x06d6a0, 0xffd166, 0x118ab2][k % 4] }));
    top.position.y = 2.5;
    g.add(pole, top);
    g.position.set(x, 0, z);
    T.group.add(g);
  }
  // the lighthouse beam sweeps at night
  T.onLamps = (on) => { beam.visible = on; lantern.material.emissiveIntensity = on ? 3 : 0.6; };
  T.animate = (dt) => { beam.rotation.y += dt * 0.6; };
}
