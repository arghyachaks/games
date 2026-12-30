// Saved progress for each child, kept on this computer only (browser storage, with a second copy in IndexedDB).
import { GEAR, stars } from "./data.js";
const KEY = "wildplanet.v1";
let db;
const fresh = () => ({ crystals: 100, gear: {}, stars: {}, stats: {}, book: {}, best: {}, trophies: [], weapons: ["pulse"], outfits: ["scout", "ranger", "blaze"], charms: ["none"], charm: "none", level: "normal", weapon: 0 });
function tidy(p) {
  if (!p.stats) { // from the first playable version: 3 missions per planet
    const map = { 0: 0, 1: 4, 2: 9 }, s = {}; for (const k in p.stars || {}) { const [pl, m] = k.split("-"); s[`${pl}-${map[m]}`] = p.stars[k]; } p.stars = s;
    p.look = { hunter: 0, outfit: "scout" };
  }
  const f = fresh(); for (const k in f) p[k] ??= f[k]; for (const g of GEAR) p.gear[g.id] ??= 0; p.look ??= { hunter: 0, outfit: "scout" }; return p;
}
function idb() { return new Promise((ok, no) => { const r = indexedDB.open("wildplanet", 1); r.onupgradeneeded = () => r.result.createObjectStore("s"); r.onsuccess = () => ok(r.result); r.onerror = no; }); }
export async function init() {
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
  if (!db?.players?.length) try { const d = await Promise.race([idb(), new Promise((_, no) => setTimeout(no, 1500))]); const v = await new Promise((ok) => { const r = d.transaction("s").objectStore("s").get(KEY); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); if (v) db = JSON.parse(v); } catch { /* no second copy */ }
  db ||= { players: [], last: null, volume: 0.8, sens: 1 }; db.volume ??= 0.8; db.sens ??= 1; db.players.forEach(tidy);
}
export function save() {
  const v = JSON.stringify(db);
  try { localStorage.setItem(KEY, v); } catch { /* private window: progress lasts for this visit */ }
  try { idb().then((d) => d.transaction("s", "readwrite").objectStore("s").put(v, KEY)).catch(() => {}); } catch { /* not available */ }
}
export const settings = () => db;
export const players = () => db.players;
export const current = () => db.players.find((p) => p.id === db.last);
export function select(id) { db.last = id; save(); }
export function create(name, dogName, coat, look, level) {
  const p = tidy({ id: Date.now().toString(36), name, dogName, coat, look, level, ...{ stats: {} } });
  db.players.push(p); select(p.id); return p;
}
export function remove(id) { db.players = db.players.filter((p) => p.id !== id); save(); }
export const totalStars = stars;
