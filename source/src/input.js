export const input = {
  keys: new Set(), pressed: new Set(), dx: 0, dy: 0, wheel: 0,
  btn: [false, false, false], clicked: [false, false, false], released: [false, false, false],
  locked: false, dragLook: false, canvas: null, enabled: true, sens: 1, invertY: false,
  _down: null, _dragged: false,
  // touch: analog stick, sprint, hold-to-mine and whether the touch layout is active
  joyX: 0, joyY: 0, joySprint: false, mineHold: false, fireHold: false, vGun: false, vRocket: false, vBomb: false, touch: false,
};
const PREVENT = new Set(['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'F1', 'F3', 'Quote', 'Slash']);
export function initInput(canvas) {
  input.canvas = canvas;
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (PREVENT.has(e.code)) e.preventDefault();
    if (!input.keys.has(e.code)) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => { input.keys.clear(); input.btn = [false, false, false]; input.joyX = input.joyY = 0; input.joySprint = false; input.mineHold = false; input.fireHold = false; });
  document.addEventListener('mousemove', (e) => {
    // clamp per-event deltas: some Windows/Chrome setups emit huge spikes under pointer lock
    const mx = Math.max(-220, Math.min(220, e.movementX || 0)), my = Math.max(-220, Math.min(220, e.movementY || 0));
    if (input.locked) { input.dx += mx; input.dy += my; }
    else if (input.dragLook && input._down && input.btn[0]) { input.dx += mx; input.dy += my; if (Math.abs(e.clientX - input._down[0]) + Math.abs(e.clientY - input._down[1]) > 6) input._dragged = true; }
  });
  canvas.addEventListener('mousedown', (e) => {
    if (!input.enabled) return;
    input.btn[e.button] = true; input.clicked[e.button] = true; input._down = [e.clientX, e.clientY]; input._dragged = false;
  });
  window.addEventListener('mouseup', (e) => { if (input.btn[e.button]) input.released[e.button] = true; input.btn[e.button] = false; if (!input.btn[0] && !input.btn[2]) input._down = null; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { input.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  document.addEventListener('pointerlockchange', () => { input.locked = document.pointerLockElement === canvas; if (input.onLockChange) input.onLockChange(input.locked); });
  document.addEventListener('pointerlockerror', () => lockFailed());
}
let lastReqClick = false, fails = 0;
function lockFailed() { if (lastReqClick) { fails++; if (fails >= 2) input.dragLook = true; } if (input.onLockError) input.onLockError(); }
export function requestLock(fromClick = false) {
  const c = input.canvas; if (!c || input.locked || input.touch) return;
  if (!c.requestPointerLock) { input.dragLook = true; return; }
  lastReqClick = fromClick;
  // raw (unadjusted) mouse input avoids OS acceleration and the movement spikes some browsers produce
  const plain = () => { try { const q = c.requestPointerLock(); if (q && q.catch) q.catch(() => lockFailed()); } catch (e) { lockFailed(); } };
  try {
    const p = c.requestPointerLock({ unadjustedMovement: true });
    if (p && p.catch) p.catch((err) => { if (err && err.name === 'NotSupportedError') plain(); else lockFailed(); });
  } catch (e) { plain(); }
}
export function exitLock() { if (document.pointerLockElement) document.exitPointerLock(); }
export function endFrame() {
  input.pressed.clear(); input.dx = 0; input.dy = 0; input.wheel = 0;
  input.clicked = [false, false, false]; input.released = [false, false, false];
}
export const down = (c) => input.keys.has(c);
export const hit = (c) => input.pressed.has(c);
