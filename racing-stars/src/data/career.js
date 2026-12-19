// World Tour career: 5 regions x 3 cups (Rookie, Pro, Legend) x 6 events = 90 events, up to 3 stars each (270 stars).
// Also: car upgrades, trophies and the daily challenge.
import { CARS, carById } from "./cars.js";

// Reference lap (seconds) for a Comet GT driven by a "hard" computer driver; time-attack targets come from it.
// Reference drift points per lap from a test driver sliding every corner.
export const REF = {
  gp: { lap: 67.4, drift: 1000 },
  city: { lap: 65.8, drift: 420 },
  desert: { lap: 87.1, drift: 750 },
  coast: { lap: 71.9, drift: 700 },
  volcano: { lap: 72.3, drift: 320 },
};

export const MODES = {
  race: { icon: "🏁", name: "Race", how: "Race 5 rivals. Finish 1st for 3 stars, top 3 for 2, top 5 for 1." },
  time: { icon: "⏱️", name: "Time Attack", how: "Just you and the clock. Beat the target lap times. Your best lap counts." },
  elim: { icon: "💥", name: "Elimination", how: "Every 25 seconds the car in last place is knocked out. Be the last car standing!" },
  drift: { icon: "🌀", name: "Drift Challenge", how: "Slide round the corners (Space) to score drift points. Big long drifts score most." },
  coins: { icon: "🪙", name: "Coin Rush", how: "Grab the gold coins on the track before the laps run out. Every coin is yours to keep!" },
  boss: { icon: "👑", name: "Boss Race", how: "One against one with the region's boss driver. Win for 3 stars, finish close for 1 or 2." },
};

export const TIERS = [
  { id: "rookie", name: "Rookie Cup", mult: 1, diff: "easy", laps: 2, need: 0, rivals: ["zippy", "comet", "ridgeback", "bolt", "zippy"] },
  { id: "pro", name: "Pro Cup", mult: 2, diff: "medium", laps: 3, need: 12, rivals: ["comet", "thunder", "bolt", "aurora", "mammoth"] },
  { id: "legend", name: "Legend Cup", mult: 3, diff: "hard", laps: 3, need: 12, rivals: ["phantom", "stallion", "aurora", "thunder", "vortex"] },
];

// time-attack 3-star lap as a fraction of REF.lap, per tier
const TT = { rookie: 1.12, pro: 1.02, legend: 0.93 };
// drift 3-star points per lap as a fraction of REF.drift, per tier
const DR = { rookie: 0.7, pro: 1.0, legend: 1.3 };

const BOSSES = {
  gp: [["Rusty Rex", "thunder", "🦖"], ["Duchess Dash", "aurora", "👸"], ["Baron Blitz", "phantom", "🎩"]],
  coast: [["Captain Wave", "bolt", "🏄"], ["Shark Shadow", "stallion", "🦈"], ["Admiral Storm", "vortex", "⚓"]],
  city: [["Neon Nate", "comet", "🕶️"], ["Mayor Max", "phantom", "🏙️"], ["Midnight Queen", "vortex", "🌙"]],
  volcano: [["Magma Mo", "thunder", "🔥"], ["Ember Queen", "stallion", "👑"], ["The Inferno", "vortex", "🌋"]],
  desert: [["Dusty Dan", "mammoth", "🤠"], ["Scorpion Sue", "stallion", "🦂"], ["Pharaoh Phantom", "vortex", "🐫"]],
};

// [mode, time, weather] for each event of each cup
const PLAN = {
  volcano: [
    [["race", "day", "clear"], ["coins", "sunset", "clear"], ["time", "day", "clear"], ["elim", "night", "clear"], ["drift", "sunset", "clear"], ["boss", "night", "clear"]],
    [["race", "night", "clear"], ["drift", "night", "clear"], ["coins", "day", "rain"], ["time", "sunset", "clear"], ["elim", "day", "clear"], ["boss", "sunset", "rain"]],
    [["race", "night", "typhoon"], ["time", "night", "clear"], ["elim", "sunset", "rain"], ["coins", "night", "clear"], ["drift", "day", "typhoon"], ["boss", "night", "clear"]],
  ],
  gp: [
    [["race", "day", "clear"], ["time", "day", "clear"], ["coins", "day", "clear"], ["drift", "sunset", "clear"], ["elim", "day", "clear"], ["boss", "sunset", "clear"]],
    [["race", "sunset", "clear"], ["elim", "day", "rain"], ["time", "day", "clear"], ["coins", "night", "clear"], ["drift", "day", "rain"], ["boss", "night", "clear"]],
    [["race", "night", "rain"], ["time", "sunset", "clear"], ["elim", "night", "clear"], ["drift", "night", "clear"], ["coins", "day", "typhoon"], ["boss", "day", "typhoon"]],
  ],
  coast: [
    [["race", "day", "clear"], ["coins", "sunset", "clear"], ["time", "day", "clear"], ["elim", "sunset", "clear"], ["drift", "day", "clear"], ["boss", "sunset", "clear"]],
    [["race", "day", "rain"], ["time", "sunset", "clear"], ["drift", "night", "clear"], ["elim", "day", "clear"], ["coins", "day", "rain"], ["boss", "night", "clear"]],
    [["race", "day", "typhoon"], ["elim", "night", "rain"], ["coins", "sunset", "clear"], ["time", "night", "clear"], ["drift", "sunset", "rain"], ["boss", "day", "typhoon"]],
  ],
  city: [
    [["race", "night", "clear"], ["time", "day", "clear"], ["drift", "night", "clear"], ["coins", "day", "clear"], ["elim", "sunset", "clear"], ["boss", "night", "clear"]],
    [["race", "night", "rain"], ["coins", "night", "clear"], ["elim", "day", "clear"], ["time", "night", "clear"], ["drift", "sunset", "clear"], ["boss", "night", "rain"]],
    [["race", "night", "typhoon"], ["drift", "night", "rain"], ["time", "sunset", "clear"], ["elim", "night", "clear"], ["coins", "night", "typhoon"], ["boss", "night", "clear"]],
  ],
  desert: [
    [["race", "day", "clear"], ["coins", "day", "clear"], ["elim", "sunset", "clear"], ["time", "day", "clear"], ["drift", "sunset", "clear"], ["boss", "day", "clear"]],
    [["race", "sunset", "clear"], ["time", "night", "clear"], ["coins", "sunset", "clear"], ["drift", "day", "clear"], ["elim", "night", "clear"], ["boss", "sunset", "clear"]],
    [["race", "day", "typhoon"], ["elim", "sunset", "clear"], ["drift", "night", "clear"], ["coins", "night", "clear"], ["time", "day", "clear"], ["boss", "day", "typhoon"]],
  ],
};

export const REGIONS = [
  { id: "gp", track: "gp", name: "Green Valley", flag: "🌳", need: 0, blurb: "Where every champion starts: the Grand Prix circuit with its river bridges and the ridge tunnel." },
  { id: "coast", track: "coast", name: "Sunny Coast", flag: "🏖️", need: 10, blurb: "Palm trees, a lagoon bridge and the cliff tunnel by the lighthouse." },
  { id: "city", track: "city", name: "Tokyo", flag: "🗼", need: 24, blurb: "Street racing through Tokyo under giant video screens and neon signs, over the overpass and through the tunnel." },
  { id: "desert", track: "desert", name: "Red Desert", flag: "🏜️", need: 40, blurb: "The longest track: big dunes, two jumps and a tunnel through the mesa." },
  { id: "volcano", track: "volcano", name: "Volcano Island", flag: "🌋", need: 60, blurb: "Race round an erupting volcano, over the lava river bridge and through the lava-rock tunnel." },
];

const NAMES = {
  race: ["Valley Sprint", "Harbour Dash", "Sunset Showdown", "Grand Race", "Night Cup", "Storm Race"],
  time: ["Beat the Clock", "Hot Lap", "Stopwatch Sprint"],
  elim: ["Knockout", "Last One Standing", "Survivor"],
  drift: ["Slide Show", "Sideways Party", "Drift Kings"],
  coins: ["Gold Rush", "Coin Hunt", "Treasure Trail"],
};

function build() {
  const out = [];
  for (const R of REGIONS) {
    PLAN[R.id].forEach((cup, ti) => {
      const T = TIERS[ti];
      cup.forEach(([mode, time, weather], k) => {
        const ev = {
          id: `${R.id}-${T.id}-${k + 1}`, region: R.id, tier: T.id, tierIdx: ti, n: k + 1,
          mode, time, weather, track: R.track, difficulty: T.diff, mult: T.mult,
          laps: mode === "time" ? 3 : mode === "drift" || mode === "coins" ? 2 : mode === "elim" ? 9 : T.laps,
        };
        if (mode === "boss") {
          const [name, car, avatar] = BOSSES[R.id][ti];
          ev.boss = { name, car, avatar };
          ev.name = `Boss: ${name}`;
          ev.difficulty = ti === 0 ? "medium" : "hard";
          ev.rivals = [{ car, name, paint: "#111111" }];
        } else if (mode === "race" || mode === "elim") {
          ev.rivals = T.rivals.map((car) => ({ car }));
        } else ev.rivals = [];
        if (!ev.name) { const list = NAMES[mode]; ev.name = list[(ti * 2 + k + R.id.length) % list.length]; }
        const ref = REF[R.track];
        if (mode === "time") { const g = ref.lap * TT[T.id]; ev.goals = [g * 1.14, g * 1.06, g]; }
        if (mode === "drift") { const g = Math.round((ref.drift * DR[T.id] * ev.laps) / 50) * 50; ev.goals = [Math.round(g * 0.35 / 50) * 50, Math.round(g * 0.65 / 50) * 50, g]; }
        if (mode === "coins") { ev.coinCount = 30 + ti * 10; ev.goals = [Math.ceil(ev.coinCount * 0.5), Math.ceil(ev.coinCount * 0.75), Math.ceil(ev.coinCount * 0.93)]; }
        out.push(ev);
      });
    });
  }
  return out;
}
export const EVENTS = build();
export const eventById = (id) => EVENTS.find((e) => e.id === id) || null;
export const MAX_STARS = EVENTS.length * 3;

/** What each star needs, in words (for the event card and briefing). */
export function goalText(ev) {
  const t = (s) => { const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r < 10 ? "0" : ""}${r.toFixed(1)}`; };
  switch (ev.mode) {
    case "race": return ["Finish in the top 5", "Finish in the top 3", "Win the race"];
    case "elim": return ["Finish 3rd or better", "Finish 2nd or better", "Be the last car standing"];
    case "boss": return ["Finish within 8 s of the boss", "Finish within 3 s of the boss", `Beat ${ev.boss.name}`];
    case "time": return ev.goals.map((g) => `Best lap under ${t(g)}`);
    case "drift": return ev.goals.map((g) => `${g.toLocaleString()} drift points`);
    case "coins": return ev.goals.map((g) => `Collect ${g} of ${ev.coinCount} coins`);
  }
  return [];
}

/** Stars (0-3) for a result. r: { pos, best, drift, coinsGot, bossGap } */
export function starsFor(ev, r) {
  switch (ev.mode) {
    case "race": return r.pos === 1 ? 3 : r.pos <= 3 ? 2 : r.pos <= 5 ? 1 : 0;
    case "elim": return r.pos === 1 ? 3 : r.pos === 2 ? 2 : r.pos === 3 ? 1 : 0;
    case "boss": return r.pos === 1 ? 3 : r.bossGap < 3 ? 2 : r.bossGap < 8 ? 1 : 0;
    case "time": return r.best <= ev.goals[2] ? 3 : r.best <= ev.goals[1] ? 2 : r.best <= ev.goals[0] ? 1 : 0;
    case "drift": return r.drift >= ev.goals[2] ? 3 : r.drift >= ev.goals[1] ? 2 : r.drift >= ev.goals[0] ? 1 : 0;
    case "coins": return r.coinsGot >= ev.goals[2] ? 3 : r.coinsGot >= ev.goals[1] ? 2 : r.coinsGot >= ev.goals[0] ? 1 : 0;
  }
  return 0;
}

/** Coins for an event: some for every star, a big bonus for stars you never had before. */
export function eventCoins(ev, stars, newStars, coinsGot = 0) {
  return (25 * stars + 80 * newStars) * ev.mult + coinsGot * 3;
}

// ------------------------------------------------------------------------------------- progress
export function totalStars(p) { return Object.values(p.tour || {}).reduce((s, v) => s + (v.stars || 0), 0); }
export function regionStars(p, rid, tierId) {
  return EVENTS.filter((e) => e.region === rid && (!tierId || e.tier === tierId)).reduce((s, e) => s + ((p.tour || {})[e.id]?.stars || 0), 0);
}
export function regionOpen(p, R) { return totalStars(p) >= R.need; }
export function tierOpen(p, rid, ti) { return ti === 0 || regionStars(p, rid, TIERS[ti - 1].id) >= TIERS[ti].need; }
/** The next event to play: the first one in the latest open cup that is not on 3 stars. */
export function nextEvent(p, ev) {
  const list = EVENTS.filter((e) => e.region === ev.region && e.tier === ev.tier);
  const i = list.indexOf(ev);
  return list[i + 1] || null;
}

// --------------------------------------------------------------------------------------- upgrades
export const UPGRADES = [
  { id: "engine", name: "Engine", icon: "🔧", what: "More power and a higher top speed" },
  { id: "tyres", name: "Tyres", icon: "🛞", what: "More grip in corners and on grass" },
  { id: "nitro", name: "Nitro", icon: "🔥", what: "Stronger, longer nitro boost" },
  { id: "brakes", name: "Brakes", icon: "🛑", what: "Stop later and harder before corners" },
];
const UPG_COST = [150, 300, 500, 800, 1200];
export const MAX_LEVEL = 5;
export function upgradeCost(car, level) {
  if (level >= MAX_LEVEL) return null;
  return Math.round((UPG_COST[level] * (1 + car.price / 10000)) / 10) * 10;
}
/** The car with its upgrades applied (specs used by the physics and shown in the garage). */
export function tuned(car, u = {}) {
  const e = u.engine || 0, t = u.tyres || 0, n = u.nitro || 0, b = u.brakes || 0;
  if (!e && !t && !n && !b) return car;
  return {
    ...car,
    specs: {
      ...car.specs,
      powerHp: Math.round(car.specs.powerHp * (1 + 0.06 * e)),
      topKmh: Math.round(car.specs.topKmh * (1 + 0.025 * e)),
      zeroTo100: +(car.specs.zeroTo100 * (1 - 0.045 * e)).toFixed(1),
    },
    grip: car.grip + 0.035 * t,
    handling: Math.min(1.1, car.handling + 0.02 * t),
    offroad: car.offroad ? Math.min(1.1, car.offroad + 0.03 * t) : 0.45 + 0.04 * t,
    nitro: car.nitro * (1 + 0.08 * n),
    braking: car.braking + 0.05 * b,
    upgraded: e + t + n + b,
  };
}

// --------------------------------------------------------------------------------------- trophies
export const TROPHIES = ([
  { id: "first_race", icon: "🚦", name: "First race", desc: "Finish your first race", coins: 50 },
  { id: "first_win", icon: "🥇", name: "Winner!", desc: "Win a race", coins: 100 },
  { id: "podium10", icon: "🏅", name: "Podium regular", desc: "Finish in the top 3 ten times", coins: 200 },
  { id: "wins25", icon: "🏆", name: "Champion", desc: "Win 25 races", coins: 500 },
  { id: "all_tracks", icon: "🗺️", name: "World traveller", desc: "Win a race on all 5 tracks", coins: 300 },
  { id: "night_win", icon: "🦉", name: "Night owl", desc: "Win a race at night", coins: 100 },
  { id: "sunset_win", icon: "🌅", name: "Golden hour", desc: "Win a race at sunset", coins: 100 },
  { id: "rain_win", icon: "☔", name: "Singing in the rain", desc: "Win a race in the rain", coins: 150 },
  { id: "typhoon_win", icon: "🌪️", name: "Storm chaser", desc: "Win a race in a typhoon", coins: 250 },
  { id: "hard_win", icon: "💪", name: "Tough as nails", desc: "Win against Hard rivals", coins: 200 },
  { id: "clean", icon: "✨", name: "Clean racer", desc: "Win without touching a wall", coins: 200 },
  { id: "comeback", icon: "🔄", name: "Comeback kid", desc: "Win after being in last place", coins: 200 },
  { id: "drift1000", icon: "🌀", name: "Sideways", desc: "Score 1,000 drift points in one race", coins: 100 },
  { id: "drift5000", icon: "🌪️", name: "Drift king", desc: "Score 5,000 drift points in one race", coins: 300 },
  { id: "bigair", icon: "✈️", name: "Flying car", desc: "Stay in the air for 1 second", coins: 100 },
  { id: "air20", icon: "🛫", name: "Frequent flyer", desc: "Do 20 big jumps", coins: 200 },
  { id: "rush3", icon: "🧲", name: "Coin magnet", desc: "Get 3 stars in a Coin Rush", coins: 150 },
  { id: "elim_win", icon: "💥", name: "Last one standing", desc: "Win an Elimination", coins: 150 },
  { id: "tt3", icon: "⏱️", name: "Stopwatch hero", desc: "Get 3 stars in a Time Attack", coins: 150 },
  { id: "boss1", icon: "👑", name: "Boss beater", desc: "Beat a boss driver", coins: 200 },
  { id: "boss_all", icon: "🐉", name: "Boss slayer", desc: "Beat 6 different bosses", coins: 600 },
  { id: "stars25", icon: "⭐", name: "Rising star", desc: "Collect 25 World Tour stars", coins: 200 },
  { id: "stars100", icon: "🌟", name: "Superstar", desc: "Collect 100 World Tour stars", coins: 600 },
  { id: "stars216", icon: "💫", name: "Racing legend", desc: "Collect all 270 World Tour stars", coins: 2000 },
  { id: "regions", icon: "🌍", name: "Grand tour", desc: "Open all 4 World Tour regions", coins: 400 },
  { id: "legend_cup", icon: "🔱", name: "Legend", desc: "Open a Legend Cup", coins: 400 },
  { id: "cars5", icon: "🚗", name: "Collector", desc: "Own 5 cars", coins: 200 },
  { id: "cars10", icon: "🏎️", name: "Full garage", desc: "Own all 10 cars", coins: 1000 },
  { id: "upg_max", icon: "🔧", name: "Mechanic", desc: "Upgrade any part to level 5", coins: 150 },
  { id: "upg_full", icon: "🚀", name: "Ultimate machine", desc: "Max all 4 upgrades on one car", coins: 500 },
  { id: "daily1", icon: "📅", name: "Daily driver", desc: "Finish a daily challenge", coins: 100 },
  { id: "streak3", icon: "🔥", name: "On a roll", desc: "Finish the daily challenge 3 days in a row", coins: 300 },
  { id: "style5", icon: "🧢", name: "Fresh fit", desc: "Buy 5 pieces of driver gear", coins: 200 },
  { id: "style15", icon: "😎", name: "Style icon", desc: "Buy 15 pieces of driver gear", coins: 500 },
  { id: "rich", icon: "🐷", name: "Piggy bank", desc: "Have 10,000 coins at once", coins: 250 },
]).map((t) => ({ ...t, coins: Math.max(25, Math.round(t.coins / 20) * 10) })); // half the listed value: cars should take effort
export const trophyById = (id) => TROPHIES.find((t) => t.id === id);

/** Which trophies the player has now earned (ids not already owned). */
export function newTrophies(p) {
  const s = p.stats || {}, has = (id) => (p.trophies || {})[id];
  const tot = totalStars(p);
  const owned = p.unlocked.length;
  const upg = Object.values(p.upgrades || {});
  const checks = {
    first_race: p.races >= 1, first_win: p.wins >= 1, podium10: p.podiums >= 10, wins25: p.wins >= 25,
    all_tracks: ["gp", "city", "desert", "coast", "volcano"].every((t) => (s.wonOn || []).includes(t)),
    night_win: s.nightWin, sunset_win: s.sunsetWin, rain_win: s.rainWin, typhoon_win: s.typhoonWin, hard_win: s.hardWin,
    clean: s.cleanWin, comeback: s.comeback, drift1000: (s.driftBest || 0) >= 1000, drift5000: (s.driftBest || 0) >= 5000,
    bigair: (s.airBest || 0) >= 1, air20: (s.airs || 0) >= 20, rush3: s.rush3, elim_win: s.elimWin, tt3: s.tt3,
    boss1: (s.bosses || []).length >= 1, boss_all: (s.bosses || []).length >= 6,
    stars25: tot >= 25, stars100: tot >= 100, stars216: tot >= MAX_STARS,
    regions: REGIONS.every((R) => tot >= R.need),
    legend_cup: REGIONS.some((R) => regionOpen(p, R) && tierOpen(p, R.id, 2)),
    cars5: owned >= 5, cars10: owned >= CARS.length,
    upg_max: upg.some((u) => Object.values(u).some((v) => v >= MAX_LEVEL)),
    upg_full: upg.some((u) => UPGRADES.every((g) => (u[g.id] || 0) >= MAX_LEVEL)),
    style5: (p.gear || []).length - 5 >= 5, style15: (p.gear || []).length - 5 >= 15,
    daily1: (s.dailies || 0) >= 1, streak3: (s.streak || 0) >= 3, rich: p.coins >= 10000,
  };
  return TROPHIES.filter((t) => checks[t.id] && !has(t.id));
}

// ---------------------------------------------------------------------------------- daily challenge
export function today() { return new Date().toLocaleDateString("en-CA"); }
function hash(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
/** The same challenge for everyone on the same day. */
export function dailyEvent(date = today()) {
  let h = hash("racingstars" + date);
  const pick = (arr) => { const v = arr[h % arr.length]; h = Math.floor(h / arr.length) + 7919; return v; };
  const R = pick(REGIONS);
  const mode = pick(["race", "time", "drift", "coins", "elim", "race"]);
  const time = pick(["day", "sunset", "night", "day"]);
  const weather = pick(["clear", "clear", "rain", "typhoon"]);
  const tierIdx = 1;
  const T = TIERS[tierIdx];
  const ev = {
    id: "daily-" + date, daily: true, date, region: R.id, track: R.track, tier: T.id, tierIdx, n: 0, mode, time, weather,
    difficulty: "medium", mult: 2, laps: mode === "time" ? 3 : mode === "drift" || mode === "coins" ? 2 : mode === "elim" ? 9 : 3,
    name: `Daily ${MODES[mode].name}`,
    rivals: mode === "race" || mode === "elim" ? T.rivals.map((car) => ({ car })) : [],
  };
  const ref = REF[R.track];
  if (mode === "time") { const g = ref.lap * 1.0; ev.goals = [g * 1.14, g * 1.06, g]; }
  if (mode === "drift") { const g = Math.round((ref.drift * 1.1 * ev.laps) / 50) * 50; ev.goals = [Math.round(g * 0.35 / 50) * 50, Math.round(g * 0.65 / 50) * 50, g]; }
  if (mode === "coins") { ev.coinCount = 40; ev.goals = [20, 30, 37]; }
  return ev;
}
export const DAILY_REWARD = 250;

export { carById };
