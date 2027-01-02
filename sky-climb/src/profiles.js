// Saved progress for each child, kept on this computer only (browser storage, with a second copy in IndexedDB).
import { defaultWear } from "./avatar.js";
const KEY = "skyclimb.v1"; let db;
const fresh = () => ({ coins: 100, stars: {}, best: {}, ghosts: {}, stats: {}, trophies: [], own: {}, wearing: {}, gear: null, level: "normal" });
function tidy(p) { const f = fresh(); for (const k in f) p[k] ??= f[k]; for (const [k, l] of [["outfit", ["sky", "pink", "lime"]], ["hat", ["none"]], ["trail", ["none"]], ["pet", ["none"]], ["gear", []]]) p.own[k] ??= l; for (const [k, v] of [["outfit", "sky"], ["hat", "none"], ["trail", "none"], ["pet", "none"]]) p.wearing[k] ??= v; p.wear ??= defaultWear(); return p; }
function idb() { return new Promise((ok, no) => { const r = indexedDB.open("skyclimb", 1); r.onupgradeneeded = () => r.result.createObjectStore("s"); r.onsuccess = () => ok(r.result); r.onerror = no; }); }
export async function init() {
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
  if (!db?.players?.length) try { const d = await Promise.race([idb(), new Promise((_, no) => setTimeout(no, 1500))]); const v = await new Promise((ok) => { const r = d.transaction("s").objectStore("s").get(KEY); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); if (v) db = JSON.parse(v); } catch { /* no second copy */ }
  db ||= { players: [], last: null }; db.volume ??= 0.8; db.music ??= true; db.sens ??= 1; db.ghost ??= true; db.players.forEach(tidy);
}
export function save() { const v = JSON.stringify(db); try { localStorage.setItem(KEY, v); } catch { /* private window or full */ } try { idb().then((d) => d.transaction("s", "readwrite").objectStore("s").put(v, KEY)).catch(() => {}); } catch { /* not available */ } }
export const settings = () => db, players = () => db.players, current = () => db.players.find((p) => p.id === db.last);
export function select(id) { db.last = id; save(); }
export function create(name, look, level, outfit) { const p = tidy({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, look, level, wearing: { outfit } }); db.players.push(p); select(p.id); return p; }
export function remove(id) { db.players = db.players.filter((p) => p.id !== id); save(); }
// ghosts: positions five times a second, packed small
export function pack(a) { const v = new Int16Array(a.map((x) => Math.round(x * 50))), b = new Uint8Array(v.buffer); let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s); }
export function unpack(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return Array.from(new Int16Array(u.buffer), (x) => x / 50); }
