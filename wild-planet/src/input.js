// Keyboard, trackpad/mouse. "…Pressed" values are true for one frame.
const down = new Set(), tapped = new Set();
let mx = 0, my = 0, buttons = 0, clicked = 0;
export function initInput(canvas, active) {
  addEventListener("keydown", (e) => { if (!active()) return; if (/^(Space|Arrow)/.test(e.code)) e.preventDefault(); if (!e.repeat) tapped.add(e.code); down.add(e.code); });
  addEventListener("keyup", (e) => down.delete(e.code));
  addEventListener("blur", () => { down.clear(); buttons = 0; });
  canvas.addEventListener("mousedown", (e) => {
    if (!active()) return;
    if (!document.pointerLockElement) { try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* keyboard look still works */ } }
    buttons |= 1 << e.button; clicked |= 1 << e.button;
  });
  addEventListener("mouseup", (e) => (buttons &= ~(1 << e.button)));
  addEventListener("mousemove", (e) => { if (active() && (document.pointerLockElement || buttons)) { mx += e.movementX; my += e.movementY; } });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
}
const k = (...c) => c.some((x) => down.has(x)), t = (...c) => c.some((x) => tapped.has(x));
export function readInput() {
  const out = {
    moveX: (k("KeyD") ? 1 : 0) - (k("KeyA") ? 1 : 0),
    moveZ: (k("KeyW", "ArrowUp") ? 1 : 0) - (k("KeyS", "ArrowDown") ? 1 : 0),
    turn: (k("KeyE", "ArrowRight") ? 1 : 0) - (k("KeyQ", "ArrowLeft") ? 1 : 0),
    lookX: mx, lookY: my, run: k("ShiftLeft", "ShiftRight"),
    jump: k("Space"), jumpPressed: t("Space"),
    fire: k("KeyF", "Enter") || !!(buttons & 1) || !!(clicked & 1),
    stun: k("KeyR") || !!(buttons & 4), stunPressed: t("KeyR") || !!(clicked & 4),
    gogglesPressed: t("KeyG"), sniffPressed: t("KeyC"), actPressed: t("KeyV"), pausePressed: t("KeyP", "Escape"),
  };
  mx = my = 0; tapped.clear(); clicked = 0;
  return out;
}
export function clearInput() { down.clear(); tapped.clear(); buttons = clicked = mx = my = 0; }
