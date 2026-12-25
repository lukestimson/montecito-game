// The airliner: a whole one for the globe and the gate, and the close-up wing you see from your seat.
import * as THREE from 'three';
import { box, cyl, cone, ico, loft, xf, mesh, paint, textPlane, lerp, clamp, MAT, MAT_SHINY } from './geo.js';

const RING = Array.from({ length: 12 }, (_, i) => { const a = Math.PI / 2 - (i + 0.5) / 12 * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; }), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const along = (rings, c, sec = RING, v = 0.03) => xf(loft(rings, c, sec, v), 0, 0, 0, 0, Math.PI / 2); // a loft that runs nose to tail
// Aerofoil cut into the strips a real wing has: slat, box, spoilers, flap. [chord 0 to 1, height] over the top and back underneath
const FOIL = [[1, 0.002], [0.87, 0.021], [0.74, 0.04], [0.6, 0.057], [0.42, 0.07], [0.25, 0.07], [0.11, 0.054], [0.03, 0.03], [0, 0], [0.04, -0.024], [0.16, -0.038], [0.4, -0.04], [0.74, -0.016]];
// st: [{ f, u, o, c, t }] leading edge forward / up / outboard, chord, thickness. at(f, u, o) puts a point in the scene. tint(strip, station) picks a colour
export function wingSkin(st, at, tint, vary = 0.03) {
  const out = [], n = FOIL.length, pt = (s, i) => { const [c, y] = FOIL[i % n]; return at(s.f - c * s.c, s.u + y * s.c * (s.t || 1), s.o); };
  for (let k = 0; k < st.length - 1; k++) for (let i = 0; i < n; i++) { const a = pt(st[k], i), b = pt(st[k], i + 1), c = pt(st[k + 1], i + 1), d = pt(st[k + 1], i), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); out.push(paint(g, tint(i, k), vary)); }
  return out;
}

export function makeAirliner(T, o = {}) {
  const L = [], S = [], w = '#f6f4ee', accent = o.accent || '#ff6a1a', stripe = '#22314f', glass = '#1b2430', [f0, f1, f2] = T.flag, R = 2;
  const body = [[-20, 0.25, 1.35], [-17, 0.7, 1.05], [-13, 1.35, 0.55], [-8.5, 1.9, 0.08], [-6, R, 0], [11, R, 0], [14, 1.92, -0.03], [16.6, 1.6, -0.2], [18.6, 1.02, -0.45], [19.8, 0.36, -0.7]]; L.push(along(body.map(([y, r, up]) => ({ y, x: r, z: r, oz: -up })), w));
  L.push(xf(box(4.03, 0.16, 25, accent, 0.02), 0, -0.36, 1)); L.push(xf(loft([{ y: -4.6, x: 1.5, z: 0.5 }, { y: 0, x: 2.1, z: 0.9 }, { y: 4.6, x: 1.4, z: 0.5 }], '#d9dde0', RING), 0, -1.7, 1.6, 0, Math.PI / 2));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 26; i++) S.push(xf(box(0.06, 0.42, 0.3, glass, 0.1), s * 1.965, 0.42, -9 + i * 0.8 + (i > 12 ? 0.5 : 0))); for (const z of [14.2, -10.6, 2]) S.push(xf(box(0.05, z === 2 ? 0.9 : 1.5, 0.9, '#c9ced2', 0.03), s * (z < -9 ? 1.62 : 1.93), 0.1, z));
    for (const [z, x, r] of [[17.2, 1.12, 0.75], [17.75, 0.62, 0.38]]) S.push(xf(box(0.62, 0.52, 0.06, glass, 0.05), s * x, 0.52, z - 0.1, s * r, -0.55));
    // Wing, engine on its pylon, tailplane
    const st = [[4.6, -1.1, 1.6, 7.4], [1.6, -0.95, 5.6, 4.9], [-3.4, -0.5, 12.6, 3], [-6.6, 0, 17, 1.9], [-7.2, 0.5, 17.7, 1.5], [-7.9, 1.9, 18.2, 0.9]].map(([f, u, q, c]) => ({ f, u, o: q, c, t: 1.35 })); L.push(...wingSkin(st, (f, u, q) => (s > 0 ? [q, u, f] : [-q, u, f]), (i, k) => (k > 2 ? accent : i > 5 && i < 9 ? '#e9ecee' : i < 2 ? '#c3c9ce' : '#d3d8dc')).map((g) => (s < 0 ? turn(g) : g)));
    S.push(xf(along([{ y: -1.7, x: 0.72, z: 0.72 }, { y: 0.4, x: 1.12, z: 1.12 }, { y: 1.9, x: 1.05, z: 1.05 }], accent), s * 5.4, -2.05, 3.4), xf(along([{ y: 0, x: 1.0, z: 1.0 }, { y: 0.16, x: 0.96, z: 0.96 }], '#dfe3e6'), s * 5.4, -2.05, 5.3), xf(along([{ y: 0, x: 0.84, z: 0.84 }, { y: 0.03, x: 0.84, z: 0.84 }], '#232a31'), s * 5.4, -2.05, 5.46), xf(cone(0.3, 0.5, 8, '#8d959c'), s * 5.4, -2.05, 5.6, 0, Math.PI / 2), xf(along([{ y: -2.8, x: 0.12, z: 0.12 }, { y: -1.6, x: 0.55, z: 0.55 }], '#7f868c'), s * 5.4, -2.05, 3.4)); L.push(xf(box(0.24, 0.9, 3, w), s * 5.4, -1.15, 2.9, 0, -0.12));
    L.push(...wingSkin([[-14.6, 1.1, 0.5, 3.4], [-17.8, 1.45, 6.4, 1.5]].map(([f, u, q, c]) => ({ f, u, o: q, c, t: 1.2 })), (f, u, q) => (s > 0 ? [q, u, f] : [-q, u, f]), () => '#e3e6e8').map((g) => (s < 0 ? turn(g) : g)));
  }
  // Tail fin in the colours of home
  const fin = [[-12.2, 1.7, 5.6], [-14.3, 4, 4.3], [-16.1, 6, 3.3], [-17.8, 7.9, 2.4]]; for (let k = 0; k < 3; k++) L.push(...wingSkin([fin[k], fin[k + 1]].map(([f, q, c]) => ({ f, u: 0, o: q, c, t: 1.1 })), (f, u, q) => [-u, q, f], () => [f0, f1, f2][k], 0.04));
  const g = new THREE.Group(); g.add(mesh(L), mesh(S, MAT_SHINY)); return g;
}
const turn = (g) => { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let j = 0; j < 3; j++) { const t = p[i + 3 + j]; p[i + 3 + j] = p[i + 6 + j]; p[i + 6 + j] = t; } g.computeVertexNormals(); return g; };

// The left wing as seen from a seat just behind it, in metres: nose of the plane to +x, out of the window is -z.
// Slat, spoilers, flaps and aileron are separate panels with dark gaps, over an engine, with flap-track pods, a curved winglet and lights
export function makeWing(T) {
  const g = new THREE.Group(), L = [], S = [], SP = 16.5, S0 = 1.2;
  const at = (k) => { const q = k ** 1.7; return { f: lerp(6.9, -1.3, k), u: lerp(-2.15, -0.85, k) + q * 0.95, o: S0 + SP * k, c: k < 0.3 ? lerp(6.6, 4.1, k / 0.3) : lerp(4.1, 1.55, (k - 0.3) / 0.7), t: lerp(1.35, 0.95, k) }; }, put = (f, u, o) => [f, u, -o];
  const N = 22, st = Array.from({ length: N + 1 }, (_, i) => at(i / N)), tip = st[N], up = [[0.35, 0.12, 0.45, 1.42], [0.75, 0.5, 0.8, 1.22], [1.25, 1.15, 1.02, 0.98], [1.85, 2.05, 1.18, 0.66]].map(([b, u, o, c]) => ({ f: tip.f - b, u: tip.u + u, o: tip.o + o, c, t: 0.9 }));
  // Strips over the top: 0,1 flap, 2 spoilers, 3-5 the box, 6-7 slat
  L.push(...wingSkin(st, put, (i, k) => (i === 6 || i === 7 ? '#eef1f3' : i < 2 ? (k > 14 ? '#c6ccd1' : k % 7 === 0 ? '#b2b9bf' : '#bfc6cb') : i === 2 ? (k > 3 && k < 15 ? (k % 2 ? '#b7bec4' : '#aeb6bc') : '#c9cfd3') : i < 6 ? (k % 4 === 1 ? '#cdd3d7' : '#d6dbde') : '#aab2b9'), 0.018), ...wingSkin([tip, ...up], put, (i, k) => (k < 1 ? '#d6dbde' : k === 3 ? '#ffffff' : '#ff6a1a'), 0.03));
  // Panel gaps lie just above the skin
  const top = (k, c) => { const s = at(k); let i = 0; while (i < 7 && FOIL[i + 1][0] > c) i++; const [a, b] = [FOIL[i], FOIL[i + 1]], y = lerp(a[1], b[1], (a[0] - c) / (a[0] - b[0])); return V3(s.f - c * s.c, s.u + y * s.c * s.t + 0.012, -s.o); };
  const seam = (k0, c0, k1, c1, w = 0.035, col = '#59636c') => { const n = Math.max(1, Math.round(Math.abs(k1 - k0) * 22)); for (let j = 0; j < n; j++) { const a = top(lerp(k0, k1, j / n), lerp(c0, c1, j / n)), b = top(lerp(k0, k1, (j + 1) / n), lerp(c0, c1, (j + 1) / n)), d = b.clone().sub(a), m = box(w, 0.012, d.length() + 0.01, col, 0.05); m.applyMatrix4(new THREE.Matrix4().compose(a.add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d.normalize()), V3(1, 1, 1))); L.push(m); } };
  seam(0.02, 0.74, 0.98, 0.74, 0.06); seam(0.18, 0.6, 0.68, 0.6); seam(0.03, 0.11, 0.97, 0.11, 0.04); seam(0.02, 0.4, 0.96, 0.4, 0.018, '#8f989f'); for (const k of [0.18, 0.27, 0.36, 0.45, 0.54, 0.62, 0.68]) seam(k, 0.6, k + 0.001, 0.74, 0.03); for (const k of [0.32, 0.67, 0.71, 0.93]) seam(k, 0.74, k + 0.001, 0.99, 0.05); for (const k of [0.2, 0.42, 0.6, 0.8]) seam(k, 0.02, k + 0.001, 0.11, 0.03);
  // Rows of rivets, fuel caps, and the black "walk here" outline by the root
  for (let j = 0; j < 40; j++) for (const c of [0.27, 0.5]) { const p = top(0.05 + j * 0.0235, c); L.push(xf(box(0.03, 0.01, 0.03, '#a3abb1', 0), p.x, p.y, p.z)); } for (const k of [0.3, 0.52, 0.74]) { const p = top(k, 0.33); L.push(xf(cyl(0.13, 0.13, 0.014, 8, '#b3bac0'), p.x, p.y, p.z)); }
  // Flap-track pods hang under the trailing edge and poke out behind it
  for (const k of [0.2, 0.4, 0.6]) { const s = at(k), z = -s.o, r = lerp(0.24, 0.15, k); L.push(xf(loft([{ y: -1.5, x: 0.02, z: 0.02 }, { y: -0.7, x: r * 0.8, z: r }, { y: 0.6, x: r, z: r * 1.25 }, { y: 1.8, x: 0.05, z: 0.08 }], '#c2c9ce', RING, 0.03), s.f - s.c * 0.9, s.u - 0.15, z, 0, 0, -Math.PI / 2)); }
  // Engine: nacelle out ahead of the wing, core and cone behind
  { const s = at(0.3), z = -s.o, y = s.u - 1.35, f = s.f + 0.4, E = (r, c, m = L) => m.push(xf(loft(r.map(([q, a]) => ({ y: q, x: a, z: a })), c, RING, 0.03), f, y, z, 0, 0, -Math.PI / 2)); E([[-1.9, 0.92], [0.2, 1.24], [2, 1.2]], '#f4f1ea'); E([[2, 1.21], [2.35, 1.1]], '#dfe3e6', S); E([[-3, 0.42], [-1.6, 0.72]], '#8a9298', S); E([[-3.9, 0.04], [-2.9, 0.36]], '#6f777d', S); L.push(xf(box(3.4, 0.9, 0.3, '#e4e7e9'), f - 1.1, y + 1.05, z, 0, 0, 0.1), xf(box(0.5, 0.2, 2.5, '#ff6a1a'), f + 1.2, y, z)); }
  for (const [k, c] of [[0.97, 1], [0.9, 1], [0.83, 1]]) { const p = top(k, 0.99); L.push(xf(box(0.34, 0.012, 0.012, '#3a4148'), p.x - 0.16, p.y, p.z)); }
  const t = textPlane('NO STEP', 0.3, { color: '#2b3138', font: 'Barlow Condensed, sans-serif', pad: 4, lit: true }), p = top(0.265, 0.87), tx = top(0.265, 0.8).sub(top(0.265, 0.94)).normalize(), tn = tx.clone().cross(top(0.285, 0.87).sub(p)).normalize(); t.position.copy(p).addScaledVector(tn, 0.03); t.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tx, tn.clone().cross(tx), tn)); g.add(t); // lies on the skin, reads from the seat
  // Red light on the left wingtip, white strobe behind it
  const red = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 1), new THREE.MeshBasicMaterial({ color: '#ff4030', toneMapped: false })); red.position.set(tip.f + 0.02, tip.u + 0.03, -tip.o - 0.2); const strobe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })); strobe.position.set(tip.f - 1.6, tip.u + 0.1, -tip.o - 0.3);
  const glow = (r, c) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); return m; }; red.add(glow(0.3, '#ff4030')); strobe.add(glow(0.6, '#ffffff'));
  const skin = mesh(L), metal = mesh(S, MAT_SHINY); g.add(skin, metal, red, strobe); return { g, red, strobe };
}
