// Charlie's motorcycle: a red Honda sport bike with blue and white stripes, and Charlie himself, white leathers from helmet to boots.
// +x is the rider's left, +z is ahead, heights are from the ground. The whole front end turns with the bars.
import * as THREE from 'three';
import { box, cyl, ico, loft, xf, mesh, paint, textPlane, HEX, OCT, MAT, MAT_SHINY, MAT_GLOW } from './geo.js';
import { panel, strut } from './exotics.js';
import { makePerson, POSES } from './people.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), RED = '#d8162c', BLUE = '#2a3aa6', WHITE = '#f4f4f1', INK = '#17181b', DK = '#26282c', STEEL = '#aeb4b9', TURN = Math.PI / 2;
// Where a rider's feet would be if they were standing up through the saddle: taller people sink further
export const seat = (h = 1) => ({ y: 0.915 - 0.79 * h, z: -0.36 });
export const RADIUS = 0.315;

function wheel(z, w, front) {
  const g = new THREE.Group(), t = [], s = [], ring = (r, tube, c, x = 0) => xf(paint(new THREE.TorusGeometry(r, tube, 5, 22), c, 0.05), x, 0, 0, TURN), R = RADIUS;
  // A round, slick tyre, open in the middle, with a red line round the rim and five split spokes
  const lathe = (pts, c) => { const q = new THREE.LatheGeometry(pts.map(([r, x]) => new THREE.Vector2(r, x * w)), 22); q.deleteAttribute('uv'); q.deleteAttribute('normal'); return xf(paint(q, c, 0.05), 0, 0, 0, 0, 0, TURN); };
  t.push(lathe([[R - 0.092, -0.38], [R - 0.075, -0.46], [R - 0.03, -0.45], [R - 0.006, -0.24], [R, 0], [R - 0.006, 0.24], [R - 0.03, 0.45], [R - 0.075, 0.46], [R - 0.092, 0.38]], '#1b1c1f'), lathe([[R - 0.092, 0.38], [R - 0.108, 0.3], [R - 0.108, -0.3], [R - 0.092, -0.38]], DK));
  for (const k of [1, -1]) { t.push(ring(R - 0.089, 0.007, RED, k * w * 0.44)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; for (const e of [0.24, -0.24]) t.push(strut([k * w * 0.18, Math.cos(a) * 0.04, Math.sin(a) * 0.04], [k * w * 0.27, Math.cos(a + e) * (R - 0.104), Math.sin(a + e) * (R - 0.104)], 0.024, DK)); } }
  t.push(xf(cyl(0.05, 0.05, w * 0.9, 9, INK), 0, 0, 0, 0, 0, TURN));
  for (const k of front ? [1, -1] : [-1]) { const x = k * (w * 0.5 + 0.022), r = front ? 0.155 : 0.12; s.push(xf(paint(new THREE.RingGeometry(r * 0.66, r, 20), STEEL, 0.08), x + k * 0.003, 0, 0, k * TURN), xf(paint(new THREE.RingGeometry(r * 0.66, r, 20), '#7d8388', 0.08), x - k * 0.003, 0, 0, -k * TURN)); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; t.push(xf(cyl(0.009, 0.009, 0.009, 5, '#3a3d42', 0), x, Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84, 0, 0, TURN), xf(box(0.006, r * 0.42, 0.014, i % 2 ? '#8a6a3a' : INK, 0), x, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, 0, a)); } }
  g.add(mesh(t), mesh(s, MAT_SHINY)); g.position.set(0, R, z); return g;
}

export function makeBike() {
  const g = new THREE.Group(), body = [], dark = [], shine = [], glow = [], Z0 = 0.74, Z1 = -0.7, both = (f) => [1, -1].forEach(f), side = (pts, c, l = body) => both((s) => l.push(panel(pts.map(([x, y, z]) => [x * s, y, z]), c)));
  // ---------- The fairing, one painted facet at a time ----------
  const P = {
    n0: [0.0, 0.965, 0.79], n1: [0.105, 0.965, 0.705], n2: [0, 1.03, 0.6], n3: [0.15, 1.02, 0.58], l0: [0.0, 0.905, 0.815], l1: [0.15, 0.905, 0.665], l2: [0.0, 0.815, 0.765], l3: [0.145, 0.815, 0.655], c0: [0, 0.74, 0.7], c1: [0.12, 0.755, 0.62],
    a0: [0.205, 1.015, 0.4], a1: [0.215, 0.915, 0.27], a2: [0.21, 0.925, 0.5], w0: [0.2, 0.86, 0.53], w1: [0.22, 0.85, 0.31], w2: [0.16, 0.77, 0.62], w3: [0.215, 0.785, 0.42], b1: [0.225, 0.83, 0.17], b2: [0.225, 0.745, 0.22], b3: [0.21, 0.7, 0.42], b4: [0.17, 0.715, 0.57], t1: [0.22, 0.825, 0.07], t2: [0.22, 0.73, 0.1],
    r1: [0.18, 0.61, 0.5], r2: [0.21, 0.6, 0.36], r3: [0.215, 0.62, 0.13], s1: [0.185, 0.53, 0.44], s2: [0.205, 0.51, 0.34], s3: [0.21, 0.55, 0.11], q1: [0.185, 0.39, 0.38], q2: [0.2, 0.37, 0.28], q3: [0.2, 0.41, 0.09], h1: [0.14, 0.235, 0.34], h2: [0.14, 0.175, 0.2], h3: [0.13, 0.18, -0.2], h4: [0.15, 0.275, -0.24], h5: [0.18, 0.3, -0.02],
  }, f = (names, c) => side(names.split(' ').map((k) => P[k]), c);
  f('n0 n1 n3 n2', RED); f('n1 l1 w0 a2 n3', RED); f('n0 l0 l1 n1', RED); f('n3 a2 a1 a0', RED); f('a2 w0 w1 a1', RED); f('l1 l3 w2 w0', RED); f('l2 c0 c1 l3', RED); f('l3 c1 w2', RED);
  f('w0 w2 w3 w1', WHITE); f('w1 w3 b3 b2 b1', BLUE); f('w3 w2 b4 b3', BLUE); f('b1 b2 t2 t1', WHITE); f('a1 w1 b1 t1', RED); f('w2 c1 b4', RED);
  f('b4 r1 r2 b3', RED); f('b3 r2 r3 t2 b2', RED); f('r1 s1 s2 r2', BLUE); f('r2 s2 s3 r3', WHITE); f('s1 q1 q2 s2', RED); f('s2 q2 q3 s3', RED); f('q1 h1 h2 h5 q2', RED); f('q2 h5 q3', RED); f('h5 h2 h3 h4', RED); side([P.h2, P.h1, [0, 0.215, 0.36], [0, 0.155, 0.2]], RED); side([P.h2, P.h3, [0, 0.16, -0.2], [0, 0.155, 0.2]], INK);
  // Eyes: two slanted lamps under a dark brow, and running lights along the bottom of each
  side([P.l0, P.l1, P.l3, P.l2], INK, dark); both((s) => { glow.push(panel([[s * 0.022, 0.888, 0.812], [s * 0.128, 0.888, 0.697], [s * 0.118, 0.85, 0.698], [s * 0.026, 0.838, 0.797]], '#fff3cf', 0), panel([[s * 0.028, 0.83, 0.795], [s * 0.12, 0.84, 0.694], [s * 0.118, 0.832, 0.692], [s * 0.028, 0.82, 0.789]], '#ffb45a', 0)); });
  // Screen, smoked
  side([[0, 1.03, 0.605], [0.145, 1.022, 0.575], [0.135, 1.13, 0.44], [0, 1.155, 0.47]], '#4b535c', shine); side([[0, 1.155, 0.47], [0.135, 1.13, 0.44], [0.105, 1.21, 0.33], [0, 1.24, 0.35]], '#5a636d', shine);
  // Mirrors
  both((s) => { dark.push(strut([s * 0.14, 1.03, 0.56], [s * 0.3, 1.17, 0.47], 0.022, INK), xf(loft([{ y: -0.085, x: 0.03, z: 0.014 }, { y: 0, x: 0.05, z: 0.026 }, { y: 0.085, x: 0.034, z: 0.016 }], INK, HEX, 0.05), s * 0.345, 1.19, 0.46, s * 0.15, 0, TURN)); glow.push(xf(box(0.145, 0.06, 0.004, '#cfe0ea', 0), s * 0.345, 1.19, 0.43, s * 0.15)); });
  // ---------- Tank, seat, tail ----------
  const T = [[0.17, 0.98, 0.3, 0.12, 1.03], [0.19, 1.0, 0.16, 0.135, 1.09], [0.19, 0.98, 0.0, 0.13, 1.085], [0.15, 0.95, -0.14, 0.1, 1.0], [0.1, 0.91, -0.22, 0.07, 0.93]]; // out at the knees, narrow at the seat
  for (let i = 0; i < 4; i++) { const [a, b, z, c, d] = T[i], [a2, b2, z2, c2, d2] = T[i + 1], lo = 0.86; side([[c, d, z], [c2, d2, z2], [0, d2 + 0.02, z2], [0, d + 0.02, z]], RED); side([[a, b, z], [a2, b2, z2], [c2, d2, z2], [c, d, z]], RED); const m = (p, q, k) => p.map((v, n) => v + (q[n] - v) * k), A = [a, b, z], B = [a2, b2, z2], C = [a2 * 0.8, lo, z2], D = [a * 0.92, lo, z]; if (i < 3) { side([A, B, m(B, C, 0.42), m(A, D, 0.42)], i < 2 ? BLUE : RED); side([m(A, D, 0.42), m(B, C, 0.42), m(B, C, 0.62), m(A, D, 0.62)], i < 2 ? WHITE : RED); side([m(A, D, 0.62), m(B, C, 0.62), C, D], RED); } else side([A, B, C, D], RED); }
  side([[0, 1.05, 0.3], [0.12, 1.03, 0.3], [0.17, 0.98, 0.3], [0.156, 0.86, 0.3], [0, 0.86, 0.3]], INK, dark); shine.push(xf(cyl(0.042, 0.042, 0.012, 10, STEEL), 0, 1.112, 0.09));
  dark.push(loft([{ y: 0, x: 0.08, z: 0.05 }, { y: 0.11, x: 0.12, z: 0.045 }, { y: 0.3, x: 0.13, z: 0.04 }, { y: 0.37, x: 0.1, z: 0.05, oz: -0.03 }], '#202226', OCT, 0.04)); xf(dark.at(-1), 0, 0.86, -0.19, 0, -TURN); // the saddle
  dark.push(xf(loft([{ y: 0, x: 0.09, z: 0.04 }, { y: 0.16, x: 0.075, z: 0.034 }, { y: 0.24, x: 0.04, z: 0.02 }], '#202226', OCT, 0.04), 0, 0.975, -0.55, 0, -TURN - 0.2)); // and the bit for a passenger
  side([[0.13, 0.88, -0.3], [0.135, 0.93, -0.5], [0.06, 1.045, -0.92], [0.055, 1.0, -0.9], [0.12, 0.83, -0.5]], RED); side([[0.135, 0.93, -0.5], [0.105, 0.985, -0.56], [0.05, 1.05, -0.86], [0.06, 1.045, -0.92]], RED); side([[0, 1.052, -0.84], [0.05, 1.05, -0.86], [0.06, 1.045, -0.92], [0, 1.045, -0.94]], RED); side([[0.12, 0.83, -0.5], [0.055, 1.0, -0.9], [0, 1.0, -0.9], [0, 0.82, -0.5]], INK, dark);
  glow.push(xf(box(0.1, 0.03, 0.012, '#ff2a1c', 0), 0, 1.022, -0.925, 0, 0.1)); // tail light
  // Plate, on its stalk
  dark.push(strut([0, 0.98, -0.86], [0, 0.72, -1.0], 0.035, INK), xf(box(0.22, 0.125, 0.012, '#fbfaf5', 0), 0, 0.7, -1.02, 0, 0.3)); both((s) => { dark.push(strut([0, 0.8, -0.96], [s * 0.12, 0.8, -0.96], 0.014, INK)); glow.push(xf(ico(0.02, 0, '#ff9a2a', 0), s * 0.13, 0.8, -0.96)); });
  // ---------- Engine, frame, swingarm ----------
  dark.push(xf(box(0.26, 0.24, 0.32, '#33363b', 0.1), 0, 0.44, 0.02), xf(box(0.25, 0.26, 0.2, '#3b3e44', 0.1), 0, 0.62, 0.12, 0, -0.3), xf(box(0.2, 0.24, 0.42, '#202226'), 0, 0.76, 0.0), xf(box(0.22, 0.3, 0.03, '#0f1012'), 0, 0.52, 0.34, 0, -0.12)); both((s) => { dark.push(strut([s * 0.13, 0.9, 0.34], [s * 0.14, 0.72, -0.12], 0.06, INK), strut([s * 0.14, 0.72, -0.12], [s * 0.12, 0.36, -0.2], 0.075, INK), strut([s * 0.1, 0.8, -0.14], [s * 0.1, 0.93, -0.55], 0.032, INK)); shine.push(xf(cyl(0.085, 0.085, 0.03, 10, '#4a4e55'), s * 0.14, 0.45, 0.02, 0, 0, TURN), xf(cyl(0.045, 0.045, 0.036, 9, '#8b9197'), s * 0.142, 0.45, 0.02, 0, 0, TURN), xf(cyl(0.05, 0.05, 0.03, 9, '#4a4e55'), s * 0.135, 0.42, -0.13, 0, 0, TURN)); });
  for (let i = 0; i < 5; i++) shine.push(xf(box(0.262, 0.009, 0.19, '#5a5f66', 0.05), 0, 0.55 + i * 0.03, 0.14 - i * 0.008, 0, -0.3)); for (let i = 0; i < 4; i++) shine.push(strut([-0.09 + i * 0.06, 0.56, 0.24], [-0.07 + i * 0.045, 0.26, 0.2], 0.026, '#b08a5a')); // pipes, swept across the front
  both((s) => { dark.push(strut([s * 0.09, 0.42, -0.16], [s * 0.125, 0.4, -0.42], 0.075, '#1e2023'), strut([s * 0.125, 0.4, -0.42], [s * 0.13, 0.315, Z1], 0.055, '#1e2023')); shine.push(xf(cyl(0.028, 0.028, 0.03, 8, STEEL), s * 0.16, 0.315, Z1, 0, 0, TURN), strut([s * 0.13, 0.5, -0.13], [s * 0.2, 0.385, -0.2], 0.03, STEEL), xf(cyl(0.015, 0.015, 0.1, 7, STEEL), s * 0.245, 0.385, -0.2, 0, 0, TURN), strut([s * 0.11, 0.86, -0.5], [s * 0.16, 0.55, -0.42], 0.02, STEEL), strut([s * 0.11, 0.86, -0.32], [s * 0.16, 0.55, -0.42], 0.02, STEEL)); });
  { const n = 14; for (let i = 0; i < n; i++) for (const y of [0.052, -0.052]) dark.push(xf(box(0.012, 0.013, 0.03, i % 2 ? '#6d7278' : '#3a3d42', 0), 0.095, 0.37 + (0.315 - 0.37) * i / n + y, -0.2 + (Z1 + 0.2) * i / n, 0, -0.1)); } // chain
  shine.push(xf(loft([{ y: 0, x: 0.045, z: 0.05 }, { y: 0.1, x: 0.06, z: 0.065 }, { y: 0.34, x: 0.06, z: 0.07 }, { y: 0.38, x: 0.045, z: 0.05 }], '#9da3a8', HEX, 0.06), -0.13, 0.25, -0.12, 0, -TURN + 0.18)); dark.push(xf(cyl(0.032, 0.032, 0.02, 8, '#0c0d0f', 0), -0.13, 0.315, -0.505, 0, -TURN + 0.18)); // muffler
  for (let i = 0; i < 4; i++) { const q = (n, x) => { const a = -0.15 - n * 0.32; return [x, RADIUS + Math.cos(a) * 0.345, Z1 - Math.sin(a) * 0.345]; }; dark.push(panel([q(i, -0.08), q(i + 1, -0.09), q(i + 1, 0.09), q(i, 0.08)], INK)); } both((s) => dark.push(strut([s * 0.09, 0.42, -0.4], [s * 0.085, 0.53, -0.43], 0.02, INK))); dark.push(strut([0.02, 0.44, -0.3], [0.02, 0.76, -0.24], 0.04, '#c23a2a')); // hugger, spring
  g.add(mesh(body, MAT_SHINY), mesh(dark), mesh(shine, MAT_SHINY), mesh(glow, MAT_GLOW, false, false));
  const stand = new THREE.Group(); stand.add(mesh([strut([0, 0, 0], [0.1, -0.29, 0.02], 0.022, INK), xf(box(0.05, 0.014, 0.05, INK), 0.105, -0.295, 0.02)])); stand.position.set(0.13, 0.31, -0.06); g.add(stand);

  // ---------- Front end ----------
  const C = V3(0, 0.98, 0.49), axis = V3(0, 0.98 - RADIUS, 0.49 - Z0).normalize(), steer = new THREE.Group(), rig = new THREE.Group(), F = [], S = [], front = wheel(Z0, 0.125, true), back = wheel(Z1, 0.19, false); steer.position.copy(C); rig.position.copy(C).negate(); steer.add(rig); g.add(steer, back);
  both((s) => {
    S.push(strut([s * 0.1, RADIUS + 0.02, Z0 - 0.02], [s * 0.1, 0.62, 0.625], 0.046, STEEL)); F.push(strut([s * 0.1, 0.6, 0.632], [s * 0.095, 1.0, 0.482], 0.06, INK), xf(box(0.03, 0.09, 0.06, DK), s * 0.108, 0.42, Z0 - 0.1, 0, 0.3)); S.push(xf(cyl(0.018, 0.018, 0.02, 6, '#c9862a'), s * 0.13, 0.44, Z0 - 0.09, 0, 0, TURN));
    F.push(strut([s * 0.09, 0.985, 0.47], [s * 0.19, 1.0, 0.42], 0.03, INK), strut([s * 0.19, 1.0, 0.42], [s * 0.36, 0.975, 0.35], 0.034, '#0f1012'), strut([s * 0.21, 0.995, 0.47], [s * 0.35, 0.965, 0.425], 0.013, STEEL), xf(box(0.05, 0.05, 0.05, DK), s * 0.205, 1.01, 0.42, s * 0.4)); S.push(xf(cyl(0.02, 0.02, 0.02, 7, STEEL), s * 0.368, 0.973, 0.347, s * 0.4, 0, TURN));
    // Fender: hugging the tyre, over the top and down behind
    const a0 = -0.75, a1 = 1.05, n = 5, at = (i, w, r) => { const a = a0 + (a1 - a0) * i / n; return [s * w, RADIUS + Math.cos(a) * r, Z0 - Math.sin(a) * r]; }; for (let i = 0; i < n; i++) { const w = i === 0 ? 0.03 : 0.062, w2 = i === n - 1 ? 0.05 : 0.062; F.push(panel([at(i, 0, 0.368), at(i + 1, 0, 0.368), at(i + 1, w2, 0.352), at(i, w, 0.352)], RED), panel([at(i, w, 0.352), at(i + 1, w2, 0.352), at(i + 1, w2 + 0.022, 0.29), at(i, w + 0.022, 0.29)], RED)); } F.push(panel([[s * 0.084, 0.6, 0.66], [s * 0.128, 0.55, 0.66], [s * 0.125, 0.36, Z0 - 0.03], [s * 0.084, 0.42, Z0 + 0.03]], RED));
  });
  F.push(xf(box(0.24, 0.035, 0.09, DK), 0, 1.0, 0.475, 0, -0.35), xf(box(0.24, 0.035, 0.08, DK), 0, 0.86, 0.53, 0, -0.35)); rig.add(front, mesh(F), mesh(S, MAT_SHINY)); steer.updateMatrixWorld(true);

  // ---------- Dash: how fast, and a lot of lights ----------
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 72; const x = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.096), new THREE.MeshBasicMaterial({ map: tex })), pod = mesh([xf(box(0.19, 0.115, 0.02, INK, 0), 0, 0, -0.012)]); let last = -1;
  const mph = (v) => { const n = Math.round(Math.abs(v) * 3.4); if (n === last) return; last = n; x.fillStyle = '#0c1116'; x.fillRect(0, 0, 128, 72); for (let i = 0; i < 14; i++) { x.fillStyle = i < Math.min(14, n / 9 + 2) ? (i > 10 ? '#ff4a2a' : '#8fe3ff') : '#22303a'; x.fillRect(6 + i * 8.4, 6, 6, 9); } x.textAlign = 'center'; x.fillStyle = '#f4f4f0'; x.font = '700 42px "Barlow Condensed", sans-serif'; x.fillText(String(n), 52, 56); x.fillStyle = '#9fb4c2'; x.font = '600 17px "Barlow Condensed", sans-serif'; x.fillText('MPH', 100, 56); tex.needsUpdate = true; }; mph(0);
  { const d = new THREE.Group(); d.add(dash, pod); d.position.set(0, 1.075, 0.47); d.rotation.set(0.62, Math.PI, 0, 'YXZ'); d.rotation.x = -0.62; g.add(d); }
  // Badges
  const sign = (t, h, c, x0, y, z, tilt = 0, lean = 0) => both((s) => { const m = textPlane(t, h, { color: c, font: "'Arial Black', Arial, sans-serif", weight: 900, pad: 6 }); m.position.set(s * x0, y, z); m.rotation.set(0, s * TURN, 0); m.rotateY(s * lean); m.rotateZ(s * tilt); g.add(m); });
  sign('HONDA', 0.075, WHITE, 0.168, 0.232, 0.02, 0, 0.0); sign('CBR', 0.075, INK, 0.222, 0.825, 0.435, 0, -0.12); sign('HONDA', 0.036, WHITE, 0.194, 1.0, 0.08);
  { const m = textPlane('CHARLIE', 0.062, { color: '#23408e', font: "'Arial Black', Arial, sans-serif", weight: 900, pad: 4 }); m.position.set(0, 0.698, -1.028); m.rotation.set(-0.3, Math.PI, 0, 'YXZ'); m.scale.x = Math.min(1, 0.2 / m.geometry.parameters.width); g.add(m); }

  const grip = V3(0, 0, 0); return { group: g, stand, mph, front, back,
    turn(a) { steer.quaternion.setFromAxisAngle(axis, a); }, roll(d) { front.rotation.x += d / RADIUS; back.rotation.x += d / RADIUS; },
    // Where a hand goes, in the world. s: 1 for the left one
    bar(s, v) { grip.set(s * 0.29, 0.995, 0.375); return rig.localToWorld(v.copy(grip)); } };
}

// In the saddle: chest down over the tank, knees in, feet back on the pegs. motohi: stopped, one boot on the ground, waving with that side
POSES.moto = { spine: [0.62, 0, 0], head: [-0.48, 0, 0], armL: [-1.1, 0, 0.2], armR: [-1.1, 0, -0.2], foreL: [-0.4, 0, 0], foreR: [-0.4, 0, 0], legL: [-1.12, 0, 0.3], legR: [-1.12, 0, -0.3], shinL: [1.72, 0, -0.12], shinR: [1.72, 0, 0.12], y: 0 };
POSES.motoL = { ...POSES.moto, spine: [0.16, 0, 0], head: [-0.1, 0, 0], armL: [0, 0, 2.5], foreL: [0, 0, -0.3], legL: [-0.1, 0, 0.42], shinL: [0.12, 0, -0.2] };
POSES.motoR = { ...POSES.moto, spine: [0.16, 0, 0], head: [-0.1, 0, 0], armR: [0, 0, -2.5], foreR: [0, 0, 0.3], legR: [-0.1, 0, -0.42], shinR: [0.12, 0, 0.2] };

// Charlie: white leathers with black panels, white gloves, white boots, and a white helmet with the visor down. Nobody has seen his face since he bought the bike
export function makeCharlie() {
  const W = '#f1f1ee', K = '#17181b', p = makePerson({ skin: K, hair: 'none', brow: false, mouth: false, topColor: W, cuff: W, bottomColor: W, shoeColor: W, sole: K, shoes: 'boots', arms: 1.1, h: 1.05, w: 1.04 }), on = (b, l, m) => p.bone(b).add(mesh(l, m));
  // Helmet: a shell round the head, chin bar, black visor, vents, a spoiler. It hides the face completely
  on('head', [loft([{ y: -0.075, x: 0.13, z: 0.15, oz: 0.02 }, { y: 0.0, x: 0.185, z: 0.21, oz: 0.02 }, { y: 0.1, x: 0.208, z: 0.225, oz: 0.008 }, { y: 0.26, x: 0.212, z: 0.23, oz: -0.004 }, { y: 0.37, x: 0.185, z: 0.2, oz: -0.012 }, { y: 0.45, x: 0.115, z: 0.13, oz: -0.02 }, { y: 0.475, x: 0.04, z: 0.05, oz: -0.02 }], W, OCT, 0.02), xf(loft([{ y: -0.05, x: 0.075, z: 0.04 }, { y: 0.02, x: 0.13, z: 0.05 }, { y: 0.075, x: 0.14, z: 0.04 }], W, HEX, 0.02), 0, 0.02, 0.225), xf(box(0.09, 0.02, 0.02, K), 0, 0.035, 0.274), xf(box(0.09, 0.024, 0.03, K), 0, 0.424, 0.1, 0, 0.62), xf(box(0.17, 0.035, 0.09, W, 0.02), 0, 0.385, -0.185, 0, 0.5), loft([{ y: -0.1, x: 0.11, z: 0.12 }, { y: -0.05, x: 0.125, z: 0.13, oz: 0.01 }], K, OCT, 0.02)], MAT_SHINY);
  const vis = [], E = [[-0.965, -0.2], [-1, 0.4], [-0.62, 1], [0.62, 1], [1, 0.4], [0.965, -0.2]], at = ([x, z], y) => [x * 0.2135, y, z * 0.2305 + 0.004]; for (let i = 0; i < 5; i++) { const lo = (q) => (Math.abs(q[1]) < 0.3 ? 0.15 : Math.abs(q[1]) < 0.5 ? 0.108 : 0.1), hi = (q) => (Math.abs(q[1]) < 0.3 ? 0.225 : 0.272), A = E[i], B = E[i + 1]; vis.push(panel([at(A, lo(A)), at(B, lo(B)), at(B, hi(B)), at(A, hi(A))], '#0d0e11', 0.12)); } for (const s of [1, -1]) vis.push(xf(cyl(0.03, 0.03, 0.014, 8, '#2a2c30'), s * 0.211, 0.187, -0.05, 0, 0, TURN)); on('head', vis, MAT_SHINY);
  const tag = textPlane('SHOEI', 0.034, { color: K, font: "'Arial Black', Arial, sans-serif", weight: 900, pad: 4 }); tag.position.set(0, 0.318, 0.229); tag.rotation.x = -0.2; p.bone('head').add(tag);
  // Jacket: high collar, zip, black side panels, a speed hump, and hard caps on the shoulders with a black line round them
  const l = [loft([{ y: 0.38, x: 0.105, z: 0.095 }, { y: 0.475, x: 0.088, z: 0.085 }], W, OCT, 0.02), xf(box(0.012, 0.36, 0.012, K, 0), 0, 0.22, 0.123, 0, -0.04), xf(loft([{ y: -0.13, x: 0.03, z: 0.012 }, { y: 0, x: 0.07, z: 0.045 }, { y: 0.12, x: 0.045, z: 0.03 }], W, HEX, 0.02), 0, 0.36, -0.11, 0, 0.12), loft([{ y: -0.02, x: 0.163, z: 0.121 }, { y: 0.025, x: 0.16, z: 0.118 }], K, OCT, 0.02)]; for (const s of [1, -1]) l.push(xf(box(0.016, 0.24, 0.085, K, 0.02), s * 0.178, 0.2, -0.01, 0, 0, s * -0.16), xf(box(0.05, 0.045, 0.01, K, 0), s * 0.1, 0.375, 0.09, s * 0.3, -0.4)); on('spine', l);
  for (const [q, s] of [['L', 1], ['R', -1]]) {
    on('arm' + q, [xf(ico(0.078, 0, K, 0.02), s * 0.022, 0.0, 0, 0.4, 0, 0, [0.96, 1.02, 1.08]), xf(ico(0.08, 0, W, 0.03), s * 0.03, 0.012, 0, 0.4, 0, 0, [0.92, 0.94, 1]), xf(box(0.012, 0.19, 0.03, K, 0), s * 0.052, -0.13, -0.02, 0, 0, s * 0.05)]);
    // Gauntlets with black knuckles, over hands that would otherwise be the wrong color
    on('fore' + q, [loft([{ y: -0.355, x: 0.03, z: 0.044 }, { y: -0.27, x: 0.04, z: 0.058 }, { y: -0.21, x: 0.043, z: 0.05 }, { y: -0.13, x: 0.056, z: 0.06 }], W, HEX, 0.03), xf(box(0.026, 0.066, 0.028, W, 0.03), s * -0.014, -0.262, 0.055, 0, -0.5), loft([{ y: -0.215, x: 0.047, z: 0.054 }, { y: -0.195, x: 0.049, z: 0.056 }], K, HEX, 0), ...[-0.03, -0.01, 0.01, 0.03].map((z) => xf(box(0.012, 0.05, 0.012, K, 0), s * 0.036, -0.305, z)), xf(ico(0.05, 0, W, 0.03), s * 0.006, 0, -0.022, 0, 0, 0, [0.9, 1.2, 0.9])]);
    on('leg' + q, [xf(box(0.012, 0.3, 0.028, K, 0), s * 0.084, -0.17, -0.01, 0, 0, s * -0.05)]);
    // Knee cups, sliders, and boots that mean business
    on('shin' + q, [xf(loft([{ y: -0.12, x: 0.045, z: 0.02 }, { y: 0, x: 0.066, z: 0.034 }, { y: 0.07, x: 0.05, z: 0.022 }], W, HEX, 0.03), 0, 0.01, 0.058), xf(box(0.02, 0.11, 0.045, K, 0), s * 0.066, -0.06, 0.02), loft([{ y: -0.36, x: 0.06, z: 0.068 }, { y: -0.2, x: 0.074, z: 0.082, oz: -0.004 }, { y: -0.17, x: 0.07, z: 0.078 }], W, HEX, 0.03), loft([{ y: -0.178, x: 0.074, z: 0.082 }, { y: -0.16, x: 0.074, z: 0.082 }], K, HEX, 0), xf(box(0.012, 0.12, 0.022, K, 0), s * 0.07, -0.27, 0.01, 0, 0.3), xf(box(0.062, 0.02, 0.06, K, 0), 0, -0.35, 0.05, 0, 0.4)]);
  } return p;
}
