// The red trolley: Montecito Tours of the Celebrity Homes. Oak posts, brass rails, a bell, ten tourists and a guide with a megaphone.
import * as THREE from 'three';
import { box, cyl, cone, blob, loft, xf, mesh, paint, textPlane, lerp, clamp, angDiff, rr, MAT, MAT_SHINY, MAT_GLOW, HEX, OCT } from './geo.js';
import { makePerson } from './people.js';
import { bubble } from './ui.js';
import { sfx } from './audio.js';

const RED = '#c9242b', WINE = '#a81c25', OAK = '#d8a044', OAK2 = '#b47c2c', BRASS = '#d9b354', TAN = '#b8a27c', BLK = '#222429', Z = [4.3, 2.9, 2.1, -1.3, -2.8, -4.3], WZ = [2.95, -2.6], R = 0.48;
const tor = (r, t, c, a = 8, b = 14) => paint(new THREE.TorusGeometry(r, t, a, b).toNonIndexed(), c);
const wheel = () => { const l = [xf(cyl(R, R, 0.32, 12, '#1b1c1f', 0.06), 0, 0, 0, 0, 0, Math.PI / 2), xf(cyl(R * 0.62, R * 0.62, 0.34, 10, '#c9ced2', 0.05), 0, 0, 0, 0, 0, Math.PI / 2), xf(cyl(R * 0.2, R * 0.26, 0.4, 8, '#8d9298'), 0, 0, 0, 0, 0, Math.PI / 2)]; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; l.push(xf(box(0.36, 0.05, 0.05, '#7d8288'), 0, Math.sin(a) * 0.2, Math.cos(a) * 0.2)); } return l; };

const sheet = (w, h, W, draw) => { const c = document.createElement('canvas'); c.width = W; c.height = Math.round(W * h / w); draw(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 })); };
// A blue ribbon curling across the nose, lettered along its arch
const ribbon = () => sheet(2.36, 0.76, 1400, (x, W, H) => {
  const top = (u) => H * (0.3 - Math.sin(u * Math.PI) * 0.2), T = H * 0.2, P = (l, f) => { x.beginPath(); l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] * W, p[1] * H)); x.closePath(); x.fillStyle = f; x.lineWidth = W * 0.007; x.strokeStyle = '#fbf6e8'; x.lineJoin = 'round'; x.fill(); x.stroke(); };
  for (const m of [0, 1]) { const q = (l) => l.map(([a, b]) => [m ? 1 - a : a, b]); P(q([[0.07, 0.36], [0.115, 0.29], [0.235, 0.66], [0.16, 0.72]]), '#142c78'); P(q([[0.235, 0.62], [0.235, 0.82], [0.12, 0.86], [0.03, 0.99], [0.045, 0.88], [0.012, 0.8], [0.1, 0.68], [0.17, 0.64]]), '#2350c4'); }
  const l = []; for (let i = 0; i <= 24; i++) { const u = i / 24; l.push([0.07 + u * 0.86, top(u) / H]); } for (let i = 24; i >= 0; i--) { const u = i / 24; l.push([0.07 + u * 0.86, (top(u) + T) / H]); } P(l, '#2350c4');
  const s = 'MONTECITO TOURS'; x.fillStyle = '#fffaf0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${H * 0.155}px Georgia, serif`; const w = [...s].map((c) => x.measureText(c).width + H * 0.022), all = w.reduce((a, b) => a + b, 0); let at = -all / 2; [...s].forEach((c, i) => { const px = W / 2 + at + w[i] / 2, u = (px / W - 0.07) / 0.86, y = top(u) + T * 0.54, dy = (top(u + 0.01) - top(u - 0.01)) / (0.0172 * W); at += w[i]; x.save(); x.translate(px, y); x.rotate(Math.atan(dy)); x.fillText(c, 0, 0); x.restore(); });
});
const sideArt = () => sheet(3.1, 0.72, 1600, (x, W, H) => {
  x.strokeStyle = '#e6bf63'; x.lineWidth = 7; x.strokeRect(14, 14, W - 28, H - 28); x.lineWidth = 2.5; x.strokeRect(27, 27, W - 54, H - 54); for (const [a, b] of [[27, 27], [W - 27, 27], [27, H - 27], [W - 27, H - 27]]) { x.fillStyle = '#e6bf63'; x.save(); x.translate(a, b); x.rotate(Math.PI / 4); x.fillRect(-11, -11, 22, 22); x.restore(); }
  x.fillStyle = '#f3d183'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = 'rgba(50,0,0,.7)'; x.shadowOffsetX = 5; x.shadowOffsetY = 5; x.font = `italic 700 ${H * 0.4}px Georgia, serif`; x.fillText('Montecito Tours', W / 2, H * 0.39); x.shadowOffsetX = x.shadowOffsetY = 3; x.font = `700 ${H * 0.165}px Georgia, serif`; x.fillStyle = '#fff3d4'; x.fillText('OF THE CELEBRITY HOMES', W / 2, H * 0.75); x.font = `${H * 0.17}px Georgia, serif`; for (const s of [0.13, 0.87]) x.fillText('★', W * s, H * 0.745);
});

// One tourist, sitting down, turned to whichever side has the better hedge
const SHIRT = ['#f2c14e', '#4fa3a5', '#e8789a', '#f4f1ea', '#e07a3a', '#6fae5a', '#8a6bb0', '#5b8fd6'], SKIN = ['#f1c9a5', '#e2a878', '#b9805a', '#8a5a40', '#f4cfae'], HAIR = ['#8a5a34', '#2b211e', '#e6c77f', '#d9d5cc', '#a8502e'];
function tourist(i, kind) {
  const s = SKIN[i % 5], c = SHIRT[i * 3 % 8], h = HAIR[i * 2 % 5], l = [loft([{ y: 0, x: 0.17, z: 0.13 }, { y: 0.2, x: 0.165, z: 0.12 }, { y: 0.42, x: 0.2, z: 0.115 }, { y: 0.49, x: 0.09, z: 0.075 }], c, OCT, 0.06), xf(cyl(0.055, 0.06, 0.1, 7, s), 0, 0.52, 0.01), loft([{ y: 0.55, x: 0.09, z: 0.09, oz: 0.02 }, { y: 0.62, x: 0.125, z: 0.125, oz: 0.02 }, { y: 0.75, x: 0.14, z: 0.135, oz: 0.01 }, { y: 0.87, x: 0.11, z: 0.11 }], s, OCT, 0.04), xf(blob(0.155, h, 0.14, 1), 0, 0.83, -0.025, 0, 0, 0, [1, 0.72, 1]), xf(box(0.022, 0.035, 0.03, s, 0.05), 0, 0.69, 0.155), xf(box(0.07, 0.022, 0.012, '#fffaf0', 0), 0, 0.635, 0.146), xf(box(0.24, 0.05, 0.02, '#1d1f24', 0), 0, 0.735, 0.142)];
  if (i % 3 === 0) l.push(xf(cyl(0.12, 0.15, 0.1, 9, '#e9dcb4', 0.04), 0, 0.92, -0.01), xf(cyl(0.27, 0.27, 0.02, 11, '#e9dcb4', 0.04), 0, 0.87, 0), xf(cyl(0.153, 0.153, 0.03, 9, '#c9242b'), 0, 0.885, -0.01)); else if (i % 3 === 1) l.push(xf(box(0.27, 0.04, 0.27, '#f4f1ea', 0.03), 0, 0.84, 0.01), xf(box(0.24, 0.016, 0.15, '#f4f1ea', 0.03), 0, 0.825, 0.2, 0, 0.16));
  for (let q = 0; q < 7; q++) { const a = (q / 6 - 0.5) * 2.2; l.push(xf(blob(0.017, SHIRT[(i + q * 2 + 1) % 8], 0.1, 0), Math.sin(a) * 0.187, 0.1 + (q * 5 % 7) * 0.045, Math.cos(a) * 0.128)); }
  const arm = (x, y, z, X, Y, D) => { const a = new THREE.Vector3(x, y, z), b = new THREE.Vector3(X, Y, D), d = b.clone().sub(a), g = loft([{ y: -d.length() / 2, x: 0.042, z: 0.042 }, { y: d.length() / 2, x: 0.032, z: 0.032 }], s, HEX, 0.05); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); l.push(xf(g, (x + X) / 2, (y + Y) / 2, (z + D) / 2)); };
  if (kind === 0) { for (const q of [1, -1]) { arm(q * 0.2, 0.4, 0, q * 0.23, 0.3, 0.2); arm(q * 0.23, 0.3, 0.2, q * 0.075, 0.68, 0.3); } l.push(xf(box(0.17, 0.11, 0.08, '#17181b'), 0, 0.735, 0.27), xf(cyl(0.045, 0.05, 0.11, 9, '#2c2e33'), 0, 0.73, 0.35, 0, Math.PI / 2), xf(box(0.05, 0.03, 0.05, '#d9dde0'), 0.04, 0.8, 0.27)); } // a proper camera
  else if (kind === 1) { arm(0.2, 0.42, 0, 0.3, 0.72, 0.08); arm(0.3, 0.72, 0.08, 0.27, 1.02, 0.12); l.push(xf(box(0.05, 0.09, 0.03, s), 0.27, 1.06, 0.12)); arm(-0.2, 0.4, 0, -0.24, 0.16, 0.12); } // waving
  else { arm(-0.2, 0.42, 0, -0.17, 0.5, 0.26); arm(-0.17, 0.5, 0.26, -0.06, 0.78, 0.36); arm(0.2, 0.4, 0, 0.24, 0.16, 0.12); l.push(xf(box(0.09, 0.17, 0.014, '#17181b'), -0.05, 0.86, 0.36), xf(box(0.09, 0.16, 0.006, '#7fd0e8'), -0.05, 0.86, 0.35)); } // phone up
  return l;
}

// Four arched windows in a row: the wall around them, or (with r2) just their frames
function arches(r, width, color, depth, r2) {
  const L = [], arch = (S, q, x) => { S.moveTo(x - q, 0.02); S.lineTo(x - q, 0.42); S.absarc(x, 0.42, q, Math.PI, 0, true); S.lineTo(x + q, 0.02); S.closePath(); return S; }, xs = [-1.275, -0.425, 0.425, 1.275];
  if (!r2) { const S = new THREE.Shape(); S.moveTo(-width / 2, 0); S.lineTo(width / 2, 0); S.lineTo(width / 2, 0.86); S.lineTo(-width / 2, 0.86); S.closePath(); S.holes = xs.map((x) => arch(new THREE.Path(), r, x)); L.push(S); } else for (const x of xs) { const S = arch(new THREE.Shape(), r, x); S.holes = [arch(new THREE.Path(), r2, x)]; L.push(S); }
  return paint(new THREE.ExtrudeGeometry(L, { depth, bevelEnabled: false, curveSegments: 5 }), color, 0.03);
}

export function makeTrolley() {
  const g = new THREE.Group(), inner = new THREE.Group(), P = [], W = [], G = [], spin = []; g.add(inner);
  // Chassis, nose, bumper
  P.push(xf(box(2.36, 0.14, 8.6, BLK), 0, 0.72, 0), xf(box(2.4, 0.46, 2.9, '#1c1d21'), 0, 0.5, 0.1), xf(box(2.46, 0.82, 0.12, RED), 0, 1.12, 4.32), xf(box(0.98, 0.58, 0.07, '#96141d'), 0, 1.05, 4.41), xf(box(2.5, 0.1, 0.2, BLK), 0, 0.68, 4.36), xf(box(2.3, 0.09, 0.2, '#2f3238'), 0, 0.3, 4.44), xf(box(1.5, 0.3, 0.06, '#50545b', 0.12), 0, 0.5, 4.42), xf(box(2.46, 0.8, 0.12, RED), 0, 1.12, -4.32)); for (let i = 0; i < 8; i++) P.push(xf(box(0.92, 0.022, 0.05, '#d8343c'), 0, 0.82 + i * 0.066, 4.45, 0, 0.5));
  for (const s of [1, -1]) P.push(xf(box(0.1, 0.4, 0.2, '#2f3238'), s * 1.12, 0.48, 4.42), xf(box(0.09, 0.46, 0.14, '#2f3238'), s * 0.72, 0.48, 4.44, 0, 0, s * 0.42), xf(cyl(0.16, 0.16, 0.08, 10, '#c9ced2'), s * 0.94, 0.52, 4.42, 0, Math.PI / 2), xf(box(0.17, 0.46, 0.2, '#17181b'), s * 1.55, 1.95, 4.42), xf(box(0.3, 0.04, 0.04, '#17181b'), s * 1.38, 1.7, 4.36, 0, 0, s * 0.5));
  // Oak frame. The middle is red with four arched windows a side; both ends are open to the breeze
  W.push(xf(box(2.56, 0.09, 0.2, OAK), 0, 1.56, 4.32), xf(box(2.56, 0.15, 0.16, OAK), 0, 2.42, 4.32), xf(box(0.1, 0.86, 0.12, OAK), 0, 1.99, 4.32), xf(box(2.3, 0.1, 0.5, OAK2), 0, 1.5, 4.0), xf(box(0.7, 0.14, 0.34, OAK), 0.6, 1.6, 4.02), xf(box(2.56, 0.09, 0.16, OAK), 0, 1.56, -4.32), xf(box(2.56, 0.15, 0.16, OAK), 0, 2.42, -4.32));
  for (const s of [1, -1]) {
    const x = s * 1.2, bay = (a, b, y, h, c) => P.push(xf(box(0.07, h, a - b, c), x, y, (a + b) / 2)); for (const z of Z) W.push(xf(box(0.13, 2.02, 0.15, OAK), x, 1.44, z)); W.push(xf(box(0.14, 0.12, 8.6, OAK), x, 2.42, 0)); for (const [a, b] of [[4.3, 2.9], [2.1, -1.3], [-1.3, -4.3]]) W.push(xf(box(0.15, 0.07, a - b, OAK), x, 1.54, (a + b) / 2));
    bay(4.3, 2.9, 1.12, 0.8, '#a98d80'); bay(2.1, -1.3, 1.1, 0.84, WINE); bay(-1.3, -2.8, 1.14, 0.76, WINE); bay(-2.8, -4.3, 1.14, 0.76, WINE); if (s > 0) bay(2.9, 2.1, 1.12, 0.8, '#a98d80'); else W.push(xf(box(0.5, 0.06, 0.95, OAK2), -1.42, 0.5, 2.5), xf(box(0.04, 0.24, 0.05, BLK), -1.6, 0.62, 2.1), xf(box(0.04, 0.24, 0.05, BLK), -1.6, 0.62, 2.9));
    P.push(xf(arches(0.355, 3.4, RED, 0.08), x - 0.04, 1.56, 0.4, Math.PI / 2), xf(arches(0.355, 0, '#17181b', 0.1, 0.32), x - 0.05, 1.56, 0.4, Math.PI / 2));
    for (const z of WZ) { P.push(xf(box(0.1, 0.13, 1.16, RED), x + s * 0.06, 1.06, z)); for (const q of [1, -1]) P.push(xf(box(0.1, 0.62, 0.14, RED), x + s * 0.06, 0.78, z + q * 0.62, 0, q * -0.13)); }
    // Brass rails
    for (const [a, b] of s > 0 ? [[4.4, 2.05], [-1.25, -4.4]] : [[4.4, 2.98], [-1.25, -4.4]]) { for (const y of [0.98, 1.2, 1.42, 1.66]) G.push(xf(box(0.034, 0.034, a - b, BRASS, 0.05), s * 1.37, y, (a + b) / 2)); for (const z of a - b > 2 ? [a, (a + b) / 2, b] : [a, b]) G.push(xf(cyl(0.024, 0.024, 0.94, 6, BRASS), s * 1.37, 1.4, z), xf(blob(0.036, BRASS, 0, 1), s * 1.37, 1.89, z), xf(box(0.16, 0.03, 0.03, BRASS), s * 1.29, 1.42, z)); }
    // Clerestory windows
    for (let i = 0; i < 13; i++) P.push(xf(box(0.03, 0.2, 0.32, i % 2 ? '#d8cfba' : '#c9bfa8', 0.02), s * 0.79, 3.03, 2.55 - i * 0.5));
  }
  // Roof: red band, tan slope, the raised clerestory and its curved lid
  P.push(xf(box(2.72, 0.27, 8.98, RED), 0, 2.63, 0), xf(box(2.78, 0.04, 9.04, '#8e1820'), 0, 2.76, 0), xf(box(1.56, 0.36, 6.7, RED), 0, 3.02, -0.35)); for (const s of [1, -1]) P.push(xf(box(0.36, 0.22, 0.03, '#d8cfba', 0.02), s * 0.36, 3.03, 3.01));
  W.push(loft([{ y: 2.77, x: 1.32, z: 4.36 }, { y: 2.88, x: 0.86, z: 3.7, oz: -0.2 }], TAN, [[1, 1], [-1, 1], [-1, -1], [1, -1]], 0.05)); for (const [x, y, r, w] of [[0, 3.305, 0, 0.62], [0.56, 3.265, -0.15, 0.56], [-0.56, 3.265, 0.15, 0.56]]) W.push(xf(box(w, 0.06, 6.9, TAN, 0.04), x, y, -0.35, 0, 0, r)); for (const [z, r] of [[3.4, 0.2], [-4.1, -0.2]]) W.push(xf(box(1.66, 0.06, 0.8, TAN, 0.04), 0, 3.21, z, 0, r));
  // Benches, dashboard wheel, driver
  for (const z of [1.45, 0.5, -0.45, -2.05, -3.5]) W.push(xf(box(2.2, 0.08, 0.42, OAK2), 0, 1.14, z), xf(box(2.2, 0.42, 0.06, OAK2), 0, 1.36, z - 0.24)); P.push(xf(tor(0.22, 0.025, '#17181b'), 0.6, 1.74, 3.86, 0, -0.5)); W.push(...tourist(3, 9).slice(0, 7).map((q) => xf(q, 0.6, 1.16, 3.45)), xf(cyl(0.15, 0.13, 0.07, 9, '#1f2b4a'), 0.6, 2.06, 3.44), xf(box(0.2, 0.02, 0.12, '#17181b'), 0.6, 2.02, 3.6));
  inner.add(mesh(P, MAT_SHINY), mesh(W), mesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.25, metalness: 0.65 }), false));
  const crowd = [0, 1].map((k) => { const l = []; [1.45, 0.5, -0.45, -2.05, -3.5].forEach((z, r) => { for (const s of [1, -1]) if ((r + (s > 0 ? 0 : 1)) % 2 === k) { const i = r * 2 + (s > 0 ? 0 : 1); for (const q of tourist(i, (r + k) % 3)) l.push(xf(q, s * 0.72, 1.18, z + 0.02, s * 1.15)); } }); const m = mesh(l, MAT, false); inner.add(m); return m; });
  const lights = []; for (const s of [1, -1]) { lights.push(xf(cyl(0.125, 0.125, 0.06, 9, '#fff2c4', 0), s * 0.94, 0.52, 4.46, 0, Math.PI / 2), xf(box(0.1, 0.1, 0.06, '#ff8a2a', 0), s * 1.18, 0.76, 4.42), xf(box(0.22, 0.12, 0.05, '#ff3b2e', 0), s * 0.98, 0.86, -4.4)); for (const x of [0.2, 0.55, 0.9]) lights.push(xf(box(0.1, 0.04, 0.03, '#ffae4a', 0), s * x, 2.64, 4.5)); } inner.add(mesh(lights, MAT_GLOW, false, false));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.78), new THREE.MeshStandardMaterial({ color: '#cfe3ea', transparent: true, opacity: 0.17, roughness: 0.1, metalness: 0.3, depthWrite: false })); glass.position.set(0, 1.98, 4.37); inner.add(glass);
  const put = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; inner.add(m); return m; }; put(ribbon(), 0, 1.13, 4.49); put(textPlane('STAR 59', 0.13, { color: '#f2c14e', bg: '#17181b', border: '#f2c14e', font: 'Arial, sans-serif', pad: 24, lit: true }), 0, 0.5, 4.47); put(textPlane('HONK IF YOU’RE FAMOUS', 0.24, { color: '#fff3d4', pad: 10, lit: true }), 0, 1.15, -4.39, Math.PI);
  for (const s of [1, -1]) { put(sideArt(), s * 1.24, 1.1, 0.4, s * Math.PI / 2); const t = put(textPlane('MONTECITO TOURS OF THE CELEBRITY HOMES', 0.27, { color: '#f3d183', pad: 10, lit: true }), s * 1.365, 2.62, 0, s * Math.PI / 2); t.scale.setScalar(Math.min(1, 7.6 / t.geometry.parameters.width)); }
  const bell = new THREE.Group(); bell.add(mesh([loft([{ y: -0.2, x: 0.15, z: 0.15 }, { y: -0.15, x: 0.115, z: 0.115 }, { y: -0.03, x: 0.09, z: 0.09 }, { y: 0.02, x: 0.03, z: 0.03 }], BRASS, OCT, 0.04), xf(blob(0.03, '#8d6a24', 0, 0), 0, -0.21, 0)], MAT_SHINY)); bell.position.set(0, 3.13, 3.62); inner.add(bell, mesh([xf(box(0.05, 0.36, 0.05, OAK2), 0.2, 2.98, 3.62), xf(box(0.05, 0.36, 0.05, OAK2), -0.2, 2.98, 3.62), xf(box(0.46, 0.05, 0.06, OAK2), 0, 3.16, 3.62)]));
  for (const z of WZ) { const w = new THREE.Group(); w.add(mesh([1, -1].flatMap((s) => wheel().map((q) => xf(q, s * 1.02, 0, 0))))); w.position.set(0, R, z); inner.add(w); spin.push(w); }
  const car = { group: g, inner, spin, bell, crowd, r: R, type: 'trolley', half: 4.5, hw: 1.3, roll(d) { for (const w of spin) w.rotation.x += d / R; } }; g.userData.car = car; return car;
}

// The guide rides the running board, one hand on the oak, one on the megaphone
function makeGuide() {
  const p = makePerson({ skin: '#eab48e', hair: 'swoop', hairColor: '#8a5a34', browColor: '#6b4426', topColor: '#fbf7ec', sleeves: 'long', cuff: '#fbf7ec', under: '#fbf7ec', bottomColor: '#fbf7ec', belt: '#c9242b', shoeColor: '#7a4526', smile: true, h: 1.02 }), l = [], S = ['#c9242b', '#fbf7ec'];
  for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * 6.283; if (Math.cos(a) > 0.9) continue; l.push(xf(box(0.078, 0.33, 0.016, S[i % 2], 0.02), Math.sin(a) * 0.182, 0.21, Math.cos(a) * 0.128, Math.atan2(Math.sin(a) * 0.128, Math.cos(a) * 0.182))); } for (const s of [1, -1]) l.push(xf(cone(0.05, 0.1, 4, '#c9242b'), s * 0.05, 0.435, 0.118, 0, 0, s * Math.PI / 2)); l.push(xf(blob(0.022, '#96141d', 0, 0), 0, 0.435, 0.124)); p.bone('spine').add(mesh(l));
  const h = [xf(cyl(0.175, 0.178, 0.1, 12, '#ecdcae', 0.03), 0, 0.42, 0), xf(cyl(0.29, 0.29, 0.02, 14, '#ecdcae', 0.03), 0, 0.37, 0), xf(cyl(0.181, 0.181, 0.042, 12, '#c9242b', 0.02), 0, 0.4, 0)]; for (const s of [1, -1]) h.push(xf(loft([{ y: -0.04, x: 0.014, z: 0.012 }, { y: 0.0, x: 0.018, z: 0.014 }, { y: 0.055, x: 0.004, z: 0.005 }], '#6b4426', HEX, 0.08), s * 0.04, 0.128, 0.162, 0, 0, s * -1.35)); p.bone('head').add(mesh(h));
  const m = new THREE.Group(); m.add(mesh([xf(cyl(0.13, 0.035, 0.34, 10, '#e8c561'), 0, 0, 0.2, 0, Math.PI / 2), xf(cyl(0.145, 0.13, 0.03, 10, '#c9242b'), 0, 0, 0.37, 0, Math.PI / 2), xf(box(0.03, 0.12, 0.04, '#17181b'), 0, -0.09, 0.12)], MAT_SHINY)); m.position.set(0, 0.095, 0.15); p.bone('head').add(m); return p;
}

const NEAR = ['On your left, a hedge! And behind that hedge, a celebrity!', 'On your right, a gate! That is a very famous gate!', 'No photos of the hedges, please. The hedges have lawyers.'], WILD = 'And here we have a local, in the wild! Everybody, wave!';
export function createTrolley(scene) {
  const car = makeTrolley(), guide = makeGuide(), L = new THREE.Vector3(), H = new THREE.Vector3(), glint = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.17, 4), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); car.inner.add(m); return m; }); let t = 0, said = 0, n = 0, ding = 0, flash = 0, fi = 0; guide.group.position.set(-1.46, 0.53, 2.5); guide.group.rotation.set(0, -Math.PI / 2 + 0.2, 0.0); guide.group.rotation.z = 0.12; guide.reach = { L, R: H }; car.inner.add(guide.group); car.group.visible = false; scene.add(car.group);
  return { car, guide, start() { said = 0; ding = 0.4; }, update(dt, g, pl, s, ps, dir) {
    t += dt; const p = car.group.position, d = Math.hypot(p.x - pl.x, p.z - pl.z); if (d > 95) return; const k = (s - ps) * dir; car.inner.rotation.z = Math.sin(t * 1.7) * 0.011; car.inner.position.y = Math.abs(Math.sin(t * 5.2)) * 0.012; car.crowd.forEach((c, i) => { c.position.y = Math.abs(Math.sin(t * 4.6 + i * 1.6)) * (d < 24 ? 0.05 : 0.02); });
    ding -= dt; if (ding < 0) { ding = d < 30 ? rr(3.2, 4.6) : 6; if (d < 45) sfx.trolley(p); } car.bell.rotation.x = Math.sin(t * 17) * 0.5 * clamp(ding < 2.2 ? 0 : (ding - 2.2) / 1.5, 0, 1);
    if (d < 60) { car.group.updateMatrixWorld(true); car.inner.localToWorld(L.set(-1.27, 1.98, 2.92)); guide.bone('head').localToWorld(H.set(0, -0.03, 0.27)); const f = car.group.rotation.y + guide.group.rotation.y, y = d < 26 ? clamp(angDiff(f, Math.atan2(pl.x - p.x, pl.z - p.z)), -0.9, 0.9) : 0; guide.look = lerp(guide.look || 0, y, Math.min(1, dt * 4)); guide.update(dt, 0); guide.bone('head').rotation.y = guide.look; }
    // Say something on the way up, and point at you when level
    if (g.control && !g.petting) { if (said === 0 && d < 30 && k < 0) { said = 1; bubble(guide.group, NEAR[n++ % NEAR.length], { who: 'Tour guide', y: 2.4, t: 3.8 }); } else if (said === 1 && d < 13 && k > -9) { said = 2; bubble(guide.group, WILD, { who: 'Tour guide', y: 2.4, t: 3.8, wait: true }); } }
    flash -= dt; if (said === 2 && d < 20 && flash < 0) { flash = rr(0.45, 0.9); const m = glint[fi++ % 3], sd = Math.sign(car.group.worldToLocal(L.set(pl.x, 0, pl.z)).x) || 1; m.position.set(sd * 1.0, 1.95, [0.5, -2.05, -3.5][fi % 3]); m.rotation.set(0, sd * Math.PI / 2, 0); m.material.opacity = 0.95; m.scale.setScalar(0.4); }
    for (const m of glint) if (m.material.opacity > 0) { m.material.opacity = Math.max(0, m.material.opacity - dt * 4); m.scale.addScalar(dt * 5); m.rotation.z += dt * 2; } if (d > 18) guide.pose(null);
  } };
}
