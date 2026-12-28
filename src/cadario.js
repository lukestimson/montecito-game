// Ca' Dario's tables out front of the plaza: burgundy umbrellas, white linen, boxed rosemary, Marco. One chair is always free, and there's only one thing worth ordering.
import * as THREE from 'three';
import { box, cyl, cone, ico, blob, loft, paint, xf, mesh, rr, pick, srand, dice, smooth, lerp, clamp, RECT, OCT, MAT, MAT_SHINY } from './geo.js';
import { makePerson, randomLocal, fancy, seatY } from './people.js';
import { spokenTime } from './voices.js';
import { sfx } from './audio.js';
import { CADARIO as T } from './config.js';
import { boxUp, toGo } from './larder.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), WINE = '#7a2a22', CREAM = '#f6ead0', CLAY = ['#c4704a', '#b9633f', '#cf7f58', '#bd6b47'], HERB = ['#5f8f4a', '#4f7f42', '#6f8f5a', '#7d9a68'], BLK = '#191a1c';
// In the plaza's own measure: u along the front, n out toward the road
const TABLE = { u: 17.3, n: 3.4 }, CHAIR = TABLE.u + 0.86, HOME = [20.5, -0.75], SERVE = [TABLE.u, TABLE.n - 0.86], WAY = [[20.1, 1.5], [18.7, 1.75]], IN = 0.2; // IN: how far your plate sits from the middle, toward you

// ---------- The plate ----------
const strand = (pts, r = 0.0085, c = pick(['#f0cf7a', '#ecc668', '#f4d98c'])) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, r, 5), c, 0.05);
export function makeSpaghetti() {
  const g = new THREE.Group(); g.add(mesh([xf(cyl(0.225, 0.15, 0.028, 16, '#fdfaf2', 0.01), 0, 0.014, 0), xf(cyl(0.165, 0.165, 0.004, 16, '#efe8da', 0.01), 0, 0.029, 0)], MAT_SHINY));
  // Four tangles, one on top of the other. Each is a good forkful
  const layers = [0, 1, 2, 3].map((k) => { const R = 0.148 - k * 0.027, y = 0.04 + k * 0.026, l = [xf(blob(R * 0.86, '#dfae52', 0.14, 1), 0, y - 0.006, 0, 0, 0, 0, [1, 0.17, 1])]; for (let i = 0; i < 13 - k; i++) { const a0 = rr(0, 6.28), s = rr(0.4, 0.75) * (i % 2 ? 1 : -1), r0 = R * rr(0.35, 1); l.push(strand(Array.from({ length: 6 }, (_, j) => { const r = r0 * (0.72 + 0.3 * Math.sin(j * 1.3 + i)); return V3(Math.cos(a0 + j * s) * r, y + rr(-0.007, 0.02) + (1 - r / R) * 0.016, Math.sin(a0 + j * s) * r); }))); } const m = mesh(l); g.add(m); return m; });
  // What sits on top rides down as you eat
  const top = new THREE.Group(), sauce = [xf(blob(0.082, '#b8301f', 0.16, 1), 0, 0, 0, 0, 0, 0, [1, 0.24, 1]), ...Array.from({ length: 9 }, (_, i) => xf(blob(rr(0.012, 0.022), pick(['#c43a25', '#a82818']), 0.2, 0), Math.cos(i * 0.7) * rr(0.07, 0.115), -0.012, Math.sin(i * 0.7) * rr(0.07, 0.115), 0, 0, 0, [1, 0.5, 1])), ...[0, 1, 2].map((i) => xf(blob(0.021, '#4f9a45', 0.12, 0), Math.cos(i * 2.1) * 0.02 + 0.012, 0.044, Math.sin(i * 2.1) * 0.02 + 0.035, i * 2.1, 0.3, 0, [1.3, 0.22, 0.8]))]; top.add(mesh(sauce, MAT_SHINY));
  const balls = [[-0.045, 0.02], [0.05, -0.005], [-0.002, -0.052]].map(([x, z], i) => { const m = mesh([blob(0.041, ['#6f3d22', '#7a4526', '#673820'][i], 0.09, 1, 0.12), xf(blob(0.034, '#b8301f', 0.16, 1), 0, 0.014, 0, 0, 0, 0, [1, 0.7, 1])]); m.position.set(x, 0.034, z); top.add(m); return m; }), snow = new THREE.Group(); top.add(snow);
  { const l = [xf(blob(0.09, '#fdf6e2', 0.14, 1, 0.03), 0, 0.032, 0, 0, 0, 0, [1, 0.45, 1])]; for (let i = 0; i < 34; i++) { const a = rr(0, 6.28), r = rr(0.02, 0.1); l.push(xf(box(0.02, 0.004, 0.006, '#fffaf0', 0.02), Math.cos(a) * r, 0.078 - r * 0.36, Math.sin(a) * r, rr(0, 3), rr(-0.5, 0.5))); } snow.add(mesh(l)); snow.visible = false; }
  top.position.y = 0.116; g.add(top); return Object.assign(g, { tangle: layers, top, balls, snow });
}
// Tip at the origin, handle up +y. The nest is a wound-up forkful
function makeFork() {
  const g = new THREE.Group(), S = '#d9dee0', l = [xf(box(0.013, 0.13, 0.006, S), 0, 0.128, 0), xf(loft([{ y: 0, x: 0.0065, z: 0.003 }, { y: 0.045, x: 0.011, z: 0.004 }], S, RECT, 0.02), 0, 0.19, 0), xf(box(0.034, 0.018, 0.006, S), 0, 0.056, 0), xf(loft([{ y: 0, x: 0.017, z: 0.003 }, { y: 0.02, x: 0.0065, z: 0.003 }], S, RECT, 0.02), 0, 0.063, 0)]; for (let i = 0; i < 4; i++) l.push(xf(box(0.0045, 0.05, 0.004, S), -0.0148 + i * 0.0099, 0.026, 0)); g.add(mesh(l, MAT_SHINY));
  const nest = new THREE.Group(), n = [xf(blob(0.03, '#e3b45a', 0.1, 1), 0, 0.026, 0)]; for (let i = 0; i < 5; i++) n.push(strand(Array.from({ length: 9 }, (_, j) => { const a = j * 0.72 + i, r = 0.031 - Math.abs(i - 2) * 0.004; return V3(Math.cos(a) * r, 0.006 + i * 0.0095 + j * 0.0008, Math.sin(a) * r); }), 0.0052)); n.push(strand([V3(0.02, 0.004, 0), V3(0.028, -0.03, 0.004), V3(0.018, -0.055, 0)], 0.005), xf(blob(0.013, '#b8301f', 0.2, 0), 0.02, 0.036, 0.014)); nest.add(mesh(n)); nest.visible = false; g.add(nest); g.nest = nest; return g;
}

// ---------- Out front ----------
// f: the plaza's front kit. Rolls its own dice, so the rest of the plaza stays as it was
export function buildPatio(f, k) {
  const seed0 = dice(); srand(3711); const { B, H } = f, guests = [], U0 = 10, U1 = 19, N1 = 4.95;
  for (let u = U0, i = 0; u < U1 + 0.9; u += 0.5, i++) for (let n = 0.75, j = 0; n < N1; n += 0.5, j++) B(0.485, 0.03, 0.485, CLAY[(i * 7 + j * 3 + ((i * j) % 5)) % 4], u + 0.25, 0.02, n + 0.25);
  // Boxed herbs all the way round, open on the right and once in the middle
  const planter = (u0, u1, n0, n1) => { const w = u1 - u0, d = n1 - n0, L = Math.max(w, d), um = (u0 + u1) / 2, nm = (n0 + n1) / 2; B(w, 0.44, d, '#4a3a30', um, 0.22, nm); B(w + 0.05, 0.05, d + 0.05, '#5b4636', um, 0.45, nm); for (let t = 0.16; t < L - 0.05; t += 0.21) { const u = w > d ? u0 + t : um + rr(-0.06, 0.06), n = w > d ? nm + rr(-0.06, 0.06) : n0 + t; H(xf(blob(rr(0.15, 0.2), pick(HERB), 0.24, 0), u, 0.52 + rr(0, 0.05), n)); if (rr(0, 1) < 0.4) H(xf(ico(0.022, 0, pick(['#9a86c0', '#b79ad0', '#f4f1ea'])), u + rr(-0.08, 0.08), 0.7, n + rr(-0.1, 0.1))); } f.poly(u0, n0, u1, n1, true); };
  planter(U0, 13.9, N1 - 0.2, N1 + 0.2); planter(15.4, U1, N1 - 0.2, N1 + 0.2); planter(U0 - 0.2, U0 + 0.2, 1, N1 - 0.25);
  // Umbrellas with a cream skirt
  const shade = (u, n) => { H(xf(cyl(0.035, 0.035, 2.75, 7, '#b98652'), u, 1.38, n)); H(xf(cyl(0.3, 0.33, 0.1, 8, '#3a3230'), u, 0.08, n)); H(xf(cone(1.55, 0.5, 8, WINE, 0.05), u, 2.64, n)); H(xf(cyl(1.55, 1.55, 0.03, 8, '#6a231c'), u, 2.385, n)); H(xf(ico(0.05, 0, '#d9b45a'), u, 2.92, n)); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2, r = 1.55 * Math.cos(Math.PI / 8); for (let q = -2; q <= 2; q++) H(xf(box(0.225, 0.17, 0.014, q % 2 ? WINE : CREAM, 0.03), u + Math.sin(a) * r + Math.cos(a) * q * 0.232, 2.3, n + Math.cos(a) * r - Math.sin(a) * q * 0.232, a)); } f.circle(u, n, 0.14); const q = f.at(u, n); k.shades.push({ x: q[0], z: q[1], r: 1.55, y: 2.34 }); };
  shade(12.9, 2.7); shade(15.75, 2.15);
  // Tables. The front right one is yours
  const bread = (u, n) => { H(xf(cyl(0.1, 0.075, 0.05, 9, '#b98652', 0.08), u, 0.835, n)); for (let i = 0; i < 3; i++) H(xf(loft([{ y: -0.07, x: 0.012, z: 0.012 }, { y: 0, x: 0.024, z: 0.022 }, { y: 0.07, x: 0.012, z: 0.012 }], '#d99a4a', OCT, 0.08), u + (i - 1) * 0.04, 0.875, n, 0.4 * i, Math.PI / 2 - 0.25)); }, candle = (u, n) => { H(xf(cyl(0.032, 0.028, 0.07, 8, '#c8322c'), u, 0.845, n)); H(xf(cone(0.011, 0.035, 4, '#ffd27a'), u, 0.9, n), true); }, wine = (u, n) => { H(xf(cyl(0.024, 0.024, 0.005, 7, '#e9f1f0'), u, 0.813, n)); H(xf(cyl(0.005, 0.005, 0.07, 4, '#e9f1f0'), u, 0.85, n)); H(xf(cyl(0.036, 0.022, 0.06, 8, '#8a1f2c'), u, 0.91, n)); };
  for (const [u, n, who] of [[11.55, 1.75, [0, 1]], [11.55, 3.75, [1]], [TABLE.u, TABLE.n, []]]) {
    const seats = f.table(u, n, { linen: '#fffdf8', chair: '#7a4a34', noGlass: true }); for (const s of [1, -1]) B(0.1, 0.012, 0.2, WINE, u + s * 0.26, 0.835, n + 0.17); candle(u - 0.02, n - 0.12); bread(u - (u === TABLE.u ? 0.2 : 0.02), n - 0.32); wine(u - 0.2, n - 0.2);
    for (const i of who) { const s = seats[i], p = i ? fancy() : randomLocal(); H(xf(blob(0.075, '#ecc668', 0.2, 1), u + (i ? -0.26 : 0.26), 0.845, n, 0, 0, 0, [1, 0.45, 1])); H(xf(blob(0.04, '#b8301f', 0.2, 0), u + (i ? -0.26 : 0.26), 0.878, n, 0, 0, 0, [1, 0.5, 1])); guests.push([p, s.u, n, s.face * Math.PI / 2, 'sit', seatY(p, 0.45)]); }
  }
  f.heater(13.6, 1.05);
  // Tonight's board, by the way in
  for (const s of [1, -1]) B(0.05, 1.25, 0.05, BLK, 19.6 + s * 0.31, 0.62, 5.3, 0, -0.14); B(0.7, 0.95, 0.04, '#2d3a33', 19.6, 0.78, 5.33, 0, -0.14); f.sign(`Ca’ Dario\nstasera\nspaghetti &\nmeatballs  $${T.price}\nsalad (why?)`, 0.78, { color: CREAM, font: 'Yellowtail, cursive', weight: 400, pad: 14 }, 19.6, 0.79, 5.36).rotateX(-0.14); f.circle(19.6, 5.32, 0.34);
  // String lights from the arcade out to two posts
  for (const u of [U0, U1]) { B(0.07, 3.05, 0.07, '#4a3a30', u, 1.52, N1); H(xf(ico(0.06, 0, '#d9b45a'), u, 3.08, N1)); f.fairy(u, 3.1, 0.62, u, 3.0, N1, 0.2, 9); } f.fairy(U0, 3.0, N1, U1, 3.0, N1, 0.34, 20); f.fairy(U0, 3.12, 0.62, U1, 3.0, N1, 0.3, 21);
  const marco = makePerson({ skin: '#d9a27c', hair: 'short', hairColor: '#c9c6bf', beard: '#d6d2c8', topColor: '#ffffff', vest: '#201a1a', tie: WINE, apron: '#fdfaf2', bottomColor: '#17171a', shoeColor: '#111', smile: true, belly: 0.04, w: 1.04, h: 0.99 });
  guests.push([marco, HOME[0], HOME[1], 0.25, null, 0]); srand(seed0);

  const q = f.at(CHAIR, TABLE.n), out = f.at(20.9, 6.4), crowd = guests.map(([p, u, n, r, pose, y]) => { const a = f.at(u, n); p.pos.set(a[0], y, a[1]); p.group.rotation.y = f.ry + r; if (pose) p.pose(pose, 1); p.group.visible = false; k.scene.add(p.group); return p; }), idle = { r: f.ry + 0.25, at: marco.pos.clone() };
  const P = { marco, idle, at: f.at, ry: f.ry, speed: 0, busy: false, chair: { x: q[0], z: q[1] }, out: { x: out[0], z: out[1], yaw: f.ry },
    near: (p) => !P.busy && Math.abs(p.y) < 0.4 && Math.hypot(p.x - q[0], p.z - q[1]) < 1.75,
    update(dt, g) { const d = Math.hypot(g.player.pos.x - q[0], g.player.pos.z - q[1]); for (const p of crowd) { p.group.visible = d < 80; if (d < 34) p.update(dt, p === marco ? P.speed : 0); } if (!P.busy && d < 34) { const a = Math.atan2(g.player.pos.x - marco.pos.x, g.player.pos.z - marco.pos.z), see = d < 7 && Math.abs(Math.atan2(Math.sin(a - idle.r), Math.cos(a - idle.r))) < 1.4, to = see ? a : idle.r, r = marco.group.rotation; r.y += Math.atan2(Math.sin(to - r.y), Math.cos(to - r.y)) * Math.min(1, dt * 3); } } };
  return P;
}

// ---------- Dinner ----------
export async function cadarioVisit(g, ui) {
  const C = g.street.local.cadario, { marco, ry } = C, pl = g.player, cam = g.camera, tall = cam.aspect < 1, at = (u, n, y = 0) => { const q = C.at(u, n); return V3(q[0], y, q[1]); }, turn = (o, to, k) => { o.rotation.y += Math.atan2(Math.sin(to - o.rotation.y), Math.cos(to - o.rotation.y)) * k; }, FACE = ry - Math.PI / 2, bags = Object.values(g.hands || {});
  g.control = false; g.setObjective(null); C.busy = true; const kit = new THREE.Group(); g.scene.add(kit); const smudge = mesh([blob(0.017, '#c43a25', 0.2, 0)]); let slurp = null;
  const tidy = () => { kit.removeFromParent(); smudge.removeFromParent(); slurp?.removeFromParent(); for (const b of bags) b.visible = true; g.taps = null; pl.reach = marco.reach = null; pl.pose(null); marco.pose(null); marco.pos.copy(C.idle.at); marco.group.rotation.y = C.idle.r; C.speed = 0; C.busy = false; cam.fov = g.fov; }; g.temp.push(tidy);
  const WIDE = [at(16.75, tall ? 7.7 : 6.5, 1.85), at(17.35, 2.9, tall ? 1.15 : 1.12), tall ? 60 : 52], TALK = [at(tall ? 18.5 : 18.95, tall ? 5.2 : 4.75, 1.62), at(17.35, 2.45, 1.32), tall ? 62 : 48], BITE = [at(tall ? 16.75 : 16.72, tall ? 4.75 : 4.35, 1.5), at(17.92, 3.4, 1.14), tall ? 58 : 46], PLATE = [at(17.2, tall ? 4.5 : 4.25, 1.62), at(17.45, 3.22, 0.95), tall ? 56 : 46];
  let shot = WIDE, from = [cam.position.clone(), cam.quaternion.clone(), cam.fov], mix = 0; const q1 = new THREE.Quaternion(), look = (s) => { from = [cam.position.clone(), cam.quaternion.clone(), cam.fov]; shot = s; mix = 0; };
  const aim = (dt) => { mix = Math.min(1, mix + dt / 0.9); const s = smooth(mix); cam.position.copy(shot[0]); cam.lookAt(shot[1]); q1.copy(cam.quaternion); cam.position.lerpVectors(from[0], shot[0], s); cam.quaternion.slerpQuaternions(from[1], q1, s); cam.fov = lerp(from[2], shot[2], s); };
  const say = async (t, fn) => { const d = spokenTime(t, T.waiter); ui.say(T.waiter, t, (d + 0.15) * 1000); await g.shot(d, (k, s, dt) => { aim(dt); fn?.(k, s, dt); }); };
  const go = async (o, list, v, step) => { for (const [u, n] of list) { const a = o.pos.clone(), b = at(u, n), d = Math.hypot(b.x - a.x, b.z - a.z), w = Math.atan2(b.x - a.x, b.z - a.z); if (d < 0.05) continue; await g.shot(d / v, (k, t, dt) => { o.pos.set(lerp(a.x, b.x, k), a.y * (1 - k), lerp(a.z, b.z, k)); turn(o.group, w, Math.min(1, dt * 9)); step?.(dt); aim(dt); }); } };
  // Round the chair, and down
  ui.bars(true); await go(pl, [[CHAIR + 0.1, TABLE.n + 0.72]], 1.9, (dt) => pl.update(dt, 1.9)); for (const b of bags) b.visible = false; pl.pose('sit'); sfx.setdown(); const s0 = pl.pos.clone(), seat = at(CHAIR + 0.02, TABLE.n, seatY(pl, 0.45));
  await g.shot(0.65, (k, t, dt) => { pl.pos.lerpVectors(s0, seat, smooth(k)); pl.pos.y += Math.sin(k * Math.PI) * 0.06; turn(pl.group, FACE, Math.min(1, dt * 10)); aim(dt); }); pl.pos.copy(seat); pl.group.rotation.y = FACE; ui.bars(false);
  const walk = async (list) => { C.speed = 1.7; await go(marco, list, 1.75); C.speed = 0; }, stand = () => g.shot(0.35, (k, t, dt) => { turn(marco.group, ry + 0.3, Math.min(1, dt * 11)); aim(dt); });
  await walk([...WAY, SERVE]); await stand(); marco.group.rotation.y = ry + 0.3; look(TALK); marco.pose('wave'); g.after(1.1, () => marco.poseName === 'wave' && marco.pose(null));
  ui.say(T.waiter, T.hello, 60000); const i = await g.hold(ui.choose(T.asks.map((label) => ({ label }))), aim); marco.pose(null); await say(T.order[i]);
  // A few minutes go by
  await ui.fade(true, 380); const plate = makeSpaghetti(), fork = makeFork(), Y = 0.81, rest = at(TABLE.u + IN, TABLE.n, Y), held = at(TABLE.u + 0.02, TABLE.n - 0.42, 1.08), edge = at(TABLE.u + 0.06, TABLE.n - 0.24, Y); plate.scale.setScalar(1.12); plate.rotation.y = ry; plate.position.copy(held); kit.add(plate, fork); fork.position.copy(at(TABLE.u + 0.24, TABLE.n + 0.3, Y + 0.012)); fork.quaternion.setFromUnitVectors(V3(0, 1, 0), at(1, 0).sub(at(0, 0)).normalize()); const flat = fork.quaternion.clone(), f0 = fork.position.clone();
  marco.group.rotation.y = ry; marco.reach = { L: V3(), R: V3() }; const grip = () => { const a = at(0.2, 0).sub(at(0, 0)); marco.reach.L.copy(plate.position).add(a); marco.reach.R.copy(plate.position).sub(a); }; grip(); look(PLATE); mix = 1; await g.shot(0.1, (k, t, dt) => aim(dt)); ui.fade(false, 380); let down = false;
  await g.shot(1.5, (k, t, dt) => { const a = smooth((k - 0.15) / 0.4), b = smooth((k - 0.55) / 0.4); plate.position.lerpVectors(held, edge, a).lerp(rest, b); if (!down && a >= 1) { down = true; sfx.setdown(); } if (marco.reach) { grip(); if (k > 0.8) marco.reach = null; } aim(dt); });
  // Say when. It keeps coming until you do
  marco.reach = { L: V3(), R: V3() }; const wedge = mesh([xf(loft([{ y: -0.03, x: 0.045, z: 0.03 }, { y: 0.03, x: 0.045, z: 0.03 }], '#f2d27a', RECT, 0.04), 0, 0.035, 0), xf(box(0.092, 0.062, 0.006, '#c98a3c', 0.03), 0, 0.035, -0.032)]), grater = mesh([xf(box(0.05, 0.16, 0.012, '#c9ced2', 0.02), 0, 0, 0), xf(box(0.022, 0.09, 0.022, '#7a2a22', 0.03), 0, 0.12, 0), ...Array.from({ length: 12 }, (_, j) => xf(box(0.006, 0.004, 0.004, '#8d9296', 0), -0.015 + (j % 4) * 0.01, -0.05 + Math.floor(j / 4) * 0.03, 0.008))], MAT_SHINY); kit.add(wedge, grater); wedge.rotation.y = grater.rotation.y = ry; grater.rotation.x = -0.9;
  const N = 46, snow = new THREE.InstancedMesh(box(0.016, 0.004, 0.006, '#fffaf0', 0), MAT, N), o3 = new THREE.Object3D(), fly = Array.from({ length: N }, () => ({ y: -9 })); snow.frustumCulled = false; kit.add(snow); const src = at(TABLE.u + 0.13, TABLE.n - 0.16, 1.27), plateY = Y + 0.2; let pour = 0, n = 0, next = 0, over = false, done = null; const when = new Promise((r) => { done = r; });
  const cheese = (dt, on) => { const s = Math.sin(pour * 17) * 0.035; if (on) { pour += dt; next -= dt; if (next < 0) { next = 0.024; Object.assign(fly[n++ % N], { x: src.x + rr(-0.04, 0.04), y: src.y - 0.06, z: src.z + rr(-0.04, 0.04), r: rr(0, 6), v: 0 }); } } wedge.position.copy(src); wedge.position.y += 0.07 + s * 0.4; grater.position.copy(src); marco.reach.R.copy(wedge.position).add(V3(0, 0.03, 0)); marco.reach.L.copy(at(TABLE.u + 0.13, TABLE.n - 0.3, 1.31)); for (let j = 0; j < N; j++) { const p = fly[j]; if (p.y > plateY) { p.v += dt * 5; p.y -= p.v * dt; p.x += (rest.x - p.x) * dt * 3.4; p.z += (rest.z - p.z) * dt * 3.4; p.r += dt * 6; } o3.position.set(p.x || 0, p.y > plateY ? p.y : -9, p.z || 0); o3.rotation.set(p.r || 0, p.r || 0, 0); o3.updateMatrix(); snow.setMatrixAt(j, o3.matrix); } snow.instanceMatrix.needsUpdate = true; if (pour > 0.35) { const m = clamp((pour - 0.35) / 7.5, 0, 1); plate.snow.visible = true; plate.snow.scale.set(0.7 + m * 1.2, 0.35 + m * 2.4, 0.7 + m * 1.2); } };
  await say(T.serve, (k, t, dt) => cheese(dt, k > 0.82)); g.taps = [{ label: 'When!', icon: 'no', run: () => { g.taps = null; done(); } }];
  await g.hold(when, (dt) => { cheese(dt, true); aim(dt); if (pour > 8.2 && !over) { over = true; g.taps = null; done(); } }); g.taps = null; await say(over ? T.late : pour < 1.6 ? T.early : T.right, (k, t, dt) => cheese(dt, false)); wedge.visible = grater.visible = snow.visible = false; marco.reach = null; marco.pose('hold');
  // Eating: fork down, wind, up, gone
  const Yup = V3(0, 1, 0), mouth = V3(), dir = V3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), spin = new THREE.Quaternion(), toMe = at(1, 0).sub(at(0, 0)).normalize(), toCam = at(0, 1).sub(at(0, 0)).normalize(), dig = V3(); let left = 4; const topY = [0.03, 0.05, 0.074, 0.096, 0.116], hand = () => { pl.reach.R.set(0, 0.16, 0).applyQuaternion(fork.quaternion).add(fork.position); };
  const bite = async (ball) => {
    look(BITE); pl.group.visible = true; const p0 = fork.position.clone(), r0 = fork.quaternion.clone(); let bit = false, wound = false; dig.copy(rest).addScaledVector(toMe, 0.05).add(V3(0, topY[left] * 1.12 - 0.035, 0)); pl.reach ||= { R: V3() }; const y0 = plate.top.position.y;
    await g.shot(2.15, (k, t, dt) => {
      const a = smooth(t / 0.4), up = smooth((t - 1.15) / 0.5); qa.setFromUnitVectors(Yup, dir.copy(toMe).multiplyScalar(0.55).add(V3(0, 1, 0)).normalize()); spin.setFromAxisAngle(Yup, Math.min(1, Math.max(0, (t - 0.4) / 0.75)) * 12); qa.multiply(spin); pl.bone('head').localToWorld(mouth.set(0, 0.078, 0.165)); qb.setFromUnitVectors(Yup, dir.copy(toMe).multiplyScalar(-0.75).addScaledVector(toCam, 0.35).add(V3(0, -0.42, 0)).normalize());
      if (t < 0.4) { fork.position.lerpVectors(p0, dig, a); fork.position.y += Math.sin(a * Math.PI) * 0.08; fork.quaternion.slerpQuaternions(r0, qa, a); } else { fork.position.lerpVectors(dig, mouth, up); fork.position.addScaledVector(toMe, -Math.sin(up * Math.PI) * 0.06); fork.quaternion.slerpQuaternions(qa, qb, up); }
      if (!wound && t > 0.75) { wound = true; fork.nest.visible = true; plate.tangle[--left].visible = false; if (ball != null) plate.balls[ball].visible = false; if (left === 1) plate.snow.visible = false; if (!left) plate.top.visible = false; } if (wound && !bit) fork.nest.scale.setScalar(smooth((t - 0.75) / 0.3)); plate.top.position.y = lerp(y0, topY[left], smooth((t - 0.75) / 0.35)); hand(); if (!bit && t > 1.7) { bit = true; sfx.bite(); fork.nest.visible = false; } aim(dt);
    });
  };
  const slurpIt = async () => { // one that got away
    slurp = new THREE.Group(); slurp.add(mesh([strand([V3(0, 0, 0), V3(0.01, -0.05, 0.03), V3(-0.012, -0.12, 0.032), V3(0.012, -0.19, 0.036), V3(0, -0.25, 0.034)], 0.0075)])); slurp.position.set(0, 0.076, 0.158); pl.bone('head').add(slurp); let heard = false; const p0 = fork.position.clone(), low = dig.clone().add(V3(0, 0.12, 0)).addScaledVector(toMe, 0.02);
    await g.shot(1.5, (k, t, dt) => { fork.position.lerpVectors(p0, low, smooth(t / 0.5)); hand(); const s = smooth((t - 0.45) / 0.75); if (!heard && t > 0.45) { heard = true; sfx.sip(); } slurp.scale.set(1 + s * 0.4, Math.max(0.01, 1 - s), 1); slurp.rotation.z = Math.sin(t * 34) * 0.32 * s * (1 - s) * 3; aim(dt); }); slurp.removeFromParent(); slurp = null; smudge.position.set(0.045, 0.118, 0.142); pl.bone('head').add(smudge); sfx.pop();
  };
  ui.say('', '', 1); await bite(); await slurpIt(); await bite(0);
  // On top of everything else, one of them makes a run for it
  if (Math.random() < 0.6) {
    look(WIDE); const b = plate.balls[1]; g.scene.attach(b); kit.attach(b); const b0 = b.position.clone(), lip = at(TABLE.u - 0.02, TABLE.n + 0.5, Y + 0.045), roll = at(TABLE.u - 0.55, TABLE.n + 1.05, 0.08), hops = V3(); sfx.pop(); let drop = false;
    await g.shot(2.3, (k, t, dt) => { if (t < 0.45) { const s = t / 0.45; b.position.lerpVectors(b0, hops.lerpVectors(rest, lip, 0.45).setY(Y + 0.045), s); b.position.y += Math.sin(s * Math.PI) * 0.16; } else if (t < 1.15) b.position.lerpVectors(hops.lerpVectors(rest, lip, 0.45).setY(Y + 0.045), lip, ((t - 0.45) / 0.7) ** 1.5); else { const s = Math.min(1, (t - 1.15) / 1.1), y = s < 0.4 ? 1 - (s / 0.4) ** 2 : Math.abs(Math.sin((s - 0.4) / 0.6 * Math.PI * 2)) * 0.16 * (1 - s); b.position.lerpVectors(lip, roll, s); b.position.y = lerp(0.08, lip.y, y); if (!drop && s > 0.4) { drop = true; sfx.splat(); } } b.rotation.x += dt * 9 * (1 - k); b.rotation.z += dt * 7 * (1 - k); aim(dt); }); marco.pose(null); await say(T.roll);
  } else await g.shot(0.4, (k, t, dt) => aim(dt));
  look(PLATE); const boxed = await toGo(g, ui, aim); if (!boxed) { await bite(2); if (plate.balls[1].parent === plate.top) plate.balls[1].visible = false; await bite(); } fork.nest.visible = false; const p0 = fork.position.clone(), r0 = fork.quaternion.clone(); await g.shot(0.5, (k, t, dt) => { fork.position.lerpVectors(p0, f0, smooth(k)); fork.quaternion.slerpQuaternions(r0, flat, smooth(k)); hand(); aim(dt); }); pl.reach = null;
  look(TALK); marco.pose(null); if (boxed) { sfx.paper(); plate.tangle.forEach((l) => (l.visible = false)); plate.top.visible = false; } await say(boxed ? T.box : T.all); sfx.coin(); g.money.buy(T.price, { story: true }); await say(T.bill);
  await ui.fade(true, 420); g.temp.splice(g.temp.indexOf(tidy), 1); tidy(); ui.bars(false); pl.pos.set(C.out.x, 0, C.out.z); pl.group.rotation.y = g.camYaw = C.out.yaw; g.vel = 0; g.settle(); if (boxed) boxUp(g, 'pasta'); await ui.fade(false, 420);
}
