// Keyboard and game-controller input, smoothed into analog-style values.
const keys = new Set();
const pressed = new Set();
addEventListener("keydown", (e) => {
  if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return; // typing a name is not driving
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  if (!keys.has(e.code)) pressed.add(e.code);
  keys.add(e.code);
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => keys.clear());

const state = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };

export function wasPressed(code) {
  if (pressed.has(code)) { pressed.delete(code); return true; }
  return false;
}
export function clearPressed() { pressed.clear(); }

function pad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) if (p && p.connected) return p;
  return null;
}

let padButtonsPrev = [];
export function padPressed(i) {
  const p = pad();
  if (!p) return false;
  const now = !!(p.buttons[i] && p.buttons[i].pressed);
  const was = !!padButtonsPrev[i];
  return now && !was;
}

export function readDriving(dt) {
  const up = keys.has("ArrowUp") || keys.has("KeyW");
  const down = keys.has("ArrowDown") || keys.has("KeyS");
  const left = keys.has("ArrowLeft") || keys.has("KeyA");
  const right = keys.has("ArrowRight") || keys.has("KeyD");
  let throttle = up ? 1 : 0, brake = down ? 1 : 0;
  let steerTarget = (right ? 1 : 0) - (left ? 1 : 0);
  let handbrake = keys.has("Space");
  let nitro = keys.has("ShiftLeft") || keys.has("ShiftRight") || keys.has("KeyN");
  const p = pad();
  let analog = false;
  if (p) {
    const ax = p.axes[0] || 0;
    if (Math.abs(ax) > 0.12) { steerTarget = Math.sign(ax) * ((Math.abs(ax) - 0.12) / 0.88); analog = true; }
    const rt = p.buttons[7] ? p.buttons[7].value : 0, lt = p.buttons[6] ? p.buttons[6].value : 0;
    if (rt > 0.05) throttle = Math.max(throttle, rt);
    if (lt > 0.05) brake = Math.max(brake, lt);
    if (p.buttons[0] && p.buttons[0].pressed) nitro = true;
    if (p.buttons[2] && p.buttons[2].pressed) handbrake = true;
    padButtonsPrev = p.buttons.map((b) => b.pressed);
  }
  // keyboard steering ramps in and out so the car doesn't twitch
  if (analog) state.steer = steerTarget;
  else {
    const rate = steerTarget === 0 ? 7 : (Math.sign(steerTarget) !== Math.sign(state.steer) ? 9 : 4.5);
    state.steer += Math.max(-rate * dt, Math.min(rate * dt, steerTarget - state.steer));
  }
  state.throttle = throttle;
  state.brake = brake;
  state.handbrake = handbrake;
  state.nitro = nitro;
  return state;
}
