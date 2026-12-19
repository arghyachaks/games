// Loads the Blender-made car models (.glb, embedded in the build) and makes paintable instances of them.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import zippy from "../assets/cars/zippy.glb";
import comet from "../assets/cars/comet.glb";
import ridgeback from "../assets/cars/ridgeback.glb";
import thunder from "../assets/cars/thunder.glb";
import aurora from "../assets/cars/aurora.glb";
import phantom from "../assets/cars/phantom.glb";
import bolt from "../assets/cars/bolt.glb";
import stallion from "../assets/cars/stallion.glb";
import mammoth from "../assets/cars/mammoth.glb";
import vortex from "../assets/cars/vortex.glb";

const DATA = { zippy, comet, ridgeback, thunder, aurora, phantom, bolt, stallion, mammoth, vortex };
const cache = {};
const loader = new GLTFLoader();

let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.2, "rgba(255,255,255,0.6)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

let shadowTex = null;
function blobShadow() {
  if (shadowTex) return shadowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 12, 64, 64, 62);
  grd.addColorStop(0, "rgba(0,0,0,0.7)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  shadowTex = new THREE.CanvasTexture(c);
  return shadowTex;
}

export async function preloadCars(ids = Object.keys(DATA)) {
  await Promise.all(ids.map(loadTemplate));
}

function loadTemplate(id) {
  if (!cache[id]) {
    const bytes = DATA[id];
    const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    cache[id] = new Promise((res, rej) => loader.parse(buf, "", (g) => res(g.scene), rej));
  }
  return cache[id];
}

/** cfg = { paint, rimColor } -> { group, body, wheels, setPaint, setRimColor, setBrake, setHeadlights, dispose } */
export async function makeCar(car, cfg = {}) {
  const tpl = await loadTemplate(car.id);
  const src = tpl.clone(true);
  const own = {}; // per-instance copies of the materials we change
  const mine = (m) => {
    if (!own[m.name]) {
      own[m.name] = m.clone();
    }
    return own[m.name];
  };
  src.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = false;
    if (["Paint", "Rim", "Taillight", "Headlight", "DRL", "Glass"].includes(o.material.name)) o.material = mine(o.material);
  });
  const paint = own.Paint, rim = own.Rim, tail = own.Taillight, head = own.Headlight, drl = own.DRL;
  if (paint) {
    paint.color.set(cfg.paint || car.paints[0]);
    paint.metalness = 0.5;
    paint.roughness = 0.3;
    paint.clearcoat = 1;
    paint.clearcoatRoughness = 0.05;
  }
  if (rim && cfg.rimColor) rim.color.set(cfg.rimColor);
  if (own.Glass) { own.Glass.envMapIntensity = 1.5; own.Glass.roughness = 0.02; }

  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const wheels = [];
  const children = [...src.children];
  const byName = {};
  for (const ch of children) byName[ch.name] = ch;
  for (const ch of children) {
    const m = /^Wheel_([FR])([LR])$/.exec(ch.name);
    if (m) {
      const pivot = new THREE.Group();
      pivot.position.copy(ch.position);
      const spin = new THREE.Group();
      pivot.add(spin);
      ch.position.set(0, 0, 0);
      spin.add(ch);
      const cal = byName[`Caliper_${m[1]}${m[2]}`];
      if (cal) {
        cal.position.set(0, 0, 0);
        pivot.add(cal);
      }
      group.add(pivot);
      wheels.push({ pivot, spin, front: m[1] === "F", side: m[2] === "L" ? -1 : 1, r: car.dims.wheelR });
    } else if (!ch.name.startsWith("Caliper_")) {
      body.add(ch);
    }
  }

  // soft contact shadow under the car
  const { length: L, width: W } = car.dims;
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.45, L * 1.2),
    new THREE.MeshBasicMaterial({ map: blobShadow(), transparent: true, depthWrite: false, opacity: 0.8 }));
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.025;
  sh.renderOrder = 1;
  group.add(sh);

  // light glows, placed on the light meshes found in the model
  const glows = [];
  const tailGlow = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xff2a1a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 });
  const headGlow = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xfff0d0, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 });
  group.updateMatrixWorld(true);
  const centers = { DRL: [], Taillight: [] };
  body.traverse((o) => {
    if (o.isMesh && centers[o.material.name]) {
      o.geometry.computeBoundingBox();
      const b = o.geometry.boundingBox;
      // one mesh holds both sides: split by x
      for (const side of [-1, 1]) {
        const x = side < 0 ? (b.min.x * 0.75 + b.max.x * 0.0) : (b.max.x * 0.75);
        centers[o.material.name].push(new THREE.Vector3(x, (b.min.y + b.max.y) / 2, side < 0 ? (b.max.z + b.min.z) / 2 : (b.max.z + b.min.z) / 2).applyMatrix4(o.matrixWorld));
      }
    }
  });
  for (const p of centers.DRL) {
    const s = new THREE.Sprite(headGlow);
    s.scale.set(0.8, 0.8, 1);
    s.position.copy(p).add(new THREE.Vector3(0, -0.02, 0.18));
    body.add(s);
    glows.push(s);
  }
  for (const p of centers.Taillight) {
    const s = new THREE.Sprite(tailGlow);
    s.scale.set(0.8, 0.8, 1);
    s.position.copy(p).add(new THREE.Vector3(0, 0, -0.1));
    body.add(s);
    glows.push(s);
  }
  glows.forEach((g) => (g.visible = false));
  let lightsOn = false;

  return {
    group, body, wheels, dims: car.dims,
    setPaint(hex) { paint && paint.color.set(hex); },
    setRimColor(hex) { rim && rim.color.set(hex); },
    setBrake(on) {
      if (tail) tail.emissiveIntensity = on ? 3.5 : 1;
      tailGlow.opacity = on ? 1 : 0.5;
      glows.forEach((g) => { if (g.material === tailGlow) g.visible = lightsOn || on; });
    },
    setHeadlights(on) {
      lightsOn = on;
      if (head) { head.emissive.set(on ? 0xfff2d8 : 0x000000); head.emissiveIntensity = on ? 2 : 0; }
      if (drl) drl.emissiveIntensity = on ? 4 : 2;
      glows.forEach((g) => (g.visible = on));
    },
    dispose() {
      Object.values(own).forEach((m) => m.dispose());
      sh.geometry.dispose();
      sh.material.dispose();
    },
  };
}
