// The James purse. One size, one color, one strap. Soft enough to fall asleep on, plain enough to cost what it costs.
import * as THREE from 'three';
import { box, cyl, loft, xf, mesh, smooth, clamp } from './geo.js';

const C = '#a18a6f', C2 = '#8f795f', IN = '#4a3d31', V3 = THREE.Vector3, UP = new V3(0, 1, 0);
const SEC = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2; return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.75]; }).reverse();
// A slouch: the ends ride up, the middle hangs, and the leather folds where it has to
const slouch = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = Math.abs(x) / 0.2, k = clamp(y / 0.27, 0, 1); p.setXYZ(i, x, y + 0.085 * u * u * k - 0.02 * (1 - u) * k, z * (1 + 0.09 * Math.sin(x * 46 + y * 9) * k) + 0.007 * Math.sin(x * 60 - y * 22) * Math.sign(z) * smooth(k * 2)); } g.computeVertexNormals(); return g; };
export function makePurse(m) {
  const g = new THREE.Group(), l = [], H = 0.52;
  l.push(slouch(loft([{ y: 0, x: 0.12, z: 0.05 }, { y: 0.012, x: 0.158, z: 0.075 }, { y: 0.06, x: 0.196, z: 0.096 }, { y: 0.115, x: 0.212, z: 0.094 }, { y: 0.17, x: 0.211, z: 0.076 }, { y: 0.225, x: 0.202, z: 0.05 }, { y: 0.262, x: 0.194, z: 0.031 }], C, SEC, 0.035)));
  l.push(slouch(loft([{ y: 0.2625, x: 0.186, z: 0.024 }, { y: 0.264, x: 0.186, z: 0.024 }], IN, SEC, 0))); // the dark inside
  // One wide strap, cut in one piece with the bag, a little twist in it at the top
  const N = 20, P = (i) => { const a = i / N * Math.PI; return new V3(-Math.cos(a) * 0.186, 0.315 + Math.sin(a) ** 0.75 * (H - 0.315), 0); };
  for (let i = 0; i < N; i++) { const a = P(i), b = P(i + 1), d = b.clone().sub(a), t = Math.abs(i + 0.5 - N / 2) / (N / 2), q = box(0.007, d.length() * 1.14, 0.034 + t * 0.022, i % 5 ? C : C2, 0.025); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); l.push(xf(q, (a.x + b.x) / 2, (a.y + b.y) / 2, 0)); }
  for (const s of [1, -1]) l.push(xf(box(0.018, 0.055, 0.05, C2, 0.02), s * 0.187, 0.322, 0, 0, 0, -s * 0.12)); // where it folds over
  l.push(xf(box(0.046, 0.026, 0.003, C2, 0.01), 0.055, 0.2, 0.074, 0, -0.36), xf(cyl(0.0032, 0.0032, 0.003, 6, '#6f5d49', 0), 0.0385, 0.2, 0.0765, 0, Math.PI / 2 - 0.36)); for (let i = 0; i < 5; i++) l.push(xf(box(0.0032, 0.005, 0.001, '#6a5946', 0), 0.049 + i * 0.0058, 0.2, 0.0762, 0, -0.36)); // a name too small to read, on purpose
  g.add(mesh(l, m)); return { g, H, wide: 0.44, grip() {} };
}
