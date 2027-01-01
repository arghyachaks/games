// Keyboard, mouse and trackpad. "…P" values are true for one frame only.
const down = new Set(), tapped = new Set(); let mx = 0, my = 0, buttons = 0, clicked = 0, wheel = 0, wheelT = 0, free = false, mode = "fly"; const cur = { x: innerWidth / 2, y: innerHeight / 2 };
export let sens = 1; export const setSens = (v) => (sens = v); export const setMode = (m) => (mode = m);
export function lockMouse(c) { if (mode !== "fly") return; try { c.requestPointerLock()?.then?.(() => (free = false), () => (free = true)); } catch { free = true; } }
const code = (e) => e.code || (/^[a-z]$/i.test(e.key) ? "Key" + e.key.toUpperCase() : /^\d$/.test(e.key) ? "Digit" + e.key : e.key === " " ? "Space" : e.key === "Shift" ? "ShiftLeft" : e.key);
export function initInput(canvas, active) {
  addEventListener("keydown", (e) => { if (!active()) return; const c = code(e); if (/^(Space|Arrow|Page|Tab)/.test(c)) e.preventDefault(); if (!e.repeat) tapped.add(c); down.add(c); }); addEventListener("keyup", (e) => down.delete(code(e))); addEventListener("blur", () => { down.clear(); buttons = 0; });
  canvas.addEventListener("mousedown", (e) => { if (!active()) return; cur.x = e.clientX; cur.y = e.clientY; if (!document.pointerLockElement) lockMouse(canvas); buttons |= 1 << e.button; clicked |= 1 << e.button; }); addEventListener("mouseup", (e) => (buttons &= ~(1 << e.button)));
  addEventListener("mousemove", (e) => { cur.x = e.clientX; cur.y = e.clientY; if (active() && (mode !== "fly" ? buttons & 4 : document.pointerLockElement || buttons || free) && Math.abs(e.movementX) + Math.abs(e.movementY) < 400) { mx += e.movementX * sens; my += e.movementY * sens; } });
  canvas.addEventListener("wheel", (e) => { if (active()) { wheel += e.deltaY; e.preventDefault(); } }, { passive: false }); canvas.addEventListener("contextmenu", (e) => e.preventDefault());
}
const k = (...c) => (c.some((x) => down.has(x)) ? 1 : 0), t = (...c) => c.some((x) => tapped.has(x));
export function readInput() {
  let cycle = 0; const zoom = wheel; if (Math.abs(wheel) > 90 && performance.now() - wheelT > 350) { cycle = wheel > 0 ? 1 : -1; wheelT = performance.now(); wheel = 0; } wheel *= 0.9;
  const o = { lookX: mx, lookY: my, x: cur.x, y: cur.y, cycle, zoom, weapon: [1, 2, 3, 4, 5].findIndex((n) => tapped.has("Digit" + n)), side: k("KeyD") - k("KeyA"), fwd: k("KeyW", "ArrowUp") - k("KeyS", "ArrowDown"), turn: k("KeyE", "ArrowRight") - k("KeyQ", "ArrowLeft"), lift: k("Space") - k("KeyC", "ControlLeft"), tilt: k("PageUp", "KeyI") - k("PageDown", "KeyK"), boost: k("ShiftLeft", "ShiftRight"),
    fire: k("KeyF") || !!(buttons & 1) || !!(clicked & 1), fireP: t("KeyF") || !!(clicked & 1), clickP: !!(clicked & 1), flareP: t("KeyR") || !!(clicked & 4), thermalP: t("KeyT"), viewP: t("KeyV"), morphP: t("KeyX"), guideP: t("KeyG"), spaceP: t("Space"), nextP: t("Enter", "KeyN") };
  mx = my = 0; wheel = mode === "fly" ? wheel : 0; tapped.clear(); clicked = 0; return o;
}
export function clearInput() { down.clear(); tapped.clear(); buttons = clicked = mx = my = wheel = 0; }
