// Sky, sun or moon, fog, reflections and weather for each time of day.
import * as THREE from "three";

export const TIMES = {
  day: { label: "Day", top: 0x2f6fd6, horizon: 0xbcd8f2, bottom: 0xd9e6ef, sun: 0xfff4e0, sunI: 3.2, hemiSky: 0xcfe5ff, hemiGround: 0x5a6b3a, hemiI: 0.8, elev: 52, az: 35, fog: 0xc2d6e6, fogNear: 250, fogFar: 1700, exposure: 0.95, lamps: false, lights: false, stars: 0, envI: 1 },
  sunset: { label: "Sunset", top: 0x27346b, horizon: 0xff8a3d, bottom: 0xffb27a, sun: 0xffa45c, sunI: 2.6, hemiSky: 0xffc29a, hemiGround: 0x3e3550, hemiI: 0.7, elev: 13, az: 200, fog: 0xe39a73, fogNear: 200, fogFar: 1500, exposure: 1.0, lamps: true, lights: true, stars: 0.1, envI: 0.9 },
  night: { label: "Night", top: 0x050a1c, horizon: 0x1b2a4a, bottom: 0x0c1220, sun: 0x9fb6ff, sunI: 0.45, hemiSky: 0x40507a, hemiGround: 0x0e1018, hemiI: 0.35, elev: 40, az: 120, fog: 0x0d1424, fogNear: 120, fogFar: 950, exposure: 1.15, lamps: true, lights: true, stars: 1, envI: 0.45 },
};

export const WEATHER = {
  clear: { label: "Clear", grip: 1.0 },
  rain: { label: "Rain", grip: 0.82 },
  typhoon: { label: "Typhoon", grip: 0.74 },
};

const skyVert = `varying vec3 vDir; void main(){ vDir = normalize((modelMatrix*vec4(position,1.0)).xyz - cameraPosition); gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.0); gl_Position.z = gl_Position.w; }`;
const skyFrag = `uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunSize; uniform float cloud; uniform float time;
varying vec3 vDir;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = h > 0.0 ? mix(horizon, top, pow(clamp(h,0.0,1.0), 0.55)) : mix(horizon, bottom, clamp(-h*4.0,0.0,1.0));
  float s = max(dot(d, sunDir), 0.0);
  col += sunCol * (pow(s, 900.0/sunSize) * 6.0 + pow(s, 24.0) * 0.35 + pow(s, 4.0) * 0.12);
  if (h > 0.0) {
    vec2 uv = d.xz / (h + 0.12) * 1.6 + vec2(time*0.004, 0.0);
    float c = smoothstep(0.5 - cloud*0.25, 0.85, fbm(uv));
    vec3 cc = mix(vec3(1.0), horizon*1.1, 0.35) * (0.75 + 0.25*s);
    col = mix(col, cc, c * smoothstep(0.0, 0.18, h) * (0.55 + cloud*0.45));
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Environment {
  constructor(renderer, scene) {
    this.r = renderer;
    this.scene = scene;
    this.uniforms = {
      top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, bottom: { value: new THREE.Color() },
      sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, sunSize: { value: 1 },
      cloud: { value: 0.3 }, time: { value: 0 },
    };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 16), new THREE.ShaderMaterial({
      vertexShader: skyVert, fragmentShader: skyFrag, uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false,
    }));
    this.sky.renderOrder = -10;
    this.sky.frustumCulled = false;
    scene.add(this.sky);
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -60; sc.right = 60; sc.top = 60; sc.bottom = -60; sc.near = 1; sc.far = 400;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.04;
    scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
    scene.add(this.hemi);
    this.stars = this.makeStars();
    scene.add(this.stars);
    this.rain = null;
    this.pmrem = new THREE.PMREMGenerator(renderer);
  }

  makeStars() {
    const n = 1500, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = Math.random(), v = Math.random() * 0.9 + 0.08;
      const th = u * Math.PI * 2, ph = Math.acos(1 - v);
      pos.set([Math.sin(ph) * Math.cos(th) * 4000, Math.cos(ph) * 4000, Math.sin(ph) * Math.sin(th) * 4000], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const s = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false }));
    s.frustumCulled = false;
    return s;
  }

  apply(timeId, weatherId, theme = "gp") {
    const t = TIMES[timeId] || TIMES.day;
    const storm = weatherId === "typhoon";
    const wet = weatherId === "rain" || storm;
    this.storm = storm;
    this.time = t;
    const U = this.uniforms;
    const dim = wet ? 0.55 : 1;
    U.top.value.set(t.top).multiplyScalar(wet ? 0.55 : 1).lerp(new THREE.Color(0x5a6370), wet ? 0.45 : 0);
    U.horizon.value.set(t.horizon).lerp(new THREE.Color(wet ? 0x6c7580 : t.horizon), wet ? 0.6 : 0);
    U.bottom.value.set(t.bottom).multiplyScalar(dim);
    U.cloud.value = wet ? 1 : timeId === "night" ? 0.15 : 0.35;
    const el = THREE.MathUtils.degToRad(t.elev), az = THREE.MathUtils.degToRad(t.az);
    const dir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    U.sunDir.value.copy(dir);
    U.sunCol.value.set(t.sun).multiplyScalar(wet ? 0.15 : timeId === "night" ? 0.6 : timeId === "sunset" ? 0.55 : 1);
    U.sunSize.value = timeId === "night" ? 2.5 : 1;
    this.sunDir = dir;
    this.sun.color.set(t.sun);
    this.sun.intensity = t.sunI * (wet ? 0.35 : 1);
    this.hemi.color.set(t.hemiSky);
    this.hemi.groundColor.set(t.hemiGround);
    this.hemi.intensity = t.hemiI * (wet ? 1.15 : 1);
    const fogCol = new THREE.Color(t.fog).lerp(new THREE.Color(timeId === "night" ? 0x101820 : 0x7d8791), wet ? 0.6 : 0);
    // each region has its own air: desert haze, city smog glow, sea mist
    const tint = { desert: [0xe2b27a, 0.35], city: [timeId === "night" ? 0x2a1240 : 0x9aa3b5, 0.3], coast: [0xbfe3f2, 0.2], volcano: [0xc2410c, timeId === "night" ? 0.25 : 0.35] }[theme];
    if (tint && (!wet || theme === "volcano")) { fogCol.lerp(new THREE.Color(tint[0]), tint[1]); U.horizon.value.lerp(new THREE.Color(tint[0]), tint[1] * 0.6); }
    this.scene.fog = new THREE.Fog(fogCol, wet ? t.fogNear * 0.35 : t.fogNear, wet ? t.fogFar * 0.45 : t.fogFar);
    this.r.toneMappingExposure = t.exposure;
    this.stars.material.opacity = wet ? 0 : t.stars;
    this.stars.visible = t.stars > 0 && !wet;
    this.lightsOn = t.lights || wet;
    this.lampsOn = t.lamps || (wet && timeId !== "day");
    // reflections that match the sky
    const skyScene = new THREE.Scene();
    const skyCopy = this.sky.clone();
    skyCopy.material = this.sky.material;
    skyScene.add(skyCopy);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(20000, 20000), new THREE.MeshBasicMaterial({ color: new THREE.Color(t.hemiGround).multiplyScalar(0.6) }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -5;
    skyScene.add(ground);
    if (this.envMap) this.envMap.dispose();
    this.envMap = this.pmrem.fromScene(skyScene, 0, 0.1, 20000).texture;
    this.scene.environment = this.envMap;
    this.scene.environmentIntensity = t.envI;
    if (storm) {
      U.top.value.multiplyScalar(0.6); U.horizon.value.multiplyScalar(0.7);
      this.sun.intensity *= 0.6; this.scene.fog.near *= 0.6; this.scene.fog.far *= 0.65;
    }
    this.setRain(wet, storm);
    this.flash = 0; this.nextBolt = 4 + Math.random() * 6;
    this.base = { sun: this.sun.intensity, hemi: this.hemi.intensity, env: t.envI };
  }

  /** 0 = outside, 1 = deep in the tunnel: daylight and sky reflections fade */
  setTunnel(f) {
    if (!this.base) return;
    this.inTunnel = f > 0.05;
    const k = 1 - 0.82 * f;
    this.sun.intensity = this.base.sun * k;
    this.hemi.intensity = this.base.hemi * (1 - 0.65 * f);
    this.scene.environmentIntensity = this.base.env * (1 - 0.7 * f);
    if (this.rain) this.rain.visible = f < 0.5;
  }

  setRain(on, storm = false) {
    if (this.rain) { this.scene.remove(this.rain); this.rain.geometry.dispose(); this.rain = null; }
    if (!on) return;
    const n = storm ? 11000 : 7000, pos = new Float32Array(n * 6);
    this.rainSeed = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = (Math.random() - 0.5) * 90, y = Math.random() * 40, z = (Math.random() - 0.5) * 90;
      this.rainSeed.set([x, y, z], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaab4c0, transparent: true, opacity: 0.45, fog: true }));
    this.rain.frustumCulled = false;
    this.scene.add(this.rain);
    this.rainT = 0;
  }

  update(dt, focus, camPos) {
    this.uniforms.time.value += dt;
    if (this.storm && this.base) {
      this.nextBolt -= dt;
      if (this.nextBolt <= 0) { this.flash = 1; this.nextBolt = 5 + Math.random() * 9; if (this.onBolt) this.onBolt(); }
      if (this.flash > 0) {
        this.flash = Math.max(0, this.flash - dt * 4);
        const f = this.flash > 0.6 || (this.flash > 0.2 && this.flash < 0.35) ? 1 : 0;
        this.hemi.intensity = this.base.hemi * (1 + 5 * f);
        this.scene.environmentIntensity = this.base.env * (1 + 3 * f);
      } else if (!this.inTunnel) { this.hemi.intensity = this.base.hemi; this.scene.environmentIntensity = this.base.env; }
    }
    // shadows follow the player
    const d = this.sunDir || new THREE.Vector3(0, 1, 0);
    this.sun.position.set(focus.x + d.x * 150, d.y * 150, focus.z + d.z * 150);
    this.sun.target.position.set(focus.x, 0, focus.z);
    this.sky.position.copy(camPos);
    this.stars.position.copy(camPos);
    if (this.rain) {
      this.rainT += dt;
      const p = this.rain.geometry.attributes.position.array, s = this.rainSeed;
      const fall = this.storm ? 36 : 28, len = this.storm ? 1.4 : 0.9;
      const slant = this.storm ? 0.45 + 0.35 * (this.gust || 0) : 0.12;
      for (let i = 0; i < s.length / 3; i++) {
        let y = s[i * 3 + 1] - ((this.rainT * fall) % 40);
        if (y < 0) y += 40;
        const x = camPos.x + s[i * 3] + y * slant, z = camPos.z + s[i * 3 + 2];
        const yy = camPos.y - 8 + y;
        p[i * 6] = x; p[i * 6 + 1] = yy; p[i * 6 + 2] = z;
        p[i * 6 + 3] = x + len * slant; p[i * 6 + 4] = yy + len; p[i * 6 + 5] = z;
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
  }
}
