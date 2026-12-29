// Keyboard, trackpad/mouse. "…Pressed" values are true for one frame.
const down = new Set(), tapped = new Set();
let mx = 0, my = 0, buttons = 0, clicked = 0, wheel = 0, wheelT = 0;
let free = false; // if the browser won't capture the mouse, moving it still turns the view
export function lockMouse(canvas) { try { canvas.requestPointerLock()?.then?.(() => (free = false), () => (free = true)); } catch { free = true; } }
export let sens = 1; export const setSens = (v) => (sens = v);
// some keyboards and remote desktops send no key code, so fall back to the letter itself
const code = (e) => e.code || (/^[a-z]$/i.test(e.key) ? "Key" + e.key.toUpperCase() : /^\d$/.test(e.key) ? "Digit" + e.key : e.key === " " ? "Space" : e.key === "Shift" ? "ShiftLeft" : e.key);
export function initInput(canvas, active) {
  addEventListener("keydown", (e) => { if (!active()) return; const c = code(e); if (/^(Space|Arrow|Page)/.test(c)) e.preventDefault(); if (!e.repeat) tapped.add(c); down.add(c); });
  addEventListener("keyup", (e) => down.delete(code(e)));
  addEventListener("blur", () => { down.clear(); buttons = 0; });
  canvas.addEventListener("mousedown", (e) => {
    if (!active()) return;
    if (!document.pointerLockElement) { lockMouse(canvas); }
    buttons |= 1 << e.button; clicked |= 1 << e.button;
  });
  addEventListener("mouseup", (e) => (buttons &= ~(1 << e.button)));
  addEventListener("mousemove", (e) => { if (active() && (document.pointerLockElement || buttons || free) && Math.abs(e.movementX) + Math.abs(e.movementY) < 400) { mx += e.movementX * sens; my += e.movementY * sens; } });
  canvas.addEventListener("wheel", (e) => { if (active()) { wheel += e.deltaY; e.preventDefault(); } }, { passive: false });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
}
const k = (...c) => c.some((x) => down.has(x)), t = (...c) => c.some((x) => tapped.has(x));
export function readInput() {
  let cycle = 0; if (Math.abs(wheel) > 90 && performance.now() - wheelT > 350) { cycle = wheel > 0 ? 1 : -1; wheelT = performance.now(); wheel = 0; } wheel *= 0.9;
  const out = {
    cycle, weapon: [1, 2, 3, 4, 5].findIndex((n) => tapped.has("Digit" + n)), bombPressed: t("KeyT"), tilt: (k("PageUp") ? 1 : 0) - (k("PageDown") ? 1 : 0),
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
