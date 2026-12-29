// The car you're in, opened up: glass you can see through, a cabin with seats and a dashboard, real wells for the front wheels to turn in,
// and you in the driver's seat with your hands on a wheel that turns. Every other car on the road stays a sealed shell, which is a lot less to draw.
// Same axes as cockpit.js: +x is the driver's left, +y up, +z ahead.
import * as THREE from 'three';
import { box, clamp, cyl, lerp, loft, mesh, merge, paint, xf, OCT, MAT, MAT_GLOW, MAT_SHINY } from './geo.js';
import { panel, strut } from './exotics.js';
import { inTrim } from './cockpit.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), INK = '#17181b', TILT = 0.42, RIM = 0.19, TALL = 1.13; // TALL: seat to the top of your hair, on somebody of average height
// No headroom in the last column means there's no roof: the convertibles, and the three low ones, which are Spiders with the panel off.
// The hole for the cabin: front, back and half its width; floor; top of the seat; where your hips go; and how much room there is over your head
const FIT = {
  benz: [0.86, -1.2, 0.74, 0.34, 0.45, -0.22, 1.36], gwagon: [0.76, -1.95, 0.78, 0.6, 0.86, -0.18, 1.98], x5m: [0.84, -1.5, 0.76, 0.46, 0.68, -0.2, 1.67], audi: [0.86, -1.55, 0.76, 0.46, 0.64, -0.2, 1.61], range: [0.86, -1.6, 0.78, 0.5, 0.7, -0.18, 1.69], m4: [0.76, -1.05, 0.73, 0.27, 0.38, -0.34, 1.29], maserati: [0.66, -1.1, 0.73, 0.27, 0.36, -0.42, 1.26], rolls: [0.84, -1.4, 0.78, 0.42, 0.64, -0.26, 1.6],
  corvette: [0.84, -0.8, 0.7, 0.24, 0.33, -0.36], f8: [0.9, -0.76, 0.6, 0.24, 0.32, -0.34], lambo: [0.96, -0.72, 0.6, 0.2, 0.27, -0.28], cybertruck: [1.2, -0.86, 0.84, 0.66, 0.92, -0.1, 1.86],
  targa: [0.62, -0.58, 0.68, 0.32, 0.52, -0.24], cabrio: [0.62, -0.58, 0.68, 0.32, 0.52, -0.24], pagoda: [0.6, -0.76, 0.68, 0.32, 0.5, -0.3], jaguar: [0.4, -0.82, 0.66, 0.32, 0.5, -0.4],
};

// Paint with holes in it. well: z, y, how big, how far in. tub and roof: opposite corners
function holed(base, H, only) {
  const m = base.clone(); m.side = only ? THREE.FrontSide : THREE.DoubleSide; m.shadowSide = THREE.BackSide; m.customProgramCacheKey = () => `holed${+!!only}`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { hWell: { value: H.well }, hT0: { value: H.tub.min }, hT1: { value: H.tub.max }, hR0: { value: H.roof.min }, hR1: { value: H.roof.max } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHole;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHole = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHole; uniform vec4 hWell; uniform vec3 hT0, hT1, hR0, hR1;\nbool within(vec3 a, vec3 b) { return all(greaterThan(vHole, a)) && all(lessThan(vHole, b)); }')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${only ? 'if (!within(hR0, hR1)) discard;' : 'if ((abs(vHole.x) > hWell.w && distance(vHole.zy, hWell.xy) < hWell.z) || within(hT0, hT1) || within(hR0, hR1)) discard;'}`);
  }; return m;
}
let GLASS = null; const glass = () => (GLASS ||= Object.assign(MAT_SHINY.clone(), { transparent: true, opacity: 0.26, depthWrite: false }));
const pickOut = (geo, ranges, color) => { // copies some of the triangles out into a geometry of their own
  const n = ranges.reduce((a, r) => a + r[1], 0), g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const A = geo.attributes[k].array, o = new Float32Array(n * 3); let i = 0; for (const [s, c] of ranges) { o.set(A.subarray(s * 3, (s + c) * 3), i); i += c * 3; } g.setAttribute(k, new THREE.BufferAttribute(o, 3)); } if (color) paint(g, color, 0.03); return g;
};

export function openUp(car) {
  const F = FIT[car.type], B = car.body; if (car.room || !F || !B) return car.room || null;
  const [z1, z0, W, floor, seat, hip, head] = F, S = inTrim(car), geo = B.geometry, P = geo.attributes.position.array, open = !!car.open, room = { seat, hip, side: car.type === 'jaguar' ? -1 : 1 };
  const parts = (...names) => car.tags.filter((t) => names.includes(t.part)).map((t) => [t.start, t.count]), wells = car.tags.filter((t) => t.part === 'well' && t.z > 0), gone = new Set(car.tags.filter((t) => ['glass', 'in', 'cab'].includes(t.part) || (t.part === 'well' && t.z > 0)));
  // ---------- The holes ----------
  const R = wells[0] ? wells[0].R - 0.012 : car.r * 1.12, hub = car.spec.wx[0], roofs = parts('roof'), top = new THREE.Box3(); for (const [s, c] of roofs) for (let i = s; i < s + c; i++) top.expandByPoint(V3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]));
  const off = roofs.length > 0 && !head, sky = off ? new THREE.Box3(V3(top.min.x - 0.01, top.min.y - 0.02, top.min.z + 0.08), V3(top.max.x + 0.01, 9, top.max.z - 0.06)) : roofs.length ? new THREE.Box3(V3(top.min.x + 0.1, top.min.y - 0.02, top.min.z + 0.05), V3(top.max.x - 0.08, 9, top.max.z - (top.max.z - top.min.z < 1.3 ? 0.07 : 0.13))) : new THREE.Box3(V3(9, 9, 9), V3(9, 9, 9));
  // How high the bodywork is at a point: the first part of every car is its hull
  const hull = car.tags.find((t) => t.part === 'hull'), skin = (x, z) => { let y = -1; for (let t = hull.start * 3; t < (hull.start + hull.count) * 3; t += 9) { const ax = P[t], az = P[t + 2], bx = P[t + 3], bz = P[t + 5], cx = P[t + 6], cz = P[t + 8], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-9) continue; const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; y = Math.max(y, u * P[t + 1] + v * P[t + 4] + (1 - u - v) * P[t + 7]); } return y; };
  const rim = []; { const c = [[W, z1], [-W, z1], [-W, z0], [W, z0]]; for (let i = 0; i < 4; i++) { const [a, b] = c[i], [d, e] = c[(i + 1) % 4], n = i % 2 ? 7 : 5; for (let k = 0; k < n; k++) { const x = lerp(a, d, k / n), z = lerp(b, e, k / n); rim.push([x, skin(x, z), z]); } } } const belt = Math.max(...rim.map((q) => q[1])), H = { well: new THREE.Vector4(hub, car.r, R, car.hw - 0.52), tub: new THREE.Box3(V3(-W, floor, z0), V3(W, belt + 0.09, z1)), roof: sky };
  const inside = (p) => (Math.abs(p.x) > H.well.w && Math.hypot(p.z - hub, p.y - car.r) < R) || H.tub.containsPoint(p) || H.roof.containsPoint(p); room.hole = (h) => h.object === B && inside(B.worldToLocal(h.point.clone()));
  // ---------- What's left of the body, and the glass ----------
  const keep = [], end = geo.attributes.position.count; let at = 0; for (const t of [...gone].sort((a, b) => a.start - b.start)) { if (t.start > at) keep.push([at, t.start - at]); at = t.start + t.count; } if (at < end) keep.push([at, end - at]);
  const fresh = car.spec.swap ? car.spec.swap(car.color).map(car.turn) : [], caps = []; {
    // The front tyres stand taller than a low hood, so those fenders get a painted top over the well. Under a higher hood it's out of sight
    const wi = car.hw - 0.52, Q = R + 0.02, c = typeof car.color === 'string' || typeof car.color === 'number' ? car.color : '#c9ced2', arc = Array.from({ length: 13 }, (_, i) => { const a = 0.3 + i / 12 * (Math.PI - 0.6); return [car.r + Math.sin(a) * Q, hub + Math.cos(a) * Q]; });
    for (const s of [1, -1]) if (car.type !== 'cybertruck' && car.type !== 'gwagon') { const a = s * (wi - 0.014), b = s * (car.hw - 0.07); for (let i = 0; i < 12; i++) { const [y, z] = arc[i], [v, w] = arc[i + 1]; caps.push(panel([[b, y, z], [b, v, w], [a, v, w], [a, y, z]], c, 0.03)); } caps.push(panel(arc.map(([y, z]) => [a, y, z]), c, 0.03)); }
  }
  const body = [pickOut(geo, keep), ...caps, ...fresh.filter((q) => q.userData.part !== 'glass')], panes = [pickOut(geo, parts('glass')), ...fresh.filter((q) => q.userData.part === 'glass')];
  const pane = mesh(panes, off ? holed(glass(), { well: new THREE.Vector4(0, 0, 0, 99), tub: new THREE.Box3(V3(-9, belt + 0.02, sky.min.z), V3(9, 9, sky.max.z)), roof: new THREE.Box3(V3(9, 9, 9), V3(9, 9, 9)) }) : glass(), false, false); pane.renderOrder = 2; if (roofs.length && !off) { const m = new THREE.Mesh(pickOut(geo, roofs, '#1b252d'), holed(Object.assign(glass().clone(), { opacity: 0.1 }), H, true)); m.renderOrder = 2; car.inner.add(m); }
  B.geometry = body.length > 1 ? merge(body) : body[0]; geo.dispose(); B.material = holed(MAT_SHINY, H); car.inner.add(pane);
  // ---------- Wheel wells ----------
  const L = [], G = [], dark = '#121316', wi = car.hw - 0.52, lowY = P.reduce((y, v, i) => (i % 3 === 1 && i >= hull.start * 3 && i < (hull.start + hull.count) * 3 ? Math.min(y, v) : y), 9) + 0.05; for (const s of [1, -1]) {
    const arc = Array.from({ length: 13 }, (_, i) => { const a = -0.34 + i / 12 * (Math.PI + 0.68), y = car.r + Math.sin(a) * (R + 0.004); return [Math.max(lowY, y), hub + Math.cos(a) * (R + 0.004)]; }), wo = (y) => car.hw - (y < car.r + 0.05 ? 0.24 : 0.07);
    for (let i = 0; i < 12; i++) { const [a, b] = arc[i], [c, d] = arc[i + 1]; L.push(panel([[s * wo(a), a, b], [s * wo(c), c, d], [s * wi, c, d], [s * wi, a, b]], dark, 0.05)); } L.push(panel([[s * wi, lowY, hub - R], ...arc.slice().reverse().map(([y, z]) => [s * wi, y, z]), [s * wi, lowY, hub + R]], dark, 0.04));
  }
  // ---------- The cabin ----------
  for (let i = 0; i < rim.length; i++) { const [a, b, c] = rim[i], [d, e, f] = rim[(i + 1) % rim.length], front = c === z1 && f === z1; L.push(panel([[a, b, c], [d, e, f], [d, floor + 0.01, f], [a, floor + 0.01, c]], front ? S.dash : S.hide, 0.05), strut([a, b, c], [d, e, f], 0.036, S.dash)); }
  L.push(panel([[W, floor + 0.01, z1], [-W, floor + 0.01, z1], [-W, floor + 0.01, z0], [W, floor + 0.01, z0]], '#55524e', 0.05));
  const k = head ? clamp((head - seat) / TALL, 0.7, 1) : 0.96, ex = room.side * Math.min(0.37, W * 0.5), wide = Math.min(0.24, W * 0.31), sit = (x, z, y, h) => [xf(box(wide * 2, 0.13, 0.5 * k, S.hide, 0.05), x, y - 0.065, z + 0.1 * k), xf(loft([{ y: 0, x: wide, z: 0.07 }, { y: h * 0.7, x: wide * 1.03, z: 0.065 }, { y: h, x: wide * 0.8, z: 0.045 }], S.hide, OCT, 0.05), x, y - 0.02, z - 0.2 * k, 0, -0.14), xf(box(wide * 1.7, y - 0.13 - floor, 0.4 * k, S.dash), x, (y - 0.13 + floor) / 2, z + 0.08)]; room.k = k; room.x = ex;
  for (const s of [1, -1]) L.push(...sit(s * ex, hip, seat, 0.52 * k)); if (z0 < -1.02) { const z = z0 + 0.34, y = seat + 0.02; L.push(xf(box(W * 1.92, 0.14, 0.46, S.hide, 0.05), 0, y - 0.07, z + 0.08), xf(box(W * 1.92, Math.max(0.2, belt - y), 0.12, S.hide, 0.05), 0, (belt + y) / 2 - 0.02, z - 0.2, 0, -0.12)); }
  const wy = seat + 0.4 * k, wz = hip + 0.43 * k, dz = Math.min(z1 - 0.1, wz + 0.42), dy = belt - 0.03; // the dashboard hangs off the front of the hole, back to just past the steering wheel
  L.push(panel([[W, dy, z1], [-W, dy, z1], [-W, dy - 0.01, dz - 0.16], [W, dy - 0.01, dz - 0.16]], S.dash, 0.05), panel([[W, dy - 0.01, dz - 0.16], [-W, dy - 0.01, dz - 0.16], [-W, dy - 0.24, dz - 0.1], [W, dy - 0.24, dz - 0.1]], S.dash, 0.05), xf(box(W * 1.96, 0.026, 0.014, S.trim, S.wood ? 0.14 : 0.04), 0, dy - 0.1, dz - 0.146), xf(box(0.34 * k, 0.07, 0.14, S.dash), ex, dy + 0.01, dz - 0.12), xf(box(0.16, Math.max(0.05, seat - floor), z1 - z0 - 0.7, S.dash), 0, (seat + floor) / 2, (z1 + z0) / 2 + 0.2), strut([ex, wy, wz + 0.02], [ex, dy - 0.12, dz - 0.08], 0.05, S.dash));
  G.push(xf(box(0.24, 0.13, 0.012, '#2f5a74', 0.05), 0, dy - 0.03, dz - 0.18, 0, -0.1), xf(box(0.2, 0.03, 0.014, '#ff8a2a', 0), 0, dy - 0.03, dz - 0.181, 0, -0.1), ...[1, -1].map((s) => xf(cyl(0.036, 0.036, 0.01, 12, '#ffb45a', 0), ex + s * 0.055, dy - 0.045, dz - 0.176, 0, Math.PI / 2)));
  // ---------- The steering wheel ----------
  const col = new THREE.Group(), rotor = new THREE.Group(), hold = new THREE.Group(), r = RIM * k, w = []; col.position.set(ex, wy, wz); col.rotation.x = TILT; col.add(rotor, hold);
  if (S.yoke) for (const s of [1, -1]) w.push(strut([s * r * 0.93, 0.1, 0], [s * r, -0.07, 0], 0.036, S.rim), strut([s * r, -0.07, 0], [s * 0.1, -0.12, 0], 0.032, S.rim), strut([-0.1, -0.12, 0], [0.1, -0.12, 0], 0.032, S.rim)); else w.push(paint(new THREE.TorusGeometry(r, S.thin ? 0.014 : 0.019, 6, 18), S.rim, 0.06), xf(box(0.036, 0.046, 0.046, S.thin ? S.dash : S.trim, 0), 0, r, 0));
  for (const [x, y] of [[1, 0.02], [-1, 0.02], [0, -1]]) w.push(strut([x * 0.03, y * 0.03, 0.012], [x * r * 0.97, y * r * 0.97, 0], S.thin ? 0.02 : 0.034, S.thin ? '#c9ced2' : S.trim)); w.push(xf(cyl(0.05, 0.058, 0.035, 8, S.dash), 0, 0, 0.004, 0, -Math.PI / 2)); rotor.add(mesh(w, MAT, false, false));
  const M = mesh(L, MAT, false, true); M.userData.room = true; car.inner.add(M, mesh(G, MAT_GLOW, false, false), col); Object.assign(room, { rotor, hold, r, L: V3(), R: V3() }); return (car.room = room);
}

const I = V3(), TEN = 0.42;
// Puts you behind the wheel of an opened-up car, and keeps you there
export function takeSeat(g, car) {
  const room = openUp(car), p = g.player; if (!room) return null; const K = car.group.scale.x, h = p.o.h || 1, s = room.k / h, held = Object.values(g.hands || {}); let nod = 0, sway = 0;
  p.reach = null; p.group.userData.still = true; p.pose('steer', true);
  return {
    // st: which way and how far the front wheels are turned, 1 is all the way. push and lean: what the car's doing to anybody in it
    tick(dt, { st, push, lean }) {
      const turn = st * 2.1; room.rotor.rotation.z = turn; room.hold.rotation.z = Math.tanh(turn / 0.95) * 0.95; const n = car.inner, f = p.flat;
      I.set(room.x, room.seat - 0.388 * h * s, room.hip).applyQuaternion(n.quaternion).add(n.position).multiplyScalar(K); f.position.copy(I); f.position.y += car.group.position.y - p.pos.y; f.quaternion.copy(n.quaternion); f.scale.setScalar(s * K); if (p.poseName !== 'steer') p.pose('steer');
      p.group.updateWorldMatrix(true, false); room.hold.updateWorldMatrix(true, false); for (const [q, e] of [['L', 1], ['R', -1]]) room.hold.localToWorld(room[q].set(e * room.r * Math.cos(TEN), room.r * Math.sin(TEN), -0.02)); (p.reach ||= {}).L = room.L; p.reach.R = room.R; p.update(dt, 0);
      nod = lerp(nod, clamp(-push * 0.016, -0.1, 0.12), Math.min(1, dt * 8)); sway = lerp(sway, clamp(lean * 0.022, -0.16, 0.16), Math.min(1, dt * 8)); p.nudge('head', nod, -st * 0.55, sway); for (const b of held) b.visible = false;
    },
    off() { p.reach = null; p.group.userData.still = false; p.flat.position.set(0, 0, 0); p.flat.rotation.set(0, 0, 0); p.flat.scale.set(1, 1, 1); room.rotor.rotation.z = room.hold.rotation.z = 0; for (const b of held) b.visible = true; },
  };
}
