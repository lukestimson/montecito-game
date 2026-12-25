// The Baja Montecito monogram in polished steel, hung on the Vault door from one nail. It swings when the door moves.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { ART, trace } from './caps.js';
import { cyl, xf, mesh, MAT_SHINY } from './geo.js';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
// What the metal sees: the mouth of the passage with the evening sky in it, a strip of sky above, stucco either side
function passage() {
  const [c, x] = canvas(1024, 512), col = (a, b, stops) => { const g = x.createLinearGradient(0, a, 0, b); stops.forEach(([k, q]) => g.addColorStop(k, q)); return g; };
  x.fillStyle = col(0, 512, [[0, '#5f7299'], [0.2, '#c9a9b4'], [0.3, '#7d6e5c'], [0.31, '#2a2622'], [0.36, '#a8967a'], [0.55, '#6b5d49'], [0.68, '#2a251f'], [1, '#0e0c0a']]); x.fillRect(0, 0, 1024, 512); // stucco walls under a slot of sky
  x.fillStyle = col(150, 330, [[0, '#ffdcc0'], [0.36, '#fffaf0'], [0.45, '#fff3dc'], [0.48, '#2c302b'], [0.6, '#141613'], [0.64, '#8d7c60'], [1, '#2f281f']]); x.fillRect(420, 150, 184, 180); // the way out: low sun, a dark hedge, pale pavement
  x.fillStyle = '#15130f'; for (const [a, w] of [[404, 18], [602, 18], [478, 7], [540, 7], [300, 26], [716, 20], [180, 40], [850, 34]]) x.fillRect(a, 96, w, 250); x.fillStyle = '#fff6e2'; for (const [a, b, w, h] of [[338, 120, 22, 120], [676, 140, 16, 100], [60, 130, 60, 40], [930, 110, 50, 60]]) x.fillRect(a, b, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
// Faces +z and hangs from (0, 0, 0): w is how wide it is
export function makeEmblem(w = 0.6) {
  const A = ART.cipher, s = w / A.w, drop = 0.14, pts = (p) => { const l = []; for (let i = 0; i < p.length; i += 2) l.push(new THREE.Vector2((p[i] - A.w / 2) * s, -p[i + 1] * s)); return l; }, shape = new THREE.Shape(pts(A.p[0])); shape.holes = A.p.slice(1).map((p) => new THREE.Path(pts(p)));
  const steel = new THREE.MeshStandardMaterial({ color: '#cfd6dc', metalness: 1, roughness: 0.05, envMap: passage(), envMapIntensity: 1.35 });
  const geo = toCreasedNormals(new THREE.ExtrudeGeometry(shape, { depth: 0.005, bevelEnabled: true, bevelThickness: 0.0085, bevelSize: 0.0068, bevelOffset: -0.0058, bevelSegments: 4, curveSegments: 1 }), 1.1), plate = new THREE.Mesh(geo, steel); plate.position.set(0, -drop, 0.012); plate.castShadow = plate.receiveShadow = true;
  // Soft shadow on the door just behind it
  const [c, x] = canvas(320, 300); x.shadowColor = 'rgba(12,16,18,.9)'; x.shadowBlur = 9; x.shadowOffsetX = 1000; x.fillStyle = '#000'; trace(x, A.p, 0.5, 35 - 1000, 38); x.fill('evenodd'); const sh = new THREE.Mesh(new THREE.PlaneGeometry(320 * s * 2, 300 * s * 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.75 })); sh.position.set(0.008, -drop - (150 - 38) * 2 * s - 0.014, 0.002);
  // Picture wire from the two peaks of the letters up to the nail
  const px = 90 * s, wire = Math.hypot(px, drop), a = Math.atan2(px, drop), hang = new THREE.Group(); hang.add(sh, plate, mesh([1, -1].map((k) => xf(cyl(0.0016, 0.0016, wire, 5, '#cfd3d6'), k * px / 2, -drop / 2, 0.014, 0, 0, k * a)), MAT_SHINY, false));
  const g = new THREE.Group(); g.add(hang, mesh([xf(cyl(0.0045, 0.0045, 0.05, 7, '#8d9296'), 0, 0.001, 0.02, 0, Math.PI / 2 - 0.12), xf(cyl(0.011, 0.011, 0.005, 9, '#b9bec2'), 0, 0.004, 0.046, 0, Math.PI / 2 - 0.12)], MAT_SHINY));
  let ang = 0, v = 0, out = 0, vo = 0, was = null, wv = 0;
  return { group: g, plate, // turn is the angle of the door it hangs on: when the door gets going the emblem lags behind, then swings back
    update(dt, turn) { if (!dt) return; const w1 = was === null ? 0 : (turn - was) / dt, dw = was === null ? 0 : Math.max(-3, Math.min(3, w1 - wv)); was = turn; wv = w1; v += dw * 0.55 - (ang * 25 + v * 1.1) * dt; ang += v * dt; vo += Math.abs(dw) * 0.9 - (out * 60 + vo * 5) * dt; out += vo * dt; if (out < 0) { out = 0; vo *= -0.35; } hang.rotation.set(-Math.min(0.22, out) - 0.012, 0, ang); } };
}
