// WASD or arrows to walk, Shift to run, and the mouse or trackpad to look around, no button held. On a phone: a joystick, and drag anywhere else to look.
export const input = { x: 0, y: 0, lookX: 0, lookY: 0, dragging: 0, run: false, touch: false, onView: null, jump: false, cursor: { x: 0, y: 0, on: false } };
const keys = new Set();
const MAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
let sx = 0, sy = 0;
function calc() {
  const kx = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), ky = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0);
  input.stick = !kx && !ky; input.x = kx || sx; input.y = ky || sy; const m = Math.hypot(input.x, input.y); if (m > 1) { input.x /= m; input.y /= m; }
}
const cv = document.querySelector('#c');
// The menu is opening or closing: let go of everything. After it closes the mouse can be tucked away again
input.rest = (over) => { keys.clear(); sid = lid = null; sx = sy = 0; knob.style.transform = ''; calc(); input.run = input.jump = false; input.lookX = input.lookY = 0; if (over) freed = false; };
addEventListener('keydown', (e) => { input.run = e.shiftKey; if (MAP[e.code]) { keys.add(MAP[e.code]); calc(); e.preventDefault(); if (!freed) grab(); } if (e.code === 'KeyV') input.onView?.(); if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) { if (!e.repeat) input.jump = true; e.preventDefault(); } });
document.querySelector('#jump').addEventListener('pointerdown', (e) => { input.jump = true; e.preventDefault(); e.stopPropagation(); });
{ const b = document.querySelector('#boost'), on = (v) => (e) => { input.run = v; b.classList.toggle('held', v); e.preventDefault(); e.stopPropagation(); }; b.addEventListener('pointerdown', on(true)); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, on(false)); b.addEventListener('contextmenu', (e) => e.preventDefault()); } // at the wheel on a phone, hold this for the turbo
addEventListener('keyup', (e) => { input.run = e.shiftKey; if (MAP[e.code]) { keys.delete(MAP[e.code]); calc(); } });
addEventListener('blur', () => { keys.clear(); input.run = false; sx = sy = 0; calc(); });

const stick = document.querySelector('#stick'), knob = stick.firstElementChild;
let sid = null;
const setTouch = () => { if (!input.touch) { input.touch = true; document.body.classList.add('touch'); } };
if (matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1) setTouch();
addEventListener('touchstart', setTouch, { passive: true });
const mv = (e) => {
  const r = stick.getBoundingClientRect(), R = r.width / 2; let dx = (e.clientX - r.left - R) / R, dy = (e.clientY - r.top - R) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
  knob.style.transform = `translate(${dx * R * 0.62}px,${dy * R * 0.62}px)`; const dead = m < 0.14; sx = dead ? 0 : dx; sy = dead ? 0 : -dy; calc();
};
stick.addEventListener('pointerdown', (e) => { sid = e.pointerId; stick.setPointerCapture(sid); mv(e); e.stopPropagation(); });
stick.addEventListener('pointermove', (e) => { if (e.pointerId === sid) mv(e); });
const up = (e) => { if (e.pointerId === sid) { sid = null; sx = sy = 0; knob.style.transform = ''; calc(); } };
stick.addEventListener('pointerup', up); stick.addEventListener('pointercancel', up);

// ---------- Mouse look ----------
// While you walk the cursor is tucked away and every nudge of the mouse turns the view. It comes back by itself whenever there's something to click, and Esc frees it any time, which also opens the menu.
// 'play': walking around. 'hold': a scene is playing, leave things be. 'free': there's something to click.
let mode = 'free', had = false, freed = false, mine = false, retry = 0; const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches, locked = () => document.pointerLockElement === cv;
function grab() { if (!mouse || mode !== 'play' || locked() || !cv.requestPointerLock || performance.now() < retry) return; retry = performance.now() + 1400; try { cv.requestPointerLock()?.catch?.(() => {}); } catch { /* not allowed here: the mouse still turns the view, it just stops at the edge of the window */ } }
document.addEventListener('pointerlockchange', () => { if (locked()) { had = true; freed = false; if (mode === 'free') { mine = true; document.exitPointerLock(); } } else { if (!mine) { freed = true; input.onFreed?.(); } mine = false; } });
export function lookMode(m) { if (m === mode) return; mode = m; if (m === 'free' && locked()) { mine = true; document.exitPointerLock(); } else if (m === 'play' && had && !freed) { retry = 0; grab(); } }
export const mouseLocked = locked;
addEventListener('mousemove', (e) => {
  input.run = e.shiftKey; const C = input.cursor; if (!locked()) { C.x = e.clientX; C.y = e.clientY; C.on = !input.touch || mouse; }
  if (mode !== 'play' || freed || lid !== null || (!locked() && e.target !== cv)) return; const dx = e.movementX, dy = e.movementY; if (Math.abs(dx) > 350 || Math.abs(dy) > 350) return; // a stray jump some browsers send when the cursor is let go
  input.lookX += dx * 0.5; input.lookY += dy * 0.5; if (dx || dy) input.dragging = 4;
});
document.addEventListener('mouseleave', () => { input.cursor.on = false; });

let lid = null, lx = 0, ly = 0;
cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { if (!e.box) { freed = false; grab(); } if (locked()) return; } if (lid === null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; try { cv.setPointerCapture(lid); } catch { /* the cursor was just tucked away */ } } });
cv.addEventListener('pointermove', (e) => { if (e.pointerId === lid) { if (locked()) { lid = null; return; } input.lookX += e.clientX - lx; input.lookY += e.clientY - ly; lx = e.clientX; ly = e.clientY; input.dragging = 1.6; } });
const lu = (e) => { if (e.pointerId === lid) lid = null; };
cv.addEventListener('pointerup', lu); cv.addEventListener('pointercancel', lu);
document.querySelector('#view').addEventListener('click', () => input.onView?.());
document.addEventListener('gesturestart', (e) => e.preventDefault());
