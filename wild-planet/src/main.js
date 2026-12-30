// Menus, HUD, rendering and the main loop.
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { PLANETS, buildWorld } from "./planets.js";
import { makeHunter, makeDog, animHunter, animDog, HUNTERS, OUTFITS, PUPS } from "./creatures.js";
import * as K from "./beasts.js";
import { Game } from "./game.js";
import * as D from "./data.js";
import * as prof from "./profiles.js";
import { initAudio, sfx, startAmbience, stopAmbience, pauseAudio, setVolume } from "./audio.js";
import { initInput, readInput, clearInput, lockMouse, setSens } from "./input.js";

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
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, samples: 4 }));
const renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.5, 0.45, 0.92);
const nvPass = new ShaderPass(NightVision);
composer.addPass(renderPass); composer.addPass(bloom); composer.addPass(nvPass); composer.addPass(new OutputPass());


await_init();
async function await_init() { await prof.init(); setVolume(prof.settings().volume); setSens(prof.settings().sens); titleScreen(); requestAnimationFrame(frame); window.__ready = true; }

let quality = Math.min(devicePixelRatio, 1.4);
function resize() {
  renderer.setPixelRatio(quality); renderer.setSize(innerWidth, innerHeight, false);
  composer.setPixelRatio(quality); composer.setSize(innerWidth, innerHeight); nvPass.uniforms.aspect.value = innerWidth / innerHeight;
}
addEventListener("resize", resize); resize();

let game = null, paused = false, stage = null, pick = { planet: 0, legend: false }, last_o = null;
initInput(canvas, () => game && !paused && game.state !== "over");

// ---------- HUD ----------
let toastT; const mapCtx = $("#radar").getContext("2d");
const bar = (id, v) => ($(id).style.width = `${Math.max(0, Math.min(1, v)) * 100}%`);
const ui = {
  goal: (t) => ($("#goal").textContent = t),
  toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("show"), 2200); },
  hitMarker() { const c = $("#cross"); c.classList.add("hit"); setTimeout(() => c.classList.remove("hit"), 80); },
  hurt() { const f = $("#flash"); f.classList.add("show"); setTimeout(() => f.classList.remove("show"), 120); },
  scan(v, text = "Scanning trail…") { $("#scan").hidden = !v; $("#scan b").textContent = text; $("#scan i").style.width = `${Math.min(1, v) * 100}%`; },
  hud(g) {
    const p = g.player; bar("#hp", p.hp / p.max); bar("#fuel", p.fuel); bar("#stun", 1 - p.stunCool / (6 - g.gear.stun * 0.6)); $("#crystals").textContent = `💎 ${g.earned}`;
    $("#timer").textContent = g.type === "night" ? `⏱ ${Math.ceil(Math.max(0, g.timeLeft))}s · Core ${Math.max(0, Math.round(g.core.hp))}%` : g.type === "cells" ? `⏱ ${Math.ceil(Math.max(0, g.timeLeft))}s` : g.mission.par ? `⏱ ${Math.floor(g.t)}s` : "";
    const key = `${p.weapon}|${p.bombs}`; if (ui.wkey !== key) { ui.wkey = key; $("#weapons").innerHTML = D.WEAPONS.map((w, i) => (g.owned.includes(i) ? `<span class="${i === p.weapon ? "sel" : ""}"><small>${i + 1}</small>${w.icon}</span>` : "")).join("") + `<span><small>T</small>💣${p.bombs}</span><em class="bar"><i id="heat"></i></em>`; }
    const h = $("#heat"); h.style.width = `${p.heat * 100}%`; h.className = p.hot ? "hot" : "";
    const boss = g.enemies.find((e) => e.boss && e.state !== "wander") || g.enemies.find((e) => e.alpha && !e.calm); $("#bossbar").hidden = !boss;
    if (boss) { $("#bossname").textContent = boss.alpha ? `Alpha ${D.CREATURES[boss.kind][0]}` : (boss.young ? "Young " : "") + g.P.boss; bar("#bosshp", boss.hp / boss.max); }
    const aim = g.target(), cross = $("#cross"); cross.classList.toggle("on", !!aim && !aim.crystal); cross.classList.toggle("weak", !!aim?.crystal);
    const o = g.objective(), arrow = $("#arrow"), rel = (q) => { const a = p.camYaw - Math.atan2(q.x - p.pos.x, q.z - p.pos.z); return Math.atan2(Math.sin(a), Math.cos(a)); };
    const show = o && (g.dog.sniffing > 0 || ["night", "horde", "endless"].includes(g.type) || boss); arrow.hidden = !show || Math.abs(rel(o)) < 0.3; if (!arrow.hidden) arrow.style.transform = `rotate(${rel(o)}rad) translateY(-90px)`;
    // radar: what is around you, forward is up
    const c = mapCtx, R = 75, S = 1.75; c.clearRect(0, 0, 150, 150); c.fillStyle = "#06122399"; c.beginPath(); c.arc(R, R, 73, 0, 7); c.fill(); c.strokeStyle = "#6ff6ff55"; c.lineWidth = 2; c.stroke();
    const dot = (q, color, r) => { const d = Math.min(68, Math.hypot(q.x - p.pos.x, q.z - p.pos.z) * S), a = rel(q); c.fillStyle = color; c.beginPath(); c.arc(R + Math.sin(a) * d, R - Math.cos(a) * d, r, 0, 7); c.fill(); };
    dot({ x: -7, z: -6 }, "#dfe8ff", 4); for (const e of g.enemies) { const hid = e.kind === "stalker" && !g.goggles, d = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z); if (!hid && (d < 42 || e.boss && e.state !== "wander")) dot(e.pos, e.scanned ? "#7a8aa0" : e.calm ? "#ffb03a" : "#ff4d5e", e.boss || e.alpha ? 6 : 3.5); }
    if (g.dog.sniffing > 0 && o) dot(o, "#6ff6ff", 5); for (const u of g.pups) if (u.free) dot(u.pos, "#ffe08a", 3); dot(g.dog.pos, "#ffd84a", 3.5); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(R, R - 7); c.lineTo(R + 5, R + 5); c.lineTo(R - 5, R + 5); c.fill();
  },
  end(r) { endScreen(r); },
};
function news(list) { for (const [i, n] of list.entries()) setTimeout(() => { const el = document.createElement("div"); el.innerHTML = n; $("#news").append(el); sfx.trophy(); setTimeout(() => el.remove(), 4200); }, i * 900); }

// ---------- 3D background for menus ----------
let beastRig = null;
function makeStage(planet) {
  const world = buildWorld(planet), scene = new THREE.Scene(), me = prof.current(); scene.add(world.group); scene.fog = world.fog; const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 900), y = world.height(0, 6);
  const key = new THREE.SpotLight(0xfff0dc, 24, 16, 0.7, 0.6, 1.6); key.position.set(2.6, y + 3.6, 10.4); key.target.position.set(0, y + 1, 6); const rim = new THREE.PointLight(0x7fc8ff, 7, 10, 1.7); rim.position.set(-2.4, y + 2.6, 4.2); scene.add(key, key.target, rim);
  const s = { scene, camera, world, planet, t: 0, x: 0, zoom: 1, night: 0.35, show(look, coat, charm) { if (this.h) scene.remove(this.h.group, this.d.group); this.h = makeHunter(look, me?.weapon || 0); this.d = makeDog(coat, charm); this.h.group.position.set(-0.62, world.height(-0.62, 6), 6); this.h.group.rotation.y = 0.28; this.d.group.position.set(0.62, world.height(0.62, 6.5), 6.5); this.d.group.rotation.y = -0.2; scene.add(this.h.group, this.d.group); },
    update(dt) { this.t += dt; world.setTime(this.night); const hide = !!beastRig; this.h.group.visible = this.d.group.visible = !hide; animHunter(this.h, this.t, dt, 0, false, -0.2, 0); animDog(this.d, this.t, 0, "sit"); if (beastRig) { beastRig.animate(this.t, dt, 0, Math.sin(this.t * 0.7) > 0.75 ? "roar" : "idle"); beastRig.group.rotation.y = this.t * 0.35; beastRig.group.position.set(0, y + (beastRig.lift || 0), 6); }
      const ph = innerWidth < innerHeight * 1.2, dist = (beastRig ? beastRig.view : 5.6) * this.zoom; camera.aspect = innerWidth / innerHeight; camera.setViewOffset(innerWidth, innerHeight, this.x * innerWidth, ph ? innerHeight * 0.25 : 0, innerWidth, innerHeight); camera.position.set(Math.sin(this.t * 0.15) * 0.5, y + 1.5 + (beastRig ? beastRig.view * 0.14 : 0), 6.3 + dist); camera.lookAt(0, y + (beastRig ? beastRig.view * 0.16 : 0.98), 6.2); world.update(this.t, dt, this.h.group.position); } };
  s.show(me?.look || { hunter: 0 }, me?.coat || "gold", me?.charm); return s;
}
function showStage(x = 0, planet = pick.planet, zoom = 1) { beastRig = null; if (stage && stage.planet !== planet) { disposeStage(); } stage ||= makeStage(planet); if (stage.gone) { stage = makeStage(planet); } stage.x = x; stage.zoom = zoom; }
function disposeStage() { stage?.scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.isSkinnedMesh) o.geometry.dispose(); }); stage = null; }
const screen = (html, cls = "") => { menu.innerHTML = `<div class="screen ${cls}">${html}</div>`; menu.scrollTop = 0; };
const on = (sel, fn) => menu.querySelectorAll(sel).forEach((el) => el.addEventListener("click", () => { initAudio(); sfx.click(); fn(el); }));
const starRow = (n, m = 3) => `<span class="stars">${"★".repeat(n)}<i>${"★".repeat(m - n)}</i></span>`;

// ---------- screens ----------
function titleScreen() {
  showStage(0.0); const list = prof.players();
  screen(`<h1>WILD PLANET</h1><p class="tagline">Five planets. Five giants. One loyal friend.</p><div class="gap"></div>
    <div class="row">${list.map((p) => `<button data-p="${p.id}">▶ ${esc(p.name)} &amp; ${esc(p.dogName)}<small>${D.rank(p)} · ★ ${D.stars(p)}</small></button>`).join("")}<button id="new" class="${list.length ? "alt" : ""}">＋ New hunter</button><button id="how" class="alt">❓ How to play</button></div>
    ${list.length ? `<button id="board" class="alt">🏆 Family board</button>` : ""}<p class="tiny">Version 1.1 · progress is saved on this computer only</p>`, "title");
  on("[data-p]", (el) => { prof.select(el.dataset.p); const p = prof.current(); pick.planet = Math.max(0, ...D.GATES.map((_, i) => (unlocked(p, i) ? i : 0))); disposeStage(); mapScreen(); }); on("#new", () => lookScreen(true)); on("#board", () => boardScreen(titleScreen)); on("#how", () => howScreen(titleScreen));
}
const swatch = (attr, id, sel, style, label) => `<button class="face ${sel ? "sel" : ""}" ${attr}="${id}"><span style="${style}"></span>${label}</button>`;
const hex = (c) => "#" + c.toString(16).padStart(6, "0");
let draft;
function lookScreen(isNew) {
  const p = isNew ? null : prof.current(); draft = isNew ? { name: "", dog: "", coat: "gold", look: { hunter: 0, outfit: "scout" }, level: "normal", charm: "none" } : { coat: p.coat, look: { ...p.look }, charm: p.charm };
  showStage(0.22); stage.show(draft.look, draft.coat, draft.charm);
  const draw = () => {
    const nm = $("#nm")?.value ?? draft.name, dn = $("#dn")?.value ?? draft.dog, top = menu.querySelector(".panel")?.scrollTop || 0; draft.name = nm; draft.dog = dn; const own = p || { outfits: ["scout", "ranger", "blaze"], charms: ["none"], crystals: 0 };
    screen(`<div class="panel"><h2>${isNew ? "New hunter" : `Wardrobe · 💎 ${p.crystals}`}</h2>
      ${isNew ? `<div class="row"><input id="nm" maxlength="12" placeholder="Your name"><input id="dn" maxlength="12" placeholder="Companion's name"></div>` : ""}
      <h3>Hunter</h3><div class="faces">${HUNTERS.map((h) => swatch("data-h", h.id, h.id === draft.look.hunter, `background:radial-gradient(circle at 50% 62%, ${hex(h.skin)} 44%, ${hex(h.hairColor)} 47%)`, h.name)).join("")}</div>
      <h3>Outfit</h3><div class="faces">${OUTFITS.filter((o) => !isNew || !o.cost).map((o) => swatch("data-o", o.id, o.id === draft.look.outfit, `background:linear-gradient(135deg, ${hex(o.c[0])} 55%, ${hex(o.c[1])} 55% 80%, ${hex(o.c[2])} 80%)`, own.outfits.includes(o.id) ? o.name : `🔒 💎${o.cost}`)).join("")}</div>
      <h3>Companion</h3><div class="faces">${PUPS.map((u) => swatch("data-c", u.id, u.id === draft.coat, `background:linear-gradient(135deg, ${hex(u.c[0])} 50%, ${hex(u.c[1])} 50% 75%, ${hex(u.c[2])} 75%)`, u.name)).join("")}</div>
      ${isNew ? `<h3>Difficulty</h3><div class="row">${[["easy", "🐣 Easy"], ["normal", "🐾 Normal"], ["hard", "🔥 Hard"]].map(([k, n]) => `<button class="alt ${draft.level === k ? "sel" : ""}" data-l="${k}">${n}</button>`).join("")}</div>`
        : `<h3>Companion gear</h3><div class="faces">${D.CHARMS.map((c) => `<button class="face ${c.id === draft.charm ? "sel" : ""}" data-x="${c.id}"><span class="emo">${c.icon}</span>${own.charms.includes(c.id) ? c.name : `🔒 💎${c.cost}`}</button>`).join("")}</div>`}
      <div class="row sticky">${isNew ? `<button id="go">Start adventure</button>` : `<button id="buy"></button>`}<button id="back" class="alt">Back</button></div></div>`, "side");
    menu.querySelector(".panel").scrollTop = top; if (isNew) { $("#nm").value = nm; $("#dn").value = dn; }
    const re = () => { stage.show(draft.look, draft.coat, draft.charm); draw(); };
    on("[data-h]", (e) => { draft.look.hunter = +e.dataset.h; re(); }); on("[data-o]", (e) => { draft.look.outfit = e.dataset.o; re(); }); on("[data-c]", (e) => { draft.coat = e.dataset.c; sfx.yip(); re(); }); on("[data-x]", (e) => { draft.charm = e.dataset.x; re(); }); on("[data-l]", (e) => { draft.level = e.dataset.l; draw(); });
    on("#back", () => { disposeStage(); isNew ? titleScreen() : mapScreen(); }); on("#go", () => { prof.create($("#nm").value.trim() || "Hunter", $("#dn").value.trim() || "Nova", draft.coat, draft.look, draft.level); pick = { planet: 0, legend: false }; disposeStage(); howScreen(mapScreen); });
    if (!isNew) {
      const o = OUTFITS.find((x) => x.id === draft.look.outfit), c = D.CHARMS.find((x) => x.id === draft.charm), cost = (own.outfits.includes(o.id) ? 0 : o.cost) + (own.charms.includes(c.id) ? 0 : c.cost), b = $("#buy"); b.textContent = cost ? `Buy and wear 💎 ${cost}` : "Wear this"; b.disabled = cost > p.crystals;
      on("#buy", () => { p.crystals -= cost; if (!p.outfits.includes(o.id)) p.outfits.push(o.id); if (!p.charms.includes(c.id)) p.charms.push(c.id); Object.assign(p, { look: { ...draft.look }, coat: draft.coat, charm: draft.charm }); prof.save(); disposeStage(); mapScreen(); });
    }
  }; draw();
}
const unlocked = (p, i) => i === 0 || ((p.stars[`${i - 1}-9`] || 0) > 0 && D.stars(p) >= D.GATES[i]);
const sKey = (pl, m, leg) => `${pl}-${m}${leg ? "L" : ""}`;
const day = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function dailyHunt() { let h = 7; for (const c of day()) h = (h * 31 + c.charCodeAt(0)) % 99991; const types = ["track", "cells", "nests", "safari", "night", "rescue", "alpha", "shadow", "horde"], mods = ["giants", "lowgrav", "dark", "meteors", "swift"]; return { planet: h % 5, type: types[(h >> 3) % types.length], mod: mods[(h >> 6) % mods.length], seed: h + 1, daily: true }; }
function nav(p) { return `<div class="nav"><div class="who"><b>${esc(p.name)} &amp; ${esc(p.dogName)}</b><small>${D.rank(p)}</small></div><span>★ ${D.stars(p)} / ${D.TOTAL_STARS}</span><span>💎 ${p.crystals.toLocaleString("en")}</span><button id="n-shop">🛠 Armoury</button><button id="n-look">👕 Wardrobe</button><button id="n-board">🏆 Family board</button><button id="n-troph">🏅 Trophies</button><button id="n-book">📖 Creatures</button><button id="n-how" class="hot">❓ How to play</button><button id="n-more">⚙️ Settings</button><button id="n-home">⏏ Switch</button></div>`; }
function navOn() { on("#n-shop", shopScreen); on("#n-look", () => lookScreen(false)); on("#n-troph", trophyScreen); on("#n-board", () => boardScreen(mapScreen)); on("#n-book", () => bookScreen(0)); on("#n-more", moreScreen); on("#n-how", () => howScreen(mapScreen)); on("#n-home", () => { disposeStage(); titleScreen(); }); }
function mapScreen() {
  const p = prof.current(); if (!p) return titleScreen(); if (!unlocked(p, pick.planet)) pick.planet = 0; showStage(0.0, pick.planet, 1.5);
  const legendOpen = (p.stars[`${pick.planet}-9`] || 0) > 0; if (!legendOpen) pick.legend = false; const dl = dailyHunt(), done = p.dailyDone === day(), M = D.CAMPAIGN, open = (m) => m === 0 || (p.stars[sKey(pick.planet, m - 1, pick.legend)] || 0) > 0;
  screen(`${nav(p)}<div class="tabs">${PLANETS.map((pl, i) => { const u = unlocked(p, i), n = M.reduce((a, _, m) => a + (p.stars[sKey(i, m)] || 0), 0); return `<button data-pl="${i}" class="planet ${i === pick.planet ? "sel" : ""}" ${u ? "" : "disabled"}><span style="background:radial-gradient(circle at 32% 28%, ${hex(pl.sky[1])}, ${hex(pl.ground[1])} 45%, ${hex(pl.night[1])})"></span><b>${pl.name}</b><small>${u ? `★ ${n}/30` : `🔒 Beat ${PLANETS[i - 1].boss} and earn ★ ${D.GATES[i]}`}</small></button>`; }).join("")}</div>
    <div class="panel"><div class="split"><h2>${PLANETS[pick.planet].name}: ${PLANETS[pick.planet].tag}</h2><button id="leg" class="alt ${pick.legend ? "sel" : ""}" ${legendOpen ? "" : "disabled"}>${legendOpen ? "" : "🔒 "}💀 Legend mode</button></div>
    <div class="missions">${M.map((t, m) => { const T = D.TYPES[t], s = p.stars[sKey(pick.planet, m, pick.legend)] || 0; return `<button class="mission" data-m="${m}" ${open(m) ? "" : "disabled"}><em>${m + 1}</em><span class="big">${open(m) ? T.icon : "🔒"}</span><b>${t === "hunt" ? PLANETS[pick.planet].boss : T.name}</b>${starRow(s)}</button>`; }).join("")}</div>
    <div class="row"><button id="daily" ${done ? 'class="alt"' : ""}>📅 Daily hunt ${done ? "✓ done today" : "· 💎 500"}</button><button id="endless" class="alt">♾️ Endless hunt · best wave ${p.stats.endless || 0}</button></div></div>`, "wide");
  navOn(); on("[data-pl]", (e) => { pick.planet = +e.dataset.pl; mapScreen(); }); on("#leg", () => { pick.legend = !pick.legend; mapScreen(); }); on("[data-m]", (e) => brief({ planet: pick.planet, m: +e.dataset.m, type: M[+e.dataset.m], legend: pick.legend })); on("#daily", () => brief(dl)); on("#endless", () => brief({ planet: pick.planet, type: "endless", seed: Math.floor(Math.random() * 1e5) + 1 }));
}
function brief(o) {
  const T = D.TYPES[o.type], pl = PLANETS[o.planet], mod = D.MODS[o.mod || "none"], p = prof.current(), boss = o.type === "hunt"; showStage(0.24, o.planet);
  screen(`<div class="panel"><div class="big">${T.icon}</div><h2>${boss ? pl.boss : T.name}${o.legend ? " · Legend" : ""}</h2><p><b>${pl.name}</b> · ${pl.tag}</p><p>${boss ? D.CREATURES[pl.bossKey][1] + " " : ""}${T.text}</p>${mod[0] ? `<p class="mod">${mod[0]}: ${mod[1]}</p>` : ""}
    ${o.type === "endless" ? `<p>Your best: wave ${p.stats.endless || 0}. Family best: wave ${Math.max(0, ...prof.players().map((x) => x.stats.endless || 0))}</p>` : `<ul class="goals"><li>★ Complete the mission</li><li>★ ${o.type === "night" ? "Keep the core above 50%" : "Finish with at least half your health"}</li><li>★ ${T.s3}</li></ul>`}
    <div class="row"><button id="go">Start hunt</button><button id="how" class="alt">❓ How to play</button><button id="back" class="alt">Back</button></div></div>`, "side"); on("#how", () => howScreen(() => brief(o))); on("#go", () => start(o)); on("#back", mapScreen);
}
function shopScreen() {
  const p = prof.current(); showStage(0.0, pick.planet, 1.5);
  screen(`${nav(p)}<div class="panel"><h2>Weapons</h2><div class="cards">${D.WEAPONS.map((w, i) => { const own = p.weapons.includes(w.id), B = ["Power", "Speed", "Range"].map((n, k) => `<div class="stat">${n}<span>${"▮".repeat(w.bars[k])}<i>${"▮".repeat(5 - w.bars[k])}</i></span></div>`).join(""); return `<div class="card ${p.weapon === i ? "sel" : ""}"><span class="big">${w.icon}</span><b>${w.name}</b><p>${w.text}</p>${B}<button data-w="${i}" ${!own && p.crystals < w.cost ? "disabled" : ""}>${own ? (p.weapon === i ? "✓ Carrying" : "Carry first") : `Buy 💎 ${w.cost.toLocaleString("en")}`}</button></div>`; }).join("")}</div>
    <h2>Gear upgrades</h2><div class="cards">${D.GEAR.map((g) => { const l = p.gear[g.id], c = D.GEAR_COST[l]; return `<div class="card"><span class="big">${g.icon}</span><b>${g.name}</b><p>${g.text}</p>${starRow(l, 5)}<button data-g="${g.id}" ${c === undefined || p.crystals < c ? "disabled" : ""}>${c === undefined ? "Max level" : `Upgrade 💎 ${c.toLocaleString("en")}`}</button></div>`; }).join("")}</div><button id="back" class="alt">Back to missions</button></div>`, "wide");
  navOn(); on("[data-w]", (e) => { const i = +e.dataset.w, w = D.WEAPONS[i]; if (!p.weapons.includes(w.id)) { if (p.crystals < w.cost) return; p.crystals -= w.cost; p.weapons.push(w.id); sfx.clue(); } p.weapon = i; checkTrophies(p); prof.save(); shopScreen(); });
  on("[data-g]", (e) => { const id = e.dataset.g, c = D.GEAR_COST[p.gear[id]]; if (p.crystals >= c) { p.crystals -= c; p.gear[id]++; sfx.clue(); checkTrophies(p); prof.save(); } const y = menu.scrollTop; shopScreen(); menu.scrollTop = y; }); on("#back", mapScreen);
}
function trophyScreen() {
  const p = prof.current(); showStage(0, pick.planet, 1.5);
  screen(`${nav(p)}<div class="panel"><h2>Trophies · ${p.trophies.length} / ${D.TROPHIES.length}</h2><div class="cards">${D.TROPHIES.map(([ic, n, t, f]) => { const [v, max] = f(p), got = p.trophies.includes(n); return `<div class="card trophy ${got ? "sel" : ""}"><span class="big" ${got ? "" : 'style="filter:grayscale(1);opacity:.45"'}>${ic}</span><b>${n}</b><p>${t}</p><span class="bar jet"><i style="width:${Math.min(1, v / max) * 100}%"></i></span><small>${Math.min(v, max).toLocaleString("en")} / ${max.toLocaleString("en")}</small></div>`; }).join("")}</div><button id="back" class="alt">Back to missions</button></div>`, "wide"); navOn(); on("#back", mapScreen);
}
const BOOK = Object.keys(D.CREATURES);
function bookScreen(i) {
  const p = prof.current(), id = BOOK[i], n = p.book[id] || 0, b = id.startsWith("boss") ? +id[4] : -1, pl = b >= 0 ? b : { skitter: 0, bat: 1, spitter: 0, rammer: 1, stalker: 2, crawler: 3, hyena: 0, snake: 0, scorpion: 1, croc: 3 }[id]; showStage(0.24, pick.planet);
  const P = PLANETS[pl], mk = { skitter: () => K.skitter(P.small), bat: () => K.bat(P.fly), spitter: () => K.makeSpitter(P.small), rammer: () => K.makeRammer(P.beast), stalker: () => K.makeStalker(P.small), crawler: () => K.makeSpider(P.small), hyena: () => K.makeHyena(P.small), snake: () => K.makeSnake(P.small), scorpion: () => K.makeScorpion(P.small), croc: () => K.makeCroc(P.small), boss0: () => K.thornback(P.beast), boss1: () => K.makeTyrant(P.beast), boss2: () => K.makeFrostfang(P.beast), boss3: () => K.makeSpider(P.beast, true), boss4: () => K.makeWyrm(P.beast) }[id];
  if (stage.beast) stage.scene.remove(stage.beast); const r = mk(); r.view = { skitter: 4.2, bat: 4, spitter: 4, rammer: 5.5, stalker: 6, crawler: 8, hyena: 4.8, snake: 6, scorpion: 5.6, croc: 7.5, boss3: 8, boss4: 14 }[id] || 12; if (id === "bat") r.lift = 1; stage.scene.add(r.group); stage.beast = r.group; beastRig = r;
  const lives = b >= 0 ? P.name : id === "bat" ? "every planet, mostly at night" : PLANETS.filter((x) => x.kinds.includes(id)).map((x) => x.name).join(", ");
  screen(`<div class="panel"><h2>Creature book · ${BOOK.filter((k) => p.book[k]).length} / ${BOOK.length} defeated</h2><div class="faces names">${BOOK.map((k, j) => `<button class="face ${j === i ? "sel" : ""}" data-b="${j}">${p.book[k] ? "✅ " : ""}${D.CREATURES[k][0]}</button>`).join("")}</div><h2>${b >= 0 ? "👑 " : ""}${D.CREATURES[id][0]}</h2><p>${D.CREATURES[id][1]}</p><p>Lives on: <b>${lives}</b></p><p>${n ? `✅ Defeated: <b>${n}</b>` : "Not defeated yet"}</p><button id="back" class="alt">Back to missions</button></div>`, "side"); on("[data-b]", (e) => bookScreen(+e.dataset.b)); on("#back", () => { disposeStage(); mapScreen(); });
}
const clock = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
/** family dashboard: everyone who plays in this browser, side by side */
function boardScreen(back) {
  const l = [...prof.players()].sort((a, b) => D.stars(b) - D.stars(a)), me = prof.current(), kills = (p) => Object.values(p.book).reduce((a, b) => a + b, 0), plStars = (p, i) => D.CAMPAIGN.reduce((a, _, m) => a + (p.stars[sKey(i, m)] || 0) + (p.stars[sKey(i, m, true)] || 0), 0); showStage(0, pick.planet, 1.5);
  const best = (icon, name, f, show = (v) => v.toLocaleString("en")) => { const top = [...l].sort((a, b) => f(b) - f(a))[0], v = f(top), tie = l.filter((p) => f(p) === v).length > 1; return `<div class="card champ"><span class="big">${icon}</span><b>${name}</b><p>${!v ? "Nobody yet" : tie ? "It's a tie!" : `👑 ${esc(top.name)}`}</p><small>${v ? show(v) : "Be the first!"}</small></div>`; };
  const people = l.map((p, i) => `<div class="card person ${me?.id === p.id ? "sel" : ""}"><span class="big">${["🥇", "🥈", "🥉"][i] || "🎖️"}</span><b>${esc(p.name)} &amp; ${esc(p.dogName)}</b><p>${D.rank(p)} · ${{ easy: "🐣 Easy", normal: "🐾 Normal", hard: "🔥 Hard" }[p.level]}</p>
      <div class="total">★ ${D.stars(p)} <small>/ ${D.TOTAL_STARS}</small></div>${PLANETS.map((pl, k) => `<div class="prow"><span>${pl.name}</span><span class="bar jet"><i style="width:${(plStars(p, k) / 60) * 100}%"></i></span><em>${plStars(p, k)}</em></div>`).join("")}
      <div class="nums"><span>🎯<b>${p.stats.missions || 0}</b>missions</span><span>🏆<b>${p.trophies.length}</b>trophies</span><span>🐾<b>${kills(p)}</b>creatures</span><span>♾️<b>${p.stats.endless || 0}</b>best wave</span></div></div>`).join("");
  const rec = PLANETS.map((pl, i) => { const t = l.filter((p) => p.best[sKey(i, 9)]).sort((a, b) => a.best[sKey(i, 9)] - b.best[sKey(i, 9)])[0]; return `<tr><td>👑 ${pl.boss}</td><td>${pl.name}</td><td>${t ? `<b>${clock(t.best[sKey(i, 9)])}</b>` : "–"}</td><td>${t ? esc(t.name) : "Not recorded yet"}</td></tr>`; }).join("");
  screen(`<div class="panel"><h2>🏆 Family board</h2><div class="cards">${people}</div>${l.length < 2 ? "<p>Only one hunter so far. Choose Switch, then New hunter, so everyone can join in!</p>" : ""}
    <h2>Family champions</h2><div class="cards">${best("⭐", "Most stars", D.stars)}${best("♾️", "Longest endless hunt", (p) => p.stats.endless || 0, (v) => `Wave ${v}`)}${best("🐾", "Most creatures", kills)}${best("💎", "Most crystals earned", (p) => p.stats.earned || 0)}${best("🏆", "Most trophies", (p) => p.trophies.length)}${best("❤️", "Kindest friend", (p) => p.stats.pets || 0, (v) => `${v} pets`)}</div>
    <h2>Fastest boss hunts</h2><table><tr><th>Boss</th><th>Planet</th><th>Best time</th><th>Hunter</th></tr>${rec}</table><div class="row sticky"><button id="back">Back</button></div></div>`, "wide"); on("#back", back);
}
const keyRow = (keys, text) => `<div class="key"><span>${keys.split(" ").map((k) => (k === "or" ? "or" : `<kbd>${k}</kbd>`)).join(" ")}</span><em>${text}</em></div>`;
const HELP = `<div class="cards help">
  <div class="card"><b>🏃 Move</b>${keyRow("W or ↑", "Walk forward")}${keyRow("S or ↓", "Walk back")}${keyRow("A D", "Step sideways")}${keyRow("Q E or ← →", "Turn")}${keyRow("Shift", "Hold to run")}${keyRow("Space", "Jump. Hold to fly")}</div>
  <div class="card"><b>🎯 Fight</b>${keyRow("Mouse", "Aim (click once first)")}${keyRow("Click or F", "Shoot")}${keyRow("R", "Stun a creature")}${keyRow("T", "Throw a grenade")}${keyRow("1 2 3 4 5", "Change weapon")}${keyRow("G", "Night goggles on or off")}</div>
  <div class="card"><b>🐶 Companion</b>${keyRow("C", "Show me the way")}${keyRow("V", "Pet it: heals you")}<p>It bites creatures, picks up crystals, and saves you once if you are knocked out. Petting also cures poison.</p><b>⏸ Game</b>${keyRow("P", "Pause")}${keyRow("H", "This help")}</div></div>`;
const STEPS = `<ol class="steps"><li><b>Pick a mission.</b> Mission 1, Track the beast, is the easiest. Read what to do, then press Start hunt.</li><li><b>Press <kbd>C</kbd>.</b> Your companion runs ahead. Follow it, and the blue arrow, to find your target.</li><li><b>Stand in the glowing trail</b> until the bar fills up.</li><li><b>Fight.</b> Put the circle on a creature and shoot. Shoot the giants' glowing crystals: that's their weak spot.</li><li><b>Dodge.</b> Leave the red circles, jump over ground shakes, and run sideways when something charges.</li><li><b>Spend your crystals 💎</b> in the Armoury and the Wardrobe. Earn stars ★ and beat each boss to reach the next planet.</li></ol>`;
function howScreen(back) {
  showStage(0, pick.planet, 1.5);
  screen(`<div class="panel"><h2>❓ How to play</h2><p><b>Your goal:</b> hunt creatures with your companion, beat the giant on each planet, and save all five planets.</p>${STEPS}<h2>Keys</h2>${HELP}<div class="row sticky"><button id="back">Got it!</button></div></div>`, "wide"); on("#back", back);
}
function moreScreen() {
  const p = prof.current(), S = prof.settings(); showStage(0, pick.planet, 1.5);
  screen(`<div class="panel"><h2>Settings</h2><div class="row">Difficulty ${[["easy", "🐣 Easy"], ["normal", "🐾 Normal"], ["hard", "🔥 Hard"]].map(([k, n]) => `<button class="alt ${p.level === k ? "sel" : ""}" data-l="${k}">${n}</button>`).join("")}</div>
    <div class="row"><label>Sound <input type="range" id="vol" min="0" max="1" step="0.05" value="${S.volume}"></label><label>Look speed <input type="range" id="sens" min="0.3" max="2.5" step="0.1" value="${S.sens}"></label></div><div class="row"><button id="fb" class="alt">🏆 Family board</button><button id="del" class="alt">Delete ${esc(p.name)}</button><button id="back">Back to missions</button></div></div>`, "wide");
  on("[data-l]", (e) => { p.level = e.dataset.l; prof.save(); moreScreen(); }); $("#vol").oninput = (e) => { S.volume = +e.target.value; setVolume(S.volume); prof.save(); }; $("#sens").oninput = (e) => { S.sens = +e.target.value; setSens(S.sens); prof.save(); }; on("#fb", () => boardScreen(moreScreen)); on("#back", mapScreen);
  on("#del", (e) => { if (e.dataset.sure) { prof.remove(p.id); disposeStage(); titleScreen(); } else { e.dataset.sure = 1; e.textContent = `Really delete ${p.name}? All progress is lost. Click again`; } });
}
function checkTrophies(p) { const got = []; for (const [ic, n, , f] of D.TROPHIES) { const [v, m] = f(p); if (v >= m && !p.trophies.includes(n)) { p.trophies.push(n); p.crystals += 150; got.push(`${ic} <b>Trophy: ${n}</b> 💎 +150`); } } if (got.length) news(got); }

function start(o) {
  last_o = o; screen(`<div class="loading"><div class="big">🛸</div><h2>Landing on ${PLANETS[o.planet].name}…</h2></div>`);
  setTimeout(() => { beastRig = null; disposeStage(); ui.wkey = null; game = new Game(o, prof.current(), ui); window.__game = game; menu.innerHTML = ""; hud.hidden = false; paused = false; clearInput(); $("#toast").classList.remove("show"); $("#flash").classList.remove("show"); ui.scan(0); window.focus(); canvas.focus(); initAudio(); startAmbience(o.planet); if (o.mod && o.mod !== "none") ui.toast(D.MODS[o.mod].join(": ")); }, window.__manual ? 0 : 60);
}
/** add what was done in this mission to the player's records, once */
function bank(p) { if (game.banked) return; game.banked = true; for (const k in game.book) p.book[k] = (p.book[k] || 0) + game.book[k]; for (const k in game.stats) if (k !== "wave") p.stats[k] = (p.stats[k] || 0) + game.stats[k]; }
function leave() { const me = prof.current(); if (me && !game.banked) { bank(me); checkTrophies(me); prof.save(); } document.exitPointerLock?.(); game.dispose(); game = null; window.__game = null; hud.hidden = true; $("#focus").hidden = true; stopAmbience(); paused = false; pauseAudio(false); }
function endScreen(r) {
  const p = prof.current(), o = last_o, before = PLANETS.map((_, i) => unlocked(p, i)), rk = D.rank(p); let extra = 0, rec = "";
  bank(p);
  if (o.type === "endless" && r.wave > (p.stats.endless || 0)) { p.stats.endless = r.wave; rec = "New personal best!"; } if (o.daily && r.won && p.dailyDone !== day()) { extra = 500; p.dailyDone = day(); p.stats.daily = (p.stats.daily || 0) + 1; }
  if (o.m !== undefined && r.stars > (p.stars[sKey(o.planet, o.m, o.legend)] || 0)) p.stars[sKey(o.planet, o.m, o.legend)] = r.stars;
  if (r.won && o.m !== undefined) { const k = sKey(o.planet, o.m, o.legend); if (!p.best[k] || r.secs < p.best[k]) p.best[k] = r.secs; }
  const sum = r.collected + r.bonus + extra; p.crystals += sum; p.stats.earned = (p.stats.earned || 0) + sum; const up = []; PLANETS.forEach((pl, i) => { if (!before[i] && unlocked(p, i)) up.push(`🪐 <b>New planet: ${pl.name}!</b>`); }); if (D.rank(p) !== rk) up.push(`🎖️ <b>New rank: ${D.rank(p)}</b>`); if (up.length) news(up); checkTrophies(p); prof.save();
  const good = r.won || o.type === "endless", final = r.won && o.planet === 4 && o.type === "hunt"; good ? sfx.win() : sfx.lose(); document.exitPointerLock?.(); const T = D.TYPES[o.type], next = r.won && o.m !== undefined && o.m < 9, locked = r.won && o.type === "hunt" && !o.daily && o.planet < 4 && !unlocked(p, o.planet + 1);
  screen(`<div class="panel"><h2>${o.type === "endless" ? `You survived ${r.wave} wave${r.wave === 1 ? "" : "s"}!` : final ? "You saved all five planets!" : r.won ? "Mission complete!" : "Mission failed"}</h2>${o.type === "endless" ? `<p>${rec}</p>` : `<div class="bigstars">${starRow(r.stars)}</div>`}<p>${r.why || (r.won ? "Great hunting!" : "")}</p>
    ${o.type === "endless" ? "" : `<ul class="goals">${["Complete the mission", o.type === "night" ? "Keep the core above 50%" : "Finish with at least half your health", T.s3].map((t, i) => `<li class="${r.checks[i] ? "ok" : "no"}">${r.checks[i] ? "★" : "☆"} ${t}</li>`).join("")}</ul>`}
    <p>💎 ${r.collected} collected + ${r.bonus} bonus${extra ? ` + ${extra} daily prize` : ""} · ${r.kills} defeated · ${Math.floor(r.secs / 60)}:${String(r.secs % 60).padStart(2, "0")}</p>${locked ? `<p>Earn ★ ${D.GATES[o.planet + 1]} to fly to ${PLANETS[o.planet + 1].name}. You have ★ ${D.stars(p)}.</p>` : ""}
    <div class="row">${next ? `<button id="next">Next mission</button>` : ""}<button id="again" class="${next ? "alt" : ""}">Play again</button><button id="map" class="alt">Missions</button></div></div>`);
  on("#map", () => { leave(); mapScreen(); }); on("#again", () => { leave(); start(o); }); on("#next", () => { leave(); brief({ ...o, m: o.m + 1, type: D.CAMPAIGN[o.m + 1] }); });
}
function pause(v) {
  if (!game || game.state !== "play" || v === paused) return; paused = v; pauseAudio(v); clearInput(); if (!v) { menu.innerHTML = ""; lockMouse(canvas); return; } document.exitPointerLock?.();
  screen(`<div class="panel"><h2>Paused</h2><p>${$("#goal").textContent}</p>${HELP}<div class="row sticky"><button id="res">Resume</button><button id="re" class="alt">Restart</button><button id="quit" class="alt">Leave mission</button></div></div>`, "wide"); on("#res", () => pause(false)); on("#re", () => { leave(); start(last_o); }); on("#quit", () => { leave(); mapScreen(); });
}
addEventListener("keydown", (e) => { if ((e.code === "KeyP" || e.code === "Escape" || e.key === "h" || e.key === "H") && !e.repeat) pause(!paused); });
document.addEventListener("pointerlockchange", () => { if (!document.pointerLockElement && game && game.state === "play" && !window.__noPause) pause(true); });
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(true); });

let last = performance.now(), slow = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame); if (game && !window.__manual) keyHelp(); const real = (now - last) / 1000, dt = Math.min(0.05, real); last = now; let scene, camera;
  if (game) {
    if (!paused && game.state !== "over" && !window.__manual) { game.input = readInput(); game.update(dt); if (!game) return; } if (window.__manual && !window.__draw) return; ({ scene, camera } = game);
    // lower the picture size a little if the computer struggles
    if (!paused) { frames++; if (real > 1 / 42) slow++; if (frames > 120) { if (slow > 60 && quality > 0.7) { quality = Math.max(0.7, quality - 0.2); resize(); } frames = slow = 0; } }
  } else if (stage) { if (window.__manual && !window.__draw) return; stage.update(dt); ({ scene, camera } = stage); }
  if (scene) draw(scene, camera, now);
}
// tell the player what to do if keys can't reach the game, or if they haven't worked out how to walk yet
function keyHelp() {
  const playing = game.state === "play" && !paused, away = playing && !document.hasFocus(); $("#focus").hidden = !away; if (away) return;
  const p = game.player; if (p.speed > 1) game.walked = true; $("#walk").hidden = !(playing && !game.walked && game.t > 2.5);
}
canvas.tabIndex = 0; $("#focus").addEventListener("click", () => { window.focus(); canvas.focus(); clearInput(); });
function draw(scene, camera, now) {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); const nv = game?.goggles ? 1 : 0;
  nvPass.uniforms.on.value = nv; nvPass.uniforms.time.value = (now / 1000) % 100; nvPass.uniforms.gain.value = game ? (3.4 - game.night * -1.2 + game.gear.goggles * 0.5) * (1.6 - game.night * -0.0) * (0.35 + game.night * 0.65) : 3;
  bloom.strength = nv ? 0.2 : 0.22 + (game ? game.night : 0.3) * 0.3;
  if (game) for (const e of game.enemies) { if (e.kind === "nest") continue; const m = nv && game.gear.goggles >= 1 ? 0.35 : 0, f = e.flashT > 0 ? 0.55 : 0, i = e.frozen ? 0.5 : e.ice * 0.25; e.rig.mat.emissive.setRGB(m * 0.6 + f, m + f + i * 0.6, m * 0.6 + f + i); }
  renderPass.scene = scene; renderPass.camera = camera; composer.render();
}
window.__app = { info: () => { renderer.info.autoReset = false; renderer.info.reset(); window.__app.render(); const r = renderer.info.render; return [r.calls, r.triangles]; }, start: (o) => { if (game) leave(); start(o); }, render: () => { const s = game || stage; if (!game) stage.update(0.03); draw(s.scene, s.camera, performance.now()); }, mapScreen, bookScreen, prof, D, get stage() { return stage; }, get game() { return game; } };
