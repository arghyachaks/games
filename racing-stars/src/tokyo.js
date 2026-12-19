// Tokyo: the city track's scenery. Dense streets with vertical shop signs (kanban), shop fronts, giant video
// screens showing ads, news and the live race, scrolling LED news tickers, rooftop billboards, paper lanterns,
// vending machines, people on the pavements, an elevated train and two landmark towers on the skyline.
// Every brand and advert is made up for the game.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTex } from "./track.js";
import { boxBuilding, buildingMaterial } from "./scenery.js";

const JP = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", "Noto Sans CJK JP", "Noto Sans JP", sans-serif';
const font = (w, px) => `${w} ${px}px ${JP}`;

// ------------------------------------------------------------------------------------------ atlases
const KANBAN = [ // vertical shop signs
  ["ラーメン", "#c1121f", "#fff"], ["カラオケ", "#7209b7", "#ffd60a"], ["居酒屋", "#1d3557", "#fff"], ["寿司", "#f1faee", "#c1121f"],
  ["ゲーム", "#ff006e", "#fff"], ["焼肉", "#3a0ca3", "#ffbe0b"], ["薬局", "#06d6a0", "#003049"], ["ホテル", "#14213d", "#fca311"],
  ["カフェ", "#6f4518", "#ffe8d6"], ["本屋", "#264653", "#e9c46a"], ["電器", "#ffd60a", "#d00000"], ["うどん", "#fefae0", "#283618"],
  ["餃子", "#d62828", "#fcbf49"], ["たこ焼き", "#f77f00", "#fff"], ["そば", "#000", "#fff"], ["天ぷら", "#fff3b0", "#9e2a2b"],
  ["花屋", "#ffafcc", "#5a189a"], ["パン", "#ffb703", "#6a040f"], ["歯科", "#caf0f8", "#023e8a"], ["24時間", "#003566", "#ffc300"],
  ["コンビニ", "#2a9d8f", "#fff"], ["整体", "#90be6d", "#1b4332"], ["メガネ", "#e63946", "#fff"], ["銭湯", "#457b9d", "#f1faee"],
  ["玩具", "#ff477e", "#fff"], ["ゲーセン", "#4361ee", "#4cc9f0"], ["定食", "#bc6c25", "#fefae0"], ["喫茶", "#432818", "#ffe6a7"],
  ["焼鳥", "#9d0208", "#ffba08"], ["文具", "#00b4d8", "#03045e"], ["靴", "#212529", "#f8f9fa"], ["英会話", "#ffd166", "#073b4c"],
];
const FASCIA = [ // shop-front name boards
  ["らーめん 一番星", "RAMEN ICHIBANBOSHI", "#c1121f"], ["喫茶 こもれび", "KISSA KOMOREBI", "#6f4518"], ["すし まる", "SUSHI MARU", "#1d3557"],
  ["ロボット ショップ", "ROBOT SHOP", "#3a86ff"], ["ドラッグ ひまわり", "DRUG HIMAWARI", "#2a9d8f"], ["カメラの ほし", "HOSHI CAMERA", "#212529"],
  ["和菓子 さくら", "WAGASHI SAKURA", "#ff8fab"], ["ゲームセンター", "GAME CENTER", "#7209b7"], ["本 と 珈琲", "BOOKS & COFFEE", "#264653"],
  ["コンビニ ハッピー", "HAPPY MART 24H", "#06d6a0"], ["焼肉 ほのお", "YAKINIKU HONOO", "#9d0208"], ["花 と 緑", "FLOWERS", "#52b788"],
];
const ADS = [ // rooftop billboards and screen adverts (all invented)
  { jp: "さくらソーダ", en: "SAKURA SODA", sub: "春の味、新発売!", bg: ["#ff2e7e", "#ff8fab"], fg: "#fff", art: "bubbles" },
  { jp: "らーめん一番星", en: "ICHIBANBOSHI RAMEN", sub: "とんこつ 一杯 ¥780", bg: ["#9d0208", "#dc2f02"], fg: "#ffd60a", art: "bowl" },
  { jp: "ロボくん", en: "ROBO-KUN", sub: "しゃべるロボット おもちゃ", bg: ["#3a86ff", "#8ecae6"], fg: "#fff", art: "robot" },
  { jp: "ほしエアー", en: "HOSHI AIR", sub: "空の旅を もっと 楽しく", bg: ["#0077b6", "#90e0ef"], fg: "#fff", art: "plane" },
  { jp: "メガクエスト 7", en: "MEGA QUEST 7", sub: "12月 発売!", bg: ["#3c096c", "#7b2cbf"], fg: "#ffd60a", art: "stars" },
  { jp: "抹茶アイス", en: "MATCHA ICE", sub: "こい 抹茶の おいしさ", bg: ["#2d6a4f", "#95d5b2"], fg: "#fff", art: "ice" },
  { jp: "東京ナイトGP", en: "TOKYO NIGHT GP", sub: "RACING STARS 公式レース", bg: ["#111", "#3a0ca3"], fg: "#ff2fa8", art: "flag" },
  { jp: "かわいいカメラ", en: "KAWAII CAM", sub: "毎日を きれいに 残そう", bg: ["#ffb703", "#ffe8a3"], fg: "#6a040f", art: "camera" },
];

function drawArt(c, kind, x, y, s, t = 0) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  if (kind === "bubbles") {
    c.fillStyle = "#e5383b"; c.beginPath(); c.roundRect(-30, -60, 60, 130, 16); c.fill();
    c.fillStyle = "#fff"; c.fillRect(-30, -10, 60, 30); c.fillStyle = "#e5383b"; c.font = font(900, 16); c.textAlign = "center"; c.fillText("SODA", 0, 10);
    c.fillStyle = "rgba(255,255,255,0.8)";
    for (let k = 0; k < 9; k++) { const yy = 60 - ((t * 40 + k * 27) % 150); c.beginPath(); c.arc(-55 + (k * 37) % 110, yy, 5 + (k % 3) * 3, 0, 7); c.fill(); }
  } else if (kind === "bowl") {
    c.fillStyle = "#fff"; c.beginPath(); c.ellipse(0, 0, 70, 18, 0, 0, 7); c.fill();
    c.fillStyle = "#f4a261"; c.beginPath(); c.ellipse(0, 0, 62, 13, 0, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-70, 0); c.quadraticCurveTo(0, 90, 70, 0); c.fill();
    c.fillStyle = "#c1121f"; c.fillRect(-60, 18, 120, 6);
    c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 4;
    for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(k * 20, -20); c.bezierCurveTo(k * 20 + 10, -40 - Math.sin(t * 3 + k) * 6, k * 20 - 10, -55, k * 20, -75); c.stroke(); }
    c.fillStyle = "#e9c46a"; c.beginPath(); c.arc(20, -2, 12, 0, 7); c.fill(); c.fillStyle = "#ff8800"; c.beginPath(); c.arc(20, -2, 5, 0, 7); c.fill();
  } else if (kind === "robot") {
    const b = Math.sin(t * 4) * 4;
    c.fillStyle = "#e0e1dd"; c.beginPath(); c.roundRect(-40, -70 + b, 80, 60, 14); c.fill();
    c.fillStyle = "#0d1b2a"; c.beginPath(); c.arc(-16, -42 + b, 9, 0, 7); c.arc(16, -42 + b, 9, 0, 7); c.fill();
    c.fillStyle = "#4cc9f0"; c.beginPath(); c.arc(-16, -42 + b, 4, 0, 7); c.arc(16, -42 + b, 4, 0, 7); c.fill();
    c.strokeStyle = "#e0e1dd"; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -70 + b); c.lineTo(0, -88 + b); c.stroke();
    c.fillStyle = "#ff006e"; c.beginPath(); c.arc(0, -90 + b, 6, 0, 7); c.fill();
    c.fillStyle = "#adb5bd"; c.beginPath(); c.roundRect(-34, -6, 68, 64, 10); c.fill();
    c.fillStyle = "#ffd60a"; c.beginPath(); c.arc(0, 22, 12, 0, 7); c.fill();
  } else if (kind === "plane") {
    c.rotate(-0.25 + Math.sin(t) * 0.05);
    c.fillStyle = "#fff"; c.beginPath(); c.ellipse(0, 0, 80, 14, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(-10, 0); c.lineTo(-40, 55); c.lineTo(-20, 55); c.lineTo(25, 0); c.fill();
    c.beginPath(); c.moveTo(-10, 0); c.lineTo(-40, -50); c.lineTo(-22, -50); c.lineTo(20, 0); c.fill();
    c.beginPath(); c.moveTo(-60, 0); c.lineTo(-80, -30); c.lineTo(-68, -30); c.lineTo(-50, 0); c.fill();
    c.fillStyle = "#0077b6"; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(-30 + k * 14, -3, 3, 0, 7); c.fill(); }
  } else if (kind === "stars") {
    for (let k = 0; k < 7; k++) {
      const a = t * 0.8 + k; c.save(); c.translate(Math.cos(a * 1.3) * 60, Math.sin(a) * 40); c.rotate(a);
      c.fillStyle = ["#ffd60a", "#fff", "#4cc9f0"][k % 3]; c.beginPath();
      for (let q = 0; q < 10; q++) { const r = q % 2 ? 6 : 15; c.lineTo(Math.cos(q * Math.PI / 5) * r, Math.sin(q * Math.PI / 5) * r); } c.fill(); c.restore();
    }
    c.fillStyle = "#e0aaff"; c.beginPath(); c.moveTo(0, -30); c.lineTo(10, 30); c.lineTo(-10, 30); c.fill();
    c.fillStyle = "#adb5bd"; c.fillRect(-25, 28, 50, 8);
  } else if (kind === "ice") {
    c.fillStyle = "#dda15e"; c.beginPath(); c.moveTo(-35, 0); c.lineTo(0, 90); c.lineTo(35, 0); c.fill();
    c.fillStyle = "#74c69d"; c.beginPath(); c.arc(0, -8, 38, 0, 7); c.fill();
    c.fillStyle = "#95d5b2"; c.beginPath(); c.arc(-8, -45, 28, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(-18, -55, 6, 0, 7); c.fill();
  } else if (kind === "flag") {
    for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 7; xx++) {
      const w = Math.sin(t * 3 + xx * 0.7) * 6;
      c.fillStyle = (xx + yy) % 2 ? "#fff" : "#111"; c.fillRect(-70 + xx * 20, -50 + yy * 20 + w, 20, 20);
    }
    c.fillStyle = "#adb5bd"; c.fillRect(-76, -55, 6, 150);
  } else if (kind === "camera") {
    c.fillStyle = "#ff8fab"; c.beginPath(); c.roundRect(-70, -40, 140, 90, 18); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 5, 32, 0, 7); c.fill();
    c.fillStyle = "#223"; c.beginPath(); c.arc(0, 5, 22, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(-7, -3, 6, 0, 7); c.fill();
    c.fillStyle = "#ff8fab"; c.fillRect(-50, -52, 34, 14);
    if (Math.sin(t * 2) > 0.95) { c.fillStyle = "rgba(255,255,255,0.9)"; c.beginPath(); c.arc(48, -24, 14, 0, 7); c.fill(); }
  }
  c.restore();
}

function drawAd(c, ad, x, y, w, h, t = 0) {
  const g = c.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, ad.bg[0]); g.addColorStop(1, ad.bg[1]);
  c.fillStyle = g; c.fillRect(x, y, w, h);
  drawArt(c, ad.art, x + w * 0.2, y + h * 0.55, h / 260, t);
  c.textAlign = "left"; c.textBaseline = "alphabetic";
  c.fillStyle = ad.fg;
  c.shadowColor = "rgba(0,0,0,0.35)"; c.shadowBlur = h * 0.03;
  let px = h * 0.25; c.font = font(900, px);
  while (c.measureText(ad.jp).width > w * 0.58 && px > 10) { px -= 2; c.font = font(900, px); }
  c.fillText(ad.jp, x + w * 0.38, y + h * 0.42);
  c.font = font(800, h * 0.12); c.fillText(ad.en, x + w * 0.38, y + h * 0.62);
  c.font = font(700, h * 0.09); c.globalAlpha = 0.9; c.fillText(ad.sub, x + w * 0.38, y + h * 0.82); c.globalAlpha = 1;
  c.shadowBlur = 0;
}

let atlasCache = null;
function atlases() {
  if (atlasCache) return atlasCache;
  // vertical signs: 16 x 2 cells of 128 x 512
  const kan = canvasTex(2048, 1024, (c) => {
    KANBAN.forEach(([txt, bg, fg], k) => {
      const x = (k % 16) * 128, y = Math.floor(k / 16) * 512;
      c.fillStyle = bg; c.fillRect(x + 4, y + 4, 120, 504);
      c.strokeStyle = fg; c.globalAlpha = 0.6; c.lineWidth = 5; c.strokeRect(x + 12, y + 12, 104, 488); c.globalAlpha = 1;
      const chars = [...txt], n = chars.length, sz = Math.min(96, 460 / n);
      c.font = font(900, sz); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = fg;
      c.shadowColor = fg; c.shadowBlur = 8;
      chars.forEach((ch, q) => c.fillText(ch, x + 64, y + 256 + (q - (n - 1) / 2) * sz * 1.05));
      c.shadowBlur = 0;
    });
  }, false);
  // shop fronts: rows 0-11 name boards (1024 x 64), rows 12-15 lit shop windows
  const fas = canvasTex(1024, 1024, (c) => {
    FASCIA.forEach(([jp, en, bg], k) => {
      const y = k * 64;
      c.fillStyle = bg; c.fillRect(0, y + 2, 1024, 60);
      c.fillStyle = "#fff"; c.textBaseline = "middle"; c.textAlign = "left";
      c.font = font(900, 40); c.fillText(jp, 30, y + 33);
      c.font = font(700, 22); c.textAlign = "right"; c.fillText(en, 994, y + 34);
    });
    for (let k = 12; k < 16; k++) {
      const y = k * 64;
      c.fillStyle = "#1a1410"; c.fillRect(0, y, 1024, 64);
      for (let x = 0; x < 1024; x += 128) {
        const gl = c.createLinearGradient(0, y, 0, y + 64);
        gl.addColorStop(0, ["#ffe8b0", "#fff6dd", "#d8f3ff", "#ffd6e0"][k - 12]); gl.addColorStop(1, "#c9a26b");
        c.fillStyle = gl; c.fillRect(x + 6, y + 6, 116, 56);
        c.fillStyle = "rgba(60,40,20,0.55)";
        for (let q = 0; q < 4; q++) c.fillRect(x + 14 + q * 27, y + 30 + ((x + q * 13) % 20), 16, 32);
      }
    }
  }, false);
  // rooftop billboards: 2 x 4 cells of 1024 x 384
  const bill = canvasTex(2048, 1536, (c) => {
    ADS.forEach((ad, k) => drawAd(c, ad, (k % 2) * 1024 + 6, Math.floor(k / 2) * 384 + 6, 1012, 372));
  }, false);
  atlasCache = { kan, fas, bill };
  return atlasCache;
}

// --------------------------------------------------------------------------------- geometry helpers
const _o = new THREE.Object3D();
/** a plane (w x h) at pos, facing dir, with its UVs set to [u0,v0,u1,v1] of an atlas */
function plane(w, h, uv, pos, dir) {
  const g = new THREE.PlaneGeometry(w, h);
  const a = g.attributes.uv;
  const [u0, v0, u1, v1] = uv;
  a.setXY(0, u0, v1); a.setXY(1, u1, v1); a.setXY(2, u0, v0); a.setXY(3, u1, v0);
  _o.position.copy(pos);
  _o.lookAt(pos.x + dir.x, pos.y + dir.y, pos.z + dir.z);
  _o.updateMatrix();
  g.applyMatrix4(_o.matrix);
  return g;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------------------------- giant screens
function makeScreenCanvas(phase) {
  const cv = document.createElement("canvas");
  cv.width = 1024; cv.height = 576;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { cv, c: cv.getContext("2d"), tex, phase };
}

const NEWS = [
  "今夜 東京ナイトグランプリ 開催! 世界のトップレーサーが集合",
  "Tonight: the Tokyo Night Grand Prix lights up the city",
  "天気: 夜は 晴れ、ところにより 雨",
  "新しい ロボット博物館が お台場に オープン",
  "Bullet train sets a new record: Tokyo to Osaka in 2 hours",
  "子どもレーサー 大会、来月 開催決定",
];

function drawScreen(S, t, T) {
  const { c } = S, W = 1024, H = 576;
  const slide = Math.floor((t / 7 + S.phase)) % 6;
  const lt = t % 7;
  c.save();
  if (slide === 1) { // news
    c.fillStyle = "#0b1d3a"; c.fillRect(0, 0, W, H);
    const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "#0353a4"); g.addColorStop(1, "#001845");
    c.fillStyle = g; c.fillRect(0, 0, W, 96);
    c.fillStyle = "#fff"; c.font = font(900, 54); c.textBaseline = "middle"; c.textAlign = "left";
    c.fillText("TOKYO NEWS 東京ニュース", 30, 50);
    c.fillStyle = "#e63946"; c.fillRect(W - 170, 24, 140, 50); c.fillStyle = "#fff"; c.font = font(900, 32); c.textAlign = "center"; c.fillText("● LIVE", W - 100, 50);
    // presenter + skyline picture
    c.fillStyle = "#13315c"; c.fillRect(40, 130, 420, 300);
    for (let k = 0; k < 9; k++) { c.fillStyle = "#0b2545"; c.fillRect(50 + k * 45, 430 - 60 - (k * 53) % 170, 40, 60 + (k * 53) % 170); }
    c.fillStyle = "#e0e1dd"; c.beginPath(); c.arc(330, 270, 40, 0, 7); c.fill();
    c.fillStyle = "#1d3557"; c.beginPath(); c.roundRect(270, 315, 120, 115, 20); c.fill();
    c.fillStyle = "#212529"; c.beginPath(); c.arc(330, 252, 42, Math.PI, 0); c.fill();
    const head = NEWS[Math.floor(t / 7) % NEWS.length];
    c.fillStyle = "#fff"; c.textAlign = "left"; c.font = font(800, 40);
    wrap(c, head, 490, 175, 500, 50);
    c.fillStyle = "#ffd60a"; c.font = font(700, 28); c.fillText(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), 490, 400);
  } else if (slide === 3 && T.live && T.live.order) { // live race
    const R = T.live;
    c.fillStyle = "#03071e"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#e5383b"; c.fillRect(0, 0, W, 90);
    c.fillStyle = "#fff"; c.font = font(900, 50); c.textBaseline = "middle"; c.textAlign = "left";
    c.fillText("🏁 LIVE  レース中継", 30, 46);
    const P = R.player, laps = R.opts.laps;
    c.textAlign = "right"; c.font = font(800, 40);
    c.fillText(R.mode === "elim" ? `${R.active.length} cars left` : `LAP ${Math.max(1, Math.min(laps, (P.lap || 0) + 1))}/${laps}`, W - 30, 46);
    R.order.slice(0, 6).forEach((car, k) => {
      const y = 140 + k * 70;
      c.fillStyle = car.player ? "rgba(255,214,10,0.25)" : "rgba(255,255,255,0.06)"; c.fillRect(40, y - 28, W - 80, 58);
      c.fillStyle = car.player ? "#ffd60a" : car.color; c.fillRect(40, y - 28, 12, 58);
      c.fillStyle = "#fff"; c.textAlign = "left"; c.font = font(900, 40); c.fillText(`${k + 1}`, 72, y + 2);
      c.font = font(800, 36); c.fillText(car.name + (car.out ? "  OUT" : ""), 140, y + 2);
      c.textAlign = "right"; c.font = font(600, 30); c.fillStyle = "#adb5bd"; c.fillText(car.car.name, W - 60, y + 2);
    });
  } else if (slide === 5) { // weather
    const w = T.live ? T.live.opts.weather : "clear", tm = T.live ? T.live.opts.time : "night";
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, w === "clear" ? (tm === "day" ? "#48cae4" : "#14213d") : "#495057"); g.addColorStop(1, "#000");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = "#fff"; c.textAlign = "left"; c.textBaseline = "middle"; c.font = font(900, 60);
    c.fillText("天気予報  WEATHER", 40, 70);
    c.font = "160px sans-serif"; c.textAlign = "center";
    c.fillText(w === "typhoon" ? "🌀" : w === "rain" ? "☔" : tm === "night" ? "🌙" : tm === "sunset" ? "🌇" : "☀️", 260, 300);
    c.font = font(900, 64); c.textAlign = "left";
    c.fillText(w === "typhoon" ? "台風 TYPHOON" : w === "rain" ? "雨 RAIN" : "晴れ CLEAR", 470, 250);
    c.font = font(700, 40); c.fillStyle = "#caf0f8";
    c.fillText(w === "typhoon" ? "強い風に 注意!" : w === "rain" ? "水たまりに 注意" : "レース日和です", 470, 330);
    c.fillText("東京 TOKYO  " + (w === "clear" ? "18°C" : "12°C"), 470, 400);
  } else { // adverts
    const ad = ADS[(Math.floor(t / 7) * 3 + S.phase * 5 + slide) % ADS.length];
    drawAd(c, ad, 0, 0, W, H - 70, lt);
  }
  c.restore();
  // ticker along the bottom (not on the full-screen advert's art)
  c.fillStyle = "#000"; c.fillRect(0, H - 64, W, 64);
  c.fillStyle = "#ffd60a"; c.fillRect(0, H - 64, 150, 64);
  c.fillStyle = "#000"; c.font = font(900, 30); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("NEWS", 75, H - 31);
  const line = NEWS.join("   ●   ") + "   ●   ";
  c.font = font(700, 32); c.textAlign = "left"; c.fillStyle = "#fff";
  const lw = c.measureText(line).width;
  const off = (t * 140) % lw;
  c.save(); c.beginPath(); c.rect(160, H - 64, W - 160, 64); c.clip();
  c.fillText(line, 170 - off, H - 31); c.fillText(line, 170 - off + lw, H - 31);
  c.restore();
  S.tex.needsUpdate = true;
}

function wrap(c, text, x, y, maxW, lh) {
  let line = "";
  for (const ch of text) {
    if (c.measureText(line + ch).width > maxW) { c.fillText(line, x, y); y += lh; line = ch.trim() ? ch : ""; } else line += ch;
  }
  if (line) c.fillText(line, x, y);
}

// ------------------------------------------------------------------------------------------ scenery
export function tokyoScenery(T, r) {
  const th = T.theme;
  const geos = [];
  const tints = [0xd9d4cb, 0xbfc5cc, 0xe8e3da, 0xa9b0b8, 0xcfc6b8, 0x9aa5b1, 0xe6e6e6, 0xc9bfb0, 0xb8c1c9];
  const placed = [];
  const fronts = []; // building faces next to the road, for signs and screens
  const roofs = [];
  for (const side of [-1, 1]) for (let i = 0; i < T.N; ) {
    const F = 12 + r() * 14; // frontage along the road
    const step = Math.max(6, Math.round((F + 1.5) / 2));
    if (T.zone[i] === "tunnel" || T.zone[i] === "raised" || T.zone[i] === "bridge") { i += step; continue; }
    for (const row of [0, 1, 2]) {
      const D = 14 + r() * 10;
      const h = row === 0 ? 12 + r() * 38 : row === 1 ? 35 + r() * 80 : 60 + r() * 140;
      const off = T.wallOff + 7 + D / 2 + row * 30;
      const lat = side * off;
      const [x, , z] = T.at(i, lat, 0);
      const rad = Math.max(F, D) * 0.6;
      if (!T.farFromTrack(x, z, T.wallOff + 6 + Math.min(F, D) / 2) || T.nearTunnel(x, z, rad + 14)) continue;
      if (placed.some(([px, pz, pr]) => Math.hypot(px - x, pz - z) < (pr + rad) * 0.85)) continue;
      placed.push([x, z, rad]);
      const yaw = Math.atan2(T.tx[i], T.tz[i]);
      const col = new THREE.Color(tints[Math.floor(r() * tints.length)]);
      geos.push(boxBuilding(D, h, F, x, z, yaw, col));
      if (h > 50 && r() < 0.5) { // set-back top floors
        const h2 = 8 + r() * 20;
        const g = boxBuilding(D * 0.7, h2, F * 0.7, 0, 0, yaw, col.clone().multiplyScalar(0.92));
        g.translate(x, h, z);
        geos.push(g);
      }
      // rooftop clutter: water tank, air conditioning boxes
      const tank = new THREE.CylinderGeometry(1.2, 1.2, 2.4, 10).toNonIndexed();
      tank.translate(x + (r() - 0.5) * D * 0.4, h + 1.2, z + (r() - 0.5) * F * 0.4);
      const tc = new Float32Array(tank.attributes.position.count * 3).fill(0.35);
      tank.setAttribute("color", new THREE.BufferAttribute(tc, 3));
      tank.deleteAttribute("uv");
      const uv = new Float32Array(tank.attributes.position.count * 2).fill(0.002);
      tank.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      geos.push(tank.index ? tank.toNonIndexed() : tank);
      const n = V(T.nx[i], 0, T.nz[i]), tg = V(T.tx[i], 0, T.tz[i]);
      const toRoad = n.clone().multiplyScalar(-side);
      const face = V(x, 0, z).addScaledVector(toRoad, D / 2);
      if (row === 0) fronts.push({ i, side, face, toRoad, tg, F, h, x, z });
      if (row <= 1 && h < 70) roofs.push({ i, side, face, toRoad, tg, F, h, x, z, D });
    }
    i += step;
  }
  // far skyline
  const B = T.bounds;
  for (let k = 0; k < 140; k++) {
    const a = r() * Math.PI * 2, R = B.r + 240 + r() * 420;
    const x = B.cx + Math.cos(a) * R * 1.05, z = B.cz + Math.sin(a) * R;
    geos.push(boxBuilding(25 + r() * 40, 50 + r() * 240, 25 + r() * 40, x, z, r() * 3, new THREE.Color(tints[Math.floor(r() * tints.length)]).multiplyScalar(0.75)));
  }
  const mat = buildingMaterial();
  const city = new THREE.Mesh(mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g))), mat);
  city.castShadow = city.receiveShadow = true;
  T.group.add(city);

  const { kan, fas, bill } = atlases();
  // --- vertical signs and shop fronts
  const kg = [], fg = [];
  let kc = 0;
  for (const f of fronts) {
    const n = Math.min(3, Math.floor(f.F / 6));
    for (let q = 0; q < n; q++) {
      const along = (q - (n - 1) / 2) * (f.F / n);
      const H = Math.min(f.h - 4, 6 + r() * 8);
      if (H < 4) continue;
      const cell = kc++ % KANBAN.length;
      const u0 = (cell % 16) / 16, v1 = 1 - Math.floor(cell / 16) / 2;
      const pos = f.face.clone().addScaledVector(f.tg, along).addScaledVector(f.toRoad, 0.95);
      pos.y = 5.5 + H / 2 + r() * Math.max(0, f.h - H - 8) * 0.4;
      kg.push(plane(1.5, H, [u0 + 0.002, v1 - 0.5 + 0.004, u0 + 1 / 16 - 0.002, v1 - 0.004], pos, f.tg));
    }
    // name board over the shop and a lit shop window under it
    const row = Math.floor(r() * 12);
    const p1 = f.face.clone().addScaledVector(f.toRoad, 0.12); p1.y = 4.4;
    fg.push(plane(f.F * 0.86, 1.3, [0, 1 - (row + 1) / 16 + 0.002, 1, 1 - row / 16 - 0.002], p1, f.toRoad));
    const wrow = 12 + Math.floor(r() * 4);
    const p2 = f.face.clone().addScaledVector(f.toRoad, 0.08); p2.y = 1.8;
    fg.push(plane(f.F * 0.86, 3.2, [0, 1 - (wrow + 1) / 16 + 0.002, Math.min(1, f.F / 16), 1 - wrow / 16 - 0.002], p2, f.toRoad));
  }
  const kanMat = new THREE.MeshStandardMaterial({ map: kan, emissiveMap: kan, emissive: 0xffffff, emissiveIntensity: 0.35, side: THREE.DoubleSide, roughness: 0.6 });
  const fasMat = new THREE.MeshStandardMaterial({ map: fas, emissiveMap: fas, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.5 });
  if (kg.length) T.group.add(new THREE.Mesh(mergeGeometries(kg), kanMat));
  if (fg.length) T.group.add(new THREE.Mesh(mergeGeometries(fg), fasMat));

  // --- rooftop billboards on frames
  const bg = [], frames = [];
  let bc = 0;
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x3a3d42, metalness: 0.6, roughness: 0.5 });
  for (const f of roofs) {
    if (r() > 0.45) continue;
    const cell = bc++ % ADS.length;
    const u0 = (cell % 2) / 2, v1 = 1 - Math.floor(cell / 2) / 4;
    const w = Math.min(f.F * 1.1, 20), hh = w * 0.375;
    const pos = V(f.x, f.h + 2.5 + hh / 2, f.z).addScaledVector(f.toRoad, f.D * 0.3);
    bg.push(plane(w, hh, [u0 + 0.003, v1 - 0.25 + 0.004, u0 + 0.5 - 0.003, v1 - 0.004], pos, f.toRoad));
    for (const s of [-0.4, 0.4]) {
      const post = new THREE.BoxGeometry(0.4, 2.5 + hh, 0.4);
      const p = pos.clone().addScaledVector(f.tg, s * w).addScaledVector(f.toRoad, -0.4);
      post.translate(p.x, f.h + (2.5 + hh) / 2, p.z);
      frames.push(post);
    }
  }
  const billMat = new THREE.MeshStandardMaterial({ map: bill, emissiveMap: bill, emissive: 0xffffff, emissiveIntensity: 0.25, side: THREE.DoubleSide });
  if (bg.length) T.group.add(new THREE.Mesh(mergeGeometries(bg), billMat));
  if (frames.length) T.group.add(new THREE.Mesh(mergeGeometries(frames), steelMat));

  // --- giant video screens on the tallest roadside buildings
  const screens = [makeScreenCanvas(0), makeScreenCanvas(3)];
  const screenMats = screens.map((S) => new THREE.MeshBasicMaterial({ map: S.tex, toneMapped: false }));
  const big = fronts.filter((f) => f.h > 28 && f.F > 18).sort((a, b) => a.i - b.i);
  const want = Math.min(7, big.length);
  const used = [];
  for (let k = 0; k < want; k++) {
    const f = big[Math.floor((k * big.length) / want)];
    if (used.includes(f)) continue;
    used.push(f);
    const w = Math.min(f.F * 1.1, 28), hh = w * 9 / 16;
    // turned towards the oncoming cars so drivers can see it
    const look = f.toRoad.clone().multiplyScalar(0.75).addScaledVector(f.tg, -0.66).normalize();
    const pos = f.face.clone().addScaledVector(f.toRoad, 2.5).addScaledVector(f.tg, -w * 0.15);
    pos.y = Math.max(14 + hh / 2, Math.min(f.h - hh / 2 + 4, 22 + hh / 2));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), screenMats[k % 2]);
    scr.position.copy(pos); scr.lookAt(pos.clone().add(look));
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, hh + 0.8, 0.5), steelMat);
    frame.position.copy(pos).addScaledVector(look, -0.3); frame.lookAt(frame.position.clone().add(look));
    T.group.add(frame, scr);
  }
  // one huge corner screen on a tower near the start, like a famous crossing
  {
    const f = fronts.filter((q) => q.i > T.N * 0.92 || q.i < T.N * 0.08).sort((a, b) => b.h - a.h)[0];
    if (f) {
      const w = 34, hh = w * 9 / 16;
      const look = f.toRoad.clone().multiplyScalar(0.8).addScaledVector(f.tg, -0.6).normalize();
      const pos = f.face.clone().addScaledVector(f.toRoad, 3);
      pos.y = Math.max(f.h, 30) - hh / 2 + 6;
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), screenMats[1]);
      scr.position.copy(pos); scr.lookAt(pos.clone().add(look));
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 1, hh + 1, 0.6), steelMat);
      frame.position.copy(pos).addScaledVector(look, -0.35); frame.lookAt(frame.position.clone().add(look));
      T.group.add(frame, scr);
    }
  }

  // --- scrolling LED news tickers around building fronts
  const tickTex = canvasTex(2048, 64, (c, w, h) => {
    c.fillStyle = "#050505"; c.fillRect(0, 0, w, h);
    c.font = font(800, 40); c.textBaseline = "middle"; c.textAlign = "left";
    const items = ["● 東京ナイトGP 今夜開催", "● RACING STARS LIVE", "● 天気 晴れのち雨", "● 新幹線 新記録", "● ロボくん 大人気", "● GOOD LUCK RACERS!"];
    let x = 10;
    items.forEach((s, k) => { c.fillStyle = ["#ffd60a", "#ff4d6d", "#4cf3ff", "#7cff4c"][k % 4]; c.fillText(s, x, h / 2 + 2); x += c.measureText(s).width + 50; });
  });
  tickTex.wrapT = THREE.ClampToEdgeWrapping;
  const tickMat = new THREE.MeshBasicMaterial({ map: tickTex, toneMapped: false });
  const tg2 = [];
  fronts.filter((f) => f.h > 22 && !used.includes(f)).forEach((f, k) => {
    if (k % 4) return;
    const pos = f.face.clone().addScaledVector(f.toRoad, 0.2); pos.y = 8.2;
    tg2.push(plane(f.F * 0.95, 1.1, [0, 0, f.F / 60, 1], pos, f.toRoad));
  });
  if (tg2.length) T.group.add(new THREE.Mesh(mergeGeometries(tg2), tickMat));

  // --- vending machines and people on the pavements
  const vendTex = canvasTex(128, 256, (c, w, h) => {
    c.fillStyle = "#f1f1f1"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#cde8ff"; c.fillRect(8, 10, w - 16, 130);
    const cols = ["#e63946", "#2a9d8f", "#ffb703", "#3a86ff", "#ff006e", "#8ac926"];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) { c.fillStyle = cols[(x + y * 2) % 6]; c.fillRect(14 + x * 21, 18 + y * 31, 12, 24); }
    c.fillStyle = "#222"; c.fillRect(20, 160, w - 40, 20); c.fillRect(30, 210, w - 60, 26);
  }, false);
  const vendSide = new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.4 });
  const vendFront = new THREE.MeshStandardMaterial({ map: vendTex, emissiveMap: vendTex, emissive: 0xffffff, emissiveIntensity: 0.5 });
  const vendSpots = [];
  for (let i = 15; i < T.N; i += 37) {
    if (T.zone[i] !== "normal") continue;
    const side = (i / 37) % 2 < 1 ? 1 : -1;
    for (let q = 0; q < 2 + (i % 2); q++) vendSpots.push({ i, side, q });
  }
  const vend = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, 1.85, 0.75), [vendSide, vendSide, vendSide, vendSide, vendFront, vendSide], vendSpots.length);
  vendSpots.forEach((s, k) => {
    const [x, , z] = T.at(s.i, s.side * (T.wallOff + 5.4), 0);
    _o.position.set(x + T.tx[s.i] * s.q * 1.05, 0.93, z + T.tz[s.i] * s.q * 1.05);
    _o.lookAt(T.px[s.i] + T.tx[s.i] * s.q * 1.05, 0.93, T.pz[s.i] + T.tz[s.i] * s.q * 1.05);
    _o.updateMatrix(); vend.setMatrixAt(k, _o.matrix);
  });
  T.group.add(vend);

  const body = new THREE.CylinderGeometry(0.22, 0.26, 1.15, 7); body.translate(0, 0.78, 0);
  const head = new THREE.SphereGeometry(0.17, 8, 6); head.translate(0, 1.52, 0);
  const legs = new THREE.CylinderGeometry(0.18, 0.15, 0.5, 6); legs.translate(0, 0.25, 0);
  const personGeo = mergeGeometries([body, head, legs].map((g) => g.toNonIndexed()));
  const people = [];
  for (let i = 5; i < T.N; i += 9) {
    if (T.zone[i] !== "normal" || r() < 0.35) continue;
    const side = r() < 0.5 ? 1 : -1, n = 1 + Math.floor(r() * 4);
    for (let q = 0; q < n; q++) people.push({ i, lat: side * (T.wallOff + 1.6 + r() * 4.5), along: (r() - 0.5) * 8 });
  }
  const crowdMesh = new THREE.InstancedMesh(personGeo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), people.length);
  const shirt = [0x222222, 0x1d3557, 0xf1faee, 0x6c757d, 0xe63946, 0xffb703, 0x2a9d8f, 0x8d99ae, 0x3a0ca3, 0xffffff];
  people.forEach((p, k) => {
    const [x, , z] = T.at(p.i, p.lat, 0);
    _o.position.set(x + T.tx[p.i] * p.along, 0, z + T.tz[p.i] * p.along);
    _o.rotation.set(0, r() * 6.28, 0);
    const s = 0.85 + r() * 0.3; _o.scale.set(s, s, s);
    _o.updateMatrix(); crowdMesh.setMatrixAt(k, _o.matrix);
    crowdMesh.setColorAt(k, new THREE.Color(shirt[Math.floor(r() * shirt.length)]));
  });
  _o.scale.set(1, 1, 1);
  T.group.add(crowdMesh);

  // --- zebra crossings and strings of paper lanterns over the road
  const zebraTex = canvasTex(256, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "rgba(240,240,240,0.92)"; for (let x = 8; x < w; x += 32) c.fillRect(x, 0, 18, h); });
  const zebraMat = new THREE.MeshStandardMaterial({ map: zebraTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, roughness: 0.6 });
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xd00000, emissive: 0xff3b1f, emissiveIntensity: 0.4, roughness: 0.5 });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
  const lanterns = [], wires = [];
  let zc = 0;
  for (let i = 40; i < T.N; i += 110) {
    if (T.zone[i] !== "normal" || T.zone[(i + 6) % T.N] !== "normal") continue;
    const g = new THREE.Group();
    g.position.set(T.px[i], 0, T.pz[i]);
    g.lookAt(T.px[i] + T.tx[i], 0, T.pz[i] + T.tz[i]);
    g.updateMatrixWorld();
    if (zc++ % 2 === 0) {
      const zb = new THREE.Mesh(new THREE.PlaneGeometry(T.halfW * 2, 4.5), zebraMat);
      zb.material.map.repeat.set(T.halfW * 2 / 8, 1);
      zb.rotation.x = -Math.PI / 2; zb.position.y = 0.05;
      g.add(zb);
      T.group.add(g);
    } else {
      const span = T.wallOff * 2;
      for (const s of [-1, 1]) {
        const pole = new THREE.CylinderGeometry(0.12, 0.14, 8, 6); pole.translate(s * T.wallOff, 4, 0);
        pole.applyMatrix4(g.matrixWorld); wires.push(pole);
      }
      const wire = new THREE.CylinderGeometry(0.03, 0.03, span, 4); wire.rotateZ(Math.PI / 2); wire.translate(0, 7.6, 0);
      wire.applyMatrix4(g.matrixWorld); wires.push(wire);
      const nL = Math.floor(span / 1.6);
      for (let q = 0; q <= nL; q++) {
        const xx = -span / 2 + (q * span) / nL;
        const sag = 0.8 * (1 - (xx / (span / 2)) ** 2);
        const l = new THREE.SphereGeometry(0.42, 10, 8); l.scale(1, 1.35, 1); l.translate(xx, 7.0 - sag, 0);
        l.applyMatrix4(g.matrixWorld); lanterns.push(l);
      }
    }
  }
  if (lanterns.length) T.group.add(new THREE.Mesh(mergeGeometries(lanterns), lanternMat));
  if (wires.length) T.group.add(new THREE.Mesh(mergeGeometries(wires), wireMat));

  // --- Japanese traffic lights (horizontal)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x8d9399, metalness: 0.5 });
  const lightOn = [0x20ff9a, 0xffc300, 0xff2020].map((c) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, emissiveIntensity: 1.8 }));
  const lightOff = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });
  for (let i = 70; i < T.N; i += 150) {
    if (T.zone[i] !== "normal") continue;
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 6.5, 8), poleMat); pole.position.y = 3.25;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 3), poleMat); arm.position.set(0, 6.3, 1.5);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 0.35), poleMat); box.position.set(0, 6.3, 3);
    box.rotation.y = 0;
    g.add(pole, arm, box);
    const lit = Math.floor(i / 150) % 3;
    for (let q = 0; q < 3; q++) {
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.16, 12), q === lit ? lightOn[q] : lightOff);
      l.position.set(-0.45 + q * 0.45, 6.3, 3.18);
      g.add(l);
    }
    const [x, , z] = T.at(i, T.wallOff + 1.5, 0);
    g.position.set(x, 0, z);
    g.lookAt(T.px[i], 0, T.pz[i]);
    T.group.add(g);
  }

  // --- landmarks on the skyline: a red-and-white lattice tower and a very tall broadcast tower
  const towerMats = [];
  const aviation = [];
  function tower(x, z, H, bands, baseR, decks) {
    const parts = [];
    const nb = bands.length;
    for (let k = 0; k < nb; k++) {
      const y0 = (k / nb) * H, y1 = ((k + 1) / nb) * H;
      const r0 = baseR * (1 - y0 / H) ** 1.6 + 1.5, r1 = baseR * (1 - y1 / H) ** 1.6 + 1.5;
      const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, decks.length > 1 ? 12 : 4, 1, false).toNonIndexed();
      if (decks.length <= 1) g.rotateY(Math.PI / 4);
      g.translate(x, (y0 + y1) / 2, z);
      const c = new THREE.Color(bands[k]);
      const col = new Float32Array(g.attributes.position.count * 3);
      for (let q = 0; q < col.length; q += 3) { col[q] = c.r; col[q + 1] = c.g; col[q + 2] = c.b; }
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      g.deleteAttribute("uv");
      parts.push(g);
    }
    for (const [fy, fr, fh] of decks) {
      const g = new THREE.CylinderGeometry(fr, fr, fh, 16).toNonIndexed();
      g.translate(x, fy * H, z);
      const col = new Float32Array(g.attributes.position.count * 3).fill(0.85);
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      g.deleteAttribute("uv");
      parts.push(g);
    }
    const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.4, emissive: 0xffffff, emissiveIntensity: 0 }));
    towerMats.push(m.material);
    T.group.add(m);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
    tip.position.set(x, H + 2, z);
    T.group.add(tip);
    aviation.push(tip);
  }
  const red = 0xe85d04, white = 0xf1f1f1;
  tower(B.cx - B.r * 0.4, B.cz - B.r - 420, 330, [red, white, red, white, red, white, red, white, red], 45, [[0.45, 20, 10], [0.75, 9, 6]]);
  tower(B.cx + B.r * 0.9, B.cz + B.r + 480, 620, Array(12).fill(0xdfe7ee), 30, [[0.55, 18, 22], [0.75, 13, 10]]);

  // --- elevated train line around the city, with a train running on it
  const ex = (B.maxX - B.minX) / 2 + 125, ez = (B.maxZ - B.minZ) / 2 + 125;
  const ell = (a) => V(B.cx + Math.cos(a) * ex, 13, B.cz + Math.sin(a) * ez);
  const segs = 220, deck = [], pillars = [];
  for (let k = 0; k < segs; k++) {
    const a0 = (k / segs) * Math.PI * 2, a1 = ((k + 1) / segs) * Math.PI * 2;
    const p0 = ell(a0), p1 = ell(a1), len = p0.distanceTo(p1);
    const g = new THREE.BoxGeometry(7, 1.4, len + 0.3);
    _o.position.copy(p0).add(p1).multiplyScalar(0.5); _o.lookAt(p1); _o.updateMatrix();
    g.applyMatrix4(_o.matrix); deck.push(g);
    if (k % 5 === 0 && T.farFromTrack(p0.x, p0.z, T.wallOff + 6)) {
      const pl = new THREE.BoxGeometry(2, 13, 2); pl.translate(p0.x, 6.5, p0.z); pillars.push(pl);
    }
  }
  const concrete = new THREE.MeshStandardMaterial({ color: 0xbfc2c4, roughness: 0.9 });
  const viaduct = new THREE.Mesh(mergeGeometries([...deck, ...pillars]), concrete);
  viaduct.castShadow = true;
  T.group.add(viaduct);
  const trainTex = canvasTex(512, 64, (c, w, h) => {
    c.fillStyle = "#f4f4f4"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#2b9348"; c.fillRect(0, 44, w, 8);
    c.fillStyle = "#3a5a7a"; for (let x = 20; x < w - 20; x += 46) c.fillRect(x, 12, 32, 24);
  }, false);
  const trainLit = canvasTex(512, 64, (c, w, h) => { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff2c8"; for (let x = 20; x < w - 20; x += 46) c.fillRect(x, 12, 32, 24); }, false);
  const trainMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.2 });
  const sideMat = new THREE.MeshStandardMaterial({ map: trainTex, emissiveMap: trainLit, emissive: 0xffffff, emissiveIntensity: 0.15, roughness: 0.4 });
  const train = [];
  for (let k = 0; k < 6; k++) {
    const car = new THREE.Mesh(new THREE.BoxGeometry(3, 3.4, 19), [sideMat, sideMat, trainMat, trainMat, trainMat, trainMat]);
    car.castShadow = true;
    T.group.add(car);
    train.push(car);
  }
  const avgR = (ex + ez) / 2;
  let trainA = 0;

  // --- animation: video screens, tickers, the train, blinking tower lights
  let st = 0, acc = 0;
  T.animate = (dt) => {
    st += dt; acc += dt;
    if (acc > 0.08) { acc = 0; screens.forEach((S) => drawScreen(S, st, T)); }
    tickTex.offset.x = (tickTex.offset.x + dt * 0.06) % 1;
    trainA += (dt * 22) / avgR;
    train.forEach((car, k) => {
      const a = trainA - (k * 19.6) / avgR;
      const p = ell(a), q = ell(a + 0.01);
      car.position.set(p.x, 15.4, p.z);
      car.lookAt(q.x, 15.4, q.z);
    });
    const blink = Math.sin(st * 3) > 0.3;
    aviation.forEach((m) => (m.visible = blink));
  };
  screens.forEach((S) => drawScreen(S, 0, T));

  T.onLamps = (on) => {
    mat.emissiveIntensity = on ? 0.7 : 0;
    mat.color.setScalar(on ? 0.6 : 1);
    if (th.coverMat) { th.coverMat.emissiveIntensity = on ? 0.5 : 0.12; th.coverMat.color.setScalar(on ? 0.55 : 1); }
    kanMat.emissiveIntensity = on ? 1.6 : 0.35;
    fasMat.emissiveIntensity = on ? 1.2 : 0.3;
    billMat.emissiveIntensity = on ? 0.9 : 0.25;
    vendFront.emissiveIntensity = on ? 1.4 : 0.5;
    lanternMat.emissiveIntensity = on ? 2.5 : 0.4;
    sideMat.emissiveIntensity = on ? 1.2 : 0.15;
    screenMats.forEach((m) => m.color.setScalar(on ? 1 : 1.0));
    towerMats.forEach((m) => (m.emissiveIntensity = on ? 0.25 : 0));
  };
}
