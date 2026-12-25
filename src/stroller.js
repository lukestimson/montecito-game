// The side-by-side strollers: aluminium frame, swivel wheels, folding hoods, a full basket and a coffee. Faces +z, handle at the back.
import * as THREE from 'three';
import { box, cyl, ico, xf, loft, blob, mesh, merge, paint, pick, rr, HEX, OCT, lerp } from './geo.js';
import { strut } from './exotics.js';

const AL = '#c9ced2', INK = '#26282b', TAN = '#a5683f';
const wheel = (r, w) => { const l = [xf(cyl(r, r, w, 14, '#1d1e21', 0.05), 0, 0, 0, 0, 0, Math.PI / 2)]; for (const s of [1, -1]) { l.push(xf(cyl(r * 0.76, r * 0.76, 0.006, 14, '#8e959b', 0.04), s * (w / 2 + 0.001), 0, 0, 0, 0, Math.PI / 2), xf(cyl(r * 0.66, r * 0.66, 0.006, 14, '#34373b', 0.04), s * (w / 2 + 0.004), 0, 0, 0, 0, Math.PI / 2)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; l.push(xf(box(0.012, r * 0.14, r * 0.66, AL), s * (w / 2 + 0.008), Math.sin(a) * r * 0.36, Math.cos(a) * r * 0.36, 0, -a)); } l.push(xf(cyl(r * 0.2, r * 0.2, 0.02, 8, AL), s * (w / 2 + 0.01), 0, 0, 0, 0, Math.PI / 2)); } return merge(l); };
// A folding hood: ribs fanned out from the hinge, fabric between them, darker inside
function hood(w, c) {
  const l = [], A = [-0.62, -0.2, 0.22, 0.62, 0.98], U = 7, P = (a, i) => { const u = i / (U - 1) * Math.PI, k = Math.pow(Math.sin(u), 0.5), r = 0.4 * k; return [Math.cos(u) * w / 2, Math.cos(a) * r, Math.sin(a) * r]; };
  const quad = (a, b, i, col, inner) => { const p = [P(a, i), P(a, i + 1), P(b, i + 1), P(b, i)].map((q) => inner ? q.map((n, k) => (k ? n * 0.97 : n * 0.98)) : q), t = inner ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(t.flatMap((j) => p[j])), 3)); g.computeVertexNormals(); return paint(g, col, 0.04); };
  for (let k = 0; k < A.length - 1; k++) for (let i = 0; i < U - 1; i++) l.push(quad(A[k], A[k + 1], i, k === 1 && i > 1 && i < 4 ? '#3c4248' : c, false), quad(A[k], A[k + 1], i, '#4a4d52', true));
  for (const a of [A[0], A[2], A[4]]) for (let i = 0; i < U - 1; i++) l.push(strut(P(a, i), P(a, i + 1), 0.016, a === A[4] ? '#f4f1ea' : INK)); return l;
}
function child(i) {
  const skin = pick(['#f1c9a5', '#e8b48c', '#b9805a', '#f4cfae']), hc = pick(['#e6c77f', '#8a5a34', '#4a3228', '#a8502e']), top = pick(['#f4f1ea', '#f2c14e', '#a9cbe0', '#e8a0a8', '#a9c3b0']), g = new THREE.Group(), l = [], nap = i % 3 === 1;
  g.userData.nap = nap; l.push(xf(loft([{ y: -0.1, x: 0.062, z: 0.07 }, { y: -0.03, x: 0.108, z: 0.105 }, { y: 0.05, x: 0.112, z: 0.11 }, { y: 0.13, x: 0.07, z: 0.075 }], skin, OCT, 0.04), 0, 0, 0), xf(blob(0.112, hc, 0.12, 0), 0, 0.075, -0.035, 0, 0, 0, [1, 0.72, 0.95]), ...[1, -1].flatMap((s) => [xf(ico(0.026, 0, '#f0a898', 0.02), s * 0.066, -0.03, 0.085), xf(box(0.022, nap ? 0.007 : 0.028, 0.012, '#26201d', 0), s * 0.042, 0.012, 0.104), xf(ico(0.024, 0, skin, 0.03), s * 0.112, 0, 0)]), xf(ico(0.013, 0, skin, 0.02), 0, -0.014, 0.113));
  if (i % 3 === 0) l.push(xf(cyl(0.026, 0.026, 0.014, 8, '#7fb8d6'), 0, -0.048, 0.112, 0, Math.PI / 2), xf(ico(0.013, 0, '#f4f4f0', 0), 0, -0.048, 0.125)); else l.push(xf(box(0.04, 0.009, 0.01, '#a8534a', 0), 0, -0.05, 0.102)); // pacifier, or a little smile
  if (i % 3 === 2) l.push(xf(loft([{ y: 0, x: 0.122, z: 0.122 }, { y: 0.07, x: 0.1, z: 0.1 }, { y: 0.1, x: 0.03, z: 0.03 }], '#f4f1ea', OCT, 0.04), 0, 0.055, -0.01), xf(cyl(0.165, 0.17, 0.012, 10, '#f4f1ea', 0.04), 0, 0.055, 0.012, 0, 0.08));
  g.add(mesh(l)); g.userData.top = top; g.userData.skin = skin; return g;
}
export function makeStroller(n, c) {
  const W = 0.56, w = n * W, g = new THREE.Group(), l = [], heads = [], x0 = (i) => (i - (n - 1) / 2) * W, S = (a, b, t, col) => l.push(strut(a, b, t, col));
  // Frame
  for (const x of [w / 2 + 0.01, -w / 2 - 0.01]) { S([x, 1.04, -0.68], [x, 0.6, -0.16], 0.034, AL); S([x, 0.6, -0.16], [x, 0.24, 0.5], 0.034, AL); S([x, 0.62, -0.14], [x, 0.17, -0.42], 0.034, AL); S([x, 0.36, 0.28], [x, 0.24, -0.34], 0.022, INK); l.push(xf(cyl(0.05, 0.05, 0.05, 10, INK), x, 0.61, -0.15, 0, 0, Math.PI / 2), xf(cyl(0.026, 0.026, 0.056, 8, AL), x, 0.61, -0.15, 0, 0, Math.PI / 2), xf(box(0.04, 0.07, 0.07, INK), x, 0.86, -0.47, 0, -0.7)); }
  S([-w / 2 - 0.02, 1.06, -0.7], [w / 2 + 0.02, 1.06, -0.7], 0.044, TAN); for (let i = 0; i <= n * 3; i++) l.push(xf(box(0.008, 0.05, 0.05, '#7d4c2c'), lerp(-w / 2 + 0.06, w / 2 - 0.06, i / (n * 3)), 1.06, -0.7)); S([-w / 2, 0.26, 0.44], [w / 2, 0.26, 0.44], 0.028, AL); S([-w / 2, 0.17, -0.42], [w / 2, 0.17, -0.42], 0.028, AL); l.push(xf(box(w * 0.5, 0.025, 0.05, '#c23b32'), 0, 0.2, -0.47)); // foot brake
  // Basket, with the shopping in it
  const bx = [[0.02, 0.1, 0.34], [0.02, 0.1, -0.36]]; l.push(xf(box(w - 0.08, 0.015, 0.7, INK), 0, 0.24, 0), ...bx.map(([t, h, z]) => xf(box(w - 0.08, h, t, '#33363b'), 0, 0.29, z)), ...[1, -1].map((s) => xf(box(0.02, 0.1, 0.7, '#33363b'), s * (w / 2 - 0.04), 0.29, 0)));
  l.push(xf(box(0.2, 0.17, 0.15, '#d9b98a', 0.05), -w * 0.3, 0.34, -0.05, 0.2), xf(ico(0.055, 0, '#6d9a4c', 0.12), -w * 0.3, 0.45, -0.05), xf(box(0.24, 0.12, 0.2, '#7fb0b8', 0.05), w * 0.06, 0.32, 0.08, -0.15), xf(ico(0.075, 0, '#e8b23c', 0.05), w * 0.32, 0.33, 0.02), xf(cyl(0.035, 0.035, 0.2, 7, '#f4f1ea'), w * 0.2, 0.32, -0.18, 0, 0, 1.4));
  // Coffee, and the bag that goes everywhere
  l.push(xf(cyl(0.05, 0.045, 0.03, 9, INK), w / 2 - 0.1, 0.98, -0.62), xf(cyl(0.042, 0.032, 0.13, 9, '#f4f1ea'), w / 2 - 0.1, 1.03, -0.62), xf(cyl(0.041, 0.037, 0.05, 9, '#8a5a34'), w / 2 - 0.1, 1.02, -0.62, 0, 0, 0, [1.03, 1, 1.03]), xf(cyl(0.045, 0.045, 0.018, 9, INK), w / 2 - 0.1, 1.1, -0.62));
  { const x = -w / 2 + 0.24; l.push(xf(loft([{ y: 0, x: 0.17, z: 0.06 }, { y: 0.03, x: 0.18, z: 0.075 }, { y: 0.24, x: 0.165, z: 0.05 }], '#cbb894', HEX, 0.05), x, 0.7, -0.75), xf(box(0.09, 0.07, 0.015, '#8a5a34'), x, 0.8, -0.82)); for (const s of [1, -1]) S([x + s * 0.09, 0.93, -0.75], [x + s * 0.05, 1.07, -0.71], 0.014, '#8a5a34'); }
  for (let i = 0; i < n; i++) {
    const x = x0(i), kid = child(i + n), { top, skin } = kid.userData, liner = '#e9e4d8', sw = W * 0.43, at = (a, b, t, col) => S([x + a[0], a[1], a[2]], [x + b[0], b[1], b[2]], t, col);
    // Seat: padded shell leaning back, wings at the sides, a footrest
    l.push(xf(box(sw * 2, 0.06, 0.36, c, 0.05), x, 0.56, 0.06, 0, -0.1), xf(box(sw * 1.8, 0.05, 0.33, liner, 0.04), x, 0.6, 0.06, 0, -0.1), xf(box(sw * 2, 0.56, 0.06, c, 0.05), x, 0.83, -0.24, 0, -0.42), xf(box(sw * 1.76, 0.5, 0.05, liner, 0.04), x, 0.84, -0.2, 0, -0.42), ...[1, -1].flatMap((s) => [xf(box(0.03, 0.3, 0.17, c, 0.05), x + s * sw, 0.82, -0.15, 0, -0.42), xf(box(0.03, 0.12, 0.34, c, 0.05), x + s * sw, 0.63, 0.06, 0, -0.1)]), xf(box(sw * 1.7, 0.26, 0.035, c, 0.05), x, 0.44, 0.29, 0, -0.25), xf(box(sw * 1.7, 0.03, 0.13, INK), x, 0.31, 0.36, 0, 0.1));
    // Bumper bar
    at([-sw - 0.01, 0.72, 0.06], [-sw + 0.03, 0.76, 0.32], 0.024, TAN); at([sw + 0.01, 0.72, 0.06], [sw - 0.03, 0.76, 0.32], 0.024, TAN); at([-sw + 0.03, 0.76, 0.32], [sw - 0.03, 0.76, 0.32], 0.034, TAN);
    // The child: body, harness, arms, blanket or bare feet
    l.push(xf(loft([{ y: 0, x: 0.105, z: 0.085 }, { y: 0.15, x: 0.115, z: 0.09 }, { y: 0.27, x: 0.07, z: 0.06 }], top, OCT, 0.05), x, 0.63, -0.03, 0, -0.34), ...[1, -1].map((s) => xf(box(0.022, 0.24, 0.012, '#8b9096'), x + s * 0.05, 0.77, 0.03, 0, -0.34, s * 0.08)), xf(box(0.05, 0.04, 0.02, '#d9dde0'), x, 0.7, 0.075, 0, -0.34)); for (const s of [1, -1]) { at([s * 0.11, 0.83, -0.08], [s * 0.15, 0.73, 0.1], 0.058, top); at([s * 0.15, 0.73, 0.1], [s * 0.1, 0.765, 0.23], 0.046, skin); l.push(xf(ico(0.032, 0, skin, 0.03), x + s * 0.1, 0.775, 0.25)); }
    if (kid.userData.nap) l.push(xf(box(sw * 1.62, 0.055, 0.3, pick(['#a9cbe0', '#e8c9b0', '#c9d6b0']), 0.05), x, 0.67, 0.16, 0, 0.12), xf(box(sw * 1.62, 0.2, 0.035, '#dfe6ea', 0.05), x, 0.55, 0.325, 0, -0.12), xf(box(sw * 1.64, 0.03, 0.31, '#f4f1ea'), x, 0.675, 0.13, 0, 0.12)); else for (const s of [1, -1]) { at([s * 0.065, 0.64, 0.06], [s * 0.08, 0.62, 0.3], 0.076, '#5f7f9a'); at([s * 0.08, 0.62, 0.3], [s * 0.08, 0.46, 0.37], 0.06, '#5f7f9a'); l.push(xf(box(0.06, 0.05, 0.11, pick(['#f4f4f0', '#e07a5a']), 0.04), x + s * 0.08, 0.43, 0.41)); }
    // A teddy for the middle one, a rattle on the bar for the rest
    if (i === 1) l.push(xf(ico(0.055, 0, '#b98a5a', 0.06), x + 0.03, 0.79, 0.12), xf(ico(0.045, 0, '#b98a5a', 0.06), x + 0.03, 0.875, 0.13), ...[1, -1].map((s) => xf(ico(0.018, 0, '#8a5a34', 0.05), x + 0.03 + s * 0.035, 0.915, 0.13)), xf(ico(0.018, 0, '#e8d2b0', 0), x + 0.03, 0.865, 0.17)); else l.push(xf(ico(0.032, 0, '#f2c14e', 0.04), x - 0.09, 0.7, 0.33), xf(ico(0.026, 0, '#6fa8c9', 0.04), x - 0.03, 0.705, 0.335), xf(ico(0.028, 0, '#e07a5a', 0.04), x + 0.03, 0.7, 0.33));
    l.push(...hood(W * 0.94, c).map((q) => xf(q, x, 0.99, -0.2, 0, 0.16))); for (const s of [1, -1]) l.push(xf(cyl(0.034, 0.034, 0.03, 8, INK), x + s * W * 0.47, 0.99, -0.2, 0, 0, Math.PI / 2));
    kid.position.set(x, 1.0, -0.09); g.add(kid); heads.push({ k: kid, o: rr(0, 6), nap: kid.userData.nap });
  }
  g.add(mesh(l)); const back = new THREE.Group(), front = [], big = [], xs = n > 2 ? [-w / 2, -w / 6, w / 6, w / 2] : [-w / 2, 0, w / 2];
  for (const x of [-w / 2 - 0.05, w / 2 + 0.05]) big.push(xf(wheel(0.17, 0.05), x, 0, 0)); back.add(mesh(big)); back.position.set(0, 0.17, -0.42); g.add(back);
  for (const x of xs) { const f = new THREE.Group(), r = new THREE.Group(); r.add(mesh([xf(wheel(0.1, 0.028), 0.025, 0, 0), xf(wheel(0.1, 0.028), -0.025, 0, 0)])); r.position.set(0, 0.1, -0.05); f.add(r, mesh([xf(box(0.022, 0.13, 0.03, INK), 0, 0.17, -0.02, 0, 0.45), xf(cyl(0.024, 0.024, 0.06, 7, AL), 0, 0.23, 0)])); f.position.set(x, 0, 0.46); g.add(f); front.push({ f, r, o: rr(0, 6) }); }
  let t = 0;
  return { group: g, w, update(dt, v) { t += dt; back.rotation.x += v * dt / 0.17; for (const q of front) { q.r.rotation.x += v * dt / 0.1; q.f.rotation.y = Math.sin(t * 2.1 + q.o) * 0.12 + Math.sin(t * 9 + q.o) * 0.05; } for (const h of heads) { h.k.rotation.set(h.nap ? 0.22 + Math.sin(t * 1.3 + h.o) * 0.02 : Math.sin(t * 3.1 + h.o) * 0.05 - 0.05, h.nap ? 0.1 : Math.sin(t * 0.9 + h.o) * 0.45, h.nap ? 0.3 : Math.sin(t * 2.3 + h.o) * 0.06); h.k.position.y = 1.0 + Math.sin(t * 11 + h.o) * 0.004 * Math.min(1, v); } } };
}
