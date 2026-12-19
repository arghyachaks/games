// Computer drivers: follow the track with a look-ahead point, brake for corners using curvature,
// change lanes to overtake, use nitro on straights. Difficulty scales grip use and power.

export const DIFFICULTY = {
  easy: { skill: 0.8, power: 0.86, mistakes: 0.6 },
  medium: { skill: 0.9, power: 0.95, mistakes: 0.3 },
  hard: { skill: 0.98, power: 1.02, mistakes: 0.1 },
};

export class AIDriver {
  constructor(phys, track, level, seed) {
    this.p = phys;
    this.track = track;
    this.lv = DIFFICULTY[level] || DIFFICULTY.medium;
    this.lane = ((seed % 5) - 2) * 2.2;
    this.laneTarget = this.lane;
    this.t = seed * 1.7;
    this.input = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false, powerScale: 1, topSpeedScale: 1 };
    this.personal = 0.96 + ((seed * 37) % 9) / 100; // small differences between drivers
    this.stuck = 0;
  }

  update(dt, me, others, playerGap) {
    const p = this.p, tr = this.track;
    this.t += dt;
    const spd = Math.max(0, p.vF);
    const idx = me.idx;
    // overtaking: if someone is close ahead in my lane, move over
    if (Math.random() < dt * 0.5) this.laneTarget = Math.max(-5, Math.min(5, this.laneTarget + (Math.random() - 0.5) * 3));
    for (const o of others) {
      if (o === me) continue;
      const ahead = tr.ahead(idx, o.idx);
      if (ahead > 0 && ahead < 14 && Math.abs(o.lat - me.lat) < 2.6 && o.phys.vF < p.vF + 1) {
        this.laneTarget = o.lat > 0 ? o.lat - 4 : o.lat + 4;
        break;
      }
    }
    this.laneTarget = Math.max(-tr.halfW + 2.2, Math.min(tr.halfW - 2.2, this.laneTarget));
    this.lane += (this.laneTarget - this.lane) * Math.min(1, dt * 0.8);

    // aim at a point ahead
    const look = 9 + spd * 0.55;
    const ti = tr.idxAhead(idx, look);
    const tx = tr.px[ti] + tr.nx[ti] * this.lane, tz = tr.pz[ti] + tr.nz[ti] * this.lane;
    const dx = tx - p.x, dz = tz - p.z;
    const fwd = dx * p.fx + dz * p.fz, side = dx * p.rx + dz * p.rz;
    const ang = Math.atan2(side, Math.max(1, fwd));
    this.input.steer = Math.max(-1, Math.min(1, ang * 2.6));

    // corner speed from the sharpest curve coming up
    let kmax = 0;
    const range = 20 + spd * 2.2;
    for (let d = 8; d < range; d += 6) kmax = Math.max(kmax, Math.abs(tr.curv[tr.idxAhead(idx, d)]));
    const aLat = 9.81 * 1.12 * p.grip * this.lv.skill * this.personal;
    const vCorner = kmax > 1e-4 ? Math.sqrt(aLat / kmax) : 999;
    let vTarget = Math.min(vCorner, p.vmax);
    // rubber band: keep races close and fun
    let power = this.lv.power * this.personal;
    if (playerGap > 120) power *= 0.9;          // far ahead of the player: ease off
    else if (playerGap < -120) power *= 1.12;   // far behind: catch up
    this.input.powerScale = power;
    this.input.topSpeedScale = Math.min(1.08, power);
    if (spd < vTarget - 0.5) { this.input.throttle = 1; this.input.brake = 0; }
    else if (spd > vTarget + 2.5) { this.input.throttle = 0; this.input.brake = Math.min(1, (spd - vTarget) / 8); }
    else { this.input.throttle = 0.4; this.input.brake = 0; }
    // nitro on long straights
    this.input.nitro = kmax < 0.004 && spd > 25 && p.nitro > 0.3 && Math.sin(this.t * 0.7 + this.lane) > 0.3;
    // unstick
    if (spd < 1.5 && this.input.throttle > 0) this.stuck += dt; else this.stuck = 0;
    return this.input;
  }
}
