// Planet definitions and world generation: terrain, sky, plants, day and night.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const pal = (id, body, belly, dark, accent, eye, crystal, wing) => ({ id, body, belly, dark, accent, eye, crystal, wing });
export const PLANETS = [
  { id: "verdania", name: "Verdania", tag: "Glowing jungle", boss: "Thornback", bossKey: "boss0", bossHp: 4600, bossSpeed: 1, kinds: ["skitter", "hyena", "spitter", "snake", "rammer", "croc"],
    ground: [0x3a4a32, 0x5f7345, 0x877a5c], rock: 0x59604f, sky: [0x3f7fc4, 0xbfe3c8], night: [0x02040d, 0x0b1a2c], fog: 0.0085, sun: 0xfff0d0, liquid: { kind: "water", color: 0x1d5a5c, y: -1.35 }, weather: "rain",
    hills: 7, plants: "jungle", glowA: 0x46ffd0, glowB: 0xc77bff, moons: [0xd9e6ff, 0xff9ecb],
    small: pal("v", 0x5c8a42, 0xd9d27a, 0x263f1f, 0xff7a2f, 0xffd23a, 0x46ffd0), fly: pal("v", 0x3a3160, 0x6b4fd0, 0x2a2350, 0x6b4fd0, 0x7dffea), beast: pal("v", 0x566b48, 0xc2b27a, 0x283522, 0xd98a3a, 0xffb020, 0x46ffd0) },
  { id: "embera", name: "Embera", tag: "Burning red canyons", boss: "Cindermaw", bossKey: "boss1", bossHp: 6400, bossSpeed: 1.1, kinds: ["skitter", "scorpion", "hyena", "rammer", "snake", "spitter"],
    ground: [0x5a3a30, 0x9a6448, 0xc4946a], rock: 0x74402e, sky: [0x8b3a4a, 0xffb366], night: [0x0a0308, 0x2a0d10], fog: 0.009, sun: 0xffc890, liquid: { kind: "lava", color: 0xff5a10, y: -2.0 }, weather: "ash",
    hills: 9, plants: "canyon", glowA: 0xff7a1a, glowB: 0xffd23a, moons: [0xffc9a0, 0xff5a4a],
    small: pal("e", 0xa3452a, 0xf0b060, 0x3a1410, 0xffd23a, 0xffffff, 0xff7a1a), fly: pal("e", 0x4a1a1c, 0xd04a2a, 0x3a0f14, 0xd04a2a, 0xffd23a), beast: pal("e", 0x74322a, 0xd98a4a, 0x241110, 0xffb03a, 0xffe23a, 0xff7a1a) },
  { id: "frostholm", name: "Frostholm", tag: "Frozen ice moon", boss: "Frostfang", bossKey: "boss2", bossHp: 7600, bossSpeed: 1.2, kinds: ["skitter", "hyena", "stalker", "rammer", "snake", "bat"],
    ground: [0x7a9cc0, 0xd3e2f0, 0xf6faff], rock: 0x8fa3b8, sky: [0x31558a, 0xc4def2], night: [0x01030c, 0x0a1838], fog: 0.009, sun: 0xdfeeff, liquid: { kind: "ice", color: 0x5aa0cc, y: -1.5 }, weather: "snow",
    hills: 7.5, plants: "ice", glowA: 0x5ad2ff, glowB: 0xa8b8ff, moons: [0xffffff, 0x8fd0ff],
    small: pal("f", 0x6f93b8, 0xf2f8ff, 0x2a3f66, 0x7de8ff, 0x6fe0ff, 0x5ad2ff), fly: pal("f", 0x34466e, 0x7fb4e8, 0x25355c, 0x7fb4e8, 0xbff4ff), beast: pal("f", 0xa9bdd2, 0xf4f9ff, 0x4a6488, 0x7de8ff, 0x39c8ff, 0x5ad2ff) },
  { id: "umbra", name: "Umbra", tag: "Swamp of endless night", boss: "Gloomweaver", bossKey: "boss3", bossHp: 8600, bossSpeed: 1.2, kinds: ["crawler", "croc", "snake", "spitter", "stalker", "bat"], dark: 0.72,
    ground: [0x3a4038, 0x565e48, 0x736654], rock: 0x3e4540, sky: [0x2c3a52, 0x6f8a7a], night: [0x020308, 0x0b1c1a], fog: 0.012, sun: 0xb8d0c0, liquid: { kind: "swamp", color: 0x1f3a1c, y: -0.9 }, weather: "storm",
    hills: 5.5, plants: "swamp", glowA: 0x9dff3a, glowB: 0xff4ad0, moons: [0xc8ffb0, 0xb070ff],
    small: pal("u", 0x4a4238, 0x8a9a5a, 0x1d1a18, 0x9dff3a, 0xff4ad0, 0x9dff3a), fly: pal("u", 0x2a2a30, 0x5a8a3a, 0x1c1c22, 0x5a8a3a, 0xff4ad0), beast: pal("u", 0x3c3644, 0x7a8a5a, 0x18151e, 0xb03ad0, 0xff4ad0, 0x9dff3a) },
  { id: "crystara", name: "Crystara", tag: "World of living crystal", boss: "Prism Wyrm", bossKey: "boss4", bossHp: 10000, bossSpeed: 1.25, kinds: ["crawler", "scorpion", "stalker", "hyena", "rammer", "snake", "spitter", "bat"],
    ground: [0x57506c, 0x84769c, 0xc8b4d4], rock: 0x66588c, sky: [0x4a2a8a, 0xffb0d8], night: [0x06021a, 0x2a1450], fog: 0.0085, sun: 0xffd8f0, liquid: { kind: "water", color: 0x3a2a9a, y: -1.7 }, weather: "sparkle",
    hills: 8.5, plants: "crystal", glowA: 0xff6af0, glowB: 0x5af0ff, moons: [0xffc0f0, 0x90f0ff],
    small: pal("c", 0x7a5ab8, 0xf0c8ff, 0x35206a, 0x5af0ff, 0xffe06a, 0xff6af0), fly: pal("c", 0x4a358a, 0xd070ff, 0x30205e, 0xd070ff, 0xffe06a), beast: pal("c", 0x5a4aa8, 0xf0c0f0, 0x281a5e, 0x5af0ff, 0xffe06a, 0xff6af0, 0xb070ff) },
];

export const RADIUS = 95;

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return (hash(xi, zi) * (1 - u) + hash(xi + 1, zi) * u) * (1 - v) + (hash(xi, zi + 1) * (1 - u) + hash(xi + 1, zi + 1) * u) * v;
}
export const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const wind = { value: 0 };
/** leaves and grass sway in the wind */
function sway(m, amt) {
  m.onBeforeCompile = (sh) => { sh.uniforms.wind = wind; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float wind;").replace("#include <begin_vertex>", `#include <begin_vertex>
    #ifdef USE_INSTANCING
    { vec3 o=instanceMatrix[3].xyz; float s=sin(wind*1.7+o.x*.35+position.x*.8)+.5*sin(wind*3.1+o.z*.5+position.z); transformed.x+=s*${amt.toFixed(3)}*max(0.,position.y); transformed.z+=s*${(amt * 0.6).toFixed(3)}*max(0.,position.y); }
    #endif`); };
  m.customProgramCacheKey = () => "sway" + amt; return m;
}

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
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(52, 52); t.anisotropy = 4;
  return t;
}

export function buildWorld(index) {
  const P = PLANETS[index], group = new THREE.Group(), height = makeHeight(P, index);
  let R = rng(1000 + index * 77);
  const colliders = [];
  // terrain
  const size = RADIUS * 2 + 40, geo = new THREE.PlaneGeometry(size, size, 250, 250);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const rockC = new THREE.Color(P.rock), [lo, mid, hi] = P.ground.map((c) => new THREE.Color(c)), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = height(x, z);
    pos.setY(i, y);
    const slope = Math.hypot(height(x + 0.6, z) - y, height(x, z + 0.6) - y) / 0.6;
    c.copy(lo).lerp(mid, THREE.MathUtils.smoothstep(y + (noise(x * 0.15, z * 0.15) - 0.5) * 3, -2, 0.8));
    c.lerp(hi, THREE.MathUtils.smoothstep(y + (noise(x * 0.3, z * 0.3) - 0.5) * 2, 1.2, 4));
    c.lerp(rockC, THREE.MathUtils.smoothstep(slope, 0.45, 0.95) * 0.85);
    if (P.liquid) c.multiplyScalar(0.45 + 0.55 * THREE.MathUtils.smoothstep(y, P.liquid.y - 0.3, P.liquid.y + 0.9));
    c.multiplyScalar(0.86 + noise(x * 0.9, z * 0.9) * 0.28);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const tex = detailTexture();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: tex, bumpMap: tex, bumpScale: 1.4, roughness: index === 2 ? 0.55 : 0.95 }));
  ground.receiveShadow = true; group.add(ground);

  // water, lava, ice or swamp in the low places
  let liquid;
  if (P.liquid) {
    const lava = P.liquid.kind === "lava", ice = P.liquid.kind === "ice";
    liquid = new THREE.ShaderMaterial({ transparent: !lava, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 }, base: { value: new THREE.Color(P.liquid.color) }, skyc: { value: new THREE.Color() }, bright: { value: 1 }, glowc: { value: new THREE.Color(P.glowA) } }]),
      vertexShader: "varying vec3 w; varying float vFogDepth; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; p=viewMatrix*p; vFogDepth=-p.z; gl_Position=projectionMatrix*p; }",
      fragmentShader: `uniform float t,bright; uniform vec3 base,skyc,glowc; varying vec3 w; varying float vFogDepth; uniform vec3 fogColor; uniform float fogDensity;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float fbm(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}
        void main(){ vec2 p=w.xz; vec3 v=normalize(cameraPosition-w); vec3 c; float a=1.;
        ${lava ? `float f=fbm(p*.35+vec2(t*.05,t*.03)+fbm(p*.7-t*.04)); float crack=smoothstep(.62,.42,abs(f-.5)*3.2); c=mix(vec3(.07,.02,.015),mix(base,vec3(1.,.62,.12),crack*crack*.8)*(.75+.35*crack),smoothstep(.25,.9,crack));`
          : `float s=${ice ? "0." : "1."}; vec2 q=p*${ice ? "1.4" : "1.1"}; float e=.12; float a0=fbm(q+vec2(t*.35,t*.22)*s)+fbm(q*1.7-vec2(t*.3,-t*.26)*s); float ax=fbm(q+vec2(e,0)+vec2(t*.35,t*.22)*s)+fbm((q+vec2(e,0))*1.7-vec2(t*.3,-t*.26)*s); float az=fbm(q+vec2(0,e)+vec2(t*.35,t*.22)*s)+fbm((q+vec2(0,e))*1.7-vec2(t*.3,-t*.26)*s);
            float far=1./(1.+vFogDepth*vFogDepth*.0022); vec3 N=normalize(vec3((a0-ax)*far*${ice ? ".5" : "1.1"},1.*e*4.,(a0-az)*far*${ice ? ".5" : "1.1"})); float fr=pow(1.-max(dot(N,v),0.),3.); c=mix(base*(.25+.75*bright),skyc,.12+.8*fr);
            float sp=pow(max(dot(reflect(-v,N),normalize(vec3(-.6,.75,-.25))),0.),90.); c+=vec3(sp)*(.25+bright); ${ice ? "float k=smoothstep(.03,.0,abs(fbm(p*.45)-.5)); c+=k*.22*(.3+bright); a=.94;" : "a=.8+.2*fr;"}`}
          gl_FragColor=vec4(c,a); float ff=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,ff); }` });
    const pool = new THREE.Mesh(new THREE.CircleGeometry(RADIUS + 2, 48).rotateX(-Math.PI / 2), liquid); pool.position.y = P.liquid.y; group.add(pool);
  }
  const wet = P.liquid ? P.liquid.y + 0.25 : -99;

  // instanced scenery
  const dummy = new THREE.Object3D();
  function scatter(geometry, material, count, o) {
    const m = new THREE.InstancedMesh(geometry, material, count);
    let n = 0, tries = 0;
    while (n < count && tries++ < count * 3) {
      const a = R() * Math.PI * 2, r = (o.min ?? 9) + Math.sqrt(R()) * ((o.max ?? RADIUS + 6) - (o.min ?? 9)), x = Math.cos(a) * r, z = Math.sin(a) * r;
      const drop = height(x, z) < wet && !o.wet;
      const s = o.scale[0] + R() * (o.scale[1] - o.scale[0]);
      dummy.position.set(x, height(x, z) - (o.sink ?? 0.1) * s, z);
      dummy.rotation.set((R() - 0.5) * (o.tilt ?? 0.1), R() * 6.3, (R() - 0.5) * (o.tilt ?? 0.1));
      dummy.scale.set(s, s * (0.8 + R() * 0.5), s); dummy.updateMatrix(); if (drop) continue; m.setMatrixAt(n++, dummy.matrix);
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
  const smooth = (g) => { g.deleteAttribute("normal"); g.deleteAttribute("uv"); g = mergeVertices(g, 1e-3); g.computeVertexNormals(); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2).map((_, i) => { const k = i >> 1, P2 = g.attributes.position; return i % 2 ? P2.getY(k) * 0.6 : (P2.getX(k) + P2.getZ(k)) * 0.5; }), 2)); return g; };
  const rockGeo = smooth(lumpy(new THREE.IcosahedronGeometry(1, 5), 0.9));
  const rockTex = detailTexture(); rockTex.repeat.set(1, 1);
  const rockMat = (color) => mat(color, { map: rockTex, bumpMap: rockTex, bumpScale: 5, roughness: 0.92 });
  scatter(rockGeo, rockMat(P.rock), 110, { scale: [0.4, 2.2], solid: 0.85, sink: 0.3, tilt: 0.6 });
  scatter(rockGeo, rockMat(new THREE.Color(P.rock).multiplyScalar(0.8)), 70, { min: RADIUS - 4, max: RADIUS + 14, scale: [4, 9], sink: 0.2, tilt: 0.4, shadow: false });

  const blade = new THREE.ConeGeometry(0.05, 0.7, 3); blade.translate(0, 0.35, 0);
  const tuft = [0, 1, 2, 3, 4].map((i) => blade.clone().rotateZ((i - 2) * 0.28).rotateY(i * 1.3));
  const tg = mergeSimple(tuft);
  scatter(tg, sway(mat([0x5f9c3e, 0xb5682c, 0xbcd8ee, 0x6a7a3a, 0xa070d0][index], { side: 2 }), 0.12), [3600, 900, 700, 2600, 1500][index], { min: 4, max: RADIUS, scale: [0.5, 1.4], shadow: false });

  // leaf clusters: hundreds of small curved leaves, lit as a soft ball
  const leafBall = (n, rad, flat, lw, ll, seed) => {
    const r = rng(seed), p = [], nn = [], uv = [], ix = [], v = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < n; i++) {
      d.set(r() - 0.5, r() - 0.42, r() - 0.5).normalize(); const R0 = rad * (0.55 + 0.45 * Math.cbrt(r())), k = p.length / 3; e.set(r() * 6.3, r() * 6.3, r() * 6.3); q.setFromEuler(e);
      [[0, -ll, 0], [lw, 0, 0.12 * ll], [0, ll, -0.1 * ll], [-lw, 0, 0.12 * ll]].forEach((c) => { v.set(...c).applyQuaternion(q); p.push(d.x * R0 + v.x, (d.y * R0) * flat + v.y, d.z * R0 + v.z); nn.push(d.x, Math.max(0.15, d.y + 0.35), d.z); uv.push(0, 0); }); ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
  };
  const bark = (color) => mat(color, { map: rockTex, bumpMap: rockTex, bumpScale: 6, roughness: 1 });
  const leafMat = (color) => sway(mat(color, { side: 2, roughness: 0.7 }), 0.022);
  const trees = (trunk, tm, crown, colors, n, o) => { for (const leaf of colors) { const seed = Math.floor(R() * 1e6) + 1; withRng(rng(seed), () => scatter(trunk, tm, n, { ...o })); withRng(rng(seed), () => scatter(crown, leafMat(leaf), n, { ...o, solid: 0 })); } };
  const frond = new THREE.SphereGeometry(1, 6, 4).scale(0.2, 0.04, 1).translate(0, 0, 1);
  const fern = mergeSimple([0, 1, 2, 3, 4, 5, 6, 7].map((i) => frond.clone().rotateX(-0.45 - (i % 2) * 0.35).rotateY(i * 0.79).translate(0, 0.25, 0)));
  if (P.plants === "jungle") {
    const roots = [0, 1, 2, 3, 4].map((i) => tube([[0, 0.9, 0], [Math.cos(i * 1.26) * 0.6, 0.35, Math.sin(i * 1.26) * 0.6], [Math.cos(i * 1.26) * 1.3, -0.15, Math.sin(i * 1.26) * 1.3]], 0.17, 0.6, 8));
    const trunk = mergeSimple([tube([[0, -0.2, 0], [0.3, 2.4, 0], [-0.1, 4.6, 0.2], [0.2, 7, 0]], 0.42, 0.6), tube([[0, 4.2, 0.1], [0.9, 5.3, 0.4], [1.7, 6.2, 0.6]], 0.16, 0.6, 8), tube([[0, 4.7, 0.1], [-0.9, 5.7, -0.4], [-1.6, 6.5, -0.7]], 0.16, 0.6, 8), ...roots]);
    const crown = mergeSimple([[0.2, 7.3, 0, 2.1], [1.8, 6.6, 0.6, 1.5], [-1.7, 6.9, -0.7, 1.6], [0.4, 6.8, -1.7, 1.5], [-0.3, 6.7, 1.6, 1.5]].map(([x, y, z, r], i) => leafBall(150, r, 0.62, 0.13, 0.3, 50 + i).translate(x, y, z)));
    trees(trunk, bark(0x5c4632), crown, [0x3a7a42, 0x4f8f36, 0x2f6a4a], 34, { min: 12, scale: [0.8, 1.8], solid: 0.45 });
    scatter(fern, sway(mat(0x4d9a4a, { side: 2 }), 0.05), 420, { min: 6, scale: [0.45, 1.3], shadow: false });
    scatter(leafBall(120, 1, 0.8, 0.12, 0.24, 9).translate(0, 0.6, 0), leafMat(0x447a38), 130, { min: 8, scale: [0.6, 1.5] });
  } else if (P.plants === "canyon") {
    const spire = smooth(lumpy(new THREE.CylinderGeometry(0.55, 1.6, 9, 26, 30), 0.42)); lift(spire, 4.3);
    { const p = spire.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getY(i) * 5) * 0.05 + (noise(p.getY(i) * 2.2, 3) - 0.5) * 0.3; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } spire.computeVertexNormals(); }
    scatter(spire, rockMat(0x9a4c30), 62, { min: 16, scale: [0.6, 2], solid: 1.25 });
    const branch = mergeSimple([tube([[0, 0, 0], [0.1, 1.4, 0], [0, 2.8, 0.1]], 0.22, 0.8), tube([[0, 1.1, 0], [0.9, 1.8, 0], [1.1, 2.8, 0]], 0.13, 0.85), tube([[0, 1.5, 0], [-0.8, 2.1, 0.3], [-0.9, 3.0, 0.4]], 0.11, 0.85), tube([[0.6, 1.6, 0], [1.2, 1.9, 0.5], [1.7, 2.6, 0.6]], 0.06, 0.8, 8)]);
    scatter(branch, bark(0x35201a), 80, { min: 10, scale: [0.7, 1.7], solid: 0.25 });
    scatter(fern, sway(mat(0xa8482a, { side: 2 }), 0.04), 160, { min: 8, scale: [0.3, 0.8], shadow: false });
  } else if (P.plants === "ice") {
    const trunk = tube([[0, -0.2, 0], [0.05, 2.4, 0], [0, 5.4, 0]], 0.24, 0.8), r = rng(5), needles = [];
    for (let l = 0; l < 7; l++) for (let i = 0; i < 9; i++) { const a = i * 0.7 + l * 0.35, len = 1.75 * (1 - l / 7.6) * (0.85 + r() * 0.3); needles.push(new THREE.SphereGeometry(1, 6, 4).scale(0.17 + len * 0.07, 0.09, len * 0.55).translate(0, 0, len * 0.55).rotateX(0.42).rotateY(a).translate(0, 1.5 + l * 0.62, 0)); }
    const crown = mergeSimple(needles), seedA = 31;
    for (const [k, color] of [[0, 0x3f6a70], [1, 0x547f8c]]) { withRng(rng(seedA + k), () => scatter(trunk, bark(0x4a3a34), 42, { min: 12, scale: [0.8, 1.9], solid: 0.45 })); withRng(rng(seedA + k), () => scatter(crown, sway(mat(color, { roughness: 0.8 }), 0.01), 42, { min: 12, scale: [0.8, 1.9] })); withRng(rng(seedA + k), () => scatter(crown.clone().scale(0.9, 1, 0.9).translate(0, 0.13, 0), mat(0xf2f8ff, { roughness: 0.6 }), 42, { min: 12, scale: [0.8, 1.9], shadow: false })); }
  } else if (P.plants === "swamp") {
    const trunk = mergeSimple([tube([[0, 1.1, 0], [0.5, 2.8, 0.2], [-0.2, 4.6, 0], [0.7, 6.4, 0.3]], 0.36, 0.65), tube([[0.1, 3.5, 0], [-1.2, 4.4, 0.4], [-1.7, 5.7, 0.2]], 0.15, 0.7, 10), tube([[0, 4.4, 0], [1.3, 5, -0.6], [2.2, 5.1, -0.9]], 0.13, 0.7, 10), ...[0, 1, 2, 3, 4, 5, 6].map((i) => tube([[0, 1.5, 0], [Math.cos(i * 0.9) * 0.7, 1.1, Math.sin(i * 0.9) * 0.7], [Math.cos(i * 0.9) * 1.25, -0.8, Math.sin(i * 0.9) * 1.25]], 0.13, 0.4, 10))]);
    const vines = [], r = rng(8); for (let i = 0; i < 26; i++) { const a = r() * 6.3, d = 0.4 + r() * 1.8, l = 1.2 + r() * 2; vines.push(new THREE.CylinderGeometry(0.02, 0.05, l, 4).translate(Math.cos(a) * d, 5.8 - l / 2, Math.sin(a) * d)); }
    const crown = mergeSimple([[0.7, 6.4, 0.3, 1.7], [-1.6, 5.7, 0.2, 1.2], [2.1, 5.2, -0.9, 1.2]].map(([x, y, z, q], i) => leafBall(120, q, 0.4, 0.12, 0.28, 70 + i).translate(x, y, z)).concat(vines));
    trees(trunk, bark(0x3a332c), crown, [0x3c4f2c, 0x4f4a3a], 44, { min: 11, scale: [0.8, 1.7], solid: 0.7, wet: true });
    scatter(fern, sway(mat(0x4a6a3a, { side: 2 }), 0.05), 260, { min: 6, scale: [0.5, 1.4], shadow: false });
  } else {
    const shard = mergeSimple([0, 1, 2, 3, 4, 5].map((i) => new THREE.CylinderGeometry(0.12, 0.62, 5 - (i % 3) * 1.1, 6, 1).translate(0, 2.2, 0).rotateZ((i ? 0.42 : 0) * (i % 2 ? 1 : 0.7)).rotateY(i * 1.25)));
    const gem = new THREE.MeshPhysicalMaterial({ color: 0xb08aff, roughness: 0.08, metalness: 0.1, clearcoat: 1, emissive: 0x5a2ab8, emissiveIntensity: 0.35, flatShading: true }), gem2 = gem.clone(); gem2.color.set(0x7af0ff); gem2.emissive.set(0x1a7aa8);
    scatter(shard, gem, 48, { min: 14, scale: [0.7, 2.4], solid: 0.9 }); scatter(shard, gem2, 34, { min: 14, scale: [0.6, 1.9], solid: 0.9 });
    const trunk = tube([[0, -0.2, 0], [0.4, 1.9, 0], [0, 3.6, 0.2], [0.3, 5, 0]], 0.26, 0.6);
    trees(trunk, bark(0x8a78b0), mergeSimple([[0.3, 5.3, 0, 1.6], [1.1, 4.7, 0.6, 1.0], [-0.7, 4.8, -0.5, 1.1]].map(([x, y, z, q], i) => leafBall(130, q, 0.8, 0.1, 0.24, 90 + i).translate(x, y, z))), [0xff8ad0, 0x8a7aff], 30, { min: 12, scale: [0.8, 1.7], solid: 0.35 });
  }
  // glowing plants: what makes the night alive
  const cap = new THREE.SphereGeometry(0.45, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1).translate(0, 0.8, 0);
  const stem = new THREE.CylinderGeometry(0.07, 0.12, 0.8, 8).translate(0, 0.4, 0);
  const crystal = mergeSimple([0, 1, 2, 3].map((i) => new THREE.OctahedronGeometry(0.3).scale(1, 2.8 - i * 0.4, 1).rotateZ((i - 1.5) * 0.35).translate((i - 1.5) * 0.3, 0.6, (i % 2) * 0.25)));
  const glows = [glowMat(P.glowA, 1), glowMat(P.glowB, 1)];
  if (index === 0 || index === 3) {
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
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.3, 3, 12, 32), hull); body.rotation.z = Math.PI / 2; body.position.y = 1.9; ship.add(body);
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
  const dc = document.createElement("canvas"); dc.width = dc.height = 32; { const g = dc.getContext("2d"), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, "#fff"); r.addColorStop(1, "#fff0"); g.fillStyle = r; g.fillRect(0, 0, 32, 32); }
  const dot = new THREE.CanvasTexture(dc);
  let rain = null;
  if (P.weather === "rain" || P.weather === "storm") {
    const rp = []; for (let i = 0; i < 900; i++) { const x = (R() - 0.5) * 46, y = R() * 18, z = (R() - 0.5) * 46; rp.push(x, y, z, x + 0.06, y - 0.6, z); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3)); rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xbfd8e8, transparent: true, opacity: 0.35, depthWrite: false })); rain.frustumCulled = false; rain.visible = false; group.add(rain);
  }
  const n = 500, mp = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) mp.set([(R() - 0.5) * 60, R() * 14, (R() - 0.5) * 60], i * 3);
  const motesGeo = new THREE.BufferGeometry(); motesGeo.setAttribute("position", new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(motesGeo, new THREE.PointsMaterial({ map: dot, color: [0xb8ffd8, 0xffa040, 0xffffff, 0xc8ff7a, 0xffb0f8][index], size: [0.12, 0.13, 0.17, 0.14, 0.15][index], transparent: true, opacity: 0.8, depthWrite: false }));
  motes.frustumCulled = false; group.add(motes);

  const sun = new THREE.DirectionalLight(P.sun, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, far: 120 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  const hemi = new THREE.HemisphereLight(new THREE.Color(P.sky[1]).lerp(new THREE.Color(0xffffff), 0.55), P.ground[1], 1.2);
  group.add(sun, sun.target, hemi);

  const fog = new THREE.FogExp2(0x000000, P.fog);
  const dayTop = new THREE.Color(P.sky[0]), dayBot = new THREE.Color(P.sky[1]), nTop = new THREE.Color(P.night[0]), nBot = new THREE.Color(P.night[1]), dusk = new THREE.Color(0xff8a5a);

  const state = { flash: 0, raining: false, hemi: 1 };
  /** night: 0 = full day, 1 = full night */
  function setTime(night) {
    const tw = Math.max(0, 1 - Math.abs(night - 0.5) * 2);
    skyMat.uniforms.top.value.copy(dayTop).lerp(nTop, night);
    skyMat.uniforms.bottom.value.copy(dayBot).lerp(nBot, night).lerp(dusk, tw * 0.55);
    skyMat.uniforms.night.value = night;
    fog.color.copy(skyMat.uniforms.bottom.value);
    sun.intensity = THREE.MathUtils.lerp(3.2, 0.22, night);
    sun.color.set(P.sun).lerp(dusk, tw * 0.6).lerp(new THREE.Color(0x6f8cff), night * night);
    hemi.intensity = THREE.MathUtils.lerp(1.55, 0.34, night);
    state.hemi = hemi.intensity;
    if (liquid) { liquid.uniforms.skyc.value.copy(skyMat.uniforms.bottom.value).lerp(skyMat.uniforms.top.value, 0.3); liquid.uniforms.bright.value = 1 - night * 0.85; }
    glows.forEach((g) => (g.emissiveIntensity = 0.35 + night * 1.6));
  }
  function update(t, dt, focus) {
    sun.position.set(focus.x - 24, focus.y + 30, focus.z - 10); sun.target.position.copy(focus);
    sky.position.copy(focus);
    const a = motesGeo.attributes.position;
    const vy = [0.15, 0.7, -0.9, 0.2, 0.1][index];
    wind.value = t; if (liquid) liquid.uniforms.t.value = t;
    if (rain) { const wetNow = Math.sin(t * 0.045 + index * 2 + 1) > 0.1; rain.visible = wetNow; rain.position.set(focus.x, focus.y - 3 - ((t * 17) % 18) + 9, focus.z); state.raining = wetNow;
      if (P.weather === "storm") { if (Math.random() < dt * 0.09) state.flash = 1; } }
    state.flash = Math.max(0, state.flash - dt * 3); if (state.flash > 0) hemi.intensity = state.hemi + state.flash * 2.5;
    for (let i = 0; i < n; i++) {
      let x = a.getX(i) + Math.sin(t * 0.6 + i) * dt * 0.4, y = a.getY(i) + vy * dt, z = a.getZ(i) + Math.cos(t * 0.5 + i) * dt * 0.4;
      if (y > 14) y = 0; if (y < 0) y = 14;
      a.setXYZ(i, x, y, z);
    }
    a.needsUpdate = true; motes.position.set(focus.x, focus.y - 2, focus.z);
    beacon.visible = (t % 1.2) < 0.8;
  }
  setTime(0);
  const liquidY = P.liquid ? P.liquid.y : -99, floor = (x, z) => Math.max(height(x, z), liquidY - 0.35); // you wade, never sink
  const clear = (x, z, r = 1) => height(x, z) > liquidY + 0.35 && !colliders.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + r);
  return { P, index, group, height: floor, ground: height, liquidY, clear, colliders, fog, setTime, update, state };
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
