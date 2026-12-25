// Close-up hands for the intro: a palm, four jointed fingers and a thumb. The people's own hands are mittens, which is plenty from across the street.
import * as THREE from 'three';
import { box, loft, xf, paint, flip, HEX, OCT } from './geo.js';

const M4 = () => new THREE.Matrix4(), T = (x, y, z) => M4().makeTranslation(x, y, z), RZ = (a) => M4().makeRotationZ(a), RX = (a) => M4().makeRotationX(a);
const lighter = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color('#fff'), k).getHexString();
// A right hand: wrist at the origin, fingers down -y, palm facing +x, thumb on the +z side. curl: 'pinch' (card between thumb and fingers) or 'fist'.
// Returns painted geometry; left = true mirrors it.
export function handGeo(skin, curl = 'pinch', left = false) {
  const out = [], nail = lighter(skin, 0.38), pad = lighter(skin, 0.03), bone = (m, len, r0, r1, c = skin) => out.push(loft([{ y: 0.004, x: r0, z: r0 * 1.04 }, { y: -len * 0.5, x: (r0 + r1) * 0.48, z: (r0 + r1) * 0.5 }, { y: -len, x: r1, z: r1 * 1.04 }], c, OCT, 0.035).applyMatrix4(m));
  out.push(loft([{ y: 0.02, x: 0.019, z: 0.026 }, { y: -0.012, x: 0.018, z: 0.028, oz: 0.001 }, { y: -0.045, x: 0.017, z: 0.041, oz: 0.002 }, { y: -0.088, x: 0.0135, z: 0.042, oz: 0 }, { y: -0.096, x: 0.009, z: 0.038 }], skin, OCT, 0.035));
  out.push(xf(loft([{ y: 0.024, x: 0.004, z: 0.006 }, { y: 0, x: 0.012, z: 0.016 }, { y: -0.034, x: 0.004, z: 0.008 }], pad, OCT, 0.03), 0.0105, -0.034, 0.02, 0, -0.35), xf(loft([{ y: 0.03, x: 0.003, z: 0.006 }, { y: -0.004, x: 0.009, z: 0.013 }, { y: -0.036, x: 0.003, z: 0.006 }], pad, OCT, 0.03), 0.0085, -0.046, -0.023));
  const F = [[0.03, 0.041, 0.027, 0.021, 0.09], [0.0105, 0.045, 0.03, 0.022, 0.02], [-0.0095, 0.042, 0.028, 0.021, -0.05], [-0.0285, 0.033, 0.021, 0.018, -0.13]];
  F.forEach(([z, a, b, c, splay], i) => { const q = curl === 'fist' ? [1.35, 1.5, 1] : [0.05 + i * 0.012, 0.09 + i * 0.015, 0.09 + i * 0.012], r = i === 3 ? 0.0082 : 0.0096; let m = T(0.001, -0.09, z).multiply(RX(-splay)).multiply(RZ(q[0])); bone(m, a, r * 1.08, r); m = m.clone().multiply(T(0, -a, 0)).multiply(RZ(q[1])); bone(m, b, r * 1.04, r * 0.94); m = m.clone().multiply(T(0, -b, 0)).multiply(RZ(q[2])); bone(m, c, r * 0.97, r * 0.62); out.push(box(0.003, 0.013, 0.0115, nail, 0).applyMatrix4(m.clone().multiply(T(-r * 0.8, -c * 0.62, 0)))); });
  { const fist = curl === 'fist'; let m = T(0.008, -0.022, 0.03).multiply(RX(fist ? -0.25 : 0.12)).multiply(RZ(fist ? 0.55 : 0.36)); bone(m, 0.05, 0.0145, 0.0108); m = m.clone().multiply(T(0, -0.05, 0)).multiply(RX(fist ? 0.5 : 0.16)).multiply(RZ(fist ? 0.5 : -0.14)); bone(m, 0.046, 0.0112, 0.0078); out.push(box(0.0125, 0.016, 0.003, nail, 0).applyMatrix4(m.clone().multiply(RZ(0)).multiply(T(0.0085, -0.031, 0)).multiply(M4().makeRotationY(Math.PI / 2)))); }
  if (left) for (const g of out) { g.applyMatrix4(M4().makeScale(-1, 1, 1)); flip(g); g.computeVertexNormals(); }
  return out;
}
export const PINCH = new THREE.Vector3(0.0245, -0.12, 0.014); // where a card sits in a pinching hand
// Forearm behind the wrist, in a sleeve or bare. o: { skin, sleeve, cuff, bands }
export function armGeo(o, len = 0.34) {
  const s = o.sleeve || o.skin, k = o.sleeve ? 1.28 : 1, out = [loft([{ y: 0.012, x: 0.021 * k, z: 0.027 * k }, { y: len * 0.45, x: 0.033 * k, z: 0.038 * k }, { y: len, x: 0.04 * k, z: 0.043 * k }], s, OCT, 0.05)];
  if (o.sleeve) out.push(loft([{ y: 0.004, x: 0.031, z: 0.038 }, { y: 0.032, x: 0.032, z: 0.039 }], o.cuff || s, OCT, 0.04)); for (const [i, c] of (o.bands || []).entries()) out.push(loft([{ y: 0.03 + i * 0.011, x: 0.026, z: 0.032 }, { y: 0.039 + i * 0.011, x: 0.0262, z: 0.0322 }], c, OCT, 0.05));
  return out;
}
