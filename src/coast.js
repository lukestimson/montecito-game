// Everything past the end of Coast Village Road: the hills, the 101, the lagoon, the beaches and the sea, in low fidelity but where they really are.
// tools/coast.py makes the numbers from map and height data. This draws them in tiles as you get near, and knows how high the ground is.
import * as THREE from 'three';
import D from './data/coast.json';
import STREET from './data/street.json';
import TOWN101 from './data/roundabout.json';
import { clamp, lerp, smooth } from './geo.js';

const ints = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); };
export const SEA = D.sea, LAKE = D.lake;
const { x0: X0, z0: Z0, step: ST, nx: NX, nz: NZ } = D, H = new Float32Array(NX * NZ), K = new Uint8Array(NX * NZ);
{ const d = ints(D.h); for (let j = 0; j < NZ; j++) for (let i = 0, v = 0; i < NX; i++) { v += d[j * NX + i]; H[j * NX + i] = v / 20; } let n = 0; for (let i = 0; i < D.c.length; i += 2) { K.fill(D.c[i], n, n + D.c[i + 1]); n += D.c[i + 1]; } }
const inPoly = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[j], [cx, cz] = P[i]; if ((az > z) !== (cz > z) && x < (cx - ax) * (z - az) / (cz - az) + ax) r = !r; } return r; };
export const inTown = (x, z) => x > -986 && x < 331 && z > -169 && z < 230 && inPoly(D.town, x, z);
// The town's own stretch of the 101 runs in a cut: how far down it is here, 0 up on the banks
const FW = TOWN101.freeway, cutAt = (x, z) => { let b = 1e9; for (let i = 0; i < FW.length - 1; i++) { const [ax, az] = FW[i], vx = FW[i + 1][0] - ax, vz = FW[i + 1][1] - az, t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1); b = Math.min(b, Math.hypot(x - ax - vx * t, z - az - vz * t)); } return b; };
const trench = (x, z) => { if (z + 0.62 * x < 40) return 0; const d = cutAt(x, z); return d > 18.4 ? 0 : -5.6 * Math.min(1, (18.4 - d) / 5); };
const IN = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (inTown(X0 + i * ST, Z0 + j * ST)) { IN[j * NX + i] = 1; H[j * NX + i] = Math.min(-0.03, trench(X0 + i * ST, Z0 + j * ST)); }
// The coast's ground ducks under the town's road and sidewalks where the two meet
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * ST, z = Z0 + j * ST; if (x < -985 || x > -700 || z < -70 || z > 80) continue; const P = STREET.road; let b = 1e9; for (let q = 0; q < P.length - 1; q++) { const vx = P[q + 1][0] - P[q][0], vz = P[q + 1][1] - P[q][1], t = clamp(((x - P[q][0]) * vx + (z - P[q][1]) * vz) / (vx * vx + vz * vz), 0, 1); b = Math.min(b, Math.hypot(x - P[q][0] - vx * t, z - P[q][1] - vz * t)); } if (b < 20 && H[j * NX + i] > -0.6) H[j * NX + i] = Math.min(H[j * NX + i], -0.4); }
const allIn = (n) => IN[n] && IN[n + 1] && IN[n + NX] && IN[n + NX + 1];
// The flat ground under the town: every square of the grid that's wholly inside it, as loose triangles
export function townGround() { const v = []; for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) if (allIn(j * NX + i)) { const x = X0 + i * ST, z = Z0 + j * ST, X = x + ST, Z = z + ST; v.push(x, -0.03, z, X, -0.03, Z, X, -0.03, z, x, -0.03, z, x, -0.03, Z, X, -0.03, Z); } return v; }
// Metres outside the town, 0 in it
export function away(x, z) { if (inTown(x, z)) return 0; let b = 1e9; const P = D.town; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[j], vx = P[i][0] - ax, vz = P[i][1] - az, t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1); b = Math.min(b, Math.hypot(x - ax - vx * t, z - az - vz * t)); } return b; }

// ---------- Streets ----------
// k: f freeway, r ramp, a boulevard, c collector, s side street, b bike path, w wharf, t railway
export const ROADS = D.roads.map((r) => { const P = []; for (let i = 0; i < r.p.length; i += 3) P.push([r.p[i] / 10, r.p[i + 1] / 10, r.p[i + 2] / 100]); let L = 0; const S = P.map((p, i) => (L += i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0)); return { k: r.k, w: r.w, n: r.n, one: !!r.o, loop: !!r.l, b: r.b || null, P, S, L }; });
// Where you are along a street, d metres to the right of the way it runs
export function along(r, s, d = 0) { s = r.loop ? ((s % r.L) + r.L) % r.L : clamp(s, 0, r.L); let a = 0, b = r.S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (r.S[m] <= s) a = m; else b = m; } const p = r.P[a], q = r.P[b], l = r.S[b] - r.S[a] || 1, t = (s - r.S[a]) / l, tx = (q[0] - p[0]) / l, tz = (q[1] - p[1]) / l; return { x: lerp(p[0], q[0], t) - tz * d, z: lerp(p[1], q[1], t) + tx * d, y: lerp(p[2], q[2], t), tx, tz, up: (q[2] - p[2]) / l }; }
const SC = 16, hash = new Map(), key = (i, j) => i * 4096 + j, cellOf = (x, z) => key(Math.floor((x + 6000) / SC), Math.floor((z + 2000) / SC)), segs = [];
ROADS.forEach((r, ri) => { for (let i = 0; i < r.P.length - 1; i++) {
  const a = r.P[i], b = r.P[i + 1], n = segs.push({ ri, r, i, ax: a[0], az: a[1], ah: a[2], vx: b[0] - a[0], vz: b[1] - a[1], vh: b[2] - a[2], L2: (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1e-6, deck: !!r.b?.[i], w: r.w }) - 1, m = r.w + 3.2;
  for (let x = Math.floor((Math.min(a[0], b[0]) - m + 6000) / SC); x <= Math.floor((Math.max(a[0], b[0]) + m + 6000) / SC); x++) for (let z = Math.floor((Math.min(a[1], b[1]) - m + 2000) / SC); z <= Math.floor((Math.max(a[1], b[1]) + m + 2000) / SC); z++) { const k = key(x, z); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(n); }
} });
const NONE = [], near = (x, z) => hash.get(cellOf(x, z)) || NONE, HIT = { d: 0, h: 0, t: 0, side: 0 };
const off = (s, x, z) => { const px = x - s.ax, pz = z - s.az, t = clamp((px * s.vx + pz * s.vz) / s.L2, 0, 1); HIT.t = t; HIT.d = Math.hypot(px - s.vx * t, pz - s.vz * t); HIT.h = s.ah + s.vh * t; HIT.side = Math.sign(s.vx * pz - s.vz * px); return HIT; };
// Which street this is, if any: how far from its edge (below zero is on it). skip: one to leave out
export function streetAt(x, z, pad = 0, skip = -1, deck = true) { let b = null, bd = pad; for (const n of near(x, z)) { const s = segs[n]; if (s.ri === skip || (!deck && s.deck)) continue; const q = off(s, x, z), d = q.d - s.w; if (d < bd) { bd = d; b = { s, r: s.r, d, h: q.h, at: s.r.S[s.i] + q.t * Math.sqrt(s.L2), side: q.side }; } } return b; }

// ---------- How high the ground is ----------
export function land(x, z) { const u = clamp((x - X0) / ST, 0, NX - 1.001), v = clamp((z - Z0) / ST, 0, NZ - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, n = j * NX + i, p = H[n], q = H[n + NX + 1]; return a > b ? p + (H[n + 1] - p) * (a - b) + (q - p) * b : p + (H[n + NX] - p) * (b - a) + (q - p) * a; }
const LIFT = 0.03; // the street's surface over its line
// y: how high whoever is asking is standing, which settles whether they're on the bridge or under it
export const cover = (x, z) => K[clamp(Math.round((z - Z0) / ST), 0, NZ - 1) * NX + clamp(Math.round((x - X0) / ST), 0, NX - 1)]; // what the ground is there: 0 dry grass, 1 sand, 2 scrub, 3 lawn, 4 paving, 5 woods, 6 yards, 7 sea floor
export function groundY(x, z, y) {
  if (inTown(x, z)) return y < -2 ? trench(x, z) : Math.max(0, padAt(x, z)); let on = -1e9, sh = -1e9, bd = 9, deck = -1e9, dd = 9, g = null;
  for (const n of near(x, z)) { const s = segs[n], q = off(s, x, z), d = q.d - s.w, e = q.d / s.w; if (s.deck) { if (d < 0.05 && e < dd && (y === undefined ? s.r.k === 'w' : y > q.h - 1.9)) { dd = e; deck = q.h + LIFT; } } else if (d <= 0) { if (e < bd) { bd = e; on = q.h + LIFT; } } else if (d < 2.4) { g ??= land(x, z); sh = Math.max(sh, lerp(q.h + LIFT, Math.max(g, q.h - 5), d / 2.4)); } }
  // Off the side of a street the ground slopes from its edge to the land, the way it's drawn
  if (deck > -1e8 && on > -1e8 && bd < dd && deck - on < 1.5) return on; // past the end of the bridge, on the street that carries on from it
  return deck > -1e8 ? deck : on > -1e8 ? on : Math.max(land(x, z), sh, padAt(x, z));
}

// ---------- Buildings and trees ----------
const houses = (() => { const a = ints(D.box), o = []; for (let i = 0; i < a.length; i += 6) { const c = Math.cos(a[i + 4] / 1000), s = Math.sin(a[i + 4] / 1000), x = a[i] / 5, z = a[i + 1] / 5, w = a[i + 2] / 20, d = a[i + 3] / 20; o.push({ x, z, w, d, c, s, h: a[i + 5] / 10, r: Math.hypot(w, d), p: [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]) }); } for (const b of D.big) { const p = []; for (let i = 1; i < b.length; i += 2) p.push([b[i] / 10, b[i + 1] / 10]); const x = p.reduce((q, r) => q + r[0], 0) / p.length, z = p.reduce((q, r) => q + r[1], 0) / p.length; o.push({ x, z, big: 1, h: b[0] / 10, p, r: Math.max(...p.map((q) => Math.hypot(q[0] - x, q[1] - z))) }); } return o; })();
for (const b of houses) { const e = b.p.map(([x, z]) => land(x, z)); b.lo = Math.min(...e) - 0.4; b.y = Math.max(land(b.x, b.z), (Math.max(...e) + Math.min(...e)) / 2); b.top = b.y + b.h; }
// Laid by hand: flat places with a height of their own, that nothing grows on. [outline, height]
export const PADS = [[[[-1003, -99], [-951.6, -99], [-951.6, -64], [-981, -64], [-1003, -79.5]], 0.05]];
const padAt = (x, z) => { if (x < -1010 || x > -940 || z < -105 || z > -60) return -99; for (const [P, y] of PADS) if (inPoly(P, x, z)) return y; return -99; };
const plants = (() => { const a = ints(D.trees), k = D.half ? 5 : 10, o = []; for (let i = 0; i < a.length; i += 4) { const x = a[i] / k, z = a[i + 1] / k; if (padAt(x, z) > -99 || (x > -1016 && x < 340 && STREET.buildings.some((b) => inPoly(b.p, x, z) || inPoly(b.p, x + 2.5, z) || inPoly(b.p, x - 2.5, z)))) continue; o.push({ x, z, k: a[i + 2], s: a[i + 3] / 10 }); } return o; })(), GIRTH = [0.32, 0.34, 0.8, 0.45, 0];
const BC = 24, solids = new Map(), bin = (x, z) => key(Math.floor((x + 6000) / BC), Math.floor((z + 2000) / BC)), store = (o, x, z, r) => { for (let i = Math.floor((x - r + 6000) / BC); i <= Math.floor((x + r + 6000) / BC); i++) for (let j = Math.floor((z - r + 2000) / BC); j <= Math.floor((z + r + 2000) / BC); j++) { const k = key(i, j); if (!solids.has(k)) solids.set(k, []); solids.get(k).push(o); } };
for (const b of houses) store(b, b.x, b.z, b.r + 1.5); for (const t of plants) if (GIRTH[t.k]) { t.r = GIRTH[t.k] * (t.k === 1 ? 1 : t.s); store(t, t.x, t.z, t.r + 1.5); }
// Something else to bump into: { p: outline, top } or { x, z, r, top }. Returns a way to take it away
export function block(o) { const x = o.p ? o.p.reduce((a, p) => a + p[0], 0) / o.p.length : o.x, z = o.p ? o.p.reduce((a, p) => a + p[1], 0) / o.p.length : o.z, r = o.p ? Math.max(...o.p.map((p) => Math.hypot(p[0] - x, p[1] - z))) : o.r; o.lo ??= -99; o.top ??= 99; store(o, x, z, r + 1.5); return () => { for (const l of solids.values()) { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); } }; }
for (const b of STREET.buildings) if (b.p.some((p) => p[0] < -985)) block({ p: b.p }); // the Country Mart sits right on the town line
export function collide(pos, r = 0.35, free = null) {
  if (inTown(pos.x, pos.z)) return; const y = pos.y;
  for (const o of solids.get(bin(pos.x, pos.z)) || NONE) {
    if (!o.p) { if (free?.has(o) || (o.top !== undefined && y >= o.top - 0.3)) continue; const dx = pos.x - o.x, dz = pos.z - o.z, m = o.r + r, d2 = dx * dx + dz * dz; if (d2 < m * m && d2 > 1e-6) { const d = Math.sqrt(d2); pos.x = o.x + dx / d * m; pos.z = o.z + dz / d * m; } continue; }
    if (free?.has(o) || y >= o.top - 0.3) continue; const P = o.p; let bd = 1e9, bx = 0, bz = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[j], vx = P[i][0] - ax, vz = P[i][1] - az, t = clamp(((pos.x - ax) * vx + (pos.z - az) * vz) / (vx * vx + vz * vz || 1), 0, 1), qx = ax + vx * t, qz = az + vz * t, d = Math.hypot(pos.x - qx, pos.z - qz); if (d < bd) { bd = d; bx = qx; bz = qz; } }
    const ins = inPoly(P, pos.x, pos.z), d = bd || 1e-3; if (ins) { pos.x = bx + (bx - pos.x) / d * r; pos.z = bz + (bz - pos.z) / d * r; } else if (bd < r) { pos.x = bx + (pos.x - bx) / d * r; pos.z = bz + (pos.z - bz) / d * r; }
  }
  // Railings: along the sides of a bridge or the wharf, unless the street next to it is one you could be on
  for (const n of near(pos.x, pos.z)) { const s = segs[n]; if (!s.deck) continue; const q = off(s, pos.x, pos.z), e = q.d - (s.w - 0.3 - r); if (e <= 0 || e > 1.6 || y < q.h - 1 || y > q.h + 0.95 || q.t <= 0 || q.t >= 1) continue; const { t, d } = q, o = streetAt(pos.x, pos.z, -0.4, s.ri); if (o && Math.abs(o.h - y) < 0.8) continue; const cx = s.ax + s.vx * t, cz = s.az + s.vz * t; pos.x = cx + (pos.x - cx) / d * (d - e); pos.z = cz + (pos.z - cz) / d * (d - e); }
}
// A roof under your feet, if you've come down on one
export function roof(x, z, y) { let t = -99; for (const o of solids.get(bin(x, z)) || NONE) if (o.p && o.top < 90 && y >= o.top - 0.35 && o.top > t && inPoly(o.p, x, z)) t = o.top; return t; }
export const blocked = (x, z) => { for (const o of solids.get(bin(x, z)) || NONE) if (o.p && inPoly(o.p, x, z)) return true; return false; };

// ---------- How far you can go ----------
const NORTH = [[-4800, 60], [-3500, 60], [-3400, -190], [-2520, -190], [-2380, -540], [2000, -540]], WEST = -4560, EAST = 1580;
const northOf = (x) => { for (let i = 1; i < NORTH.length; i++) if (x <= NORTH[i][0]) { const [a, b] = [NORTH[i - 1], NORTH[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return -540; };
// Where the water's too deep to stand, or off the edge. deep: how far you can wade
export const out = (x, z, y, deep = 0.75) => x < WEST || x > EAST || z < northOf(x) ? 'edge' : !inTown(x, z) && groundY(x, z, y) < Math.max(SEA - deep, inPoly(D.ring, x, z) ? LAKE - deep : -99) ? 'water' : null;

// ---------- Drawing it ----------
const _c = new THREE.Color(), rgb = new Map(), hex = (h) => { let c = rgb.get(h); if (!c) { _c.set(h); rgb.set(h, c = [_c.r * 255, _c.g * 255, _c.b * 255]); } return c; };
let seed = 9; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296, rr = (a, b) => a + (b - a) * rnd(), pick = (l) => l[Math.floor(rnd() * l.length)];
class Soup {
  constructor(n = 3000) { this.p = new Float32Array(n * 3); this.c = new Uint8Array(n * 4); this.n = 0; }
  room(k) { if ((this.n + k) * 3 <= this.p.length) return; const m = Math.max(this.n + k, this.n * 2), p = new Float32Array(m * 3), c = new Uint8Array(m * 4); p.set(this.p); c.set(this.c); this.p = p; this.c = c; }
  tri(ax, ay, az, bx, by, bz, cx, cy, cz, c, k = 1) { this.room(3); const p = this.p, o = this.n * 3; p[o] = ax; p[o + 1] = ay; p[o + 2] = az; p[o + 3] = bx; p[o + 4] = by; p[o + 5] = bz; p[o + 6] = cx; p[o + 7] = cy; p[o + 8] = cz; const q = this.c, r = Math.min(255, c[0] * k), g = Math.min(255, c[1] * k), b = Math.min(255, c[2] * k); for (let i = 0, w = this.n * 4; i < 3; i++, w += 4) { q[w] = r; q[w + 1] = g; q[w + 2] = b; q[w + 3] = 255; } this.n += 3; }
  quad(a, b, c, d, col, k = 1) { this.tri(...a, ...b, ...c, col, k); this.tri(...a, ...c, ...d, col, k); }
  // A ready-made shape, turned, sized and set down
  put(s, x, y, z, a = 0, sx = 1, sy = sx, k = 1) { this.room(s.n); const c = Math.cos(a), n = Math.sin(a), P = this.p, C = this.c; for (let i = 0, o = this.n * 3, w = this.n * 4; i < s.n; i++, o += 3, w += 4) { const px = s.p[i * 3] * sx, pz = s.p[i * 3 + 2] * sx; P[o] = x + px * c + pz * n; P[o + 1] = y + s.p[i * 3 + 1] * sy; P[o + 2] = z - px * n + pz * c; C[w] = Math.min(255, s.c[i * 4] * k); C[w + 1] = Math.min(255, s.c[i * 4 + 1] * k); C[w + 2] = Math.min(255, s.c[i * 4 + 2] * k); C[w + 3] = 255; } this.n += s.n; }
  // A box, or anything with straight sides: outline from y0 up to y1
  wall(P, y0, y1, c, k = () => 1) { let A = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) A += P[j][0] * P[i][1] - P[i][0] * P[j][1]; const f = A > 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = f ? P[i] : P[j], b = f ? P[j] : P[i]; this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], c, k(i)); } }
  mesh(mat, cast) { if (!this.n) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, this.n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c.slice(0, this.n * 4), 4, true)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.still = true; return m; }
}
const FLAT = { vertexColors: true, flatShading: true };
export const LAND = new THREE.MeshLambertMaterial(FLAT), LEAF = new THREE.MeshLambertMaterial({ ...FLAT, side: THREE.DoubleSide });

// Shapes used over and over
const ICO = new THREE.IcosahedronGeometry(1, 0).attributes.position.array;
const blob = (S, x, y, z, r, c, sy = 1) => { const c0 = hex(c), J = Array.from({ length: 12 }, () => rr(0.84, 1.18)); for (let i = 0; i < ICO.length; i += 9) { const v = []; for (let k = 0; k < 9; k += 3) { const j = J[Math.abs(Math.round(ICO[i + k] * 7 + ICO[i + k + 1] * 13 + ICO[i + k + 2] * 29)) % 12]; v.push(x + ICO[i + k] * r * j, y + ICO[i + k + 1] * r * sy * j, z + ICO[i + k + 2] * r * j); } S.tri(...v, c0, rr(0.9, 1.1)); } };
const stem = (S, r0, r1, h, c, n = 4, ox = 0, oz = 0, y0 = -0.6) => { const c0 = hex(c); for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283; S.quad([Math.cos(b) * r0, y0, Math.sin(b) * r0], [Math.cos(a) * r0, y0, Math.sin(a) * r0], [ox + Math.cos(a) * r1, h, oz + Math.sin(a) * r1], [ox + Math.cos(b) * r1, h, oz + Math.sin(b) * r1], c0, rr(0.9, 1.1)); } };
const GREEN = ['#5f8f4a', '#4f7f42', '#6fa052', '#7f9a55', '#3f6d3c'], KINDS = [
  () => { const S = new Soup(200), c = pick(GREEN); stem(S, 0.26, 0.16, 2.6, '#8a6446', 4, 0.1); blob(S, 0.1, 3.7, 0, 1.75, c, 0.85); blob(S, 1.1, 3.1, 0.5, 1.15, c); blob(S, -0.9, 3.2, -0.6, 1.2, c); return S; },
  () => { const S = new Soup(300), ox = rr(-0.04, 0.04), oz = rr(-0.04, 0.04); stem(S, 0.034, 0.015, 1, '#a08465', 4, ox, oz, -0.05); return S; }, // one metre of trunk: its height is stretched, its crown is added on top
  () => { const S = new Soup(100), c = hex(pick(['#3f6340', '#4a6e46', '#38593c'])); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283, k = rr(0.88, 1.1); S.quad([Math.cos(b) * 0.75, -0.5, Math.sin(b) * 0.75], [Math.cos(a) * 0.75, -0.5, Math.sin(a) * 0.75], [Math.cos(a) * 0.95, 1.6, Math.sin(a) * 0.95], [Math.cos(b) * 0.95, 1.6, Math.sin(b) * 0.95], c, k); S.tri(Math.cos(b) * 0.95, 1.6, Math.sin(b) * 0.95, Math.cos(a) * 0.95, 1.6, Math.sin(a) * 0.95, 0, 6.4, 0, c, k); } return S; },
  () => { const S = new Soup(300), c = pick(['#7f9468', '#6d8a5c', '#8a9c74']); stem(S, 0.42, 0.2, 6.5, '#cbb89a', 5, 0.5); for (const [x, y, z, r] of [[0.6, 9, 0, 2], [-1.2, 7.2, 0.8, 1.5], [1.9, 7, -0.7, 1.5], [0.3, 11.2, 0.5, 1.3]]) blob(S, x, y, z, r, c, 0.9); return S; },
  () => { const S = new Soup(80); blob(S, 0, 0.45, 0, 1, pick(['#7c8a54', '#8f9560', '#6d7f4c', '#a09a62']), 0.7); return S; },
].map((f) => Array.from({ length: 4 }, f));
const CROWNS = Array.from({ length: 4 }, () => { const S = new Soup(200), n = 9; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rr(-0.2, 0.2), L = rr(2.3, 3.1), c = Math.cos(a), s = Math.sin(a), g = hex(pick(['#6f9a4c', '#5d8a44', '#84a957'])), at = (t, w) => [c * t * L - s * w, 0.55 * Math.sin(t * 2.2) - t * t * 1.9 - Math.abs(w) * 0.5, s * t * L + c * w]; for (const e of [1, -1]) { S.tri(...at(0, 0), ...at(0.5, 0), ...at(0.45, e * 0.36), g, rr(0.88, 1.1)); S.tri(...at(0.5, 0), ...at(1, 0), ...at(0.45, e * 0.36), g, rr(0.88, 1.1)); } } blob(S, 0, -0.25, 0, 0.34, '#b08a5a'); return S; });
export const PALM = { trunk: KINDS[1], crowns: CROWNS };

const COVER = ['#b3b070', '#ecd9ab', '#93a05f', '#8bae5a', '#b3aca0', '#7f9a58', '#9dab63', '#8a9a86'].map(hex), ROADC = { f: '#6b6c72', r: '#66676e', a: '#5d5f69', c: '#61636b', s: '#676970', b: '#8b8478', w: '#a5815c', t: '#8f8472' }, SIDE = { f: '#a8a08a', r: '#a8a08a', a: '#d2c3a6', c: '#beb28c', s: '#b7ad83', b: '#c9ba90', w: '#86674a', t: '#9d917b' };
const TS = 16, MX = Math.ceil((NX - 1) / TS), MZ = Math.ceil((NZ - 1) / TS), tileOf = (x, z) => clamp(Math.floor((z - Z0) / ST / TS), 0, MZ - 1) * MX + clamp(Math.floor((x - X0) / ST / TS), 0, MX - 1);
const T = Array.from({ length: MX * MZ }, (_, i) => ({ i, x: X0 + ((i % MX) + 0.5) * TS * ST, z: Z0 + (Math.floor(i / MX) + 0.5) * TS * ST, seg: [], house: [], plant: [], land: null, stuff: null, dry: false }));
segs.forEach((s, n) => { T[tileOf(s.ax + s.vx / 2, s.az + s.vz / 2)].seg.push(n); }); for (const b of houses) T[tileOf(b.x, b.z)].house.push(b); for (const p of plants) T[tileOf(p.x, p.z)].plant.push(p);
for (const t of T) { const i0 = (t.i % MX) * TS, j0 = Math.floor(t.i / MX) * TS; for (let j = j0; j <= Math.min(NZ - 1, j0 + TS) && !t.dry; j++) for (let i = i0; i <= Math.min(NX - 1, i0 + TS); i++) if (H[j * NX + i] > SEA - 1.5 && !IN[j * NX + i]) { t.dry = true; break; } }

// Each street in cross-section: [how far across, colour, broken line?] The lines are part of the surface, so nothing flickers from a distance
const YEL = '#e3b949', WHT = '#ece7da', SECT = {
  f: (w) => [[-w, WHT], [-w + 0.35, 0], [-1.95, WHT, 1], [-1.75, 0], [1.75, WHT, 1], [1.95, 0], [w - 0.35, YEL], [w]], r: (w) => [[-w, WHT], [-w + 0.25, 0], [w - 0.25, YEL], [w]],
  a: (w, one) => (one ? [[-w, '#cfc4b0'], [-w + 0.35, 0], [w - 0.35, '#cfc4b0'], [w]] : [[-w, '#cfc4b0'], [-w + 0.35, 0], [-0.3, YEL], [-0.1, 0], [0.1, YEL], [0.3, 0], [w - 0.35, '#cfc4b0'], [w]]), s: (w) => [[-w, 0], [w]], b: (w) => [[-w, 0], [-0.07, YEL, 1], [0.07, 0], [w]], w: (w) => [[-w, '#8d6a49'], [-w + 0.4, 0], [w - 0.4, '#8d6a49'], [w]], t: (w) => [[-w, 0], [-1.25, '#5d4c3c', 2], [1.25, 0], [w]],
}; SECT.c = SECT.a;
function street(S, s) {
  const r = s.r, L = Math.sqrt(s.L2), k = r.k, w = r.w, st = k === 't' ? 1.1 : 6, n = Math.max(1, Math.round(L / st)), P = r.P, i = s.i, last = P.length - 1, base = hex(ROADC[k]), side = hex(SIDE[k]), sec = SECT[k](w, r.one), s0 = r.S[i];
  const nor = (a, b) => { const x = P[b][0] - P[a][0], z = P[b][1] - P[a][1], l = Math.hypot(x, z) || 1; return [-z / l, x / l]; }, join = (j) => { const a = j > 0 ? nor(j - 1, j) : r.loop ? nor(last - 1, last) : nor(j, j + 1), b = j < last ? nor(j, j + 1) : r.loop ? nor(0, 1) : a; let x = a[0] + b[0], z = a[1] + b[1]; const l = Math.hypot(x, z) || 1; x /= l; z /= l; const m = 1 / Math.max(0.5, x * b[0] + z * b[1]); return [x * m, z * m]; }, A = join(i), B = join(i + 1);
  const at = (t, d, y = 0) => { const nx = lerp(A[0], B[0], t), nz = lerp(A[1], B[1], t); return [s.ax + s.vx * t + nx * d, s.ah + s.vh * t + LIFT + y, s.az + s.vz * t + nz * d]; };
  for (let q = 0; q < n; q++) {
    const a = q / n, b = (q + 1) / n, m = at((a + b) / 2, 0), o = streetAt(m[0], m[2], 0.6, s.ri), plain = o && Math.abs(o.h - m[1]) < 1.2, dash = Math.floor((s0 + L * (a + b) / 2) / (k === 't' ? 1.1 : 6)) % 2;
    for (let e = 0; e < sec.length - 1; e++) { const [d, c, br] = sec[e], d2 = sec[e + 1][0], on = c && !plain && (br ? dash : 1); S.quad(at(a, d), at(a, d2), at(b, d2), at(b, d), on ? hex(c) : base, 1); }
    if (k === 't') for (const g of [-0.76, 0.68]) { const c = hex('#6f655c'), y = 0.13; S.quad(at(a, g, y), at(a, g + 0.09, y), at(b, g + 0.09, y), at(b, g, y), hex('#b3aca4')); S.quad(at(b, g), at(a, g), at(a, g, y), at(b, g, y), c); S.quad(at(a, g + 0.09), at(b, g + 0.09), at(b, g + 0.09, y), at(a, g + 0.09, y), c); }
    for (const e of [-1, 1]) {
      const E = (t, d, y) => at(t, e * d, y), f = (...v) => (e < 0 ? S.quad(v[1], v[0], v[3], v[2], v[4], v[5]) : S.quad(...v));
      if (s.deck) { // a bridge: its rail, its side and what you see from below
        const c = hex(k === 'w' ? '#7a5c40' : k === 't' ? '#6d5a4c' : '#cfc8ba'), th = k === 'w' ? 0.5 : 1.15, mid = E((a + b) / 2, w + 0.8), oo = streetAt(mid[0], mid[2], 0, s.ri), open = oo && Math.abs(oo.h - m[1]) < 0.8; f(E(a, w, -th), E(b, w, -th), E(b, w, 0), E(a, w, 0), c, 0.86); f(E(a, 0, -th), E(b, 0, -th), E(b, w, -th), E(a, w, -th), c, 0.6);
        if (!open && k !== 't') { const y = k === 'w' ? 0.75 : 0.85, d0 = w - 0.28; f(E(a, w, 0), E(b, w, 0), E(b, w, y), E(a, w, y), c, 1); f(E(b, d0, 0), E(a, d0, 0), E(a, d0, y), E(b, d0, y), c, 1.03); f(E(a, d0, y), E(a, w, y), E(b, w, y), E(b, d0, y), c, 1.08); }
        if (k === 'w' && q % 2 === 0) { const [x, y, z] = E(a, w - 0.7, -0.5), g = SEA - 3; const c2 = hex('#5f4836'); for (const [u, v] of [[0.2, 0], [0, 0.2], [-0.2, 0], [0, -0.2]]) S.quad([x - u, g, z - v], [x + u, g, z + v], [x + u, y, z + v], [x - u, y, z - v], c2); }
        continue;
      }
      const p = E((a + b) / 2, w + 1), oo = streetAt(p[0], p[2], 0, s.ri), over = oo && Math.abs(oo.h - m[1]) < 1.2, g = (t) => { const v = E(t, w + 2.4), l = Math.min(land(v[0], v[2]) - 0.25, v[1] - 0.5); v[1] = over ? v[1] - 1 : Math.max(l, v[1] - 5); return v; };
      f(E(b, w), E(a, w), g(a), g(b), over ? base : side, over ? 1 : 0.94 + ((q * 7 + i * 3) % 5) * 0.03);
    }
  }
}
const WALLS = ['#f6ecd9', '#fbf6ea', '#efe0c6', '#f5e6d2', '#e6d6bc', '#fdf8ee', '#eed9c2', '#dfe0d8'].map(hex), ROOFS = ['#bd6844', '#b05d3b', '#c67450', '#a65638', '#8d7f70'].map(hex), GLASS = hex('#4b5f69'), LIT = hex('#ffd58a');
function house(S, b) {
  const w = pick(WALLS), t = pick(ROOFS), y = b.top; S.wall(b.p, b.lo, y, w, (i) => 0.96 + (i % 3) * 0.03);
  if (b.big) { const tri = THREE.ShapeUtils.triangulateShape(b.p.map((p) => new THREE.Vector2(...p)), []); for (const [i, j, k] of tri) { const [p, q, r] = [b.p[i], b.p[j], b.p[k]], f = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0; S.tri(p[0], y - 0.4, p[1], ...(f ? [r[0], y - 0.4, r[1], q[0], y - 0.4, q[1]] : [q[0], y - 0.4, q[1], r[0], y - 0.4, r[1]]), hex('#c9b79d')); } S.wall(b.p, y - 0.45, y + 0.25, t); }
  else { const e = 0.45, W = b.w + e, Dd = b.d + e, long = W > Dd, rg = Math.abs(W - Dd), up = Math.min(W, Dd) * 0.42, P = (u, v, h) => [b.x + u * b.c - v * b.s, y + h, b.z + u * b.s + v * b.c], A = P(-W, -Dd, -0.1), B = P(W, -Dd, -0.1), C = P(W, Dd, -0.1), E = P(-W, Dd, -0.1), R1 = long ? P(-rg, 0, up) : P(0, -rg, up), R2 = long ? P(rg, 0, up) : P(0, rg, up); if (long) { S.quad(B, A, R1, R2, t, 0.95); S.quad(E, C, R2, R1, t, 1.05); S.tri(...A, ...E, ...R1, t); S.tri(...C, ...B, ...R2, t); } else { S.quad(A, E, R2, R1, t, 0.95); S.quad(C, B, R1, R2, t, 1.05); S.tri(...B, ...A, ...R1, t); S.tri(...E, ...C, ...R2, t); } }
  for (let i = 0, j = b.p.length - 1; i < b.p.length; j = i++) { const [ax, az] = b.p[j], [cx, cz] = b.p[i], L = Math.hypot(cx - ax, cz - az); if (L < 3.4) continue; const n = Math.max(1, Math.floor(L / 4.6)), ux = (cx - ax) / L, uz = (cz - az) / L, mx = (ax + cx) / 2, mz = (az + cz) / 2, s = inPoly(b.p, mx + uz * 0.2, mz - ux * 0.2) ? -1 : 1, ox = uz * s * 0.06, oz = -ux * s * 0.06; for (let q = 0; q < n; q++) for (let f = 0; f < (b.h > 5 ? (b.h > 8.5 ? 3 : 2) : 1); f++) { const u = (q + 0.5) * L / n, h = b.y + 1 + f * 3; if (h + 1.3 > y) continue; const c = rnd() < 0.2 ? LIT : GLASS, hw = 0.62, p = (d) => [ax + ux * (u + d) + ox, az + uz * (u + d) + oz], [e, g] = [p(hw * s), p(-hw * s)]; S.quad([e[0], h, e[1]], [g[0], h, g[1]], [g[0], h + 1.3, g[1]], [e[0], h + 1.3, e[1]], c); } }
}
function makeLand(t) {
  const S = new Soup(2400), i0 = (t.i % MX) * TS, j0 = Math.floor(t.i / MX) * TS; seed = t.i * 97 + 5;
  for (let j = j0; j < Math.min(NZ - 1, j0 + TS); j++) for (let i = i0; i < Math.min(NX - 1, i0 + TS); i++) { const n = j * NX + i, a = H[n], b = H[n + 1], c = H[n + NX + 1], d = H[n + NX]; if (allIn(n)) continue; if (Math.max(a, b, c, d) < SEA - 2.5) continue; const x = X0 + i * ST, z = Z0 + j * ST, X = x + ST, Z = z + ST, k1 = K[n + 1], k2 = K[n + NX]; S.tri(x, a, z, X, c, Z, X, b, z, COVER[K[n + 1] === 1 ? 1 : k1], rr(0.94, 1.05)); S.tri(x, a, z, x, d, Z, X, c, Z, COVER[k2], rr(0.94, 1.05)); }
  for (const n of t.seg) street(S, segs[n]); return S.mesh(LAND, false);
}
function makeStuff(t) {
  const S = new Soup(6000); seed = t.i * 31 + 7; for (const b of t.house) house(S, b);
  for (const p of t.plant) { const y = land(p.x, p.z), a = rnd() * 6.283, v = Math.floor(rnd() * 4), k = rr(0.9, 1.1); if (p.k === 1) { S.put(KINDS[1][v], p.x, y, p.z, a, 9, p.s, k); const q = KINDS[1][v], n = q.n - 4, c = Math.cos(a), s = Math.sin(a); let ox = 0, oz = 0; for (let i = 0; i < q.n; i++) if (q.p[i * 3 + 1] > 0.9) { ox += q.p[i * 3]; oz += q.p[i * 3 + 2]; } ox *= 9 / (q.n / 2); oz *= 9 / (q.n / 2); void n; S.put(CROWNS[v], p.x + ox * c + oz * s, y + p.s, p.z - ox * s + oz * c, a, 1, 1, k); } else S.put(KINDS[p.k][v], p.x, y, p.z, a, p.s, p.s, k); }
  return S.mesh(LEAF, true);
}

const seaMat = () => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, haze: { value: new THREE.Vector2(70, 420) }, fogC: { value: new THREE.Color('#f0b59a') }, eye: { value: new THREE.Vector3() } }, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: `varying vec3 w; uniform float t; uniform vec3 eye; uniform vec2 haze; uniform vec3 fogC; 
    float h(vec2 p){ return sin(p.x * 0.31 + t * 0.9) * 0.5 + sin(p.y * 0.42 - t * 1.1 + p.x * 0.12) * 0.5 + sin((p.x + p.y) * 0.17 + t * 0.6); }
    void main(){ vec3 v = w - eye; float d = length(v); vec2 q = w.xz, c = floor(q / 7.0), f = fract(q / 7.0); vec2 a = f.x > f.y ? vec2(0.66, 0.33) : vec2(0.33, 0.66), p = (c + a) * 7.0; // one tone to a facet, like everything else
      float near = 1.0 - smoothstep(120.0, 420.0, d), e = 0.45; vec3 n = normalize(vec3((h(p + vec2(3.0, 0.0)) - h(p - vec2(3.0, 0.0))) * -0.045 * near, 1.0, (h(p + vec2(0.0, 3.0)) - h(p - vec2(0.0, 3.0))) * -0.045 * near)); v /= d;
      float fr = pow(1.0 - max(0.0, dot(-v, n)), 4.0); vec3 r = reflect(v, n), s = normalize(vec3(-0.93, 0.16, -0.3)); float g = max(0.0, dot(r, s));
      vec3 deep = vec3(0.045, 0.17, 0.24), sky = mix(vec3(0.95, 0.60, 0.44), vec3(0.42, 0.50, 0.68), smoothstep(0.0, 0.4, r.y)), o = mix(deep, sky, 0.16 + 0.72 * fr) + vec3(1.0, 0.62, 0.3) * (pow(g, 40.0) * 0.5 + pow(g, 6.0) * 0.12);
      o = mix(o, fogC, smoothstep(haze.x, haze.y * 1.25, d)); gl_FragColor = vec4(o, 1.0); #include <colorspace_fragment>
    }`.replace('#include', '\n#include').replace('<colorspace_fragment>', '<colorspace_fragment>\n') });

export function createCoast(scene, mobile, street) {
  const G = new THREE.Group(); G.userData.still = true; scene.add(G); const FAR = mobile ? 1000 : 1700, water = seaMat(); let far = 460, near2 = 460;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(16000, 9000).rotateX(-Math.PI / 2), water); sea.position.set(-1500, SEA, 4560); G.add(sea);
  { const s = new THREE.Shape(D.ring.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, water); m.position.y = LAKE; G.add(m); m.scale.set(1.004, 1, 1.004); m.position.x = 7; m.position.z = -0.3; }
  // Surf: two lines of foam that slide up the sand and back
  const surf = [0, 1].map((n) => { const S = new Soup(3000), P = D.shore; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, k = Math.max(1, Math.round(L / 14)); for (let q = 0; q < k; q++) { const f = (u) => [lerp(ax, bx, u), lerp(az, bz, u)], [x, z] = f(q / k), [X, Z] = f((q + 1) / k), w = (v) => 1.6 + Math.sin(v * 0.21 + n * 2) * 0.9; if (Math.min(x, X) < -5000 || x > 2200 || z > 1500) continue; S.quad([x, 0, z], [x, 0, z + w(x)], [X, 0, Z + w(X)], [X, 0, Z], hex('#ffffff')); } } const m = S.mesh(new THREE.MeshBasicMaterial({ color: '#fff3e2', transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }), false); m.matrixAutoUpdate = true; m.receiveShadow = false; m.renderOrder = 1; G.add(m); return m; });
  // Where the town's road opens out into the two halves that go to the roundabout
  { const S = new Soup(24), R = street.road, e = R.length - 4, q = (d) => { const p = R.at(e, d); return [p.x, 0.047, p.z]; }, P = [q(-8.8), q(8.8), [-982, 0.047, -37.9], [-1003.5, 0.047, -52.6], [-1005, 0.047, -71], [-984.5, 0.047, -59.5]]; for (let i = 1; i < P.length - 1; i++) { const [a, b, c] = [P[0], P[i], P[i + 1]], up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0; S.tri(...a, ...(up ? b : c), ...(up ? c : b), hex(ROADC.a)); } G.add(S.mesh(LAND, false)); }
  let t = 0, turn = 0, busy = 0;
  const show = (x, z, spend) => {
    const want = []; for (const q of T) { if (!q.dry) continue; const d = Math.max(0, Math.hypot(q.x - x, q.z - z) - 113), a = d < far, b = d < near2; if (q.land) q.land.visible = a; else if (a && q.land === null) want.push([d, q, 0]); if (q.stuff) q.stuff.visible = b; else if (b && q.stuff === null) want.push([d + 60, q, 1]); }
    if (!want.length) { busy = 0; return; } want.sort((a, b) => a[0] - b[0]); busy = want.length; const t0 = performance.now(); for (const [, q, k] of want) { const m = k ? makeStuff(q) : makeLand(q); q[k ? 'stuff' : 'land'] = m || false; if (m) G.add(m); busy--; if (performance.now() - t0 > spend) break; }
  };
  return { group: G, water, get busy() { return busy; }, tiles: T,
    // Everything round a spot, all at once: for when you arrive somewhere behind a fade
    ready(x, z, ms = 1500) { this.haze(x, z, 1); const t0 = performance.now(); do show(x, z, 60); while (busy && performance.now() - t0 < ms); },
    // Close and golden in town, clear for miles out on the coast
    haze(x, z, k) { const f = smooth(away(x, z) / 160), F = scene.fog; F.near = lerp(F.near, lerp(70, 150, f), k); F.far = lerp(F.far, lerp(420, FAR, f), k); far = F.far * 0.97; near2 = Math.min(far, mobile ? 520 : 1000); water.uniforms.haze.value.set(F.near, F.far); },
    update(dt, p, cam) { t += dt; this.haze(p.x, p.z, 1 - Math.exp(-dt * 1.2)); water.uniforms.t.value = t; water.uniforms.eye.value.copy(cam); surf.forEach((m, i) => { const k = Math.sin(t * 0.55 + i * 2.4); m.position.set(0, SEA + 0.16 + k * 0.1, 3.4 - k * 3.6 + i * 6); m.material.opacity = 0.35 + 0.35 * smooth((k + 1) / 2); }); if (++turn % (busy ? 2 : 20) === 0) show(p.x, p.z, 5); },
  };
}
