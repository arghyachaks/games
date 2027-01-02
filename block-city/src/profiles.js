// Saved progress for each child, kept on this computer only (browser storage, with a second copy in IndexedDB).
import { defaultWear } from "./avatar.js";
const KEY = "blockcity.v1"; let db;
const fresh = () => ({ coins: 300, stars: {}, best: {}, stats: {}, trophies: [], gold: [], marks: {}, town: [], goals: [], cars: ["car"], car: "car", paint: 0xe8383a, own: {}, outfit: "red", hat: "none", level: "easy" });
function tidy(p) { const f = fresh(); for (const k in f) p[k] ??= f[k]; p.own.outfit ??= ["red", "blue", "pink"]; p.own.hat ??= ["none"]; p.wear ??= defaultWear(); return p; }
function idb() { return new Promise((ok, no) => { const r = indexedDB.open("blockcity", 1); r.onupgradeneeded = () => r.result.createObjectStore("s"); r.onsuccess = () => ok(r.result); r.onerror = no; }); }
export async function init() {
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
  if (!db?.players?.length) try { const d = await Promise.race([idb(), new Promise((_, no) => setTimeout(no, 1500))]); const v = await new Promise((ok) => { const r = d.transaction("s").objectStore("s").get(KEY); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); if (v) db = JSON.parse(v); } catch { /* no second copy */ }
  db ||= { players: [], last: null }; db.volume ??= 0.8; db.music ??= true; db.sens ??= 1; db.time ??= "auto"; db.players.forEach(tidy);
}
export function save() { const v = JSON.stringify(db); try { localStorage.setItem(KEY, v); } catch { /* private window or full */ } try { idb().then((d) => d.transaction("s", "readwrite").objectStore("s").put(v, KEY)).catch(() => {}); } catch { /* not available */ } }
export const settings = () => db, players = () => db.players, current = () => db.players.find((p) => p.id === db.last);
export function select(id) { db.last = id; save(); }
export function create(name, look, level, outfit) { const p = tidy({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, look, level, outfit }); db.players.push(p); select(p.id); return p; }
export function remove(id) { db.players = db.players.filter((p) => p.id !== id); save(); }
