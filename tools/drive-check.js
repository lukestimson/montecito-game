// Puts you in any car, anywhere, for looking at the driving. Open ?skip=2&at=2,8.5 then: const V = await import('/tools/drive-check.js'); await V.car('benz', '#c9ced2', 100, 2.1, true)
const g = window.__g, mod = (f) => import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes(`/src/${f}.js`)));
export const input = (await mod('input')).input; const { createDrive } = await mod('drive'), { makeCar } = await mod('cars');
export const tk = async (n) => { for (let i = 0; i < n; i++) { window.__tick(1 / 60); if (i % 60 === 59) await new Promise((r) => setTimeout(r, 0)); } };
export const cam = (x, y, z, a, b, c, fov = 58) => { const v = g.camera; g.shotFn = { dur: 1e9, t: 0, r() {}, fn() {} }; const d = (g.camHold = () => { v.position.set(x, y, z); v.lookAt(a, b, c); v.fov = fov; v.updateProjectionMatrix(); }); if (!g.camOn) { g.camOn = true; const t = g.map.tick; g.map.tick = (dt) => { t(dt); g.camHold?.(); }; } d(); };
export const free = () => { g.camHold = null; g.shotFn = null; };
export function car(type, color, s, d, back, turn = 0) { if (g.driving) { const k = g.driving.car; g.driving.stop(); g.driving?.free?.(); g.scene.remove(k.group); } const m = makeCar(type, color), q = g.street.road.at(s, d); m.group.position.set(q.x, 0, q.z); m.group.rotation.y = Math.atan2(q.tx, q.tz) + (back ? Math.PI : 0) + turn; g.scene.add(m.group); const D = createDrive(g, m, { dents: ['BUMP'], onDent: () => '$1' }); D.start(); return D; }
export const go = async (x, y, n) => { input.x = x; input.y = y; await tk(n); };
