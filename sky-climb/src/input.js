// Keyboard, mouse and trackpad. The mouse only turns the view: everything can be played with the keyboard alone.
const down = new Set(), tapped = new Set(); let mx = 0, my = 0, buttons = 0, wheel = 0, sens = 1, lockT = 0; export const setSens = (v) => (sens = v);
const code = (e) => e.code || (/^[a-z]$/i.test(e.key) ? "Key" + e.key.toUpperCase() : e.key === " " ? "Space" : e.key === "Shift" ? "ShiftLeft" : e.key);
export function lockMouse(c) { try { c.requestPointerLock()?.catch?.(() => {}); } catch { /* drag to look instead */ } }
export function initInput(canvas, active) {
  document.addEventListener("pointerlockchange", () => (lockT = performance.now())); // the first move after a click can jump
  addEventListener("keydown", (e) => { if (!active()) return; const c = code(e); if (/^(Space|Arrow|Page|Tab)/.test(c)) e.preventDefault(); if (!e.repeat) tapped.add(c); down.add(c); }); addEventListener("keyup", (e) => down.delete(code(e))); addEventListener("blur", () => { down.clear(); buttons = 0; });
  canvas.addEventListener("mousedown", (e) => { if (!active()) return; if (!document.pointerLockElement) lockMouse(canvas); buttons |= 1 << e.button; }); addEventListener("mouseup", (e) => (buttons &= ~(1 << e.button)));
  addEventListener("mousemove", (e) => { if (active() && performance.now() - lockT > 150 && (document.pointerLockElement || buttons) && Math.abs(e.movementX) + Math.abs(e.movementY) < 400) { mx += e.movementX * sens; my += e.movementY * sens; } });
  canvas.addEventListener("wheel", (e) => { if (active()) { wheel += e.deltaY; e.preventDefault(); } }, { passive: false }); canvas.addEventListener("contextmenu", (e) => e.preventDefault());
}
const k = (...c) => (c.some((x) => down.has(x)) ? 1 : 0), t = (...c) => c.some((x) => tapped.has(x));
export function readInput() { const o = { lookX: mx, lookY: my, zoom: wheel, x: k("KeyD", "ArrowRight") - k("KeyA", "ArrowLeft"), y: k("KeyW", "ArrowUp") - k("KeyS", "ArrowDown"), turn: k("KeyE") - k("KeyQ"), jump: t("Space"), hold: !!k("Space"), resetP: t("KeyR"), viewP: t("KeyV") }; mx = my = wheel = 0; tapped.clear(); return o; }
export function clearInput() { down.clear(); tapped.clear(); buttons = mx = my = wheel = 0; }
