// The Baja Vault: a pop-up shop under the garage. Fringed umbrella, round table of caps, a wall of boxes. Set up like the real stand.
import * as THREE from 'three';
import { box, cyl, ico, xf, mesh, merge, paint, rr, pick, MAT, MAT_SHINY, MAT_GLOW } from './geo.js';
import { makePerson } from './people.js';
import { makeFineCap, trace, ART, KINDS } from './caps.js';
import { sfx } from './audio.js';
import photo from './img/campaign.jpg';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const lit = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.95, ...o });
const NAVY = '#27498c', CREAM = '#f1eadc';

// ---------- Printed things ----------
// The Surf & Saddle throw: palms, cactus and waves
function throwTex() {
  const [c, x] = canvas(1000, 800); x.fillStyle = NAVY; x.fillRect(0, 0, 1000, 800); x.fillStyle = CREAM; trace(x, ART.throw.p, 1000 / 600, 0, -150); x.fill('evenodd'); x.save(); x.translate(1000, 0); x.scale(-1, 1); trace(x, ART.throw.p, 1000 / 600, 0, 330); x.fill('evenodd'); x.restore();
  for (let i = 0; i < 26000; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,30,.06)'; x.fillRect(Math.random() * 1000, Math.random() * 800, 2, 2); } return tex(c);
}
// One sheet for the shipping boxes: monogram end, script side, plain top
function boxGeo() { const g = new THREE.BoxGeometry(0.5, 0.375, 0.64), u = g.attributes.uv, R = { end: [0, 0.5, 0.375, 1], side: [0.375, 0.5, 1, 1], top: [0, 0, 0.5, 0.5] }; ['side', 'side', 'top', 'top', 'end', 'end'].forEach((k, f) => { const [a, b, c, d] = R[k]; for (let i = f * 4; i < f * 4 + 4; i++) u.setXY(i, a + 0.002 + u.getX(i) * (c - a - 0.004), b + 0.002 + u.getY(i) * (d - b - 0.004)); }); return g; }
function boxTex() {
  const [c, x] = canvas(1600, 900); x.fillStyle = '#b98a5c'; x.fillRect(0, 0, 1600, 900); for (let i = 0; i < 9000; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(80,45,15,.07)' : 'rgba(255,225,180,.08)'; x.fillRect(Math.random() * 1600, Math.random() * 900, 5, 2); }
  x.fillStyle = '#1b1917'; trace(x, ART.boxend.p, 1.2); x.fill('evenodd'); trace(x, ART.script.p, 0.95, 860, 230); x.fill('evenodd');
  x.fillStyle = 'rgba(255,245,225,.16)'; x.fillRect(200, 0, 150, 90); x.fillRect(200, 370, 150, 80); x.fillRect(330, 450, 140, 450); x.fillStyle = 'rgba(60,30,10,.5)'; x.fillRect(396, 450, 4, 450); return tex(c);
}
// Knotted net on top, tassels below
function fringeTex() {
  const [c, x] = canvas(768, 256), N = 16, d = 48; x.lineCap = 'round'; const line = (a, b, e, f, w, k) => { x.strokeStyle = k; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(e, f); x.stroke(); }; x.fillStyle = CREAM; x.fillRect(0, 0, 768, 12);
  for (let r = 0; r < 3; r++) for (let i = -1; i <= N; i++) { const o = (r % 2) * d / 2, a = i * d + o, y = 10 + r * 32; line(a, y, a + d / 2, y + 32, 7, '#d9cdb4'); line(a + d, y, a + d / 2, y + 32, 7, '#e9dfca'); x.fillStyle = CREAM; x.beginPath(); x.arc(a + d / 2, y + 32, 7, 0, 7); x.fill(); }
  for (let i = -1; i <= N; i++) { const a = i * d + d / 2, L = 232 + (i % 3) * 9; for (let k = -3; k <= 3; k++) line(a + k * 1.6, 106, a + k * 4.6 + Math.sin(i * 3 + k) * 3, L - Math.abs(k) * 5, 5, ['#efe6d3', '#d8ccb2', '#e5dbc5'][(k + 3) % 3]); x.fillStyle = '#d2c5a8'; x.fillRect(a - 9, 122, 18, 9); }
  return tex(c);
}
// The real campaign photo for the easel. Loaded with the game, so it's ready by the time anyone finds the Vault
const campaign = new THREE.TextureLoader().load(photo); campaign.colorSpace = THREE.SRGBColorSpace; campaign.anisotropy = 8;

// ---------- Cloth over a table ----------
// hx × hz is half the cloth; edge(u, v) gives the nearest point on the table top
function drape(hx, hz, edge, h, folds, uv = 1, deep = 0.05) {
  const nx = 64, nz = 52, p = [], t = [], ix = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = (i / nx * 2 - 1) * hx, v = (j / nz * 2 - 1) * hz, [cx, cz] = edge(u, v), dx = u - cx, dz = v - cz, e = Math.hypot(dx, dz), q = e > 1e-4 ? 1 / e : 0, w = Math.min(1, e / 0.3), f = 0.014 + w * (deep * 0.7 + deep * Math.sin(folds(u, v))); p.push(cx + dx * q * (e > 1e-4 ? f : 0), Math.max(0.012, h - e * 0.98 + 0.004), cz + dz * q * (e > 1e-4 ? f : 0)); t.push(i / nx * uv, (1 - j / nz) * uv); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; ix.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

// ---------- Moroccan straw ball lights ----------
// Palm-leaf strips woven both ways round an open globe, a rope up to the ceiling, and a light inside that throws the weave on the walls
const small = Math.min(innerWidth, innerHeight) < 600;
const STRAW = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, shadowSide: THREE.DoubleSide, emissive: '#b0662a', emissiveIntensity: 0.3 });
const STRAW_IN = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, color: '#ffb455' }); // the lit inside, seen through the gaps
function haloTex() { const [c, x] = canvas(128, 128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,196,110,.75)'); g.addColorStop(0.35, 'rgba(255,160,70,.24)'); g.addColorStop(1, 'rgba(255,140,50,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex(c); }
function strawBall(R, drop, power, halo) {
  const at = (phi, lon, k = 1) => new THREE.Vector3(Math.sin(phi) * Math.sin(lon) * R * k, Math.cos(phi) * R * k, Math.sin(phi) * Math.cos(lon) * R * k), P0 = 0.3, P1 = 2.72, list = [], tones = ['#d8b274', '#c79c5a', '#e4c78c', '#b98a4a'];
  // A flat strip along a path: fn(t) gives the angle down from the top, the angle round, and over or under
  const strip = (fn, n, w, color) => { const v = [], pt = [], e = []; for (let i = 0; i <= n; i++) pt.push(at(...fn(i / n))); pt.forEach((q, i) => { const d = pt[Math.min(n, i + 1)].clone().sub(pt[Math.max(0, i - 1)]), side = q.clone().normalize().cross(d).normalize().multiplyScalar(w * (0.45 + 0.55 * Math.hypot(q.x, q.z) / R)); e.push([q.clone().add(side), q.clone().sub(side)]); });
    for (let i = 0; i < n; i++) { const [a, b] = e[i], [c, d] = e[i + 1]; for (const q of [a, b, d, a, d, c]) v.push(q.x, q.y, q.z); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); list.push(paint(g, color, 0.05)); };
  const N = 13; for (const dir of [1, -1]) for (let k = 0; k < N; k++) { const o = k * Math.PI * 2 / N + rr(-0.05, 0.05); strip((t) => [P0 + t * (P1 - P0), o + dir * t * 1.75, 1 + dir * 0.018 * Math.cos(t * 7 * Math.PI)], 16, R * 0.05, tones[k % 4]); }
  for (const [phi, w] of [[P0, 0.075], [1.02, 0.028], [1.57, 0.032], [2.12, 0.028], [P1, 0.06]]) strip((t) => [phi, t * Math.PI * 2, 1.03], 26, R * w, '#a87a3f');
  // Loose ends, because it is handmade
  for (let i = 0; i < 16; i++) { const phi = rr(0.4, 2.7), lon = rr(0, 6.28), a = rr(-0.5, 0.5); strip((t) => [phi + t * 0.16, lon + t * a, 1.02 + t * 0.13], 2, R * 0.012, tones[i % 4]); }
  const g = new THREE.Group(), ball = new THREE.Group(), lamp = new THREE.PointLight('#ffb765', power, 5, 1.7), glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.55 })); glow.scale.setScalar(R * 4.4);
  lamp.castShadow = true; lamp.shadow.mapSize.setScalar(small ? 256 : 512); lamp.shadow.camera.near = 0.04; lamp.shadow.bias = -0.004; lamp.shadow.radius = 2; lamp.shadow.autoUpdate = false; lamp.shadow.needsUpdate = true; // drawn once: the shadows then sway with the ball
  const weave = mesh(list, STRAW, true, false); ball.add(weave, new THREE.Mesh(weave.geometry, STRAW_IN), mesh([xf(ico(R * 0.2, 1, '#ffe3ad', 0), 0, 0, 0)], MAT_GLOW, false, false), glow); if (power) ball.add(lamp); ball.position.y = -drop;
  g.add(ball, mesh([xf(cyl(0.008, 0.008, drop - R * 0.9, 5, '#b08a55'), 0, -(drop - R * 0.9) / 2, 0), xf(cyl(0.045, 0.055, 0.03, 8, '#8a6335'), 0, -0.015, 0), xf(cyl(R * 0.12, R * 0.3, R * 0.14, 8, '#a87a3f'), 0, -drop + R * 0.98, 0)], MAT, false)); return g;
}

export function makeVault() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0b0908'); scene.fog = new THREE.Fog('#0b0908', 6, 13);
  const add = (geo, m, x = 0, y = 0, z = 0, ry = 0, rx = 0, cast = true) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, 0, 'YXZ'); q.castShadow = cast; q.receiveShadow = true; scene.add(q); return q; };
  scene.add(new THREE.HemisphereLight('#8f93a8', '#3a2c22', 1.05));
  // The one bare bulb is still here, plus a warm lamp tucked up inside the umbrella
  const bulb = new THREE.Group(), pl = new THREE.PointLight('#ffe2b8', 17, 10, 1.6); pl.castShadow = true; pl.shadow.autoUpdate = false; pl.shadow.mapSize.set(1024, 1024); pl.shadow.bias = -0.002; pl.shadow.normalBias = 0.02; pl.position.y = -0.85; bulb.add(pl, mesh([xf(box(0.012, 0.8, 0.012, '#111'), 0, -0.4, 0), xf(cyl(0.03, 0.03, 0.06, 6, '#2a2a2a'), 0, -0.8, 0)], MAT, false), mesh([xf(ico(0.055, 1, '#fff0c4', 0), 0, -0.87, 0)], MAT_GLOW, false, false)); bulb.position.set(-1.25, 3.05, 1.35); scene.add(bulb);
  const lamp = new THREE.PointLight('#ffd9a0', 5.5, 4.6, 1.5); lamp.position.set(0, 1.98, 0.05); scene.add(lamp);

  // Two straw globes to the side of the umbrella, one low and one high. An upright phone sees less of the room, so they hang closer in
  const halo = haloTex(), balls = (innerWidth < innerHeight ? [[0.23, 0.82, 2.6, 1.16, 0.86], [0.155, 1.04, 1.8, 1.42, 0.46]] : [[0.23, 0.93, 5.5, 1.52, 0.5], [0.155, 1.22, 3, 2.0, 0.12]]).map(([R, drop, power, x, z]) => { const b = strawBall(R, drop, small && R < 0.2 ? 0 : power, halo); // on phones only the big one is a real light, to keep it smooth
    b.position.set(x, 3.05, z); scene.add(b); return b; });

  // Bare concrete room
  const X = 2.75, Z0 = -3.1, Z1 = 3.3, D = Z1 - Z0, zc = (Z0 + Z1) / 2, L = [xf(box(X * 2, 0.1, D, '#6d655a', 0.06), 0, -0.05, zc), xf(box(X * 2, 3.1, 0.1, '#83786a', 0.05), 0, 1.55, Z0), xf(box(0.1, 3.1, D, '#7b7062', 0.05), -X, 1.55, zc), xf(box(0.1, 3.1, D, '#7b7062', 0.05), X, 1.55, zc), xf(box(X * 2, 0.1, D, '#4a4239', 0.06), 0, 3.1, zc), xf(cyl(0.05, 0.05, D, 7, '#8c9195'), -X + 0.16, 2.78, zc, 0, Math.PI / 2), xf(cyl(0.035, 0.035, X * 2, 7, '#a0694a'), 0, 2.9, Z0 + 0.2, 0, 0, Math.PI / 2)];
  for (const z of [-1.7, 0.2, 2.1]) L.push(xf(box(0.14, 0.2, 0.05, '#5b5f63'), -X + 0.14, 2.86, z)); for (let i = 0; i < 5; i++) L.push(xf(box(rr(0.5, 1.3), 0.004, 0.012, '#4f483f'), rr(-2, 2), 0.004, rr(-1, 2.6), rr(-0.8, 0.8)));

  // Umbrella: eight canvas panels, wooden ribs, vent cap and finial
  const U = { x: 0, z: -0.5, r: 1.52 }, tau = Math.PI * 2, corner = (k, r, y) => { const a = (k + 0.5) * tau / 8; return [U.x + Math.sin(a) * r, y, U.z + Math.cos(a) * r]; };
  { const rings = [[0.06, 2.74], [0.5, 2.57], [1.02, 2.35], [U.r, 2.1]], v = [], w = []; for (let k = 0; k < 8; k++) { for (let i = 0; i < 3; i++) { const a = corner(k, ...rings[i]), b = corner(k + 1, ...rings[i]), c = corner(k + 1, ...rings[i + 1]), d = corner(k, ...rings[i + 1]); v.push(...a, ...d, ...c, ...a, ...c, ...b); } const t = [U.x, 2.8, U.z], a = corner(k, 0.36, 2.67), b = corner(k + 1, 0.36, 2.67), m = a.map((q, i) => (q + b[i]) / 2); m[1] += 0.03; w.push(...t, ...a, ...m, ...t, ...m, ...b); }
    const g = (l) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); return paint(q, '#f3ede0', 0.03); }, m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, side: THREE.DoubleSide, emissive: '#6b5a40', emissiveIntensity: 0.55 }); add(merge([g(v), g(w)]), m, 0, 0, 0, 0, 0, false);
    const ft = new THREE.MeshStandardMaterial({ map: fringeTex(), alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 1, emissive: '#6b5a40', emissiveIntensity: 0.4 }); for (let k = 0; k < 8; k++) { const a = corner(k, U.r, 2.1), b = corner(k + 1, U.r, 2.1), an = (k + 1) * tau / 8, q = add(new THREE.PlaneGeometry(Math.hypot(a[0] - b[0], a[2] - b[2]), 0.39), ft, (a[0] + b[0]) / 2, 1.912, (a[2] + b[2]) / 2, an, 0, false); q.userData.sway = k; }
    const W = '#7d5230'; L.push(xf(cyl(0.03, 0.03, 2.8, 8, W), U.x, 1.4, U.z), xf(cyl(0.07, 0.07, 0.1, 8, W), U.x, 2.05, U.z), xf(cyl(0.05, 0.075, 0.05, 8, W), U.x, 2.82, U.z), xf(ico(0.07, 1, '#8a5a34'), U.x, 2.9, U.z), xf(cyl(0.012, 0.03, 0.07, 6, W), U.x, 2.99, U.z));
    for (let k = 0; k < 8; k++) { const a = corner(k, 0.06, 2.05), b = corner(k, 1.02, 2.33), h = Math.hypot(b[0] - a[0], b[2] - a[2]), r = Math.hypot(h, b[1] - a[1]); L.push(xf(box(0.022, 0.03, r, W), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, (k + 0.5) * tau / 8, -Math.atan2(b[1] - a[1], h))); }
    L.push(xf(cyl(0.34, 0.38, 0.05, 14, '#1d1d1f'), U.x, 0.03, U.z), xf(cyl(0.05, 0.05, 0.3, 8, '#1d1d1f'), U.x, 0.2, U.z)); for (let i = 0; i < 14; i++) L.push(xf(box(0.018, 0.012, 0.2, '#35353a'), U.x + Math.sin(i * 0.449) * 0.24, 0.06, U.z + Math.cos(i * 0.449) * 0.24, i * 0.449)); }

  // Round table up front under the throw; white table to the right
  const T = { x: -0.02, z: 0.62, r: 0.62, h: 0.78 }, blanket = lit(throwTex(), { side: THREE.DoubleSide });
  add(drape(1.12, 1.04, (u, v) => { const d = Math.hypot(u, v), k = d > T.r ? T.r / d : 1; return [u * k, v * k]; }, T.h, (u, v) => Math.atan2(u, v) * 11 + 0.6), blanket, T.x, 0, T.z, 0.12); L.push(xf(cyl(0.3, 0.33, 0.03, 14, '#1b1b1d'), T.x, 0.02, T.z), xf(cyl(0.035, 0.035, 0.74, 8, '#1b1b1d'), T.x, 0.38, T.z), xf(cyl(T.r, T.r, 0.03, 18, '#2a2a2c'), T.x, T.h - 0.02, T.z));
  const W = { x: 1.98, z: -0.42, ry: -0.3, h: 0.77 }, linen = new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.95, side: THREE.DoubleSide }); add(drape(1.2, 0.98, (u, v) => [Math.max(-0.56, Math.min(0.56, u)), Math.max(-0.33, Math.min(0.33, v))], W.h, (u, v) => (Math.abs(u) > 0.56 ? v : u) * 21, 1, 0.022), linen, W.x, 0, W.z, W.ry); const onW = (u, v) => [W.x + Math.cos(W.ry) * u + Math.sin(W.ry) * v, W.z - Math.sin(W.ry) * u + Math.cos(W.ry) * v];

  // Caps. The three on the round table are the ones you pick up; the rest is stock
  const stand = (x, z, y, h) => L.push(xf(cyl(0.085, 0.09, 0.014, 14, '#222224'), x, y + 0.007, z), xf(cyl(0.007, 0.007, h, 6, '#222224'), x, y + h / 2, z), xf(ico(0.03, 0, '#222224'), x, y + h, z)), cap = (k, x, y, z, ry, rx = 0) => { const c = makeFineCap(k); c.position.set(x, y, z); c.rotation.set(rx, ry, 0, 'YXZ'); scene.add(c); return c; };
  const heroes = [cap('wool', T.x - 0.37, T.h + 0.035, T.z + 0.16, -0.16), cap('cowboy', T.x, T.h + 0.3, T.z - 0.14, 0.02), cap('shelton', T.x + 0.37, T.h + 0.035, T.z + 0.16, 0.16)]; stand(T.x, T.z - 0.14, T.h, 0.42);
  { const s = (u, v, k, up, ry) => { const [x, z] = onW(u, v); if (up) stand(x, z, W.h, up); cap(k, x, W.h + (up ? up - 0.11 : 0.035), z, W.ry + ry); }; s(0.36, -0.12, 'wool', 0.44, 0.1); s(-0.3, 0.14, 'shelton', 0, 0.25); s(0.08, 0.18, 'cowboy', 0, 0.05); s(0.44, 0.17, 'wool', 0, -0.15);
    // Round mirror and the lookbook
    const [mx, mz] = onW(-0.06, -0.16); L.push(xf(cyl(0.075, 0.08, 0.014, 14, '#c8c9cc'), mx, W.h + 0.01, mz), xf(cyl(0.008, 0.008, 0.2, 6, '#c8c9cc'), mx, W.h + 0.11, mz)); const mr = new THREE.Group(); mr.add(mesh([xf(cyl(0.12, 0.12, 0.014, 22, '#d9dadd'), 0, 0, 0, 0, Math.PI / 2)], MAT_SHINY), new THREE.Mesh(new THREE.CircleGeometry(0.106, 22), new THREE.MeshStandardMaterial({ color: '#a9c4dc', roughness: 0.12, metalness: 0.5, emissive: '#5c7f9f', emissiveIntensity: 0.35 }))); mr.children[1].position.z = 0.009; mr.position.set(mx, W.h + 0.31, mz); mr.rotation.set(-0.16, W.ry - 0.2, 0, 'YXZ'); scene.add(mr); const [bx, bz] = onW(-0.02, 0.0); L.push(xf(box(0.2, 0.01, 0.14, '#2b2b2e'), bx, W.h + 0.012, bz, W.ry + 0.2)); }

  // Wall of boxes: towers across the back, spilling round the corners
  { const M = [], O = new THREE.Object3D(), tower = (x, z, n, ry, y = 0) => { for (let i = 0; i < n; i++) { const side = Math.random() < 0.24; O.position.set(x + rr(-0.025, 0.025), y + 0.19 + i * 0.378, z + rr(-0.03, 0.03)); O.rotation.set(0, ry + rr(-0.09, 0.09) + (side ? -Math.PI / 2 : 0), 0); O.scale.set(1, 1, side ? 0.8 : 1); O.updateMatrix(); M.push(O.matrix.clone()); } };
    for (let i = 0; i < 10; i++) tower(-2.42 + i * 0.538, Z0 + 0.42, [6, 7, 5, 6, 7, 6, 7, 5, 7, 6][i], 0); for (const [z, n] of [[-2.0, 5], [-1.4, 4], [-0.82, 2]]) tower(-X + 0.42, z, n, Math.PI / 2 - 0.05); for (const [z, n] of [[-2.0, 6], [-1.42, 3]]) tower(X - 0.42, z, n, -Math.PI / 2 + 0.05);
    tower(-0.98, -0.3, 2, 0.32); tower(X - 0.4, 1.2, 3, -1.1); const im = new THREE.InstancedMesh(boxGeo(), lit(boxTex()), M.length); M.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, new THREE.Color().setScalar(rr(0.86, 1.06))); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); }

  // Easel with the campaign photo
  { const g = new THREE.Group(), w = '#c79a63', leg = (x0, x1, z0, z1, h) => xf(box(0.035, Math.hypot(h, x1 - x0, z1 - z0), 0.022, w), (x0 + x1) / 2, h / 2, (z0 + z1) / 2, 0, Math.atan2(z1 - z0, h), -Math.atan2(x1 - x0, h)); g.add(mesh([leg(-0.42, -0.1, 0.06, -0.12, 2), leg(0.42, 0.1, 0.06, -0.12, 2), leg(0, 0, -0.55, -0.14, 1.9), xf(box(0.86, 0.04, 0.07, w), 0, 0.72, 0.03), xf(box(0.3, 0.035, 0.03, w), 0, 1.92, -0.1)])); const p = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.15, 0.02), [0, 0, 0, 0, 1, 0].map((f) => f ? lit(campaign, { roughness: 0.9, color: '#b9bcc4' }) : new THREE.MeshStandardMaterial({ color: '#1a1714' }))); p.position.set(0, 1.31, -0.01); p.rotation.x = -0.09; p.castShadow = true; g.add(p); g.position.set(-1.28, 0, -0.78); g.rotation.y = 0.36; scene.add(g); }

  // Corner props: beach chair with a throw, canvas tote and surf fin, framed print, star stool
  { const g = new THREE.Group(), al = '#cfd3d6', bl = ['#2f6fc4', '#3b80d6']; const l = []; for (const s of [1, -1]) l.push(xf(box(0.025, 0.95, 0.025, al), s * 0.29, 0.62, -0.3, 0, -0.42), xf(box(0.025, 0.025, 0.62, al), s * 0.29, 0.24, 0.06, 0, -0.1), xf(box(0.025, 0.36, 0.025, al), s * 0.29, 0.14, 0.3, 0, 0.35), xf(box(0.025, 0.36, 0.025, al), s * 0.29, 0.14, -0.18, 0, -0.5), xf(box(0.06, 0.02, 0.42, '#d8d4cb'), s * 0.32, 0.5, 0.0)); for (let i = 0; i < 7; i++) l.push(xf(box(0.56, 0.012, 0.085, bl[i % 2]), 0, 0.245 + Math.abs(i - 3) * 0.006, -0.2 + i * 0.087)); for (let i = 0; i < 8; i++) l.push(xf(box(0.56, 0.095, 0.012, bl[i % 2]), 0, 0.31 + i * 0.094, -0.185 - i * 0.042, 0, -0.42)); g.add(mesh(l));
    const t = new THREE.Mesh(drape(0.3, 0.62, (u, v) => [u, Math.max(-0.04, Math.min(0.04, v))], 1.07, (u, v) => u * 26 + v * 3, 0.6), blanket); t.position.set(0, 0, -0.49); t.rotation.x = 0; t.castShadow = true; g.add(t); g.position.set(-2.0, 0, 0.75); g.rotation.y = 0.72; scene.add(g); }
  { const g = new THREE.Group(), l = [xf(box(0.44, 0.4, 0.17, '#e9dfc8', 0.03), 0, 0.2, 0), xf(box(0.4, 0.012, 0.13, '#8c8270'), 0, 0.402, 0)]; for (const s of [1, -1]) { const h = new THREE.TorusGeometry(0.11, 0.013, 5, 12, Math.PI); l.push(xf(paint(h, '#ded3ba', 0.03), 0, 0.36, s * 0.09, 0, s * 0.3, 0, [1, 1.5, 1])); } g.add(mesh(l)); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.36, 12), blanket); r.rotation.z = Math.PI / 2; r.position.y = 0.43; g.add(r); g.position.set(1.12, 0, 1.0); g.rotation.y = -0.25; scene.add(g);
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.2, 0); s.bezierCurveTo(0.19, 0.09, 0.22, 0.2, 0.33, 0.27); s.bezierCurveTo(0.2, 0.29, 0.03, 0.2, 0, 0); const f = mesh([paint(new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 1 }), '#b8232a', 0.04)], MAT_SHINY); f.position.set(0.8, 0.01, 1.16); f.rotation.set(-0.3, -0.2, 0); scene.add(f); }
  { const [c, x] = canvas(300, 380); x.fillStyle = '#f6f2e8'; x.fillRect(0, 0, 300, 380); x.fillStyle = '#1a2f4e'; trace(x, ART.cowboy.p, 0.36, 42, 105); x.fill('evenodd'); const g = new THREE.Group(); g.add(mesh([xf(box(0.46, 0.57, 0.03, '#4d1f1a', 0.04), 0, 0, 0)])); const q = new THREE.Mesh(new THREE.PlaneGeometry(0.37, 0.47), lit(tex(c), { roughness: 0.4 })); q.position.z = 0.017; g.add(q); g.position.set(-X + 0.12, 1.75, 0.55); g.rotation.y = Math.PI / 2; scene.add(g);
    const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.045 : 0.11; st[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } const sx = -2.2, sz = 1.75; L.push(xf(cyl(0.2, 0.2, 0.05, 14, '#5b3a26'), sx, 0.72, sz), xf(paint(new THREE.ExtrudeGeometry(st, { depth: 0.012, bevelEnabled: false }), '#8e2f2a', 0.04), sx + 0.11, 0.42, sz + 0.13, 0.7)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.7; L.push(xf(cyl(0.012, 0.014, 0.72, 6, '#232325'), sx + Math.sin(a) * 0.17, 0.36, sz + Math.cos(a) * 0.17)); } L.push(xf(paint(new THREE.TorusGeometry(0.17, 0.01, 5, 18), '#232325', 0), sx, 0.24, sz, 0, Math.PI / 2)); cap('cowboy', sx, 0.78, sz, 0.75); }

  // Weathered steps, and the girl from the campaign sitting on them
  { const g = ['#8d867c', '#9a9388', '#7f786e']; for (const [y, z, d] of [[0.41, 0, 0.36], [0.76, -0.34, 0.32]]) L.push(xf(box(0.66, 0.05, d, pick(g), 0.05), 1.02, y, -0.22 + z, -0.24)); for (const s of [1, -1]) L.push(xf(box(0.05, 0.78, 0.62, g[2], 0.05), 1.02 + Math.cos(0.24) * s * 0.3 + 0.05, 0.36, -0.44 + s * 0.07, -0.24)); }
  scene.add(mesh(L));
  const girl = makePerson({ fem: true, h: 1.02, skin: '#efc3a0', hair: 'waves', hairColor: '#dcb873', browColor: '#a9814c', topColor: '#7ba0bd', jacket: '#d2a56a', cuff: '#9dbdd3', bottom: 'wide', bottomColor: '#93b6cf', shoeColor: '#ece7dc', sole: '#cfc8ba', eye: '#6d8fa3' }); girl.pos.set(1.02, -0.03, -0.17); girl.group.rotation.y = -0.24; girl.pose('lounge', true); scene.add(girl.group); { const c = girl.setCap(makeFineCap('shelton')); c.scale.setScalar(1.1); }

  for (const c of heroes) c.traverse((o) => { if (o.isMesh) { o.userData.cast = o.castShadow; o.castShadow = false; } }); // caps get picked up, so keep them out of the globes' one-time shadows
  // Point at a cap and it lifts off the table; point at another and the first one drops back while the next goes up. The shadow under each one spreads and softens as it rises
  const [sc, sx] = canvas(160, 200); { sx.shadowColor = 'rgba(8,10,22,1)'; sx.shadowBlur = 17; sx.shadowOffsetX = 1000; sx.fillStyle = '#000'; sx.beginPath(); sx.ellipse(80 - 1000, 84, 45, 50, 0, 0, tau); sx.ellipse(80 - 1000, 138, 41, 30, 0, 0, tau); sx.fill(); } const soft = new THREE.CanvasTexture(sc);
  const caps = heroes.map((o) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.775), new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0.6 })), home = o.position.clone(); q.rotation.set(-Math.PI / 2, 0, o.rotation.y); q.renderOrder = 1; scene.add(q); return { o, q, home, ry: o.rotation.y, y: 0, v: 0, lean: 0, lv: 0, hush: 0 }; });
  let up = -1, held = -1; const spin = new THREE.Vector3(), knob = (i) => (i === 1 ? 0.3 : 0.035); // the middle one sits on a stand
  const float = (dt) => caps.forEach((c, i) => {
    if (i !== held) { const on = i === up; if (on) { c.v += ((0.088 + Math.sin(t * 2.3) * 0.006 - c.y) * 130 - c.v * 15) * dt; c.y += c.v * dt; } else if (c.y > 0 || c.v > 0) { c.v -= 7.4 * dt; c.y += c.v * dt; if (c.y <= 0) { c.y = 0; const hit = -c.v; if (hit > 0.3) { sfx.setcap(hit); c.lv += 1.5; } c.v = hit > 0.3 ? hit * 0.32 : 0; } } // up on a soft spring, down like it was let go
      c.lv += ((on ? -0.07 : 0) - c.lean) * 190 * dt - c.lv * 13 * dt; c.lean += c.lv * dt; c.turn = (c.turn || 0) + ((on ? Math.sin(t * 1.5) * 0.1 : 0) - (c.turn || 0)) * (1 - Math.exp(-dt * (on ? 5 : 14))); c.o.position.set(c.home.x, c.home.y + c.y, c.home.z); c.o.rotation.set(c.lean, c.ry + c.turn, 0); }
    const h = Math.max(0, c.o.position.y - T.h - 0.035), a = i === held ? Math.max(0, 1 - h * 5) : 1; c.q.position.set(c.home.x + h * 0.16, T.h + 0.0085, c.home.z - h * 0.1); c.q.scale.setScalar(1 + h * 1.3); c.q.material.opacity = 0.8 * a / (1 + h * 4.6); });
  // Which cap a ray from the camera is on, if any
  const under = (ray) => { let b = -1, m = 0.2; caps.forEach((c, i) => { spin.copy(c.home); spin.y += 0.065 + c.y * 0.5; spin.z += 0.05; const d = ray.distanceToPoint(spin); if (d < m) { m = d; b = i; } }); return b; };
  let t = 0, n = 0, was = 0;
  return { caps, under, lift(i) { if (i !== up) { up = i; if (i >= 0) sfx.liftcap(); } }, get lifted() { return up; }, take(i) { held = i; up = -1; if (i < 0) for (const c of caps) { if (c.o.position.distanceTo(c.home) < 0.01) c.y = c.v = c.lean = c.lv = c.turn = 0; } }, scene, sound: 'vault', floor: 'stone', bulb, girl, heroes, kinds: KINDS, collide() {}, blocked: () => false, update(dt) { t += dt; float(dt); if (++n === 4) for (const c of heroes) c.traverse((o) => { if (o.isMesh) o.castShadow = o.userData.cast; }); // Every light is steady. The bulb's shadows are redrawn only while a cap is being moved, so nothing shimmers
    let k = 0; for (const c of heroes) k += c.position.x * 3 + c.position.y * 5 + c.position.z * 7 + c.rotation.y + c.rotation.x; if (n < 8 || Math.abs(k - was) > 1e-4) pl.shadow.needsUpdate = true; was = k; girl.update(dt, 0); } };
}
