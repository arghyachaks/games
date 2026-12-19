// 3D showroom: the selected car on a turntable in a lit studio. Drag to spin it, scroll to zoom.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { makeCar } from "./cars3d.js";

export class Showroom {
  constructor(renderer) {
    this.r = renderer;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 200);
    const pm = new THREE.PMREMGenerator(renderer);
    this.env = pm.fromScene(new RoomEnvironment(), 0.02).texture;
    this.scene.environment = this.env;
    this.scene.environmentIntensity = 0.55;
    // backdrop: dark gradient dome
    const dome = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: "varying vec3 p; void main(){ float h = normalize(p).y; vec3 c = mix(vec3(0.05,0.06,0.09), vec3(0.16,0.2,0.3), smoothstep(-0.1,0.6,h)); gl_FragColor = vec4(c,1.0); }",
    }));
    this.scene.add(dome);
    // glossy floor and turntable
    const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.42, metalness: 0.0, envMapIntensity: 0.25 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
    const table = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.7, 0.12, 96), new THREE.MeshStandardMaterial({ color: 0x161a22, roughness: 0.3, metalness: 0.5, envMapIntensity: 0.4 }));
    table.position.y = 0.06;
    table.receiveShadow = true;
    this.scene.add(table);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.66, 0.03, 8, 128), new THREE.MeshBasicMaterial({ color: 0x4cc9f0 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.12;
    this.scene.add(ring);
    this.ring = ring;
    // studio lights
    const key = new THREE.SpotLight(0xffffff, 230, 40, 0.55, 0.6, 1.5);
    key.position.set(5, 9, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0002;
    this.scene.add(key, key.target);
    const rim1 = new THREE.SpotLight(0x8ab4ff, 160, 40, 0.6, 0.7, 1.5);
    rim1.position.set(-7, 5, -6);
    this.scene.add(rim1, rim1.target);
    const fill = new THREE.HemisphereLight(0xc8d8ff, 0x101014, 0.35);
    this.scene.add(fill);
    // strip lights overhead (reflected in the paint)
    for (let k = -1; k <= 1; k++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      strip.position.set(k * 2.2, 7, 0);
      this.scene.add(strip);
    }
    this.pivot = new THREE.Group();
    this.pivot.position.y = 0.12;
    this.scene.add(this.pivot);
    this.angle = -0.7;
    this.spin = 0.25;
    this.dist = 12;
    this.dragging = false;
    this.token = 0;
    this.bindDrag();
  }

  bindDrag() {
    const el = this.r.domElement;
    let lx = 0;
    el.addEventListener("pointerdown", (e) => { if (!this.active) return; this.dragging = true; lx = e.clientX; });
    addEventListener("pointerup", () => (this.dragging = false));
    addEventListener("pointermove", (e) => {
      if (!this.dragging || !this.active) return;
      this.angle += (e.clientX - lx) * 0.01;
      lx = e.clientX;
      this.spin = 0;
    });
    el.addEventListener("wheel", (e) => { if (this.active) this.dist = Math.max(7, Math.min(17, this.dist + e.deltaY * 0.005)); }, { passive: true });
  }

  async show(car, cfg) {
    const my = ++this.token;
    const model = await makeCar(car, cfg);
    if (my !== this.token) { model.dispose(); return; }
    if (this.model) { this.pivot.remove(this.model.group); this.model.dispose(); }
    this.model = model;
    this.carData = car;
    this.pivot.add(model.group);
    model.group.position.y = 0;
    this.spin = 0.25;
  }

  setPaint(hex) { this.model?.setPaint(hex); }
  setRim(hex) { this.model?.setRimColor(hex); }
  setLocked(locked) { this.ring.material.color.set(locked ? 0xff5c5c : 0x4cc9f0); }

  resize(w, h) {
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  update(dt, offsetX = 0) {
    if (!this.dragging) this.angle += this.spin * dt;
    this.pivot.rotation.y = this.angle;
    const L = this.carData ? this.carData.dims.length : 4.5;
    const d = this.dist * (L / 4.5);
    this.camera.position.set(offsetX, 2.9, d);
    this.camera.lookAt(offsetX, 0.45, 0);
    this.r.toneMappingExposure = 0.95;
    this.r.render(this.scene, this.camera);
  }
}
