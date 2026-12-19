// The game's small database, kept on this computer: every racer's profile (avatar, coins, cars, paint),
// their points, high score, wins, best laps, and a history of recent races.
// It is stored in the browser twice (localStorage and IndexedDB, so one can restore the other) and can be
// saved to / loaded from a backup file from the Settings screen.
import { CARS } from "./data/cars.js";
import { defaultLook, defaultWear, FREE_GEAR, faceFor } from "./avatar.js";
import { starsFor, eventCoins, newTrophies, nextEvent, DAILY_REWARD, today, goalText } from "./data/career.js";

const KEY = "racingstars.v1";
const DB_VERSION = 2;
let memory = null; // used if browser storage is unavailable

function blank() {
  return { version: DB_VERSION, players: [], current: null, history: [], settings: {} };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* private window or blocked storage */ }
  return memory || blank();
}

function migrate(d) {
  d.version = DB_VERSION;
  d.players = d.players || [];
  d.history = d.history || [];
  const s = (d.settings = d.settings || {});
  if (!s.quality) s.quality = "high";
  if (s.volume === undefined) s.volume = 0.9;
  if (s.music === undefined) s.music = 0.6;
  if (s.muted === undefined) s.muted = false;
  for (const p of d.players) {
    p.stars = p.stars || 0;         // championship points, added up over all races
    p.bestScore = p.bestScore || 0; // highest single-race score
    p.podiums = p.podiums ?? p.trophies ?? 0;
    p.best = p.best || {};
    p.configs = p.configs || {};
    p.created = p.created || Date.now();
    p.tour = p.tour || {};         // World Tour: { eventId: { stars, best } }
    p.upgrades = p.upgrades || {}; // { carId: { engine, tyres, nitro, brakes } }
    p.trophies = p.trophies || {}; // { trophyId: time }
    p.stats = p.stats || {};
    p.daily = p.daily || {};       // { date, last, streak }
    p.look = p.look || defaultLook(p.name || p.id); // face, hair, eyes (free to change)
    if (!p.look.face) p.look.face = faceFor(p.look.hair);
    p.wear = p.wear || defaultWear();               // driver gear being worn
    p.gear = p.gear || [...FREE_GEAR];              // driver gear owned
  }
  return d;
}

function save(d) {
  memory = d;
  const json = JSON.stringify(d);
  try { localStorage.setItem(KEY, json); } catch (e) { /* keep in memory */ }
  idbPut(json);
}

// ---- IndexedDB copy (survives if localStorage is cleared on its own)
function idb() {
  return new Promise((res, rej) => {
    try {
      const r = indexedDB.open("racingstars", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("save");
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    } catch (e) { rej(e); }
  });
}
function idbPut(json) {
  idb().then((x) => { const t = x.transaction("save", "readwrite"); t.objectStore("save").put(json, "db"); }).catch(() => {});
}
/** If the main copy is empty, bring back the IndexedDB copy. Resolves true if something was restored. */
export async function restoreIfEmpty() {
  if (db.players.length) return false;
  try {
    const x = await idb();
    const json = await new Promise((res) => { const g = x.transaction("save").objectStore("save").get("db"); g.onsuccess = () => res(g.result); g.onerror = () => res(null); });
    if (!json) return false;
    const d = migrate(JSON.parse(json));
    if (!d.players.length) return false;
    Object.assign(db, d);
    save(db);
    return true;
  } catch (e) { return false; }
}

export const AVATARS = ["🦊", "🐯", "🐼", "🦄", "🐸", "🐙", "🦁", "🐧", "🐲", "🚀"];
export const COLORS = ["#ff4d6d", "#4cc9f0", "#ffd166", "#06d6a0", "#b388ff", "#ff9f1c"];
export const POINTS = [10, 8, 6, 5, 4, 3]; // championship points by finishing position

export const db = migrate(load());

export function players() { return db.players; }
export function current() { return db.players.find((p) => p.id === db.current) || null; }

export function createPlayer(name, avatar, color, look) {
  const free = CARS.filter((c) => c.price === 0).map((c) => c.id);
  const p = {
    id: "p" + Date.now().toString(36),
    name: name.trim().slice(0, 14) || "Racer",
    avatar, color,
    coins: 200,
    unlocked: free,
    car: "comet",
    configs: {},
    best: {},
    tour: {}, upgrades: {}, trophies: {}, stats: {}, daily: {},
    look: look || defaultLook(name), wear: defaultWear(), gear: [...FREE_GEAR],
    races: 0, wins: 0, podiums: 0, stars: 0, bestScore: 0,
    created: Date.now(),
  };
  db.players.push(p);
  db.current = p.id;
  save(db);
  return p;
}

export function selectPlayer(id) { db.current = id; save(db); }
export function deletePlayer(id) {
  db.players = db.players.filter((p) => p.id !== id);
  db.history = db.history.filter((h) => h.player !== id);
  if (db.current === id) db.current = null;
  save(db);
}
export function update(fn) { const p = current(); if (p) { fn(p); save(db); } return p; }
export function saveSettings() { save(db); }

export function configFor(p, car) {
  return Object.assign({ paint: car.paints[0], rimColor: "#c3c7cc" }, p.configs[car.id] || {});
}

/** Score for one race: position, drifting, lap record and difficulty. */
export function raceScore({ pos, drift, record, difficulty, laps }) {
  const mult = { easy: 1, medium: 1.25, hard: 1.5 }[difficulty] || 1;
  return Math.round(((7 - pos) * 150 + drift + (record ? 250 : 0) + laps * 40) * mult);
}

/** Save a finished race for the current player. Returns what changed (for the results screen). */
export function recordRace(r) {
  const p = current();
  if (!p) return {};
  const out = { newHigh: false, newBestLap: false, stars: 0 };
  if (r.testDrive) {
    db.history.unshift({ ...r, player: p.id, name: p.name, at: Date.now() });
    db.history = db.history.slice(0, 60);
    save(db);
    return out;
  }
  const s = p.stats;
  const competitive = !r.solo && r.field > 1;
  const won = competitive && r.pos === 1;
  out.stars = competitive ? POINTS[r.pos - 1] || 0 : 0;
  p.races += 1;
  p.stars += out.stars;
  if (won) p.wins += 1;
  if (competitive && r.field >= 4 && r.pos <= 3) p.podiums += 1;
  s.driftBest = Math.max(s.driftBest || 0, r.drift || 0);
  s.airBest = Math.max(s.airBest || 0, r.airMax || 0);
  s.airs = (s.airs || 0) + (r.airCount || 0);
  if (won) {
    s.wonOn = [...new Set([...(s.wonOn || []), r.track])];
    if (r.time === "night") s.nightWin = true;
    if (r.time === "sunset") s.sunsetWin = true;
    if (r.weather === "rain") s.rainWin = true;
    if (r.weather === "typhoon") s.typhoonWin = true;
    if (r.difficulty === "hard") s.hardWin = true;
    if (!r.wallHits) s.cleanWin = true;
    if (r.field >= 4 && r.worstPos >= r.field) s.comeback = true;
    if (r.mode === "elim") s.elimWin = true;
  }
  let coins = r.coins || 0;
  const ev = r.event;
  if (ev) {
    const st = starsFor(ev, r);
    const rec = (p.tour[ev.id] = p.tour[ev.id] || { stars: 0 });
    const prev = ev.daily ? 3 : rec.stars; // daily events pay the daily reward instead of star bonuses
    out.stars3 = st;
    out.newStars = Math.max(0, st - prev);
    if (!ev.daily) rec.stars = Math.max(rec.stars, st); else delete p.tour[ev.id];
    coins = eventCoins(ev, st, out.newStars, r.coinsGot || 0);
    if (ev.mode === "time" && st === 3) s.tt3 = true;
    if (ev.mode === "coins" && st === 3) s.rush3 = true;
    if (ev.mode === "boss" && r.pos === 1) s.bosses = [...new Set([...(s.bosses || []), ev.id])];
    out.goalsHtml = `<div class="res-goals">${goalText(ev).map((g, k) => `<span class="${k < st ? "ok" : ""}">${k < st ? "★" : "☆"} ${g}</span>`).join("")}</div>`;
    if (ev.daily && st >= 1 && p.daily.date !== ev.date) {
      const y = new Date(Date.now() - 864e5).toLocaleDateString("en-CA");
      p.daily.streak = p.daily.last === y ? (p.daily.streak || 0) + 1 : 1;
      p.daily.last = p.daily.date = ev.date;
      s.dailies = (s.dailies || 0) + 1;
      s.streak = Math.max(s.streak || 0, p.daily.streak);
      coins += DAILY_REWARD;
      out.daily = DAILY_REWARD; out.streak = p.daily.streak;
    }
    out.next = !ev.daily && st >= 1 ? nextEvent(p, ev) : null;
  }
  out.coins = coins;
  p.coins += coins;
  out.trophies = awardTrophies(p);
  if (r.score > p.bestScore) { p.bestScore = r.score; out.newHigh = true; }
  if (isFinite(r.best) && r.best < (p.best[r.track] || Infinity)) { p.best[r.track] = r.best; out.newBestLap = true; }
  db.history.unshift({ ...r, event: ev ? ev.id : null, stars3: out.stars3, player: p.id, name: p.name, stars: out.stars, at: Date.now() });
  db.history = db.history.slice(0, 60);
  save(db);
  return out;
}

/** Give any trophies the player has just earned (each pays coins). Returns the new ones. */
function awardTrophies(p) {
  const got = [];
  for (let k = 0; k < 3; k++) {
    const list = newTrophies(p);
    if (!list.length) break;
    for (const t of list) { p.trophies[t.id] = Date.now(); p.coins += t.coins; got.push(t); }
  }
  return got;
}
/** Check trophies after buying or upgrading. */
export function checkTrophies() { const p = current(); if (!p) return []; const t = awardTrophies(p); if (t.length) save(db); return t; }

/** Family leaderboard, best first. */
export function leaderboard() {
  return [...db.players].sort((a, b) => b.stars - a.stars || b.wins - a.wins || b.bestScore - a.bestScore);
}

/** Fastest lap on a track across all racers. */
export function trackRecord(track) {
  let best = null;
  for (const p of db.players) {
    const t = p.best[track];
    if (t && (!best || t < best.time)) best = { time: t, name: p.name, avatar: p.avatar, look: p.look, wear: p.wear };
  }
  return best;
}

// ---- backup files
export function exportJSON() { return JSON.stringify({ game: "Racing Stars", saved: new Date().toISOString(), db }, null, 1); }
export function importJSON(text) {
  const data = JSON.parse(text);
  const d = migrate(data.db || data);
  if (!Array.isArray(d.players)) throw new Error("not a Racing Stars backup");
  Object.keys(db).forEach((k) => delete db[k]);
  Object.assign(db, d);
  save(db);
}
