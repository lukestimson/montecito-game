// Low-poly cars with exaggerated stance. Forward is +z after assembly.
import * as THREE from 'three';
import { box, cyl, xf, mesh, merge, loft, HEX, MAT, MAT_SHINY, MAT_GLOW, ico } from './geo.js';
import { EXOTICS } from './exotics.js';
import { GARAGE } from './garage.js';

const wheel = (r, w, rim) => merge([xf(cyl(r, r, w, 10, '#1b1c1f', 0.08), 0, 0, 0, 0, Math.PI / 2), xf(cyl(r * 0.62, r * 0.62, w + 0.02, 5, rim, 0.1), 0, 0, 0, 0, Math.PI / 2), xf(cyl(r * 0.2, r * 0.2, w + 0.06, 6, '#2a2c30', 0), 0, 0, 0, 0, Math.PI / 2)]);

const SPEC = { ...EXOTICS, ...GARAGE };
// Leave out the half of a wheel that faces the axle: nobody ever sees it
const outer = (g, side) => { const P = g.attributes.position.array, keep = []; for (let t = 0; t < P.length; t += 9) if (Math.max(P[t + 2] * side, P[t + 5] * side, P[t + 8] * side) > 0) keep.push(t); for (const k of ['position', 'normal', 'color']) { const A = g.attributes[k].array, o = new Float32Array(keep.length * 9); keep.forEach((t, i) => o.set(A.subarray(t, t + 9), i * 9)); g.setAttribute(k, new THREE.BufferAttribute(o, 3)); } return g; };
export const addCar = (name, spec) => { SPEC[name] = spec; };
export function makeCar(type, color, o = {}) {
  const S = SPEC[type], k = o.s || 1; const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const parts = S.body(color, o.color2); const R = (q) => xf(q, 0, 0, 0, -Math.PI / 2);
  const spin = [];
  const wheels = S.wx.map((x) => merge([1, -1].map((z) => xf(S.wheel ? outer(S.wheel(S.r), z) : wheel(S.r, 0.32, S.rim), 0, 0, z * (S.hw - (S.wheel ? 0.1 : 0.08))))));
  if (o.parked) S.wx.forEach((x, i) => parts.push(xf(wheels[i], x, S.r, 0)));
  else S.wx.forEach((x, i) => { const w = new THREE.Group(); w.add(mesh(R(wheels[i]), MAT)); w.position.set(0, S.r, x); inner.add(w); spin.push(w); });
  const tags = []; let n = 0; parts.forEach((q, i) => { const c = q.attributes.position.count, t = i ? q.userData : { part: 'hull' }; if (t.part) tags.push({ ...t, start: n, count: c }); n += c; }); const body = mesh(parts.map(R), MAT_SHINY); inner.add(body); // which triangles are which, for wheelman.js
  const L = []; S.lights.forEach(([x, y, z, r], i) => { for (const s of [1, -1]) L.push(R(xf(i ? box(0.07, r * 1.6, 0.36, '#ff3b2e', 0) : cyl(r, r, 0.12, 7, '#fff2c4', 0), x, y, z * s, 0, 0, i ? 0 : Math.PI / 2))); });
  if (S.bar) L.push(R(xf(box(0.06, 0.05, 1.86, '#ffffff', 0), 2.9, 1.06, 0)), R(xf(box(0.06, 0.05, 1.96, '#ff3b2e', 0), -2.9, 1.38, 0)));
  if (S.glow) L.push(...S.glow().map(R)); inner.add(mesh(L, MAT_GLOW, false, false)); S.dress?.(inner);
  g.scale.setScalar(k);
  const car = { group: g, inner, spin, r: S.r, type, color, open: S.open, body, tags, spec: S, turn: R, tyre: () => R(S.wheel ? S.wheel(S.r) : wheel(S.r, 0.32, S.rim)), half: (S.half || 2.4) * k, hw: S.hw * k, roll(d) { for (const w of spin) w.rotation.x += d / (S.r * k); } }; g.userData.car = car; return car;
}

// Oversized Halloween lawn skeleton, standing in a truck bed and waving at everybody
export function makeSkeleton() {
  const c = '#f1ead6', k = '#2a2320', g = new THREE.Group(), b = [];
  for (const s of [1, -1]) { b.push(xf(loft([{ y: 0, x: 0.05, z: 0.05 }, { y: 0.06, x: 0.035, z: 0.035 }, { y: 0.48, x: 0.05, z: 0.05 }], c, HEX), s * 0.15, 0.04, 0), xf(loft([{ y: 0, x: 0.055, z: 0.055 }, { y: 0.07, x: 0.036, z: 0.036 }, { y: 0.52, x: 0.055, z: 0.055 }], c, HEX), s * 0.15, 0.54, 0), xf(box(0.12, 0.06, 0.28, c), s * 0.15, 0.03, 0.08)); }
  b.push(xf(loft([{ y: 0, x: 0.1, z: 0.07 }, { y: 0.16, x: 0.23, z: 0.12 }], c, HEX), 0, 1.02, 0)); for (let i = 0; i < 7; i++) b.push(xf(box(0.085, 0.085, 0.085, c, 0.12), 0, 1.24 + i * 0.105, -0.05));
  for (let i = 0; i < 5; i++) { const w = [0.22, 0.27, 0.3, 0.29, 0.23][i], y = 1.44 + i * 0.105; b.push(xf(box(w * 2, 0.04, 0.045, c), 0, y, 0.12)); for (const s of [1, -1]) b.push(xf(box(0.045, 0.04, 0.22, c), s * w, y, 0.02)); } b.push(xf(box(0.07, 0.48, 0.04, c), 0, 1.66, 0.14), xf(box(0.7, 0.05, 0.06, c), 0, 1.95, 0));
  g.add(mesh(b));
  const skull = new THREE.Group(); skull.add(mesh([xf(loft([{ y: 0, x: 0.1, z: 0.1, oz: 0.05 }, { y: 0.1, x: 0.13, z: 0.13, oz: 0.03 }, { y: 0.17, x: 0.2, z: 0.19 }, { y: 0.34, x: 0.21, z: 0.21 }, { y: 0.44, x: 0.12, z: 0.13 }], c, HEX), 0, 0, 0), ...[1, -1].map((s) => xf(ico(0.062, 0, k, 0), s * 0.085, 0.24, 0.17)), xf(ico(0.03, 0, k, 0), 0, 0.165, 0.175), xf(box(0.17, 0.05, 0.03, k, 0), 0, 0.075, 0.155), ...[-0.055, -0.018, 0.018, 0.055].map((x) => xf(box(0.026, 0.044, 0.035, c, 0), x, 0.075, 0.162))])); skull.position.y = 2.04; g.add(skull);
  const arm = (s) => { const a = new THREE.Group(), f = new THREE.Group(); a.add(mesh([xf(loft([{ y: -0.48, x: 0.045, z: 0.045 }, { y: -0.42, x: 0.03, z: 0.03 }, { y: 0, x: 0.05, z: 0.05 }], c, HEX), 0, 0, 0)])); f.add(mesh([xf(loft([{ y: -0.44, x: 0.035, z: 0.035 }, { y: 0, x: 0.045, z: 0.045 }], c, HEX), 0, 0, 0), ...[-0.05, 0, 0.05].map((x) => xf(box(0.026, 0.19, 0.03, c), x, -0.53, 0, 0, 0, x * 3))])); f.position.y = -0.48; a.add(f); a.position.set(s * 0.36, 1.94, 0); g.add(a); return [a, f]; };
  const [aL, fL] = arm(1), [aR, fR] = arm(-1); let t = Math.random() * 9;
  return { group: g, update(dt) { t += dt; aL.rotation.z = 2.5; fL.rotation.z = 0.25 + Math.sin(t * 8) * 0.55; aR.rotation.z = -0.5 + Math.sin(t * 3) * 0.12; fR.rotation.x = -0.9; skull.rotation.set(Math.sin(t * 5) * 0.09, Math.sin(t * 1.4) * 0.7, Math.sin(t * 3.1) * 0.16); g.rotation.z = Math.sin(t * 2.6) * 0.06; } };
}

export function makeGolfCart() {
  const g = new THREE.Group(), l = [xf(box(1.3, 0.35, 2.5, '#e0457b'), 0, 0.55, 0), xf(box(1.3, 0.5, 0.5, '#e0457b'), 0, 0.85, 1.05, 0, -0.2), xf(box(1.2, 0.2, 0.6, '#fff'), 0, 0.85, -0.1), xf(box(1.2, 0.5, 0.14, '#fff'), 0, 1.15, -0.42), xf(box(1.45, 0.08, 2.3, '#f2c14e'), 0, 2.2, 0)];
  for (const x of [0.62, -0.62]) for (const z of [0.95, -1]) l.push(xf(box(0.06, 1.4, 0.06, '#fff'), x, 1.5, z), xf(wheel(0.32, 0.24, '#f2c14e'), x, 0.32, z * 0.85, Math.PI / 2));
  g.add(mesh(l, MAT_SHINY)); return g;
}
