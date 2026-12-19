// Arcade-realistic car physics. Acceleration and top speed come straight from each car's specs:
// a(v) = a0 * (1 - (v/vmax)^2), with a0 chosen so 0-100 km/h takes exactly the listed time.
// Grip, weight transfer, sliding and drifting are modelled in the car's own frame.

const G = 9.81;

export class CarPhysics {
  constructor(car) {
    const s = car.specs;
    this.car = car;
    this.vmax = s.topKmh / 3.6;
    const v100 = 100 / 3.6;
    this.a0 = (this.vmax * Math.atanh(v100 / this.vmax)) / s.zeroTo100;
    this.wb = car.dims.wheelbase;
    this.wheelR = car.dims.wheelR;
    this.grip = car.grip;
    this.handling = car.handling;
    this.brakeG = 0.95 + 0.35 * car.braking;
    this.offroad = car.offroad || 0.45;
    this.nitroPower = car.nitro;
    this.electric = !!car.electric;
    this.reset(0, 0, 0);
  }

  reset(x, z, yaw) {
    this.x = x; this.z = z; this.yaw = yaw;
    this.vF = 0; this.vL = 0; this.yawRate = 0;
    this.steerAngle = 0;
    this.nitro = 1;           // tank, 0..1
    this.nitroOn = false;
    this.wheelSpin = 0;
    this.pitch = 0; this.roll = 0;
    this.accel = 0; this.latAcc = 0;
    this.drifting = false;
    this.slip = 0;
    this.rpm = 0.15; this.gear = 1;
  }

  get speed() { return Math.hypot(this.vF, this.vL); }
  get fx() { return Math.sin(this.yaw); }
  get fz() { return Math.cos(this.yaw); }
  // right-hand side of the car (forward x up)
  get rx() { return -Math.cos(this.yaw); }
  get rz() { return Math.sin(this.yaw); }

  /** input: {throttle, brake, steer (-1 left .. 1 right), handbrake, nitro}; surf: {grip, offroad, wet} */
  step(dt, input, surf) {
    if (surf.air) { // flying: no grip, keep going, spin slows down
      this.x += this.vx * dt; this.z += this.vz * dt;
      this.yaw += this.yawRate * dt;
      this.yawRate *= Math.exp(-1.5 * dt);
      this.wheelSpin += (this.vF / this.wheelR) * dt;
      this.drifting = false; this.slip = 0;
      this.rpm += ((0.35 + 0.6 * input.throttle) - this.rpm) * Math.min(1, 8 * dt);
      return;
    }
    if (input.hold) { this.vF = 0; this.vL = 0; this.yawRate = 0; this.rpm += ((0.18 + 0.6 * (input.rev || 0)) - this.rpm) * Math.min(1, 8 * dt); return; }
    const grassy = surf.offroad;
    const surfGrip = surf.grip;
    const vmaxSurf = this.vmax * (grassy ? 0.42 + 0.45 * this.offroad : 1);
    // nitro
    this.nitroOn = input.nitro && this.nitro > 0.01 && this.vF > 2 && input.throttle > 0.1;
    if (this.nitroOn) this.nitro = Math.max(0, this.nitro - dt / (4.5 * this.nitroPower));
    else this.nitro = Math.min(1, this.nitro + dt * 0.012);
    const boost = this.nitroOn ? 1 + 0.55 * this.nitroPower : 1;
    const vcap = vmaxSurf * (this.nitroOn ? 1.15 : 1) * (input.topSpeedScale || 1);

    // longitudinal
    let a = 0;
    const vF = this.vF;
    if (input.throttle > 0 && vF > -0.5) {
      const r = Math.max(0, vF) / vcap;
      a += input.throttle * this.a0 * (input.powerScale || 1) * boost * Math.max(0, 1 - r * r);
      if (r > 1) a -= (r - 1) * 6; // above top speed (e.g. after nitro): slow back down
    }
    if (input.brake > 0) {
      if (vF > 0.8) a -= input.brake * this.brakeG * G * Math.min(1, surfGrip + 0.15);
      else if (input.throttle === 0) a -= input.brake * (vF > -7 ? 5 : 0); // reverse
    }
    if (input.throttle === 0 && input.brake === 0) a -= Math.sign(vF) * (0.35 + 0.0009 * vF * vF);
    a -= Math.sign(vF) * (0.12 + (grassy ? 0.9 + 0.025 * Math.abs(vF) : 0));
    if (input.handbrake) a -= Math.sign(vF) * 3.5;
    // reverse driving when throttle and moving backwards: brake to zero first
    if (input.throttle > 0 && vF < -0.5) a += 8;
    const prevV = this.vF;
    this.vF += a * dt;
    if (input.throttle === 0 && input.brake === 0 && Math.sign(prevV) !== Math.sign(this.vF)) this.vF = 0;
    this.accel = (this.vF - prevV) / dt;

    // steering: less lock at speed
    const spd = Math.abs(this.vF);
    const maxSteer = 0.58 / (1 + spd / (16 + 10 * this.handling));
    const target = -input.steer * maxSteer; // positive yaw turns left
    this.steerAngle += Math.max(-dt * 3.2, Math.min(dt * 3.2, target - this.steerAngle));

    // yaw from steering geometry, limited by tyre grip
    const gripNow = this.grip * surfGrip * (input.handbrake ? 0.6 : 1);
    const aLatMax = G * 1.18 * gripNow;
    let yrTarget = (this.vF / this.wb) * Math.tan(this.steerAngle);
    const yrLimit = aLatMax / Math.max(spd, 3);
    if (Math.abs(yrTarget) > yrLimit) yrTarget = Math.sign(yrTarget) * (yrLimit + (Math.abs(yrTarget) - yrLimit) * 0.25); // understeer
    if (input.handbrake && spd > 8) yrTarget *= 1.6; // rear steps out
    const response = 6 + 7 * this.handling;
    this.yawRate += (yrTarget - this.yawRate) * Math.min(1, response * dt);
    const dyaw = this.yawRate * dt;
    this.yaw += dyaw;

    // the old velocity is now partly sideways: grip pulls it back in line
    this.vL += this.vF * dyaw;
    const lateralGrip = (input.handbrake ? 1.2 : 7.5 + 4 * this.handling) * gripNow;
    const before = this.vL;
    this.vL *= Math.exp(-lateralGrip * dt);
    // sliding scrubs forward speed a little
    this.vF -= Math.sign(this.vF) * Math.min(Math.abs(this.vF), Math.abs(before - this.vL) * 0.25);
    this.slip = Math.abs(this.vL);
    this.drifting = this.slip > 2.6 && spd > 12;
    if (this.drifting) this.nitro = Math.min(1, this.nitro + dt * 0.08);
    this.latAcc = this.vF * this.yawRate;

    // integrate position
    const vx = this.fx * this.vF + this.rx * this.vL;
    const vz = this.fz * this.vF + this.rz * this.vL;
    this.x += vx * dt;
    this.z += vz * dt;
    this.wheelSpin += (this.vF / this.wheelR) * dt;

    // body motion (visual)
    const tp = Math.max(-0.05, Math.min(0.05, -this.accel * 0.0045));
    const tr = Math.max(-0.07, Math.min(0.07, -this.latAcc * 0.0055));
    this.pitch += (tp - this.pitch) * Math.min(1, 8 * dt);
    this.roll += (tr - this.roll) * Math.min(1, 8 * dt);

    // engine sound helpers: simulated gearbox
    const ratio = Math.max(0, this.vF) / this.vmax;
    const gears = this.electric ? 1 : 6;
    const g = this.electric ? 1 : Math.min(gears, 1 + Math.floor(Math.pow(ratio, 0.85) * gears * 1.02));
    this.gear = this.vF < -0.5 ? -1 : g;
    const lo = (g - 1) / gears, hi = g / gears;
    const within = this.electric ? ratio : Math.max(0, Math.min(1, (Math.pow(ratio, 0.85) * 1.02 - lo) / (hi - lo)));
    const target2 = 0.18 + 0.78 * within * (0.6 + 0.4 * input.throttle);
    this.rpm += (target2 - this.rpm) * Math.min(1, 10 * dt);
  }

  get vx() { return this.fx * this.vF + this.rx * this.vL; }
  get vz() { return this.fz * this.vF + this.rz * this.vL; }

  /** Apply a world-space velocity change (from collisions). */
  impulse(dvx, dvz) {
    this.vF += dvx * this.fx + dvz * this.fz;
    this.vL += dvx * this.rx + dvz * this.rz;
  }
}
