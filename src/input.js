// WASD / arrows, fixed joystick on touch, drag anywhere else to look around.
export const input = { x: 0, y: 0, lookX: 0, lookY: 0, dragging: 0, touch: false, onView: null, jump: false };
const keys = new Set();
const MAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
let sx = 0, sy = 0;
function calc() {
  const kx = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), ky = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0);
  input.x = kx || sx; input.y = ky || sy; const m = Math.hypot(input.x, input.y); if (m > 1) { input.x /= m; input.y /= m; }
}
addEventListener('keydown', (e) => { if (MAP[e.code]) { keys.add(MAP[e.code]); calc(); e.preventDefault(); } if (e.code === 'KeyV') input.onView?.(); if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) { if (!e.repeat) input.jump = true; e.preventDefault(); } });
document.querySelector('#jump').addEventListener('pointerdown', (e) => { input.jump = true; e.preventDefault(); e.stopPropagation(); });
addEventListener('keyup', (e) => { if (MAP[e.code]) { keys.delete(MAP[e.code]); calc(); } });
addEventListener('blur', () => { keys.clear(); sx = sy = 0; calc(); });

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

let lid = null, lx = 0, ly = 0;
const cv = document.querySelector('#c');
cv.addEventListener('pointerdown', (e) => { if (lid === null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(lid); } });
cv.addEventListener('pointermove', (e) => { if (e.pointerId === lid) { input.lookX += e.clientX - lx; input.lookY += e.clientY - ly; lx = e.clientX; ly = e.clientY; input.dragging = 1.6; } });
const lu = (e) => { if (e.pointerId === lid) lid = null; };
cv.addEventListener('pointerup', lu); cv.addEventListener('pointercancel', lu);
document.querySelector('#view').addEventListener('click', () => input.onView?.());
document.addEventListener('gesturestart', (e) => e.preventDefault());
