// Saved progress for each child, kept on this computer only.
const KEY = "wildplanet.v1";
let db;
function load() {
  if (db) return db;
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
  return (db ||= { players: [], last: null });
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* private window: progress lasts for this visit */ } }
export const players = () => load().players;
export const current = () => load().players.find((p) => p.id === db.last);
export function select(id) { load().last = id; save(); }
export function create(name, dogName, coat, suit) {
  const p = { id: Date.now().toString(36), name, dogName, coat, suit, crystals: 100, gear: { rifle: 0, armour: 0, goggles: 0, jet: 0, stun: 0, pup: 0 }, stars: {}, kills: 0 };
  load().players.push(p); select(p.id); return p;
}
export function remove(id) { load().players = db.players.filter((p) => p.id !== id); save(); }

export const GEAR = [
  { id: "rifle", icon: "🔫", name: "Plasma rifle", text: "Stronger shots, faster fire", cost: [250, 600, 1200] },
  { id: "armour", icon: "🛡️", name: "Armour", text: "More health", cost: [200, 500, 1000] },
  { id: "goggles", icon: "🥽", name: "Night-vision goggles", text: "Clearer view; level 2 spots creatures", cost: [200, 450, 900] },
  { id: "jet", icon: "🚀", name: "Jet boots", text: "Fly longer", cost: [300, 700, 1300] },
  { id: "stun", icon: "⚡", name: "Stun blaster", text: "Longer stun, quicker recharge", cost: [250, 550, 1100] },
  { id: "pup", icon: "🦴", name: "Companion training", text: "Stronger bite, finds more crystals", cost: [150, 400, 800] },
];
export const totalStars = (p) => Object.values(p.stars).reduce((a, b) => a + b, 0);
