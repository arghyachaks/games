// Builds a smooth, skinned, animatable creature from a list of bones and tapered "blobs".
import * as THREE from "three";

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

function capsule(p, b) {
  const ax = b.a[0], ay = b.a[1], az = b.a[2];
  const dx = b.b[0] - ax, dy = b.b[1] - ay, dz = b.b[2] - az;
  const px = p[0] - ax, py = p[1] - ay, pz = p[2] - az;
  const len = dx * dx + dy * dy + dz * dz;
  const t = len ? Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / len)) : 0;
  return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - (b.ra + (b.rb - b.ra) * t);
}

// Surface nets: one vertex per cell that the surface crosses, quads between neighbours.
function surfaceNet(field, min, max, step) {
  const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / step) + 1);
  const [nx, ny, nz] = n;
  const v = new Float32Array(nx * ny * nz);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++)
    v[x + nx * (y + ny * z)] = field([min[0] + x * step, min[1] + y * step, min[2] + z * step]);
  const cell = new Int32Array(nx * ny * nz).fill(-1);
  const pos = [], idx = [];
  const off = [1, nx, nx * ny];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const base = x + nx * (y + ny * z);
    let sx = 0, sy = 0, sz = 0, c = 0;
    for (let i = 0; i < 8; i++) for (let d = 0; d < 3; d++) {
      if (i & (1 << d)) continue;
      const i0 = base + (i & 1) * off[0] + ((i >> 1) & 1) * off[1] + ((i >> 2) & 1) * off[2];
      const a = v[i0], b = v[i0 + off[d]];
      if ((a < 0) === (b < 0)) continue;
      const t = a / (a - b);
      sx += (i & 1) + (d === 0 ? t : 0); sy += ((i >> 1) & 1) + (d === 1 ? t : 0); sz += ((i >> 2) & 1) + (d === 2 ? t : 0); c++;
    }
    if (!c) continue;
    cell[base] = pos.length / 3;
    pos.push(min[0] + (x + sx / c) * step, min[1] + (y + sy / c) * step, min[2] + (z + sz / c) * step);
  }
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const base = x + nx * (y + ny * z);
    for (let d = 0; d < 3; d++) {
      const a = v[base], b = v[base + off[d]];
      if ((a < 0) === (b < 0)) continue;
      const u = off[(d + 1) % 3], w = off[(d + 2) % 3];
      const q = [cell[base - u - w], cell[base - w], cell[base], cell[base - u]];
      if (q.some((i) => i < 0)) continue;
      if (a < 0) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  return { pos, idx };
}

const cache = new Map();

// Fine skin detail (scales, fur, cloth) computed on the surface, so creatures look right up close.
const SKIN = {
  scale: { f: 13, h: "cells(p)", k: 0.035, tone: 0.5 }, bigscale: { f: 5.5, h: "cells(p)*.7+vn(p*3.)*.3", k: 0.09, tone: 0.55 },
  fur: { f: 95, h: "vn(p*vec3(1.6,.42,1.6))*.65+vn(p*vec3(.5,.16,.5)+4.)*.35", k: 0.0045, tone: 0.42 }, bigfur: { f: 22, h: "vn(p*vec3(1.8,.4,1.8))*.65+vn(p*vec3(.6,.15,.6)+4.)*.35", k: 0.02, tone: 0.5 },
  cloth: { f: 70, h: "(sin(p.x)*sin(p.y)*sin(p.z))*.5+.5", k: 0.003, tone: 0.12 }, chitin: { f: 7, h: "vn(p)*.6+vn(p*4.)*.4", k: 0.035, tone: 0.4 },
};
export function detailSkin(mat, type, rim = 0.18) {
  const S = SKIN[type]; if (!S) return mat;
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vBind;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBind = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vBind;
      float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float vn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
        return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float cells(vec3 p){ vec3 i=floor(p-.5); float d=1.; for(int x=0;x<2;x++)for(int y=0;y<2;y++)for(int z=0;z<2;z++){ vec3 c=i+vec3(x,y,z); vec3 q=c+.5+(vec3(h3(c),h3(c+7.),h3(c+13.))-.5)*.55-p; d=min(d,dot(q,q)); } return 1.-smoothstep(.02,.42,d); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      vec3 p = vBind*${S.f.toFixed(1)}; float sFade = 1.-smoothstep(.35,1.1,length(fwidth(p)));
      float sH = ${S.h}; diffuseColor.rgb *= 1.+(sH-.55)*${S.tone.toFixed(2)}*sFade;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1);
        vec3 g=sign(det)*(dFdx(sH)*r1+dFdy(sH)*r2); normal=normalize(abs(det)*normal-g*${S.k.toFixed(4)}*sFade); }`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb*${rim.toFixed(2)}*pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);`);
  };
  mat.customProgramCacheKey = () => "skin-" + type + rim;
  return mat;
}

/** spec: { key, bones:[[name,parent,[x,y,z]]], blobs:[{bone,a,b,ra,rb,color,k}], step, paint(p,color), roughness } */
export function buildCreature(spec) {
  let geo = cache.get(spec.key);
  const boneIndex = new Map(spec.bones.map((b, i) => [b[0], i]));
  if (!geo) {
    const k = spec.smooth ?? 0.12;
    const field = (p) => { let d = 1e9; for (const b of spec.blobs) d = smin(d, capsule(p, b), b.k ?? k); return d; };
    const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
    for (const b of spec.blobs) for (let i = 0; i < 3; i++) {
      const r = Math.max(b.ra, b.rb) + spec.step * 3;
      min[i] = Math.min(min[i], b.a[i] - r, b.b[i] - r); max[i] = Math.max(max[i], b.a[i] + r, b.b[i] + r);
    }
    const net = surfaceNet(field, min, max, spec.step);
    const count = net.pos.length / 3;
    const col = new Float32Array(count * 3), si = new Uint16Array(count * 4), sw = new Float32Array(count * 4);
    const colors = spec.blobs.map((b) => new THREE.Color(b.color));
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const p = [net.pos[i * 3], net.pos[i * 3 + 1], net.pos[i * 3 + 2]];
      const w = new Map(); let total = 0, r = 0, g = 0, bl = 0, ct = 0;
      spec.blobs.forEach((b, j) => {
        const d = Math.max(0, capsule(p, b));
        const wt = Math.exp(-d / (k * 0.35)), wc = Math.exp(-d / (k * 0.18));
        const bi = boneIndex.get(b.bone);
        w.set(bi, Math.max(w.get(bi) || 0, wt));
        r += colors[j].r * wc; g += colors[j].g * wc; bl += colors[j].b * wc; ct += wc;
      });
      const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4);
      top.forEach((t) => (total += t[1]));
      top.forEach(([bi, wt], n) => { si[i * 4 + n] = bi; sw[i * 4 + n] = wt / total; });
      c.setRGB(r / ct, g / ct, bl / ct);
      spec.paint?.(p, c);
      col.set([c.r, c.g, c.b], i * 3);
    }
    geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(net.pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4));
    geo.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
    geo.setIndex(net.idx);
    geo.computeVertexNormals();
    cache.set(spec.key, geo);
  }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: spec.roughness ?? 0.75, metalness: spec.metalness ?? 0.02 });
  detailSkin(mat, spec.skin);
  if (spec.rigid) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; }
  const mesh = new THREE.SkinnedMesh(geo, mat);
  const bones = {}, abs = {};
  const list = spec.bones.map(([name, parent, at]) => {
    const bone = new THREE.Bone(); bone.name = name;
    abs[name] = new THREE.Vector3(...at);
    bone.position.copy(abs[name]);
    if (parent) { bone.position.sub(abs[parent]); bones[parent].add(bone); }
    bones[name] = bone; return bone;
  });
  mesh.add(list[0]);
  mesh.bind(new THREE.Skeleton(list));
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const group = new THREE.Group(); group.add(mesh);
  // attach a rigid part (eye, horn, prop) to a bone, positioned in model space
  const attach = (boneName, obj, at) => { obj.position.set(...at).sub(abs[boneName]); bones[boneName].add(obj); return obj; };
  return { group, mesh, bones, attach, mat };
}
