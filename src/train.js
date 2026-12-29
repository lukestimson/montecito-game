// The Pacific Surfliner along the coast, and the crossings it closes: the bell starts, the lights flash, the arms come down, everybody waits.
// It comes by every minute or two whenever you're near the tracks. It does not stop.
import * as THREE from 'three';
import { box, cyl, xf, mesh, textPlane, clamp, lerp, smooth, MAT_SHINY } from './geo.js';
import { ROADS, block, groundY } from './coast.js';
import { Line } from './routes.js';
import { MONEY } from './config.js';
import { railway, place, sfx } from './audio.js';
import { ui } from './ui.js';

const X = Math.PI / 2, rr = (a, b) => a + Math.random() * (b - a), CAR = 25.4, GAP = 0.9, SPEED = 25, REACH = 820, NAVY = '#1f3f73', SILVER = '#c3c9cd', SEAGREEN = '#5fa3a8';
const LINES = ['THE SURFLINER HAS THE RIGHT OF WAY', 'YOUR INSURANCE JUST SIGHED', 'THAT WAS THE 2:17 TO GOLETA'];

const truck = (z) => { const l = [xf(box(2.2, 0.35, 3.2, '#3a3d42'), 0, 0.62, z)]; for (const k of [-1.1, 1.1]) for (const s of [1, -1]) l.push(xf(cyl(0.46, 0.46, 0.16, 10, '#54585d'), s * 0.8, 0.46, z + k, 0, 0, X)); return l; };
// Two decks of windows with a blue wave along the side
function coach(cab) {
  const l = [xf(box(3, 4.1, CAR, SILVER, 0.02), 0, 2.75, 0), xf(box(2.7, 0.3, CAR - 0.6, '#aab1b6', 0.02), 0, 4.93, 0), xf(box(2.6, 0.5, 9, '#7b8288'), 0, 0.62, 0), ...truck(8.7), ...truck(-8.7)], n = 9;
  for (const s of [1, -1]) { l.push(xf(box(0.03, 0.5, CAR - 0.1, NAVY, 0.02), s * 1.51, 2.72, 0), xf(box(0.03, 0.16, CAR - 0.1, SEAGREEN, 0.02), s * 1.51, 2.36, 0), xf(box(0.035, 0.8, CAR - 2.4, '#27323c', 0.02), s * 1.515, 3.75, 0), xf(box(0.035, 0.7, CAR - 9, '#27323c', 0.02), s * 1.515, 1.62, 0)); for (let i = 0; i <= n; i++) l.push(xf(box(0.05, 0.84, 0.16, SILVER, 0), s * 1.515, 3.75, (i / n - 0.5) * (CAR - 2.4))); for (const z of [-9.6, 9.6]) l.push(xf(box(0.05, 1.95, 1.2, NAVY, 0.02), s * 1.515, 1.75, z)); }
  if (cab) l.push(xf(box(2.7, 1.1, 0.08, '#1d242b'), 0, 3.8, CAR / 2 + 0.02), xf(box(3.02, 1.6, 0.06, NAVY), 0, 1.9, CAR / 2 + 0.02)); const m = new THREE.Group(); m.add(mesh(l, MAT_SHINY)); return m;
}
function engine() {
  const l = [xf(box(2.9, 3.1, 15.6, '#e6e9ea', 0.02), 0, 2.75, -2), xf(box(2.6, 0.5, 12, '#6b7176'), 0, 4.45, -2.4), xf(box(3, 2.2, 3.2, NAVY, 0.02), 0, 2.3, 7.2), xf(box(2.9, 1.5, 2.5, NAVY, 0.02), 0, 3.6, 6.7, 0, 0), xf(box(2.6, 1.7, 0.9, NAVY, 0.02), 0, 2, 8.9, 0, -0.35), xf(box(2.5, 0.95, 0.08, '#1d242b'), 0, 3.75, 8, 0, -0.18), xf(box(2.9, 0.7, 0.5, '#3a3d42'), 0, 0.85, 9.2, 0, 0.35), xf(box(2.6, 0.6, 5, '#4a4f55'), 0, 0.72, -1.4), ...truck(5), ...truck(-6.6)];
  for (const s of [1, -1]) { l.push(xf(box(0.04, 0.7, 15.6, NAVY, 0.02), s * 1.46, 2, -2), xf(box(0.04, 0.22, 15.6, SEAGREEN, 0.02), s * 1.46, 1.52, -2), xf(box(0.05, 0.7, 1, '#1d242b'), s * 1.47, 3.75, 6.6)); for (let i = 0; i < 5; i++) l.push(xf(box(0.05, 0.9, 1.4, '#8c949a'), s * 1.46, 3.4, -8 + i * 2.2)); } for (let i = 0; i < 3; i++) l.push(xf(cyl(0.55, 0.55, 0.12, 10, '#54585d'), 0, 4.76, -6 + i * 2.4));
  const m = new THREE.Group(); m.add(mesh(l, MAT_SHINY)); const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 0.1), new THREE.MeshBasicMaterial({ color: '#fff6d8' })); lamp.position.set(0, 4.45, 7.98); m.add(lamp); for (const s of [1, -1]) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.08), lamp.material); q.position.set(s * 0.95, 1.95, 9.42); m.add(q); const t = textPlane('PACIFIC SURFLINER', 0.42, { color: '#1f3f73', font: "'Arial Black', Arial, sans-serif", weight: 900, pad: 6 }); t.position.set(s * 1.49, 2.75, -2); t.rotation.y = s * X; m.add(t); } return m;
}

// One side of a crossing: the post with its crossed boards and lamps, and the arm over your half of the road
function arm(len) {
  const g = new THREE.Group(), l = [xf(cyl(0.09, 0.1, 4, 7, '#d6d9da'), 0, 2, 0), xf(box(0.75, 0.9, 0.6, '#c3c9cd', 0.03), 0, 0.75, 0), xf(box(0.5, 0.12, 0.5, '#8a8f94'), 0, 0.06, 0)]; for (const s of [1, -1]) l.push(xf(box(1.5, 0.22, 0.03, '#f7f6f0', 0), 0, 3.75, 0.13, 0, 0, s * 0.75)); l.push(xf(box(1.35, 0.1, 0.08, '#2a2c30'), 0, 2.75, 0.08)); for (const s of [1, -1]) l.push(xf(cyl(0.27, 0.27, 0.05, 10, '#1b1c1f'), s * 0.52, 2.75, 0.12, 0, X)); g.add(mesh(l));
  const lamps = [1, -1].map((s) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 10).rotateX(X), new THREE.MeshBasicMaterial({ color: '#4a1512' })); m.position.set(s * 0.52, 2.75, 0.15); g.add(m); const b = m.clone(); b.position.z = -0.05; g.add(b); return m; });
  const bar = new THREE.Group(), n = Math.max(3, Math.round(len / 0.8)), b = []; for (let i = 0; i < n; i++) b.push(xf(box(len / n, 0.13, 0.06, i % 2 ? '#f7f6f0' : '#d2322c', 0), -0.3 - (i + 0.5) * len / n, 0, 0)); b.push(xf(box(0.9, 0.3, 0.2, '#8a8f94'), 0.35, 0, 0)); bar.add(mesh(b)); bar.position.set(0, 1.12, 0.36); bar.rotation.z = -1.45; g.add(bar); const tip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshBasicMaterial({ color: '#4a1512' })); tip.position.set(-len * 0.95, 0.12, 0); bar.add(tip); return { g, bar, lamps, tip };
}

export function createTrain(g) {
  const { scene } = g, r = ROADS.filter((q) => q.k === 't').sort((a, b) => b.L - a.L)[0], L = new Line(r.P), snd = railway(), T = { on: false, s: 0, dir: 1, wait: 9, gates: [], L, cars: null }, o1 = {}, o2 = {}; let t = 0, bell = 0, sore = 0, n = 0;

  T.at = (back) => { const s = T.s - T.dir * back; return s > 0 && s < L.L ? L.at(s) : null; }; // so far behind its nose, for the map

  // ---------- Where streets cross the tracks ----------
  const hits = []; for (const q of ROADS) { if (!'acs'.includes(q.k)) continue; for (let i = 1; i < q.P.length; i++) { const [ax, az, ay] = q.P[i - 1], [bx, bz, by] = q.P[i]; for (let j = 1; j < r.P.length; j++) { const [cx, cz, cy] = r.P[j - 1], [dx, dz, dy] = r.P[j], ux = bx - ax, uz = bz - az, vx = dx - cx, vz = dz - cz, k = ux * vz - uz * vx; if (Math.abs(k) < 1e-6) continue; const a = ((cx - ax) * vz - (cz - az) * vx) / k, b = ((cx - ax) * uz - (cz - az) * ux) / k; if (a < 0 || a > 1 || b < 0 || b > 1) continue; if (Math.abs(lerp(ay, by, a) - lerp(cy, dy, b)) > 2) continue; const l = Math.hypot(ux, uz), m = Math.hypot(vx, vz), X0 = ax + ux * a, Z0 = az + uz * a; if (hits.some((h) => Math.hypot(h.x - X0, h.z - Z0) < 2.5)) continue; hits.push({ x: ax + ux * a, z: az + uz * a, y: lerp(ay, by, a), tx: ux / l, tz: uz / l, rx: vx / m, rz: vz / m, w: q.w, one: q.one, name: q.n }); } } }
  for (const h of hits) {
    const near = T.gates.find((q) => Math.hypot(q.x - h.x, q.z - h.z) < 26), G = near || { x: h.x, z: h.z, y: h.y, s: L.near(h.x, h.z).s, r: 0, shut: false, k: 0, arms: [], offs: [], built: null, at: [] }; if (!near) T.gates.push(G); const sin = Math.max(0.35, Math.abs(h.tx * h.rz - h.tz * h.rx)), back = 3.6 / sin + 1.4 + h.w * 0.35 * Math.sqrt(1 - sin * sin) / sin; G.r = Math.max(G.r, back + 1.6);
    for (const e of h.one ? [1] : [1, -1]) { const tx = h.tx * e, tz = h.tz * e, side = h.w + 0.75; G.at.push({ x: h.x - tx * back - tz * side, z: h.z - tz * back + tx * side, a: Math.atan2(-tx, -tz), len: (h.one ? 2 : 1) * h.w + 0.4, tx, tz }); }
  }
  g.cruise?.gates.push(...T.gates);
  const build = (G) => { G.built = new THREE.Group(); for (const q of G.at) { const A = arm(q.len); A.g.position.set(q.x, groundY(q.x, q.z, G.y + 0.5), q.z); A.g.rotation.y = q.a; G.built.add(A.g); G.arms.push(A); block({ x: q.x, z: q.z, r: 0.42, top: A.g.position.y + 4 }); } scene.add(G.built); };
  const bars = (G, on) => { for (const f of G.offs) f(); G.offs = []; if (on) for (const q of G.at) { const nx = q.tz, nz = -q.tx, e = 0.12; G.offs.push(block({ p: [[q.x - q.tx * e, q.z - q.tz * e], [q.x + nx * q.len - q.tx * e, q.z + nz * q.len - q.tz * e], [q.x + nx * q.len + q.tx * e, q.z + nz * q.len + q.tz * e], [q.x + q.tx * e, q.z + q.tz * e]], top: groundY(q.x, q.z, G.y + 0.5) + 1.2 })); } };

  // ---------- The train ----------
  const make = () => { T.cars = [engine(), coach(), coach(), coach(), coach(), coach(true)]; T.cars.forEach((m, i) => { m.userData.len = i ? CAR : 19; scene.add(m); m.visible = false; }); T.total = T.cars.reduce((a, m) => a + m.userData.len + GAP, 0); };
  const offsets = () => { let q = 0; return T.cars.map((m) => { const c = q + m.userData.len / 2; q += m.userData.len + GAP; return c; }); };
  function start(at, dir) { if (!T.cars) make(); T.off ||= offsets(); T.dir = dir; T.s = at; T.on = true; T.blown = new Set(); for (const m of T.cars) m.visible = true; }
  function put() { T.cars.forEach((m, i) => { const c = T.s - T.dir * T.off[i], w = m.userData.len * 0.34, a = L.at(c - w, 0, 1.5, o1), b = L.at(c + w, 0, 1.5, o2), out = c < 2 || c > L.L - 2; m.visible = !out; if (out) return; const dx = (b.x - a.x) * T.dir, dz = (b.z - a.z) * T.dir, dy = (b.y - a.y) * T.dir; m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.2, (a.z + b.z) / 2); m.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz) + (i === T.cars.length - 1 ? Math.PI : 0), 0, 'YXZ'); if (i === T.cars.length - 1) m.rotation.x *= -1; }); }
  // How far a spot is from the nearest car: along it and across it
  const inside = (x, z, pad, long = 0) => { for (const m of T.cars) { if (!m.visible) continue; const s = Math.sin(m.rotation.y), c = Math.cos(m.rotation.y), dx = x - m.position.x, dz = z - m.position.z, u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) < 1.55 + pad && Math.abs(v) < m.userData.len / 2 + long) return { u, m, s, c }; } return null; };

  T.update = (dt) => {
    if (g.world || !g.outside || !g.player) { snd.set(0); return; } t += dt; sore -= dt; const p = g.player.pos, eye = g.camera.position, N = L.near(p.x, p.z), close = N.d < 420 && g.away !== undefined && (g.away > 0 || p.z > 60);
    if (!T.on) { if (close && (T.wait -= dt) < 0) { const dir = Math.random() < 0.5 ? 1 : -1; let s = N.s - dir * REACH; s = clamp(s, 5, L.L - 5); if (Math.abs(s - N.s) < 420) { start(clamp(N.s + dir * REACH, 5, L.L - 5), -dir); } else start(s, dir); } }
    else { T.s += T.dir * SPEED * dt; const gone = (T.s - T.dir * T.total - N.s) * T.dir; if (gone > REACH || T.s < -T.total - 10 || T.s > L.L + T.total + 10 || (N.d > 1100 && Math.abs(T.s - N.s) > 300)) { T.on = false; T.wait = rr(55, 100); for (const m of T.cars) m.visible = false; } else put(); }
    // ---------- Sound ----------
    if (T.on) { let q = 1e9; for (const m of T.cars) if (m.visible) q = Math.min(q, Math.hypot(m.position.x - eye.x, m.position.z - eye.z)); const m = T.cars[0].position, w = place(m, 30, 700), v = clamp(1 - (q - 12) / 330, 0, 1); snd.set(v * v * 0.75, w.pan * 0.8, 260 + 1500 * v); if (q < 20) { g.kick = (g.kick || 0) * 0.98; } }
    else snd.set(0);
    // ---------- The crossings ----------
    let ring = null, rd = 260; for (const G of T.gates) {
      const d = Math.hypot(G.x - eye.x, G.z - eye.z), far = d > 520; if (!G.built) { if (far) continue; build(G); } G.built.visible = !far;
      const lead = T.on ? (G.s - T.s) * T.dir : 1e9, tail = T.on ? (T.s - T.dir * T.total - G.s) * T.dir : 1, want = T.on && lead < SPEED * 11 && tail < 8; if (T.on && lead < SPEED * 9.5 && lead > 0 && !T.blown.has(G)) { T.blown.add(G); const h = place(T.cars[0].position, 90, 900); if (!snd.blowing) snd.horn(h.v, h.pan); }
      if (want !== G.shut) { G.shut = want; G.t = 0; } G.t = (G.t || 0) + dt; const to = G.shut && G.t > 2 ? 1 : 0; G.k = clamp(G.k + (to ? dt / 2.4 : G.shut ? 0 : -dt / 2.2), 0, 1); const down = G.k > 0.75; if (down !== !!G.down) { G.down = down; bars(G, down); }
      const e = smooth(G.k), lit = G.shut || G.k > 0.02, blink = Math.floor(t * 1.9) % 2; if (d < 400) for (const A of G.arms) { A.bar.rotation.z = -lerp(1.45, 0, e) + (G.k > 0.97 && G.t < 5.4 ? Math.sin(G.t * 14) * 0.012 : 0); A.lamps.forEach((m, i) => m.material.color.set(lit && blink === i ? '#ff2a1c' : '#4a1512')); A.tip.material.color.set(lit && blink ? '#ff2a1c' : '#4a1512'); }
      if (lit && d < rd) { rd = d; ring = G; }
    }
    if (ring && (bell -= dt) < 0) { bell = 0.3; const w = place({ x: ring.x, y: ring.y + 3, z: ring.z }, 12, 230); snd.ding(w.v * 1.1, w.pan, (n = (n + 1) % 2) > 0); }
    // ---------- Whoever's in the way ----------
    if (!T.on || !g.control && !g.driving) return; const D = g.driving; if (D) { let h = null; for (const k of [-0.8, 0, 0.8]) h ||= Math.abs(D.ground - r.P[0][2]) < 60 && inside(D.x + Math.sin(D.a) * D.car.half * k, D.z + Math.cos(D.a) * D.car.half * k, D.car.hw * 0.8, 0.5); if (h && Math.abs(h.m.position.y - D.ground) < 3) { const q = (h.u < 0 ? -1 : 1) * Math.min(9 * dt + 0.05, 1.55 + D.car.hw + 1 - Math.abs(h.u)); D.x += h.c * q; D.z -= h.s * q; D.a += dt * 3 * (h.u < 0 ? -1 : 1); D.v *= 0.9; if (sore < 0) { sore = 4; sfx.crunch(p); sfx.thud(p); ui.flash?.(); navigator.vibrate?.(160); D.kick?.(); D.dents++; ui.alert(LINES[T.n = ((T.n ?? -1) + 1) % 3], true); g.money.fee(MONEY.train, 'Railroad damages'); } } }
    else if (!g.grace && p.y < r.P[0][2] + 60) { const h = inside(p.x, p.z, 0.3, 0.3); if (h && Math.abs(h.m.position.y - p.y) < 2.4) { const q = (h.u < 0 ? -1 : 1) * (2.6 - Math.abs(h.u)); p.x += h.c * q; p.z -= h.s * q; g.flatten('train'); } }
  };
  T.start = start; T.stop = () => { T.on = false; T.wait = 1e9; T.cars?.forEach((m) => { m.visible = false; }); }; return T;
}
