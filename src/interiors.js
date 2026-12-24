// Lucky's, the Honor Bar and the Baja Vault. Each is its own small scene.
import * as THREE from 'three';
import { box, cyl, cone, ico, blob, loft, xf, mesh, merge, textPlane, rr, pick, clamp, MAT, MAT_SHINY, MAT_GLOW, OCT, HEX, paint } from './geo.js';
import { makePerson, fancy, randomLocal, makeCap } from './people.js';

function bar(o) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(o.dark); scene.fog = new THREE.Fog(o.dark, 14, 30);
  scene.add(new THREE.HemisphereLight('#ffe9cc', '#b0805f', 1.75)); const key = new THREE.DirectionalLight('#ffd9a0', 1.7); key.position.set(3, 8, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, far: 24 }); key.shadow.bias = -0.002; key.shadow.normalBias = 0.03; scene.add(key);
  const warm = new THREE.PointLight('#ffb25a', 26, 12, 1.8); warm.position.set(0, 2.7, -4.8); scene.add(warm); const mid = new THREE.PointLight('#ffc98a', 22, 14, 1.6); mid.position.set(0, 3, 3); scene.add(mid);
  const L = [], G = [], colliders = [];
  // Floor, walls, wainscot
  for (let x = -8; x < 8; x += 1) for (let z = -7; z < 8; z += 1) L.push(xf(box(0.98, 0.06, 0.98, o.check && (x + z) & 1 ? o.floor2 : o.floor, 0.05), x + 0.5, -0.03, z + 0.5));
  L.push(xf(box(16, 4, 0.2, o.wall), 0, 2, -7), xf(box(0.2, 4, 15, o.wall), -8, 2, 0.5), xf(box(0.2, 4, 15, o.wall), 8, 2, 0.5), xf(box(16, 4, 0.2, o.wall), 0, 2, 8.1), xf(box(16, 1.2, 0.3, o.wood), 0, 0.6, 8.05), xf(box(2.2, 2.7, 0.34, '#2a1712'), 0, 1.35, 8.02), xf(box(16, 1.2, 0.3, o.wood), 0, 0.6, -6.95), xf(box(0.3, 1.2, 15, o.wood), -7.95, 0.6, 0.5), xf(box(0.3, 1.2, 15, o.wood), 7.95, 0.6, 0.5));
  for (let z = -6; z < 8; z += 2.4) L.push(xf(box(16, 0.24, 0.22, o.wood), 0, 3.9, z));
  // Bar, back bar and bottles
  L.push(xf(box(9.4, 1.04, 0.7, o.wood, 0.08), 0, 0.52, -3.9), xf(box(9.8, 0.09, 0.95, o.top, 0.06), 0, 1.08, -3.88), xf(cyl(0.035, 0.035, 9.2, 6, '#d9b45a'), 0, 0.22, -3.36, 0, 0, Math.PI / 2));
  for (let i = -5; i <= 5; i++) L.push(xf(box(0.7, 0.72, 0.05, o.panel, 0.1), i * 0.86, 0.55, -3.54));
  L.push(xf(box(9, 1, 0.5, o.wood), 0, 0.5, -6.6)); G.push(xf(box(8.6, 1.75, 0.05, o.back, 0.08), 0, 2.05, -6.83));
  for (const y of [1.3, 1.9, 2.5]) { L.push(xf(box(8.8, 0.06, 0.34, o.wood), 0, y - 0.04, -6.62)); for (let x = -4.2; x < 4.3; x += 0.24) { if (Math.random() < 0.12) continue; const h = rr(0.24, 0.36), c = pick(['#3f7a4a', '#b9762e', '#e6d9b8', '#7a2a22', '#2f5a7a', '#d9b45a', '#e8efe6']); L.push(xf(cyl(0.05, 0.055, h * 0.7, 6, c), x, y + h * 0.35, -6.6), xf(cyl(0.02, 0.028, h * 0.4, 5, c), x, y + h * 0.85, -6.6)); } }
  // Stools (center one is yours)
  const stools = [-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6];
  for (const x of stools) { L.push(xf(cyl(0.05, 0.05, 0.68, 6, '#2a2320'), x, 0.34, -2.9), xf(cyl(0.24, 0.26, 0.05, 8, '#2a2320'), x, 0.03, -2.9), xf(cyl(0.24, 0.21, 0.12, 8, o.leather), x, 0.72, -2.9)); colliders.push([x, -2.9, 0.3]); }
  colliders.push(...Array.from({ length: 12 }, (_, i) => [-5 + i * 0.9, -3.8, 0.5]));
  // Pendants
  for (const [x, z] of [[-3, -3.6], [0, -3.6], [3, -3.6], [-5, 1.4], [5, 1.4], [-5, 5], [5, 5]]) { L.push(xf(box(0.02, 1.2, 0.02, '#222'), x, 3.3, z), xf(cone(0.3, 0.26, 7, o.shade), x, 2.72, z)); G.push(xf(ico(0.1, 0, '#ffe2a0', 0), x, 2.6, z)); }
  // Tables with linen, candles, plates
  const seats = [];
  for (const [x, z] of [[-5.4, 0.6], [-5.4, 4], [5.4, 0.6], [5.4, 4]]) { L.push(xf(cyl(0.8, 0.88, 0.74, 8, o.linen, 0.04), x, 0.4, z), xf(cyl(0.84, 0.84, 0.05, 8, o.linen, 0.02), x, 0.79, z), xf(cyl(0.04, 0.04, 0.1, 6, '#fff'), x, 0.86, z)); G.push(xf(cone(0.03, 0.09, 4, '#ffc45a', 0), x, 0.96, z)); for (const s of [1, -1]) { L.push(xf(cyl(0.17, 0.15, 0.02, 8, '#fff', 0), x + s * 0.45, 0.825, z), xf(box(0.14, 0.05, 0.1, '#7a3a22'), x + s * 0.45, 0.85, z)); L.push(xf(box(0.52, 0.09, 0.52, o.leather), x + s * 1.2, 0.48, z), xf(box(0.09, 0.7, 0.52, o.leather), x + s * 1.44, 0.8, z)); seats.push([x + s * 1.2, z, -s * Math.PI / 2]); } colliders.push([x, z, 1.75]); }
  scene.add(mesh(L), mesh(G, MAT_GLOW, false, false));
  // Framed photos
  const fr = []; for (let i = 0; i < 9; i++) { const z = -5.2 + i * 1.35, w = rr(0.5, 0.8), h = rr(0.6, 0.9), y = 2.3 + rr(-0.2, 0.25); for (const s of [1, -1]) fr.push(xf(box(0.05, h, w, '#1c1917'), s * 7.86, y, z), xf(box(0.06, h * 0.78, w * 0.76, pick(['#d9d5cc', '#a9a59c', '#77736c'])), s * 7.84, y, z), xf(ico(w * 0.18, 0, '#4a4743'), s * 7.8, y + 0.05, z), xf(box(0.05, h * 0.25, w * 0.5, '#2e2b28'), s * 7.8, y - h * 0.24, z)); }
  scene.add(mesh(fr));
  const sign = textPlane(o.name, o.signH, { color: o.signC, glow: o.glow, font: o.font, pad: 50 }); sign.position.set(0, 3.28, -6.7); scene.add(sign);

  // Crowd
  const crowd = []; const put = (p, x, z, ry, pose, y = 0) => { p.pos.set(x, y, z); p.group.rotation.y = ry; if (pose) p.pose(pose, 1); scene.add(p.group); crowd.push(p); };
  seats.forEach(([x, z, r], i) => put(o.guest(), x, z, r, i % 3 === 0 ? 'drink' : 'sit', 0)); crowd.forEach((p, i) => { p.pose('sit', 1); p.pos.y = 0.05; });
  for (const x of stools) if (x) put(o.guest(), x, -2.9, Math.PI, 'sit', 0.3);
  for (const [x, z, r, q] of o.standing) { put(o.guest(), x, z, r, q); colliders.push([x, z, 0.38]); }
  const tender = makePerson(o.tender); tender.pos.set(-3.2, 0, -5.2); scene.add(tender.group);

  const C = { scene, crowd, tender, colliders, seat: { x: 0, z: -2.9, y: 0.3 }, door: { x: 0, z: 6.6 },
    collide(p, r) { for (const [x, z, q] of colliders) { const dx = p.x - x, dz = p.z - z, m = q + r, d = Math.hypot(dx, dz) || 1e-3; if (d < m) { p.x = x + dx / d * m; p.z = z + dz / d * m; } } p.x = clamp(p.x, -7.5, 7.5); p.z = clamp(p.z, -6, 7.4); },
    blocked: (x, z) => Math.abs(x) > 7.6 || z > 7.8 || z < -6.6,
    update(dt) { for (const p of crowd) p.update(dt, 0); tender.update(dt, C.walk || 0); } };
  return C;
}

export const makeLuckys = () => bar({ name: "Lucky's", signH: 1.15, signC: '#ff5a48', glow: '#ff2a1a', font: "Yellowtail, 'Snell Roundhand', cursive", dark: '#2a1a14', floor: '#5a3a28', floor2: '#4a2e20', check: true, wall: '#efe4cf', wood: '#4a2a1c', panel: '#5e3724', top: '#2a1712', back: '#e8a458', leather: '#7a2320', shade: '#26211f', linen: '#fdfaf2', guest: fancy,
  standing: [[-2.2, 1.6, 0.9, 'hold'], [-1.5, 2.2, -2.2, 'hold'], [2.2, 0.4, -1.2, 'hold'], [1.6, 1.1, 2.4, 'cross'], [2.6, 3.9, -2, 'hold'], [1.9, 4.5, 1, 'hold'], [-2.6, 4.6, 1.7, 'cross'], [-1.9, -0.9, 0.4, 'hold'], [3.1, -1.4, -0.8, 'phone'], [-3.3, -0.6, 1.2, 'hold']],
  tender: { fem: true, skin: '#e8b48c', hair: 'pony', hairColor: '#4a2a1c', topColor: '#ffffff', vest: '#17171a', bottomColor: '#17171a', shoeColor: '#111', smile: true, earrings: '#f2c14e' } });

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
