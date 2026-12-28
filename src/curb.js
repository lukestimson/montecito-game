// The road sits a curb lower than the sidewalk. Everything in the game still thinks the ground is flat at zero: the street's own shapes are
// lowered once when they're built, and whoever is standing on the road is set down just before each picture is drawn (settle) and lifted back after.
import * as THREE from 'three';
import { clamp, smooth } from './geo.js';

export const DROP = 0.2, FEET = 0.165; // how far the road itself went down, and whatever stands on it
const CELL = 0.3, REACH = 2, X0 = -968, Z0 = -52; // a map from above: how far each spot is from the curb, less than zero on the road
let W = 0, H = 0, A = null, road = null, circle = null, east = 0, west = 0, mouths = [];
export const ZONE = { uZone: { value: null }, uZoneAt: { value: new THREE.Vector4(X0, Z0, 1, 1) } };

// halves: how wide each road is, to the curb. drives: where a driveway crosses the curb, { P: which road, e: which side, s0, s1 }
export function mapCurbs(R, C, halves, drives) {
  road = R; circle = C; mouths = drives.map((m) => { const q = m.P.at((m.s0 + m.s1) / 2, m.e * halves[m.P === R ? 0 : 1]); return { ...m, half: halves[m.P === R ? 0 : 1], x: q.x, z: q.z, far: (m.s1 - m.s0) / 2 + 5 }; }); east = 46; west = R.length - 2; let z1 = -1e9, x1 = -1e9; for (const p of [...R.p, ...C.p]) { z1 = Math.max(z1, p.z); x1 = Math.max(x1, p.x); }
  W = Math.ceil((Math.min(x1, 60) + 14 - X0) / CELL); H = Math.ceil((z1 + 14 - Z0) / CELL); A = new Uint8Array(W * H).fill(255);
  [[R, halves[0]], [C, halves[1]]].forEach(([P, half], k) => {
    for (let i = 0; i < P.p.length - 1; i++) {
      const a = P.p[i], b = P.p[i + 1], vx = b.x - a.x, vz = b.z - a.z, L2 = vx * vx + vz * vz, m = half + REACH + 0.5; const i0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - m - X0) / CELL)), i1 = Math.min(W - 1, Math.ceil((Math.max(a.x, b.x) + m - X0) / CELL)), j0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - m - Z0) / CELL)), j1 = Math.min(H - 1, Math.ceil((Math.max(a.z, b.z) + m - Z0) / CELL));
      for (let j = j0; j <= j1; j++) for (let q = i0; q <= i1; q++) { const x = X0 + (q + 0.5) * CELL - a.x, z = Z0 + (j + 0.5) * CELL - a.z, t = (x * vx + z * vz) / L2, c = clamp(t, 0, 1), s = (i + t) * P.step; let d = Math.hypot(x - vx * c, z - vz * c) - half; if (!k) d = Math.max(d, east - s, s - west); const v = Math.round((clamp(d, -REACH, REACH) / REACH + 1) * 127.5), n = j * W + q; if (v < A[n]) A[n] = v; }
    }
  });
  const t = new THREE.DataTexture(A, W, H, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; ZONE.uZone.value = t; ZONE.uZoneAt.value.set(X0, Z0, 1 / (W * CELL), 1 / (H * CELL));
}
// Metres from the curb: below zero out on the road
export function offCurb(x, z) {
  const u = (x - X0) / CELL - 0.5, v = (z - Z0) / CELL - 0.5, i = Math.floor(u), j = Math.floor(v); if (!A || i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return REACH; const a = u - i, b = v - j, n = j * W + i;
  return (((A[n] * (1 - a) + A[n + 1] * a) * (1 - b) + (A[n + W] * (1 - a) + A[n + W + 1] * a) * b) / 127.5 - 1) * REACH;
}
// The road comes back up to meet the roundabout at one end of town and the hills at the other
const ends = (x, z) => { if (x < 26 && x > -935) return 1; const s = road.project(x, z).s; return smooth((s - east) / 18) * smooth((west - s) / 16); };
// In a driveway the gutter slopes up to the sidewalk instead of stopping at a curb
const slope = (x, z) => { for (const m of mouths) { if (Math.hypot(x - m.x, z - m.z) > m.far) continue; const q = m.P.project(x, z), d = q.d * m.e - m.half; if (d < -4 || d > 0.6 || q.s < m.s0 - 0.5 || q.s > m.s1 + 0.5) continue; return 1 - smooth(Math.min(q.s - m.s0 + 0.5, m.s1 + 0.5 - q.s) / 0.8) * (1 - clamp(-d / 1.7, 0, 1)); } return 1; };
// How far down something standing here is. w: how gently it comes off the curb
export function dip(x, z, w = 0.22) { const d = offCurb(x, z); if (d > 0.04) return 0; return -FEET * smooth((0.04 - d) / w) * ends(x, z) * slope(x, z); }
// The same for the surface itself
export const sunk = (x, z, lean) => (offCurb(x, z) < (lean ? 0.25 : 0.02) ? -DROP * ends(x, z) * (lean === 2 ? slope(x, z) : 1) : 0);

// Pieces of street that lie flat bend down with the road. Anything that stands on it goes down in one piece
export function lower(g) {
  const P = g.attributes.position.array; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 3) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); }
  if (x1 - x0 > 300) return; if (y1 < 0.3) { for (let i = 0; i < P.length; i += 3) P[i + 1] += sunk(P[i], P[i + 2]); return; } const d = sunk((x0 + x1) / 2, (z0 + z1) / 2); if (!d) return; for (let i = 1; i < P.length; i += 3) P[i] += d; g.userData.down = d;
}
export const lowerAll = (g) => { const P = g.attributes.position.array; for (let i = 0; i < P.length; i += 3) P[i + 1] += sunk(P[i], P[i + 2], 1); return g; };

// ---------- Curbstones ----------
const quad = (v, a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
export function curbstones(P, half, s0, s1, other) { // a face up from the road and a strip along the top
  const v = []; for (const e of [1, -1]) for (let s = s0; s < s1 - 0.01; s += 1.25) {
    const s2 = Math.min(s1, s + 1.25), a = P.at(s, e * half), b = P.at(s2, e * half), c = P.at(s, e * (half + 0.3)), f = P.at(s2, e * (half + 0.3)), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2; if (other(mx, mz) < -0.9 || mouths.some((m) => m.P === P && m.e === e && s + 0.6 > m.s0 && s + 0.6 < m.s1)) continue;
    const y = 0.022, lo = (q) => sunk(q.x, q.z, 1) + 0.03, A1 = [a.x, y, a.z], B1 = [b.x, y, b.z], C1 = [c.x, y, c.z], F1 = [f.x, y, f.z], A0 = [a.x, Math.min(y, lo(a)), a.z], B0 = [b.x, Math.min(y, lo(b)), b.z]; if (e > 0) { quad(v, A1, B1, F1, C1); quad(v, A0, B0, B1, A1); } else { quad(v, B1, A1, C1, F1); quad(v, B0, A0, A1, B1); }
  } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g;
}
export function aprons() { // concrete, from the gutter up to the sidewalk
  const v = [], N = 4; for (const m of mouths) { const n = Math.ceil((m.s1 - m.s0 + 1) / 0.6), pt = (i, j) => { const q = m.P.at(m.s0 - 0.5 + (m.s1 - m.s0 + 1) * i / n, m.e * (m.half - 1.75 + 2.1 * j / N)); return [q.x, j === N ? 0.03 : -DROP * slope(q.x, q.z) + 0.062, q.z]; }; for (let i = 0; i < n; i++) for (let j = 0; j < N; j++) m.e > 0 ? quad(v, pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)) : quad(v, pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g;
}

// ---------- Before each picture ----------
const were = [], E = new THREE.Euler(), QT = new THREE.Quaternion();
// Where a car's four wheels are, how high the ground is under each, and what that does to the car: up, nose up, and over to one side
export const stand = (ground, x, z, a, w, l) => { const s = Math.sin(a), c = Math.cos(a), at = (e, k) => ground(x + s * l * e + c * w * k, z + c * l * e - s * w * k), h = [at(1, 1), at(1, -1), at(-1, 1), at(-1, -1)]; return { h, y: (h[0] + h[1] + h[2] + h[3]) / 4, nose: Math.atan2(h[0] + h[1] - h[2] - h[3], 4 * l), lean: Math.atan2(h[0] + h[2] - h[1] - h[3], 4 * w) }; };
const soft = (x, z) => dip(x, z, 0.5);
export function settle(scene) {
  if (!A) return; for (const o of scene.children) {
    if (o.userData.still || !o.visible) continue; const p = o.position; if (!p.x && !p.z) continue; const c = o.userData.car, d = offCurb(p.x, p.z); if (d > (c ? 3 : 0.04) || (c && d >= REACH - 0.01)) continue;
    if (!c) { const y = dip(p.x, p.z); if (y) { were.push([o, p.y]); p.y += y; } continue; }
    const q = d < -1.99 && c.half < 3 ? null : stand(soft, p.x, p.z, o.rotation.y, c.hw * 0.86, c.half * 0.6); if (!q) { were.push([o, p.y]); p.y += dip(p.x, p.z); continue; } if (!q.y) continue;
    were.push([o, p.y, o.rotation.x, o.rotation.y, o.rotation.z]); p.y += q.y; if (Math.abs(q.nose) + Math.abs(q.lean) > 1e-4) o.quaternion.multiply(QT.setFromEuler(E.set(-q.nose, 0, q.lean, 'XYZ')));
  }
}
export function lift() { for (const [o, y, a, b, c] of were) { o.position.y = y; if (a !== undefined) o.rotation.set(a, b, c); } were.length = 0; }
