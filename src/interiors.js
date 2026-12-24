// The Baja Vault, the drinks and the sandwich.
import * as THREE from 'three';
import { box, cyl, cone, ico, blob, loft, xf, mesh, rr, pick, clamp, MAT, MAT_SHINY, MAT_GLOW, HEX, paint } from './geo.js';
import { makeCap } from './people.js';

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

// ---------- Baja Vault: a dark room, one bulb, far too many blue caps ----------
export function makeVault() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0b0908'); scene.fog = new THREE.Fog('#0b0908', 4, 9);
  scene.add(new THREE.HemisphereLight('#6a7088', '#1a1412', 0.6));
  const bulb = new THREE.Group(); const pl = new THREE.PointLight('#ffe0b4', 14, 8, 1.7); pl.castShadow = true; pl.shadow.mapSize.set(512, 512); pl.shadow.bias = -0.004; pl.position.y = -0.85; bulb.add(pl, mesh([xf(box(0.012, 0.8, 0.012, '#111'), 0, -0.4, 0), xf(cyl(0.03, 0.03, 0.06, 6, '#2a2a2a'), 0, -0.8, 0)], MAT, false), mesh([xf(ico(0.055, 0, '#fff0c4', 0), 0, -0.87, 0)], MAT_GLOW, false, false)); bulb.position.set(0, 2.55, -0.6); scene.add(bulb);
  const L = [xf(box(4, 0.1, 5, '#5e564c', 0.1), 0, -0.05, -0.4), xf(box(4, 2.6, 0.1, '#7a6f61', 0.08), 0, 1.3, -2.8), xf(box(0.1, 2.6, 5, '#73685b', 0.08), -1.95, 1.3, -0.4), xf(box(0.1, 2.6, 5, '#73685b', 0.08), 1.95, 1.3, -0.4), xf(box(4, 0.1, 5, '#4a4239', 0.08), 0, 2.62, -0.4)];
  for (const y of [0.95, 1.65]) L.push(xf(box(3.6, 0.05, 0.55, '#8a6446', 0.12), 0, y, -2.45)); for (const x of [-1.75, 0, 1.75]) L.push(xf(box(0.06, 2, 0.06, '#5a4332'), x, 1, -2.2));
  L.push(xf(cyl(0.045, 0.045, 4, 6, '#8c9195'), -1.8, 2.3, -0.4, 0, Math.PI / 2)); for (const [x, z] of [[-1.3, 0.9], [1.35, 0.6]]) L.push(xf(box(0.8, 0.5, 0.6, '#b98a55', 0.08), x, 0.25, z, rr(-0.3, 0.3)), xf(box(0.38, 0.02, 0.62, '#a5774a'), x + 0.42, 0.55, z, 0.2, 0, -0.5));
  scene.add(mesh(L));
  const geos = [makeCap('#2a66b8', '#214f93', false), makeCap('#3b7fd6', '#2a66b8', false), makeCap('#f4eee0', '#27466b', true)], N = [150, 90, 42]; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
  geos.forEach((g, k) => { const im = new THREE.InstancedMesh(g, MAT, N[k]); im.castShadow = im.receiveShadow = true; for (let i = 0; i < N[k]; i++) { const r = Math.random(); let x, y, z; if (r < 0.28) { x = rr(-1.65, 1.65); y = pick([1, 1.7]) + rr(0, 0.16); z = -2.42 + rr(-0.12, 0.14); } else { const c = pick([[-0.95, -1.45, 0.95], [0.85, -1.55, 1.1], [0.1, -1.75, 0.75], [-1.3, -0.2, 0.45], [1.35, -0.45, 0.55]]), a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * 0.72; x = clamp(c[0] + Math.cos(a) * q, -1.75, 1.75); z = c[1] + Math.sin(a) * q * 0.75; y = Math.max(0, c[2] * (1 - q / 0.78) * Math.random() ** 0.35); } E.set(rr(-0.7, 0.7), rr(0, 6.28), rr(-0.7, 0.7)); M.compose(P.set(x, y, z), Q.setFromEuler(E), S); im.setMatrixAt(i, M); } scene.add(im); });
  let t = 0; return { scene, bulb, collide() {}, blocked: () => false, update(dt) { t += dt; bulb.rotation.z = Math.sin(t * 1.7) * 0.13; bulb.rotation.x = Math.sin(t * 1.2) * 0.07; pl.intensity = 15 * (Math.sin(t * 23) > 0.97 ? 0.55 : 1); } };
}
