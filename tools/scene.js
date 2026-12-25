// Test helpers for the browser console: put yourself next to someone, or skip ahead in time
//   const s = await import('/tools/scene.js?v=' + Date.now()); await s.meetBrenda(3); await s.pet();
const g = window.__g, wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const shots = () => [...document.querySelectorAll('.bubble')].map((b) => ({ text: b.textContent, at: b.style.transform, cls: b.className, box: ((r) => [r.left, r.top, r.right, r.bottom].map(Math.round))(b.getBoundingClientRect()), on: b.style.opacity }));
// Where something in the world lands on screen, in pixels
export function screen(p, y = 0) { const v = g.camera.position.clone().set(p.x, (p.y || 0) + y, p.z).project(g.camera); return [Math.round((v.x * 0.5 + 0.5) * innerWidth), Math.round((0.5 - v.y * 0.5) * innerHeight), v.z < 1]; }
export async function meetBrenda(away = 3) { const n = g.npcs, c = n.copper; if (n.star !== 'brenda') { n.star = null; n.next.brenda = 0; n.seen.brenda = 0; await wait(200); } const p = g.player.pos, q = g.street.road.at(g.ps() + 1, 10.5 - away); p.x = q.x; p.z = q.z; Object.assign(c.walk, { s: g.ps() + 1, side: 1, a: null, wait: 0, hold: 0 }); g.camYaw = Math.atan2(c.mom.pos.x - p.x, c.mom.pos.z - p.z); await wait(60); g.camYaw = Math.atan2(c.mom.pos.x - p.x, c.mom.pos.z - p.z); g.snap = true; }
export async function pet() { const c = g.npcs.copper; for (let i = 0; i < 60 && !c.ready; i++) await wait(100); document.querySelector('#pet').click(); return c.ready; }
// Stand at a spot in the street, facing a way, camera settled
export async function at(x, z, yaw, pitch = 0.2) { const p = g.player; p.pos.set(x, 0, z); p.pos.y = g.street.groundY(x, z); p.group.rotation.y = g.camYaw = yaw; g.camPitch = pitch; g.snap = true; await wait(350); }
// Look at anything from anywhere for as long as you like: S.look([x,y,z],[x,y,z],fov); S.look() lets go
export function look(from, to, fov = 50) { if (!from) { g.shotFn = null; g.control = true; g.snap = true; return; } g.control = false; g.shotFn = { dur: 1e9, t: 0, r() {}, fn: () => { g.camera.position.set(...from); g.camera.fov = fov; g.camera.lookAt(...to); } }; }
// Wait until something shows on screen, then report what
export async function until(f, s = 20) { for (let i = 0; i < s * 10; i++) { const v = f(); if (v) return v; await wait(100); } return null; }
export const says = () => { const s = document.querySelector('#say'); return s.classList.contains('on') ? s.innerText : ''; };
export const picks = () => [...document.querySelectorAll('#choices button')].map((b) => b.innerText);
export const pick = (i) => document.querySelectorAll('#choices button')[i]?.click();
// Walk into the Honor Bar and order; comes back when Andrew starts yelling
export async function honor(cocktail = 1) { const P = g.street.places, p = g.player.pos; g.npcs.enabled = false; await at(P.honorDoor.x + 4, P.honorDoor.z - 4, -2.5); await wait(200); p.x = P.honorDoor.x; p.z = P.honorDoor.z; p.y = g.street.groundY(p.x, p.z); await until(() => picks().length, 14); pick(0); await wait(600); pick(cocktail); return until(() => /fired you/.test(says()) && says(), 16); }
export const T = wait;
// Bring one of the regulars by, d metres up the road: wayne, andreas, tino, brenda, tanto (or tbone, on the road)
export function guest(k, d = 14) { const N = g.npcs, p = g.player.pos, q = g.street.road.project(p.x, p.z), dir = g.travelDir(); if (N.star) N.guests[N.star].show(false); N.star = null; if (k === 'tbone') { N.tbone.send(q.s, -dir); return; } N.star = k; Object.assign(N.guests[k].walk, { s: q.s + dir * d, dir: -dir, side: q.d >= 0 ? 1 : -1, a: null }); N.guests[k].show(true); }
// Stand one person on the spot and look at them from any side: turn in radians, h metres up, r metres away
export function pose(o, turn = 0.5, r = 3.2, h = 1.2, up = 1.05, fov = 36) { const a = o.rotation.y + turn, p = o.position; look([p.x + Math.sin(a) * r, p.y + h, p.z + Math.cos(a) * r], [p.x, p.y + up, p.z], fov); }
// Same, but the camera travels with them
export function track(o, turn = 0.5, r = 3.2, h = 1.2, up = 1.05, fov = 36) { g.control = false; g.player.group.visible = false; g.shotFn = { dur: 1e9, t: 0, r() {}, fn: () => { const a = o.rotation.y + turn, p = o.position; g.camera.position.set(p.x + Math.sin(a) * r, p.y + h, p.z + Math.cos(a) * r); g.camera.fov = fov; g.camera.lookAt(p.x, p.y + up, p.z); } }; }
export async function see(k, who, ...a) { const N = g.npcs; if (N.star !== k) { look(); await at(-150, 11.2, -Math.PI / 2); guest(k, 26); await wait(500); } track(who(N.guests[k]), ...a); await wait(250); }
// Stand on the sidewalk: s metres down the road, d to one side of the middle, facing up (+1) or down it (-1)
export async function on(s, d = -11, way = 1) { look(); const R = g.street.road, a = R.at(s, d), b = R.at(s + way, d); await at(a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z)); g.player.group.visible = true; }
export async function meet(k, s = 230, d = -11.2, gap = 2.3) { const N = g.npcs; if (N.star) { N.guests[N.star].show(false); N.star = null; } await on(s, d); N.star = k; Object.assign(N.guests[k].walk, { s: s + 4.6, dir: -1, side: Math.sign(d), a: null }); N.guests[k].show(true); await wait(300); const R = g.street.road, a = R.at(s + 4.6 - gap, d), p = g.player.pos; p.x = a.x; p.z = a.z; g.snap = true; await wait(900); return N.pets().map((q) => q.label); }
// Run the game forward by game time, not by the clock (a hidden or busy tab runs slow)
export async function run(sec, dt = 1 / 30) { for (let i = 0; i < sec / dt; i++) { window.__tick(dt); if (i % 6 === 5) await new Promise((r) => setTimeout(r)); } }
// Stand in front of a regular and look through your own eyes: d metres away, aimed at height y
export async function eye(o, d = 1.8, y = 1.45, fov = 45) { const p = g.player.pos; g.setView(true); const a = o.rotation.y; p.x = o.position.x + Math.sin(a) * d; p.z = o.position.z + Math.cos(a) * d; g.camYaw = a + Math.PI; const e = g.camera.position.y || 1.6; g.camPitch = Math.atan2(1.6 - y, d); g.snap = true; await run(0.4); }
