// Driver avatars: an illustrated head-and-shoulders portrait drawn as SVG, built from layers:
// background, hair (back), outfit, neck, face (skin, eyes, brows, nose, mouth), hair (front), headwear, eyewear, extras.
// The "look" (skin, hair, eyes) is free to change. Driver gear (outfits, caps, glasses, extras, backgrounds) is
// bought with coins in the Driver Locker.

export const SKINS = ["#f6d7c3", "#eec1a0", "#d9a27c", "#b97a56", "#8d5a3b", "#5e3b28"];
export const HAIR_COLORS = ["#1c1714", "#3b2a20", "#6b4528", "#b07a3b", "#e3c27a", "#a8452c", "#f2f2f2", "#ff6fb5", "#58a6ff", "#9b5de5", "#3ddc97"];
export const EYE_COLORS = ["#4a2e1f", "#6b4a2b", "#3a6ea5", "#4c8b5a", "#7b8794"];
export const HAIR_STYLES = [
  ["crop", "Short crop"], ["curtain", "Curtains"], ["wolf", "Wolf cut"], ["buzz", "Buzz"], ["curly", "Curly"],
  ["long", "Long"], ["pony", "Ponytail"], ["buns", "Space buns"], ["braids", "Braids"], ["bob", "Bob"],
];

// slot: outfit | head | eyes | extra | bg
export const GEAR = [
  // outfits
  { id: "tee_white", slot: "outfit", name: "White tee", price: 0, kind: "tee", c: "#f1f1f1", c2: "#d8d8d8" },
  { id: "tee_black", slot: "outfit", name: "Black tee", price: 0, kind: "tee", c: "#22252b", c2: "#111" },
  { id: "tee_graphic", slot: "outfit", name: "Smiley oversized tee", price: 250, kind: "tee", c: "#ffd60a", c2: "#e0b800", graphic: "smile" },
  { id: "hoodie_grey", slot: "outfit", name: "Grey hoodie", price: 400, kind: "hoodie", c: "#9aa0a8", c2: "#7c828a" },
  { id: "hoodie_purple", slot: "outfit", name: "Lilac hoodie", price: 450, kind: "hoodie", c: "#b388ff", c2: "#9466e6" },
  { id: "track_green", slot: "outfit", name: "Retro tracksuit", price: 600, kind: "track", c: "#2b9348", c2: "#1f6e35" },
  { id: "varsity", slot: "outfit", name: "Varsity jacket", price: 800, kind: "varsity", c: "#9d0208", c2: "#f1f1f1" },
  { id: "puffer", slot: "outfit", name: "Puffer jacket", price: 1000, kind: "puffer", c: "#ff7b00", c2: "#d96500" },
  { id: "suit_red", slot: "outfit", name: "Red race suit", price: 1200, kind: "suit", c: "#d62828", c2: "#f1f1f1" },
  { id: "suit_blue", slot: "outfit", name: "Blue race suit", price: 1200, kind: "suit", c: "#1d4ed8", c2: "#ffd60a" },
  { id: "tech", slot: "outfit", name: "Neon tech jacket", price: 1800, kind: "tech", c: "#16181d", c2: "#00f5d4" },
  { id: "suit_gold", slot: "outfit", name: "Champion gold suit", price: 6000, kind: "suit", c: "#e0a800", c2: "#111", gold: true },
  // headwear
  { id: "cap_black", slot: "head", name: "Black cap", price: 200, kind: "cap", c: "#1b1d22", c2: "#ffffff" },
  { id: "cap_team", slot: "head", name: "Team cap", price: 300, kind: "cap", c: "#d62828", c2: "#ffd60a" },
  { id: "cap_back", slot: "head", name: "Backwards cap", price: 300, kind: "capback", c: "#1d4ed8", c2: "#fff" },
  { id: "beanie", slot: "head", name: "Beanie", price: 250, kind: "beanie", c: "#2a9d8f", c2: "#21867a" },
  { id: "bucket", slot: "head", name: "Bucket hat", price: 400, kind: "bucket", c: "#f2e8cf", c2: "#d9ccb0" },
  { id: "phones", slot: "head", name: "Headphones", price: 450, kind: "phones", c: "#f1f1f1", c2: "#ff6fb5" },
  { id: "headset", slot: "head", name: "Gaming headset", price: 750, kind: "headset", c: "#16181d", c2: "#00f5d4" },
  { id: "helmet", slot: "head", name: "Racing helmet", price: 1500, kind: "helmet", c: "#f1f1f1", c2: "#d62828" },
  { id: "helmet_gold", slot: "head", name: "Gold helmet", price: 5000, kind: "helmet", c: "#e0a800", c2: "#111", gold: true },
  // eyewear
  { id: "round", slot: "eyes", name: "Round glasses", price: 200, kind: "round", c: "#1b1d22" },
  { id: "shades", slot: "eyes", name: "Sunglasses", price: 300, kind: "shades", c: "#111" },
  { id: "shield", slot: "eyes", name: "Mirror shield shades", price: 600, kind: "shield", c: "#7b2cbf" },
  { id: "led", slot: "eyes", name: "LED glasses", price: 900, kind: "led", c: "#00f5d4" },
  // extras
  { id: "freckles", slot: "extra", name: "Freckles", price: 0, kind: "freckles" },
  { id: "sticker", slot: "extra", name: "Star face sticker", price: 150, kind: "sticker", c: "#ffd60a" },
  { id: "earring", slot: "extra", name: "Silver earring", price: 250, kind: "earring", c: "#d9dde3" },
  { id: "chain", slot: "extra", name: "Silver chain", price: 600, kind: "chain", c: "#d9dde3" },
  { id: "chain_gold", slot: "extra", name: "Gold chain", price: 2500, kind: "chain", c: "#f5c518" },
  // backgrounds
  { id: "bg_sky", slot: "bg", name: "Sky blue", price: 0, kind: "plain", c: "#4cc9f0", c2: "#3a86ff" },
  { id: "bg_pink", slot: "bg", name: "Bubblegum", price: 0, kind: "plain", c: "#ff8fab", c2: "#c77dff" },
  { id: "bg_garage", slot: "bg", name: "Garage", price: 200, kind: "garage" },
  { id: "bg_checker", slot: "bg", name: "Chequered flag", price: 400, kind: "checker" },
  { id: "bg_neon", slot: "bg", name: "Neon Tokyo", price: 700, kind: "neon" },
  { id: "bg_podium", slot: "bg", name: "Podium lights", price: 1200, kind: "podium" },
  { id: "bg_galaxy", slot: "bg", name: "Galaxy", price: 2000, kind: "galaxy" },
];
export const gearById = (id) => GEAR.find((g) => g.id === id) || null;
export const SLOTS = [["outfit", "Outfits"], ["head", "Headwear"], ["eyes", "Eyewear"], ["extra", "Extras"], ["bg", "Backgrounds"]];
export const FREE_GEAR = GEAR.filter((g) => g.price === 0).map((g) => g.id);

/** A starting look made from the name, so old racers get a face too. */
export function defaultLook(seed = "racer") {
  let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const hair = HAIR_STYLES[(h >>> 3) % HAIR_STYLES.length][0]; // >>> keeps it positive
  return { face: faceFor(hair), skin: h % SKINS.length, hair, hairColor: (h >>> 7) % 6, eyes: (h >>> 11) % EYE_COLORS.length };
}
// ready-made drivers to pick from (then change anything you like)
export const PRESETS = [
  { face: "m", skin: 1, hair: "curtain", hairColor: 1, eyes: 0 }, { face: "m", skin: 3, hair: "curly", hairColor: 0, eyes: 0 },
  { face: "m", skin: 0, hair: "wolf", hairColor: 4, eyes: 2 }, { face: "m", skin: 4, hair: "buzz", hairColor: 0, eyes: 1 },
  { face: "m", skin: 2, hair: "crop", hairColor: 0, eyes: 0 }, { face: "m", skin: 5, hair: "curly", hairColor: 0, eyes: 0 },
  { face: "m", skin: 1, hair: "wolf", hairColor: 8, eyes: 3 }, { face: "m", skin: 2, hair: "curtain", hairColor: 6, eyes: 4 },
  { face: "f", skin: 1, hair: "long", hairColor: 1, eyes: 0 }, { face: "f", skin: 3, hair: "braids", hairColor: 0, eyes: 0 },
  { face: "f", skin: 0, hair: "pony", hairColor: 4, eyes: 2 }, { face: "f", skin: 2, hair: "bob", hairColor: 0, eyes: 1 },
  { face: "f", skin: 4, hair: "buns", hairColor: 0, eyes: 0 }, { face: "f", skin: 1, hair: "long", hairColor: 7, eyes: 3 },
  { face: "f", skin: 5, hair: "curly", hairColor: 0, eyes: 0 }, { face: "f", skin: 2, hair: "buns", hairColor: 9, eyes: 4 },
];
export const FACES = [["m", "Boy"], ["f", "Girl"]];
/** a sensible face for looks saved before faces could be chosen */
export function faceFor(hair) { return ["crop", "curtain", "wolf", "buzz", "curly"].includes(hair) ? "m" : "f"; }
export function defaultWear() { return { outfit: "tee_white", head: null, eyes: null, extra: null, bg: "bg_sky" }; }

// ------------------------------------------------------------------------------------------ drawing
let uid = 0;
const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
};

function background(g, id) {
  if (!g) return `<rect width="200" height="200" fill="#4cc9f0"/>`;
  switch (g.kind) {
    case "plain": return `<defs><linearGradient id="${id}bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${g.c}"/><stop offset="1" stop-color="${g.c2}"/></linearGradient></defs><rect width="200" height="200" fill="url(#${id}bg)"/>`;
    case "garage": return `<rect width="200" height="200" fill="#4a4f57"/>${[0, 1, 2, 3, 4, 5].map((k) => `<rect x="0" y="${k * 22}" width="200" height="2" fill="#5c626b"/>`).join("")}<rect y="130" width="200" height="70" fill="#2b2f35"/>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<rect x="${k * 32 - 6}" y="130" width="16" height="6" fill="#f2c94c"/>`).join("")}`;
    case "checker": return `<rect width="200" height="200" fill="#f1f1f1"/>${Array.from({ length: 64 }, (_, k) => ((k % 8) + Math.floor(k / 8)) % 2 ? `<rect x="${(k % 8) * 25}" y="${Math.floor(k / 8) * 25}" width="25" height="25" fill="#1b1d22"/>` : "").join("")}<rect width="200" height="200" fill="rgba(255,255,255,0.25)"/>`;
    case "neon": return `<defs><linearGradient id="${id}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#240046"/><stop offset="1" stop-color="#ff006e"/></linearGradient></defs><rect width="200" height="200" fill="url(#${id}bg)"/>${[[10, 60, 22], [36, 90, 18], [58, 40, 26], [140, 70, 24], [166, 30, 20], [186, 85, 18]].map(([x, h, w]) => `<rect x="${x}" y="${200 - h - 60}" width="${w}" height="${h + 60}" fill="#10002b"/><rect x="${x + 4}" y="${200 - h - 50}" width="${w - 8}" height="3" fill="#00f5d4" opacity=".8"/>`).join("")}<text x="20" y="40" font-size="14" font-weight="900" fill="#ff6fb5" font-family="sans-serif">東京</text>`;
    case "podium": return `<defs><radialGradient id="${id}bg" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#e0a800"/><stop offset="1" stop-color="#7a4b00"/></radialGradient></defs><rect width="200" height="200" fill="url(#${id}bg)"/>${Array.from({ length: 12 }, (_, k) => `<path d="M100 60 L${100 + 200 * Math.cos(k * 0.52)} ${60 + 200 * Math.sin(k * 0.52)} L${100 + 200 * Math.cos(k * 0.52 + 0.18)} ${60 + 200 * Math.sin(k * 0.52 + 0.18)} Z" fill="#fff" opacity=".18"/>`).join("")}`;
    case "galaxy": return `<defs><radialGradient id="${id}bg" cx=".3" cy=".3" r="1"><stop offset="0" stop-color="#7b2cbf"/><stop offset=".6" stop-color="#240046"/><stop offset="1" stop-color="#03001c"/></radialGradient></defs><rect width="200" height="200" fill="url(#${id}bg)"/>${Array.from({ length: 40 }, (_, k) => `<circle cx="${(k * 73) % 200}" cy="${(k * 41) % 200}" r="${(k % 3) * 0.6 + 0.5}" fill="#fff" opacity="${0.4 + (k % 4) * 0.15}"/>`).join("")}<circle cx="160" cy="38" r="14" fill="#ffb3c6"/><ellipse cx="160" cy="38" rx="24" ry="5" fill="none" stroke="#ffe5ec" stroke-width="2"/>`;
  }
  return "";
}

function hairBack(style, c, id) {
  const d = shade(c, 0.75);
  switch (style) {
    case "long": return `<path d="M58 80 C52 120 54 160 62 182 L138 182 C146 160 148 120 142 80 C138 50 62 50 58 80 Z" fill="url(#${id}hair)"/>`;
    case "bob": return `<path d="M60 82 C56 106 60 124 70 132 L130 132 C140 124 144 106 140 82 C136 50 64 50 60 82 Z" fill="url(#${id}hair)"/>`;
    case "pony": return `<path d="M128 70 C160 80 162 130 150 160 C146 140 144 110 126 92 Z" fill="${d}"/>`;
    case "braids": return [-1, 1].map((s) => `<g fill="${c}" stroke="${d}" stroke-width="1.5">${[0, 1, 2, 3, 4, 5].map((k) => `<ellipse cx="${100 + s * 40}" cy="${112 + k * 12}" rx="7" ry="7.5"/>`).join("")}</g>`).join("");
    case "curly": return `<g fill="${d}">${[[62, 92], [138, 92], [60, 110], [140, 110]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12"/>`).join("")}</g>`;
  }
  return "";
}

function hairFront(style, c, id) {
  const d = shade(c, 0.7), l = shade(c, 1.35);
  const fill = `url(#${id}hair)`;
  switch (style) {
    case "crop": return `<path d="M64 86 C60 52 80 38 100 38 C122 38 142 52 136 86 C132 68 122 60 100 61 C80 60 68 68 64 86 Z" fill="${fill}"/><path d="M80 50 C90 46 110 46 122 52" stroke="${l}" stroke-width="2" fill="none" opacity=".5"/>`;
    case "curtain": return `<path d="M63 90 C58 50 80 36 100 36 C120 36 142 50 137 90 C134 74 128 66 118 62 C112 72 104 76 100 60 C96 76 88 72 82 62 C72 66 66 74 63 90 Z" fill="${fill}"/><path d="M100 46 C98 60 92 70 80 80 C86 66 90 56 100 46 Z M100 46 C102 60 108 70 120 80 C114 66 110 56 100 46 Z" fill="${d}"/>`;
    case "wolf": return `<path d="M60 104 C54 60 76 34 100 34 C126 34 148 58 140 104 L136 92 L134 108 L128 84 C124 74 120 70 116 76 L112 64 L106 74 L100 62 L94 74 L88 64 L84 76 C80 70 76 74 72 84 L66 108 L64 92 Z" fill="${fill}"/><path d="M76 46 L84 58 M100 40 L100 54 M122 46 L114 58" stroke="${l}" stroke-width="2" opacity=".5"/>`;
    case "buzz": return `<path d="M66 84 C64 56 80 46 100 46 C120 46 136 56 134 84 C130 68 120 60 100 60 C80 60 70 68 66 84 Z" fill="${c}" opacity=".8"/>`;
    case "curly": return `<g fill="${fill}">${[[70, 64, 15], [84, 50, 16], [100, 44, 17], [116, 50, 16], [130, 64, 15], [64, 80, 12], [136, 80, 12], [92, 62, 12], [108, 62, 12]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g><g fill="${l}" opacity=".35">${[[84, 46], [104, 40], [120, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/>`).join("")}</g>`;
    case "long": return `<path d="M62 100 C56 54 80 36 102 36 C124 36 144 54 138 100 C134 80 124 64 110 58 C96 70 80 70 70 64 C66 74 64 86 62 100 Z" fill="${fill}"/><path d="M110 58 C104 66 96 70 86 72" stroke="${d}" stroke-width="2" fill="none"/>`;
    case "pony": return `<path d="M64 86 C60 50 80 38 100 38 C122 38 142 50 136 86 C132 66 120 56 100 56 C80 56 68 66 64 86 Z" fill="${fill}"/><circle cx="128" cy="66" r="6" fill="#ff6fb5"/>`;
    case "buns": return `<circle cx="72" cy="44" r="15" fill="${fill}"/><circle cx="128" cy="44" r="15" fill="${fill}"/><path d="M64 88 C60 52 80 40 100 40 C120 40 140 52 136 88 C132 68 120 58 100 58 C80 58 68 68 64 88 Z" fill="${fill}"/><path d="M100 40 L100 58" stroke="${d}" stroke-width="2"/>`;
    case "braids": return `<path d="M64 88 C60 52 80 40 100 40 C120 40 140 52 136 88 C132 68 120 58 100 58 C80 58 68 68 64 88 Z" fill="${fill}"/><path d="M100 40 L100 58" stroke="${d}" stroke-width="2"/>`;
    case "bob": return `<path d="M60 96 C56 54 80 38 100 38 C120 38 144 54 140 96 C138 84 134 78 130 74 L70 74 C66 78 62 84 60 96 Z" fill="${fill}"/><path d="M70 74 L130 74" stroke="${d}" stroke-width="2"/>`;
  }
  return "";
}

function outfit(g, skin, id) {
  if (!g) g = gearById("tee_white");
  const c = g.c, c2 = g.c2, dk = shade(c, 0.72);
  const body = `M26 200 C28 170 50 154 78 148 L122 148 C150 154 172 170 174 200 Z`;
  const base = `<defs><linearGradient id="${id}cl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c, 1.12)}"/><stop offset="1" stop-color="${dk}"/></linearGradient></defs>`;
  const neckline = `<path d="M84 148 Q100 164 116 148" fill="${skin}" stroke="${dk}" stroke-width="2"/>`;
  switch (g.kind) {
    case "tee": return base + `<path d="${body}" fill="url(#${id}cl)"/>${neckline}` +
      (g.graphic === "smile" ? `<circle cx="100" cy="182" r="13" fill="#111"/><circle cx="95" cy="179" r="2" fill="${c}"/><circle cx="105" cy="179" r="2" fill="${c}"/><path d="M93 185 Q100 191 107 185" stroke="${c}" stroke-width="2" fill="none"/>` : "");
    case "hoodie": return base + `<path d="${body}" fill="url(#${id}cl)"/><path d="M70 150 C74 136 90 136 100 146 C110 136 126 136 130 150 C124 160 112 164 100 164 C88 164 76 160 70 150 Z" fill="${c2}"/><path d="M84 150 Q100 162 116 150" fill="${skin}"/><path d="M93 160 L91 184 M107 160 L109 184" stroke="#f1f1f1" stroke-width="2"/><circle cx="91" cy="185" r="2" fill="#f1f1f1"/><circle cx="109" cy="185" r="2" fill="#f1f1f1"/>`;
    case "track": return base + `<path d="${body}" fill="url(#${id}cl)"/><path d="M40 170 C46 160 60 154 72 150 M160 170 C154 160 140 154 128 150" stroke="#fff" stroke-width="4" fill="none"/><path d="M84 146 L100 160 L116 146 L116 140 L84 140 Z" fill="${c2}"/><path d="M100 160 L100 200" stroke="#d9dde3" stroke-width="2.5"/><path d="M90 148 Q100 156 110 148" fill="${skin}"/>`;
    case "varsity": return base + `<path d="${body}" fill="${c}"/><path d="M26 200 C28 170 50 154 70 149 L66 200 Z M174 200 C172 170 150 154 130 149 L134 200 Z" fill="${c2}"/><path d="M82 148 L100 170 L118 148" fill="none" stroke="#111" stroke-width="6"/><path d="M82 148 L100 170 L118 148" fill="none" stroke="${c2}" stroke-width="2"/><path d="M86 148 Q100 164 114 148" fill="${skin}"/><text x="112" y="190" font-size="18" font-weight="900" fill="${c2}" font-family="Georgia, serif">R</text>`;
    case "puffer": return base + `<path d="${body}" fill="url(#${id}cl)"/>${[160, 172, 184, 196].map((y) => `<path d="M30 ${y} Q100 ${y + 6} 170 ${y}" stroke="${dk}" stroke-width="2" fill="none"/>`).join("")}<path d="M78 148 C80 138 120 138 122 148 L118 158 C110 152 90 152 82 158 Z" fill="${dk}"/><path d="M100 156 L100 200" stroke="#2b2b2b" stroke-width="2"/><path d="M88 148 Q100 156 112 148" fill="${skin}"/>`;
    case "suit": {
      const gold = g.gold ? `<defs><linearGradient id="${id}gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#e0a800"/><stop offset="1" stop-color="#8a6100"/></linearGradient></defs>` : "";
      return base + gold + `<path d="${body}" fill="${g.gold ? `url(#${id}gd)` : `url(#${id}cl)`}"/><path d="M58 158 L74 200 L86 200 L70 152 Z M142 158 L126 200 L114 200 L130 152 Z" fill="${c2}"/><path d="M82 144 L118 144 L118 152 Q100 160 82 152 Z" fill="${c2}"/><path d="M86 150 Q100 158 114 150" fill="${skin}"/><path d="M100 158 L100 200" stroke="${dk}" stroke-width="1.5"/><rect x="108" y="168" width="22" height="9" rx="2" fill="#fff"/><text x="119" y="175" font-size="7" font-weight="900" text-anchor="middle" fill="#d62828" font-family="sans-serif">RS</text><rect x="70" y="178" width="18" height="7" rx="2" fill="#111"/><text x="79" y="184" font-size="5.5" font-weight="900" text-anchor="middle" fill="#ffd60a" font-family="sans-serif">TURBO</text>` +
        (g.gold ? `<path d="M100 172 l3 6 6 1 -4.5 4 1 6 -5.5 -3 -5.5 3 1 -6 -4.5 -4 6 -1 Z" fill="#111"/>` : "");
    }
    case "tech": return base + `<path d="${body}" fill="url(#${id}cl)"/><path d="M50 166 L76 152 M150 166 L124 152 M70 200 L80 160 M130 200 L120 160" stroke="${c2}" stroke-width="2.5" fill="none"/><path d="M80 146 L100 152 L120 146 L118 156 Q100 162 82 156 Z" fill="#2b2f38"/><path d="M88 150 Q100 156 112 150" fill="${skin}"/><path d="M100 158 L100 200" stroke="${c2}" stroke-width="1.5" opacity=".8"/><circle cx="128" cy="176" r="4" fill="${c2}"/>`;
  }
  return "";
}

function headwear(g, id) {
  if (!g) return "";
  const c = g.c, c2 = g.c2, dk = shade(c, 0.7);
  switch (g.kind) {
    case "cap": return `<path d="M62 76 C60 44 80 32 100 32 C120 32 140 44 138 76 Z" fill="${c}"/><path d="M100 32 L100 76" stroke="${dk}" stroke-width="1.5"/><path d="M56 76 Q100 66 144 76 Q150 84 140 86 Q100 78 60 86 Q50 84 56 76 Z" fill="${dk}"/><circle cx="100" cy="56" r="8" fill="${c2}"/><text x="100" y="60" font-size="10" font-weight="900" text-anchor="middle" fill="${c}" font-family="sans-serif">R</text><circle cx="100" cy="33" r="2.5" fill="${dk}"/>`;
    case "capback": return `<path d="M62 78 C60 44 80 32 100 32 C120 32 140 44 138 78 Z" fill="${c}"/><path d="M84 72 Q100 64 116 72 L114 80 L86 80 Z" fill="${dk}"/><path d="M90 72 Q100 68 110 72" stroke="${c2}" stroke-width="2" fill="none"/><path d="M62 78 Q100 70 138 78 L138 82 Q100 74 62 82 Z" fill="${dk}"/>`;
    case "beanie": return `<path d="M62 80 C58 40 80 26 100 26 C120 26 142 40 138 80 Z" fill="${c}"/>${[72, 80, 88, 96, 104, 112, 120, 128].map((x) => `<path d="M${x} 66 L${x} 82" stroke="${dk}" stroke-width="1.5"/>`).join("")}<rect x="58" y="64" width="84" height="18" rx="8" fill="${dk}"/><circle cx="100" cy="24" r="9" fill="${c2}"/>`;
    case "bucket": return `<path d="M68 70 C66 40 82 30 100 30 C118 30 134 40 132 70 Z" fill="${c}"/><path d="M46 82 C56 66 144 66 154 82 C150 90 50 90 46 82 Z" fill="${c2}"/><path d="M68 70 Q100 64 132 70" stroke="${dk}" stroke-width="2" fill="none"/>`;
    case "phones": return `<path d="M62 92 C56 40 144 40 138 92" stroke="${c}" stroke-width="7" fill="none"/><rect x="52" y="80" width="16" height="28" rx="7" fill="${c}"/><rect x="132" y="80" width="16" height="28" rx="7" fill="${c}"/><rect x="56" y="85" width="8" height="18" rx="4" fill="${c2}"/><rect x="136" y="85" width="8" height="18" rx="4" fill="${c2}"/>`;
    case "headset": return `<path d="M62 92 C56 38 144 38 138 92" stroke="${c}" stroke-width="8" fill="none"/><rect x="50" y="78" width="18" height="32" rx="8" fill="${c}"/><rect x="132" y="78" width="18" height="32" rx="8" fill="${c}"/><rect x="53" y="86" width="4" height="16" rx="2" fill="${c2}"/><rect x="143" y="86" width="4" height="16" rx="2" fill="${c2}"/><path d="M60 106 C64 124 76 128 88 122" stroke="${c}" stroke-width="3" fill="none"/><circle cx="89" cy="122" r="4" fill="${c2}"/>`;
    case "helmet": {
      const fill = g.gold ? `url(#${id}hg)` : c;
      return (g.gold ? `<defs><linearGradient id="${id}hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#e0a800"/><stop offset="1" stop-color="#8a6100"/></linearGradient></defs>` : "") +
        `<path d="M52 96 C48 46 76 26 100 26 C126 26 152 46 148 96 C148 124 136 142 120 146 L80 146 C64 142 52 124 52 96 Z" fill="${fill}"/>` +
        `<path d="M58 70 C70 50 130 50 142 70" stroke="${c2}" stroke-width="8" fill="none"/><path d="M100 28 L100 52" stroke="${c2}" stroke-width="6"/>` +
        `<path d="M64 80 C64 74 136 74 136 80 L134 104 C120 110 80 110 66 104 Z" fill="#1b1d22" opacity=".62"/><path d="M70 80 C90 77 110 77 130 80" stroke="#fff" stroke-width="2" opacity=".5"/>` +
        `<path d="M76 128 C86 134 114 134 124 128" stroke="${dk}" stroke-width="3" fill="none"/><circle cx="100" cy="122" r="3" fill="${dk}"/>`;
    }
  }
  return "";
}

function eyewear(g, id) {
  if (!g) return "";
  switch (g.kind) {
    case "round": return `<g fill="rgba(200,230,255,.15)" stroke="${g.c}" stroke-width="2.5"><circle cx="86" cy="92" r="10"/><circle cx="114" cy="92" r="10"/></g><path d="M96 91 Q100 88 104 91" stroke="${g.c}" stroke-width="2.5" fill="none"/>`;
    case "shades": return `<defs><linearGradient id="${id}sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b3f47"/><stop offset="1" stop-color="#0b0c0f"/></linearGradient></defs><g fill="url(#${id}sh)" stroke="#111" stroke-width="2"><rect x="73" y="84" width="24" height="15" rx="6"/><rect x="103" y="84" width="24" height="15" rx="6"/></g><path d="M97 89 L103 89" stroke="#111" stroke-width="3"/><path d="M77 88 L83 88" stroke="#fff" stroke-width="2" opacity=".5"/>`;
    case "shield": return `<defs><linearGradient id="${id}sd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff006e"/><stop offset=".5" stop-color="#8338ec"/><stop offset="1" stop-color="#3a86ff"/></linearGradient></defs><path d="M68 86 C68 80 132 80 132 86 L128 98 C116 104 84 104 72 98 Z" fill="url(#${id}sd)" stroke="#111" stroke-width="1.5"/><path d="M76 86 L96 86" stroke="#fff" stroke-width="2" opacity=".6"/>`;
    case "led": return `<rect x="70" y="84" width="60" height="16" rx="5" fill="#0b0c0f"/>${[0, 1, 2, 3, 4, 5].map((k) => `<rect x="${74 + k * 9}" y="89" width="6" height="6" rx="1" fill="${g.c}"/>`).join("")}<rect x="70" y="84" width="60" height="16" rx="5" fill="none" stroke="${g.c}" stroke-width="1" opacity=".8"/>`;
  }
  return "";
}

function extra(g) {
  if (!g) return "";
  switch (g.kind) {
    case "freckles": return `<g fill="#a0583a" opacity=".5">${[[80, 104], [84, 108], [88, 104], [112, 104], [116, 108], [120, 104], [76, 108], [124, 108]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2"/>`).join("")}</g>`;
    case "sticker": return `<path d="M120 108 l2.2 4.5 5 .7 -3.6 3.5 .9 5 -4.5 -2.4 -4.5 2.4 .9 -5 -3.6 -3.5 5 -.7 Z" fill="${g.c}" stroke="#fff" stroke-width="1"/>`;
    case "earring": return `<circle cx="134" cy="106" r="3.5" fill="none" stroke="${g.c}" stroke-width="2"/>`;
    case "chain": return `<path d="M78 150 Q100 182 122 150" stroke="${g.c}" stroke-width="3.5" fill="none" stroke-dasharray="4 2"/><circle cx="100" cy="172" r="5" fill="${g.c}"/>`;
  }
  return "";
}

/** The full portrait as an SVG string. */
export function avatarSVG(look, wear, size = 100, rounded = true) {
  look = look || defaultLook();
  wear = wear || defaultWear();
  const id = "av" + uid++;
  const skin = SKINS[look.skin] || SKINS[1];
  const skD = shade(skin, 0.82), skL = shade(skin, 1.06);
  const hc = HAIR_COLORS[look.hairColor] || HAIR_COLORS[0];
  const eye = EYE_COLORS[look.eyes] || EYE_COLORS[0];
  const G = (slot) => gearById(wear[slot]);
  const head = G("head");
  const helmet = head && head.kind === "helmet";
  const hidesHair = helmet || (head && ["beanie", "bucket", "cap", "capback"].includes(head.kind));
  const style = look.hair;
  const boy = (look.face || faceFor(style)) === "m";
  const defs = `<defs>
    <clipPath id="${id}c"><circle cx="100" cy="100" r="100"/></clipPath>
    <radialGradient id="${id}sk" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="${skL}"/><stop offset=".75" stop-color="${skin}"/><stop offset="1" stop-color="${skD}"/></radialGradient>
    <linearGradient id="${id}hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(hc, 1.25)}"/><stop offset="1" stop-color="${shade(hc, 0.8)}"/></linearGradient>
  </defs>`;
  const blink = `<g><ellipse cx="86" cy="92" rx="7.2" ry="${boy ? 4.3 : 4.8}" fill="#fff"/><circle cx="86.5" cy="92" r="3.9" fill="${eye}"/><circle cx="86.5" cy="92" r="1.9" fill="#111"/><circle cx="88" cy="90.6" r="1.1" fill="#fff"/>
       <ellipse cx="114" cy="92" rx="7.2" ry="${boy ? 4.3 : 4.8}" fill="#fff"/><circle cx="113.5" cy="92" r="3.9" fill="${eye}"/><circle cx="113.5" cy="92" r="1.9" fill="#111"/><circle cx="115" cy="90.6" r="1.1" fill="#fff"/>
       <path d="M78.5 89.5 Q86 ${boy ? 86.5 : 85} 93.5 89.5 M106.5 89.5 Q114 ${boy ? 86.5 : 85} 121.5 89.5" stroke="#2b1d16" stroke-width="${boy ? 1.1 : 1.8}" fill="none"/>
       ${boy ? "" : `<path d="M78.5 89.5 L76 87.5 M93.5 89.5 L95.5 87.8 M106.5 89.5 L104.5 87.8 M121.5 89.5 L124 87.5" stroke="#2b1d16" stroke-width="1.2"/>`}</g>`;
  const browC = shade(hc === HAIR_COLORS[6] ? "#8a8a8a" : hc, 0.8);
  const face = boy ? `
    <path d="M84 116 L116 116 L118 154 L82 154 Z" fill="${skD}"/>
    <ellipse cx="64.5" cy="94" rx="7" ry="10.5" fill="${skin}"/><ellipse cx="135.5" cy="94" rx="7" ry="10.5" fill="${skin}"/>
    <path d="M64.5 86 C64.5 55 82 47 100 47 C118 47 135.5 55 135.5 86 C135.5 106 132 120 122 129 C114 135 106 137 100 137 C94 137 86 135 78 129 C68 120 64.5 106 64.5 86 Z" fill="url(#${id}sk)"/>
    <path d="M70 116 C78 130 90 136 100 137 C110 136 122 130 130 116" stroke="${skD}" stroke-width="1.2" fill="none" opacity=".45"/>
    ${blink}
    <path d="M76 82.5 L94 80.5 M106 80.5 L124 82.5" stroke="${browC}" stroke-width="4.2" stroke-linecap="round" fill="none"/>
    <path d="M100 94 C98.5 103 95.5 107.5 98 110.5 C100.5 111.8 104 111.2 105.5 109.2" stroke="${skD}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M91 119 Q100 123.5 109 119" stroke="#8a4a3c" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M94 124.5 Q100 126 106 124.5" stroke="${skD}" stroke-width="1.2" fill="none" opacity=".6"/>` : `
    <rect x="86" y="116" width="28" height="38" fill="${skD}"/>
    <ellipse cx="66" cy="94" rx="6.5" ry="10" fill="${skin}"/><ellipse cx="134" cy="94" rx="6.5" ry="10" fill="${skin}"/>
    <path d="M66 86 C66 56 82 48 100 48 C118 48 134 56 134 86 C134 113 120 134 100 136 C80 134 66 113 66 86 Z" fill="url(#${id}sk)"/>
    <ellipse cx="80" cy="106" rx="7" ry="4" fill="#ff7b9c" opacity=".22"/><ellipse cx="120" cy="106" rx="7" ry="4" fill="#ff7b9c" opacity=".22"/>
    ${blink}
    <path d="M77 82 Q85 78 94 81 M106 81 Q115 78 123 82" stroke="${browC}" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    <path d="M100 95 C98.5 103 96 107 98.5 109.5 C100.5 110.5 103 110 104.5 108.5" stroke="${skD}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <path d="M90 117 Q100 125 110 117 Q100 121 90 117 Z" fill="#c4566a" stroke="#a8455a" stroke-width="1.2"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${size}" height="${size}" class="avsvg">${defs}
    <g clip-path="${rounded ? `url(#${id}c)` : "none"}">
      ${background(G("bg"), id)}
      ${hidesHair && head && head.kind !== "cap" && head.kind !== "capback" ? "" : hairBack(style, hc, id)}
      ${outfit(G("outfit"), skin, id)}
      ${face}
      ${helmet ? "" : hidesHair ? (head.kind === "cap" || head.kind === "capback" ? hairFront(style === "buns" ? "crop" : style, hc, id) : "") : hairFront(style, hc, id)}
      ${extra(G("extra"))}
      ${headwear(head, id)}
      ${helmet ? "" : eyewear(G("eyes"), id)}
    </g></svg>`;
}
