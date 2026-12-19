// App: screens (title, players, menu, garage, race setup, settings), the render loop and the race.
import * as THREE from "three";
import { CARS, RIM_COLORS, ratings, carById } from "./data/cars.js";
import * as profiles from "./profiles.js";
import { Showroom } from "./garage.js";
import { Race } from "./race.js";
import { RaceUI, esc } from "./ui.js";
import { TRACKS } from "./track.js";
import { TIMES, WEATHER } from "./env.js";
import { preloadCars } from "./cars3d.js";
import { clearPressed, wasPressed } from "./input.js";
import * as audio from "./audio.js";
import * as career from "./data/career.js";
import * as AV from "./avatar.js";
const avOf = (p, size = 100) => AV.avatarSVG(p.look, p.wear, size);
const { REGIONS, TIERS, EVENTS, MODES, UPGRADES } = career;

const $ = (id) => document.getElementById(id);
const canvas = $("view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

function applyQuality() {
  const q = profiles.db.settings.quality;
  renderer.setPixelRatio(Math.min(devicePixelRatio, q === "high" ? 1.5 : q === "medium" ? 1.2 : 1));
  renderer.shadowMap.enabled = q !== "low";
  renderer.setSize(innerWidth, innerHeight, false);
}
applyQuality();

const showroom = new Showroom(renderer);

// sound: saved volumes, a speaker button and the M key
const st0 = profiles.db.settings;
audio.setVolume(st0.volume);
audio.setMusicVolume(st0.music);
audio.setMuted(st0.muted);
audio.playMusic("menu");
function drawSnd() { const m = audio.isMuted(); $("snd").textContent = m ? "🔇" : "🔊"; $("snd").classList.toggle("off", m); }
function toggleSound() { profiles.db.settings.muted = audio.toggleMute(); profiles.saveSettings(); drawSnd(); }
$("snd").onclick = (e) => { e.currentTarget.blur(); toggleSound(); };
drawSnd();
let race = null;
let screen = "title";
const setup = { track: "gp", time: "day", weather: "clear", difficulty: "medium", laps: 3 };

function show(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.add("hidden"));
  if (id) $("s-" + id).classList.remove("hidden");
  screen = id;
  showroom.active = id === "garage";
  clearPressed();
}

const ui = new RaceUI({
  onResults(d) {
    return profiles.recordRace({
      pos: d.pos, coins: d.coins, score: d.score, best: d.best, drift: d.drift, track: d.track, car: d.car,
      difficulty: d.difficulty, laps: d.laps, time: d.time, weather: d.weather, raceTime: d.raceTime, testDrive: d.testDrive,
      mode: d.mode, event: d.event, solo: d.solo, field: d.field, bossGap: d.bossGap, coinsGot: d.coinsGot,
      wallHits: d.wallHits, worstPos: d.worstPos, airMax: d.airMax, airCount: d.airCount,
    });
  },
});

// ------------------------------------------------------------------------------------------ title
$("btn-start").onclick = () => { audio.initAudio(); audio.click(); goPlayers(); };

// ---------------------------------------------------------------------------------------- players
let np = { avatar: profiles.AVATARS[0], color: profiles.COLORS[0], look: AV.defaultLook("new" + Date.now()) };
/** face and hair choices, shared by "new racer" and the locker's Look tab. look is changed in place. */
function lookPicker(look, els, onChange) {
  const draw = () => {
    if (els.presets) {
      els.presets.innerHTML = AV.PRESETS.map((L) => `<button class="preset ${AV.PRESETS.indexOf(L) === look._preset ? "sel" : ""}">${AV.avatarSVG(L, AV.defaultWear(), 64)}</button>`).join("");
      [...els.presets.children].forEach((b, i) => (b.onclick = () => { Object.assign(look, AV.PRESETS[i]); look._preset = i; audio.click(); draw(); onChange(); }));
    }
    els.face.innerHTML = AV.FACES.map(([id, n]) => `<button class="chip txt big-chip ${id === look.face ? "sel" : ""}">${id === "m" ? "👦" : "👧"} ${n}</button>`).join("");
    els.skin.innerHTML = AV.SKINS.map((c, i) => `<button class="swatch ${i === look.skin ? "sel" : ""}" style="background:${c}"></button>`).join("");
    els.hair.innerHTML = AV.HAIR_STYLES.map(([id, n]) => `<button class="chip txt ${id === look.hair ? "sel" : ""}">${n}</button>`).join("");
    els.hcol.innerHTML = AV.HAIR_COLORS.map((c, i) => `<button class="swatch ${i === look.hairColor ? "sel" : ""}" style="background:${c}"></button>`).join("");
    els.eyes.innerHTML = AV.EYE_COLORS.map((c, i) => `<button class="swatch ${i === look.eyes ? "sel" : ""}" style="background:${c}"></button>`).join("");
    const on = (el, f) => [...el.children].forEach((b, i) => (b.onclick = () => { f(i); delete look._preset; audio.click(); draw(); onChange(); }));
    on(els.face, (i) => (look.face = AV.FACES[i][0]));
    on(els.skin, (i) => (look.skin = i)); on(els.hair, (i) => (look.hair = AV.HAIR_STYLES[i][0]));
    on(els.hcol, (i) => (look.hairColor = i)); on(els.eyes, (i) => (look.eyes = i));
  };
  draw();
}
function goPlayers() {
  show("players");
  const list = $("player-list");
  list.innerHTML = "";
  for (const p of profiles.players()) {
    const d = document.createElement("div");
    d.className = "pcard";
    d.innerHTML = `<button class="del" title="Remove">✕</button><div class="av">${avOf(p, 100)}</div><div class="nm">${esc(p.name)}</div><div class="cn">🪙 ${p.coins}</div>`;
    d.onclick = (e) => {
      if (e.target.classList.contains("del")) {
        // two taps to remove: the first asks, the second removes (pop-up dialogs are not used)
        if (e.target.dataset.sure) { profiles.deletePlayer(p.id); goPlayers(); }
        else { e.target.dataset.sure = "1"; e.target.textContent = "Remove? tap again"; setTimeout(() => { e.target.textContent = "✕"; delete e.target.dataset.sure; }, 3000); }
        return;
      }
      audio.click(); profiles.selectPlayer(p.id); goMenu();
    };
    list.appendChild(d);
  }
  const add = document.createElement("div");
  add.className = "pcard new";
  add.innerHTML = `<div class="av">＋</div><div class="nm">New racer</div><div class="cn">&nbsp;</div>`;
  add.onclick = openNewPlayer;
  list.appendChild(add);
  if (!profiles.players().length) openNewPlayer();
}

function openNewPlayer() {
  $("new-player").classList.remove("hidden");
  $("np-name").value = "";
  const co = $("np-colors");
  np.look = { ...AV.PRESETS[0], _preset: 0 };
  const prev = () => ($("np-prev").innerHTML = AV.avatarSVG(np.look, AV.defaultWear(), 150));
  lookPicker(np.look, { presets: $("np-presets"), face: $("np-face"), skin: $("np-skin"), hair: $("np-hair"), hcol: $("np-hcol"), eyes: $("np-eyes") }, prev);
  prev();
  co.innerHTML = profiles.COLORS.map((c) => `<button class="swatch ${c === np.color ? "sel" : ""}" style="background:${c}"></button>`).join("");
  [...co.children].forEach((b, i) => (b.onclick = () => { np.color = profiles.COLORS[i]; [...co.children].forEach((x) => x.classList.remove("sel")); b.classList.add("sel"); }));
  setTimeout(() => $("np-name").focus(), 50);
}
$("np-cancel").onclick = () => { $("new-player").classList.add("hidden"); };
$("np-ok").onclick = () => {
  const name = $("np-name").value.trim();
  if (!name) { $("np-name").focus(); return; }
  const { _preset, ...lk } = np.look;
  profiles.createPlayer(name, np.avatar, np.color, lk);
  $("new-player").classList.add("hidden");
  audio.chime();
  goMenu();
  openHowto();
};
$("np-name").addEventListener("keydown", (e) => { if (e.key === "Enter") $("np-ok").click(); });

// ------------------------------------------------------------------------------------------- menu
function topbar() {
  const p = profiles.current();
  $("menu-who").innerHTML = `<div class="av">${avOf(p, 44)}</div>${esc(p.name)}`;
  for (const id of ["menu-coins", "g-coins", "r-coins", "t-coins", "reg-coins", "lk-coins"]) $(id).textContent = `🪙 ${p.coins.toLocaleString()}`;
}
function goMenu() {
  const p = profiles.current();
  if (!p) return goPlayers();
  show("menu");
  topbar();
  const car = carById(p.car);
  $("menu-stats").innerHTML = `Driving <b>${car.name}</b> · ⭐ ${career.totalStars(p)} tour stars · 🏅 ${p.stars} points · 🏆 ${p.wins} wins · High score ${p.bestScore.toLocaleString()}`;
  $("tour-stars").textContent = `⭐ ${career.totalStars(p)} / ${career.MAX_STARS}`;
  $("trophy-count").textContent = `${Object.keys(p.trophies).length}/${career.TROPHIES.length}`;
  const dEv = career.dailyEvent();
  $("daily-tag").textContent = p.daily.date === dEv.date ? "✓ done today" : `${MODES[dEv.mode].icon} +${career.DAILY_REWARD} 🪙`;
}
$("btn-tour").onclick = () => { audio.click(); goTour(); };
$("btn-daily").onclick = () => { audio.click(); openBrief(career.dailyEvent()); };
$("btn-trophies").onclick = () => { audio.click(); goTrophies(); };
$("btn-locker").onclick = () => { audio.click(); goLocker(); };

// ---------------------------------------------------------------------------------- driver locker
let lkTab = "outfit", lkTry = null, lkSel = null;
function goLocker() {
  const p = profiles.current();
  show("locker");
  topbar();
  lkTry = { ...p.wear };
  lkSel = null;
  drawLocker();
}
function drawLocker() {
  const p = profiles.current();
  $("lk-prev").innerHTML = AV.avatarSVG(p.look, lkTry, 260);
  const tabs = [["look", "Look"], ...AV.SLOTS];
  $("lk-tabs").innerHTML = tabs.map(([id, n]) => `<button class="${id === lkTab ? "sel" : ""}">${n}</button>`).join("");
  [...$("lk-tabs").children].forEach((b, i) => (b.onclick = () => { audio.click(); lkTab = tabs[i][0]; lkSel = null; lkTry = { ...p.wear }; drawLocker(); }));
  const grid = $("lk-grid");
  const act = $("lk-act"), take = $("lk-take"), info = $("lk-item");
  take.classList.add("hidden");
  if (lkTab === "look") {
    grid.className = "lk-look";
    grid.innerHTML = `<div class="label">Pick a driver</div><div id="lk-presets" class="presets"></div><div class="label">Or change any part</div><div class="label">Face</div><div id="lk-face" class="chips"></div><div class="label">Skin</div><div id="lk-skin" class="chips"></div><div class="label">Hair</div><div id="lk-hair" class="chips"></div>
      <div class="label">Hair colour</div><div id="lk-hcol" class="chips"></div><div class="label">Eyes</div><div id="lk-eyes" class="chips"></div>`;
    lookPicker(p.look, { presets: $("lk-presets"), face: $("lk-face"), skin: $("lk-skin"), hair: $("lk-hair"), hcol: $("lk-hcol"), eyes: $("lk-eyes") }, () => { profiles.update(() => {}); $("lk-prev").innerHTML = AV.avatarSVG(p.look, lkTry, 260); });
    info.innerHTML = `Your look<small>Face and hair are free to change</small>`;
    act.classList.add("hidden");
    return;
  }
  grid.className = "lk-grid";
  act.classList.remove("hidden");
  const items = AV.GEAR.filter((g) => g.slot === lkTab);
  grid.innerHTML = items.map((g) => {
    const own = p.gear.includes(g.id), wearing = p.wear[g.slot] === g.id;
    return `<button class="lk-cell ${lkSel === g.id ? "sel" : ""}">${AV.avatarSVG(p.look, { ...p.wear, [g.slot]: g.id }, 96)}<div class="n">${g.name}</div>
      <div class="pr ${own ? "own" : ""}">${wearing ? "✓ Wearing" : own ? "Owned" : g.price === 0 ? "Free" : `🪙 ${g.price.toLocaleString()}`}</div></button>`;
  }).join("");
  [...grid.children].forEach((b, i) => (b.onclick = () => { audio.click(); lkSel = items[i].id; lkTry = { ...p.wear, [lkTab]: lkSel }; drawLocker(); }));
  const g = AV.gearById(lkSel || p.wear[lkTab]);
  const optional = lkTab !== "outfit" && lkTab !== "bg";
  if (!g) { info.innerHTML = `Nothing on<small>Pick something to try it on</small>`; act.classList.add("hidden"); return; }
  const own = p.gear.includes(g.id), wearing = p.wear[g.slot] === g.id;
  info.innerHTML = `${g.name}<small>${wearing ? "You're wearing this" : own ? "You own this" : `Costs 🪙 ${g.price.toLocaleString()} · you have ${p.coins.toLocaleString()}`}</small>`;
  if (wearing) { act.textContent = "✓ Wearing"; act.disabled = true; if (optional) take.classList.remove("hidden"); }
  else if (own) { act.textContent = "Wear it"; act.disabled = false; }
  else { act.disabled = p.coins < g.price; act.textContent = p.coins < g.price ? `Need ${(g.price - p.coins).toLocaleString()} more 🪙` : `Buy for ${g.price.toLocaleString()} 🪙`; }
  act.onclick = () => {
    if (!own) { if (p.coins < g.price) return; profiles.update((pp) => { pp.coins -= g.price; pp.gear.push(g.id); }); audio.chime(); trophyToast(profiles.checkTrophies()); }
    profiles.update((pp) => (pp.wear[g.slot] = g.id));
    lkTry = { ...p.wear };
    topbar(); drawLocker();
  };
  take.onclick = () => { audio.click(); profiles.update((pp) => (pp.wear[lkTab] = null)); lkTry = { ...p.wear }; lkSel = null; drawLocker(); };
}
$("lk-back").onclick = () => { audio.click(); goMenu(); };

// ------------------------------------------------------------------------------------- world tour
const TIME_ICON = { day: "☀️ Day", sunset: "🌅 Sunset", night: "🌙 Night" };
const WEATHER_ICON = { clear: "Clear", rain: "🌧️ Rain", typhoon: "🌪️ Typhoon" };
const stars3 = (n) => `<span class="st">${[0, 1, 2].map((k) => (k < n ? "★" : "☆")).join("")}</span>`;
let curRegion = "gp", curTier = 0;
function goTour() {
  const p = profiles.current();
  show("tour");
  topbar();
  const tot = career.totalStars(p);
  $("tour-total").textContent = `· ⭐ ${tot} / ${career.MAX_STARS}`;
  $("tour-regions").innerHTML = REGIONS.map((R) => {
    const open = career.regionOpen(p, R);
    const got = career.regionStars(p, R.id);
    return `<button class="rcard ${open ? "" : "locked"}" style="background:${TRACK_ART[R.track]}">
      <div class="rf">${R.flag}</div><div class="rn">${R.name}</div><div class="rb">${R.blurb}</div>
      <div class="rs">${open ? `⭐ ${got} / 54` : `🔒 Needs ${R.need} ⭐ (you have ${tot})`}</div>
      <div class="rt">${TIERS.map((T, i) => `<span class="${open && career.tierOpen(p, R.id, i) ? "on" : ""}">${T.name.split(" ")[0]} ${career.regionStars(p, R.id, T.id)}/18</span>`).join("")}</div></button>`;
  }).join("");
  [...$("tour-regions").children].forEach((b, i) => (b.onclick = () => {
    const R = REGIONS[i];
    if (!career.regionOpen(p, R)) { audio.beep(200, 0.2, 0.2); return; }
    audio.click(); curRegion = R.id;
    curTier = [2, 1, 0].find((t) => career.tierOpen(p, R.id, t));
    goRegion();
  }));
}
function goRegion() {
  const p = profiles.current();
  const R = REGIONS.find((r) => r.id === curRegion);
  show("region");
  topbar();
  $("reg-title").textContent = `${R.flag} ${R.name} · ⭐ ${career.regionStars(p, R.id)} / 54`;
  $("reg-tiers").innerHTML = TIERS.map((T, i) => {
    const open = career.tierOpen(p, R.id, i);
    return `<button class="${i === curTier ? "sel" : ""} ${open ? "" : "locked"}">${open ? "" : "🔒 "}${T.name} · ${career.regionStars(p, R.id, T.id)}/18</button>`;
  }).join("");
  [...$("reg-tiers").children].forEach((b, i) => (b.onclick = () => {
    if (!career.tierOpen(p, R.id, i)) { audio.beep(200, 0.2, 0.2); $("reg-help").innerHTML = `🔒 Get <b>${TIERS[i].need} stars</b> in the ${TIERS[i - 1].name} to open the ${TIERS[i].name}.`; return; }
    audio.click(); curTier = i; goRegion();
  }));
  const T = TIERS[curTier];
  const evs = EVENTS.filter((e) => e.region === R.id && e.tier === T.id);
  $("reg-events").innerHTML = evs.map((e) => {
    const st = p.tour[e.id]?.stars || 0;
    return `<button class="ecard m-${e.mode}"><div class="en">${e.n}</div><div class="ei">${MODES[e.mode].icon}</div>
      <div class="et">${esc(e.name)}</div><div class="em">${MODES[e.mode].name}</div>
      <div class="ec">${TIME_ICON[e.time]} · ${WEATHER_ICON[e.weather]}${e.mode === "elim" ? "" : ` · ${e.laps} laps`}</div>${stars3(st)}</button>`;
  }).join("");
  [...$("reg-events").children].forEach((b, i) => (b.onclick = () => { audio.click(); openBrief(evs[i]); }));
  $("reg-help").innerHTML = `${T.name}: rivals are <b>${T.diff}</b> · coins ×${T.mult}. Click an event to see what you need for each star ⭐. Replay any event to get more stars.`;
}
$("tour-back").onclick = () => { audio.click(); goMenu(); };
$("reg-back").onclick = () => { audio.click(); goTour(); };

let briefEv = null;
function openBrief(ev) {
  briefEv = ev;
  const p = profiles.current();
  const R = REGIONS.find((r) => r.id === ev.region);
  const tr = TRACKS.find((t) => t.id === ev.track);
  $("b-icon").textContent = ev.boss ? ev.boss.avatar : MODES[ev.mode].icon;
  $("b-where").textContent = ev.daily ? `Daily challenge · ${ev.date}` : `${R.flag} ${R.name} · ${TIERS[ev.tierIdx].name} · Event ${ev.n}`;
  $("b-name").textContent = ev.name;
  $("b-how").innerHTML = MODES[ev.mode].how + (ev.daily ? ` <b>Get at least 1 star to earn the ${career.DAILY_REWARD} 🪙 daily bonus.</b>` + (p.daily.date === ev.date ? " (You already did today's — you can still play for fun.)" : "") : "");
  const have = ev.daily ? 0 : p.tour[ev.id]?.stars || 0;
  $("b-goals").innerHTML = career.goalText(ev).map((g, k) => `<div class="${k < have ? "ok" : ""}">${k < have ? "★" : "☆"} ${g}</div>`).join("");
  $("b-cond").innerHTML = `<div>🏁 ${tr.name}</div><div>${TIME_ICON[ev.time]} · ${WEATHER_ICON[ev.weather]}</div><div>${ev.mode === "elim" ? "Until one car is left" : `${ev.laps} laps`}</div>`;
  $("b-rivals").innerHTML = ev.rivals.length
    ? `<div>${ev.boss ? `👑 ${esc(ev.boss.name)} in a ${carById(ev.boss.car).name}` : `Rivals (${ev.difficulty}): ${[...new Set(ev.rivals.map((r) => carById(r.car).name))].join(", ")}`}</div>`
    : `<div>No rivals — just you</div>`;
  drawBriefCar();
  $("brief").classList.remove("hidden");
}
function drawBriefCar() {
  const p = profiles.current();
  const c = career.tuned(carById(p.car), p.upgrades[p.car]);
  $("b-car").innerHTML = `${c.name}${c.upgraded ? ` <span class="upg">+${c.upgraded}</span>` : ""}<small>${c.klass} · ${c.specs.powerHp} hp · ${c.specs.topKmh} km/h</small>`;
}
function briefCarStep(d) {
  const p = profiles.current();
  const owned = CARS.filter((c) => p.unlocked.includes(c.id));
  const i = owned.findIndex((c) => c.id === p.car);
  profiles.update((pp) => (pp.car = owned[(i + d + owned.length) % owned.length].id));
  audio.click(); drawBriefCar();
}
$("b-carprev").onclick = () => briefCarStep(-1);
$("b-carnext").onclick = () => briefCarStep(1);
$("b-cancel").onclick = () => { audio.click(); $("brief").classList.add("hidden"); };
$("b-garage").onclick = () => { audio.click(); $("brief").classList.add("hidden"); gSel = profiles.current().car; goGarage(); };
$("b-go").onclick = () => { audio.click(); $("brief").classList.add("hidden"); startRace(null, briefEv); };

function goTrophies() {
  const p = profiles.current();
  show("trophies");
  $("tro-count").textContent = `· ${Object.keys(p.trophies).length} / ${career.TROPHIES.length}`;
  $("tro-grid").innerHTML = career.TROPHIES.map((t) => {
    const got = p.trophies[t.id];
    return `<div class="tcell ${got ? "got" : ""}"><div class="ti">${t.icon}</div><div class="tn">${esc(t.name)}</div><div class="td">${esc(t.desc)}</div><div class="tc">${got ? "✓ " + new Date(got).toLocaleDateString([], { day: "numeric", month: "short" }) : `🪙 ${t.coins}`}</div></div>`;
  }).join("");
}
$("tro-back").onclick = () => { audio.click(); goMenu(); };
function trophyToast(list) {
  if (!list.length) return;
  audio.fanfare();
  const el = $("trophy-pop");
  el.innerHTML = list.map((t) => `<div>${t.icon} Trophy: <b>${esc(t.name)}</b> +${t.coins} 🪙</div>`).join("");
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 3500);
}
$("btn-race").onclick = () => { audio.click(); goSetup(); };
$("btn-garage").onclick = () => { audio.click(); goGarage(); };
$("btn-switch").onclick = () => { audio.click(); goPlayers(); };
$("btn-records").onclick = () => { audio.click(); goRecords(); };
$("btn-howto").onclick = () => { audio.click(); openHowto(); };
$("btn-settings").onclick = () => { audio.click(); goSettings(); };

// ----------------------------------------------------------------------------------------- garage
let gSel = null;
function goGarage() {
  show("garage");
  topbar();
  const p = profiles.current();
  gSel = gSel && CARS.find((c) => c.id === gSel) ? gSel : p.car;
  renderGarage();
}

function renderGarage() {
  const p = profiles.current();
  const car = carById(gSel);
  const owned = p.unlocked.includes(car.id);
  const cfg = profiles.configFor(p, car);
  $("g-list").innerHTML = CARS.map((c) => {
    const own = p.unlocked.includes(c.id);
    const st = p.car === c.id ? `<div class="cp drive">★ Your car</div>` : own ? `<div class="cp own">Owned</div>` : `<div class="cp lock">🔒 ${c.price.toLocaleString()} coins</div>`;
    return `<button class="ccard ${c.id === gSel ? "sel" : ""}" data-id="${c.id}"><div class="cn">${c.name}</div><div class="ck">${c.klass} · ${c.specs.powerHp} hp</div>${st}</button>`;
  }).join("");
  [...$("g-list").children].forEach((b) => (b.onclick = () => { audio.click(); gSel = b.dataset.id; renderGarage(); }));
  const tc = owned ? career.tuned(car, p.upgrades[car.id]) : car;
  const r = ratings(tc), s = tc.specs;
  const bars = [["Top speed", r.speed], ["Acceleration", r.acceleration], ["Handling", r.handling], ["Braking", r.braking], ["Nitro", r.nitro]];
  $("g-spec").innerHTML = `<div class="klass">${car.klass}</div><h3>${car.name}</h3><p>${car.tagline}</p>
    ${bars.map(([n, v]) => `<div class="bar"><span>${n}</span><div class="tr"><div class="fi" style="width:${Math.round(Math.min(1, v) * 100)}%"></div></div></div>`).join("")}
    ${owned ? `<div class="upgrades"><div class="label">Upgrades</div>${UPGRADES.map((g) => {
      const lv = (p.upgrades[car.id] || {})[g.id] || 0, cost = career.upgradeCost(car, lv);
      return `<div class="upg-row" title="${g.what}"><span class="un">${g.icon} ${g.name}</span><span class="pips">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= lv ? "on" : ""}"></i>`).join("")}</span>
        ${cost === null ? `<span class="umax">MAX</span>` : `<button class="ghost sm ubuy" data-g="${g.id}" ${p.coins < cost ? "disabled" : ""}>+ ${cost.toLocaleString()} 🪙</button>`}</div>`;
    }).join("")}<div class="uhelp">Engine: speed · Tyres: grip · Nitro: boost · Brakes: stopping</div></div>` : ""}
    <table class="specs">
      <tr><td>Engine</td><td>${s.engine}</td></tr>
      <tr><td>Power</td><td>${s.powerHp} hp</td></tr>
      <tr><td>Top speed</td><td>${s.topKmh} km/h</td></tr>
      <tr><td>0–100 km/h</td><td>${s.zeroTo100.toFixed(1)} s</td></tr>
      <tr><td>Weight</td><td>${s.weightKg.toLocaleString()} kg</td></tr>
      <tr><td>Drive</td><td>${s.drive}</td></tr>
      <tr><td>Gearbox</td><td>${s.gearbox}</td></tr>
      <tr><td>Tyres</td><td>${s.tyres}</td></tr>
      <tr><td>Length × width</td><td>${car.dims.length.toFixed(2)} × ${car.dims.width.toFixed(2)} m</td></tr>
    </table>`;
  $("g-spec").querySelectorAll(".ubuy").forEach((b) => (b.onclick = () => {
    const gid = b.dataset.g;
    profiles.update((pp) => {
      const u = (pp.upgrades[car.id] = pp.upgrades[car.id] || {});
      const cost = career.upgradeCost(car, u[gid] || 0);
      if (cost === null || pp.coins < cost) return;
      pp.coins -= cost; u[gid] = (u[gid] || 0) + 1;
    });
    audio.chime(); topbar(); renderGarage(); trophyToast(profiles.checkTrophies()); topbar();
  }));
  $("g-paints").innerHTML = car.paints.map((c) => `<button class="swatch ${c === cfg.paint ? "sel" : ""}" style="background:${c}"></button>`).join("");
  [...$("g-paints").children].forEach((b, i) => (b.onclick = () => {
    audio.click();
    showroom.setPaint(car.paints[i]);
    if (owned) profiles.update((pp) => { pp.configs[car.id] = { ...profiles.configFor(pp, car), paint: car.paints[i] }; });
    [...$("g-paints").children].forEach((x) => x.classList.remove("sel")); b.classList.add("sel");
  }));
  $("g-rims").innerHTML = RIM_COLORS.map((c) => `<button class="swatch ${c === cfg.rimColor ? "sel" : ""}" style="background:${c}"></button>`).join("");
  [...$("g-rims").children].forEach((b, i) => (b.onclick = () => {
    audio.click();
    showroom.setRim(RIM_COLORS[i]);
    if (owned) profiles.update((pp) => { pp.configs[car.id] = { ...profiles.configFor(pp, car), rimColor: RIM_COLORS[i] }; });
    [...$("g-rims").children].forEach((x) => x.classList.remove("sel")); b.classList.add("sel");
  }));
  const i = CARS.indexOf(car);
  $("g-count").textContent = `CAR ${i + 1} OF ${CARS.length}`;
  const test = $("g-test");
  if (owned) { test.textContent = "🏁 Race with it"; test.onclick = () => { if (p.car !== car.id) profiles.update((pp) => (pp.car = car.id)); audio.click(); goSetup(); }; }
  else { test.textContent = "🔑 Test drive"; test.onclick = () => { audio.click(); startRace(car.id); }; }
  const act = $("g-action");
  if (p.car === car.id) { act.textContent = "✓ Your car"; act.disabled = true; }
  else if (owned) { act.textContent = "Choose this car"; act.disabled = false; }
  else { act.textContent = `Buy for ${car.price.toLocaleString()} 🪙`; act.disabled = p.coins < car.price; if (p.coins < car.price) act.textContent = `Need ${(car.price - p.coins).toLocaleString()} more 🪙`; }
  act.onclick = () => {
    if (owned) { profiles.update((pp) => (pp.car = car.id)); audio.chime(); }
    else if (p.coins >= car.price) { profiles.update((pp) => { pp.coins -= car.price; pp.unlocked.push(car.id); pp.car = car.id; }); audio.chime(); trophyToast(profiles.checkTrophies()); }
    topbar();
    renderGarage();
  };
  showroom.setLocked(!owned);
  if (showroom.carData !== car) showroom.show(car, cfg);
}
$("g-back").onclick = () => { audio.click(); goMenu(); };
function garageStep(d) { const i = CARS.findIndex((c) => c.id === gSel); gSel = CARS[(i + d + CARS.length) % CARS.length].id; audio.click(); renderGarage(); }
$("g-prev").onclick = () => garageStep(-1);
$("g-next").onclick = () => garageStep(1);

// ------------------------------------------------------------------------------------------ setup
function seg(id, items, key, fmtFn = (v) => v) {
  const el = $(id);
  el.innerHTML = items.map(([v, label]) => `<button class="${setup[key] === v ? "sel" : ""}">${label}</button>`).join("");
  [...el.children].forEach((b, i) => (b.onclick = () => { audio.click(); setup[key] = items[i][0]; seg(id, items, key, fmtFn); }));
}
const TRACK_ART = {
  gp: "linear-gradient(160deg, rgba(0,0,0,0) 40%, rgba(0,0,0,.7)), linear-gradient(120deg, #2e7d32, #66bb6a 45%, #455a64 46%, #455a64 54%, #81c784 55%)",
  city: "linear-gradient(160deg, rgba(0,0,0,0) 40%, rgba(0,0,0,.7)), linear-gradient(180deg, #1a1446, #6a1b9a 60%, #ff4081)",
  desert: "linear-gradient(160deg, rgba(0,0,0,0) 40%, rgba(0,0,0,.7)), linear-gradient(180deg, #ffb74d, #e65100 60%, #8d6e63)",
  coast: "linear-gradient(160deg, rgba(0,0,0,0) 40%, rgba(0,0,0,.7)), linear-gradient(180deg, #4fc3f7, #0288d1 55%, #ffe082 56%)",
  volcano: "linear-gradient(160deg, rgba(0,0,0,0) 40%, rgba(0,0,0,.7)), radial-gradient(circle at 50% 30%, #ffb703 0, #ff4800 12%, transparent 30%), linear-gradient(180deg, #1a0500, #7a1500 55%, #2b2624 56%)",
};
function goSetup() {
  show("setup");
  topbar();
  $("r-tracks").innerHTML = TRACKS.map((t) => `<button class="tcard ${setup.track === t.id ? "sel" : ""}" style="background:${TRACK_ART[t.id]}">
    <div class="tn">${t.name}</div><div class="td">${t.desc}</div></button>`).join("");
  [...$("r-tracks").children].forEach((b, i) => (b.onclick = () => { audio.click(); setup.track = TRACKS[i].id; goSetup(); }));
  seg("r-time", Object.entries(TIMES).map(([k, v]) => [k, v.label]), "time");
  seg("r-weather", Object.entries(WEATHER).map(([k, v]) => [k, v.label]), "weather");
  seg("r-diff", [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]], "difficulty");
  seg("r-laps", [[2, "2"], [3, "3"], [5, "5"]], "laps");
  drawSetupCar();
}
function drawSetupCar() {
  const p = profiles.current();
  const c = carById(p.car);
  $("r-car").innerHTML = `${c.name}<small>${c.klass} · ${c.specs.powerHp} hp · ${c.specs.topKmh} km/h</small>`;
}
function setupCarStep(d) {
  const p = profiles.current();
  const owned = CARS.filter((c) => p.unlocked.includes(c.id));
  const i = owned.findIndex((c) => c.id === p.car);
  profiles.update((pp) => (pp.car = owned[(i + d + owned.length) % owned.length].id));
  audio.click();
  drawSetupCar();
}
$("r-carprev").onclick = () => setupCarStep(-1);
$("r-carnext").onclick = () => setupCarStep(1);
$("r-back").onclick = () => { audio.click(); goMenu(); };
$("r-go").onclick = () => { audio.click(); startRace(); };

// ---------------------------------------------------------------------------------------- settings
function goSettings() {
  show("settings");
  const st = profiles.db.settings;
  const q = $("set-quality");
  const items = [["low", "Fast"], ["medium", "Balanced"], ["high", "Beautiful"]];
  const draw = () => {
    q.innerHTML = items.map(([v, l]) => `<button class="${st.quality === v ? "sel" : ""}">${l}</button>`).join("");
    [...q.children].forEach((b, i) => (b.onclick = () => { st.quality = items[i][0]; profiles.saveSettings(); applyQuality(); draw(); }));
  };
  draw();
  $("set-volume").value = st.volume;
  $("set-volume").oninput = (e) => { st.volume = +e.target.value; audio.setVolume(st.volume); profiles.saveSettings(); };
  $("set-music").value = st.music;
  $("set-music").oninput = (e) => { st.music = +e.target.value; audio.setMusicVolume(st.music); profiles.saveSettings(); };
}
$("set-done").onclick = () => { audio.click(); profiles.current() ? goMenu() : goPlayers(); };
const inFrame = (() => { try { return window.top !== window.self; } catch (e) { return true; } })();
$("set-export").onclick = () => {
  if (inFrame) { $("set-msg").textContent = "Backups can't be saved from this web link. Open the game file RacingStars.html on the laptop to save one."; return; }
  try {
    const blob = new Blob([profiles.exportJSON()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `RacingStars-backup-${new Date().toLocaleDateString("en-CA")}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    $("set-msg").textContent = "Backup saved to your Downloads folder.";
  } catch (e) { $("set-msg").textContent = "This window can't save files. Open the game file (RacingStars.html) to make a backup."; }
};
$("set-import").onclick = () => $("set-file").click();
$("set-file").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try { profiles.importJSON(await f.text()); $("set-msg").textContent = `Loaded ${profiles.players().length} racer(s) from the backup.`; audio.chime(); }
  catch (err) { $("set-msg").textContent = "That file isn't a Racing Stars backup."; }
  e.target.value = "";
};

// -------------------------------------------------------------------------------------------- race
const TIPS = ["Tip: tap Space in a corner to drift — drifting refills your nitro!", "Tip: save nitro for the long straight.",
  "Tip: brake before the corner, not in it.", "Tip: press C to change the camera.", "Tip: lost? Press R to get back on the track."];
let lastEv = null;
async function startRace(testCar = null, ev = null) {
  show("loading");
  $("load-tip").textContent = TIPS[Math.floor(Math.random() * TIPS.length)];
  audio.initAudio();
  if (race) { race.dispose(); race = null; }
  await new Promise((r) => setTimeout(r, 30));
  const p = profiles.current();
  const base = carById(testCar || p.car);
  const car = testCar ? base : career.tuned(base, p.upgrades[base.id]);
  lastTest = testCar; lastEv = ev;
  const o = ev
    ? { time: ev.time, weather: ev.weather, difficulty: ev.difficulty, laps: ev.laps, track: ev.track, mode: ev.mode, rivals: ev.rivals, coinCount: ev.coinCount, event: ev }
    : { time: setup.time, weather: setup.weather, difficulty: setup.difficulty, laps: setup.laps, track: setup.track };
  race = new Race(renderer, ui, {
    player: p, carId: car.id, car, config: profiles.configFor(p, base), testDrive: !!testCar,
    quality: profiles.db.settings.quality, ...o,
  });
  await race.init();
  race.resize(innerWidth, innerHeight);
  show(null);
}
function endRace() {
  if (race) { race.dispose(); race = null; }
  ui.hud(false);
  $("results").classList.add("hidden");
  $("pause").classList.add("hidden");
}
$("p-resume").onclick = () => race && race.resume();
let lastTest = null;
$("p-restart").onclick = () => { endRace(); startRace(lastTest, lastEv); };
$("p-howto").onclick = () => openHowto();
$("p-quit").onclick = () => { endRace(); audio.playMusic("menu"); audio.duckMusic(1); goMenu(); };
$("res-again").onclick = () => { endRace(); startRace(lastTest, lastEv); };
$("res-tour").onclick = () => { endRace(); audio.playMusic("menu"); lastEv && !lastEv.daily ? goRegion() : goTour(); };
$("res-next").onclick = () => { const n = ui.lastInfo && ui.lastInfo.next; endRace(); audio.playMusic("menu"); if (lastEv && !lastEv.daily) goRegion(); if (n) openBrief(n); };
$("res-records").onclick = () => { endRace(); audio.playMusic("menu"); goRecords(); };
$("res-menu").onclick = () => { endRace(); audio.playMusic("menu"); goMenu(); };
$("res-garage").onclick = () => { endRace(); audio.playMusic("menu"); goGarage(); };

// ----------------------------------------------------------------------------------------- records
function goRecords() {
  show("records");
  const board = profiles.leaderboard();
  const me = profiles.current();
  $("rec-board").innerHTML = board.length
    ? `<tr><td></td><td>Racer</td><td>⭐ Tour</td><td>🏅 Points</td><td>🏆 Wins</td><td>Trophies</td><td>High score</td></tr>` +
      board.map((p, i) => `<tr class="${me && p.id === me.id ? "me" : ""}"><td class="p">${i + 1}</td><td><span class="mini-av">${avOf(p, 26)}</span>${esc(p.name)}</td><td>${career.totalStars(p)}</td><td>${p.stars}</td><td>${p.wins}</td><td>${Object.keys(p.trophies).length}</td><td>${p.bestScore.toLocaleString()}</td></tr>`).join("")
    : `<tr><td class="empty">No racers yet.</td></tr>`;
  $("rec-track").innerHTML = `<div class="label">Lap records</div><table class="results small">` + TRACKS.map((t) => {
    const r = profiles.trackRecord(t.id);
    const mine = me && me.best[t.id];
    return `<tr><td>${t.name}</td><td>${r ? `<b>${fmtT(r.time)}</b> <span class="mini-av">${AV.avatarSVG(r.look, r.wear, 26)}</span>${esc(r.name)}` : "—"}</td><td>${mine ? `you: ${fmtT(mine)}` : ""}</td></tr>`;
  }).join("") + `</table>`;
  const hist = profiles.db.history.slice(0, 25);
  $("rec-history").innerHTML = hist.length
    ? `<tr><td>When</td><td>Racer</td><td>Car</td><td>Place</td><td>Score</td></tr>` +
      hist.map((h) => `<tr><td>${when(h.at)}</td><td>${esc(h.name)}</td><td>${esc(h.car)}</td><td>${h.testDrive ? "test" : h.event ? `${MODES[h.mode]?.icon || ""} ${"★".repeat(h.stars3 || 0) || "☆"}` : "P" + h.pos}</td><td>${h.score.toLocaleString()}</td></tr>`).join("")
    : `<tr><td class="empty">No races yet — go and race!</td></tr>`;
}
$("rec-back").onclick = () => { audio.click(); profiles.current() ? goMenu() : goPlayers(); };
function when(t) {
  const d = new Date(t), now = new Date();
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return d.toDateString() === now.toDateString() ? `Today ${time}` : `${d.toLocaleDateString([], { day: "numeric", month: "short" })} ${time}`;
}

// ------------------------------------------------------------------------------------- how to play
function openHowto() { $("howto").classList.remove("hidden"); }
function closeHowto() { $("howto").classList.add("hidden"); }
$("howto-close").onclick = () => { audio.click(); closeHowto(); };
$("help-btn").onclick = (e) => { e.currentTarget.blur(); openHowto(); };

// --------------------------------------------------------------------------------------------- loop
addEventListener("resize", () => {
  renderer.setSize(innerWidth, innerHeight, false);
  showroom.resize(innerWidth, innerHeight);
  race?.resize(innerWidth, innerHeight);
});
showroom.resize(innerWidth, innerHeight);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const typing = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  if (!typing && wasPressed("KeyM")) toggleSound();
  if (!typing && wasPressed("KeyH")) { $("howto").classList.contains("hidden") ? openHowto() : closeHowto(); }
  if (!$("howto").classList.contains("hidden") && (wasPressed("Escape") || wasPressed("Enter"))) closeHowto();
  if (screen === "garage" && !typing) { if (wasPressed("ArrowLeft")) garageStep(-1); if (wasPressed("ArrowRight")) garageStep(1); }
  if (race && !screen) race.update(dt);
  else if (screen === "garage") {
    const w = innerWidth;
    showroom.update(dt, w > 1100 ? 0.9 : 0);
  } else {
    showroom.update(dt, 0);
    if (screen === "title" && (wasPressed("Enter") || wasPressed("Space"))) $("btn-start").click();
  }
  requestAnimationFrame(frame);
}

function fmtT(s) { const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r < 10 ? "0" : ""}${r.toFixed(2)}`; }

// start: show the title over a slowly turning car
(async () => {
  profiles.restoreIfEmpty();
  await preloadCars();
  showroom.show(carById("phantom"), { paint: "#7209b7" });
  requestAnimationFrame(frame);
})();

// test hooks
window.__game = { goLocker, audio, get race() { return race; }, startRace, setup, profiles, goGarage, goSetup, goMenu, show, goTour, goRegion, openBrief, goTrophies, career };
