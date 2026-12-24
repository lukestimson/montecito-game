// The drinks and the sandwich.
import * as THREE from 'three';
import { box, cyl, cone, ico, blob, loft, xf, mesh, rr, MAT_SHINY, HEX } from './geo.js';

// ---------- Drinks and the sandwich ----------
export function makeDrink(i) {
  const l = [], glass = '#e6f0ee';
  if (i === 0) l.push(xf(cyl(0.05, 0.055, 0.012, 8, glass), 0, 0.006, 0), xf(cyl(0.01, 0.01, 0.08, 5, glass), 0, 0.05, 0), xf(cyl(0.085, 0.035, 0.08, 8, '#cfe07a'), 0, 0.13, 0), xf(cyl(0.09, 0.087, 0.014, 8, '#ffffff'), 0, 0.175, 0), xf(cyl(0.035, 0.035, 0.01, 7, '#7fae3c'), 0.085, 0.19, 0, 0, Math.PI / 2));
  if (i === 1) l.push(xf(cyl(0.05, 0.055, 0.012, 8, glass), 0, 0.006, 0), xf(cyl(0.008, 0.008, 0.12, 5, glass), 0, 0.065, 0), xf(cyl(0.1, 0.008, 0.095, 8, '#dbe8dc'), 0, 0.17, 0), xf(ico(0.02, 0, '#7f9a3c'), 0.02, 0.225, 0), xf(box(0.15, 0.006, 0.006, '#d9b45a'), 0.02, 0.228, 0, 0, 0, 0.2));
  if (i === 2) l.push(xf(cyl(0.05, 0.055, 0.02, 8, glass), 0, 0.01, 0), xf(loft([{ y: 0.03, x: 0.03, z: 0.03 }, { y: 0.1, x: 0.055, z: 0.055 }, { y: 0.16, x: 0.045, z: 0.045 }, { y: 0.25, x: 0.065, z: 0.065 }], '#ffe9a3'), 0, 0, 0), xf(blob(0.05, '#fffdf4', 0.15, 0), 0, 0.26, 0), xf(cone(0.08, 0.05, 7, '#ef6a4a'), 0.06, 0.36, 0, 0, 0, -0.4), xf(box(0.006, 0.14, 0.006, '#7a5238'), 0.045, 0.3, 0, 0, 0, -0.4), xf(box(0.05, 0.07, 0.015, '#f2b33d'), -0.06, 0.27, 0, 0, 0, 0.4));
  return mesh(l, MAT_SHINY);
}
export function makeSandwich() {
  const g = new THREE.Group(); g.add(mesh([xf(cyl(0.24, 0.19, 0.025, 10, '#fdfaf2', 0.02), 0, 0.012, 0), ...Array.from({ length: 7 }, (_, i) => xf(box(0.02, 0.02, 0.13, '#e8b450', 0.12), -0.15 + rr(-0.03, 0.03), 0.04 + (i % 3) * 0.018, 0.02 + rr(-0.05, 0.05), rr(-0.7, 0.7)))]));
  const slices = []; for (let i = 0; i < 3; i++) { const z = (i - 1) * 0.055, k = i === 1 ? 1 : 0.86; const s = mesh([xf(loft([{ y: 0, x: 0.085 * k, z: 0.028 }, { y: 0.03, x: 0.092 * k, z: 0.028 }], '#d99a4a', HEX), 0.05, 0.03, z), xf(box(0.2 * k, 0.012, 0.055, '#7fae3c', 0.1), 0.05, 0.068, z), xf(box(0.215 * k, 0.045, 0.055, '#b96a2a', 0.16), 0.05, 0.097, z), xf(box(0.19 * k, 0.016, 0.055, '#f2e2c0', 0.05), 0.05, 0.128, z), xf(loft([{ y: 0, x: 0.095 * k, z: 0.028 }, { y: 0.035, x: 0.088 * k, z: 0.028 }, { y: 0.06, x: 0.05 * k, z: 0.028 }], '#e2a552', HEX), 0.05, 0.136, z)]); g.add(s); slices.push(s); }
  g.userData.slices = slices; return g;
}
