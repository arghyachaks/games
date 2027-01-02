// Worlds, towers, shop, gear, trophies.
import { SEC } from "./tower.js";
export const WORLDS = [
  { name: "Cloud Park", tag: "Floating islands", icon: "☁️", css: "#3a8be0,#d6f0ff", hazard: "", mods: {} },
  { name: "Neon City", tag: "Rooftops at night", icon: "🌃", css: "#160a34,#c22a9a", hazard: "More lasers and blinking blocks", mods: {} },
  { name: "Frost Peaks", tag: "Snowy mountains", icon: "🏔️", css: "#5a8fc4,#eef8ff", hazard: "Icy platforms and strong wind", mods: {} },
  { name: "Lava Land", tag: "Above a volcano", icon: "🌋", css: "#2a0c08,#ff6a1a", hazard: "The lava slowly rises. Don't stop for too long!", mods: {} },
  { name: "Star Station", tag: "Out in space", icon: "🚀", css: "#04030f,#4a5ad0", hazard: "Low gravity: you jump higher and fall slower", mods: { grav: 0.72 } },
];
export const GATES = [0, 10, 24, 40, 58];
const ORDER = ["steps", "pillars", "beams", "bounce", "crumble", "ladders", "movers", "conveyor", "blink", "lasers", "rush", "lift", "doors", "carousel", "blocks", "tiles", "ice", "ferris", "hammers", "spinners", "wind", "crushers"];
const LIKE = [[], ["lasers", "blink", "doors", "lift"], ["ice", "wind", "ladders", "carousel"], ["crumble", "hammers", "blocks", "ferris"], ["spinners", "crushers", "rush", "tiles"]];
/** campaign tower m (0-9) of world c (0-4): the same tower for everybody */
export function towerSpec(c, m) {
  const g = c * 10 + m, n = Math.min(ORDER.length, 5 + Math.floor(g * 0.75)), pool = ORDER.slice(0, n); for (const s of LIKE[c]) if (pool.includes(s)) pool.push(s); const d0 = 0.02 + c * 0.15 + m * 0.014;
  return { seed: 4001 + c * 977 + m * 131, floors: 3 + Math.round(m * 0.34) + c, d0, d1: Math.min(1, d0 + 0.1 + c * 0.03), pool, world: c, m, lava: lavaSpeed(c, m) };
}
const lavaSpeed = (c, m) => (c === 3 ? 0.14 + m * 0.012 : m === 9 ? 0.16 : 0);
export const par = (o) => Math.round(o.floors * (21 + 5 * o.d1) / 5) * 5, MAXFALL = 5;
export const towerName = (c, m) => m === 9 ? `${WORLDS[c].name} Summit` : ["First Steps", "Hop Hill", "Twisty Tower", "Wobble Way", "Zigzag Climb", "Dizzy Heights", "Trap Tower", "Crazy Climb", "Nightmare Spire"][m];
export const MODS = { none: ["", "", {}], moon: ["🌙 Moon gravity", "Jump high, fall slowly", { grav: 0.6 }], turbo: ["⚡ Turbo", "You run 30% faster", { speed: 1.3 }], twice: ["👟 Double jump", "Press Space again in the air", { double: true }], icy: ["🧊 Icy", "Every platform is slippery", { icy: true }], fog: ["🌫️ Foggy", "You can't see far", { fog: true }], gust: ["💨 Gusty", "The wind pushes you around", { gust: true }] };
export const GEAR = [
  { id: "boots", name: "Double-jump boots", icon: "👟", cost: 1500, text: "Press Space again in the air for a second jump.", mods: { double: true } },
  { id: "spring", name: "Spring shoes", icon: "🦘", cost: 1000, text: "Jump higher.", mods: { jump: 1.13 } },
  { id: "glider", name: "Glider", icon: "🪂", cost: 2000, text: "Hold Space in the air to fall slowly.", mods: { glide: true } },
  { id: "watch", name: "Slow watch", icon: "⏱️", cost: 2500, text: "Traps and moving platforms go 30% slower.", mods: { slow: 0.7 } },
];
const o = (id, name, cost, c, c2, c3) => ({ id, name, cost, c, c2, c3 });
export const OUTFITS = [o("sky", "Sky blue", 0, 0x2f8fff, 0x26324a, 0xffffff), o("pink", "Pink pop", 0, 0xff5fa8, 0x4a2a5a, 0xffffff), o("lime", "Lime", 0, 0x7ed321, 0x2d3a2a, 0xffd400), o("red", "Red runner", 250, 0xe23b3b, 0x22252e, 0xffffff), o("violet", "Violet", 250, 0x8b5cf6, 0x2a2140, 0xffd7f5), o("sun", "Sunshine", 400, 0xffc21a, 0x3a4a78, 0xff5a3c), o("ninja", "Ninja", 800, 0x1c1e26, 0x1c1e26, 0xe23b3b), o("astro", "Astronaut", 1200, 0xf2f5fa, 0xe3e8f0, 0xff7a1a), o("neon", "Neon suit", 1800, 0x0d1020, 0x0d1020, 0x00f5d4), o("lava", "Lava suit", 2500, 0x2a0f0a, 0x1a0a08, 0xff5a10), o("gold", "Champion gold", 6000, 0xf0b429, 0x3a2a10, 0xfff2b0)];
export const HATS = [o("none", "No hat", 0), o("cap", "Cap", 150, 0xe23b3b), o("bear", "Bear ears", 300, 0x8a5a3a), o("cat", "Cat ears", 300, 0xffffff), o("phones", "Headphones", 450, 0x22252e, 0x00f5d4), o("party", "Party hat", 500, 0xff5fa8, 0xffd400), o("wizard", "Wizard hat", 900, 0x4a2aa8, 0xffd400), o("halo", "Halo", 2000, 0xffe27a), o("crown", "Crown", 4000, 0xffc21a, 0xe23b3b)];
export const TRAILS = [o("none", "No trail", 0), o("white", "Breeze", 200, 0xffffff, 0xbfe4ff), o("fire", "Fire", 600, 0xffd000, 0xff3a00), o("ice", "Ice", 600, 0xe0ffff, 0x3aa8ff), o("slime", "Slime", 600, 0xa8ff2a, 0x1faa3a), o("star", "Stardust", 1200, 0xfff2b0, 0xff5fd0), o("rainbow", "Rainbow", 3000, -1)];
export const PETS = [o("none", "No pet", 0), o("bun", "Cloud bunny", 700, 0xffffff, 0xffb3cf), o("owl", "Night owl", 900, 0x7a5cc0, 0xffd400), o("bot", "Buddy bot", 1200, 0xdfe6ef, 0x00e5ff), o("drag", "Baby dragon", 2200, 0x38c172, 0xffb020), o("jelly", "Glow jelly", 3500, 0x5ad8ff, 0xff7ae0)];
export const SHOP = { outfit: ["👕 Outfits", OUTFITS], hat: ["🎩 Hats", HATS], trail: ["✨ Trails", TRAILS], pet: ["🐾 Pets", PETS] };
export const key = (c, m) => `${c}-${m}`, stars = (p) => Object.values(p.stars).reduce((a, b) => a + b, 0);
export const RANKS = [[0, "Beginner"], [8, "Hopper"], [20, "Climber"], [38, "Parkour pro"], [60, "Sky runner"], [90, "Tower master"], [120, "Cloud legend"], [148, "Sky champion"]];
export const rank = (p) => RANKS.filter((r) => stars(p) >= r[0]).pop()[1];
const st = (k, n) => (p) => [p.stats[k] || 0, n], won = (c) => (p) => [p.stars[key(c, 9)] ? 1 : 0, 1], own = (k, n) => (p) => [p.own[k].filter((x) => x !== "none").length, n], all = (c) => (p) => [Array.from({ length: 10 }, (_, m) => p.stars[key(c, m)] || 0).reduce((a, b) => a + b, 0), 30];
export const TROPHIES = [
  ["🥾", "First tower", "Reach the top of a tower", st("tops", 1)], ["🗼", "Ten towers", "Reach the top 10 times", st("tops", 10)], ["🏙️", "Fifty towers", "Reach the top 50 times", st("tops", 50)], ["🌟", "Hundred towers", "Reach the top 100 times", st("tops", 100)],
  ["☁️", "Park ranger", "Beat the Cloud Park Summit", won(0)], ["🌃", "City lights", "Beat the Neon City Summit", won(1)], ["🏔️", "Snow leopard", "Beat the Frost Peaks Summit", won(2)], ["🌋", "Too hot to stop", "Beat the Lava Land Summit", won(3)], ["🚀", "To the stars", "Beat the Star Station Summit", won(4)],
  ["💎", "Perfect park", "All 30 stars in Cloud Park", all(0)], ["💠", "Perfect city", "All 30 stars in Neon City", all(1)], ["❄️", "Perfect peaks", "All 30 stars in Frost Peaks", all(2)], ["🔥", "Perfect lava", "All 30 stars in Lava Land", all(3)], ["🪐", "Perfect station", "All 30 stars in Star Station", all(4)],
  ["😇", "No falls", "Finish a tower without falling", st("clean", 1)], ["🧘", "Steady feet", "Finish 10 towers without falling", st("clean", 10)], ["💀", "Classic climber", "Beat a Classic tower", st("classic", 1)], ["👹", "Classic master", "Beat 10 Classic towers", st("classic", 10)], ["⛰️", "Hard as rock", "Beat a tower on Hard", st("hard", 1)],
  ["🌊", "Lava runner", "Climb 5 floors in Lava chase", st("chase", 5)], ["🏃", "Lava racer", "Climb 12 floors in Lava chase", st("chase", 12)], ["🐉", "Lava legend", "Climb 25 floors in Lava chase", st("chase", 25)],
  ["👻", "Ghost buster", "Beat someone else's ghost", st("ghost", 1)], ["👑", "Family record", "Beat 10 family ghosts", st("ghost", 10)], ["📅", "Every day", "Finish 7 daily towers", st("daily", 7)],
  ["🦘", "Jumper", "Jump 1,000 times", st("jumps", 1000)], ["🐸", "Super jumper", "Jump 10,000 times", st("jumps", 10000)], ["🙃", "Oops!", "Fall 100 times. Keep going!", st("falls", 100)], ["🪙", "Coin finder", "Pick up 100 coins on towers", st("coins", 100)], ["💰", "Rich", "Earn 20,000 coins", st("earned", 20000)],
  ["🛍️", "Dressed up", "Own 6 outfits", own("outfit", 6)], ["🐾", "Pet friend", "Own 3 pets", own("pet", 3)], ["✨", "Shiny", "Own 4 trails", own("trail", 4)], ["🎒", "Gear up", "Own all 4 gadgets", own("gear", 4)], ["⭐", "Half way", "Earn 75 stars", (p) => [stars(p), 75]], ["🏆", "Sky champion", "Earn all 150 stars", (p) => [stars(p), 150]],
];
export const OBST = Object.fromEntries(Object.entries(SEC).map(([k, v]) => [k, v.name]));
export const TIPS = { steps: "Jump near the edge", pillars: "Small jumps, one at a time", beams: "Walk in a straight line", spinners: "Jump over the red bar", movers: "Wait until it comes to you", blink: "Blocks vanish and come back. Count with them!", crumble: "Keep moving. They fall!", ladders: "Walk into the ladder wall to climb", bounce: "Bounce, then steer in the air", lasers: "Go when the laser is off", conveyor: "The belt pulls you back. Run and jump!", hammers: "Wait for the swing, then run", doors: "Follow the gap", ferris: "Ride the wheel up, then hop off", carousel: "Stand in the middle, then follow an arm", ice: "Slippery! Stop early", wind: "Lean against the wind", blocks: "Red hurts. Use the safe side", tiles: "Red tiles hurt. Follow the other colour", rush: "Run over the yellow pad, then jump", lift: "Ride up, then step off", crushers: "The middle is safe. Jump over the bar" };
