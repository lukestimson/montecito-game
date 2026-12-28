// Shirts with their pattern woven into the facets: every check and stripe is its own little piece of one surface, so nothing overlaps or flickers.
import * as THREE from 'three';
import { box, cyl, loft, xf, lerp, clamp, OCT, HEX } from './geo.js';

// Modeled from the photos on fahertybrand.com. pitch: how far apart the lines sit, line: how wide they are. of: which shirt it is, name: what we call the color
const linen = (name, base, cap, dark, light, deep) => ({ of: 'linen', name, base, cap, dark, button: '#f4f1ea', pitch: 0.044, line: 0.022, long: false, col: (r, c) => (r !== c ? light : deep) });
const flannel = (name, base, cap, dark, cross, across, down, button = '#cfc6a6') => ({ of: 'flannel', name, base, cap, dark, button, pitch: 0.062, line: 0.0105, long: true, col: (r, c, i, j) => (r && c ? cross : r ? across[i % 2 ? 0 : 1] : c ? down[j % 2 ? 0 : 1] : base) });
export const CLOTHS = {
  linen: linen('Blue', '#b9c9e6', '#c0ceea', '#a3b6d8', '#c6d3ec', '#b4c5e4'), // Palma, Blue Basketweave
  'linen-coral': linen('Coral', '#eeb29b', '#f2bba6', '#d9977f', '#f6cdbc', '#eaa68d'),
  'linen-sage': linen('Sage', '#b3c5a2', '#bccdac', '#9bb088', '#c8d6ba', '#abbf99'),
  'linen-sand': linen('Sand', '#ecdcb9', '#f1e3c5', '#d6c298', '#f6ebd2', '#e7d4ab'),
  flannel: flannel('Moss', '#2f3b44', '#36434c', '#27323a', '#dcd2a8', ['#a7a888', '#6d8794'], ['#a7a888', '#6d8794']), // Timberline, Alpine Moss Plaid
  'flannel-red': flannel('Red', '#a63a2e', '#b04337', '#862b22', '#f3dfc0', ['#24272c', '#e6b06a'], ['#24272c', '#e6b06a'], '#f0e2c6'),
  'flannel-ochre': flannel('Ochre', '#c98f3c', '#d29a48', '#a87229', '#fbf1d8', ['#5a3a26', '#f3dfb4'], ['#5a3a26', '#f3dfb4'], '#5a3a26'),
  'flannel-cream': flannel('Cream', '#ebe1cb', '#f1e8d5', '#d3c6aa', '#23344c', ['#4f7391', '#b9683f'], ['#4f7391', '#b9683f'], '#8a6242'),
};
export const colorsOf = (kind) => Object.keys(CLOTHS).filter((k) => CLOTHS[k].of === kind);
const _c = new THREE.Color(), mod = (a, n) => ((a % n) + n) % n;
// Like loft(), but cut into the cells of a pattern. Rows line up with height, so sleeves match the body
export function woven(rings, section, W) {
  const n = section.length, m = { x: 0, z: 0 }; for (const r of rings) { m.x += r.x / rings.length; m.z += r.z / rings.length; }
  const len = [0]; for (let i = 0; i < n; i++) { const a = section[i], b = section[(i + 1) % n]; len.push(len[i] + Math.hypot((b[0] - a[0]) * m.x, (b[1] - a[1]) * m.z)); }
  const T = len[n], k = Math.max(4, Math.round(T / W.pitch / 2) * 2), P = T / k, half = W.line / 2, s0 = len[1] / 2, cut = (l) => l.sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 1e-5);
  const S = cut([...len, ...Array.from({ length: k }, (_, j) => [mod(s0 + j * P - half, T), mod(s0 + j * P + half, T)]).flat()]), y0 = rings[0].y, y1 = rings.at(-1).y, Y = [...rings.map((r) => r.y)]; for (let j = Math.floor(y0 / W.pitch); j * W.pitch < y1; j++) for (const y of [j * W.pitch, j * W.pitch + W.line]) if (y > y0 && y < y1) Y.push(y); cut(Y);
  const at = (y) => { let i = 0; while (i < rings.length - 2 && y > rings[i + 1].y) i++; const a = rings[i], b = rings[i + 1], t = clamp((y - a.y) / (b.y - a.y), 0, 1), f = (q) => lerp(a[q] || 0, b[q] || 0, t); return [f('x'), f('z'), f('ox'), f('oz')]; };
  const sec = (s) => { let i = 0; while (i < n - 1 && s > len[i + 1]) i++; const t = clamp((s - len[i]) / (len[i + 1] - len[i]), 0, 1), a = section[i], b = section[(i + 1) % n]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }, Q = S.map(sec), v = [], c = [];
  const pt = (q, y, r) => [q[0] * r[0] + r[2], y, q[1] * r[1] + r[3]], tri = (col, ...p) => { _c.set(col); const w = 1 + (Math.random() - 0.5) * 0.05; for (const q of p) { v.push(...q); c.push(_c.r * w, _c.g * w, _c.b * w); } };
  for (let i = 0; i < Y.length - 1; i++) { const a = at(Y[i]), b = at(Y[i + 1]), my = (Y[i] + Y[i + 1]) / 2, row = Math.floor(my / W.pitch + 1e-6), inR = my - row * W.pitch < W.line; if (Y[i + 1] - Y[i] < 1e-5) continue;
    for (let j = 0; j < S.length - 1; j++) { const d = ((S[j] + S[j + 1]) / 2 - s0) / P, near = Math.round(d), inC = Math.abs(d - near) * P < half, col = W.col(inR, inC, row, mod(near, k)), p = pt(Q[j], Y[i], a), q = pt(Q[j + 1], Y[i], a), r = pt(Q[j + 1], Y[i + 1], b), s = pt(Q[j], Y[i + 1], b); tri(col, p, q, r); tri(col, p, r, s); } }
  for (const [y, up] of [[y0, 0], [y1, 1]]) { const r = at(y), o = [r[2], y, r[3]]; for (let j = 0; j < n; j++) { const p = pt(section[j], y, r), q = pt(section[(j + 1) % n], y, r); up ? tri(W.cap, o, p, q) : tri(W.dark, o, q, p); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}

// The front and back of a shirt with its collar, buttons and pocket. d: the body it goes on. tuck: hem in under a belt. flat: on a hanger, nobody in it
export function shirtBody(kind, { sh, ch, wa, hi, w = 1, belly = 0, bust = 0 }, { tuck, flat } = {}) {
  const W = CLOTHS[kind], z = flat ? 0.5 : 1, R = [...(tuck ? [{ y: 0.925, x: hi, z: 0.105 * w + belly * 0.9, oz: belly * 0.36 }] : [{ y: 0.842, x: hi * 1.2, z: 0.13 * w + belly, oz: belly * 0.4 }, { y: 0.93, x: hi * 1.13, z: 0.121 * w + belly, oz: belly * 0.4 }]), { y: 1.02, x: wa * 1.16, z: 0.106 * w + belly, oz: belly * 0.5 }, { y: 1.18, x: ch * 1.05, z: 0.122 * w + belly * 0.3 + bust * 0.5, oz: 0.008 + bust * 0.5 }, { y: 1.31, x: sh * 1.03, z: 0.091 }, { y: 1.365, x: 0.083, z: 0.067 }].map((r) => ({ ...r, z: r.z * z, oz: (r.oz || 0) * z }));
  const zf = (y) => { let i = 0; while (i < R.length - 2 && y > R[i + 1].y) i++; const a = R[i], b = R[i + 1], t = clamp((y - a.y) / (b.y - a.y), 0, 1); return lerp(a.z + a.oz, b.z + b.oz, t); }, o = [woven(R, OCT, W)], y0 = R[0].y + 0.004, top = flat ? 1.325 : 1.25;
  o.push(loft([y0, 0.93, 1.02, 1.18, top].filter((y, i) => !i || y > y0 + 0.01).map((y) => ({ y, x: 0.014, z: 0.004, oz: zf(y) })), W.dark, [[-1, 1], [1, 1], [1, -1], [-1, -1]], 0.03));
  for (let y = y0 + 0.05; y < top; y += 0.074) o.push(xf(cyl(0.0075, 0.0075, 0.005, 6, W.button, 0), 0, y, zf(y) + 0.0055, 0, Math.PI / 2));
  const px = ch * 0.5, py = 1.195; o.push(xf(box(0.078, 0.084, 0.007, W.dark, 0.03), px, py, zf(py) + 0.0005, 0, flat ? 0 : -0.03)); if (W.long) o.push(xf(box(0.084, 0.028, 0.012, W.base, 0.03), px, py + 0.036, zf(py + 0.036) + 0.001), xf(cyl(0.0065, 0.0065, 0.006, 6, W.button, 0), px, py + 0.03, zf(py + 0.03) + 0.008, 0, Math.PI / 2));
  for (const s of [1, -1]) o.push(xf(loft([{ y: -0.05, x: 0.006, z: 0.006, ox: -s * 0.012 }, { y: -0.012, x: 0.034, z: 0.008 }, { y: 0.022, x: 0.03, z: 0.007, ox: s * 0.008 }], W.base, HEX, 0.05), s * 0.056, flat ? 1.352 : 1.348, (flat ? 0.05 : 0.079) * 1, s * 0.5, -0.42, s * 0.42), xf(box(0.022, 0.05, 0.11 * z, W.base, 0.05), s * 0.083, 1.378, -0.012, 0, 0, s * 0.3)); o.push(xf(box(0.15, 0.052, 0.02, W.base, 0.05), 0, 1.38, -0.066 * z, 0, 0.2)); return o;
}
// A shirt on its wooden hanger, facing +z, hook at the origin
export function hungShirt(kind) {
  const W = CLOTHS[kind], d = { sh: 0.205, ch: 0.205, wa: 0.17, hi: 0.17 }, o = shirtBody(kind, d, { flat: true }), Y = 1.47;
  for (const s of [1, -1]) { const t = 0.056, sl = (rings) => woven(rings.map((r) => ({ ...r, z: r.z * 0.6 })), HEX, W), parts = W.long ? [sl([{ y: -0.5, x: t * 0.8, z: t * 0.85 }, { y: -0.26, x: t, z: t }, { y: 0.01, x: t * 1.25, z: t * 1.2 }]), loft([{ y: -0.5, x: t * 0.88, z: t * 0.6 }, { y: -0.452, x: t * 0.88, z: t * 0.6 }], W.dark, HEX, 0.03)] : [sl([{ y: -0.2, x: t * 1.4, z: t * 1.3 }, { y: 0.01, x: t * 1.25, z: t * 1.2 }])]; for (const p of parts) o.push(xf(p, s * 0.2, 1.31, 0, 0, 0, s * 0.17)); }
  const wood = '#a8713f'; for (const s of [1, -1]) o.push(xf(box(0.21, 0.02, 0.022, wood, 0.04), s * 0.1, 1.372, -0.004, 0, 0, -s * 0.24)); o.push(xf(cyl(0.004, 0.004, 0.07, 5, '#b9bcc0'), 0, 1.43, 0)); return o.map((g) => xf(g, 0, -Y, 0));
}
