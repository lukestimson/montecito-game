// The intro's Earth, floating in space: relief coloured facet by facet from a hand-drawn map, puffs of cloud, city lights on the dark side,
// see-through layers of air, and the moon and sun hung where the camera always finds them.
import * as THREE from 'three';
import { ico, blob, cone, xf, mesh, merge, paint, clamp, lerp, smooth, MAT } from './geo.js';
import { LAND, LAKES, RANGES, CITIES } from './data/world.js';
import { makeAirliner } from './airliner.js';

const D2R = Math.PI / 180, V3 = (x, y, z) => new THREE.Vector3(x, y, z), W = 720, H = 360;
const ll = (lon, lat, r = 1) => { const a = lon * D2R, b = lat * D2R; return V3(Math.cos(b) * Math.sin(a) * r, Math.sin(b) * r, Math.cos(b) * Math.cos(a) * r); };
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

// Land painted white on black, plus a blurred copy that says how far from the shore a point is
function atlas() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  for (const [set, col] of [[LAND, '#fff'], [LAKES, '#000']]) { x.fillStyle = col; for (const p of set) { x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo((p[i] + 180) * 2, (90 - p[i + 1]) * 2); x.fill(); } }
  const px = x.getImageData(0, 0, W, H).data, land = new Float32Array(W * H); for (let i = 0; i < land.length; i++) land[i] = px[i * 4] / 255;
  const blur = (m, R, passes) => { for (let n = 0; n < passes; n++) for (const step of [1, W]) { const o = new Float32Array(W * H); for (let i = 0; i < o.length; i++) { let s = 0; for (let k = -R; k <= R; k += R / 2) s += m[(i + k * step + W * H) % (W * H)]; o[i] = s / 5; } m = o; } return m; }, edge = blur(land, 2, 1), near = blur(land, 6, 2);
  const at = (m, lon, lat) => { const u = ((lon + 180) * 2 + W) % W, v = clamp((90 - lat) * 2, 0, H - 1.01), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (I, J) => m[J * W + (I % W)]; return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); };
  return { land: (a, b) => at(land, a, b), edge: (a, b) => at(edge, a, b), near: (a, b) => at(near, a, b) };
}
function height(lon, lat) {
  let h = 0; for (const r of RANGES) for (let i = 2; i < r.length - 2; i += 2) {
    const [ax, ay, bx, by] = [r[i], r[i + 1], r[i + 2], r[i + 3]], cs = Math.cos(lat * D2R), px = (lon - ax) * cs, py = lat - ay, qx = (bx - ax) * cs, qy = by - ay, t = clamp((px * qx + py * qy) / (qx * qx + qy * qy), 0, 1), d = Math.hypot(px - qx * t, py - qy * t) / r[1]; if (d < 2.4) h = Math.max(h, r[0] * Math.exp(-d * d));
  } return h;
}
const spot = (lon, lat, x, y, rx, ry) => Math.exp(-(((lon - x) / rx) ** 2 + ((lat - y) / ry) ** 2)), C = (h) => new THREE.Color(h);
const DRY = [[8, 23, 27, 8.5], [28, 22, 12, 9], [47, 24, 11, 8], [57, 32, 9, 5], [66, 42, 10, 5], [72, 27, 4, 4], [84, 40, 9, 3.6], [104, 43, 11, 4], [132, -25, 14, 7.5], [20, -24, 7, 6], [-69.5, -23, 2.6, 7], [-112, 33, 7, 6], [-104, 27, 4, 4], [-69, -44, 3.6, 6], [45, 6, 6, 5]], WET = [[-62, -5, 13, 10], [21, 0, 11, 6], [-10, 7, 6, 3], [112, 0, 18, 9], [98, 17, 6, 8], [-86, 13, 5, 4], [75, 12, 2.6, 6], [143, -5, 7, 4], [49, -17, 2, 6]];
const INK = { grass: C('#7fa04c'), dry: C('#e0b06a'), sand: C('#eec688'), jungle: C('#3d7f43'), pine: C('#4b7a52'), moss: C('#9aa27c'), rock: C('#8f7660'), snow: C('#f6fafc'), gold: C('#b9a854'), beach: C('#e9d3a0') };
function biome(lon, lat, h, shore, out, r) {
  const a = Math.abs(lat), ice = Math.max(spot(lon, lat, -41, 73, 17, 13), smooth((-lat - 62) / 6)); let dry = 0, wet = 0; for (const d of DRY) dry = Math.max(dry, spot(lon, lat, ...d)); for (const d of WET) wet = Math.max(wet, spot(lon, lat, ...d));
  out.copy(INK.grass).lerp(INK.gold, 0.55 * smooth((24 - a) / 12) * (1 - wet)).lerp(INK.jungle, smooth(wet * 1.7)).lerp(INK.pine, smooth((a - 46) / 9) * 0.9).lerp(INK.moss, smooth((a - 63) / 6)).lerp(r < 0.5 ? INK.dry : INK.sand, smooth(dry * 1.9 - 0.25));
  out.lerp(INK.beach, 0.4 * smooth((0.42 - shore) / 0.2) * (a < 45 ? 1 : 0)).lerp(INK.rock, smooth((h - 0.2) / 0.28) * 0.85).lerp(INK.snow, Math.max(smooth((h - lerp(0.62, 0.3, a / 60)) / 0.18), smooth((ice - 0.32) / 0.12), smooth((a - 74) / 4)));
}
const lonlat = (x, y, z) => [Math.atan2(x, z) / D2R, Math.asin(clamp(y / Math.hypot(x, y, z), -1, 1)) / D2R];

// Go over every triangle of a ball: move its corners with `lift`, then keep and colour it with `tint` (return false to drop it)
function shape(detail, lift, tint) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position.array, pos = [], col = [], c = new THREE.Color(), up = [0, 0, 0], seen = new Map();
  for (let i = 0; i < p.length; i += 9) {
    let any = false; for (let k = 0; k < 3; k++) { const j = i + k * 3, key = Math.round(p[j] * 9999) * 4e8 + Math.round(p[j + 1] * 9999) * 2e4 + Math.round(p[j + 2] * 9999); let q = seen.get(key); if (q === undefined) { q = lift(...lonlat(p[j], p[j + 1], p[j + 2]), p[j], p[j + 1], p[j + 2]); seen.set(key, q); } up[k] = q; if (q > 0) any = true; }
    if (!any) continue; const mx = (p[i] + p[i + 3] + p[i + 6]) / 3, my = (p[i + 1] + p[i + 4] + p[i + 7]) / 3, mz = (p[i + 2] + p[i + 5] + p[i + 8]) / 3; if (tint(...lonlat(mx, my, mz), up, c, mx, my, mz) === false) continue;
    for (let k = 0; k < 3; k++) { const j = i + k * 3, s = Math.abs(up[k]); pos.push(p[j] * s, p[j + 1] * s, p[j + 2] * s); col.push(c.r, c.g, c.b); }
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.computeVertexNormals(); return o;
}

// One layer of air: a faceted shell that thickens toward its edge and fades out on the night side
const air = (r, detail, color, edge, body, side, L) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, detail), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side, uniforms: { L, c: { value: C(color) }, e: { value: edge }, b: { value: body } },
  vertexShader: 'varying vec3 w, n; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; n=normalize(position); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
  fragmentShader: 'varying vec3 w, n; uniform vec3 L, c; uniform float e, b; void main(){ vec3 f=normalize(cross(dFdx(w),dFdy(w))), v=normalize(cameraPosition-w); float rim=1.-abs(dot(f,v)), lit=smoothstep(-.55,.5,dot(normalize(n),L)); gl_FragColor=vec4(c*(.45+.55*lit),(b+e*pow(rim,2.2))*mix(.16,1.,lit)); }' })); return m; };

const glowTex = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([k, s]) => g.addColorStop(k, s)); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
export const gem = (r, c) => paint(new THREE.OctahedronGeometry(r, 0), c, 0); // a star: eight facets
export const halo = (size, stops) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex(stops), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); return m; };

export function makeMoon(r = 1) {
  const R = rng(77), holes = Array.from({ length: 26 }, () => { const a = R() * 6.28, y = R() * 2 - 1, s = Math.sqrt(1 - y * y); return [V3(Math.cos(a) * s, y, Math.sin(a) * s), 0.1 + R() * R() * 0.34]; }), seas = holes.slice(0, 6).map(([v]) => v.clone().applyAxisAngle(V3(0, 1, 0), 1));
  const g = shape(13, (lo, la, x, y, z) => { let h = 1; for (const [v, w] of holes) { const d = Math.acos(clamp(v.x * x + v.y * y + v.z * z, -1, 1)) / w; if (d < 1.3) h += (d < 0.8 ? -0.14 * (1 - d * d * 0.7) : 0.055 * (1 - Math.abs(d - 1) / 0.3)) * w; } return h; }, (lo, la, up, c, x, y, z) => { let k = 0.8 + R() * 0.12 + (up[0] + up[1] + up[2] - 3) * 1.3; for (const s of seas) if (s.x * x + s.y * y + s.z * z > 0.9) k -= 0.13; c.setRGB(k, k * 0.985, k * 0.95); });
  const m = mesh(g, MAT, false, false); m.scale.setScalar(r); return m;
}

export function makeEarth(T, low) {
  const g = new THREE.Group(), map = atlas(), R = rng(4242), L = { value: V3(-0.6, 0.6, 0.6).normalize() }, add = (o, order = 0) => { o.renderOrder = order; g.add(o); return o; };
  const shelf = C('#5fc0c4'), sea = C('#2b86a8'), deep = C('#1b5a86');
  add(mesh(shape(low ? 26 : 34, () => 1, (lo, la, up, c) => { const n = map.near(lo, la), k = 1 + (R() - 0.5) * 0.12; c.copy(deep).lerp(sea, smooth(n * 3 + 0.25 + Math.sin(lo * 0.09) * Math.cos(la * 0.11) * 0.3)).lerp(shelf, smooth((n - 0.16) / 0.3) * 0.85).multiplyScalar(k); }), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.42, metalness: 0.08 }), false, false));
  // Land stands proud of the water. Corners out at sea sit just below the surface, so every shore slopes in and cuts a clean line
  add(mesh(shape(low ? 44 : 58, (lo, la) => { const e = Math.max(map.edge(lo, la), clamp((la - 79.5 + Math.sin(lo * 0.052) * 0.9 + Math.sin(lo * 0.14 + 1) * 0.6) / 6, 0, 0.8)); if (e < 0.36) return -(1 - Math.min(0.012, (0.36 - e) * 0.03)); const ice = Math.max(spot(lo, la, -41, 73, 16, 12), smooth((-la - 66) / 10)); return 1 + Math.min(0.0075, (e - 0.36) * 0.022) + height(lo, la) * 0.058 * (0.8 + R() * 0.4) + ice * 0.016 + e * R() * 0.003; }, (lo, la, up, c) => { const h = Math.max(0, (Math.abs(up[0]) + Math.abs(up[1]) + Math.abs(up[2])) / 3 - 1.009) / 0.058; biome(lo, la, h, map.near(lo, la), c, R()); c.multiplyScalar(1 + (R() - 0.5) * 0.16); }), MAT, false, false));
  const flat = (n) => { const e = V3(0, 1, 0).cross(n).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(e, n.clone().cross(e), n)); };
  // Weather: flattened puffs gathered into fronts and swirls, with thin see-through wisps between them
  const puffs = [], place = (lon, lat, s, r = 1.045) => { const n = ll(lon, lat), b = blob(s, '#ffffff', 0.2, 1, 0.03); b.applyMatrix4(new THREE.Matrix4().compose(n.clone().multiplyScalar(r), flat(n), V3(1.1, 0.8, 0.32))); puffs.push(b); };
  for (const [lo, la, n, dir] of [[-150, 40, 9, 1], [-35, 48, 10, 1], [-20, -42, 9, -1], [70, -44, 9, -1], [165, 44, 8, 1], [120, -52, 8, -1], [-100, -48, 9, -1], [88, 8, 5, 1], [135, 18, 6, 1], [-60, 28, 6, 1], [58, 62, 6, 1], [-95, 58, 6, 1]]) for (let i = 0; i < n; i++) { const a = i * 0.62, q = 1.5 + i * 1.75; place(lo + Math.cos(a * dir) * q * 1.5, la + Math.sin(a * dir) * q * 0.8, 0.03 + 0.03 * Math.sin((i + 1) / n * Math.PI) + R() * 0.012); }
  for (let i = 0; i < 42; i++) { const la = (R() < 0.45 ? (R() - 0.5) * 16 + 4 : (R() < 0.5 ? 1 : -1) * (34 + R() * 28)), lo = R() * 360 - 180; for (let k = 0; k < 3; k++) place(lo + k * 3.4 + R() * 2, la + (R() - 0.5) * 4, 0.018 + R() * 0.024); }
  const clouds = add(mesh(puffs, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, emissive: '#5a6880', emissiveIntensity: 0.35, transparent: true, opacity: 0.92 }), false, false), 2);
  const wisps = []; for (let i = 0; i < 150; i++) { const lo = R() * 360 - 180, la = Math.asin(R() * 1.8 - 0.9) / D2R, n = ll(lo, la), b = blob(0.03 + R() * 0.045, '#ffffff', 0.25, 1, 0); b.applyMatrix4(new THREE.Matrix4().compose(n.clone().multiplyScalar(1.036), flat(n), V3(1.9, 0.55, 0.1))); wisps.push(b); }
  const veil = add(mesh(wisps, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.26, depthWrite: false }), false, false), 1);
  // City lights only show where the sun doesn't
  const lamps = []; for (let i = 0; i < CITIES.length; i += 2) { const n = 3 + Math.floor(R() * 3); for (let k = 0; k < n; k++) { const lo = CITIES[i] + (k ? (R() - 0.5) * 5 : 0), la = CITIES[i + 1] + (k ? (R() - 0.5) * 4 : 0); if (map.land(lo, la) > 0.4 || !k) lamps.push(xf(ico(k ? 0.005 : 0.0105, 0, '#ffb84d', 0.1), ...ll(lo, la, 1.012 + height(lo, la) * 0.05).toArray())); } }
  add(new THREE.Mesh(merge(lamps), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexColors: true, uniforms: { L }, vertexShader: 'varying float k; varying vec3 c; uniform vec3 L; void main(){ vec3 w=(modelMatrix*vec4(position,1.)).xyz; k=1.-smoothstep(-.12,.16,dot(normalize(w),L)); c=color; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: 'varying float k; varying vec3 c; void main(){ gl_FragColor=vec4(c*1.5,k); }' })), 1);
  // Air, from the haze on the ground out to almost nothing
  add(air(1.03, 9, '#9fdcf5', 0.62, 0.05, THREE.FrontSide, L), 4); add(air(1.075, 7, '#a6e6f7', 0.1, 0.52, THREE.BackSide, L), -1); add(air(1.14, 6, '#7ccbf2', 0.06, 0.36, THREE.BackSide, L), -2); add(air(1.22, 5, '#64a9ec', 0.03, 0.22, THREE.BackSide, L), -3); add(air(1.33, 4, '#5a86e2', 0.02, 0.12, THREE.BackSide, L), -4);

  // The route: a great circle that climbs out and comes back in. Dots ahead, a trail behind
  const A = ll(T.lon, T.lat), Z = ll(-119.6, 34.4), om = A.angleTo(Z), axis = V3().crossVectors(A, Z).normalize(), pts = []; if (T.loop) for (let i = 0; i <= 90; i++) { const k = i / 90; pts.push(A.clone().applyAxisAngle(axis, (om - Math.PI * 2) * k).multiplyScalar(1.05 + Math.sin(k * Math.PI) ** 0.7 * 0.13)); } /* next door, by way of everywhere else */ else for (let i = 0; i <= 70; i++) { const k = i / 70; pts.push(A.clone().multiplyScalar(Math.sin((1 - k) * om) / Math.sin(om)).add(Z.clone().multiplyScalar(Math.sin(k * om) / Math.sin(om))).normalize().multiplyScalar(1.05 + Math.sin(k * Math.PI) ** 0.7 * 0.13)); }
  const cur = new THREE.CatmullRomCurve3(pts), tube = add(new THREE.Mesh(new THREE.TubeGeometry(cur, 110, 0.0085, 6), new THREE.MeshBasicMaterial({ color: '#ff7a2a', toneMapped: false })), 5);
  const dots = []; for (let i = 1; i < 40; i++) dots.push(xf(ico(0.0068, 0, '#fff3dc', 0), ...cur.getPointAt(i / 40).toArray())); add(new THREE.Mesh(merge(dots), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75, toneMapped: false })), 5);
  for (const p of [A, Z]) { const m = mesh([xf(cone(0.026, 0.09, 6, '#ff6a1a'), 0, 0.045, 0, 0, Math.PI), xf(ico(0.036, 1, '#ff7f2e'), 0, 0.108, 0), xf(ico(0.015, 0, '#fff3dc'), 0, 0.112, 0.029)], MAT, false, false); m.position.copy(p).multiplyScalar(1.01); m.quaternion.setFromUnitVectors(V3(0, 1, 0), p); m.scale.setScalar(1.25); g.add(m); }
  const plane = makeAirliner(T); plane.scale.setScalar(0.0105); g.add(plane);

  // Moon, sun and stars
  const moon = makeMoon(0.2), moonGlow = halo(1.1, [[0, 'rgba(190,205,255,.34)'], [0.4, 'rgba(150,175,255,.1)'], [1, 'rgba(120,150,255,0)']]), sun = new THREE.Group(); g.add(moon, moonGlow, sun);
  sun.add(new THREE.Mesh(paint(new THREE.IcosahedronGeometry(0.2, 2), '#fff6d2', 0.05), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }))); [[0.245, '#ffdf8a', 0.42], [0.31, '#ffbe58', 0.22], [0.4, '#ff9a3c', 0.11]].forEach(([r, c, o], i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); m.rotation.set(i, i * 2, 0); sun.add(m); });
  const flare = halo(3, [[0, 'rgba(255,244,205,.85)'], [0.12, 'rgba(255,214,140,.42)'], [0.4, 'rgba(255,160,80,.12)'], [1, 'rgba(255,120,50,0)']]); sun.add(flare);
  const stars = []; for (let i = 0; i < 1300; i++) { const a = R() * 6.283, band = i % 2, y = band ? (R() + R() - 1) * 0.26 : R() * 2 - 1, s = Math.sqrt(1 - y * y), v = V3(Math.cos(a) * s, y, Math.sin(a) * s); if (band) v.applyAxisAngle(V3(1, 0, 0.4).normalize(), 0.95); stars.push(xf(gem((band ? 0.032 : 0.045) + R() ** 6 * 0.13, ['#ffffff', '#dfe8ff', '#ffe9c8', '#bcd0ff'][i % 4]), ...v.multiplyScalar(46).toArray())); } add(new THREE.Mesh(merge(stars), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })), -5);

  const m4 = new THREE.Matrix4(), X = V3(), Y = V3(), N = V3(), at = V3(), look = V3(), side = V3().crossVectors(A, Z).normalize(), pole = axis.clone().multiplyScalar(axis.y > 0 ? 1 : -1);
  return { g, L, light: V3(),
    // q: how far along the route, t: seconds so far. Places the camera, the plane and everything in the sky
    update(q, t, cam, tall) {
      const p = cur.getPointAt(q), n = cur.getPointAt(Math.min(1, q + 0.012)); N.copy(p).normalize(); plane.position.copy(p).addScaledVector(N, 0.012); if (q < 0.985) { Y.copy(n).sub(p).normalize(); X.crossVectors(N, Y).normalize(); N.crossVectors(Y, X).normalize(); m4.makeBasis(X, N, Y); plane.quaternion.setFromRotationMatrix(m4); } plane.rotateZ(Math.sin(t * 1.3) * 0.12); tube.geometry.setDrawRange(0, Math.floor(110 * q) * 36);
      // Look from beside the route, so the arc of the flight shows against the planet and space shows all round
      if (T.loop) at.copy(pole).addScaledVector(A, 0.34 - q * 0.08).normalize(); /* from above the whole ring */ else at.copy(cur.getPointAt(lerp(0.2, 0.8, q))).normalize().addScaledVector(side, side.y > 0 ? 0.34 : -0.34).normalize(); cam.fov = tall ? 48 : 34; cam.position.copy(at).multiplyScalar(tall ? 7.2 : 5.1 - q * 0.25); cam.up.set(0, 1, 0); cam.lookAt(look.set(0, tall ? -0.1 : 0.06, 0)); cam.updateMatrixWorld(); const e = cam.matrixWorld.elements, put = (o, x, y, z) => o.position.set(e[12] + e[0] * x + e[4] * y - e[8] * z, e[13] + e[1] * x + e[5] * y - e[9] * z, e[14] + e[2] * x + e[6] * y - e[10] * z);
      const hy = Math.tan(cam.fov * D2R / 2), hx = hy * cam.aspect; put(sun, -hx * 9 * (tall ? 0.56 : 0.72), hy * 9 * (tall ? 0.7 : 0.6), 9); flare.quaternion.copy(cam.quaternion); sun.children[1].rotation.y = t * 0.2; sun.children[2].rotation.y = -t * 0.15;
      put(moon, hx * 7 * (tall ? 0.62 : 0.72) - q * 0.12, hy * 7 * (tall ? 0.62 : 0.44), 7); moonGlow.position.copy(moon.position).addScaledVector(cam.position, -0.03); moonGlow.quaternion.copy(cam.quaternion); moon.rotation.y = 2 + t * 0.03;
      this.light.set(e[0] * -0.82 + e[4] * 0.62 + e[8] * 0.62, e[1] * -0.82 + e[5] * 0.62 + e[9] * 0.62, e[2] * -0.82 + e[6] * 0.62 + e[10] * 0.62).normalize(); L.value.copy(this.light); clouds.rotation.y = t * 0.012; veil.rotation.y = -t * 0.02;
    } };
}
