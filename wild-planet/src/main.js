// Menus, HUD, rendering and the main loop.
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { PLANETS, buildWorld } from "./planets.js";
import { makeHunter, makeDog, animHunter, animDog } from "./creatures.js";
import { Game, MISSIONS } from "./game.js";
import * as prof from "./profiles.js";
import { initAudio, sfx, startAmbience, stopAmbience, pauseAudio } from "./audio.js";
import { initInput, readInput, clearInput } from "./input.js";

const $ = (s) => document.querySelector(s);
const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const canvas = $("#view"), menu = $("#menu"), hud = $("#hud");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;

// night vision: brighten, tint green, add grain and a two-lens mask
const NightVision = {
  uniforms: { tDiffuse: { value: null }, on: { value: 0 }, time: { value: 0 }, gain: { value: 7 }, aspect: { value: 1.6 } },
  vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: `uniform sampler2D tDiffuse; uniform float on,time,gain,aspect; varying vec2 v;
    void main(){ vec4 c=texture2D(tDiffuse,v);
      if(on>0.){ float l=dot(c.rgb,vec3(.3,.6,.1)); l=1.-exp(-l*gain);
        float n=fract(sin(dot(v+fract(time),vec2(12.9898,78.233)))*43758.5453);
        vec3 g=vec3(l*.22,l*1.05,l*.38)+(n-.5)*.07; g*=.93+.07*sin(v.y*900.);
        vec2 q=(v-.5)*vec2(aspect,1.); float m=min(length(q-vec2(.28,0.)),length(q+vec2(.28,0.)));
        g*=1.-smoothstep(.52,.62,m)*.93; c.rgb=mix(c.rgb,g,on); }
      gl_FragColor=c; }`,
};
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.5, 0.45, 0.92);
const nvPass = new ShaderPass(NightVision);
composer.addPass(renderPass); composer.addPass(bloom); composer.addPass(nvPass); composer.addPass(new OutputPass());

let quality = Math.min(devicePixelRatio, 1.4);
function resize() {
  renderer.setPixelRatio(quality); renderer.setSize(innerWidth, innerHeight, false);
  composer.setPixelRatio(quality); composer.setSize(innerWidth, innerHeight);
  nvPass.uniforms.aspect.value = innerWidth / innerHeight;
}
addEventListener("resize", resize); resize();

let game = null, paused = false, stage = null, pick = { planet: 0, mission: 0 };
initInput(canvas, () => game && !paused && game.state !== "over");

// ---------- HUD ----------
let toastT;
const ui = {
  goal: (t) => ($("#goal").textContent = t),
  toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("show"), 2200); },
  hitMarker(weak) { const c = $("#cross"); c.classList.add("hit"); setTimeout(() => c.classList.remove("hit"), 80); },
  hurt() { const f = $("#flash"); f.classList.add("show"); setTimeout(() => f.classList.remove("show"), 120); },
  scan(v) { $("#scan").hidden = !v; $("#scan i").style.width = `${Math.min(1, v) * 100}%`; },
  hud(g) {
    const p = g.player;
    $("#hp").style.width = `${Math.max(0, p.hp / p.max) * 100}%`;
    $("#fuel").style.width = `${Math.max(0, p.fuel) * 100}%`;
    $("#stun").style.width = `${Math.min(1, 1 - p.stunCool / (6 - g.gear.stun)) * 100}%`;
    $("#crystals").textContent = `💎 ${g.earned}`;
    $("#timer").textContent = g.mission.id === "night" ? `⏱ ${Math.ceil(Math.max(0, g.timeLeft))}s · Core ${Math.max(0, Math.round(g.core.hp))}%` : "";
    const boss = g.enemies.find((e) => e.boss && e.state !== "wander");
    $("#bossbar").hidden = !boss;
    if (boss) { $("#bossname").textContent = boss.young ? `Young ${g.P.boss}` : g.P.boss; $("#bosshp").style.width = `${(boss.hp / boss.max) * 100}%`; }
    const aim = g.target(), cross = $("#cross");
    cross.classList.toggle("on", !!aim && !aim.crystal); cross.classList.toggle("weak", !!aim?.crystal);
    const o = g.objective(), arrow = $("#arrow");
    const show = o && (g.dog.sniffing > 0 || g.mission.id === "night" || boss);
    arrow.hidden = !show;
    if (show) {
      const a = g.player.camYaw - Math.atan2(o.x - p.pos.x, o.z - p.pos.z);
      const off = Math.atan2(Math.sin(a), Math.cos(a));
      arrow.hidden = Math.abs(off) < 0.3;
      arrow.style.transform = `rotate(${off}rad) translateY(-90px)`;
    }
  },
  end(r) { endScreen(r); },
};

// ---------- 3D background for menus ----------
function makeStage(planet) {
  const world = buildWorld(planet), scene = new THREE.Scene(); scene.add(world.group); scene.fog = world.fog; world.setTime(0.45);
  const me = prof.current(), h = makeHunter(me?.suit ?? 0x2f7fd0), d = makeDog(me?.coat ?? "gold");
  h.group.position.set(-0.7, world.height(-0.7, 6), 6); h.group.rotation.y = 0.35;
  d.group.position.set(0.7, world.height(0.7, 6.6), 6.6); d.group.rotation.y = -0.25;
  scene.add(h.group, d.group);
  const key = new THREE.PointLight(0xffe2c0, 12, 14, 1.8); key.position.set(1.5, 3, 9); scene.add(key);
  const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 900);
  return { scene, camera, world, h, d, planet, t: 0, update(dt) {
    this.t += dt; animHunter(h, this.t, dt, 0, false, -0.2, 0); animDog(d, this.t, 0, "sit");
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    camera.position.set(Math.sin(this.t * 0.12) * 1.6, world.height(0, 6) + 1.9, 11.2); camera.lookAt(0, world.height(0, 6) + 1.55, 6);
    world.update(this.t, dt, h.group.position);
  } };
}
function showStage(planet = pick.planet) { if (!stage || stage.planet !== planet) stage = makeStage(planet); }
const screen = (html) => { menu.innerHTML = `<div class="screen">${html}</div>`; };
const on = (sel, fn) => menu.querySelectorAll(sel).forEach((el) => el.addEventListener("click", () => { initAudio(); sfx.click(); fn(el); }));

// ---------- screens ----------
function titleScreen() {
  showStage();
  const list = prof.players();
  screen(`<h1>WILD PLANET</h1><p>Hunt giant alien creatures with your loyal companion.</p>
    <div class="row">${list.map((p) => `<button data-p="${p.id}">▶ ${esc(p.name)} &amp; ${esc(p.dogName)} · ★${prof.totalStars(p)}</button>`).join("")}</div>
    <div class="row"><button id="new" class="${list.length ? "alt" : ""}">＋ New hunter</button></div>
    <p style="font-size:12px">Version 0.1 · first playable · progress is saved on this computer only</p>`);
  on("[data-p]", (el) => { prof.select(el.dataset.p); stage = null; mapScreen(); });
  on("#new", newScreen);
}
function newScreen() {
  const coats = { gold: "#e0a04a", snow: "#e8eef4", midnight: "#3b3f63", cocoa: "#7a4a2c" }, suits = [0x2f7fd0, 0xd0362f, 0x2fa05a, 0x8a48d0, 0xe0862a, 0xd04a8c];
  let coat = "gold", suit = suits[0];
  screen(`<div class="panel"><h2>New hunter</h2>
    <div><input id="nm" maxlength="12" placeholder="Your name"></div>
    <div><input id="dn" maxlength="12" placeholder="Companion's name"></div>
    <div class="row">Companion: ${Object.entries(coats).map(([k, v]) => `<button class="swatch" data-c="${k}" title="${k}" style="background:${v}"></button>`).join("")}</div>
    <div class="row">Suit: ${suits.map((s) => `<button class="swatch" data-s="${s}" style="background:#${s.toString(16).padStart(6, "0")}"></button>`).join("")}</div>
    <button id="go">Start adventure</button><button id="back" class="alt">Back</button></div>`);
  menu.firstElementChild.style.marginRight = "4vw"; menu.firstElementChild.style.width = "min(430px, 94vw)";
  const mark = () => { menu.querySelectorAll("[data-c]").forEach((e) => e.classList.toggle("sel", e.dataset.c === coat)); menu.querySelectorAll("[data-s]").forEach((e) => e.classList.toggle("sel", +e.dataset.s === suit)); };
  const preview = () => { stage.scene.remove(stage.h.group, stage.d.group); stage = null; const keep = prof.current; const s = makeStage(pick.planet); s.scene.remove(s.h.group, s.d.group); const h = makeHunter(suit), d = makeDog(coat); h.group.position.copy(s.h.group.position); h.group.rotation.y = 0.35; d.group.position.copy(s.d.group.position); d.group.rotation.y = -0.25; s.scene.add(h.group, d.group);
    const base = s.update.bind(s); s.update = (dt) => { base(dt); animHunter(h, s.t, dt, 0, false, -0.2, 0); animDog(d, s.t, 0, "sit"); }; stage = s; };
  on("[data-c]", (e) => { coat = e.dataset.c; mark(); preview(); sfx.yip(); });
  on("[data-s]", (e) => { suit = +e.dataset.s; mark(); preview(); });
  on("#go", () => { prof.create($("#nm").value.trim() || "Hunter", $("#dn").value.trim() || "Nova", coat, suit); stage = null; mapScreen(); });
  on("#back", titleScreen);
  mark();
}
const unlocked = (p, planet) => planet === 0 || (p.stars[`${planet - 1}-2`] || 0) > 0;
function mapScreen() {
  const p = prof.current(); if (!p) return titleScreen();
  if (!unlocked(p, pick.planet)) pick.planet = 0;
  showStage();
  screen(`<div class="panel"><h2>${esc(p.name)} &amp; ${esc(p.dogName)} · 💎 ${p.crystals}</h2>
    <div class="cards">${PLANETS.map((pl, i) => `<button class="card ${i === pick.planet ? "sel" : ""}" data-pl="${i}" ${unlocked(p, i) ? "" : "disabled"}>
      <b>${unlocked(p, i) ? "🪐" : "🔒"} ${pl.name}</b>${unlocked(p, i) ? pl.tag : `Defeat ${PLANETS[i - 1].boss} to unlock`}</button>`).join("")}</div>
    <div class="cards">${MISSIONS.map((m, i) => { const s = p.stars[`${pick.planet}-${i}`] || 0; return `<button class="card" data-m="${i}"><span class="big">${m.icon}</span><b>${m.name}</b>${m.text}<div class="stars">${"★".repeat(s)}${"☆".repeat(3 - s)}</div></button>`; }).join("")}</div>
    <button id="shop">🛠 Gear shop</button><button id="how" class="alt">How to play</button><button id="home" class="alt">Change hunter</button></div>`);
  on("[data-pl]", (e) => { pick.planet = +e.dataset.pl; mapScreen(); });
  on("[data-m]", (e) => { pick.mission = +e.dataset.m; start(); });
  on("#shop", shopScreen); on("#how", howScreen); on("#home", () => { stage = null; titleScreen(); });
}
function shopScreen() {
  const p = prof.current();
  screen(`<div class="panel"><h2>Gear shop · 💎 ${p.crystals}</h2><div class="cards">${prof.GEAR.map((g) => { const lv = p.gear[g.id], cost = g.cost[lv];
    return `<div class="card"><span class="big">${g.icon}</span><b>${g.name}</b>${g.text}<div class="stars">${"●".repeat(lv + 1)}${"○".repeat(3 - lv)}</div>
    <button data-g="${g.id}" ${cost === undefined || p.crystals < cost ? "disabled" : ""}>${cost === undefined ? "Max level" : `Upgrade 💎 ${cost}`}</button></div>`; }).join("")}</div>
    <button id="back" class="alt">Back</button></div>`);
  on("[data-g]", (e) => { const g = prof.GEAR.find((x) => x.id === e.dataset.g); const cost = g.cost[p.gear[g.id]]; if (p.crystals >= cost) { p.crystals -= cost; p.gear[g.id]++; prof.save(); sfx.clue(); } shopScreen(); });
  on("#back", mapScreen);
}
const HELP = `<div class="row" style="text-align:left"><div class="card"><b>Move and look</b>W A S D to walk<br>Shift to run<br>Trackpad / mouse to look (click once)<br>Q and E also turn<br>Space: jump, hold to jet</div>
  <div class="card"><b>Hunt</b>Click or F: shoot<br>R or right-click: stun<br>G: night-vision goggles<br>C: companion sniffs the trail<br>V: pet your companion (heals you)</div>
  <div class="card"><b>Tips</b>Glowing crystals are weak spots<br>Jump over stomps<br>Run sideways from a charge<br>P or Esc: pause</div></div>`;
function howScreen() { screen(`<div class="panel"><h2>How to play</h2>${HELP}<button id="back">Back</button></div>`); on("#back", mapScreen); }

function start() {
  const p = prof.current();
  menu.innerHTML = ""; stage = null;
  game = new Game(pick.planet, pick.mission, p, ui, {});
  hud.hidden = false; paused = false; clearInput(); $("#toast").classList.remove("show"); ui.scan(0); $("#flash").classList.remove("show");
  initAudio(); startAmbience(pick.planet);
  window.__game = game;
}
function leave() { document.exitPointerLock?.(); game.dispose(); game = null; hud.hidden = true; stopAmbience(); paused = false; pauseAudio(false); }
function endScreen(r) {
  const p = prof.current(), key = `${pick.planet}-${pick.mission}`, had = p.stars[key] || 0;
  p.crystals += r.collected + r.bonus; p.kills += r.kills; if (r.stars > had) p.stars[key] = r.stars; prof.save();
  r.won ? sfx.win() : sfx.lose(); document.exitPointerLock?.();
  const newPlanet = r.won && pick.mission === 2 && !had && pick.planet < 2;
  screen(`<div class="panel"><h2>${r.won ? "Mission complete!" : "Mission failed"}</h2>
    <div class="stars" style="font-size:52px">${"★".repeat(r.stars)}${"☆".repeat(3 - r.stars)}</div><p>${r.why || (r.won ? "Great hunting!" : "")}</p>
    <p>💎 ${r.collected} collected + ${r.bonus} mission bonus · ${r.kills} creatures defeated</p>
    ${newPlanet ? `<h2>🪐 New planet unlocked: ${PLANETS[pick.planet + 1].name}!</h2>` : ""}
    <button id="map">Continue</button><button id="again" class="alt">Play again</button></div>`);
  on("#map", () => { leave(); mapScreen(); }); on("#again", () => { leave(); start(); });
}
function pause(v) {
  if (!game || game.state !== "play") return;
  paused = v; pauseAudio(v); clearInput();
  if (!v) { menu.innerHTML = ""; return; }
  document.exitPointerLock?.();
  screen(`<div class="panel"><h2>Paused</h2>${HELP}<button id="res">Resume</button><button id="quit" class="alt">Leave mission</button></div>`);
  on("#res", () => pause(false)); on("#quit", () => { leave(); mapScreen(); });
}
addEventListener("keydown", (e) => { if ((e.code === "KeyP" || e.code === "Escape") && !e.repeat) pause(!paused); });
document.addEventListener("pointerlockchange", () => { if (!document.pointerLockElement && game && game.state === "play" && !window.__noPause) pause(true); });
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(true); });

let last = performance.now(), slow = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const real = (now - last) / 1000, dt = Math.min(0.05, real); last = now;
  let scene, camera;
  if (game) {
    if (!paused && game.state !== "over" && !window.__manual) { game.input = readInput(); game.update(dt); }
    ({ scene, camera } = game);
    // lower the resolution if the computer struggles
    if (!paused) { frames++; if (real > 1 / 40) slow++; if (frames > 120) { if (slow > 70 && quality > 0.8) { quality = Math.max(0.8, quality - 0.2); resize(); } frames = slow = 0; } }
  } else if (stage) { stage.update(dt); ({ scene, camera } = stage); }
  if (!scene) return;
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  const nv = game?.goggles ? 1 : 0;
  nvPass.uniforms.on.value = nv; nvPass.uniforms.time.value = now / 1000; nvPass.uniforms.gain.value = game ? 2.8 + game.gear.goggles * 1.3 : 3;
  bloom.strength = nv ? 0.35 : 0.3 + (game ? game.night : 0.4) * 0.45;
  if (game) for (const e of game.enemies) { const mark = nv && game.gear.goggles >= 1; e.rig.mat.emissive.setRGB(mark ? 0.25 : 0, mark ? 0.5 : 0, mark ? 0.25 : 0); }
  renderPass.scene = scene; renderPass.camera = camera;
  composer.render();
}
titleScreen();
requestAnimationFrame(frame);
window.__app = { start: (pl, m) => { if (game) leave(); pick = { planet: pl, mission: m }; start(); }, render: () => composer.render(), get game() { return game; } };
