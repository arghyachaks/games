// Campaign, weapons, upgrades, trophies and ranks.
export const TYPES = {
  rings: { icon: "🛫", name: "Flight school", mode: "fly", text: "Fly through the glowing rings, then shoot down the practice drones.", s3: "Finish in under 2 minutes 30", par: 150 },
  dogfight: { icon: "✈️", name: "Dogfight", mode: "fly", text: "Robot drones are over the city. Shoot them all down.", s3: "Keep the city above 90%" },
  shield: { icon: "🛡️", name: "Sky shield", mode: "defend", text: "Missiles are coming! Click each one to launch an interceptor. Build defences between waves.", s3: "Keep the city above 85%" },
  strike: { icon: "🎯", name: "Precision strike", mode: "fly", text: "Destroy the robot tanks and missile trucks hiding in the streets. Don't hit the buildings!", s3: "Don't damage the city at all" },
  recon: { icon: "📡", name: "Silent recon", mode: "fly", text: "Scan 5 robot sites: keep each one in the centre of your camera. Stay out of the red radar domes.", s3: "Never set off the alarm" },
  deliver: { icon: "🚁", name: "Medicine run", mode: "fly", text: "A storm has cut the roads. Carry 3 medical pods from the base to the marked rooftops.", s3: "Finish in under 4 minutes", par: 240 },
  siege: { icon: "🚨", name: "City under siege", mode: "defend", text: "Six big waves, with drone swarms and bombers. Build strong defences.", s3: "Keep the city above 75%" },
  escort: { icon: "🚛", name: "Convoy escort", mode: "fly", text: "Protect 3 supply trucks until they have crossed the city.", s3: "Save all 3 trucks" },
  launchers: { icon: "🚀", name: "Launcher hunt", mode: "fly", text: "5 missile launchers are counting down outside the city. Destroy them before they fire!", s3: "Don't let any missile hit the city" },
  boss: { icon: "👑", name: "Boss battle", mode: "fly", text: "Destroy its guns first. Then the shield drops and you can hit the glowing core!", s3: "Never lose your drone" },
  endless: { icon: "♾️", name: "Endless shield", mode: "defend", text: "Wave after wave. How long can your city stand? Beat your family's best!", s3: "" },
  free: { icon: "🌆", name: "Free flight", mode: "fly", text: "No enemies, no timer. Explore the city.", s3: "" },
};
export const CAMPAIGN = ["rings", "dogfight", "shield", "strike", "recon", "deliver", "siege", "escort", "launchers", "boss"];
export const GATES = [0, 12, 28, 46, 66], TOTAL_STARS = 300;
export const WEAPONS = [
  { id: "pulse", icon: "🔫", name: "Pulse cannon", text: "Fast and never runs out. Watch the heat.", cost: 0, dmg: 15, cd: 0.11, heat: 0.028, bars: [2, 5, 3] }, { id: "seeker", icon: "🚀", name: "Seeker missiles", text: "Hold your aim until it locks, then fire.", cost: 0, dmg: 95, cd: 0.35, bars: [4, 2, 5] },
  { id: "eagle", icon: "🦅", name: "Eagle Eye", text: "You steer this missile yourself, from its own camera!", cost: 1500, dmg: 300, cd: 1, bars: [5, 1, 5] }, { id: "swarm", icon: "🐝", name: "Swarm pod", text: "Releases 8 tiny drones that hunt by themselves.", cost: 4500, dmg: 42, cd: 9, bars: [4, 3, 4] }, { id: "emp", icon: "⚡", name: "EMP burst", text: "Switches off every robot nearby.", cost: 9000, dmg: 45, cd: 15, bars: [3, 1, 3] },
];
export const UPGRADES = [
  { id: "power", icon: "💥", name: "Weapon power", text: "All drone weapons hit harder" }, { id: "armour", icon: "🛡️", name: "Armour", text: "+25 hull strength per level" }, { id: "engine", icon: "🌀", name: "Engines", text: "Faster and quicker to turn" }, { id: "battery", icon: "🔋", name: "Battery", text: "Longer boost, faster recharge" },
  { id: "racks", icon: "📦", name: "Missile racks", text: "Carry more missiles, reload faster" }, { id: "flares", icon: "✨", name: "Flares", text: "One more flare per level" }, { id: "grid", icon: "🏙️", name: "City defence grid", text: "Interceptors reload faster, more energy to build" },
];
export const UP_COST = [300, 900, 2000, 4000, 7500];
export const DEFENCES = [
  { id: "lance", icon: "🚀", name: "Lance battery", text: "Long range. Stops anything, even heavy missiles.", cost: 120 }, { id: "hornet", icon: "🐝", name: "Hornet battery", text: "Lots of small rockets. Great against drones.", cost: 90 }, { id: "laser", icon: "🔆", name: "Laser tower", text: "Fires by itself at anything close.", cost: 150 }, { id: "radar", icon: "📡", name: "Radar", text: "Nearby batteries reload 40% faster.", cost: 80 }, { id: "shield", icon: "🔵", name: "Shield dome", text: "Blocks hits on the area around it.", cost: 130 },
];
export const MODS = { none: ["", ""], fog: ["🌫️ Storm", "Lightning and heavy rain"], night: ["🌙 Blackout", "Pitch dark: use thermal (T)"], swarm: ["🐝 Swarm day", "Twice as many small drones"], turbo: ["⚡ Turbo", "Everything is faster"], iron: ["🔩 Iron army", "Robots are tougher, prizes are bigger"] };
export const BOOK = {
  gnat: ["Gnat", "Tiny drone that attacks in swarms. One burst is enough."], kite: ["Kite", "Fast fighter drone. Turn inside it, and use flares against its missiles."], bomber: ["Anvil", "Slow, heavy bomber. Stop it before it reaches the towers."], tank: ["Crawler", "Robot tank. Attack from above: its gun is slow to turn."], sam: ["Viper truck", "Fires homing missiles at you. Press R for flares, or hide behind a building."],
  brute: ["Ironclad", "A robot soldier as tall as a house. Transform (X) and fight it on the street, or circle above it."], ghost: ["Wraith", "An invisible drone. The thermal camera (T) gives it away."],
  launcher: ["Hammer launcher", "Counts down and fires a heavy missile at the city. Hit it first!"], radar: ["Watcher", "Radar tower. It raises the alarm if you fly through its dome."], boat: ["Shark", "Patrol boat. Stay moving and dive on it."],
  boss0: ["Colossus", "A walking fortress. Its core hangs underneath: fly below it."], boss1: ["Hive Carrier", "A flying base that releases swarms. The core is under its belly."], boss2: ["Stormwing", "A huge, fast flying wing. Chase it and hit the core on its back."], boss3: ["Leviathan", "A robot battleship. Shoot down the missiles it fires at the city."], boss4: ["Titan Core", "The brain of the robot army. Six guns protect its core."],
};
const S = (k, n) => (p) => [p.stats[k] || 0, n], K = (k, n) => (p) => [p.book[k] || 0, n]; export const stars = (p) => Object.values(p.stars).reduce((a, b) => a + b, 0);
export const TROPHIES = [
  ["🛫", "First wings", "Complete a mission", S("missions", 1)], ["🎖️", "Pilot", "Complete 10 missions", S("missions", 10)], ["🏅", "Squadron leader", "Complete 50 missions", S("missions", 50)], ["🏆", "Sky marshal", "Complete 150 missions", S("missions", 150)],
  ["🤖", "Giant slayer", "Defeat Colossus", K("boss0", 1)], ["🐝", "Hive breaker", "Defeat Hive Carrier", K("boss1", 1)], ["⛈️", "Storm chaser", "Defeat Stormwing", K("boss2", 1)], ["🚢", "Ship sinker", "Defeat Leviathan", K("boss3", 1)], ["🧠", "Unplugged", "Defeat Titan Core", K("boss4", 1)],
  ["🦟", "Bug spray", "Destroy 150 Gnats", K("gnat", 150)], ["🪁", "Cut the string", "Destroy 60 Kites", K("kite", 60)], ["💣", "Anvil breaker", "Destroy 25 Anvils", K("bomber", 25)], ["🛞", "Tank buster", "Destroy 50 Crawlers", K("tank", 50)], ["🐍", "Snake eyes", "Destroy 30 Viper trucks", K("sam", 30)], ["🦾", "Heavyweight", "Destroy 20 Ironclads", K("brute", 20)], ["👻", "Ghost hunter", "Destroy 25 Wraiths", K("ghost", 25)], ["🔄", "More than a drone", "Transform 30 times", S("morphs", 30)], ["🦶", "Big stomp", "Hit 15 robots with a stomp", S("stomps", 15)], ["⏱️", "Just in time", "Destroy 20 launchers", K("launcher", 20)],
  ["🎯", "Sharp eye", "Hit 50 targets with Seekers", S("seeker", 50)], ["🦅", "Eagle pilot", "Hit 20 targets with Eagle Eye", S("eagle", 20)], ["✨", "Nice try!", "Trick 25 missiles with flares", S("flared", 25)], ["🛡️", "Interceptor", "Shoot down 100 missiles in defence", S("intercepts", 100)], ["🏰", "Iron dome", "Shoot down 500 missiles in defence", S("intercepts", 500)], ["🏗️", "Engineer", "Build 40 defences", S("built", 40)], ["💯", "Not a scratch", "Finish a defence mission with the city at 100%", S("perfect", 1)],
  ["📸", "Spy drone", "Scan 25 robot sites", S("scans", 25)], ["💊", "Life saver", "Deliver 15 medical pods", S("pods", 15)], ["🚛", "Road guard", "Save 15 supply trucks", S("trucks", 15)], ["💠", "Ring master", "Fly through 100 rings", S("rings", 100)],
  ["🌊", "Wave 10", "Reach wave 10 in Endless shield", S("endless", 10)], ["🌪️", "Wave 20", "Reach wave 20 in Endless shield", S("endless", 20)], ["📅", "Daily duty", "Complete 5 daily missions", S("daily", 5)], ["🗓️", "Always ready", "Complete 25 daily missions", S("daily", 25)],
  ["🪙", "Saver", "Earn 5,000 credits", S("earned", 5000)], ["💰", "Rich pilot", "Earn 50,000 credits", S("earned", 50000)], ["🚁", "Full hangar", "Own all 6 drones", (p) => [p.drones.length, 6]], ["🔫", "Full arsenal", "Own all 5 weapons", (p) => [p.weapons.length, 5]], ["⚙️", "Maxed out", "Buy every upgrade", (p) => [Object.values(p.up).reduce((a, b) => a + b, 0), 35]],
  ["⭐", "Rising star", "Earn 75 stars", (p) => [stars(p), 75]], ["🌟", "City hero", "Earn 150 stars", (p) => [stars(p), 150]], ["👑", "Sky Guardian", "Earn 300 stars", (p) => [stars(p), 300]],
];
export const RANKS = [[0, "Cadet"], [10, "Pilot"], [30, "Lieutenant"], [60, "Captain"], [100, "Major"], [150, "Commander"], [210, "Air marshal"], [280, "Sky Guardian"]]; export const rank = (p) => RANKS.filter((r) => stars(p) >= r[0]).pop()[1];

