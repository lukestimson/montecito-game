// Sotheby's, next door to Honor Market: Jason, and three scale models on a table, each one a home you can buy. Prices and lines live in config.js.
import * as THREE from 'three';
import { box, cyl, cone, blob, ico, loft, paint, xf, mesh, textPlane, smooth, lerp, MAT_GLOW, RECT, OCT } from './geo.js';
import { HOMES, OFFICE } from './config.js';
import { roomKit, F, P, R } from './homes.js';
import { createOutlook } from './outlook.js';
import { makePerson, seatY } from './people.js';
import { bubble, clearBubbles } from './ui.js';
import { speak } from './voices.js';
import { cash } from './money.js';
import { makeJason } from './jason.js';
import { LISTINGS, listingTexture } from './listings.js';
import { sfx } from './audio.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), V2 = (p) => p.map((q) => new THREE.Vector2(...q)), FUT = 'Futura, Avenir, sans-serif', SER = "Didot, 'Bodoni 72', 'Playfair Display', Georgia, serif", NAVY = '#15264b', BLK = '#1d1e21', TILE = ['#b9583a', '#c4643a', '#a34c33', '#c9764e'], GREEN = ['#5f8f4a', '#4f7f42', '#6fa052'], IV = '#fdfaf2', WARM = '#ffd995';
const bx = (w, h, d, c, x, y, z, ry = 0, rx = 0, rz = 0, v = 0.03) => xf(box(w, h, d, c, v), x, y, z, ry, rx, rz);
const arch = (w, h, d, c, x, y, z) => xf(paint(new THREE.ExtrudeGeometry(new THREE.Shape(V2([[-w / 2, 0], [w / 2, 0], ...Array.from({ length: 9 }, (_, i) => [Math.cos(i / 8 * Math.PI) * w / 2, h - w / 2 + Math.sin(i / 8 * Math.PI) * w / 2])])), { depth: d, bevelEnabled: false }), c, 0.03), x, y, z);

// ---------- The models: about sixty centimetres across, and the roof comes off ----------
// Clay tiles down one slope, ridge along x
const slope = (l, w, d, x, y, z, tilt) => { l.push(bx(w, 0.012, d, '#8a4a2e', x, y, z, 0, tilt)); const n = Math.round(w / 0.03); for (let i = 0; i < n; i++) l.push(xf(xf(cyl(0.013, 0.015, d, 5, P(TILE), 0.08), 0, 0.011, 0, 0, Math.PI / 2), x - w / 2 + (i + 0.5) * w / n, y, z, 0, tilt)); };
const gable = (l, w, d, x, y, z, rise = 0.07) => { const t = Math.atan2(rise, d / 2), q = Math.hypot(rise, d / 2) + 0.03; for (const s of [1, -1]) slope(l, w, q, x, y + rise / 2, z + s * d / 4 + s * 0.008, s * t); l.push(xf(cyl(0.012, 0.012, w, 6, TILE[2]), x, y + rise + 0.012, z, 0, 0, Math.PI / 2)); for (const s of [1, -1]) l.push(xf(paint(new THREE.ExtrudeGeometry(new THREE.Shape(V2([[-d / 2, 0], [d / 2, 0], [0, rise]])), { depth: 0.01, bevelEnabled: false }), IV, 0.02), x + s * (w / 2 - 0.015) - 0.005, y, z, Math.PI / 2)); };
const palmy = (l, x, z, h) => { l.push(xf(cyl(0.007, 0.011, h, 5, '#8a6a4a'), x, h / 2 + 0.03, z)); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; l.push(xf(xf(cone(0.018, 0.12, 4, P(GREEN)), 0, 0.05, 0), x, h + 0.03, z, a, 1.75)); } };
const bushy = (l, x, z, r, c) => l.push(xf(blob(r, c || P(GREEN), 0.25, 0), x, r * 0.8 + 0.03, z));
// What you see with the lid off: bed, sofa, table, rug
const inside = (l, w, d, y, sofa, rug) => { l.push(bx(w - 0.02, 0.008, d - 0.02, '#c99a68', 0, y, 0, 0, 0, 0, 0.05), bx(w * 0.36, 0.006, d * 0.5, rug, 0, y + 0.006, 0.01), bx(0.085, 0.03, 0.12, '#fdfaf2', -w * 0.34, y + 0.018, -d * 0.18), bx(0.085, 0.012, 0.03, sofa, -w * 0.34, y + 0.038, -d * 0.18 + 0.035), bx(0.12, 0.028, 0.05, sofa, 0, y + 0.018, d * 0.22), bx(0.12, 0.05, 0.016, sofa, 0, y + 0.032, d * 0.22 + 0.025), bx(0.05, 0.03, 0.14, '#5f7a6a', w * 0.4, y + 0.02, 0)); l.push(xf(cyl(0.024, 0.024, 0.026, 8, '#e9dcc2'), w * 0.18, y + 0.018, -d * 0.12)); };
const walls = (l, w, h, d, x, y, z, c = IV) => { const t = 0.014; for (const s of [1, -1]) l.push(bx(w, h, t, c, x, y + h / 2, z + s * (d / 2 - t / 2), 0, 0, 0, 0.01), bx(t, h, d - t * 2, c, x + s * (w / 2 - t / 2), y + h / 2, z, 0, 0, 0, 0.01)); };
const BUILD = {
  studio(b, r, g) { // front faces +z
    b.push(bx(0.66, 0.012, 0.24, '#d9c9ae', 0, 0.036, 0.17), bx(0.62, 0.02, 0.05, '#6b6c74', 0, 0.034, 0.265)); b.push(bx(0.56, 0.17, 0.26, IV, 0, 0.115, -0.08, 0, 0, 0, 0.01)); const y = 0.2, W = 0.56, D = 0.26; walls(b, W, 0.15, D, 0, y, -0.08); const I = []; inside(I, W, D, y + 0.004, '#c9764e', '#e9d3b0'); b.push(...I.map((q) => xf(q, 0, 0, -0.08)));
    for (const [x, w, h] of [[-0.18, 0.07, 0.105], [0.0, 0.075, 0.125], [0.17, 0.085, 0.11]]) { b.push(arch(w, h, 0.012, BLK, x, y + 0.012, 0.045)); g.push(arch(w - 0.016, h - 0.01, 0.012, WARM, x, y + 0.015, 0.048)); b.push(bx(0.004, h - 0.01, 0.006, BLK, x, y + h / 2, 0.062)); } b.push(bx(0.12, 0.006, 0.04, BLK, 0, y + 0.008, 0.068)); for (let i = 0; i < 7; i++) b.push(bx(0.003, 0.045, 0.003, BLK, -0.055 + i * 0.0183, y + 0.032, 0.087)); b.push(bx(0.12, 0.004, 0.004, BLK, 0, y + 0.054, 0.087));
    for (const [x, w] of [[-0.17, 0.16], [0.15, 0.2]]) { b.push(bx(w, 0.095, 0.012, BLK, x, 0.115, 0.054)); g.push(bx(w - 0.014, 0.08, 0.012, '#f0c37c', x, 0.115, 0.057)); for (let i = 1; i < 4; i++) b.push(bx(0.004, 0.08, 0.006, BLK, x - w / 2 + i * w / 4, 0.115, 0.064)); } b.push(bx(0.06, 0.12, 0.012, '#3a2418', -0.03, 0.095, 0.054)); slope(b, 0.55, 0.06, 0, 0.19, 0.075, 0.4);
    for (const x of [-0.21, -0.08, 0.08, 0.21]) { b.push(xf(cyl(0.03, 0.034, 0.035, 9, '#ffffff', 0.02), x, 0.06, 0.15), bx(0.016, 0.03, 0.016, '#c08a4a', x - 0.045, 0.057, 0.15), bx(0.016, 0.03, 0.016, '#c08a4a', x + 0.045, 0.057, 0.15)); } palmy(b, 0.29, 0.2, 0.3); palmy(b, -0.29, 0.21, 0.34); bushy(b, 0.27, 0.07, 0.025); gable(r, 0.6, 0.3, 0, y + 0.152, -0.08, 0.06);
  },
  flat(b, r, g) {
    b.push(bx(0.68, 0.012, 0.58, '#d9d2c2', 0, 0.036, 0)); for (const s of [1, -1]) { b.push(xf(loft([{ y: 0, x: 0.13, z: 0.12 }, { y: 0.07, x: 0.12, z: 0.03, oz: -0.08 }], '#6b8a4c', RECT, 0.08), s * 0.2, 0.04, 0.15)); for (let i = 0; i < 7; i++) b.push(xf(blob(R(0.018, 0.034), P(GREEN), 0.25, 0), s * R(0.1, 0.31), R(0.05, 0.09), R(0.05, 0.25))); for (let i = 0; i < 8; i++) { const t = 0.42 + i * 0.17; b.push(xf(box(0.06, 0.012 * (i + 1), 0.026, '#f7f3ea', 0.02), s * Math.sin(t) * 0.125, 0.042 + 0.006 * (i + 1), 0.13 + Math.cos(t) * 0.125, s * (t - Math.PI / 2))); } palmy(b, s * 0.27, 0.16, 0.2); b.push(bx(0.2, 0.17, 0.2, IV, s * 0.22, 0.12, -0.1, 0, 0, 0, 0.01), bx(0.2, 0.09, 0.14, IV, s * 0.22, 0.25, -0.14, 0, 0, 0, 0.01)); gable(b, 0.22, 0.18, s * 0.22, 0.295, -0.14, 0.05); for (const x of [-0.05, 0.05]) { b.push(bx(0.05, 0.05, 0.01, BLK, s * 0.22 + x, 0.14, 0.002)); g.push(bx(0.042, 0.042, 0.01, WARM, s * 0.22 + x, 0.14, 0.004)); } b.push(bx(0.2, 0.004, 0.004, BLK, s * 0.22, 0.23, -0.005)); for (let i = 0; i < 9; i++) b.push(bx(0.003, 0.03, 0.003, BLK, s * 0.22 - 0.095 + i * 0.024, 0.216, -0.005)); }
    b.push(xf(cyl(0.09, 0.09, 0.085, 14, IV, 0.02), 0, 0.085, 0.1), xf(cyl(0.096, 0.096, 0.01, 14, '#a8503c'), 0, 0.13, 0.1), bx(0.25, 0.09, 0.16, IV, 0, 0.085, 0), bx(0.27, 0.12, 0.28, IV, 0, 0.17, -0.1, 0, 0, 0, 0.01)); const y = 0.232; walls(b, 0.27, 0.14, 0.28, 0, y, -0.1); const I = []; inside(I, 0.27, 0.28, y + 0.004, '#efe7d8', '#cdb083'); b.push(...I.map((q) => xf(q, 0, 0, -0.1))); b.push(bx(0.19, 0.1, 0.012, BLK, 0, y + 0.065, 0.04)); for (let i = 0; i < 3; i++) g.push(bx(0.054, 0.088, 0.012, WARM, -0.06 + i * 0.06, y + 0.065, 0.043)); gable(r, 0.31, 0.32, 0, y + 0.142, -0.1, 0.07);
  },
  townhouse(b, r, g) {
    b.push(bx(0.68, 0.012, 0.58, '#cdb588', 0, 0.036, 0)); for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) if ((i * 3 + j) % 4) b.push(bx(0.07, 0.006, 0.07, P(['#d9b36a', '#cfa55c', '#e0c083']), -0.24 + i * 0.076, 0.044, -0.02 + j * 0.042, (i + j) * 0.3));
    b.push(bx(0.34, 0.16, 0.26, IV, -0.14, 0.115, -0.13, 0, 0, 0, 0.01)); const y = 0.196; walls(b, 0.34, 0.15, 0.26, -0.14, y, -0.13); const I = []; inside(I, 0.34, 0.26, y + 0.004, '#8f4f2e', '#a8352c'); b.push(...I.map((q) => xf(q, -0.14, 0, -0.13))); gable(r, 0.38, 0.3, -0.14, y + 0.152, -0.13, 0.065);
    b.push(arch(0.07, 0.115, 0.014, '#e9e2d2', -0.14, 0.04, 0)); b.push(arch(0.056, 0.105, 0.016, '#5a3a28', -0.14, 0.04, 0.003)); slope(b, 0.11, 0.045, -0.14, 0.172, 0.018, 0.4); for (const x of [-0.24, -0.14, -0.04]) { b.push(bx(0.052, 0.085, 0.01, '#4f7a3c', x, y + 0.07, 0.002)); g.push(bx(0.04, 0.073, 0.01, WARM, x, y + 0.07, 0.004)); b.push(bx(0.004, 0.073, 0.006, '#4f7a3c', x, y + 0.07, 0.01)); }
    // Stair tower, garage, and the blue fountain
    b.push(bx(0.13, 0.42, 0.14, IV, 0.13, 0.25, -0.1, 0, 0, 0, 0.01)); b.push(xf(cyl(0.012, 0.108, 0.05, 4, TILE[0], 0.1), 0.13, 0.485, -0.1, Math.PI / 4)); for (const x of [0.105, 0.155]) b.push(arch(0.018, 0.04, 0.006, '#8c3f2c', x, 0.39, -0.03)); b.push(bx(0.13, 0.12, 0.2, IV, 0.265, 0.1, -0.13, 0, 0, 0, 0.01), bx(0.09, 0.075, 0.01, '#3a3432', 0.265, 0.08, -0.03)); slope(b, 0.15, 0.22, 0.265, 0.175, -0.13, 0.16);
    b.push(arch(0.13, 0.14, 0.03, '#2b2fa6', 0.1, 0.04, 0.09), arch(0.08, 0.115, 0.034, '#2f8fa0', 0.1, 0.045, 0.092), xf(cyl(0.075, 0.075, 0.05, 12, '#2b2fa6', 0.06), 0.1, 0.065, 0.15), xf(cyl(0.064, 0.064, 0.01, 12, '#8fd4e6'), 0.1, 0.09, 0.15), bx(0.008, 0.045, 0.008, '#bfe6ef', 0.1, 0.11, 0.135)); for (let i = 0; i < 6; i++) b.push(bx(0.012, 0.012, 0.012, '#f7f5ee', 0.05 + (i % 2) * 0.1, 0.075 + (i >> 1) * 0.025, 0.122, 0, 0, 0.785));
    for (const [x, z] of [[-0.28, 0.12], [-0.22, 0.2], [0.24, 0.2], [-0.3, 0.05]]) { for (let i = 0; i < 6; i++) b.push(xf(cone(0.008, 0.06, 4, P(['#7fae98', '#8fbfa0'])), x + Math.cos(i) * 0.016, 0.062, z + Math.sin(i) * 0.016, -i, 0, -0.7)); } bushy(b, 0.3, 0.06, 0.03); bushy(b, -0.08, 0.24, 0.026, '#d14f7c'); palmy(b, -0.3, 0.24, 0.26);
  },
};
export function makeModel(id) {
  const o = new THREE.Group(), b = [bx(0.74, 0.03, 0.64, '#7a5236', 0, 0.015, 0, 0, 0, 0, 0.05), bx(0.75, 0.008, 0.65, '#d9b45a', 0, 0.026, 0)], r = [], g = []; BUILD[id](b, r, g); const roof = mesh(r); o.add(mesh(b), mesh(g, MAT_GLOW, false, false), roof); const s = textPlane('SOLD', 0.15, { color: '#fdfaf2', bg: '#c8322a', border: '#fdfaf2', font: FUT, weight: 800, pad: 26 }); s.position.set(0, 0.2, 0.33); s.rotation.set(-0.12, 0, 0.16); s.visible = false; o.add(s); return Object.assign(o, { roof, sold: s });
}

// ---------- The office ----------
const TZ = 0.3, TOP = 0.86, BACK = Math.PI; // the models face the door, so left to right runs the other way
export function makeOffice(g) {
  const Z0 = -3.6, XS = [1, 0, -1].map((x) => x * (g.camera.aspect < 1 ? 0.86 : 1.05)) /* closer together on a phone, so all three fit */, look = createOutlook(g, g.street.places.officeView, Z0, 0.5), k = roomKit(4.6, Z0, 3.4, 3.1), { b, put, block, round, X, Z1, H } = k, OAK = ['#d3b083', '#c9a273', '#dcbb90'];
  // You come in off the plaza with the glass behind you, facing the table and the name on the back wall
  for (let x = -X, i = 0; x < X - 0.01; x += 0.3, i++) for (let z = Z0 - (i % 3) * 0.6; z < Z1; z += 1.8) { const a = Math.max(z, Z0), e = Math.min(z + 1.785, Z1); if (e > a) b(0.292, 0.05, e - a, P(OAK), Math.min(x + 0.15, X), -0.025, (a + e) / 2, 0, 0, 0, 0.05); } b(X * 2, 0.02, Z1 - Z0, '#8a6a48', 0, -0.055, -0.1);
  k.front([[0, 0.02, 1.9, 2.5], [-2.85, 0.45, 2.7, 2.08], [2.85, 0.45, 2.7, 2.08]], { wall: '#fbf8f1' }, look.glass, '#24262a', [2, 1]); for (const s of [1, -1]) b(0.14, H, Z1 - Z0 + 0.4, '#fbf8f1', s * (X + 0.07), H / 2, -0.1, 0, 0, 0, 0); b(X * 2 + 0.3, H, 0.14, NAVY, 0, H / 2, Z1 + 0.07, 0, 0, 0, 0); b(X * 2 + 0.3, 0.12, Z1 - Z0 + 0.5, '#fffdf8', 0, H + 0.06, -0.1, 0, 0, 0, 0); for (const s of [1, -1]) b(0.03, 0.14, Z1 - Z0, '#fffdf6', s * (X - 0.012), 0.07, -0.1);
  k.light('#fffaf0', '#c9b08c', 1.95, [3.4, 6.6, Z0 - 7], [[0, 2.5, 0.2, 9, 6, '#fff0d6'], [-3, 2.3, 1.8, 7, 6, '#fff0d6'], [3, 2.3, 1.8, 7, 6, '#fff0d6']]); for (const x of [-3, 0, 3]) { b(0.05, 0.03, 4.4, BLK, x, H - 0.05, 0); for (let z = -1.6; z < 2.2; z += 1.2) { k.L.push(xf(cyl(0.05, 0.06, 0.15, 7, BLK), x, H - 0.17, z, 0, 0.5)); k.glow(xf(cyl(0.045, 0.045, 0.01, 7, '#fff3d2', 0), x, H - 0.245, z + 0.04, 0, 0.5)); } }

  // The name on the back wall, over what Jason has sold and what he hasn't yet. Gold frames, navy plates, a picture light on each
  { const t = textPlane(OFFICE.name, 0.5, { color: '#fdfaf2', font: SER, weight: 700, pad: 8 }); t.position.set(0, 2.62, Z1 - 0.02); t.rotation.y = Math.PI; k.scene.add(t); const u = textPlane('INTERNATIONAL REALTY', 0.13, { color: '#d9b45a', font: FUT, weight: 600, pad: 6 }); u.position.set(0, 2.3, Z1 - 0.02); u.rotation.y = Math.PI; k.scene.add(u); }
  LISTINGS.forEach(([, name, tag], i) => {
    const back = i < 3, w = back ? 1.62 : 1.35, h = w * 2 / 3, G = new THREE.Group(), l = [bx(w + 0.14, h + 0.14, 0.05, '#c39a45', 0, 0, 0), bx(w + 0.07, h + 0.07, 0.06, '#e3c274', 0, 0, 0), bx(0.4, 0.03, 0.05, '#c39a45', 0, h / 2 + 0.17, 0.12), bx(0.02, 0.1, 0.12, '#c39a45', 0, h / 2 + 0.13, 0.05), bx(0.86, 0.17, 0.03, NAVY, 0, -h / 2 - 0.19, 0)]; G.add(mesh(l), mesh([bx(0.36, 0.012, 0.035, '#fff3d2', 0, h / 2 + 0.152, 0.12)], MAT_GLOW, false, false));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: listingTexture(i) })); m.position.z = 0.034; const t = textPlane(name, 0.085, { color: '#fdfaf2', font: SER, weight: 600, pad: 6 }), u = textPlane(tag, 0.05, { color: '#d9b45a', font: FUT, weight: 700, pad: 4 }); t.position.set(0, -h / 2 - 0.165, 0.018); u.position.set(0, -h / 2 - 0.23, 0.018); G.add(m, t, u);
    if (back) { G.position.set([-1, 0, 1][i] * 2.45, 1.42, Z1 - 0.03); G.rotation.y = Math.PI; } else { G.position.set(X - 0.03, 1.62, [-1.95, -0.35][i - 3]); G.rotation.y = -Math.PI / 2; } k.scene.add(G);
  });
  // A map of the road with pins in it
  { const o = [bx(2.6, 1.2, 0.04, '#6a4a30', 0, 0, 0), bx(2.5, 1.1, 0.045, '#e9dfc6', 0, 0, 0, 0, 0, 0, 0), bx(2.5, 0.12, 0.05, '#a9b8a0', 0, 0.42, 0), bx(2.5, 0.14, 0.05, '#8fb6c4', 0, -0.46, 0)]; for (let i = 0; i < 12; i++) o.push(bx(0.23, 0.05, 0.052, '#fdfaf2', -1.13 + i * 0.205, 0.04 + Math.sin(i * 0.55) * 0.1, 0, 0, 0, Math.cos(i * 0.55) * 0.24)); for (let i = 0; i < 26; i++) { const u = -1.15 + (i >> 1) * 0.18; o.push(bx(0.1, 0.07, 0.056, P(['#c9b79a', '#d9c7a6', '#b9a98c']), u, 0.04 + Math.sin((u + 1.13) / 0.205 * 0.55) * 0.1 + (i % 2 ? 0.12 : -0.12), 0, 0, 0, 0.1)); } for (const [x, y] of [[-0.62, -0.02], [0.2, 0.18], [0.62, -0.06]]) o.push(xf(ico(0.035, 0, '#c8322a'), x, y, 0.08)); put(o, -X + 0.04, -0.5, Math.PI / 2, 1.65); }

  // The table with three homes on it
  put(F.plank(3.5, 0.95, TOP - 0.03, '#c9a273', '#b98d5c'), 0, TZ); block(-1.75, 1.75, TZ - 0.5, TZ + 0.5); const models = {}; HOMES.forEach((h, i) => { const m = makeModel(h.id); m.position.set(XS[i], TOP, TZ + 0.06); m.rotation.y = BACK; k.scene.add(m); models[h.id] = { o: m, home: m.position.clone() }; const t = textPlane(cash(h.price), 0.085, { color: NAVY, bg: '#fdfaf2', border: '#d9b45a', font: FUT, weight: 700, pad: 22 }); t.position.set(XS[i], TOP + 0.045, TZ - 0.37); t.rotation.set(0, BACK, 0); t.rotateX(-0.35); k.scene.add(t); });
  // Paige's desk, Warren's phone calls, chairs, water with lemons in it
  put([bx(1.7, 0.06, 0.72, '#fdfaf2', 0, 0.75, 0), ...[1, -1].map((s) => bx(0.06, 0.74, 0.66, '#d9b45a', s * 0.78, 0.37, 0)), bx(0.5, 0.32, 0.02, '#d9dee0', 0.3, 1.02, -0.12), bx(0.46, 0.27, 0.025, '#5f8fae', 0.3, 1.03, -0.12), bx(0.1, 0.12, 0.1, '#c9ced2', 0.3, 0.82, -0.12), bx(0.3, 0.012, 0.22, '#ffffff', -0.35, 0.79, 0.06, 0.2), bx(0.12, 0.012, 0.2, '#23344c', -0.02, 0.79, 0.1, -0.1)], -2.95, 1.9, Math.PI); block(-3.85, -2.05, 1.5, 2.3); put(F.chair('#24262a', '#24262a'), -2.95, 2.62, Math.PI); round(-2.95, 2.62, 0.28);
  for (const [x, r] of [[2.4, 0.5], [3.7, -0.5]]) { put(F.sofa(0.86, '#efe7d8', '#b98a58'), x, 2.45, Math.PI + r); round(x, 2.45, 0.48); } put(F.table(0.26, 0.46, '#fdfaf2', '#d9b45a'), 3.05, 2.1); round(3.05, 2.1, 0.28); k.L.push(xf(cyl(0.09, 0.06, 0.12, 9, '#fdfaf2'), 3.05, 0.54, 2.1)); for (let i = 0; i < 5; i++) k.L.push(xf(cone(0.03, 0.2, 4, P(['#ffffff', '#f4e6ee'])), 3.05 + Math.cos(i * 1.3) * 0.05, 0.7 + (i % 2) * 0.05, 2.1 + Math.sin(i * 1.3) * 0.05, i, 0.25));
  put(F.shelf(1.1, 2, '#c9a273', 0.36), X - 0.24, 0.75, -Math.PI / 2); block(X - 0.45, X, 0.15, 1.35); k.S.push(xf(cyl(0.11, 0.11, 0.3, 9, '#cfe4ea'), X - 0.26, 1.06, 0.55)); for (let i = 0; i < 4; i++) k.L.push(xf(cyl(0.04, 0.04, 0.012, 9, '#f2d84a'), X - 0.26 + Math.cos(i * 1.6) * 0.05, 1 + i * 0.05, 0.55 + Math.sin(i * 1.6) * 0.05, i, 1.2)); put(F.olive(1.25), 3.95, -2.95); round(3.95, -2.95, 0.36); put(F.plant(1.05, '#fdfaf2', 11), -4.05, -2.95); round(-4.05, -2.95, 0.32);

  const jason = makeJason({ glass: false }); jason.pos.set(-1.5, 0, 1.3); jason.group.rotation.y = Math.PI - 0.38; k.scene.add(jason.group); round(-1.5, 1.3, 0.4);
  const paige = makePerson({ fem: true, skin: '#eab892', hair: 'bob', hairColor: '#7a4a2c', topColor: '#f4efe3', under: '#23344c', bottomColor: '#f4efe3', shoeColor: '#c9a273', earrings: '#d9b45a', smile: true, h: 1.02 }); paige.pos.set(-2.95, seatY(paige, 0.47), 2.6); paige.group.rotation.y = Math.PI; paige.pose('sit', 1); k.scene.add(paige.group);
  const warren = makePerson({ skin: '#d9a077', hair: 'swoop', hairColor: '#4a4642', topColor: '#8fb0c8', under: '#ffffff', bottomColor: '#3a4152', shoeColor: '#6a4430', belt: '#6a4430', h: 1.04 }); warren.pos.set(3.25, 0, 1.15); warren.group.rotation.y = -2.5; warren.pose('phone', 1); k.scene.add(warren.group); round(3.25, 1.15, 0.3);
  k.dx = 0; const room = k.done({ bg: '#f3ecdf', place: 'office', models, jason, paige, warren, spot: { x: 0, z: -0.95 }, start: [0, Z0 + 0.95], atDoor: (p) => Math.abs(p.x) < 0.85 && p.z < Z0 + 0.64 }); look.open(room); const at = { Jason: [jason, 2.5], Paige: [paige, 1.75], Warren: [warren, 2.15] }; let t = 7, n = 0; for (const id in models) models[id].o.sold.visible = g.money.own(id);
  room.shut = () => look.close(); room.update = (dt) => { jason.shaka.visible = jason.poseName === 'wave' || jason.poseName === 'cheer'; jason.update(dt, 0); paige.update(dt, 0); warren.update(dt, 0); warren.nudge?.('head', 0.12, Math.sin(g.now * 0.7) * 0.25); look.update(dt); if (g.control && (t -= dt) < 0) { t = R(13, 19); const [who, line] = OFFICE.desk[n++ % OFFICE.desk.length]; bubble(at[who][0].group, line, { who, y: at[who][1], t: 3.4, wait: true }); } }; return room;
}

// ---------- Your visit ----------
// free: you wandered in on your own. Comes back with 'buy' if you left a homeowner, 'pick' if you chose one to save for
export async function officeVisit(g, ui, when, free) {
  const { player: pl } = g, O = g.street.places, out = O.officeOut; g.control = false; g.setObjective(null); g.npcs.clearHazards(); await ui.fade(true); const room = makeOffice(g), shut = () => room.shut(); g.temp.push(shut); g.enter(room, ...room.start, 0); sfx.shopbell(); room.jason.pose('wave'); await ui.fade(false);
  const say = (t, s = 4) => (innerHeight < 480 && !g.control ? speak('Jason', t) : bubble(room.jason.group, t, { who: 'Jason', y: 2.5, t: s })), leave = async (v) => { g.control = false; await ui.fade(true); clearBubbles(); ui.shop(null); pl.group.visible = true; g.temp.splice(g.temp.indexOf(shut), 1); shut(); g.exit(out.x, out.z, out.yaw); await ui.fade(false); return v; };
  say(OFFICE.hello, 4.6); g.after(2.4, () => { if (room.jason.poseName === 'wave') room.jason.pose(null); }); g.control = true;
  for (let far = true; ;) {
    if (!free) { ui.hint('Three homes on the table. Have a look', 4200); g.setObjective(room.spot); await g.reach(0.8); }
    else { ui.hint('Look at the homes on the table, or walk back out', 4500); const go = await when(g, () => { const p = pl.pos, d = Math.hypot(p.x - room.spot.x, p.z - room.spot.z); if (d > 1.4) far = true; return room.atDoor(p) ? 'out' : far && d < 0.8 ? 'look' : null; }); if (go === 'out') { ui.hint('', 1); return leave(null); } far = false; }
    ui.hint('', 1); g.control = false; g.setObjective(null); const v = await atTable(g, ui, room, say, free); if (v) return leave(v); say(OFFICE.bye, 3); g.control = true; pl.pos.set(0, 0, -2.4); g.camYaw = pl.group.rotation.y = Math.PI; g.snap = true;
  }
}
// Lift a home off the table, turn it round, pop the roof off for a look inside, then sign or save up
async function atTable(g, ui, room, say, free) {
  const { player: pl, camera: cam, money: M } = g, { models, jason } = room, tall = cam.aspect < 1, low = innerHeight < 480, E = V3(0, 1.82, TZ - (tall ? 3.3 : 2.35)), T = V3(0, tall ? 0.72 : 0.86, TZ), aim = () => { cam.position.copy(E); cam.fov = tall ? 76 : low ? 48 : 52; cam.lookAt(T); }; let v = null;
  const tidy = () => { ui.shop(null); pl.group.visible = true; }; g.temp.push(tidy); const c0 = cam.position.clone(), q0 = cam.quaternion.clone(), f0 = cam.fov; clearBubbles(); pl.pose(null); ui.bars(true); aim(); const q1 = cam.quaternion.clone(), f1 = cam.fov, fw = V3(0, 0, -1).applyQuaternion(q1), up = V3(0, 1, 0).applyQuaternion(q1);
  await g.shot(0.9, (k) => { const s = smooth(k); cam.position.lerpVectors(c0, E, s); cam.quaternion.slerpQuaternions(q0, q1, s); cam.fov = lerp(f0, f1, s); if (k > 0.35) pl.group.visible = false; }); jason.pose('give'); g.after(1.4, () => { if (jason.poseName === 'give') jason.pose(null); });
  for (;;) {
    const c = await g.hold(ui.choose([...HOMES.map((h) => ({ label: `${h.short} ${M.own(h.id) ? '(yours)' : cash(h.price)}` })), ...(free && !v ? [{ label: 'Just looking' }] : v || M.pick || M.homes.length ? [{ label: 'Head out' }] : [])]), aim), h = HOMES[c]; clearBubbles(); ui.shop(null); if (!h) { if (!free) v ||= 'out'; break; }
    const { o, home } = models[h.id], d = tall ? 1.36 : low ? 1.5 : 1.42, hold = E.clone().addScaledVector(fw, d).addScaledVector(up, (tall ? 0.16 : 0.05) - 0.17), y0 = o.roof.position.y; let t = 0; sfx.pop(); say(h.line, 5.5);
    const show = (dt) => { t += dt; aim(); o.position.copy(hold); o.position.y += Math.sin(t * 1.5) * 0.006; o.rotation.y = BACK + Math.sin(t * 0.55) * 0.75; const k = smooth(Math.min(1, Math.max(0, t - 1.3) / 0.9)); o.rotation.x = k * -0.4; /* tip it forward for a look inside */ o.roof.position.y = y0 + k * 0.17; o.roof.rotation.z = k * 0.1; };
    await g.shot(0.75, (k) => { const s = smooth(k); aim(); o.position.lerpVectors(home, hold, s); o.position.y += Math.sin(s * Math.PI) * 0.1; }); const own = M.own(h.id), can = M.cash >= h.down;
    ui.shop({ name: h.name, price: h.price, note: own ? 'Yours. The keys are in your pocket' : `${h.address}. ${h.note}. ${cash(h.down)} down` }, {});
    const take = await g.hold(ui.choose(own ? [{ label: 'Put it back' }] : [{ label: can ? `Sign for it: ${cash(h.down)} down` : M.pick === h.id ? 'Keep saving for it' : 'Save up for this one' }, { label: 'Put it back' }]), show); clearBubbles(); ui.shop(null);
    if (!own && take === 0) {
      if (can) { // Signed. SOLD goes on the model, and the sign out front changes too
        M.change(-h.down); M.homes.push(h.id); M.pick = null; v = 'buy'; sfx.coin(); g.signs?.(); await g.shot(0.35, show); o.sold.visible = true; sfx.setdown(); ui.alert('HOMEOWNER'); say(OFFICE.sold, 4.6); jason.pose('cheer'); g.after(2.2, () => { if (jason.poseName === 'cheer') jason.pose(null); }); const w = o.sold.scale; await g.shot(3.4, (k, q, dt) => { show(dt); w.setScalar(1 + Math.max(0, 1 - q * 5) * 1.6); }); w.setScalar(1);
      } else { M.pick = h.id; v = v || 'pick'; sfx.pen(); say(OFFICE.save, 3.8); await g.shot(1.6, (k, q, dt) => show(dt)); }
      g.trip.write();
    }
    const p0 = o.position.clone(), r0 = o.rotation.y, x0 = o.rotation.x, z0 = o.roof.position.y, w0 = o.roof.rotation.z; sfx.pop(); await g.shot(0.6, (k) => { const s = smooth(k), q = smooth(k * 2); aim(); o.roof.position.y = lerp(z0, y0, q); o.roof.rotation.z = w0 * (1 - q); o.position.lerpVectors(p0, home, s); o.position.y += Math.sin(s * Math.PI) * 0.1; o.rotation.set(lerp(x0, 0, s), lerp(r0, BACK, s), 0); }); o.position.copy(home); o.rotation.set(0, BACK, 0); sfx.setdown(); if (take === 0 && !own) break;
  }
  tidy(); ui.bars(false); g.temp.splice(g.temp.indexOf(tidy), 1); return v;
}
