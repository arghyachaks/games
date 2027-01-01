// Fire, smoke, sparks, missile trails, beams and shockwaves.
import * as THREE from "three";
const V = THREE.Vector3;
function puff() { // four soft cloud shapes in one picture
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  for (let k = 0; k < 4; k++) { const ox = (k % 2) * 128, oy = (k >> 1) * 128; for (let i = 0; i < 46; i++) { const a = i * 2.4 + k, r = Math.sqrt(i / 46) * 36, x = ox + 64 + Math.cos(a) * r, y = oy + 64 + Math.sin(a) * r, s = 12 + ((i * 37 + k * 11) % 15), q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, "#ffffff3c"); q.addColorStop(1, "#ffffff00"); g.fillStyle = q; g.fillRect(x - s, y - s, s * 2, s * 2); } }
  return new THREE.CanvasTexture(c);
}
class Pool {
  constructor(n, add) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n * 2); this.d = Array.from({ length: n }, () => ({ life: 0 }));
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(this.p, 3)); g.setAttribute("col", new THREE.BufferAttribute(this.c, 4)); g.setAttribute("siz", new THREE.BufferAttribute(this.s, 2));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { map: { value: puff() }, h: { value: 700 } },
      vertexShader: "attribute vec4 col; attribute vec2 siz; uniform float h; varying vec4 vc; varying float vr; void main(){ vc=col; vr=siz.y; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=siz.x>0.?min(900.,siz.x*h/max(1.,-p.z)):0.; }",
      fragmentShader: "uniform sampler2D map; varying vec4 vc; varying float vr; void main(){ vec2 q=gl_PointCoord-.5; float c=cos(vr),s=sin(vr); q=mat2(c,-s,s,c)*q; if(max(abs(q.x),abs(q.y))>.5) discard; float k=floor(mod(vr*3.,4.)); q=(q+.5+vec2(mod(k,2.),floor(k/2.)))*.5; float a=texture2D(map,q).a; gl_FragColor=vec4(vc.rgb,a*vc.a); }" });
    this.o = new THREE.Points(g, m); this.o.frustumCulled = false; this.o.renderOrder = add ? 6 : 5;
  }
  add(x, y, z, vx, vy, vz, life, s0, s1, c0, c1, a, drag = 0, g = 0) { const d = this.d[this.i], i = this.i; this.i = (i + 1) % this.n; Object.assign(d, { vx, vy, vz, life, max: life, s0, s1, c0, c1, a, drag, g, rot: Math.random() * 6.3 }); this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; }
  update(dt, h) {
    const { p, c, s } = this; this.o.material.uniforms.h.value = h;
    for (let i = 0; i < this.n; i++) { const d = this.d[i]; if (d.life <= 0) { s[i * 2] = 0; continue; } d.life -= dt; const k = 1 - Math.max(0, d.life) / d.max, f = Math.exp(-d.drag * dt); d.vx *= f; d.vy = d.vy * f - d.g * dt; d.vz *= f; p[i * 3] += d.vx * dt; p[i * 3 + 1] += d.vy * dt; p[i * 3 + 2] += d.vz * dt;
      s[i * 2] = d.life > 0 ? d.s0 + (d.s1 - d.s0) * Math.sqrt(k) : 0; s[i * 2 + 1] = d.rot + k * 0.5; const q = c, A = d.c0, B = d.c1, j = i * 4; q[j] = A[0] + (B[0] - A[0]) * k; q[j + 1] = A[1] + (B[1] - A[1]) * k; q[j + 2] = A[2] + (B[2] - A[2]) * k; q[j + 3] = d.a * (1 - k) * Math.min(1, k * 12 + 0.3); }
    for (const n of ["position", "col", "siz"]) this.o.geometry.attributes[n].needsUpdate = true;
  }
}
const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, rnd = (a) => (Math.random() - 0.5) * 2 * a;
export class FX {
  constructor(scene, night = 0) { this.scene = scene; this.smoke = new Pool(1500, false); this.fire = new Pool(900, true); scene.add(this.smoke.o, this.fire.o); this.list = []; this.fires = []; this.k = 1 - night * 0.72; this.flash = new THREE.PointLight(0xffb070, 0, 260, 1.5); scene.add(this.flash); this.acc = 0; }
  grey(v) { const k = v * this.k; return [k, k, k * 1.03]; }
  boom(at, size = 1, color = 0xff8a3a) {
    const S = size * 5, hot = rgb(color); for (let i = 0; i < 9 + size * 5; i++) this.fire.add(at.x + rnd(S * 0.25), at.y + rnd(S * 0.25), at.z + rnd(S * 0.25), rnd(S * 1.9), rnd(S * 1.5) + S * 0.5, rnd(S * 1.9), 0.35 + Math.random() * 0.5, S * 0.7, S * 2, [1.6, 1.15, 0.6], [hot[0] * 0.8, hot[1] * 0.35, hot[2] * 0.15], 0.85, 3);
    for (let i = 0; i < 8 + size * 5; i++) this.smoke.add(at.x + rnd(S * 0.5), at.y + rnd(S * 0.4), at.z + rnd(S * 0.5), rnd(S * 1.1), rnd(S * 0.6) + S * 0.6, rnd(S * 1.1), 1.3 + Math.random() * 1.8, S * 0.8, S * 3.2, this.grey(0.16), this.grey(0.42), 0.75, 1.7);
    for (let i = 0; i < 12 + size * 9; i++) this.fire.add(at.x, at.y, at.z, rnd(S * 7), rnd(S * 6) + S * 1.5, rnd(S * 7), 0.5 + Math.random() * 0.9, S * 0.16, S * 0.05, [1.8, 1.4, 0.8], [1, 0.3, 0.05], 1, 0.8, 18);
    this.fire.add(at.x, at.y, at.z, 0, 0, 0, 0.16, S * 5, S * 7, [1.6, 1.4, 1.1], [1, 0.6, 0.3], 1); this.light(at, color, 420 * size * size); if (size > 1.2) this.ring(at, 0xffd0a0, S * 4, 0.5);
  }
  spark(at, color, n = 8, sp = 20, size = 0.7) { const c = rgb(color).map((v) => v * 1.5); for (let i = 0; i < n; i++) this.fire.add(at.x, at.y, at.z, rnd(sp), rnd(sp), rnd(sp), 0.2 + Math.random() * 0.35, size, size * 0.3, c, c, 1, 1.5, 9); }
  light(at, color, p) { if (p > this.flash.intensity) { this.flash.position.copy(at); this.flash.color.set(color); this.flash.intensity = p; } }
  trail(at, v, s = 1, hot = true) { this.smoke.add(at.x, at.y, at.z, rnd(1.2), rnd(1.2), rnd(1.2), 1.5 + Math.random() * 0.8, s, s * 4.2, this.grey(0.85), this.grey(0.7), 0.55, 0.4); if (hot) this.fire.add(at.x, at.y, at.z, 0, 0, 0, 0.1, s * 2, s, [1.5, 1, 0.5], [1, 0.4, 0.1], 0.9); }
  jet(at, s, c) { this.fire.add(at.x, at.y, at.z, 0, 0, 0, 0.07, s, s * 0.4, c, c, 0.5); }
  addFire(at, size = 1, life = 60) { this.fires.push({ at: at.clone(), size, life }); if (this.fires.length > 9) this.fires.shift(); }
  beam(a, b, color, w = 0.5, life = 0.08) { const len = a.distanceTo(b), m = new THREE.Mesh(this.cyl ||= new THREE.CylinderGeometry(1, 1, 1, 7, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.scale.set(w, len, w); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new V(0, 1, 0), b.clone().sub(a).normalize()); this.scene.add(m); this.list.push({ m, life, max: life }); }
  ring(at, color, size, life = 0.7, sphere) { const m = new THREE.Mesh(sphere ? (this.sg ||= new THREE.SphereGeometry(1, 32, 20)) : (this.rg ||= new THREE.RingGeometry(0.86, 1, 64).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color, transparent: true, side: 2, blending: THREE.AdditiveBlending, depthWrite: false, opacity: sphere ? 0.35 : 0.8 })); m.position.copy(at); m.scale.setScalar(0.1); this.scene.add(m); this.list.push({ m, life, max: life, grow: size, o: m.material.opacity }); }
  update(dt, h) {
    for (let i = this.list.length - 1; i >= 0; i--) { const f = this.list[i]; f.life -= dt; const k = Math.max(0, f.life / f.max); f.m.material.opacity = (f.o || 1) * k; if (f.grow) f.m.scale.setScalar(Math.max(0.1, (1 - k * k) * f.grow)); if (f.life <= 0) { this.scene.remove(f.m); f.m.material.dispose(); this.list.splice(i, 1); } }
    this.acc += dt; if (this.acc > 0.07) { this.acc = 0; for (const f of this.fires) { const s = f.size; this.smoke.add(f.at.x + rnd(2 * s), f.at.y, f.at.z + rnd(2 * s), 2 + rnd(1.5), 9 + Math.random() * 5, rnd(1.5), 4 + Math.random() * 2, 4 * s, 17 * s, this.grey(0.1), this.grey(0.34), 0.6, 0.12); this.fire.add(f.at.x + rnd(3 * s), f.at.y, f.at.z + rnd(3 * s), 0, 7, 0, 0.5, 5 * s, 2 * s, [1.3, 0.7, 0.25], [1, 0.25, 0.05], 0.7); } }
    for (const f of this.fires) f.life -= dt; this.fires = this.fires.filter((f) => f.life > 0); this.flash.intensity *= Math.exp(-dt * 9); this.smoke.update(dt, h); this.fire.update(dt, h);
  }
}
