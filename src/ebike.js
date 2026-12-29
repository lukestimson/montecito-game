// Bicycles, most of them electric: the ones going by on the bike path, and the ones for sale at Mad Dogs & Englishmen. Forward is +z.
import * as THREE from 'three';
import { box, cyl, ico, loft, xf, mesh, merge, clamp, MAT, MAT_SHINY, MAT_GLOW, OCT, HEX } from './geo.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), BLK = '#1d1e22', STEEL = '#c3c8cb', TAN = '#9a6238';
// A tube from one point to another, or through several
const tube = (r, c, ...P) => { const l = []; for (let i = 1; i < P.length; i++) { const a = V3(...P[i - 1]), b = V3(...P[i]), d = b.clone().sub(a), L = d.length(), g = cyl(r, r, L + r * 0.7, 6, c, 0.04); g.applyMatrix4(new THREE.Matrix4().compose(a.add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), V3(1, 1, 1))); l.push(g); } return l; };
const both = (f) => [1, -1].flatMap(f), X = Math.PI / 2;

// name, what it costs, what they say about it, and how it rides
export const BIKES = {
  cruiser: { name: 'The Butterfly Cruiser', price: 3495, top: 9.5, boost: 4.5, about: 'Swept bars, wicker basket, zero hurry', colors: ['#8fc7bd', '#f0a9a0', '#f2e6c8', '#8fb4d8'], r: 0.34, tire: '#efe3c6', fat: 0.055, base: 0.56, saddle: 0.8, bar: [0.31, 1.1, 0.26] },
  step: { name: 'The Coast Village Commuter', price: 4895, top: 11, boost: 5, about: 'Step-through frame. Panniers fit one baguette each', colors: ['#f4f1ea', '#c8d8c0', '#3d5a78', '#d9b45a'], r: 0.34, tire: BLK, fat: 0.04, base: 0.55, saddle: 0.82, bar: [0.29, 1.08, 0.3] },
  cargo: { name: 'The School Run', price: 8950, top: 9.5, boost: 4, about: 'Two kids, one dog and a surfboard. Legally', colors: ['#e8b23c', '#4d8f8a', '#d4553a', '#f4f1ea'], r: 0.29, tire: BLK, fat: 0.06, base: 0.72, saddle: 0.8, bar: [0.3, 1.08, 0.34] },
  fat: { name: 'The Teenager', price: 5795, top: 13.5, boost: 6.5, about: 'Every fourteen-year-old in Montecito has one', colors: ['#2a2c31', '#5d6b4a', '#d2202a', '#cbb58a'], r: 0.3, tire: BLK, fat: 0.1, base: 0.56, saddle: 0.76, bar: [0.36, 1.06, 0.2] },
  racer: { name: 'The Sunday Peloton', price: 14250, top: 14, boost: 4, about: 'Weighs less than the coffee you’ll stop for', colors: ['#d2202a', '#1d3f8a', '#f4f4f0', '#e8762c'], r: 0.345, tire: BLK, fat: 0.017, base: 0.5, saddle: 0.94, bar: [0.21, 0.94, 0.44] },
};
const BB = V3(0, 0.29, -0.03), CR = 0.165; // where the pedals turn, and how long the cranks are

export function makeBicycle(kind = 'cruiser', color, o = {}) {
  const S = BIKES[kind], c = color || S.colors[0], g = new THREE.Group(), l = [], sh = [], glow = [], { r, base: b } = S, e = !o.plain && kind !== 'racer', bk = -b - (kind === 'cargo' ? 0.18 : 0), head = [0, r + 0.42, b - 0.17], neck = [0, r + 0.26, b - 0.12], seat = [0, S.saddle - 0.05, -0.27], st = [0, S.saddle - 0.2, -0.235], bb = [0, BB.y, BB.z];
  // ---------- Frame ----------
  if (kind === 'cruiser') { l.push(...tube(0.022, c, head, [0, 0.74, 0.12], [0, 0.6, -0.1], [0, 0.53, -0.22]), ...tube(0.026, c, neck, [0, 0.46, 0.18], [0, 0.33, 0.05], bb), ...tube(0.02, c, bb, st)); }
  else if (kind === 'step') l.push(...tube(0.03, c, neck, [0, 0.42, 0.2], [0, 0.34, 0.06], bb), ...tube(0.024, c, bb, st), ...tube(0.016, c, head, [0, 0.52, 0.16], [0, 0.44, -0.1]));
  else if (kind === 'cargo') l.push(...tube(0.034, c, neck, [0, 0.4, 0.12], bb), ...tube(0.026, c, head, [0, 0.58, -0.12], [0, 0.56, bk + 0.02]), ...tube(0.026, c, bb, st));
  else if (kind === 'fat') l.push(...tube(0.036, c, head, [0, 0.66, 0.16], [0, 0.64, -0.5]), ...tube(0.036, c, neck, [0, 0.36, 0.14], bb), ...tube(0.03, c, bb, [0, 0.62, -0.26]), xf(box(0.11, 0.2, 0.36, BLK), 0, 0.5, 0.06), xf(box(0.12, 0.03, 0.3, c), 0, 0.52, 0.06));
  else l.push(...tube(0.018, c, [0, 0.8, b - 0.19], [0, 0.77, -0.2]), ...tube(0.024, c, neck, bb), ...tube(0.018, c, bb, st), xf(cyl(0.03, 0.03, 0.17, 6, '#e8edf0'), 0, 0.5, 0.13, 0, 0.85));
  for (const s of [1, -1]) { const w = s * (S.fat + 0.032); l.push(...tube(0.013, c, [s * 0.03, bb[1], bb[2]], [w, r, bk]), ...tube(0.011, c, [s * 0.02, kind === 'fat' ? 0.62 : st[1], st[2]], [w, r, bk])); }
  if (kind !== 'fat') l.push(...tube(0.014, STEEL, st, seat));
  // Saddle
  if (kind === 'fat') l.push(xf(box(0.19, 0.075, 0.66, '#3a2c24', 0.05), 0, S.saddle - 0.03, -0.32), xf(box(0.17, 0.03, 0.6, '#54402f', 0.05), 0, S.saddle + 0.02, -0.32), ...both((s) => tube(0.012, BLK, [s * 0.07, 0.62, -0.5], [s * 0.07, S.saddle - 0.05, -0.56])));
  else { const w = kind === 'racer' ? 0.07 : 0.115; l.push(xf(loft([{ y: -0.16, x: w, z: 0.035 }, { y: -0.04, x: w * 0.86, z: 0.035 }, { y: 0.14, x: 0.026, z: 0.022 }], kind === 'racer' ? BLK : TAN, OCT, 0.05), 0, S.saddle - 0.02, -0.27, 0, X)); if (kind !== 'racer') for (const s of [1, -1]) sh.push(xf(cyl(0.018, 0.018, 0.07, 6, STEEL), s * 0.06, S.saddle - 0.08, -0.36)); }
  // Battery and motor
  if (e) { l.push(xf(cyl(0.075, 0.075, 0.15, 8, '#2c2e33'), 0, bb[1] + 0.01, bb[2], 0, 0, X)); if (kind === 'cruiser' || kind === 'step') l.push(xf(box(0.1, 0.065, 0.36, BLK), 0, r + 0.36, -b - 0.04)); if (kind === 'cargo') l.push(xf(box(0.09, 0.12, 0.3, BLK), 0, 0.47, 0.1, 0, 0.42)); glow.push(xf(box(0.03, 0.008, 0.02, '#7dff9a', 0), 0.052, kind === 'fat' ? 0.6 : 0.5, 0.1)); }
  // Fenders, rack, panniers, somewhere for the kids to sit
  const fender = (z, a0, a1, col) => { const n = 6, R = r + S.fat + 0.025, P = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([0, r + Math.cos(a) * R, z + Math.sin(a) * R]); } const out = []; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], L = Math.hypot(q[1] - p[1], q[2] - p[2]); out.push(xf(box(S.fat * 2 + 0.03, 0.008, L + 0.01, col), 0, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, 0, -Math.atan2(q[1] - p[1], q[2] - p[2]))); } return out; };
  if (['cruiser', 'step', 'cargo'].includes(kind)) l.push(...fender(bk, -1.9, 0.75, c));
  if (kind === 'step') { l.push(...both((s) => [xf(box(0.09, 0.28, 0.32, '#8a6a48', 0.06), s * 0.14, r + 0.17, -b - 0.06), xf(box(0.1, 0.05, 0.33, '#6f5238'), s * 0.14, r + 0.3, -b - 0.06)])); }
  if (kind === 'cargo') { l.push(xf(box(0.2, 0.03, 0.78, BLK), 0, 0.66, bk + 0.06), xf(box(0.24, 0.06, 0.72, '#4a4d55', 0.05), 0, 0.7, bk + 0.06), ...both((s) => [...tube(0.013, BLK, [s * 0.17, 0.66, bk - 0.32], [s * 0.17, 0.95, bk - 0.32], [s * 0.17, 0.95, bk + 0.42], [s * 0.17, 0.66, bk + 0.42]), xf(box(0.09, 0.02, 0.5, BLK), s * 0.2, 0.3, bk + 0.06)])); }
  if (kind === 'cruiser' && !o.board) glow.push(xf(box(0.05, 0.03, 0.012, '#ff3b2e', 0), 0, r + 0.35, -b - 0.23)); else if (kind !== 'racer') glow.push(xf(box(0.08, 0.03, 0.012, '#ff3b2e', 0), 0, kind === 'cargo' ? 0.66 : r + 0.38, kind === 'cargo' ? bk - 0.36 : -b - (kind === 'fat' ? 0.08 : 0.24)));
  if (o.board) { const q = xf(loft([{ y: -0.95, x: 0.03, z: 0.02 }, { y: -0.7, x: 0.19, z: 0.028 }, { y: 0.1, x: 0.24, z: 0.032 }, { y: 0.7, x: 0.17, z: 0.026 }, { y: 1, x: 0.02, z: 0.015 }], o.board, OCT, 0.03), -0.3, 0.62, -0.1, 0, X, X); l.push(q, xf(box(0.24, 0.02, 0.03, STEEL), -0.17, 0.44, 0.2), xf(box(0.24, 0.02, 0.03, STEEL), -0.17, 0.44, -0.4)); }
  const body = new THREE.Group(); body.add(mesh(l)); if (sh.length) body.add(mesh(sh, MAT_SHINY)); g.add(body); if (glow.length) body.add(mesh(glow, MAT_GLOW, false, false));
  // ---------- Kickstand, down when nobody's on it ----------
  const stand = mesh(tube(0.012, STEEL, [0.04, 0.3, -0.14], [0.17, 0.02, -0.2])); g.add(stand);
  // ---------- Wheels ----------
  const wheel = () => { const w = new THREE.Group(), t = [], n = 14; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 6.283, L = r * 2 * Math.sin(Math.PI / n) * 1.04; t.push(xf(box(S.fat * 2, S.fat * 1.5 + 0.01, L, S.tire, 0.05), 0, Math.cos(a) * (r - S.fat * 0.6), Math.sin(a) * (r - S.fat * 0.6), 0, a), xf(box(0.026, 0.018, L * 0.92, kind === 'fat' ? BLK : STEEL, 0.03), 0, Math.cos(a) * (r - S.fat * 1.5 - 0.012), Math.sin(a) * (r - S.fat * 1.5 - 0.012), 0, a)); } const k = kind === 'fat' ? 6 : 10, R = r - S.fat * 1.5; for (let i = 0; i < k; i++) { const a = i / k * 6.283; t.push(xf(box(kind === 'fat' ? 0.03 : 0.007, R, kind === 'fat' ? 0.03 : 0.007, kind === 'fat' ? BLK : '#d6dadc', 0), 0, Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0, a)); } t.push(xf(cyl(0.035, 0.035, 0.1, 7, e ? '#3a3c42' : STEEL), 0, 0, 0, 0, 0, X)); w.add(mesh(t)); return w; };
  const back = wheel(); back.position.set(0, r, bk); g.add(back);
  // ---------- Everything that turns with the bars ----------
  const fork = new THREE.Group(), front = wheel(), f = [], fg = [], hz = head[2]; fork.position.set(0, 0, hz); g.add(fork); front.position.set(0, r, b - hz); fork.add(front);
  for (const s of [1, -1]) f.push(...tube(0.014, kind === 'fat' ? BLK : c, [s * (S.fat + 0.03), r, b - hz], [s * (S.fat + 0.03), r + S.fat + r + 0.02, 0.05], [0, r + r + 0.08, 0.03])); f.push(...tube(0.02, kind === 'fat' ? BLK : c, [0, neck[1], neck[2] - hz], [0, head[1] + 0.05, -0.01]));
  const [bx, by, bz] = S.bar, z = bz - hz;
  if (kind === 'racer') { f.push(...tube(0.012, BLK, [0, head[1] + 0.05, 0], [0, by + 0.02, z]), ...tube(0.011, BLK, [-bx, by + 0.02, z], [bx, by + 0.02, z]), ...both((s) => tube(0.014, '#e8edf0', [s * bx, by + 0.02, z], [s * bx, by + 0.01, z + 0.1], [s * bx, by - 0.07, z + 0.12], [s * bx, by - 0.11, z + 0.02]))); }
  else {
    f.push(...tube(0.014, STEEL, [0, head[1], 0], [0, by - 0.02, -0.02]), ...both((s) => tube(0.012, STEEL, [0, by - 0.02, -0.02], [s * bx * 0.55, by + (kind === 'cruiser' ? 0.05 : 0.02), kind === 'fat' ? -0.02 : 0.03], [s * bx, by, z + 0.06])), ...both((s) => tube(0.018, kind === 'fat' ? BLK : TAN, [s * bx * 0.93, by, z + 0.06], [s * (bx + 0.01), by, z - 0.06])), xf(box(0.08, 0.05, 0.02, BLK), 0, by + 0.02, -0.01, 0, -0.6)); fg.push(xf(box(0.06, 0.032, 0.004, '#9fe8ff', 0), 0, by + 0.027, -0.018, 0, -0.6));
    f.push(xf(cyl(0.05, 0.04, 0.07, 8, kind === 'cruiser' ? STEEL : BLK), 0, head[1] + (kind === 'cruiser' ? -0.12 : 0.02), 0.1, 0, X)); fg.push(xf(cyl(0.042, 0.042, 0.012, 8, '#fff3cf', 0), 0, head[1] + (kind === 'cruiser' ? -0.12 : 0.02), 0.14, 0, X));
    if (kind !== 'fat') for (const q of fender(b, -0.95, 1.6, c)) { q.translate(0, 0, -hz); f.push(q); } if (kind === 'cruiser' || kind === 'step') f.push(xf(ico(0.03, 0, STEEL), -0.12, by + 0.05, 0.02));
  }
  if (kind === 'cruiser') { const y = head[1] + 0.05, zz = 0.23; for (let i = 0; i < 5; i++) { const w = 0.33 + i * 0.016, d = 0.2 + i * 0.014, q = y - 0.08 + i * 0.05, k = i % 2 ? '#c79a62' : '#b5854f'; f.push(xf(box(w, 0.046, 0.016, k, 0.08), 0, q, zz + d / 2), xf(box(w, 0.046, 0.016, k, 0.08), 0, q, zz - d / 2), ...both((s) => [xf(box(0.016, 0.046, d, k, 0.08), s * w / 2, q, zz)])); } f.push(xf(box(0.33, 0.012, 0.2, '#a5763f'), 0, y - 0.1, zz)); if (o.flowers) for (let i = 0; i < 9; i++) f.push(xf(ico(0.05 + (i % 3) * 0.012, 0, ['#f6d34a', '#f08fa0', '#ffffff', '#7fa35a'][i % 4], 0.08), -0.12 + (i % 3) * 0.12, y + 0.14 + (i % 2) * 0.04, zz - 0.06 + Math.floor(i / 3) * 0.06, i)); if (o.bread) for (const s of [0, 1]) f.push(xf(loft([{ y: 0, x: 0.03, z: 0.03 }, { y: 0.28, x: 0.036, z: 0.036 }, { y: 0.42, x: 0.018, z: 0.018 }], '#d79a4e', HEX, 0.08), -0.06 + s * 0.1, y, zz, 0, 0.2 + s * 0.1, s * -0.2)); }
  fork.add(mesh(f)); if (fg.length) fork.add(mesh(fg, MAT_GLOW, false, false));
  // ---------- Cranks ----------
  const crank = new THREE.Group(), k = [xf(cyl(0.07, 0.07, 0.012, 10, STEEL), 0.085, 0, 0, 0, 0, X)]; for (const s of [1, -1]) k.push(xf(box(0.018, CR + 0.03, 0.026, '#5c6066'), s * 0.1, -s * CR / 2, 0)); crank.add(mesh(k)); crank.position.copy(BB); g.add(crank); const ped = [1, -1].map((s) => { const q = mesh([box(0.1, 0.022, 0.075, BLK)]); g.add(q); return q; });
  let turn = 0; const P = [V3(), V3()];
  const api = { group: g, kind, spec: S, color: c, fork, stand, saddle: V3(0, S.saddle, -0.27), half: b + r, get crank() { return turn; },
    roll(d, legs = d / r * 0.42) { back.rotation.x = (back.rotation.x + d / r) % 6.2832; front.rotation.x = back.rotation.x; turn = (turn + legs) % 6.2832; crank.rotation.x = turn; [1, -1].forEach((s, i) => { P[i].set(s * 0.155, BB.y - s * Math.cos(turn) * CR, BB.z - s * Math.sin(turn) * CR); ped[i].position.copy(P[i]); }); },
    steer(a) { fork.rotation.y = a; }, bar(s, v) { return fork.localToWorld(v.set(s * (bx - 0.02), by + 0.035, z)); }, foot: P,
  }; api.roll(0); return api;
}

// ---------- Somebody on it ----------
// Sits them on the saddle and keeps their feet on the pedals, however the cranks are turned
const THIGH = 0.375, SHIN = 0.45;
export function sitOn(p, bike, o = {}) {
  const h = p.o.h || 1, kind = bike.kind, y = bike.saddle.y + 0.075 * h - 0.84 * h, z = bike.saddle.z + 0.02, was = p.after, L = V3(), R = V3(); p.pose('bike'); p.flat.position.set(0, y, z); const reach = o.reach === false ? null : { L, R };
  const leg = (s, f) => { const T = THIGH * h, N = SHIN * h, dy = f.y + 0.03 - (y + 0.84 * h), dz = f.z - 0.05 - z, d = clamp(Math.hypot(dy, dz), 0.12, T + N - 0.004), a = Math.atan2(dz, -dy), k = Math.acos(clamp((T * T + d * d - N * N) / (2 * T * d), -1, 1)), m = Math.acos(clamp((T * T + N * N - d * d) / (2 * T * N), -1, 1)), q = p.bone(s > 0 ? 'legL' : 'legR').rotation, w = p.bone(s > 0 ? 'shinL' : 'shinR').rotation; q.set(-(a + k), 0, s * 0.03); w.set(Math.PI - m, 0, 0); };
  p.after = () => { was?.call(p); leg(1, bike.foot[0]); leg(-1, bike.foot[1]); }; if (reach) p.reach = reach;
  const lean = kind === 'racer' ? 0.72 : kind === 'fat' ? 0.1 : 0.12;
  return { reach, tick() { if (reach) { bike.bar(1, L); bike.bar(-1, R); } p.nudge('spine', lean); p.nudge('head', -lean * 0.75); }, off() { p.after = was; p.reach = null; p.flat.position.set(0, 0, 0); p.flat.rotation.set(0, 0, 0); if (p.poseName === 'bike') p.pose(null); } };
}
const HELMETS = new Map();
export function helmet(c) { let m = HELMETS.get(c); if (!m) { m = merge([xf(loft([{ y: 0, x: 0.17, z: 0.2 }, { y: 0.08, x: 0.165, z: 0.195 }, { y: 0.16, x: 0.1, z: 0.13 }], c, OCT, 0.05), 0, 1.66, -0.01), ...both((s) => [xf(box(0.022, 0.03, 0.26, BLK), s * 0.06, 1.8, -0.02, 0, 0.06), xf(box(0.01, 0.2, 0.02, BLK), s * 0.152, 1.56, 0.02)])]); m.translate(0, -1.69, 0); HELMETS.set(c, m); } const q = new THREE.Mesh(m, MAT); q.castShadow = true; return q; }
