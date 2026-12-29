// Angular low-poly people and dogs. Each person is a single skinned mesh.
import * as THREE from 'three';
import { CLOTHS, shirtBody, woven } from './clothes.js';
import { box, blob, loft, xf, paint, merge, mesh, cyl, cone, ico, MAT, HEX, OCT, RECT, lerp, clamp, pick, rr } from './geo.js';

const B = { root: 0, hips: 1, spine: 2, head: 3, armL: 4, foreL: 5, armR: 6, foreR: 7, legL: 8, shinL: 9, legR: 10, shinR: 11, eyes: 12 }, CLOTH = 99; // CLOTH: hangs from the hips but follows the thighs, so it folds over the lap when sitting
export const FACE = [[-0.66, 1], [0.66, 1], [1, 0.45], [0.96, -0.4], [0.5, -1], [-0.5, -1], [-0.96, -0.4], [-1, 0.45]];
const disc = (r, n, c) => paint(new THREE.CircleGeometry(r, n), c, 0);

export function makeCap(crown = '#f4eee0', bill = '#27466b', logo = true, billOnly = false) {
  const l = [loft([{ y: 0, x: 0.178, z: 0.19 }, { y: 0.08, x: 0.176, z: 0.185 }, { y: 0.15, x: 0.13, z: 0.14 }, { y: 0.185, x: 0.05, z: 0.055 }], crown, OCT, 0.04)];
  l.push(xf(ico(0.018, 0, bill), 0, 0.19, 0));
  // Curved bill: two bent rows of facets
  const v = [], N = 6; const e = (i, k) => { const a = -1.05 + (2.1 * i) / N, r = k ? 0.2 : 0; return [Math.sin(a) * (0.17 + r * 0.42), 0.022 - Math.abs(Math.sin(a)) * 0.045 * (0.3 + k) - k * 0.02, 0.05 + Math.cos(a) * (0.13 + r)]; };
  for (let i = 0; i < N; i++) { const a = e(i, 0), b = e(i + 1, 0), c = e(i + 1, 1), d = e(i, 1); v.push(...a, ...d, ...c, ...a, ...c, ...b, ...a, ...c, ...d, ...a, ...b, ...c); const lo = (p) => [p[0], p[1] - 0.014, p[2]]; v.push(...d, ...lo(d), ...lo(c), ...d, ...lo(c), ...c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); l.push(paint(g, bill, 0.06)); if (billOnly) return l[2];
  if (logo) { // tiny cowboy riding, board under arm
    const f = 0.187, b = (w, h, x, y, r = 0) => l.push(xf(box(w, h, 0.012, '#27466b', 0), x, y, f, 0, -0.06, r));
    b(0.06, 0.022, 0, 0.066); b(0.012, 0.034, -0.024, 0.044, 0.35); b(0.012, 0.034, 0.022, 0.044, -0.35); b(0.02, 0.026, 0.036, 0.084, -0.6); b(0.014, 0.03, -0.002, 0.09); b(0.012, 0.012, -0.002, 0.11); b(0.026, 0.005, -0.002, 0.118); b(0.07, 0.008, -0.006, 0.086, 0.3);
  }
  return merge(l);
}

/* o: { skin, hair, hairColor, fem, h, w, belly, top, topColor, sleeves, under, tie, bottom, bottomColor, shoes, shoeColor,
        glasses, beard, smile, earrings, scarf, vest, cane, mic, tray, apron, eye,
        jaw: a superhero chin, vee: gym shoulders, curve: an hourglass, arms: how thick, splay: how far they hang from the body,
        popped, chain, watch, shades (up on the head), zip (track jacket), stripe, hoops, pout, lashes, lid, capped: a cap is on, so the hair lies flat under it } */
// A Maasai shuka: one woven red check cloth, wrapped at the hips, up across the chest and tied over the left shoulder.
// It is a single surface with the check painted into its facets, so nothing overlaps or flickers.
function shuka(red, { sh, ch, wa, hi, w }) {
  const prof = [[0.6, hi * 1.36, 0.18], [0.78, hi * 1.17, 0.135 * w], [0.92, hi * 1.13, 0.127 * w], [1.02, wa * 1.2, 0.114 * w], [1.18, ch * 1.12, 0.134 * w], [1.31, sh * 1.07, 0.106], [1.39, 0.115, 0.09]], N = 32, D = 0.041;
  const at = (y) => { let i = 0; while (i < prof.length - 2 && y > prof[i + 1][0]) i++; const a = prof[i], b = prof[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }, sec = (i) => { const f = ((i % N) + N) % N / 4, k = Math.floor(f), a = OCT[k], b = OCT[(k + 1) % 8]; return [a[0] + (b[0] - a[0]) * (f - k), a[1] + (b[1] - a[1]) * (f - k)]; };
  const col = (r, c) => { const a = r % 5 === 0, b = c % 4 === 0, t = r % 5 === 2; return a && b ? '#14161f' : a || b ? '#3a1f33' : t && c % 4 === 2 ? '#d9564a' : red; };
  const quad = (out, p, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]], 3)); out.push(paint(g, c, 0.07)); };
  const wrap = (y0, y1, edge, sag) => { const out = [], pt = (i, y) => { const s = sec(i), e = edge ? edge(s[0]) : 9, Y = Math.min(y, e), [x, z] = at(Y); return [s[0] * x, Y + (sag && y <= y0 + 1e-6 ? sag(s[0]) : 0), s[1] * z]; }; for (let y = y0, r = Math.round(y0 / D); y < y1 - 1e-6; y += D, r++) for (let i = 0; i < N; i++) { const a = pt(i, y), b = pt(i + 1, y), c = pt(i + 1, y + D), d = pt(i, y + D); if (Math.abs(d[1] - a[1]) + Math.abs(c[1] - b[1]) > 1e-4) quad(out, [a, b, c, d], col(r, i)); } return merge(out); };
  const up = (x) => { const t = clamp((x + 0.75) / 1.25, 0, 1); return 1.07 + 0.3 * t * t * (3 - 2 * t); }, body = [wrap(D * 22, D * 34, up)], over = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { const p = (a, b) => { const x = 0.066 + a / 5 * (sh * 1.13 - 0.066), v = b / 3.5 - 1; return [x, 1.398 - (x - 0.066) * 0.42 - v * v * 0.05, v * 0.112]; }; quad(over, [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)], col(j, i + 1)); }
  const trim = [xf(blob(0.036, red, 0.2, 0), 0.115, 1.35, 0.112), xf(loft([{ y: -0.15, x: 0.03, z: 0.008 }, { y: 0, x: 0.014, z: 0.012 }], red, HEX, 0.1), 0.135, 1.34, 0.128, 0, -0.12, 0.25), xf(loft([{ y: -0.12, x: 0.026, z: 0.008 }, { y: 0, x: 0.012, z: 0.012 }], '#3a1f33', HEX, 0.1), 0.095, 1.34, 0.13, 0, -0.12, -0.18)];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; trim.push(xf(box(0.026, 0.017, 0.016, ['#f4f1ea', '#d8322c', '#2f6fb0', '#f4f1ea', '#f0a52c', '#2f7a43'][(i + r * 2) % 6], 0), Math.sin(a) * (0.088 + r * 0.02), 1.402 - r * 0.019, Math.cos(a) * (0.082 + r * 0.02) + 0.004, a, 0.4)); }
  return { top: merge([...body, ...over]), skirt: wrap(D * 15, D * 22 + 0.001, null, (x) => (x > 0 ? 0.012 : 0.03) + Math.abs(x) * 0.01), trim };
}

// People with a build of their own (see brothers.js), by the name in look.make
export const MAKERS = {};
export function makePerson(o = {}) {
  if (o.make) return MAKERS[o.make]({ ...o, make: null });
  const parts = []; const add = (b, g) => parts.push([b, g]);
  const skin = o.skin || '#e8b48c', fem = !!o.fem, w = o.w || 1, belly = o.belly || 0;
  const top = o.topColor || '#f4f1ea', bot = o.bottomColor || '#4a5568', shoe = o.shoeColor || '#3a2d2a', hc = o.hairColor || '#4a3228';

  // Torso
  const V = o.vee ? [1.2, 1.24, 0.94, 0.98] : o.curve ? [1.04, 1.12, 0.84, 1.3] : [1, 1, 1, 1], bust = o.curve ? 0.052 : o.vee ? 0.02 : 0;
  const sh = (fem ? 0.165 : 0.2) * w * V[0], ch = (fem ? 0.158 : 0.19) * w * V[1], wa = (fem ? 0.112 : 0.142) * w * V[2] + belly * 0.5, hi = (fem ? 0.158 : 0.145) * w * V[3] + belly * 0.3;
  const W = CLOTHS[o.shirt]; if (W) for (const q of shirtBody(o.shirt, { sh, ch, wa, hi, w, belly, bust }, { tuck: o.tuck })) add(B.spine, q);
  else add(B.spine, loft([{ y: 0.9, x: hi, z: 0.105 * w + belly, oz: belly * 0.4 }, { y: 1.02, x: wa, z: 0.092 * w + belly, oz: belly * 0.5 }, ...(bust ? [{ y: 1.1, x: lerp(wa, ch, 0.5), z: 0.104 * w + bust * 0.18, oz: bust * 0.18 }, { y: 1.165, x: ch, z: 0.115 * w + bust * 0.5, oz: 0.008 + bust * 0.5 }, { y: 1.225, x: lerp(ch, sh, 0.45), z: 0.108 * w + bust * 0.42, oz: 0.006 + bust * 0.42 }] : [{ y: 1.18, x: ch, z: 0.115 * w + belly * 0.3, oz: 0.008 }]), { y: 1.31, x: sh, z: 0.085 + bust * 0.2 }, { y: 1.36, x: 0.075, z: 0.06 }], o.jacket ? '#faf7ef' : top));
  // Open denim jacket over a cropped white tee: high jeans, a strip of midriff, corduroy collar
  if (o.jacket) {
    add(B.spine, loft([{ y: 0.955, x: hi * 0.9, z: 0.102 }, { y: 1.04, x: wa * 1.03, z: 0.096 }], skin)); add(B.spine, loft([{ y: 0.89, x: hi * 1.05, z: 0.114 }, { y: 0.972, x: hi * 0.96, z: 0.108 }], bot)); add(B.spine, xf(cyl(0.011, 0.011, 0.01, 6, '#b98a4a'), 0, 0.95, 0.112, 0, Math.PI / 2));
    const C = [[0.42, 1.12], [0.72, 1.06], [1.08, 0.45], [1.06, -0.5], [0.55, -1.1], [-0.55, -1.1], [-1.06, -0.5], [-1.08, 0.45], [-0.72, 1.06], [-0.42, 1.12], [-0.5, 0.98], [-0.95, 0.4], [-0.93, -0.45], [-0.5, -0.98], [0.5, -0.98], [0.93, -0.45], [0.95, 0.4], [0.5, 0.98]];
    add(B.spine, loft([{ y: 0.9, x: hi * 1.24, z: 0.135 }, { y: 0.955, x: hi * 1.2, z: 0.13 }], o.cuff || top, C, 0.04)); add(B.spine, loft([{ y: 0.95, x: hi * 1.24, z: 0.134 }, { y: 1.14, x: ch * 1.24, z: 0.14 }, { y: 1.28, x: sh * 1.16, z: 0.112 }, { y: 1.345, x: sh * 0.78, z: 0.085 }], top, C, 0.05));
    for (const s of [1, -1]) { add(B.spine, xf(box(0.07, 0.075, 0.012, o.cuff || top, 0.03), s * 0.125, 1.18, 0.142, s * 0.42, -0.06)); add(B.spine, xf(box(0.072, 0.02, 0.016, top, 0.03), s * 0.125, 1.212, 0.142, s * 0.42, -0.06)); add(B.spine, xf(ico(0.007, 0, '#b98a4a'), s * 0.127, 1.205, 0.153)); add(B.spine, xf(box(0.05, 0.13, 0.022, o.jacket, 0.08), s * 0.082, 1.315, 0.088, s * 0.5, -0.35, s * -0.42)); add(B.spine, xf(box(0.03, 0.055, 0.13, o.jacket, 0.08), s * 0.098, 1.36, 0.005, 0, 0, s * 0.35)); for (const y of [0.99, 1.06, 1.13]) add(B.spine, xf(ico(0.006, 0, '#b98a4a'), s * 0.074, y, 0.154)); } add(B.spine, xf(box(0.19, 0.055, 0.03, o.jacket, 0.08), 0, 1.37, -0.07, 0, 0.3));
  }
  add(B.hips, loft([{ y: 0.78, x: hi * 0.98, z: 0.1 * w + belly * 0.5 }, W && o.tuck ? { y: 0.947, x: hi * 1.05, z: 0.111 * w + belly * 0.98, oz: belly * 0.38 } : { y: 0.93, x: hi * 1.02, z: 0.108 * w + belly * 0.9, oz: belly * 0.3 }], bot));
  add(B.spine, loft([{ y: 1.32, x: o.vee ? 0.085 : 0.055, z: o.vee ? 0.075 : 0.055 }, { y: 1.44, x: o.vee ? 0.074 : 0.05, z: o.vee ? 0.064 : 0.05 }], skin, HEX));
  if (o.belt) add(B.spine, loft([{ y: 0.9, x: hi * 1.05, z: 0.113 * w + belly }, { y: 0.945, x: hi * 1.03, z: 0.113 * w + belly }], o.belt));
  if (o.under) { const z = (W ? 0.121 : 0.118) * w + belly * 0.6; add(B.spine, xf(paint(new THREE.CircleGeometry(0.1, 3), o.under, 0), 0, W ? 1.29 : 1.24, W ? z - 0.012 : z, 0, W ? -0.22 : -0.14, -Math.PI / 2, [1, W ? 0.56 : 0.62, 1])); if (o.tie) add(B.spine, xf(box(0.032, 0.2, 0.012, o.tie), 0, 1.18, z + 0.008, 0, -0.06)); }
  if (o.vest) add(B.spine, loft([{ y: 0.88, x: hi * 1.09, z: 0.12 * w }, { y: 1.02, x: wa * 1.13, z: 0.108 * w }, { y: 1.18, x: ch * 1.07, z: 0.128 * w }, { y: 1.315, x: sh * 0.92, z: 0.095 }], o.vest));
  if (o.vest && o.top !== 'plain') add(B.spine, xf(box(0.05, 0.36, 0.01, top), 0, 1.12, 0.132 * w));
  if (o.scarf) { add(B.spine, loft([{ y: 1.3, x: 0.13, z: 0.115 }, { y: 1.4, x: 0.095, z: 0.09 }], o.scarf, OCT, 0.16)); add(B.spine, xf(box(0.09, 0.34, 0.03, o.scarf, 0.18), 0.06, 1.16, 0.135 * w, 0, 0.02, 0.05)); }
  if (o.shuka) { const q = shuka(o.shuka, { sh, ch, wa, hi, w }); add(B.spine, q.top); add(CLOTH, q.skirt); for (const g of q.trim) add(B.spine, g); for (const [y, c] of [[0.868, '#f4f1ea'], [0.884, '#c2342f'], [0.9, '#2f7a43'], [0.916, '#17171a']]) add(B.foreR, loft([{ y, x: 0.047, z: 0.05, ox: -(sh + 0.028) }, { y: y + 0.015, x: 0.047, z: 0.05, ox: -(sh + 0.028) }], c, HEX, 0.03)); }
  if (o.sash) add(B.spine, xf(box(0.11, 0.56, 0.262 * w, o.sash, 0.1), 0.01, 1.12, 0, 0, 0, 0.52));
  // Popped collar, gold chain, velour zip-up
  if (o.popped && !W) { for (const s of [1, -1]) { add(B.spine, xf(box(0.018, 0.095, 0.15, o.popped, 0.05), s * 0.112, 1.392, -0.01, s * 0.1, 0, s * -0.3)); add(B.spine, xf(loft([{ y: -0.06, x: 0.008, z: 0.007, ox: -s * 0.02 }, { y: 0, x: 0.036, z: 0.009 }, { y: 0.045, x: 0.03, z: 0.008, ox: s * 0.012 }], o.popped, HEX, 0.05), s * 0.082, 1.375, 0.082, s * 0.6, -0.25, s * 0.35)); } add(B.spine, xf(box(0.2, 0.1, 0.018, o.popped, 0.05), 0, 1.4, -0.085, 0, 0.22)); add(B.spine, xf(paint(new THREE.CircleGeometry(0.075, 3), skin, 0), 0, 1.3, 0.106, 0, -0.32, -Math.PI / 2, [1, 0.62, 1])); }
  if (o.chain) for (let i = 0; i < 15; i++) { const u = i / 14 * 2 - 1, q = 1 - u * u; add(B.spine, xf(ico(0.0105, 0, o.chain, 0.12), u * 0.088, 1.372 - q * 0.11, 0.07 + q * (0.052 + bust * 0.7), i)); }
  if (o.zip && !W) { const at = [[0.9, 0.106], [1.02, 0.093], [1.1, 0.105 + bust * 0.36], [1.165, 0.124 + bust], [1.225, 0.115 + bust * 0.84], [1.3, 0.09 + bust * 0.25]]; add(B.spine, loft(at.map(([y, z]) => ({ y, x: 0.0065, z: 0.003, oz: z * (z > 0.13 ? 1 : w) + 0.002 })), o.zip, RECT, 0.05)); add(B.spine, xf(box(0.016, 0.034, 0.008, o.zip), 0, 1.277, 0.108 + bust * 0.42)); add(B.spine, loft([{ y: 1.305, x: 0.098, z: 0.086 }, { y: 1.385, x: 0.082, z: 0.078, oz: -0.004 }], top, [[0.24, 1], [0.7, 0.9], [1, 0.4], [0.95, -0.45], [0.5, -1], [-0.5, -1], [-0.95, -0.45], [-1, 0.4], [-0.7, 0.9], [-0.24, 1], [-0.2, 0.7], [0.2, 0.7]], 0.05)); add(B.spine, xf(blob(0.1, top, 0.1, 0, 0.05), 0, 1.31, -0.1, 0, 0.3, 0, [1.05, 0.6, 0.5])); add(B.spine, loft([{ y: 0.885, x: hi * 1.035, z: 0.113 * w }, { y: 0.925, x: hi * 1.02, z: 0.112 * w }], o.trim || top, OCT, 0.05)); }
  if (o.apron) add(B.spine, xf(box(0.26 * w, 0.5, 0.02, o.apron), 0, 0.95, 0.125 * w + belly));
  if (o.mm) { const z = 0.12 * w + belly * 0.9; for (const [x, c] of [[-0.055, 'M'], [0.055, 'M']]) for (const [dx, r] of [[-0.03, 0], [-0.012, 0.5], [0.012, -0.5], [0.03, 0]]) add(B.spine, xf(box(0.013, 0.085, 0.01, '#fff', 0), x + dx, 1.17, z, 0, 0, r)); }

  // Arms (bind pose straight down)
  for (const s of [1, -1]) {
    const a = s > 0 ? B.armL : B.armR, f = s > 0 ? B.foreL : B.foreR, x = s * (sh + 0.028), long = o.sleeves !== 'short' && o.sleeves !== 'none';
    const up = o.sleeves === 'none' ? skin : top, t = 0.05 * (fem ? 0.88 : 1.05) * Math.sqrt(w) * (o.arms || 1) * (o.jacket ? 1.32 : W && long ? 1.14 : 1), cloth = (r) => (W ? woven(r, HEX, W) : loft(r, up, HEX));
    const A = [{ y: 1.06, x: t * 0.82, z: t * 0.86, ox: x }, { y: 1.2, x: t * 0.98, z: t, ox: x }, { y: 1.31, x: t * 1.12, z: t * 1.1, ox: x - s * 0.012 }], FA = [{ y: 0.84, x: t * 0.66, z: t * 0.72, ox: x }, { y: 0.98, x: t * 0.92, z: t * 0.95, ox: x }, { y: 1.07, x: t * 0.84, z: t * 0.88, ox: x }]; add(a, long ? cloth(A) : loft(A, skin, HEX));
    if (!long && up !== skin) add(a, cloth([{ y: W ? 1.13 : 1.18, x: t * (W ? 1.46 : 1.35), z: t * (W ? 1.5 : 1.4), ox: x + s * 0.006 }, { y: 1.325, x: t * 1.2, z: t * 1.2, ox: x - s * 0.015 }]));
    add(f, long ? cloth(FA) : loft(FA, skin, HEX));
    if (long) add(f, loft([{ y: 0.83, x: t * 0.84, z: t * 0.9, ox: x }, { y: 0.87, x: t * 0.84, z: t * 0.9, ox: x }], W?.dark || o.cuff || up, HEX));
    if (o.arms > 1.2 && !long) add(a, xf(blob(t * 1.12, skin, 0.08, 1, 0.05), x, 1.165, t * 0.2, 0, 0, 0, [1, 1.25, 1])); // biceps
    if (o.watch && s > 0) { add(f, loft([{ y: 0.862, x: t * 0.82, z: t * 0.88, ox: x }, { y: 0.89, x: t * 0.84, z: t * 0.9, ox: x }], o.watch, HEX, 0.08)); add(f, xf(cyl(0.024, 0.024, 0.014, 8, o.watch), x + t * 0.82, 0.876, 0, 0, 0, Math.PI / 2)); add(f, xf(cyl(0.018, 0.018, 0.016, 8, '#1c2a4a'), x + t * 0.84, 0.876, 0, 0, 0, Math.PI / 2)); }
    if (o.stripe && long && !W) { add(a, xf(box(0.008, 0.24, 0.026, o.stripe, 0.03), x + s * t * 0.96, 1.18, 0, 0, 0, s * 0.045)); add(f, xf(box(0.008, 0.21, 0.024, o.stripe, 0.03), x + s * t * 0.82, 0.96, 0, 0, 0, s * 0.07)); }
    if (o.hands !== false) add(f, loft([{ y: 0.72, x: 0.018, z: 0.034, ox: x }, { y: 0.79, x: 0.026, z: 0.048, ox: x }, { y: 0.85, x: 0.024, z: 0.034, ox: x }], skin, HEX));
    if (o.hands !== false) add(f, xf(box(0.022, 0.06, 0.022, skin), x - s * 0.012, 0.8, 0.046, 0, -0.5));

    // Legs
    const lb = s > 0 ? B.legL : B.legR, sb = s > 0 ? B.shinL : B.shinR, lx = s * hi * 0.54, q = 0.076 * (fem ? 0.95 : 1.02) * Math.sqrt(w) * (o.curve ? 1.14 : 1);
    const shorts = o.bottom === 'shorts', bare = o.bottom === 'skirt' || o.bottom === 'dress', wide = o.bottom === 'wide' ? 1.3 : 1;
    add(lb, loft([{ y: 0.46, x: q * 0.74, z: q * 0.78, ox: lx }, { y: 0.64, x: q * 0.98, z: q * 1.02, ox: lx }, { y: 0.83, x: q * 1.08, z: q * 1.16, ox: lx * 0.96 }], shorts || bare ? skin : bot, HEX));
    if (shorts) { add(lb, loft([{ y: 0.6, x: q * 1.32, z: q * 1.32, ox: lx }, { y: 0.84, x: q * 1.16, z: q * 1.3, ox: lx * 0.95 }], bot, HEX)); add(lb, loft([{ y: 0.58, x: q * 1.42, z: q * 1.42, ox: lx }, { y: 0.63, x: q * 1.42, z: q * 1.42, ox: lx }], bot, HEX, 0.1)); }
    add(sb, loft([{ y: 0.09, x: q * 0.52 * wide, z: q * 0.56 * wide, ox: lx }, { y: 0.3, x: q * 0.76 * wide, z: q * 0.84 * wide, ox: lx, oz: -0.008 }, { y: 0.47, x: q * 0.74, z: q * 0.78, ox: lx }], shorts || bare || o.crop ? skin : bot, HEX));
    if (o.crop) add(sb, loft([{ y: 0.235, x: q * 1.0, z: q * 1.06, ox: lx }, { y: 0.34, x: q * 0.9, z: q * 0.96, ox: lx }, { y: 0.475, x: q * 0.72, z: q * 0.77, ox: lx }], bot, HEX), loft([{ y: 0.23, x: q * 1.03, z: q * 1.09, ox: lx }, { y: 0.262, x: q * 1.03, z: q * 1.09, ox: lx }], bot, HEX, 0.09));
    if (!shorts && !bare && !o.crop) add(sb, loft([{ y: 0.09, x: q * 0.74 * wide, z: q * 0.8 * wide, ox: lx }, { y: 0.15, x: q * 0.74 * wide, z: q * 0.8 * wide, ox: lx }], bot, HEX, 0.1));
    if (o.stripe && o.bottom === 'wide') { add(lb, xf(box(0.008, 0.37, 0.028, o.stripe, 0.03), lx + s * q * 0.93, 0.645, 0, 0, 0, s * -0.055)); add(sb, xf(box(0.008, 0.35, 0.026, o.stripe, 0.03), lx + s * q * 0.89, 0.285, 0, 0, 0, s * 0.09)); }
    if (o.shoes === 'boots') add(sb, loft([{ y: 0.06, x: 0.05, z: 0.056, ox: lx }, { y: 0.24, x: 0.056, z: 0.062, ox: lx }], shoe, HEX));
    if (o.shoes === 'boots') add(sb, loft([{ y: 0.2, x: 0.063, z: 0.069, ox: lx }, { y: 0.25, x: 0.063, z: 0.069, ox: lx }], shoe, HEX, 0.12));
    if (o.feet !== false) add(sb, loft([{ y: 0.025, x: 0.052, z: 0.13, ox: lx, oz: 0.05 }, { y: 0.07, x: 0.05, z: 0.122, ox: lx, oz: 0.045 }, { y: 0.115, x: 0.036, z: 0.062, ox: lx, oz: 0.0 }], shoe, HEX));
    if (o.feet !== false) add(sb, loft([{ y: 0, x: 0.055, z: 0.136, ox: lx, oz: 0.05 }, { y: 0.028, x: 0.055, z: 0.136, ox: lx, oz: 0.05 }], o.sole || '#26211f', HEX, 0));
  }
  if (o.bottom === 'skirt') add(CLOTH, loft([{ y: 0.58, x: hi * 1.35, z: 0.17 }, { y: 0.92, x: hi * 1.04, z: 0.115 * w }], bot, OCT, 0.08));
  if (o.bottom === 'dress') add(CLOTH, loft([{ y: 0.42, x: hi * 1.45, z: 0.19 }, { y: 0.92, x: hi * 1.04, z: 0.115 * w }], bot, OCT, 0.08));
  if (o.kurta) add(CLOTH, loft([{ y: 0.52, x: hi * 1.2, z: 0.135 }, { y: 0.92, x: hi * 1.05, z: 0.115 * w }], top, OCT, 0.05));
  if (o.coat) add(CLOTH, loft([{ y: 0.42, x: hi * 1.3, z: 0.15 }, { y: 0.92, x: hi * 1.12, z: 0.125 * w }], top, OCT, 0.05));

  // Head: big, angular, flat face plane
  if (o.jaw) { // a jaw wider than the skull, and a chin that gets everywhere first
    add(B.head, loft([{ y: 1.3, x: 0.074, z: 0.05, oz: 0.112 }, { y: 1.33, x: 0.112, z: 0.082, oz: 0.092 }, { y: 1.4, x: 0.15, z: 0.122, oz: 0.05 }, { y: 1.47, x: 0.17, z: 0.146, oz: 0.01 }, { y: 1.56, x: 0.154, z: 0.142 }, { y: 1.67, x: 0.15, z: 0.142 }, { y: 1.77, x: 0.105, z: 0.105, oz: -0.01 }], skin, FACE, 0.045));
    for (const s of [1, -1]) { add(B.head, loft([{ y: 1.292, x: 0.03, z: 0.03, ox: s * 0.036, oz: 0.146 }, { y: 1.312, x: 0.037, z: 0.044, ox: s * 0.038, oz: 0.158 }, { y: 1.362, x: 0.035, z: 0.044, ox: s * 0.037, oz: 0.158 }, { y: 1.392, x: 0.028, z: 0.03, ox: s * 0.032, oz: 0.146 }], skin, OCT, 0.04)); add(B.head, xf(box(0.01, 0.105, 0.01, o.jaw, 0), s * 0.148, 1.408, 0.092, s * 0.95, 0.1, s * -0.5)); } add(B.head, xf(box(0.008, 0.072, 0.02, o.jaw, 0), 0, 1.338, 0.186)); add(B.head, xf(box(0.07, 0.008, 0.01, o.jaw, 0), 0, 1.418, 0.171, 0, -0.2));
  } else add(B.head, loft([{ y: 1.395, x: 0.07, z: 0.078, oz: 0.046 }, { y: 1.455, x: fem ? 0.118 : 0.128, z: 0.13, oz: 0.008 }, { y: 1.56, x: 0.152, z: 0.142 }, { y: 1.67, x: 0.15, z: 0.142 }, { y: 1.77, x: 0.105, z: 0.105, oz: -0.01 }], skin, FACE, 0.045));
  if (o.cry) { add(B.head, xf(disc(0.052, 7, '#6b1f22'), 0, 1.482, 0.1415, 0, 0.06, 0, [1.05, 0.95, 1])); add(B.head, xf(disc(0.03, 6, '#e8707a'), 0, 1.462, 0.1435, 0, 0.06, 0, [1, 0.6, 1])); for (const s of [1, -1]) for (const q of [1, -1]) add(B.head, xf(box(0.062, 0.014, 0.012, '#2a1a16', 0), s * 0.064, 1.576 + q * 0.012, 0.149, 0, 0, s * q * -0.42)); }
  for (const s of [1, -1]) {
    add(B.head, xf(box(0.026, 0.072, 0.05, skin), s * 0.158, 1.555, -0.005, 0, 0, -s * 0.14));
    if (o.hoops) add(B.head, xf(paint(new THREE.TorusGeometry(0.047, 0.0075, 4, 12), o.hoops, 0.06), s * 0.176, 1.468, 0.012, 0.5 * s));
    if (o.earrings) add(B.head, xf(ico(0.02, 0, o.earrings), s * 0.165, 1.5, 0));
    const ex = s * 0.063, ez = 0.146;
    if (o.cry) { /* squeezed shut */ } else if (!o.glasses) {
      add(B.eyes, xf(disc(0.042, 6, '#ffffff'), ex, 1.575, ez, 0, 0, 0.52, [0.95, 1.16, 1]));
      add(B.eyes, xf(disc(0.027, 6, o.eye || '#4b2a1c'), ex - s * 0.005, 1.572, ez + 0.003, 0, 0, 0, [0.95, 1.2, 1]));
      add(B.eyes, xf(disc(0.008, 4, '#ffffff'), ex + 0.008, 1.588, ez + 0.006));
      add(B.eyes, xf(box(0.082, 0.012, 0.012, '#2a1a16', 0), ex, 1.618, ez, 0, 0, s * -0.06));
      if (o.lid) add(B.eyes, xf(disc(0.05, 7, o.lid), ex, 1.588, ez - 0.002, 0, 0, 0.3, [1.02, 1.05, 1]));
      if (o.lashes) for (let i = 0; i < 4; i++) add(B.eyes, xf(box(0.036 - i * 0.003, 0.009, 0.009, '#1d1210', 0), ex + s * (0.05 - i * 0.016), 1.63 + i * 0.005, ez + 0.006, 0, 0, s * (0.55 + i * 0.32)));
      else if (fem) add(B.eyes, xf(box(0.026, 0.01, 0.01, '#2a1a16', 0), ex + s * 0.046, 1.617, ez, 0, 0, s * 0.35));
    } else {
      add(B.head, xf(box(0.108, 0.062, 0.022, o.glasses, 0), ex, 1.578, ez + 0.008)); add(B.head, xf(box(0.012, 0.014, 0.17, o.glasses, 0), s * 0.152, 1.592, 0.075));
      add(B.head, xf(box(0.03, 0.008, 0.004, '#ffffff', 0), ex - 0.02, 1.592, ez + 0.021, 0, 0, 0.6));
    }
    if (o.brow !== false) add(B.head, xf(box(0.072, 0.016, 0.014, o.browColor || hc, 0), ex, o.angry ? 1.635 : 1.652, ez + 0.004, 0, 0, s * (o.angry ? 0.34 : o.cry ? -0.5 : o.tilt ?? -0.16)));
  }
  if (o.glasses) add(B.head, xf(box(0.04, 0.012, 0.014, o.glasses, 0), 0, 1.588, 0.156));
  add(B.head, xf(cone(0.02, 0.05, 4, skin), 0, 1.525, 0.146, 0.78, 0.25));
  if (o.pout) { for (const s of [1, -1]) add(B.head, xf(ico(0.027, 0, o.pout, 0.06), s * 0.021, 1.489, 0.143, s * 0.3, 0, s * -0.22, [1.35, 0.62, 0.6])); add(B.head, xf(ico(0.034, 0, o.pout, 0.06), 0, 1.468, 0.141, 0.4, 0, 0, [1.4, 0.62, 0.66])); add(B.head, xf(box(0.082, 0.005, 0.01, '#7a1f3a', 0), 0, 1.4795, 0.158)); }
  else if (o.smile && o.jaw) { const h = (r, c) => paint(new THREE.CircleGeometry(r, 7, Math.PI, Math.PI), c, 0); add(B.head, xf(h(0.075, '#8f3a34'), 0.012, 1.507, 0.1535, 0, -0.17, 0.07, [1, 0.72, 1])); add(B.head, xf(h(0.067, '#ffffff'), 0.012, 1.503, 0.1565, 0, -0.17, 0.07, [1, 0.6, 1])); for (const x of [-0.03, -0.01, 0.01, 0.03]) add(B.head, xf(box(0.002, 0.03, 0.002, '#c9d3d8', 0), 0.012 + x, 1.489, 0.161, 0, -0.17, 0.07)); add(B.head, xf(box(0.024, 0.01, 0.01, '#8f3a34', 0), 0.09, 1.517, 0.147, 0.4, 0, 0.75)); }
  else if (o.smile) { const h = (r, c) => paint(new THREE.CircleGeometry(r, 7, Math.PI, Math.PI), c, 0); const q = o.lips ? 1.13 : 1; add(B.head, xf(h(0.06 * q, o.lips || '#a8403f'), 0, 1.5, 0.1455, 0, 0.045, 0, [1, 0.86, 1])); if (o.lips) for (const s of [1, -1]) add(B.head, xf(box(0.068, 0.013, 0.01, o.lips, 0), s * 0.032, 1.503, 0.147, 0, 0, s * -0.12)); add(B.head, xf(h(0.049, '#ffffff'), 0, 1.496, 0.1485, 0, 0.045, 0, [1, 0.62, 1])); }
  else if (!o.cry && o.mouth !== false) { add(B.head, xf(box(0.062, 0.011, 0.01, '#b0574c', 0), 0, 1.472, 0.138)); add(B.head, xf(box(0.02, 0.01, 0.01, '#b0574c', 0), 0.036, 1.477, 0.136, 0, 0, 0.5)); }
  if (o.bindi) add(B.head, xf(disc(0.009, 6, '#b3282d'), 0, 1.635, 0.1475));

  // Hair: faceted slabs
  const cap = (k = 1, y = 0) => { add(B.head, loft([{ y: 1.672 + y, x: 0.166 * k, z: 0.16 * k, oz: -0.012 }, { y: 1.73 + y, x: 0.176 * k, z: 0.176 * k, oz: -0.016 }, { y: 1.815 + y, x: 0.13 * k, z: 0.135 * k, oz: -0.012 }, { y: 1.845 + y, x: 0.05, z: 0.06 }], hc, OCT, 0.11)); };
  const back = (y0, k = 1) => add(B.head, loft([{ y: y0, x: 0.1 * k, z: 0.05, oz: -0.12 }, { y: (y0 + 1.68) / 2, x: 0.155 * k, z: 0.085, oz: -0.105 }, { y: 1.72, x: 0.165, z: 0.1, oz: -0.08 }], hc, OCT, 0.12));
  const fringe = () => { add(B.head, xf(box(0.17, 0.07, 0.05, hc, 0.12), 0.06, 1.725, 0.145, 0, 0.2, -0.24)); add(B.head, xf(box(0.13, 0.06, 0.05, hc, 0.12), -0.09, 1.722, 0.14, 0, 0.2, 0.3)); };
  const locks = (y0) => { for (const s of [1, -1]) add(B.head, loft([{ y: y0, x: 0.018, z: 0.035, ox: s * 0.165, oz: 0.03 }, { y: 1.56, x: 0.034, z: 0.07, ox: s * 0.168, oz: 0.02 }, { y: 1.72, x: 0.03, z: 0.08, ox: s * 0.15, oz: 0.02 }], hc, HEX, 0.12)); };
  switch (o.hair) {
    case 'long': cap(); back(1.18, 1.15); fringe(); locks(1.28); break;
    case 'waves': { // long, loose and parted in the middle: ribbons of hair that zigzag past the shoulders
      const hu = o.hairUp || 0; cap(); back(1.12 + hu, 1.25); for (const s of [1, -1]) [[0.168, 0.02, 1.02, 0.05], [0.142, 0.085, 0.96, 0.044], [0.186, -0.05, 1.05, 0.05], [0.112, 0.118, 1.05, 0.03]].forEach(([x, z, y0, r], i) => { const R = []; for (let k = 0; k <= 7; k++) { const f = k / 7, y = 1.74 + (y0 + hu - 1.74) * f; R.push({ y, x: r * (k === 7 ? 0.25 : 0.8 + 0.35 * Math.sin(k * 1.9 + i)), z: 0.034 * (k === 7 ? 0.3 : 1), ox: s * ((x + (o.hairOpen || 0)) * (0.92 + f * 0.18) + 0.014 * Math.sin(k * 1.7 + i * 2)), oz: z * (1 - f * 0.05) + f * 0.05 + 0.012 * Math.cos(k * 1.6 + i) }); } add(B.head, loft(R, i % 2 ? hc : o.hair2 || '#e9cb8d', HEX, 0.1)); }); break; }
    case 'bob': if (o.hatted) { cap(0.93, -0.03); add(B.head, loft([{ y: 1.4, x: 0.115, z: 0.05, oz: -0.115 }, { y: 1.53, x: 0.17, z: 0.08, oz: -0.095 }, { y: 1.655, x: 0.16, z: 0.09, oz: -0.07 }], hc, OCT, 0.1)); break; } cap(1.04); back(1.42, 1.15); fringe(); locks(1.42); break;
    case 'pony': cap(); back(1.5); if (!o.slick) fringe(); add(B.head, loft([{ y: 1.22, x: 0.02, z: 0.025, oz: -0.25 }, { y: 1.42, x: 0.062, z: 0.06, oz: -0.25 }, { y: 1.64, x: 0.05, z: 0.05, oz: -0.2 }], hc, HEX, 0.12)); break;
    case 'bun': cap(); back(1.5); fringe(); add(B.head, xf(blob(0.09, hc, 0.14, 0), 0, 1.87, -0.09)); break;
    case 'braid': cap(); back(1.5); locks(1.46); for (let i = 0; i < 6; i++) add(B.head, xf(ico(0.046 - i * 0.003, 0, hc, 0.14), 0.02, 1.52 - i * 0.075, -0.19 + i * 0.008, i)); break;
    case 'afro': add(B.head, xf(blob(0.225, hc, 0.09), 0, 1.76, -0.04, 0, 0, 0, [1, 0.86, 0.95])); break;
    case 'fade': add(B.head, loft([{ y: 1.665, x: 0.157, z: 0.15, oz: -0.012 }, { y: 1.75, x: 0.15, z: 0.15, oz: -0.012 }, { y: 1.8, x: 0.1, z: 0.11, oz: -0.01 }], hc, OCT, 0.08)); back(1.52, 0.9); break;
    case 'swoop': cap(1.02, 0.01); back(1.5); add(B.head, xf(box(0.24, 0.09, 0.1, hc, 0.12), 0.02, 1.755, 0.13, 0, -0.35, -0.14)); break;
    case 'flowy': cap(1.12, 0.02); back(1.2, 1.35); add(B.head, xf(box(0.26, 0.1, 0.12, hc, 0.12), 0, 1.79, 0.1, 0, -0.5)); for (let i = 0; i < 6; i++) add(B.head, xf(loft([{ y: 0, x: 0.05, z: 0.045 }, { y: -0.2, x: 0.045, z: 0.035 }, { y: -0.44 - (i % 2) * 0.1, x: 0.01, z: 0.01 }], hc, HEX, 0.12), (i - 2.5) * 0.062, 1.66, -0.15, 0, 0.75 + (i % 3) * 0.14)); break;
    case 'bald': back(1.5, 0.95); for (const s of [1, -1]) add(B.head, xf(box(0.03, 0.09, 0.14, hc, 0.1), s * 0.155, 1.6, -0.05)); break;
    case 'curtain': // parted in the middle, swept down past each temple
      cap(1.04, 0.012); back(1.44, 1.05); for (const s of [1, -1]) [[0.03, 0.085, 0.15, 1.8], [0.075, 0.06, 0.158, 1.79], [0.115, 0.02, 0.15, 1.775]].forEach(([x, dz, z, y], i) => add(B.head, loft([{ y: 1.575 + i * -0.02, x: 0.012, z: 0.022, ox: s * (0.164 + i * 0.004), oz: 0.085 - i * 0.045 }, { y: 1.655, x: 0.034, z: 0.03, ox: s * (0.142 + i * 0.012), oz: 0.115 - i * 0.045 }, { y: 1.735, x: 0.042, z: 0.034, ox: s * (0.085 + i * 0.028), oz: 0.14 - i * 0.04 }, { y: y + 0.005, x: 0.026, z: 0.03, ox: s * (0.028 + i * 0.02), oz: 0.105 - i * 0.05 }], hc, HEX, 0.12))); break;
    case 'tousle': // thick and messy, falling into the eyes
      cap(1.09, 0.02); back(1.45, 1.1); for (const [x, y, z, r] of [[0.07, 1.85, 0.05, 0.085], [-0.08, 1.845, 0.04, 0.09], [0, 1.865, -0.05, 0.095], [0.13, 1.8, -0.02, 0.075], [-0.135, 1.795, -0.02, 0.078], [0.02, 1.835, 0.1, 0.07]]) add(B.head, xf(blob(r, hc, 0.2, 0), x, y, z, x * 9, 0, 0, [1, 0.62, 1])); for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1, L = 0.135 + (i % 3) * 0.022 - Math.abs(u) * 0.01; add(B.head, xf(loft([{ y: -L, x: 0.005, z: 0.006 }, { y: -L * 0.55, x: 0.027, z: 0.016 }, { y: 0, x: 0.038, z: 0.03 }], hc, HEX, 0.16), u * 0.142, 1.802, 0.135 - u * u * 0.062, u * 0.9, -0.12, u * 0.22 + (i % 2 ? 0.2 : -0.16))); } for (const s of [1, -1]) for (const z of [0.05, 0, -0.05]) add(B.head, xf(loft([{ y: -0.15, x: 0.008, z: 0.014 }, { y: 0, x: 0.026, z: 0.04 }], hc, HEX, 0.14), s * 0.172, 1.72, z, 0, 0, s * -0.05)); break;
    case 'quiff': // slicked back at the sides, a wave breaking over the front
      add(B.head, loft([{ y: 1.665, x: 0.158, z: 0.152, oz: -0.014 }, { y: 1.75, x: 0.156, z: 0.156, oz: -0.016 }, { y: 1.815, x: 0.112, z: 0.12, oz: -0.012 }, { y: 1.84, x: 0.05, z: 0.06, oz: -0.012 }], hc, OCT, 0.08)); back(1.5, 0.95); if (o.capped) break;
      for (let i = 0; i < 6; i++) { const u = i / 5 * 2 - 1, e = 1 - Math.abs(u) * 0.25; add(B.head, loft([{ y: 1.735, x: 0.02, z: 0.02, ox: u * 0.112, oz: 0.128 }, { y: 1.8, x: 0.034, z: 0.042, ox: u * 0.12, oz: 0.142 * e }, { y: 1.875 - Math.abs(u) * 0.02, x: 0.036, z: 0.056, ox: u * 0.112 + 0.008, oz: 0.112 * e }, { y: 1.925 - Math.abs(u) * 0.03, x: 0.022, z: 0.05, ox: u * 0.1 + 0.016, oz: 0.05 * e }], i % 2 ? o.hair2 || hc : hc, HEX, 0.1)); } add(B.head, xf(blob(0.15, hc, 0.08, 1, 0.09), 0, 1.795, -0.035, 0, 0.18, 0, [0.98, 0.62, 0.95])); break;
    case 'bombshell': { // teased at the crown, then waves on waves, out past the shoulders
      const flat = o.capped ? 0.75 : 1; cap(1.06, 0.01); if (!o.capped) { add(B.head, xf(blob(0.19, hc, 0.08, 1, 0.09), 0, 1.79, -0.04, 0, 0, 0, [1.12, 0.78, 1])); for (const s of [1, -1]) add(B.head, xf(blob(0.115, o.hair2 || hc, 0.12, 0, 0.08), s * 0.088, 1.845, 0.055, s, 0, 0, [1.05, 0.72, 0.95])); }
      back(1.0, 1.75); for (const s of [1, -1]) [[0.172, 0.06, 1.1, 0.07], [0.215, 0, 1.04, 0.078], [0.228, -0.075, 1, 0.074], [0.155, 0.112, 1.24, 0.045], [0.125, -0.13, 0.98, 0.08]].forEach(([x, z, y0, r], i) => { const R = []; for (let k = 0; k <= 7; k++) { const f = k / 7, y = 1.76 + (y0 - 1.76) * f; R.push({ y, x: r * flat * (k === 7 ? 0.2 : 0.72 + 0.42 * Math.sin(k * 1.75 + i * 1.3) ** 2 + (k ? 0 : -0.25)), z: 0.05 * (k === 7 ? 0.3 : 1), ox: s * (x * (0.8 + Math.sin(Math.min(1, f * 1.5) * Math.PI / 2) * 0.42 * flat) + 0.02 * Math.sin(k * 1.75 + i * 2)), oz: z * (1 - f * 0.1) + 0.016 * Math.cos(k * 1.6 + i) }); } add(B.head, loft(R, i % 2 ? hc : o.hair2 || hc, HEX, 0.09)); }); break; }
    case 'none': break;
    default: cap(); back(1.5); fringe();
  }
  if (o.shades && !o.capped) { const y = o.hair === 'quiff' ? 1.785 : 1.83, z = o.hair === 'quiff' ? 0.186 : 0.165; for (const s of [1, -1]) { add(B.head, xf(cyl(0.05, 0.05, 0.016, 7, o.shades, 0.02), s * 0.06, y, z, 0, Math.PI / 2 - 0.55, 0, [1.12, 1, 0.8])); add(B.head, xf(box(0.034, 0.008, 0.004, '#ffffff', 0), s * 0.06 - 0.012, y + 0.02, z + 0.006, 0, -0.55, 0.5)); add(B.head, xf(box(0.01, 0.012, 0.17, o.rims || o.shades, 0), s * 0.15, y - 0.012, z - 0.095, s * -0.12, 0.1)); } add(B.head, xf(box(0.05, 0.011, 0.012, o.rims || o.shades, 0), 0, y + 0.008, z + 0.004, 0, -0.55)); }
  if (o.beard) { add(B.head, loft([{ y: 1.31, x: 0.045, z: 0.04, oz: 0.085 }, { y: 1.4, x: 0.1, z: 0.085, oz: 0.055 }, { y: 1.452, x: 0.128, z: 0.128, oz: 0.014 }], o.beard, FACE, 0.12)); add(B.head, xf(box(0.11, 0.022, 0.02, o.beard, 0.1), 0, 1.497, 0.146)); for (const s of [1, -1]) add(B.head, xf(box(0.022, 0.12, 0.09, o.beard, 0.1), s * 0.143, 1.5, 0.03)); }
  if (o.hat) add(B.head, xf(makeCap(o.hat[0], o.hat[1], false), 0, 1.69, 0));
  if (o.cane) { add(B.foreR, xf(cyl(0.014, 0.012, 0.86, 5, '#5a3a24'), -(sh + 0.03), 0.42, 0.08)); add(B.foreR, xf(box(0.026, 0.026, 0.12, '#d9b45a'), -(sh + 0.03), 0.85, 0.06)); }

  // Assemble one skinned mesh
  const g = merge(parts.map((p) => p[1].clone()));
  const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); let k = 0;
  for (const [b, q] of parts) for (let i = 0; i < q.attributes.position.count; i++, k++) { if (b !== CLOTH) { si[k * 4] = b; sw[k * 4] = 1; continue; } const v = clamp((0.87 - q.attributes.position.getY(i)) / 0.16, 0, 1); si[k * 4] = B.hips; sw[k * 4] = 1 - v; si[k * 4 + 1] = q.attributes.position.getX(i) > 0 ? B.legL : B.legR; sw[k * 4 + 1] = v; }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const pos = [[0, 0, 0], [0, 0.86, 0], [0, 0.9, 0], [0, 1.4, 0], [sh + 0.02, 1.3, 0], [sh + 0.028, 1.065, 0], [-sh - 0.02, 1.3, 0], [-sh - 0.028, 1.065, 0], [hi * 0.54, 0.84, 0], [hi * 0.54, 0.465, 0], [-hi * 0.54, 0.84, 0], [-hi * 0.54, 0.465, 0], [0, 1.575, 0]];
  const par = [-1, 0, 1, 2, 2, 4, 2, 6, 1, 8, 1, 10, 3];
  const bones = pos.map(() => new THREE.Bone());
  bones.forEach((b, i) => { const p = par[i]; if (p >= 0) { bones[p].add(b); b.position.set(pos[i][0] - pos[p][0], pos[i][1] - pos[p][1], pos[i][2] - pos[p][2]); } });
  const m = new THREE.SkinnedMesh(g, MAT); m.add(bones[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones));
  m.castShadow = true; m.receiveShadow = false;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.5); m.boundingSphere = g.boundingSphere;
  const group = new THREE.Group(); const flat = new THREE.Group(); group.add(flat); flat.add(m); m.scale.setScalar(o.h || 1);
  return new Person(group, flat, m, bones, o);
}

const REST = { spine: [0, 0, 0], head: [0, 0, 0], armL: [0, 0, 0.1], armR: [0, 0, -0.1], foreL: [-0.18, 0, 0], foreR: [-0.18, 0, 0], legL: [0, 0, 0], legR: [0, 0, 0], shinL: [0, 0, 0], shinR: [0, 0, 0] };
export const POSES = {
  sit: { legL: [-1.5, 0, 0.12], legR: [-1.5, 0, -0.12], shinL: [1.45, 0, 0], shinR: [1.45, 0, 0], armL: [-0.55, 0, 0.12], armR: [-0.55, 0, -0.12], foreL: [-1, 0, 0], foreR: [-1, 0, 0], y: -0.38 },
  stool: { legL: [-1.38, 0, 0.1], legR: [-1.38, 0, -0.1], shinL: [1.26, 0, 0], shinR: [1.26, 0, 0], armL: [-0.86, 0, 0.06], armR: [-0.86, 0, -0.06], foreL: [-0.74, 0, -0.12], foreR: [-0.74, 0, 0.12], y: -0.38 },
  lounge: { spine: [0.16, 0, 0], head: [-0.06, 0, 0], legL: [-1.36, 0, 0.34], legR: [-1.36, 0, -0.34], shinL: [1.3, 0, -0.1], shinR: [1.3, 0, 0.1], armL: [-0.52, 0, 0.3], armR: [-0.52, 0, -0.3], foreL: [-0.85, 0, -0.35], foreR: [-0.85, 0, 0.35], y: -0.4 },
  loungewave: { spine: [0.02, 0, 0], legL: [-1.36, 0, 0.34], legR: [-1.36, 0, -0.34], shinL: [1.3, 0, -0.1], shinR: [1.3, 0, 0.1], armL: [-0.52, 0, 0.3], armR: [0, 0, -2.3], foreL: [-0.85, 0, -0.35], foreR: [0, 0, 0.3], y: -0.4 },
  loungegive: { spine: [0.1, 0, 0], legL: [-1.36, 0, 0.34], legR: [-1.36, 0, -0.34], shinL: [1.3, 0, -0.1], shinR: [1.3, 0, 0.1], armL: [-0.52, 0, 0.3], armR: [-1.05, 0, 0.1], foreL: [-0.85, 0, -0.35], foreR: [-0.35, 0, 0.1], y: -0.4 },
  drive: { legL: [-1.4, 0, 0.1], legR: [-1.4, 0, -0.1], shinL: [0.9, 0, 0], shinR: [0.9, 0, 0], armL: [-1.1, 0, 0.05], armR: [-1.1, 0, -0.05], foreL: [-0.5, 0, 0], foreR: [-0.5, 0, 0], y: -0.6 },
  steer: { spine: [-0.07, 0, 0], legL: [-1.55, 0, 0.08], legR: [-1.55, 0, -0.08], shinL: [0.55, 0, 0], shinR: [0.55, 0, 0], armL: [-1.1, 0, 0.05], armR: [-1.1, 0, -0.05], foreL: [-0.5, 0, 0], foreR: [-0.5, 0, 0], y: -0.38 }, // hands go on the wheel in wheelman.js
  star: { armL: [0, 0, 1.35], armR: [0, 0, -1.35], foreL: [0, 0, 0.2], foreR: [0, 0, -0.2], legL: [0, 0, 0.5], legR: [0, 0, -0.5] },
  spin: { armL: [0, 0, 1.5], armR: [0, 0, -1.5], foreL: [0, 0, 0.06], foreR: [0, 0, -0.06], legL: [0, 0, 0.09], legR: [0, 0, -0.09] },
  wave: { armR: [0, 0, -2.5], foreR: [0, 0, 0.3] },
  waveL: { armL: [0, 0, 2.5], foreL: [0, 0, -0.3] },
  drink: { armR: [-1.1, 0, 0.2], foreR: [-1.7, 0, 0] },
  shake: { armL: [-0.95, 0, -0.3], armR: [-0.95, 0, 0.3], foreL: [-1.2, 0, 0], foreR: [-1.2, 0, 0] },
  hold: { armR: [-0.7, 0, 0], foreR: [-0.9, 0, 0] },
  push: { armL: [-1, 0, 0.05], armR: [-1, 0, -0.05], foreL: [-0.45, 0, 0], foreR: [-0.45, 0, 0] },
  phone: { armR: [-0.5, 0, 0.15], foreR: [-2, 0, 0], head: [0.25, 0, 0] },
  handL: { armL: [0, 0, 0.42] }, handR: { armR: [0, 0, -0.42] },
  cross: { armL: [-0.7, 0, -0.4], armR: [-0.7, 0, 0.4], foreL: [-1.5, 0, 0], foreR: [-1.5, 0, 0] },
  sitwave: { legL: [-1.5, 0, 0.12], legR: [-1.5, 0, -0.12], shinL: [1.45, 0, 0], shinR: [1.45, 0, 0], armL: [-0.55, 0, 0.12], armR: [0, 0, -2.4], foreL: [-1, 0, 0], foreR: [0, 0, 0.3], y: -0.38 },
  jump: { spine: [0.12, 0, 0], armL: [-0.4, 0, 1.9], armR: [-0.4, 0, -1.9], foreL: [-0.5, 0, 0], foreR: [-0.5, 0, 0], legL: [-1.35, 0, 0.1], legR: [-0.55, 0, -0.1], shinL: [1.5, 0, 0], shinR: [1.3, 0, 0] },
  kneel: { spine: [0.32, 0, 0], head: [0.3, 0, 0], armL: [-1.05, 0, -0.12], armR: [-1.05, 0, 0.12], foreL: [-0.55, 0, 0], foreR: [-0.55, 0, 0], legL: [-1.5, 0, 0.08], legR: [0.1, 0, -0.05], shinL: [1.5, 0, 0], shinR: [1.5, 0, 0], y: -0.42 },
  rage: { spine: [0.1, 0, 0], head: [-0.15, 0, 0], armL: [-2.3, 0, 0.35], armR: [-2.3, 0, -0.35], foreL: [-0.6, 0, 0], foreR: [-0.6, 0, 0] },
  point: { armR: [-1.5, 0, 0.1], foreR: [-0.12, 0, 0], armL: [0.25, 0, 0.55], foreL: [-1.3, 0, -0.5] },
  sob: { spine: [0.06, 0, 0], armL: [-1.35, 0, -0.3], armR: [-1.35, 0, 0.3], foreL: [-1.55, 0, 0], foreR: [-1.55, 0, 0] },
  cheer: { armL: [-0.2, 0, 2.5], armR: [-0.2, 0, -2.5], foreL: [0, 0, 0.2], foreR: [0, 0, -0.2] },
  give: { armR: [-1.15, 0, 0.12], foreR: [-0.25, 0, 0] },
  pat: { spine: [0.14, 0, 0], head: [0.28, 0, 0], armR: [-1.42, 0, 0.22], foreR: [-0.12, 0, 0] },
  petdog: { spine: [0.5, 0, 0], head: [0.22, 0, 0], armL: [-0.5, 0, 0.1], armR: [-1.1, 0, 0.16], foreL: [-1.1, 0, 0], foreR: [-0.2, 0, 0], legL: [-1.5, 0, 0.08], legR: [0.1, 0, -0.05], shinL: [1.5, 0, 0], shinR: [1.5, 0, 0], y: -0.42 },
  ski: { spine: [0.36, 0, 0], head: [-0.28, 0, 0], armL: [-0.6, 0, 0.2], armR: [-0.6, 0, -0.2], foreL: [-0.8, 0, 0], foreR: [-0.8, 0, 0], legL: [-0.72, 0, 0], legR: [-0.72, 0, 0], shinL: [0.72, 0, 0], shinR: [0.72, 0, 0], y: -0.055 },
  knee: { spine: [0.16, 0, 0], head: [0.2, 0, 0], armL: [-0.95, 0, 0.12], armR: [-0.35, 0, -0.2], foreL: [-0.7, 0, -0.3], foreR: [-0.5, 0, 0.1], legL: [-1.5, 0, 0.1], legR: [0.1, 0, -0.05], shinL: [1.5, 0, 0], shinR: [1.5, 0, 0], y: -0.42 },
  bike: { armL: [-0.95, 0, 0.18], armR: [-0.95, 0, -0.18], foreL: [-0.55, 0, -0.1], foreR: [-0.55, 0, 0.1] }, // the legs are worked out in ebike.js
  scoot: { spine: [0.14, 0, 0], head: [-0.08, 0, 0], armL: [-0.95, 0, 0.18], armR: [-0.95, 0, -0.18], foreL: [-0.55, 0, -0.1], foreR: [-0.55, 0, 0.1], legL: [-0.36, 0, 0.03], legR: [0.14, 0, -0.03], shinL: [0.36, 0, 0], shinR: [0.2, 0, 0], y: -0.03 },
  scoothiL: { spine: [0.03, 0, 0], head: [-0.03, 0, 0], armL: [0, 0, 2.5], foreL: [0, 0, -0.3], armR: [-0.95, 0, -0.18], foreR: [-0.55, 0, 0.1], legL: [-0.02, 0, 0.3], shinL: [0.03, 0, -0.06], legR: [-0.9, 0, -0.05], shinR: [1.62, 0, 0], y: -0.28 }, // stopped, one foot down on that side, waving
  scoothiR: { spine: [0.03, 0, 0], head: [-0.03, 0, 0], armR: [0, 0, -2.5], foreR: [0, 0, 0.3], armL: [-0.95, 0, 0.18], foreL: [-0.55, 0, -0.1], legR: [-0.02, 0, -0.3], shinR: [0.03, 0, 0.06], legL: [-0.9, 0, 0.05], shinL: [1.62, 0, 0], y: -0.28 },
  think: { armR: [-0.7, 0, 0.35], foreR: [-2.1, 0, 0], head: [-0.12, 0.2, 0.08] },
};

const PALM = new THREE.Vector3(0, -0.29, 0.012), [_t, _u, _p, _e, _v, _f] = Array.from({ length: 6 }, () => new THREE.Vector3()), [_qa, _qi, _qf] = Array.from({ length: 3 }, () => new THREE.Quaternion());
// How high to lift someone so their thighs rest on a seat whose top is at y
export const seatY = (p, y) => y - 0.388 * (p.o.h || 1);
export class Person {
  constructor(group, flat, m, bones, o) { Object.assign(this, { group, flat, mesh: m, bones, o }); this.ph = Math.random() * 6; this.blink = Math.random() * 4; this.poseName = null; this.speed = 0; this.t = Math.random() * 9; this.amp = 0; this.hipY = bones[1].position.y; group.userData.person = this; }
  get pos() { return this.group.position; }
  bone(n) { return this.bones[B[n]]; }
  pose(name, snap) { this.poseName = name; if (snap) for (let i = 0; i < 40; i++) this.update(0.05, 0); return this; }
  // Lean a joint (or lift the body) for this frame only. Taken off again before the next one, so it looks the same at 30, 60 or 120 frames a second
  nudge(name, x = 0, y = 0, z = 0) { const r = this.bone(name).rotation; r.x += x; r.y += y; r.z += z; (this.nudged ||= []).push([r, x, y, z]); }
  lift(y) { const q = this.bone('hips').position; q.y += y; (this.nudged ||= []).push([q, 0, y, 0]); }
  update(dt, speed = 0) {
    if (this.nudged?.length) { for (const [r, x, y, z] of this.nudged) { r.x -= x; r.y -= y; r.z -= z; } this.nudged.length = 0; }
    this.t += dt; this.speed = speed; this.ph += dt * (2.2 + speed * 1.75) * (speed > 0.05 ? 1 : 0);
    if (this.onStep) { const n = Math.floor((this.ph - 1.75) / Math.PI); if (n !== this.foot) { if (this.foot !== undefined && speed > 0.4) this.onStep(speed); this.foot = n; } } // a foot lands each half cycle
    this.amp = lerp(this.amp, speed > 0.05 ? clamp(0.35 + speed * 0.11, 0, 1) : 0, Math.min(1, dt * 10));
    const A = this.amp, s = Math.sin(this.ph), c = Math.cos(this.ph), P = this.poseName ? POSES[this.poseName] : null, run = clamp((speed - 3) / 3, 0, 1), D = this.o.splay || 0;
    const w = {
      spine: [A * (0.05 + run * 0.16), s * 0.1 * A, 0], head: [-A * run * 0.1 + Math.sin(this.t * 1.1) * 0.02, -s * 0.06 * A + Math.sin(this.t * 0.6) * 0.05 * (1 - A), 0],
      armL: [s * 0.75 * A, 0, 0.1 + D], armR: [-s * 0.75 * A, 0, -0.1 - D], foreL: [-0.18 - A * (0.25 + run * 1), 0, 0], foreR: [-0.18 - A * (0.25 + run * 1), 0, 0],
      legL: [-s * 0.72 * A, 0, 0], legR: [s * 0.72 * A, 0, 0], shinL: [Math.max(0, c) * 1.05 * A + 0.04, 0, 0], shinR: [Math.max(0, -c) * 1.05 * A + 0.04, 0, 0],
    };
    if (this.carry && !P) { w.armR = [-s * 0.3 * A, 0, -0.2]; w.foreR = [-0.06, 0, 0.1]; } if (this.carryL && !P) { w.armL = [s * 0.3 * A, 0, 0.2]; w.foreL = [-0.06, 0, -0.1]; } // bag in hand: arm hangs, barely swings
    const k = Math.min(1, dt * 14);
    const bd = this.board?.on && this.board, hug = bd && (bd.side > 0 ? { armL: [s * 0.05 * A, 0, 0.44], foreL: [-0.05, 0, -0.4] } : { armR: [-s * 0.05 * A, 0, -0.44], foreR: [-0.05, 0, 0.4] }); // surfboard under one arm
    for (const n in REST) { const b = this.bone(n), t = (hug && hug[n]) || (P && P[n]) || w[n]; b.rotation.x = lerp(b.rotation.x, t[0], k); b.rotation.y = lerp(b.rotation.y, t[1], k); b.rotation.z = lerp(b.rotation.z, t[2], k); }
    const h = this.bone('hips'); h.position.y = lerp(h.position.y, this.hipY + (P && P.y ? P.y : -Math.abs(s) * 0.035 * A + Math.sin(this.t * 2) * 0.004), k);
    if (['wave', 'sitwave', 'loungewave', 'scoothiR', 'motoR'].includes(this.poseName)) this.bone('foreR').rotation.z = 0.3 + Math.sin(this.t * 11) * 0.45;
    if (this.poseName === 'waveL' || this.poseName === 'scoothiL' || this.poseName === 'motoL') this.bone('foreL').rotation.z = -0.3 + Math.sin(this.t * 11) * 0.45;
    if (this.poseName === 'petdog') { this.bone('armR').rotation.x = -1.02 + Math.sin(this.t * 10) * 0.13; this.bone('armR').rotation.z = 0.16 + Math.sin(this.t * 5) * 0.12; }
    if (this.poseName === 'pat') this.bone('armR').rotation.x = -1.42 + Math.sin(this.t * 9) * 0.14;
    if (this.poseName === 'shake' && !this.reach) { const q = Math.sin(this.t * 26) * 0.28; this.bone('foreL').rotation.x = -1.2 + q; this.bone('foreR').rotation.x = -1.2 + q; }
    if (this.poseName === 'rage') { const q = Math.sin(this.t * 15) * 0.4; this.bone('foreL').rotation.x = -0.7 + q; this.bone('foreR').rotation.x = -0.7 - q; this.bone('head').rotation.y = Math.sin(this.t * 9) * 0.14; }
    if (this.reach) for (const q of ['L', 'R']) if (this.reach[q]) this.grab(q, this.reach[q]);
    this.blink -= dt; if (this.blink < 0) this.blink = 1.5 + Math.random() * 3.5; this.bone('eyes').scale.y = this.blink < 0.12 ? 0.12 : 1;
    this.swag?.(); this.after?.(dt); this.board?.update(dt);
  }
  // Put a palm on a point in the world: shoulder, elbow and wrist worked out as a two-bone reach, elbow dropping down and out
  grab(q, target, w = 1) {
    const arm = this.bone('arm' + q), fore = this.bone('fore' + q), sp = this.bone('spine'), side = q === 'L' ? 1 : -1; sp.updateWorldMatrix(true, false);
    const S = arm.position, T = sp.worldToLocal(_t.copy(target)), up = fore.position, a = up.length(), b = PALM.length(), u = _u.copy(T).sub(S), d = clamp(u.length(), 0.08, a + b - 0.004); u.normalize();
    const c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), pole = _p.set(side * 0.55, -0.8, -0.35); pole.addScaledVector(u, -pole.dot(u)).normalize();
    const e = _e.copy(u).multiplyScalar(c).addScaledVector(pole, Math.sqrt(1 - c * c)), qa = _qa.setFromUnitVectors(_v.copy(up).normalize(), e), f = _f.copy(u).multiplyScalar(d).addScaledVector(e, -a).normalize().applyQuaternion(_qi.copy(qa).invert());
    arm.quaternion.slerp(qa, w); fore.quaternion.slerp(_qf.setFromUnitVectors(_v.copy(PALM).normalize(), f), w);
  }
  palm(q, out = new THREE.Vector3()) { return this.bone('fore' + q).localToWorld(out.copy(PALM)); }
  setCap(c) { this.cap?.removeFromParent(); const m = c.isObject3D ? c : new THREE.Mesh(c, MAT); m.castShadow = true; m.position.y = 0.29; this.bone('head').add(m); this.cap = m; return m; }
}

// ---------- Wardrobe ----------
export const TRAVELER_LOOKS = {
  KENYA: {
    m: { skin: '#6b4430', hair: 'fade', hairColor: '#1d1614', h: 1.07, w: 0.92, topColor: '#23262b', shuka: '#c2342f', bottomColor: '#c9a86c', shoes: 'boots', shoeColor: '#e5602f', eye: '#2a1710' },
    f: { skin: '#744a34', fem: true, hair: 'afro', hairColor: '#231815', h: 1.03, topColor: '#f2b33d', sleeves: 'short', scarf: '#c2342f', bottom: 'wide', bottomColor: '#2f7a5f', shoeColor: '#e5602f', earrings: '#f2c14e', eye: '#2a1710' },
  },
  KOREA: {
    m: { skin: '#f0c7a2', hair: 'swoop', hairColor: '#1f1a1c', h: 1.0, w: 0.98, topColor: '#d9d3c4', coat: true, under: '#20242c', bottom: 'wide', bottomColor: '#2b2f3a', shoeColor: '#f4f4f0', sole: '#d9d9d2', eye: '#2a1a15' },
    f: { skin: '#f4cfae', fem: true, hair: 'bob', hairColor: '#2a1d1c', h: 0.95, topColor: '#b7a6dd', bottom: 'skirt', bottomColor: '#3a3f55', shoes: 'boots', shoeColor: '#f4f4f0', sole: '#d9d9d2', eye: '#2a1a15' },
  },
  INDIA: {
    m: { skin: '#a8714a', hair: 'short', hairColor: '#1c1513', h: 1.0, w: 1.08, belly: 0.02, topColor: '#f6efe0', kurta: true, vest: '#d9742b', bottomColor: '#f0e6d2', shoeColor: '#7a3f22', beard: '#241a17', eye: '#2a1710' },
    f: { skin: '#b07a52', fem: true, hair: 'braid', hairColor: '#1c1513', h: 0.97, topColor: '#d43f7a', sleeves: 'short', kurta: true, sash: '#f2a33a', bottomColor: '#2a7f86', shoeColor: '#e0a63e', earrings: '#f2c14e', bindi: true, eye: '#2a1710' },
  },
  // Los Angeles, turned all the way up
  LA: {
    m: { skin: '#cf8a55', hair: 'quiff', hairColor: '#d9ac55', hair2: '#eac778', browColor: '#8a6230', h: 1.08, w: 1.06, vee: true, arms: 1.42, splay: 0.2, jaw: '#a8683c', smile: true, tilt: 0.12, topColor: '#7fd0c4', sleeves: 'short', popped: '#6cc0b4', chain: '#f2c14e', watch: '#f2c14e', shades: '#23303f', rims: '#f2c14e', bottom: 'shorts', bottomColor: '#faf6ea', belt: '#8a4f2a', shoeColor: '#8a4f2a', sole: '#f4f1ea', eye: '#3f8fb5' },
    f: { skin: '#dd9d6b', fem: true, hair: 'bombshell', hairColor: '#e9c56a', hair2: '#f6e0a0', browColor: '#9a6c34', h: 1.03, curve: true, splay: 0.16, topColor: '#f0559a', zip: '#f2d27a', trim: '#d63f84', stripe: '#fff1f6', bottom: 'wide', bottomColor: '#f0559a', shoeColor: '#fbf6ee', sole: '#f2c14e', hoops: '#f2c14e', pout: '#e8306f', lashes: true, tilt: 0.14, lid: '#a9d4e6', shades: '#3a2440', rims: '#f7f2ea', chain: '#f2c14e', eye: '#3f9f8f' },
  },
  BLAKE: { m: { make: 'blake', skin: '#f0c1a4', hair: 'tousle', hairColor: '#241814', browColor: '#1d1411', eye: '#5b6a63', topColor: '#fbfaf6', cuff: '#fbfaf6', belt: '#4a2a1f', bottomColor: '#1c1c21', shoeColor: '#1d1d20', sole: '#ecebe6', mouth: false, brow: false, h: 1.13, w: 1.0 } },
};
const SK = ['#f1c9a5', '#e8b48c', '#d9a077', '#b9805a', '#8a5a40'], HR = ['#e6c77f', '#4a3228', '#2a1d1a', '#8a5a34', '#c9c4bc', '#a34b2a'];
export function randomLocal() {
  const fem = Math.random() < 0.55, R = (a) => a[Math.floor(Math.random() * a.length)];
  return makePerson({ fem, skin: R(SK), hair: fem ? R(['long', 'bob', 'pony', 'bun']) : R(['short', 'swoop', 'fade', 'bald']), hairColor: R(HR), h: rr(0.93, 1.06), w: rr(0.9, 1.15), topColor: R(['#f4f1ea', '#a9cbe0', '#f2f0ea', '#2f3e55', '#e8d27a', '#8fb58a', '#e8697a']), sleeves: R(['short', 'long']), bottom: fem ? R(['skirt', 'pants', 'shorts', 'wide']) : R(['pants', 'shorts']), bottomColor: R(['#e9e1cf', '#4a5568', '#2f3e55', '#c9b48c', '#f4f1ea']), shoeColor: R(['#f4f4f0', '#a5683f', '#3a2d2a']), glasses: Math.random() < 0.35 ? '#26211f' : null, hat: Math.random() < 0.15 ? ['#f4eee0', '#27466b'] : null });
}
export function fancy() {
  const fem = Math.random() < 0.5, R = (a) => a[Math.floor(Math.random() * a.length)];
  return makePerson(fem ? { fem, skin: R(SK), hair: R(['long', 'bob', 'bun']), hairColor: R(HR), topColor: R(['#17171a', '#17171a', '#1d1a22', '#5b1620']), sleeves: R(['none', 'long']), bottom: 'dress', bottomColor: '#17171a', shoeColor: '#111', earrings: '#f2dc9a', smile: Math.random() < 0.5 }
    : { skin: R(SK), hair: R(['short', 'swoop', 'bald', 'fade']), hairColor: R(HR), topColor: R(['#17171a', '#1b1d24', '#202024']), under: '#ffffff', tie: R(['#17171a', '#7a1f27', '#27466b']), cuff: '#ffffff', bottomColor: '#17171a', shoeColor: '#111', w: rr(0.95, 1.18), belly: rr(0, 0.04) });
}

// ---------- Dogs ----------
export function makeDog(o = {}) {
  const c = o.color || '#c98a4a', c2 = o.color2 || c, s = o.s || 1, L = o.len || 1, fluff = o.fluff;
  const g = new THREE.Group(), body = [];
  const legH = o.leg || 0.2, by = legH + 0.1;
  if (fluff) { body.push(xf(blob(0.17, c, 0.14), 0, by, 0, 0, 0, 0, [0.9, 0.9, 1.3 * L]), xf(blob(0.12, c, 0.14), 0, by + 0.2, 0.25 * L), xf(blob(0.075, c, 0.1, 0), 0, by + 0.33, 0.23 * L)); }
  else body.push(xf(loft([{ y: -0.26 * L, x: 0.085, z: 0.09 }, { y: 0, x: 0.095, z: 0.1 }, { y: 0.24 * L, x: 0.1, z: 0.12 }], c, OCT, 0.08), 0, by, 0, 0, Math.PI / 2), xf(loft([{ y: -0.08, x: 0.075, z: 0.08 }, { y: 0.09, x: 0.095, z: 0.085 }], c2, OCT, 0.08), 0, by + 0.2, 0.3 * L));
  const hz = (fluff ? 0.25 : 0.3) * L, hy = by + 0.19;
  body.push(xf(box(0.07, 0.06, 0.12, c2), 0, hy - 0.03, hz + 0.12), xf(box(0.035, 0.03, 0.03, '#1b1514'), 0, hy - 0.005, hz + 0.185));
  for (const k of [1, -1]) { body.push(xf(box(0.022, 0.026, 0.012, '#1b1514', 0), k * 0.045, hy + 0.035, hz + 0.095)); body.push(xf(box(0.03, o.ears === 'up' ? 0.1 : 0.13, 0.06, o.ear || c), k * 0.1, hy + (o.ears === 'up' ? 0.12 : -0.01), hz, 0, 0, k * (o.ears === 'up' ? -0.2 : 0.25))); }
  if (o.tongue !== false) body.push(xf(box(0.03, 0.008, 0.05, '#e8788a', 0), 0, hy - 0.065, hz + 0.16, 0, 0.5));
  if (o.collar) body.push(xf(cyl(0.085, 0.09, 0.035, 8, o.collar), 0, by + 0.1, hz - 0.03, 0, 0.6));
  g.add(mesh(body));
  const leg = (x, z) => xf(box(0.05, legH + 0.05, 0.055, fluff ? c : c2, 0.08), x, 0, z);
  const a = new THREE.Group(), b = new THREE.Group();
  a.add(mesh([leg(0.065, 0.17 * L), leg(-0.065, -0.17 * L)].map((q) => xf(q, 0, -legH / 2, 0)))); b.add(mesh([leg(-0.065, 0.17 * L), leg(0.065, -0.17 * L)].map((q) => xf(q, 0, -legH / 2, 0))));
  a.position.y = b.position.y = legH; g.add(a, b);
  const tail = new THREE.Group(); tail.add(mesh([xf(box(0.04, 0.2, 0.04, c), 0, 0.09, 0, 0, -0.5)])); tail.position.set(0, by + 0.05, -0.24 * L); g.add(tail);
  g.scale.setScalar(s); g.userData.dog = true;
  let t = Math.random() * 9;
  return { group: g, update(dt, sp = 1) { t += dt; a.rotation.x = Math.sin(t * 14) * 0.5 * Math.min(1, sp); b.rotation.x = -a.rotation.x; tail.rotation.z = Math.sin(t * 16) * 0.6; g.children[0].position.y = Math.abs(Math.sin(t * 14)) * 0.02 * sp; } };
}
export const DOG_TYPES = [
  { color: '#f4efe6', fluff: true, s: 0.85 }, { color: '#c98a4a', s: 0.9, len: 1.35, leg: 0.1 }, { color: '#e0b06a', s: 1.55, leg: 0.24 },
  { color: '#2a2524', color2: '#a5683f', s: 0.8, ears: 'up' }, { color: '#d9c3a0', fluff: true, s: 1.2 }, { color: '#f0e4d0', ear: '#8a5a34', s: 1.0 }, { color: '#8f8b88', s: 1.8, leg: 0.3 },
];
