// Volcano Island: a huge smoking volcano in the middle of the circuit that erupts now and then (lava bombs fly
// out of the glowing crater), lava streams down its sides, a lava river, ash drifting down, steam vents,
// black basalt rocks, burnt trees, glowing lava pools and warning signs.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTex, noise, rng } from "./track.js";
import { glowTexture } from "./cars3d.js";

const stripes = (c, w, h, a, b) => { c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; c.fillRect(0, 0, w / 2, h); c.fillStyle = "rgba(0,0,0,0.15)"; c.fillRect(0, h - 6, w, 6); };

export const VOLCANO_THEME = {
  asphalt: "#2e2b2a", line: "#e8dccb",
  ground: (c, w, h, r) => {
    noise(c, w, h, "#2a2422", 55, 30000, r, 2);
    // reddish cracks in the basalt
    c.strokeStyle = "rgba(160,50,10,0.35)"; c.lineWidth = 2;
    for (let k = 0; k < 40; k++) { c.beginPath(); let x = r() * w, y = r() * h; c.moveTo(x, y); for (let q = 0; q < 5; q++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; c.lineTo(x, y); } c.stroke(); }
    for (let k = 0; k < 30; k++) { c.fillStyle = `rgba(90,80,75,${0.2 + r() * 0.2})`; c.beginPath(); c.arc(r() * w, r() * h, 3 + r() * 9, 0, 7); c.fill(); }
  },
  groundRepeat: 16,
  kerb: ["#d00000", "#1f1b1a"],
  wall: (c, w, h) => stripes(c, w, h, "#1f1b1a", "#ff6a00"),
  wallH: 1.1,
  hills: [0x231e1c, 0x2f2724, 0x3d322d], hillH: 0.7,
  banner: ["#1a0500", "#ff4800", "#ffd166"],
  embankment: 0x2f2926,
  lampColor: 0xffb37a, lampEvery: 40,
  lava: true,
};

export function volcanoScenery(T, r) {
  const B = T.bounds;
  const cx = B.cx, cz = B.cz + 10; // the volcano sits in the middle of the island
  const g = new THREE.Group();
  T.group.add(g);

  // --- the volcano: a polar heightfield with a concave stratovolcano profile, eroded gullies and ridges,
  //     a summit crater with a lava lake, rock colours by height and steepness
  const R = 318, H = 285, RC = 46, CD = 34; // base radius, height, crater radius, crater depth
  const hash3 = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
  const sm = (t) => t * t * (3 - 2 * t);
  const vnoise = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    const L = (a, b, t) => a + (b - a) * t;
    const c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
    return L(L(L(c(0, 0, 0), c(1, 0, 0), xf), L(c(0, 1, 0), c(1, 1, 0), xf), yf), L(L(c(0, 0, 1), c(1, 0, 1), xf), L(c(0, 1, 1), c(1, 1, 1), xf), yf), zf) * 2 - 1;
  };
  const fbm = (x, y, z, o = 5) => { let v = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++) { v += a * vnoise(x * f, y * f, z * f); a *= 0.5; f *= 2.03; } return v; };
  function height(x, z) {
    const dx = x - cx, dz = z - cz, rr = Math.hypot(dx, dz), th = Math.atan2(dz, dx);
    if (rr >= R) return -0.4;
    const ca = Math.cos(th), sa = Math.sin(th);
    // warp the radius a little so the outline is not a perfect circle
    const rw = rr * (1 + 0.08 * fbm(ca * 1.5, sa * 1.5, 3.1, 3));
    const u = Math.min(1, Math.max(0, (rw - RC) / (R - RC)));
    let h = H * Math.pow(1 - u, 1.75);                     // concave flanks
    if (rw < RC) { const q = rw / RC; h = H - CD * (1 - q * q) + 4 * q; } // crater bowl
    // gullies and ridges radiating from the top: ridged noise around the mountain, stretched down the slope
    const ridge = 1 - Math.abs(fbm(ca * 6, sa * 6, rr * 0.006, 4));
    const mid = Math.sin(Math.PI * Math.min(1, rr / R)) * (rr > RC ? 1 : 0);
    h += (ridge - 0.55) * 34 * mid;
    h += fbm(dx * 0.02, dz * 0.02, 7.7, 4) * 9 * mid + fbm(dx * 0.08, dz * 0.08, 1.3, 3) * 2.5;
    // fade into the plain at the foot
    if (rr > R - 40) h *= sm((R - rr) / 40);
    return h - 0.4;
  }
  const NR = 150, NS = 300;
  const vpos = [], vcol = [], vuv = [], vidx = [];
  const cBasalt = new THREE.Color(0x2a2523), cBrown = new THREE.Color(0x4b3b31), cAsh = new THREE.Color(0x716861), cRust = new THREE.Color(0x7a3e26), cDark = new THREE.Color(0x171312);
  for (let i = 0; i <= NR; i++) {
    const rr = R * Math.pow(i / NR, 1.15);
    for (let j = 0; j <= NS; j++) {
      const th = (j / NS) * Math.PI * 2;
      const x = cx + Math.cos(th) * rr, z = cz + Math.sin(th) * rr;
      const y = height(x, z);
      vpos.push(x, y, z);
      vuv.push(x / 18, z / 18);
      // colour from height and steepness
      const e = 2, gx = height(x + e, z) - height(x - e, z), gz = height(x, z + e) - height(x, z - e);
      const slope = Math.min(1, Math.hypot(gx, gz) / (2 * e) / 1.6);
      const hf = Math.max(0, y) / H;
      const c = cBasalt.clone().lerp(cBrown, 0.35 + 0.35 * fbm(x * 0.01, z * 0.01, 2.2, 3)).lerp(cAsh, Math.max(0, hf - 0.45) * 1.4).lerp(cDark, slope * 0.55);
      if (rr < RC * 1.35) c.lerp(cRust, 0.55 * (1 - rr / (RC * 1.35)) + 0.2);
      vcol.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) {
    const a0 = i * (NS + 1) + j, a1 = a0 + 1, b0 = a0 + NS + 1, b1 = b0 + 1;
    vidx.push(a0, b0, a1, a1, b0, b1);
  }
  const vgeo = new THREE.BufferGeometry();
  vgeo.setAttribute("position", new THREE.Float32BufferAttribute(vpos, 3));
  vgeo.setAttribute("color", new THREE.Float32BufferAttribute(vcol, 3));
  vgeo.setAttribute("uv", new THREE.Float32BufferAttribute(vuv, 2));
  vgeo.setIndex(vidx);
  vgeo.computeVertexNormals();
  if (vgeo.attributes.normal.getY(NS + 5) < 0) { for (let i = 0; i < vidx.length; i += 3) [vidx[i + 1], vidx[i + 2]] = [vidx[i + 2], vidx[i + 1]]; vgeo.setIndex(vidx); vgeo.computeVertexNormals(); }
  const rockTex = canvasTex(256, 256, (c, w, h) => {
    noise(c, w, h, "#9a9a9a", 70, 26000, rng(17), 2);
    const rr = rng(18);
    for (let k = 0; k < 120; k++) { c.fillStyle = `rgba(${rr() < 0.5 ? "40,40,40" : "200,200,200"},${0.08 + rr() * 0.12})`; c.beginPath(); c.arc(rr() * w, rr() * h, 1 + rr() * 6, 0, 7); c.fill(); }
  });
  const mountain = new THREE.Mesh(vgeo, new THREE.MeshStandardMaterial({ vertexColors: true, map: rockTex, roughness: 0.97 }));
  mountain.castShadow = mountain.receiveShadow = true;
  g.add(mountain);
  const coneR = (y) => { const u = 1 - Math.pow(Math.max(0, y) / H, 1 / 1.75); return RC + u * (R - RC); };
  const crH = H - CD + 1;

  // crater lava lake: molten, slowly churning
  const lakeTex = canvasTex(256, 256, (c, w, h) => {
    const gr = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    gr.addColorStop(0, "#ffe066"); gr.addColorStop(0.5, "#ff7b00"); gr.addColorStop(1, "#7a1a00");
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    const rr = rng(31);
    for (let k = 0; k < 60; k++) {
      const x = rr() * w, y = rr() * h, s = 6 + rr() * 22;
      c.fillStyle = `rgba(35,14,6,${0.55 + rr() * 0.35})`;
      c.beginPath(); for (let q = 0; q < 8; q++) { const a = (q / 8) * 6.28; c.lineTo(x + Math.cos(a) * s * (0.6 + rr() * 0.5), y + Math.sin(a) * s * (0.6 + rr() * 0.5)); } c.fill();
    }
  });
  lakeTex.wrapS = lakeTex.wrapT = THREE.RepeatWrapping;
  const lavaMat = new THREE.MeshStandardMaterial({ map: lakeTex, emissiveMap: lakeTex, emissive: 0xffffff, emissiveIntensity: 1.6, roughness: 0.8 });
  const crater = new THREE.Mesh(new THREE.CircleGeometry(RC * 0.62, 40), lavaMat);
  crater.rotation.x = -Math.PI / 2; crater.position.set(cx, crH + 2, cz);
  g.add(crater);
  const craterLight = new THREE.PointLight(0xff5a1f, 0, 1200, 1.1);
  craterLight.position.set(cx, H + 40, cz);
  g.add(craterLight);

  // lava flows: each follows the steepest way down from a notch in the crater rim, so it runs in the gullies;
  // a dark cooling crust with glowing cracks, brightest near the vent and fading as it cools downhill
  const flowGeos = [];
  for (let k = 0; k < 3; k++) {
    let th = 0.7 + k * 2.1 + (r() - 0.5) * 0.5;
    let x = cx + Math.cos(th) * (RC + 3), z = cz + Math.sin(th) * (RC + 3);
    const path = [];
    let vx = Math.cos(th), vz = Math.sin(th);
    for (let s = 0; s < 260; s++) {
      path.push([x, z]);
      const e = 1.5, gx = height(x + e, z) - height(x - e, z), gz = height(x, z + e) - height(x, z - e);
      const gl = Math.hypot(gx, gz) || 1;
      vx = vx * 0.6 - (gx / gl) * 0.4; vz = vz * 0.6 - (gz / gl) * 0.4;
      const vl = Math.hypot(vx, vz); vx /= vl; vz /= vl;
      x += vx * 2.5; z += vz * 2.5;
      if (Math.hypot(x - cx, z - cz) > R * (0.62 + k * 0.08)) break;
    }
    const n = path.length, pos = [], uv = [], col = [], idx = [];
    for (let s = 0; s < n; s++) {
      const [px, pz] = path[s], [qx, qz] = path[Math.min(n - 1, s + 1)], [ox, oz] = path[Math.max(0, s - 1)];
      let tx = qx - ox, tz = qz - oz; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const f = s / (n - 1);
      const wdt = 3 + f * 9 + Math.sin(s * 0.4) * 1.2;
      const heat = Math.pow(1 - f, 1.4);
      for (const side of [-1, 1]) {
        const vx2 = px - tz * wdt * side, vz2 = pz + tx * wdt * side;
        pos.push(vx2, height(vx2, vz2) + 0.6, vz2);
        uv.push(side < 0 ? 0 : 1, s * 2.5 / 30);
        col.push(heat, heat, heat);
      }
      if (s < n - 1) { const a2 = s * 2; idx.push(a2, a2 + 1, a2 + 2, a2 + 1, a2 + 3, a2 + 2); }
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    fg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    fg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    fg.setIndex(idx);
    fg.computeVertexNormals();
    if (fg.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; fg.setIndex(idx); fg.computeVertexNormals(); }
    flowGeos.push(fg);
  }
  const crustTex = canvasTex(128, 512, (c, w, h) => { // colour: dark crust
    noise(c, w, h, "#2a1d17", 50, 9000, rng(41), 2);
  });
  const veinTex = canvasTex(128, 512, (c, w, h) => { // glow: cracks of molten rock between crust plates
    c.fillStyle = "#000"; c.fillRect(0, 0, w, h);
    const rr = rng(42);
    c.lineCap = "round";
    for (let k = 0; k < 70; k++) {
      let x = rr() * w, y = rr() * h;
      c.strokeStyle = rr() < 0.5 ? "#ff8a1a" : "#ffcf4a"; c.lineWidth = 1 + rr() * 3.5;
      c.beginPath(); c.moveTo(x, y);
      for (let q = 0; q < 4; q++) { x += (rr() - 0.5) * 40; y += rr() * 40; c.lineTo(x, y); }
      c.stroke();
    }
    const gr = c.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, "rgba(255,120,20,0.0)"); gr.addColorStop(0.5, "rgba(255,120,20,0.35)"); gr.addColorStop(1, "rgba(255,120,20,0.0)");
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  });
  const streamMat = new THREE.MeshStandardMaterial({ map: crustTex, emissiveMap: veinTex, emissive: 0xffffff, emissiveIntensity: 1.6, vertexColors: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
  // cooler lava (lower down) glows less: multiply the glow by the vertex colour
  streamMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;"); };
  if (flowGeos.length) g.add(new THREE.Mesh(mergeGeometries(flowGeos), streamMat));

  // --- ash plume: soft billowing cloud puffs rising from the crater and drifting with the wind
  const smokeTex = glowTexture();
  const puffTex = canvasTex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const rr = rng(51);
    for (let k = 0; k < 26; k++) {
      const x = w / 2 + (rr() - 0.5) * w * 0.5, y = h / 2 + (rr() - 0.5) * h * 0.5, s = w * (0.12 + rr() * 0.2);
      const gr = c.createRadialGradient(x, y, 0, x, y, s);
      const v = 150 + Math.floor(rr() * 90);
      gr.addColorStop(0, `rgba(${v},${v},${v},0.55)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
      c.fillStyle = gr; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill();
    }
  }, false);
  const smoke = [];
  for (let k = 0; k < 64; k++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: 0x5a524d, transparent: true, depthWrite: false, opacity: 0.6 }));
    m.material.rotation = r() * 6.28;
    m.userData = { t: k / 64, j: (r() - 0.5) * 2, s: 0.8 + r() * 0.5 };
    g.add(m);
    smoke.push(m);
  }
  const ventGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0xff5a00, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.8 }));
  ventGlow.scale.set(160, 90, 1); ventGlow.position.set(cx, H + 10, cz);
  g.add(ventGlow);

  // --- lava bombs for eruptions
  const bombGeo = new THREE.IcosahedronGeometry(2.6, 0);
  const bombs = [];
  for (let k = 0; k < 18; k++) {
    const b = new THREE.Mesh(bombGeo, lavaMat);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0xff6a00, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    glow.scale.set(16, 16, 1);
    b.add(glow);
    b.visible = false;
    g.add(b);
    bombs.push({ m: b, v: new THREE.Vector3(), live: false });
  }

  // --- falling ash over the whole island
  const ashN = 2500, ashPos = new Float32Array(ashN * 3);
  const span = Math.max(B.maxX - B.minX, B.maxZ - B.minZ) + 300;
  for (let k = 0; k < ashN; k++) { ashPos[k * 3] = cx + (r() - 0.5) * span; ashPos[k * 3 + 1] = r() * 90; ashPos[k * 3 + 2] = cz + (r() - 0.5) * span; }
  const ashGeo = new THREE.BufferGeometry();
  ashGeo.setAttribute("position", new THREE.BufferAttribute(ashPos, 3));
  const ash = new THREE.Points(ashGeo, new THREE.PointsMaterial({ color: 0x9a8f88, size: 0.35, transparent: true, opacity: 0.8, depthWrite: false }));
  ash.frustumCulled = false;
  g.add(ash);

  // --- rocks, burnt trees, lava pools, steam vents, warning signs
  const free = (x, z, clear) => T.freeSpot(x, z, clear) && Math.hypot(x - cx, z - cz) > R + 20;
  const spots = [];
  for (let k = 0, tries = 0; spots.length < 260 && tries < 6000; tries++) {
    const x = B.minX - 450 + r() * (B.maxX - B.minX + 900), z = B.minZ - 450 + r() * (B.maxZ - B.minZ + 900);
    if (free(x, z, 6)) spots.push([x, z]);
  }
  const rockGeos = [], treeGeos = [];
  spots.forEach(([x, z], k) => {
    if (k % 3 === 0) {
      const h = 5 + r() * 6;
      const tr = new THREE.CylinderGeometry(0.15, 0.35, h, 5); tr.translate(x, h / 2, z);
      const b1 = new THREE.CylinderGeometry(0.07, 0.14, h * 0.45, 4); b1.rotateZ(0.8); b1.translate(x + h * 0.15, h * 0.7, z);
      const b2 = new THREE.CylinderGeometry(0.06, 0.12, h * 0.35, 4); b2.rotateX(-0.9); b2.translate(x, h * 0.6, z - h * 0.12);
      treeGeos.push(tr, b1, b2);
    } else {
      const s = 1.5 + r() * (k % 7 === 0 ? 9 : 3.5);
      const rk = new THREE.DodecahedronGeometry(s, 0);
      rk.scale(1, 0.55 + r() * 0.5, 1); rk.rotateY(r() * 3); rk.translate(x, s * 0.25, z);
      rockGeos.push(rk);
    }
  });
  if (rockGeos.length) { const m = new THREE.Mesh(mergeGeometries(rockGeos), new THREE.MeshStandardMaterial({ color: 0x24201e, roughness: 0.95, flatShading: true })); m.castShadow = m.receiveShadow = true; g.add(m); }
  if (treeGeos.length) { const m = new THREE.Mesh(mergeGeometries(treeGeos), new THREE.MeshStandardMaterial({ color: 0x141110, roughness: 1 })); m.castShadow = true; g.add(m); }

  const poolMat = new THREE.MeshStandardMaterial({ color: 0xff6a00, emissive: 0xff5000, emissiveIntensity: 1.8, roughness: 0.7 });
  const crustMat = new THREE.MeshStandardMaterial({ color: 0x1c1817, roughness: 1 });
  const vents = [];
  let pools = 0;
  for (let i = 30; i < T.N; i += 61) {
    if (T.zone[i] !== "normal") continue;
    const side = (i / 61) % 2 < 1 ? 1 : -1;
    const [x, , z] = T.at(i, side * (T.wallOff + 14 + r() * 10), 0);
    if (!T.farFromTrack(x, z, T.wallOff + 8)) continue;
    if (pools++ % 2 === 0) {
      const rr = 4 + r() * 5;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(rr + 1.4, rr + 2.2, 0.6, 14), crustMat); rim.position.set(x, 0.2, z);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(rr, 16), poolMat); pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.55, z);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0xff5a00, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.6 }));
      gl.scale.set(rr * 4, rr * 2.4, 1); gl.position.set(x, 2, z);
      g.add(rim, pool, gl);
    } else vents.push([x, z]);
  }
  const steam = [];
  vents.forEach(([x, z]) => {
    for (let k = 0; k < 6; k++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0xdedede, transparent: true, depthWrite: false, opacity: 0 }));
      m.userData = { x, z, t: k / 6 };
      g.add(m); steam.push(m);
    }
  });

  // warning signs by the track
  const signTex = canvasTex(256, 160, (c, w, h) => {
    c.fillStyle = "#ffd60a"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#111"; c.fillRect(6, 6, w - 12, 6); c.fillRect(6, h - 12, w - 12, 6);
    c.font = "900 58px Arial Black, Arial"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("⚠ LAVA", w / 2, h / 2 - 14);
    c.font = "800 26px Arial"; c.fillText("KEEP ON THE ROAD", w / 2, h / 2 + 38);
  }, false);
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.15 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
  for (let i = 80; i < T.N; i += 170) {
    if (T.zone[i] !== "normal") continue;
    const s = new THREE.Group();
    const board = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.5), signMat); board.position.y = 3;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 0.2), postMat); post.position.y = 1.5;
    s.add(board, post);
    const [x, , z] = T.at(i, (i % 2 ? 1 : -1) * (T.wallOff + 2.5), 0);
    s.position.set(x, 0, z); s.lookAt(T.px[i], 0, T.pz[i]);
    T.group.add(s);
  }

  // --- animation
  let t = 0, nextErupt = 6 + r() * 6, erupt = 0;
  const top = new THREE.Vector3(cx, crH + 4, cz);
  T.erupts = true;
  T.animate = (dt) => {
    t += dt;
    // smoke rises, grows and fades; thicker during an eruption
    for (const m of smoke) {
      const D = m.userData;
      D.t = (D.t + dt * (0.022 + erupt * 0.03)) % 1;
      const u = D.t;
      // a column that rises fast, then bends over in the wind and spreads out
      m.position.set(cx + u * u * 380 + D.j * (20 + u * 120), crH + 10 + Math.sqrt(u) * 420, cz + u * u * 90 + D.j * (10 + u * 60));
      const s = (45 + u * 340) * D.s;
      m.scale.set(s, s, 1);
      m.material.rotation += dt * 0.02 * D.j;
      m.material.opacity = Math.min(1, u * 10) * (1 - u) * (0.9 + erupt * 0.1);
      const glow = T.lampsOn ? Math.max(0, 1 - u * 5) : Math.max(0, 1 - u * 8) * 0.5;
      m.material.color.setRGB(0.32 + glow * 0.6, 0.29 + glow * 0.18, 0.27 + glow * 0.02);
    }
    lakeTex.offset.set(Math.sin(t * 0.05) * 0.2, t * 0.01);
    ventGlow.material.opacity = (T.lampsOn ? 0.8 : 0.35) + erupt * 0.5;
    // eruptions
    nextErupt -= dt;
    if (nextErupt <= 0) {
      nextErupt = 9 + Math.random() * 10;
      erupt = 1;
      bombs.forEach((b) => {
        const a = Math.random() * 6.28, sp = 25 + Math.random() * 45;
        b.m.position.copy(top);
        b.v.set(Math.cos(a) * sp * 0.6, 45 + Math.random() * 40, Math.sin(a) * sp * 0.6);
        b.live = true; b.m.visible = true;
      });
      if (T.onErupt) T.onErupt();
    }
    erupt = Math.max(0, erupt - dt * 0.25);
    for (const b of bombs) {
      if (!b.live) continue;
      b.v.y -= 9.81 * dt;
      b.m.position.addScaledVector(b.v, dt);
      b.m.rotation.x += dt * 3;
      const d = Math.hypot(b.m.position.x - cx, b.m.position.z - cz);
      if (b.m.position.y < 0 || (b.v.y < 0 && d < coneR(b.m.position.y))) { b.live = false; b.m.visible = false; }
    }
    crater.material.emissiveIntensity = 1.6 + erupt * 2.5 + Math.sin(t * 3) * 0.2;
    craterLight.intensity = T.lampsOn ? 4 + erupt * 10 : erupt * 6;
    // ash falls and drifts, wrapping round
    const a = ashGeo.attributes.position.array;
    for (let k = 0; k < ashN; k++) {
      a[k * 3 + 1] -= dt * (1.2 + (k % 5) * 0.2);
      a[k * 3] += dt * 0.8 * Math.sin(t * 0.3 + k);
      if (a[k * 3 + 1] < 0) a[k * 3 + 1] += 90;
    }
    ashGeo.attributes.position.needsUpdate = true;
    // steam vents puff
    for (const m of steam) {
      m.userData.t = (m.userData.t + dt * 0.25) % 1;
      const u = m.userData.t;
      m.position.set(m.userData.x + u * 3, 1 + u * 14, m.userData.z);
      const s = 3 + u * 10; m.scale.set(s, s, 1);
      m.material.opacity = Math.sin(u * Math.PI) * 0.45;
    }
  };
  T.onLamps = (on) => { T.lampsOn = on; streamMat.emissiveIntensity = on ? 2.4 : 1.1; poolMat.emissiveIntensity = on ? 2.4 : 1.5; signMat.emissiveIntensity = on ? 0.6 : 0.15; };
}
