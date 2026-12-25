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
// Luke's three, all shaken: espresso martini, whiskey sour, spicy margarita. `lip`: rim height and radius, for drinking from
const CLEAR = new THREE.MeshStandardMaterial({ color: '#e9f6f4', transparent: true, opacity: 0.3, roughness: 0.08, metalness: 0.1, depthWrite: false, flatShading: true, side: THREE.DoubleSide });
export const LIPS = [[0.2, 0.09], [0.13, 0.062], [0.13, 0.062]];
export function makeCocktail(i) {
  const g = new THREE.Group(), l = [], open = (a, b, h, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 10, 1, true), CLEAR); m.position.y = y; g.add(m); };
  if (i === 0) { l.push(xf(cyl(0.052, 0.056, 0.012, 10, '#e6f0ee'), 0, 0.006, 0), xf(cyl(0.008, 0.009, 0.09, 6, '#e6f0ee'), 0, 0.055, 0), xf(cyl(0.083, 0.02, 0.075, 10, '#2b1610'), 0, 0.137, 0), xf(cyl(0.085, 0.083, 0.016, 10, '#d9b98c', 0.05), 0, 0.182, 0)); for (let k = 0; k < 3; k++) { const a = k * 2.09; l.push(xf(ico(0.013, 0, '#24120c'), Math.cos(a) * 0.018, 0.194, Math.sin(a) * 0.018, a, 0, 0, [1.3, 0.55, 0.8])); } open(0.092, 0.018, 0.09, 0.155); }
  else { const sour = i === 1; l.push(xf(cyl(0.055, 0.05, 0.02, 10, '#dfeae8'), 0, 0.01, 0), xf(cyl(0.056, 0.051, sour ? 0.062 : 0.08, 10, sour ? '#e2a43a' : '#c9d86f'), 0, sour ? 0.05 : 0.06, 0)); open(0.061, 0.053, 0.125, 0.066);
    if (sour) { l.push(xf(cyl(0.057, 0.056, 0.03, 10, '#fff8ea', 0.03), 0, 0.096, 0), xf(ico(0.02, 0, '#7a1420'), 0.022, 0.12, 0.012), xf(box(0.09, 0.005, 0.005, '#c9a05a'), 0.02, 0.126, 0.012, 0.6)); for (let k = 0; k < 4; k++) l.push(xf(cyl(0.006, 0.006, 0.004, 5, '#8a2a18'), -0.03 + k * 0.013, 0.113, -0.022 + (k % 2) * 0.012)); }
    else { l.push(xf(cyl(0.064, 0.063, 0.012, 10, '#c8452a', 0.16), 0, 0.128, 0)); for (const [x, y, z, r] of [[-0.018, 0.092, 0.014, 0.4], [0.022, 0.098, -0.014, 1.1], [0, 0.104, 0.022, 2]]) l.push(xf(box(0.034, 0.034, 0.034, '#eef7f2', 0.04), x, y, z, r, 0.3)); l.push(xf(cyl(0.024, 0.024, 0.008, 8, '#4f8a35'), 0.012, 0.126, -0.004, 0, 0.35), xf(cyl(0.013, 0.013, 0.01, 6, '#dfeec0'), 0.012, 0.127, -0.004, 0, 0.35), xf(cyl(0.036, 0.036, 0.01, 9, '#7fae3c'), 0.064, 0.14, 0, 0, Math.PI / 2, 0.15)); } }
  g.add(mesh(l, MAT_SHINY)); return g;
}
export function makeSandwich() {
  const g = new THREE.Group(); g.add(mesh([xf(cyl(0.24, 0.19, 0.025, 10, '#fdfaf2', 0.02), 0, 0.012, 0), ...Array.from({ length: 7 }, (_, i) => xf(box(0.02, 0.02, 0.13, '#e8b450', 0.12), -0.15 + rr(-0.03, 0.03), 0.04 + (i % 3) * 0.018, 0.02 + rr(-0.05, 0.05), rr(-0.7, 0.7)))]));
  const slices = []; for (let i = 0; i < 3; i++) { const z = (i - 1) * 0.055, k = i === 1 ? 1 : 0.86; const s = mesh([xf(loft([{ y: 0, x: 0.085 * k, z: 0.028 }, { y: 0.03, x: 0.092 * k, z: 0.028 }], '#d99a4a', HEX), 0.05, 0.03, z), xf(box(0.2 * k, 0.012, 0.055, '#7fae3c', 0.1), 0.05, 0.068, z), xf(box(0.215 * k, 0.045, 0.055, '#b96a2a', 0.16), 0.05, 0.097, z), xf(box(0.19 * k, 0.016, 0.055, '#f2e2c0', 0.05), 0.05, 0.128, z), xf(loft([{ y: 0, x: 0.095 * k, z: 0.028 }, { y: 0.035, x: 0.088 * k, z: 0.028 }, { y: 0.06, x: 0.05 * k, z: 0.028 }], '#e2a552', HEX), 0.05, 0.136, z)]); g.add(s); slices.push(s); }
  g.userData.slices = slices; return g;
}
