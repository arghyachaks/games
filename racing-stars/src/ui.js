// In-race HUD: position, laps, times, leaderboard, minimap, speedometer, nitro, messages, results.
import { fmt } from "./race.js";

const $ = (id) => document.getElementById(id);

export class RaceUI {
  constructor(handlers) {
    this.h = handlers; // { onResults(data) }
    this.msgT = null;
    this.toastT = null;
    this.lastBoard = 0;
    this.gauge = $("h-gauge").getContext("2d");
    this.mm = $("minimap").getContext("2d");
  }

  hud(on) { $("hud").classList.toggle("hidden", !on); if (on) { $("h-keys").style.opacity = 1; setTimeout(() => ($("h-keys").style.opacity = 0), 9000); } }

  message(text, secs = 1.5, cls = "") {
    const m = $("h-msg");
    m.textContent = text;
    m.className = "msg show " + cls;
    clearTimeout(this.msgT);
    this.msgT = setTimeout(() => (m.className = "msg " + cls), secs * 1000);
  }

  toast(text) {
    const t = $("h-toast");
    t.textContent = text;
    t.classList.add("show");
    clearTimeout(this.toastT);
    this.toastT = setTimeout(() => t.classList.remove("show"), 2200);
  }

  setupMinimap(track, cars) {
    $("h-board").innerHTML = "";
    $("h-pos").textContent = "-";
    const b = track.outline();
    const pad = 22, S = 220;
    const sc = (S - pad * 2) / Math.max(b.maxX - b.minX, b.maxZ - b.minZ);
    const ox = (S - (b.maxX - b.minX) * sc) / 2, oz = (S - (b.maxZ - b.minZ) * sc) / 2;
    this.map = (x, z) => [ox + (x - b.minX) * sc, S - (oz + (z - b.minZ) * sc)];
    const c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d");
    g.lineJoin = "round";
    g.beginPath();
    for (let i = 0; i <= track.N; i += 3) {
      const [x, y] = this.map(track.px[i % track.N], track.pz[i % track.N]);
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath();
    g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 10; g.stroke();
    g.strokeStyle = "#cfd8ea"; g.lineWidth = 4; g.stroke();
    const [sx, sy] = this.map(track.px[0], track.pz[0]);
    g.fillStyle = "#fff"; g.fillRect(sx - 2, sy - 7, 4, 14);
    this.mapBase = c;
  }

  drawMinimap(race) {
    const g = this.mm;
    g.clearRect(0, 0, 220, 220);
    g.drawImage(this.mapBase, 0, 0);
    if (race.coins) {
      g.fillStyle = "#ffc300";
      for (const k of race.coins) if (!k.got) { const [x, y] = this.map(k.x, k.z); g.fillRect(x - 2, y - 2, 4, 4); }
    }
    for (const c of race.cars) {
      if (c.out) continue;
      const [x, y] = this.map(c.phys.x, c.phys.z);
      g.beginPath();
      g.arc(x, y, c.player ? 7 : 5, 0, Math.PI * 2);
      g.fillStyle = c.player ? "#ffd60a" : c.color;
      g.fill();
      g.lineWidth = 2; g.strokeStyle = c.player ? "#000" : "rgba(0,0,0,0.6)"; g.stroke();
    }
  }

  drawGauge(p) {
    const g = this.gauge, cx = 130, cy = 130, R = 112;
    g.clearRect(0, 0, 260, 260);
    const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
    const maxKmh = Math.ceil(p.vmax * 3.6 * 1.15 / 20) * 20;
    g.lineCap = "round";
    g.beginPath(); g.arc(cx, cy, R, a0, a1); g.strokeStyle = "rgba(5,10,22,0.55)"; g.lineWidth = 22; g.stroke();
    g.beginPath(); g.arc(cx, cy, R, a0, a1); g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 14; g.stroke();
    const kmh = Math.abs(p.vF) * 3.6;
    const f = Math.min(1, kmh / maxKmh);
    const grd = g.createLinearGradient(0, 260, 260, 0);
    grd.addColorStop(0, "#4cc9f0"); grd.addColorStop(0.6, "#ffd60a"); grd.addColorStop(1, "#ff3d6e");
    g.beginPath(); g.arc(cx, cy, R, a0, a0 + (a1 - a0) * f); g.strokeStyle = p.nitroOn ? "#7b2ff7" : grd; g.lineWidth = 14; g.stroke();
    // rpm ring
    g.beginPath(); g.arc(cx, cy, R - 20, a0, a0 + (a1 - a0) * p.rpm); g.strokeStyle = p.rpm > 0.88 ? "#ff3d6e" : "rgba(255,255,255,0.55)"; g.lineWidth = 4; g.stroke();
    g.fillStyle = "rgba(255,255,255,0.7)"; g.font = "bold 12px sans-serif"; g.textAlign = "center";
    for (let k = 0; k <= maxKmh; k += maxKmh > 300 ? 50 : 40) {
      const a = a0 + (a1 - a0) * (k / maxKmh);
      g.fillText(k, cx + Math.cos(a) * (R - 36), cy + Math.sin(a) * (R - 36) + 4);
    }
  }

  updateHud(race) {
    const P = race.player, p = P.phys;
    $("h-speed").textContent = Math.round(Math.abs(p.vF) * 3.6);
    $("h-gear").textContent = p.gear < 0 ? "R" : p.vF < 0.3 && p.vF > -0.3 ? "N" : p.electric ? "D" : p.gear;
    $("h-nitro").style.width = `${Math.round(p.nitro * 100)}%`;
    this.drawGauge(p);
    this.drawMinimap(race);
    const laps = race.opts.laps;
    $("h-lap").textContent = race.mode === "elim" ? `${Math.max(1, P.lap + 1)}` : `${Math.max(1, Math.min(laps, P.lap + 1))}/${laps}`;
    $("h-pos").textContent = race.cars.length === 1 ? "🏁" : P.pos || "-";
    $("h-of").textContent = race.cars.length === 1 ? "" : `/${race.cars.length}`;
    const obj = race.objective();
    if (obj !== this.lastObj) { this.lastObj = obj; $("h-obj").innerHTML = obj; $("h-obj").classList.toggle("hidden", !obj); }
    $("h-time").textContent = fmt(race.raceTime || 0);
    $("h-best").textContent = fmt(P.bestLap);
    const now = performance.now();
    if (race.order && now - this.lastBoard > 250) {
      this.lastBoard = now;
      $("h-board").innerHTML = race.order.map((c, i) =>
        `<div class="${c.player ? "me" : ""} ${c.out || c.knocked ? "out" : ""}"><b>${i + 1}</b><i style="background:${c.player ? "#ffd60a" : c.color}"></i>${esc(c.name)}</div>`).join("");
    }
  }

  pause(on) { $("pause").classList.toggle("hidden", !on); }

  controlsCard(on, testDrive) {
    $("h-controls").classList.toggle("hidden", !on);
    $("h-test").classList.toggle("hidden", !testDrive);
  }

  showResults(d) {
    this.hud(false);
    this.controlsCard(false);
    const info = this.h.onResults(d) || {};
    this.lastInfo = info;
    const coins = info.coins ?? d.coins;
    if (d.event) {
      const st = info.stars3 || 0;
      $("res-title").innerHTML = `<span class="res-stars">${[0, 1, 2].map((k) => `<span class="${k < st ? "on" : ""}" style="animation-delay:${0.3 + k * 0.35}s">★</span>`).join("")}</span>` +
        (st === 3 ? "Perfect!" : st === 2 ? "Great driving!" : st === 1 ? "Good start!" : "No stars this time");
    } else
      $("res-title").textContent = d.pos === 1 ? "🏆 You won!" : d.pos === 2 ? "🥈 Second place!" : d.pos === 3 ? "🥉 Third place!" : `You finished P${d.pos}`;
    $("res-table").innerHTML = d.res.map((r, i) =>
      `<tr class="${r.player ? "me" : ""}"><td class="p">${i + 1}</td><td><i style="background:${r.player ? "#ffd60a" : r.color}"></i>${esc(r.name)}${r.boss ? " 👑" : ""}</td><td>${r.car}</td><td>${r.label || fmt(r.time)}</td></tr>`).join("");
    const modeLine = d.mode === "coins" ? `<div>Coins grabbed <b>${d.coinsGot} / ${d.coinsTotal}</b></div>`
      : d.mode === "drift" ? `<div>Drift points <b>${d.drift.toLocaleString()}</b></div>`
      : d.mode === "boss" && d.pos !== 1 ? `<div>Behind the boss by <b>${d.bossGap.toFixed(1)} s</b></div>` : "";
    const parts = d.event ? [
        info.goalsHtml || "",
        modeLine,
        `<div>Coins <b>+${coins} 🪙</b>${info.newStars ? ` · ${info.newStars} new ⭐ bonus!` : ""}</div>`,
        `<div>Best lap <b>${fmt(d.best)}</b>${info.newBestLap ? " · new personal record!" : ""}</div>`,
      ] : d.testDrive
      ? [`<div>Test drive: <b>no coins or points</b> — unlock this car in the Garage to earn them</div>`, `<div>Score <b>${d.score.toLocaleString()}</b></div>`]
      : [`<div>Score <b>${d.score.toLocaleString()}</b>${info.newHigh ? " · 🎉 new high score!" : ""}</div>`,
        `<div>Points <b>+${info.stars} ⭐</b></div>`,
        `<div>Coins <b>+${coins} 🪙</b></div>`,
        `<div>Best lap <b>${fmt(d.best)}</b>${info.newBestLap ? " · new personal record!" : ""}</div>`,
        `<div>Drift points <b>${d.drift}</b></div>`];
    if (info.trophies && info.trophies.length) parts.push(...info.trophies.map((t) => `<div class="res-trophy">${t.icon} Trophy: <b>${esc(t.name)}</b> · +${t.coins} 🪙</div>`));
    if (info.daily) parts.push(`<div class="res-trophy">📅 Daily challenge complete! +${info.daily} 🪙 · ${info.streak}-day streak 🔥</div>`);
    $("res-extra").innerHTML = parts.join("");
    $("res-next").classList.toggle("hidden", !info.next);
    $("res-help").textContent = d.event ? (info.stars3 < 3 ? "Tip: upgrade your car in the Garage, or try a faster car, to get more stars." : "Brilliant! On to the next event.") : d.testDrive ? "Race again to keep testing, or go to the Garage to choose a car you own."
      : "Points ⭐ decide who leads the family leaderboard (Menu → Records). Spend coins 🪙 on new cars in the Garage.";
    $("results").classList.remove("hidden");
  }
}

export function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
