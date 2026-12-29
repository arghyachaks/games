// Planet definitions and world generation: terrain, sky, plants, day and night.
import * as THREE from "three";

export const PLANETS = [
  { id: "verdania", name: "Verdania", tag: "Glowing jungle", boss: "Thornback", bossHp: 3000, bossSpeed: 1,
    ground: [0x1f4a2a, 0x3f7a34, 0x6e6a45], sky: [0x3f7fc4, 0xbfe3c8], night: [0x02040d, 0x0b1a2c], fog: 0.0075, sun: 0xfff0d0,
    hills: 5.5, plants: "jungle", glowA: 0x46ffd0, glowB: 0xc77bff, moons: [0xd9e6ff, 0xff9ecb],
    skitter: { id: "v", body: 0x4f8f3c, belly: 0xd9d27a, dark: 0x23451f, accent: 0xff7a2f, eye: 0xffd23a },
    bat: { id: "v", dark: 0x2a2350, accent: 0x6b4fd0, eye: 0x7dffea },
    beast: { id: "v", body: 0x4a6b45, belly: 0xc2b27a, dark: 0x243322, eye: 0xffb020, crystal: 0x46ffd0 } },
  { id: "embera", name: "Embera", tag: "Burning red canyons", boss: "Cindermaw", bossHp: 4200, bossSpeed: 1.12,
    ground: [0x4a1f16, 0x8e3d22, 0xb8713c], sky: [0x8b3a4a, 0xffb366], night: [0x0a0308, 0x2a0d10], fog: 0.0085, sun: 0xffc890,
    hills: 8, plants: "canyon", glowA: 0xff7a1a, glowB: 0xffd23a, moons: [0xffc9a0, 0xff5a4a],
    skitter: { id: "e", body: 0xa33a22, belly: 0xf0b060, dark: 0x3a1410, accent: 0xffd23a, eye: 0xffffff },
    bat: { id: "e", dark: 0x3a0f14, accent: 0xd04a2a, eye: 0xffd23a },
    beast: { id: "e", body: 0x6e2a20, belly: 0xd98a4a, dark: 0x1f0f0e, eye: 0xffe23a, crystal: 0xff7a1a } },
  { id: "frostholm", name: "Frostholm", tag: "Frozen ice moon", boss: "Frostfang", bossHp: 5400, bossSpeed: 1.22,
    ground: [0x7a9cc0, 0xdbe9f5, 0xffffff], sky: [0x31558a, 0xc4def2], night: [0x01030c, 0x0a1838], fog: 0.009, sun: 0xdfeeff,
    hills: 6.5, plants: "ice", glowA: 0x5ad2ff, glowB: 0xa8b8ff, moons: [0xffffff, 0x8fd0ff],
    skitter: { id: "f", body: 0x6f93b8, belly: 0xf2f8ff, dark: 0x2a3f66, accent: 0x7de8ff, eye: 0x6fe0ff },
    bat: { id: "f", dark: 0x25355c, accent: 0x7fb4e8, eye: 0xbff4ff },
    beast: { id: "f", body: 0xc4d6e8, belly: 0xf4f9ff, dark: 0x3d5578, eye: 0x39c8ff, crystal: 0x5ad2ff } },
];

export const RADIUS = 85;

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return (hash(xi, zi) * (1 - u) + hash(xi + 1, zi) * u) * (1 - v) + (hash(xi, zi + 1) * (1 - u) + hash(xi + 1, zi + 1) * u) * v;
}
export const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

function makeHeight(P, index) {
  const ox = index * 37.7;
  return (x, z) => {
    let h = (noise(x * 0.028 + ox, z * 0.028) - 0.5) * P.hills + (noise(x * 0.09, z * 0.09 + ox) - 0.5) * P.hills * 0.22;
    const r = Math.hypot(x, z);
    h *= Math.min(1, Math.max(0.12, (r - 6) / 14));            // flat landing zone
    if (r > RADIUS - 8) h += Math.min(11, Math.pow((r - RADIUS + 8) / 8, 2) * 7); // ring of cliffs
    return h;
  };
}

function detailTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d"), img = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const n = 205 + (noise(x / 9, y / 9) - 0.5) * 60 + (hash(x, y) - 0.5) * 55, i = (y * 256 + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, n)); img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(44, 44); t.anisotropy = 4;
  return t;
}

export function buildWorld(index) {
  const P = PLANETS[index], group = new THREE.Group(), height = makeHeight(P, index);
  let R = rng(1000 + index * 77);
  const colliders = [];
  // terrain
  const size = RADIUS * 2 + 40, geo = new THREE.PlaneGeometry(size, size, 220, 220);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const [lo, mid, hi] = P.ground.map((c) => new THREE.Color(c)), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = height(x, z);
    pos.setY(i, y);
    c.copy(lo).lerp(mid, THREE.MathUtils.smoothstep(y + (noise(x * 0.15, z * 0.15) - 0.5) * 3, -2, 0.8));
    c.lerp(hi, THREE.MathUtils.smoothstep(y + (noise(x * 0.3, z * 0.3) - 0.5) * 2, 1.2, 4));
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const tex = detailTexture();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: tex, bumpMap: tex, bumpScale: 1.4, roughness: index === 2 ? 0.55 : 0.95 }));
  ground.receiveShadow = true; group.add(ground);

  // instanced scenery
  const dummy = new THREE.Object3D();
  function scatter(geometry, material, count, o) {
    const m = new THREE.InstancedMesh(geometry, material, count);
    let n = 0, tries = 0;
    while (n < count && tries++ < count * 6) {
      const a = R() * Math.PI * 2, r = (o.min ?? 9) + Math.sqrt(R()) * ((o.max ?? RADIUS + 6) - (o.min ?? 9)), x = Math.cos(a) * r, z = Math.sin(a) * r;
      const s = o.scale[0] + R() * (o.scale[1] - o.scale[0]);
      dummy.position.set(x, height(x, z) - (o.sink ?? 0.1) * s, z);
      dummy.rotation.set((R() - 0.5) * (o.tilt ?? 0.1), R() * 6.3, (R() - 0.5) * (o.tilt ?? 0.1));
      dummy.scale.set(s, s * (0.8 + R() * 0.5), s); dummy.updateMatrix(); m.setMatrixAt(n++, dummy.matrix);
      if (o.solid && r < RADIUS) colliders.push({ x, z, r: o.solid * s });
    }
    m.count = n; m.castShadow = o.shadow !== false; m.receiveShadow = true; group.add(m); return m;
  }
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: false, ...o });
  const glowMat = (color, i = 1.2) => new THREE.MeshStandardMaterial({ color: 0x223344, emissive: color, emissiveIntensity: i, roughness: 0.4 });
  const lumpy = (g, amt) => { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + (noise(v.x * 3 + v.y * 2, v.z * 3) - 0.5) * amt); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
  const lift = (g, y) => (g.translate(0, y, 0), g);
  function tube(points, radius, taper, seg = 16) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const g = new THREE.TubeGeometry(curve, seg, radius, 8, false), p = g.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { const t = Math.floor(i / 9) / seg; curve.getPointAt(t, q); v.fromBufferAttribute(p, i).sub(q).multiplyScalar(1 - t * taper).add(q); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g;
  }
  const rockGeo = lumpy(new THREE.IcosahedronGeometry(1, 3), 0.7);
  scatter(rockGeo, mat([0x56604e, 0x6b2f20, 0x9fb6cf][index]), 110, { scale: [0.4, 2.2], solid: 0.85, sink: 0.3, tilt: 0.6 });
  scatter(rockGeo, mat([0x3c4a38, 0x4a2018, 0x7d99b8][index]), 70, { min: RADIUS - 4, max: RADIUS + 14, scale: [4, 9], sink: 0.2, tilt: 0.4, shadow: false });

  const blade = new THREE.ConeGeometry(0.05, 0.7, 3); blade.translate(0, 0.35, 0);
  const tuft = [0, 1, 2, 3, 4].map((i) => blade.clone().rotateZ((i - 2) * 0.28).rotateY(i * 1.3));
  const tg = mergeSimple(tuft);
  scatter(tg, mat([0x4f9c3e, 0xc56a2c, 0xbcd8ee][index]), index === 0 ? 1600 : 700, { min: 4, max: RADIUS, scale: [0.5, 1.4], shadow: false });

  if (P.plants === "jungle") {
    const trunk = tube([[0, 0, 0], [0.3, 2.4, 0], [-0.1, 4.6, 0.2], [0.2, 6.6, 0]], 0.42, 0.6);
    const canopy = mergeSimple([0, 1, 2, 3, 4].map((i) => lumpy(new THREE.IcosahedronGeometry(1.5 - i * 0.12, 3), 0.55).scale(1, 0.55, 1).translate(Math.cos(i * 1.7) * 1.4 * (i ? 1 : 0), 6.6 + (i % 2) * 0.6, Math.sin(i * 1.7) * 1.4 * (i ? 1 : 0))));
    for (const [leaf, n] of [[0x1f6b45, 55], [0x2f8a3f, 45]]) {
      const st = R; const seed = Math.floor(st() * 1e6) + 1;
      const a = rng(seed), b = rng(seed);
      withRng(a, () => scatter(trunk, mat(0x4a3826), n, { min: 12, scale: [0.8, 1.7], solid: 0.45 }));
      withRng(b, () => scatter(canopy, mat(leaf), n, { min: 12, scale: [0.8, 1.7] }));
    }
    const frond = new THREE.SphereGeometry(1, 10, 6).scale(0.22, 0.05, 1).translate(0, 0, 1);
    const fern = mergeSimple([0, 1, 2, 3, 4, 5].map((i) => frond.clone().rotateX(-0.55).rotateY(i * 1.05).translate(0, 0.25, 0)));
    scatter(fern, mat(0x3d9a52), 260, { min: 7, scale: [0.5, 1.2], shadow: false });
  } else if (P.plants === "canyon") {
    const spire = lift(lumpy(new THREE.CylinderGeometry(0.5, 1.5, 9, 14, 10), 0.35), 4.5);
    scatter(spire, mat(0x8a3820), 55, { min: 16, scale: [0.6, 1.7], solid: 1.2 });
    const branch = mergeSimple([tube([[0, 0, 0], [0.1, 1.4, 0], [0, 2.8, 0.1]], 0.22, 0.8), tube([[0, 1.1, 0], [0.9, 1.8, 0], [1.1, 2.8, 0]], 0.13, 0.85), tube([[0, 1.5, 0], [-0.8, 2.1, 0.3], [-0.9, 3.0, 0.4]], 0.11, 0.85)]);
    scatter(branch, mat(0x2a1512), 70, { min: 10, scale: [0.7, 1.6], solid: 0.25 });
  } else {
    const pine = mergeSimple([0, 1, 2, 3].map((i) => lumpy(new THREE.ConeGeometry(1.7 - i * 0.35, 1.9, 14, 3), 0.25).translate(0, 1.7 + i * 1.05, 0)).concat([new THREE.CylinderGeometry(0.2, 0.28, 1.6, 8).translate(0, 0.7, 0)]));
    scatter(pine, mat(0x7fb0d8, { roughness: 0.4 }), 90, { min: 12, scale: [0.7, 1.6], solid: 0.5 });
  }
  // glowing plants: what makes the night alive
  const cap = new THREE.SphereGeometry(0.45, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1).translate(0, 0.8, 0);
  const stem = new THREE.CylinderGeometry(0.07, 0.12, 0.8, 8).translate(0, 0.4, 0);
  const crystal = mergeSimple([0, 1, 2, 3].map((i) => new THREE.OctahedronGeometry(0.3).scale(1, 2.8 - i * 0.4, 1).rotateZ((i - 1.5) * 0.35).translate((i - 1.5) * 0.3, 0.6, (i % 2) * 0.25)));
  const glows = [glowMat(P.glowA, 1), glowMat(P.glowB, 1)];
  if (index === 0) {
    const seed = 4242;
    withRng(rng(seed), () => scatter(cap, glows[0], 90, { min: 7, scale: [0.4, 1.9] }));
    withRng(rng(seed), () => scatter(stem, mat(0xc8d8c0), 90, { min: 7, scale: [0.4, 1.9] }));
    scatter(crystal, glows[1], 30, { min: 10, scale: [0.5, 1.3], solid: 0.5 });
  } else {
    scatter(crystal, glows[0], 60, { min: 8, scale: [0.5, 2], solid: 0.45, tilt: 0.35 });
    scatter(crystal, glows[1], 40, { min: 10, scale: [0.4, 1.2], solid: 0.45, tilt: 0.35 });
  }
  function withRng(temp, fn) { const keep = R; R = temp; fn(); R = keep; }

  // your landing ship
  const ship = new THREE.Group(), hull = mat(0xb9c4d2, { metalness: 0.35, roughness: 0.5 }), trim = mat(0xe8642c, { metalness: 0.4, roughness: 0.4 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.3, 3, 8, 24), hull); body.rotation.z = Math.PI / 2; body.position.y = 1.9; ship.add(body);
  const win = new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 14), mat(0x123a5a, { metalness: 0.9, roughness: 0.08 })); win.scale.set(1.2, 0.7, 0.9); win.position.set(1.7, 2.6, 0); ship.add(win);
  for (const s of [1, -1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2, 0.16, 1.8), trim); wing.position.set(-0.7, 1.6, 1.9 * s); wing.rotation.x = -0.12 * s; ship.add(wing);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.5, 8), hull); leg.position.set(0.9 * s, 0.65, 0.9 * s); leg.rotation.z = 0.25 * s; ship.add(leg);
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 0.9, 16), trim); eng.rotation.z = Math.PI / 2; eng.position.set(-2.8, 1.9, 0.75 * s); ship.add(eng);
    const fire = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16), glowMat(0x5ad2ff, 2)); fire.rotation.y = -Math.PI / 2; fire.position.set(-3.27, 1.9, 0.75 * s); ship.add(fire);
  }
  ship.traverse((o) => (o.castShadow = o.receiveShadow = true));
  ship.position.set(-7, height(-7, -6), -6); ship.rotation.y = 0.7; group.add(ship);
  colliders.push({ x: -7, z: -6, r: 2.6 });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), glowMat(0xff4a4a, 3)); beacon.position.set(-7, height(-7, -6) + 3.6, -6); group.add(beacon);

  // sky: gradient dome, stars, two moons
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, night: { value: 0 } },
    vertexShader: "varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `uniform vec3 top,bottom; uniform float night; varying vec3 p;
      float h(vec3 q){ return fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453); }
      void main(){ vec3 d=normalize(p); vec3 c=mix(bottom,top,pow(clamp(d.y,0.,1.),0.55));
        vec3 q=floor(d*190.); float s=step(0.9965,h(q))*h(q.zyx); c+=vec3(s)*night*1.6*smoothstep(0.,0.2,d.y);
        float band=exp(-pow((d.y-0.45-0.25*d.x)*5.,2.)); c+=vec3(0.10,0.07,0.16)*band*night;
        gl_FragColor=vec4(c,1.); 
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), skyMat); group.add(sky);
  P.moons.forEach((color, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(i ? 9 : 24, 32, 20), new THREE.MeshBasicMaterial({ color, map: detailTexture(), fog: false, transparent: true }));
    m.material.map.repeat.set(2, 1); m.position.set(i ? 150 : -190, i ? 120 : 90, i ? -250 : -240); group.add(m); (group.userData.moons ||= []).push(m);
  });

  // drifting spores / snow / embers
  const n = 500, mp = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) mp.set([(R() - 0.5) * 60, R() * 14, (R() - 0.5) * 60], i * 3);
  const motesGeo = new THREE.BufferGeometry(); motesGeo.setAttribute("position", new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(motesGeo, new THREE.PointsMaterial({ color: [0xb8ffd8, 0xffa040, 0xffffff][index], size: index === 2 ? 0.14 : 0.09, transparent: true, opacity: 0.8, depthWrite: false }));
  motes.frustumCulled = false; group.add(motes);

  const sun = new THREE.DirectionalLight(P.sun, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, far: 120 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  const hemi = new THREE.HemisphereLight(P.sky[1], P.ground[0], 1.2);
  group.add(sun, sun.target, hemi);

  const fog = new THREE.FogExp2(0x000000, P.fog);
  const dayTop = new THREE.Color(P.sky[0]), dayBot = new THREE.Color(P.sky[1]), nTop = new THREE.Color(P.night[0]), nBot = new THREE.Color(P.night[1]), dusk = new THREE.Color(0xff8a5a);

  /** night: 0 = full day, 1 = full night */
  function setTime(night) {
    const tw = Math.max(0, 1 - Math.abs(night - 0.5) * 2);
    skyMat.uniforms.top.value.copy(dayTop).lerp(nTop, night);
    skyMat.uniforms.bottom.value.copy(dayBot).lerp(nBot, night).lerp(dusk, tw * 0.55);
    skyMat.uniforms.night.value = night;
    fog.color.copy(skyMat.uniforms.bottom.value);
    sun.intensity = THREE.MathUtils.lerp(3.2, 0.22, night);
    sun.color.set(P.sun).lerp(dusk, tw * 0.6).lerp(new THREE.Color(0x6f8cff), night * night);
    hemi.intensity = THREE.MathUtils.lerp(1.3, 0.2, night);
    glows.forEach((g) => (g.emissiveIntensity = 0.35 + night * 1.6));
  }
  function update(t, dt, focus) {
    sun.position.set(focus.x - 24, focus.y + 30, focus.z - 10); sun.target.position.copy(focus);
    sky.position.copy(focus);
    const a = motesGeo.attributes.position;
    const vy = [0.15, 0.7, -0.9][index];
    for (let i = 0; i < n; i++) {
      let x = a.getX(i) + Math.sin(t * 0.6 + i) * dt * 0.4, y = a.getY(i) + vy * dt, z = a.getZ(i) + Math.cos(t * 0.5 + i) * dt * 0.4;
      if (y > 14) y = 0; if (y < 0) y = 14;
      a.setXYZ(i, x, y, z);
    }
    a.needsUpdate = true; motes.position.set(focus.x, focus.y - 2, focus.z);
    beacon.visible = (t % 1.2) < 0.8;
  }
  setTime(0);
  return { P, index, group, height, colliders, fog, setTime, update };
}

function mergeSimple(list) {
  const pos = [], nor = [], uv = [];
  for (let g of list) {
    if (g.index) g = g.toNonIndexed();
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return out;
}
