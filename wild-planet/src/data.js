// Campaign, weapons, gear, trophies.
export const TYPES = {
  track: { icon: "🐾", name: "Track the beast", text: "Follow your companion, scan 3 glowing trails, then face a young giant.", s3: "Finish in under 3 minutes", par: 180 },
  cells: { icon: "🔋", name: "Power run", text: "Your ship lost its energy cells. Collect all 8 before time runs out!", s3: "Finish with 45 seconds left", par: 0 },
  nests: { icon: "🥚", name: "Nest breaker", text: "Destroy 4 nests before they hatch too many creatures.", s3: "Finish in under 4 minutes", par: 240 },
  safari: { icon: "📷", name: "Creature safari", text: "Wear your goggles (G) and keep the crosshair on 5 creatures to scan them. Don't scare them by getting too close!", s3: "Finish without defeating any creature", par: 0 },
  night: { icon: "🌙", name: "Survive the night", text: "Protect the ship's power core until sunrise. Use your goggles!", s3: "Keep the core above 80%", par: 0 },
  rescue: { icon: "🐶", name: "Lost pups", text: "3 pups are trapped in cages. Free them and lead them back to the ship.", s3: "Finish in under 5 minutes", par: 300 },
  alpha: { icon: "💥", name: "Alpha hunt", text: "Three giant alphas lead the packs. Track down and defeat each one.", s3: "Finish in under 5 minutes", par: 300 },
  shadow: { icon: "👁️", name: "Shadow hunt", text: "Invisible stalkers roam in the dark. Only your goggles (G) can show them.", s3: "Finish in under 4 minutes", par: 240 },
  horde: { icon: "🌊", name: "Hold the line", text: "Defeat 6 waves of creatures. Each wave is bigger.", s3: "Never get knocked out", par: 0 },
  hunt: { icon: "👑", name: "Boss hunt", text: "Defeat the giant. Break its glowing crystals to make it dizzy!", s3: "Never get knocked out", par: 0 },
  endless: { icon: "♾️", name: "Endless hunt", text: "How many waves can you survive? Beat your family's best!", s3: "", par: 0 },
};
export const CAMPAIGN = ["track", "cells", "nests", "safari", "night", "rescue", "alpha", "shadow", "horde", "hunt"];
export const GATES = [0, 12, 28, 46, 66]; // stars needed to open each planet
export const TOTAL_STARS = 5 * 10 * 3 * 2;

export const WEAPONS = [
  { id: "pulse", icon: "🔫", name: "Pulse rifle", text: "Fast and accurate. A good friend.", cost: 0, dmg: 16, cd: 0.25, heat: 0.05, bars: [3, 4, 5] },
  { id: "scatter", icon: "💢", name: "Scatter blaster", text: "Huge damage up close. Hits a whole pack.", cost: 1500, dmg: 58, cd: 0.72, heat: 0.15, range: 17, bars: [5, 2, 2] },
  { id: "frost", icon: "❄️", name: "Frost thrower", text: "Slows creatures, then freezes them solid.", cost: 3500, dmg: 9.5, cd: 0.12, heat: 0.026, range: 32, bars: [3, 5, 3] },
  { id: "rocket", icon: "🚀", name: "Boom launcher", text: "Big explosions. Don't stand too close!", cost: 7000, dmg: 105, cd: 1.15, heat: 0.24, bars: [5, 1, 4] },
  { id: "star", icon: "🌟", name: "Star beam", text: "A beam of starlight that never stops.", cost: 14000, dmg: 9.5, cd: 0.07, heat: 0.017, bars: [5, 5, 5] },
];
export const GEAR = [
  { id: "rifle", icon: "🔧", name: "Weapon power", text: "All weapons hit harder" },
  { id: "armour", icon: "🛡️", name: "Armour", text: "+30 health per level" },
  { id: "goggles", icon: "🥽", name: "Goggles", text: "Clearer view. Level 1 highlights creatures" },
  { id: "jet", icon: "👟", name: "Jet boots", text: "Fly longer and refill faster" },
  { id: "stun", icon: "⚡", name: "Stun blaster", text: "Longer stun, quicker recharge" },
  { id: "bomb", icon: "💣", name: "Plasma grenades", text: "Carry one more per level" },
  { id: "pup", icon: "🦴", name: "Companion training", text: "Stronger bite, collects more crystals" },
];
export const GEAR_COST = [300, 900, 2000, 4000, 7500];
export const CHARMS = [
  { id: "none", icon: "🚫", name: "None", cost: 0 }, { id: "scarf", icon: "🧣", name: "Red scarf", cost: 300 }, { id: "cap", icon: "🧢", name: "Explorer cap", cost: 700 },
  { id: "visor", icon: "😎", name: "Cyber visor", cost: 1500 }, { id: "jetpack", icon: "🚀", name: "Mini jetpack", cost: 3000 }, { id: "wings", icon: "🪽", name: "Star wings", cost: 6000 }, { id: "crown", icon: "👑", name: "Royal crown", cost: 9000 },
];
export const MODS = {
  none: ["", ""], giants: ["🦖 Giants", "Creatures are huge"], lowgrav: ["🌌 Low gravity", "Jump sky high"], dark: ["🌑 Darkness", "It's pitch black"], meteors: ["☄️ Meteor storm", "Watch the red circles"], swift: ["💨 Swift", "Creatures are faster"],
};
export const CREATURES = {
  skitter: ["Skitter", "Small, fast lizards that hunt in packs. Alone they are nervous."], bat: ["Gloomwing", "Flies at night and dives at its target. Hates bright light."], spitter: ["Bogspitter", "Throws glowing slime from far away. Keep moving!"],
  rammer: ["Ironhide", "Armoured and grumpy. It charges in a straight line, so step sideways."], stalker: ["Shade stalker", "Bends light to turn invisible. Goggles reveal it."], crawler: ["Skulk spider", "Climbs anything and leaps when close."],
  hyena: ["Cackler", "Laughs before it attacks. The pack circles you, then one rushes in. Watch your back!"], snake: ["Duskviper", "Coils up, then strikes in a flash. Its bite is poisonous: pet your companion (V) to cure it."],
  scorpion: ["Stingtail", "Tough armour. When its glowing tail lifts, step back: the sting is poisonous."], croc: ["Marshjaw", "Looks slow and sleepy. Then its huge jaws open and it lunges."],
  boss0: ["Thornback", "Giant of Verdania. Charges, and its stomp shakes the ground."], boss1: ["Cindermaw", "Giant of Embera. Breathes a fan of fireballs."], boss2: ["Frostfang", "Giant of Frostholm. Leaps across the ice and throws shards."],
  boss3: ["Gloomweaver", "Giant of Umbra. Shoots sticky webs and calls its young."], boss4: ["Prism Wyrm", "Giant of Crystara. Rules the sky. Break its crystals to bring it down."],
};
const S = (k, n) => (p) => [p.stats[k] || 0, n];
const kills = (k, n) => (p) => [p.book[k] || 0, n];
export const TROPHIES = [
  ["🐾", "First hunt", "Complete a mission", S("missions", 1)], ["🎖️", "Explorer", "Complete 10 missions", S("missions", 10)], ["🏅", "Veteran", "Complete 50 missions", S("missions", 50)], ["🏆", "Unstoppable", "Complete 150 missions", S("missions", 150)],
  ["🌿", "Jungle hero", "Defeat Thornback", kills("boss0", 1)], ["🔥", "Fire tamer", "Defeat Cindermaw", kills("boss1", 1)], ["❄️", "Ice breaker", "Defeat Frostfang", kills("boss2", 1)], ["🕸️", "Web cutter", "Defeat Gloomweaver", kills("boss3", 1)], ["🐉", "Dragon rider", "Defeat Prism Wyrm", kills("boss4", 1)],
  ["🦎", "Pack breaker", "Defeat 100 Skitters", kills("skitter", 100)], ["🦇", "Lights out", "Defeat 60 Gloomwings", kills("bat", 60)], ["🐸", "Splat!", "Defeat 50 Bogspitters", kills("spitter", 50)], ["🦏", "Olé!", "Defeat 40 Ironhides", kills("rammer", 40)], ["👁️", "I see you", "Defeat 40 Shade stalkers", kills("stalker", 40)], ["🕷️", "Not scared", "Defeat 80 Skulk spiders", kills("crawler", 80)],
  ["😂", "Last laugh", "Defeat 60 Cacklers", kills("hyena", 60)], ["🐍", "Snake charmer", "Defeat 50 Duskvipers", kills("snake", 50)], ["🦂", "Sting operation", "Defeat 40 Stingtails", kills("scorpion", 40)], ["🐊", "See you later", "Defeat 40 Marshjaws", kills("croc", 40)],
  ["📖", "Zoologist", "Defeat every kind of creature", (p) => [Object.keys(CREATURES).filter((k) => p.book[k]).length, Object.keys(CREATURES).length]],
  ["💎", "Crystal finder", "Earn 5,000 crystals", S("earned", 5000)], ["💰", "Crystal king", "Earn 50,000 crystals", S("earned", 50000)], ["💠", "Weak spot", "Break 25 boss crystals", S("crystals", 25)], ["🔨", "Crystal crusher", "Break 100 boss crystals", S("crystals", 100)],
  ["❤️", "Best friends", "Pet your companion 25 times", S("pets", 25)], ["🐕", "Good dog", "Your companion bites 200 times", S("bites", 200)], ["🐶", "Pup rescuer", "Rescue 15 pups", S("pups", 15)], ["📷", "Photographer", "Scan 25 creatures", S("scans", 25)], ["🥚", "Egg-cellent", "Destroy 20 nests", S("nests", 20)],
  ["🌅", "Early bird", "Survive 5 nights", S("nights", 5)], ["🌊", "Wave 10", "Reach wave 10 in Endless hunt", S("endless", 10)], ["🌪️", "Wave 20", "Reach wave 20 in Endless hunt", S("endless", 20)], ["📅", "Daily hunter", "Complete 5 daily hunts", S("daily", 5)], ["🗓️", "Every day", "Complete 25 daily hunts", S("daily", 25)],
  ["🔫", "Collector", "Own all 5 weapons", (p) => [p.weapons.length, 5]], ["⚙️", "Fully loaded", "Upgrade all gear to the maximum", (p) => [Object.values(p.gear).reduce((a, b) => a + b, 0), 35]], ["⭐", "Star hunter", "Earn 75 stars", (p) => [stars(p), 75]], ["🌟", "Planet guardian", "Earn 150 stars", (p) => [stars(p), 150]], ["👑", "Living legend", "Earn 300 stars", (p) => [stars(p), 300]],
];
export const stars = (p) => Object.values(p.stars).reduce((a, b) => a + b, 0);
export const RANKS = [[0, "Rookie"], [10, "Scout"], [30, "Tracker"], [60, "Ranger"], [100, "Hunter"], [150, "Master hunter"], [210, "Planet guardian"], [280, "Living legend"]];
export const rank = (p) => RANKS.filter((r) => stars(p) >= r[0]).pop()[1];
