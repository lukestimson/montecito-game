// The Honor Bar corner and the Lucky's courtyard, modeled from photos of the real places.
import * as THREE from 'three';
import { rr, pick, box, cyl, cone, blob, loft, paint, xf, mesh, textPlane, clamp, ico, RECT, OCT, HEX, MAT, MAT_GLOW } from './geo.js';
import { solid } from './climb.js';

const V2 = (l) => l.map((p) => new THREE.Vector2(p[0], p[1]));
const extrude = (pts, depth, color, vary = 0.05) => paint(new THREE.ExtrudeGeometry(new THREE.Shape(V2(pts)), { depth, bevelEnabled: false }), color, vary);
function along(pts, fn) { for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az; fn((ax + bx) / 2, (az + bz) / 2, Math.hypot(dx, dz), Math.atan2(-dz, dx), i); } }
const shift = (pts, d) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + (b[1] - a[1]) / l * d, p[1] - (b[0] - a[0]) / l * d]; });
function hedgeBox(L, h, w, c) {
  const g = new THREE.BoxGeometry(L, h, w, Math.max(2, Math.round(L / 0.5)), 2, 2).toNonIndexed(), p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`; if (!seen.has(k)) seen.set(k, [rr(-0.07, 0.07), rr(-0.07, 0.07), rr(-0.07, 0.07)]); const o = seen.get(k), top = p.getY(i) > h * 0.4 ? 0.88 : 1; p.setXYZ(i, p.getX(i) + o[0], p.getY(i) + o[1], p.getZ(i) * top + o[2]); }
  return paint(g, c, 0.15);
}
const STONE = ['#c9ab7c', '#b8986a', '#d6bd92', '#bfa074', '#a98a60'];

// ---------- The Honor Bar: octagonal corner tower, steps, stone-walled patio ----------
export function buildHonor(k) {
  const { scene, road, put, panel, building, lid, addPoly, palm, bush, allEdges } = k;
  const F = { x: 0.544, z: -0.839 }, R = { x: F.z, z: -F.x }, T = { x: -72.1, z: 33.8 }, ry = Math.atan2(F.x, F.z), TH = 0.54, a = 3.234, H0 = 8.4;
  const white = '#fdf9ef', tile = '#b5573a', blk = '#2b2a2c';
  // Local frame: x to the viewer's right, z out toward the street corner
  const W = (x, z) => [T.x + x * R.x + z * F.x, T.z + x * R.z + z * F.z], H = (g, glow) => put(xf(g, T.x, 0, T.z, ry), T.x, glow);
  const sign = (t, x, y, z) => { const q = W(x, z); t.position.set(q[0], y, q[1]); t.rotation.y = ry; scene.add(t); };
  const face = (g, th, u, y, d = 0, glow) => H(xf(g, Math.sin(th) * (a + d) + Math.cos(th) * u, y, Math.cos(th) * (a + d) - Math.sin(th) * u, th), glow);

  // Wings: one along Coast Village Road, one down the Circle, and the two-story block beyond
  const SR = W(1.3, 6.43), SL = W(-1.3, 6.43), sR = road.project(...SR).s, q = road.at(sR + 7), U = [q.tx, q.tz], N = [-q.tz, q.tx];
  const p0 = [T.x + N[0] * 0.6, T.z + N[1] * 0.6], on = (u, n) => [p0[0] + U[0] * u + N[0] * n, p0[1] + U[1] * u + N[1] * n];
  const eR = building([on(12.2, 0), on(0, 0), on(0, -8.5), on(12.2, -8.5)], { h: 4.4, path: road, wall: white, roof: tile, hip: 1.7, plain: true })[0];
  const eL = building([[-78.6, 33.8], [-71.5, 33.8], [-71.5, 53], [-78, 53]], { h: 4.4, path: road, wall: white, roof: tile, hip: 1.7, plain: true })[1];
  building([on(12.2, -8.4), on(12.2, -16.5), [-77.8, 53], [-78.4, 41]], { h: 4, path: road, wall: white, roof: tile, plain: true });
  { const e = eR; e.ax += e.ux * -0.9; e.az += e.uz * -0.9; } panel(eR, 6.5, 2.35, 8.4, 2.35, 0.1, '#3a2a20'); for (let i = 0; i < 5; i++) panel(eR, 3.24 + 1.63 * i, 2.35, 1.46, 2.05, 0.16, i % 2 ? '#33424a' : '#ffcf8a', i % 2 === 0);
  { const t = textPlane('the HONOR BAR', 0.85, { color: '#3b3834', font: 'Futura, Avenir, sans-serif', weight: 600 }); t.position.set(eR.ax + eR.ux * 6.5 + eR.nx * 0.12, 3.95, eR.az + eR.uz * 6.5 + eR.nz * 0.12); t.rotation.y = eR.ry; scene.add(t); }
  panel(eL, 6.2, 2.2, 4.8, 2.3, 0.1, '#3a2a20'); panel(eL, 6.2, 2.2, 4.4, 2, 0.16, '#33424a');
  put(xf(xf(box(5.4, 0.1, 2.3, blk, 0.05), 0, 0, 0, 0, 0.6), eL.ax + 0.95, 3.3, eL.az + 6.2, eL.ry), eL.ax);
  for (let i = 0; i < 16; i++) put(xf(blob(rr(0.4, 0.65), pick(['#5f8f4a', '#4f7f42', '#3f6d3c'])), eL.ax + 0.1, rr(0.6, 3.6), eL.az + rr(9.2, 12)), eL.ax);

  // Tower
  H(xf(cyl(3.5, 3.5, H0, 8, white, 0.012), 0, H0 / 2, 0, Math.PI / 8)); H(xf(cyl(3.85, 3.52, 0.4, 8, white, 0.012), 0, H0 - 0.15, 0, Math.PI / 8)); H(xf(cyl(4.12, 4.05, 0.13, 8, '#4a3a30'), 0, H0 + 0.1, 0, Math.PI / 8)); H(xf(cyl(0.7, 4.2, 1.6, 8, tile, 0.12), 0, H0 + 0.95, 0, Math.PI / 8));
  for (let f = 0; f < 8; f++) for (let u = -1.4; u <= 1.41; u += 0.35) face(xf(cyl(0.15, 0.15, 0.5, 5, pick([tile, '#c4643a', '#a34c33'])), 0, 0, 0, 0, Math.PI / 2 + 0.35), f * Math.PI / 4, u, H0 + 0.24, 0.58);
  H(xf(loft([{ y: 0, x: 0.6, z: 0.6 }, { y: 1.15, x: 0.42, z: 0.42 }, { y: 1.18, x: 0.54, z: 0.54 }, { y: 1.42, x: 0.42, z: 0.42 }], white, RECT, 0.02), 0, H0 + 1.6, 0));
  const vy = H0 + 5.4; H(xf(cyl(0.05, 0.08, 3, 6, '#3a3835'), 0, H0 + 4.4, 0)); H(xf(ico(0.17, 0, '#3a3835'), 0, vy - 0.5, 0)); H(xf(box(2.7, 0.09, 0.09, '#3a3835'), 0, vy, 0)); H(xf(cone(0.24, 0.55, 4, '#3a3835'), -1.5, vy, 0, 0, 0, Math.PI / 2)); for (const s of [1, -1]) H(xf(box(0.9, 0.2, 0.05, '#3a3835'), 1.2, vy + s * 0.16, 0, 0, 0, s * 0.22));
  addPoly(Array.from({ length: 8 }, (_, i) => W(3.5 * Math.sin((i + 0.5) * Math.PI / 4), 3.5 * Math.cos((i + 0.5) * Math.PI / 4))));
  for (const [th, w] of [[0, 0.95], [Math.PI / 4, 0.55], [-Math.PI / 4, 0.55]]) { face(box(w, 1.25, 0.12, '#2b2724'), th, 0, 7.25, 0.03); for (let i = -1; i <= 1; i++) face(box(w * 0.94, 0.04, 0.14, '#6a5f55'), th, 0, 7.25 + i * 0.32, 0.05); for (let i = -1; i <= 1; i++) face(box(0.04, 1.2, 0.14, '#6a5f55'), th, i * w * 0.27, 7.25, 0.05); face(box(w + 0.2, 0.12, 0.32, tile), th, 0, 6.57, 0.08); }
  sign(textPlane('the', 0.8, { color: '#3b3834', font: "Yellowtail,'Snell Roundhand',cursive" }), 0, 6.12, a + 0.05); sign(textPlane('HONOR\nBAR', 1.6, { color: '#3b3834', font: 'Futura, Avenir, sans-serif', weight: 600 }), 0, 5.24, a + 0.05);

  // Door under a black gabled canopy
  H(xf(box(1.95, 2.8, 0.1, '#2b211c'), 0, TH + 1.4, a + 0.03)); H(xf(box(1.3, 2.4, 0.06, '#ffb45e'), 0, TH + 1.22, a + 0.09), true);
  const door = new THREE.Group(), wood = '#9a5a30'; door.add(mesh([xf(box(0.2, 2.45, 0.1, wood), 0.1, 1.23, 0), xf(box(0.2, 2.45, 0.1, wood), 1.22, 1.23, 0), xf(box(1.3, 0.2, 0.1, wood), 0.66, 2.35, 0), xf(box(1.3, 0.34, 0.1, wood), 0.66, 0.17, 0), xf(box(0.95, 2, 0.05, '#3a4a52', 0.12), 0.66, 1.3, 0), xf(box(0.06, 1.2, 0.08, '#d98a4a'), 1.2, 1.2, 0.1)]));
  { const d = W(-0.66, a + 0.18); door.position.set(d[0], TH, d[1]); door.rotation.y = ry; scene.add(door); }
  H(xf(extrude([[-1.45, 0], [1.45, 0], [1.45, 0.45], [0, 1], [-1.45, 0.45]], 1.9, blk), 0, TH + 2.7, a)); for (const s of [1, -1]) { H(xf(cyl(0.06, 0.06, 2.75, 6, blk), s * 1.27, TH + 1.35, a + 1.78)); H(xf(box(0.1, 0.1, 0.4, blk), s * 1.75, 3.35, a - 0.1)); H(xf(cyl(0.15, 0.1, 0.34, 5, blk), s * 1.75, 3.45, a + 0.12)); H(xf(ico(0.13, 0, '#ffd27a'), s * 1.75, 3.7, a + 0.12), true); }

  // Steps, landing, flagstones and iron rails
  H(xf(box(2.7, 0.08, 6.43 - a + 0.1, '#4b4d52', 0.08), 0, TH - 0.03, (6.43 + a) / 2)); H(xf(box(1.5, 0.03, 0.8, '#a8673a'), 0, TH + 0.03, a + 0.75));
  for (let i = 0; i < 3; i++) { const z = 7.53 - 0.185 - 0.37 * i, y = 0.18 * (i + 1); H(xf(box(2.75, y, 0.4, '#6b665f', 0.06), 0, y / 2, z)); H(xf(box(2.79, 0.06, 0.09, '#d8cfbd'), 0, y, z + 0.18)); }
  for (let i = 0; i < 14; i++) H(xf(cyl(rr(0.28, 0.45), 0.4, 0.04, pick([5, 6]), pick(['#b5694a', '#a8805a', '#8f6a52', '#c08a5e'])), rr(-1.5, 1.5), 0.03 + i * 0.001, rr(7.75, 8.5), rr(0, 6)));
  for (const s of [1.3, -1.3]) { H(xf(box(0.07, 0.07, 1.45, blk), s, 1.3, 6.95, 0, 0.394)); for (const [z, y] of [[7.55, 0], [7.2, 0.18], [6.8, 0.36], [6.35, TH]]) H(xf(box(0.045, 1, 0.045, blk), s, y + 0.5, z)); H(xf(paint(new THREE.TorusGeometry(0.1, 0.03, 4, 8), blk), s, 0.95, 7.66, Math.PI / 2)); }

  // Patio: raised floor, curved stone wall, hedges in front and behind it
  const right = [SR, ...[2, 4.5, 7, 9.5, 11.4].map((s) => { const c = road.at(sR + s, 14.3); return [c.x, c.z]; })], left = [SL, [-66.75, 29.95], [-66.3, 31.3], [-66.2, 33.5], [-66.2, 37], [-66.2, 41], [-66.2, 45.8]], rEnd = on(11.9, 0), lEnd = [-71.5, 45.8];
  put(lid([...right, rEnd, [T.x, T.z], lEnd, ...[...left].reverse()], TH, '#77736d'), T.x);
  const wall = (pts, y0, h, w) => along(pts, (x, z, L, r) => {
    put(xf(box(L + 0.06, h, w, STONE[1]), x, y0 + h / 2, z, r), x); put(xf(box(L + 0.14, 0.13, w + 0.18, STONE[2]), x, y0 + h + 0.05, z, r), x);
    const rows = Math.round(h / 0.32), cols = Math.max(1, Math.round(L / 0.6)); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) put(xf(xf(box(L / cols - 0.05, h / rows - 0.05, w + 0.08, pick(STONE), 0.08), (i + 0.5) / cols * L - L / 2 + (j % 2 ? 0.1 : -0.1), 0, 0), x, y0 + (j + 0.5) / rows * h, z, r), x);
  });
  const hedge = (pts, y0, h, w, c) => along(pts, (x, z, L, r) => put(xf(hedgeBox(L + 0.3, h, w, c), x, y0 + h / 2, z, r), x));
  wall(right, 0, 0.95, 0.4); wall(left, 0, 0.95, 0.4); wall([right.at(-1), rEnd], 0, 0.95, 0.4); wall([left.at(-1), lEnd], 0, 0.95, 0.4);
  hedge(shift(right, -0.55), 0, 0.78, 0.72, '#7ba455'); hedge(shift(left, 0.55), 0, 0.78, 0.72, '#7ba455'); hedge(shift(right, 0.5), TH, 0.95, 0.5, '#5c8a3e'); hedge(shift(left, -0.5), TH, 0.95, 0.5, '#5c8a3e');
  addPoly([W(1.3, 3.2), W(1.3, 7.3), ...shift(right, -0.9).slice(1), rEnd, [T.x, T.z]], true); addPoly([W(-1.3, 3.2), W(-1.3, 7.3), ...shift(left, 0.9).slice(1), lEnd, [T.x, T.z]], true);
  // Stone fireplace, umbrellas, tables, string lights
  wall([W(-6, 0.6), W(-3, 0.6)], TH, 1.15, 1.05); wall([W(-5.4, 0.6), W(-3.6, 0.6)], TH, 2.3, 1.1); H(xf(box(0.95, 0.75, 0.12, '#1c1512'), -4.5, TH + 0.6, 1.18)); for (const [x, h] of [[-0.2, 0.34], [0, 0.5], [0.2, 0.3]]) H(xf(cone(0.12, h, 5, '#ff9a3a'), -4.5 + x, TH + 0.24 + h / 2, 1.27), true);
  const umb = (x, z, r, n, rot) => { put(xf(cyl(0.05, 0.05, 2.8, 5, '#8a5a35'), x, TH + 1.4, z), x); put(xf(cone(r, 0.85, n, '#f0cf7a', 0.06), x, TH + 3.02, z, rot), x); put(xf(cyl(r, r, 0.16, n, '#e6c065', 0.04), x, TH + 2.54, z, rot), x); put(xf(cyl(0.5, 0.5, 0.07, 8, '#2a2422'), x, TH + 0.74, z), x); for (const s of [1, -1]) { put(xf(box(0.42, 0.06, 0.42, '#1d1b1a'), x + s * U[0] * 0.85, TH + 0.45, z + s * U[1] * 0.85, rot), x); put(xf(box(0.42, 0.5, 0.06, '#1d1b1a'), x + s * U[0] * 1.05, TH + 0.72, z + s * U[1] * 1.05, Math.atan2(-U[1], U[0]) + Math.PI / 2), x); } };
  const rr0 = Math.atan2(-U[1], U[0]) + Math.PI / 4; for (const s of [3.7, 6.8, 9.7]) { const c = road.at(sR + s, 16.1); umb(c.x, c.z, 1.95, 4, rr0); } for (const [x, z] of [[-67.5, 32.2], [-68.5, 39.6], [-68.5, 43.1]]) umb(x, z, 1.75, 8, 0.2);
  for (let s = 2.4; s < 11.3; s += 0.5) { const c = road.at(sR + s, 14.75); put(xf(ico(0.06, 0, '#ffe7ad'), c.x, TH + 2.36 - Math.abs(Math.sin(s * 0.8)) * 0.14, c.z), c.x, true); }
  for (const s of [1, -1]) { const b = W(s * 1.75, a + 1.1); put(xf(blob(0.6, '#4f7f42', 0.2), b[0], TH + 0.75, b[1], 0, 0, 0, [0.9, 1.3, 0.9]), b[0]); }
  { const c = road.at(sR + 11.2, 15.4); palm(c.x, c.z, 8.4); }

  const d = W(0, a + 1.1), o = W(0, 9);
  return { W, TH, a, door, ry, on, U, N, p0, honorDoor: { x: d[0], y: TH, z: d[1] }, honorSteps: { x: W(0, 8.4)[0], z: W(0, 8.4)[1] }, honorOut: { x: o[0], z: o[1] }, groundY: (x, z) => { const dx = x - T.x, dz = z - T.z, lx = dx * R.x + dz * R.z, lz = dx * F.x + dz * F.z; return Math.abs(lx) < 1.7 && lz > 2.5 ? TH * clamp((7.55 - lz) / 1.1, 0, 1) : 0; } };
}

// ---------- Lucky's: two cream cottages around a brick courtyard, black arched awning at the back ----------
export function buildLuckys(k) {
  const { scene, road, put, building, addPoly, addCircle, palm, bush, umbrella } = k;
  const cream = '#efe5c4', slate = '#474a51', blk = '#1f2124', X = -8.2, P = (g, glow) => put(g, X, glow);
  const text = (s, h, o, x, y, z) => { const t = textPlane(s, h, o); t.position.set(x, y, z); t.rotation.y = Math.PI; scene.add(t); return t; };
  // Paned window facing the street: warm light, black grid
  const win = (x, y, z, w, h, nx, ny, c, grid = blk) => { P(xf(box(w + 0.2, h + 0.2, 0.1, grid), x, y, z - 0.03)); P(xf(box(w, h, 0.1, c, 0.12), x, y, z - 0.07), true); for (let i = 1; i < nx; i++) P(xf(box(0.05, h, 0.06, grid), x - w / 2 + w * i / nx, y, z - 0.13)); for (let i = 1; i < ny; i++) P(xf(box(w, 0.05, 0.06, grid), x, y - h / 2 + h * i / ny, z - 0.13)); };
  const hood = (x, y, z, w) => P(xf(loft([{ y: 0, x: w / 2, z: 0.6 }, { y: 0.62, x: w / 2 - 0.55, z: 0.28 }], blk, RECT), x, y, z));

  // East cottage: gabled bay, 1279 door, slate roof with a cupola
  building([[-3.6, 15.3], [6.2, 15.3], [6.2, 31], [-3.6, 31]], { h: 3.2, path: road, wall: cream, roof: slate, hip: 2.3, plain: true });
  P(xf(box(4.4, 3.1, 0.8, cream, 0.02), 3, 1.55, 15)); win(3, 1.7, 14.62, 3.5, 1.75, 6, 4, '#ffc67a'); hood(3, 2.72, 14.4, 4.2); P(xf(box(3.9, 0.12, 0.3, blk), 3, 0.72, 14.55));
  P(xf(extrude([[-2.45, 0], [2.45, 0], [0, 1.6]], 4, cream, 0.02), 3, 3.1, 14.6)); for (const s of [1, -1]) P(xf(box(3.3, 0.14, 4.6, slate, 0.08), 3 + s * 1.32, 3.98, 16.6, 0, 0, -s * 0.579));
  P(xf(box(1.1, 2.35, 0.12, blk), -0.3, 1.17, 15.25)); win(-0.3, 1.4, 15.2, 0.72, 1.6, 2, 4, '#e8b06a'); P(xf(box(1.2, 0.5, 0.14, blk), -0.3, 2.62, 15.24)); text('1279', 0.5, { color: '#f4efe0', font: 'Georgia, serif' }, -0.3, 2.62, 15.14); win(-2.2, 1.75, 15.27, 1.8, 1.5, 4, 3, '#ffc67a');
  for (const x of [0.55, 5.6]) { P(xf(cyl(0.16, 0.1, 0.4, 5, blk), x, 2.05, 14.5 + (x < 1 ? 0.6 : 0))); P(xf(ico(0.15, 0, '#ffd27a'), x, 2.3, 14.5 + (x < 1 ? 0.6 : 0)), true); }
  P(xf(box(1, 0.8, 1, '#5b5e63'), 1.3, 5.5, 22)); P(xf(cone(0.95, 0.8, 4, slate), 1.3, 6.25, 22, Math.PI / 4)); P(xf(cone(0.06, 0.8, 4, blk), 1.3, 6.9, 22));
  for (let x = -3.2; x < 6; x += 0.7) bush(x, x > 0.6 && x < 5.4 ? 14.3 : 14.95, 0.42, pick(['#5f8f4a', '#d14f7c', '#e08a3c', '#87b05a']));
  // West cottage with the blind-shaded bay, and little 1277 next door
  building([[-20.6, 17.3], [-13.3, 17.3], [-13.3, 28], [-20.6, 28]], { h: 3.4, path: road, wall: cream, roof: slate, hip: 2.3, plain: true });
  win(-16.9, 1.6, 17.1, 3, 1.75, 4, 4, '#e0a05a', '#f6f1e4'); P(xf(box(3.4, 0.14, 0.5, blk), -16.9, 0.62, 17)); hood(-16.9, 2.6, 16.85, 3.9); for (let x = -20.4; x < -13.3; x += 0.45) P(xf(ico(0.05, 0, '#ffe7ad'), x, 3.24 + Math.sin(x * 3) * 0.05, 17), true);
  building([[-26.4, 18], [-20.6, 18], [-20.6, 20.8], [-26.4, 20.8]], { h: 2.9, path: road, wall: '#f5eed6', roof: '#e6dcc0', plain: true });
  P(xf(box(1.25, 2.25, 0.12, blk), -23.5, 1.12, 17.95)); win(-23.5, 1.55, 17.9, 0.8, 0.9, 3, 3, '#e8b06a'); for (const x of [-25.2, -21.8]) win(x, 1.5, 17.95, 0.9, 1.6, 2, 3, '#d99a52'); text('1277', 0.55, { color: '#2b2a28', font: "'Snell Roundhand', Georgia, serif" }, -23.5, 2.58, 17.9);

  // Courtyard: basket-weave brick, red carpet down the middle
  P(xf(box(9.7, 0.05, 7.8, '#9c4a36', 0.05), -8.45, 0.03, 18.8));
  for (let z = 14.2; z < 22.5; z += 0.56) for (let i = -5; i <= 5; i++) { const x = i * 0.56; if (Math.abs(x) > 1.75 + Math.max(0, 16.6 - z) * 0.5) continue; const v = (i + Math.round(z / 0.56)) & 1; for (const o of [-0.14, 0.14]) P(xf(box(v ? 0.54 : 0.26, 0.04, v ? 0.26 : 0.54, pick(['#b85a40', '#a94d37', '#c46a4c', '#b1523b'])), X + x + (v ? 0 : o), 0.06, z + (v ? o : 0))); }
  P(xf(box(1.75, 0.1, 12.6, '#b8322c', 0.05), X, 0.065, 16.2)); for (const s of [1, -1]) P(xf(box(0.09, 0.105, 12.6, '#e8bf5a'), X + s * 0.8, 0.066, 16.2));

  // Curved iron rails on concrete curbs, planted beds outside them
  const rail = (pts, curb) => along(pts, (x, z, L, r) => { const y = curb ? 0.28 : 0.05; if (curb) P(xf(box(L + 0.08, 0.3, 0.26, '#cbc6b9'), x, 0.15, z, r)); P(xf(box(L + 0.06, 0.07, 0.07, blk), x, y + 0.92, z, r)); P(xf(box(L, 0.04, 0.04, blk), x, y + 0.1, z, r)); const n = Math.max(2, Math.round(L / 0.2)); for (let i = 0; i < n; i++) P(xf(xf(box(0.035, 0.9, 0.035, blk), (i + 0.5) / n * L - L / 2, 0, 0), x, y + 0.45, z, r)); });
  for (const s of [1, -1]) {
    const pt = (l) => l.map(([x, z]) => [X + s * x, z]), curve = pt([[2.8, 14.95], [2.4, 15.5], [2.1, 16.2], [1.9, 17.1], [1.75, 18.3]]); rail(curve, true); rail(pt([[1.75, 20], [1.4, 22.2]]), false);
    P(xf(paint(new THREE.TorusGeometry(0.12, 0.035, 4, 8), blk), X + s * 2.86, 1.08, 14.88, s * 0.8 + Math.PI / 2));
    for (let i = 0; i < 16; i++) { const c = curve[i % 4], t = rr(0.25, 1.4); P(xf(blob(rr(0.14, 0.26), pick(['#9dc3b4', '#86b3a6', '#b7d3bd', '#e3b33c', '#d14f7c']), 0.35, 0), c[0] + s * t, 0.16, c[1] + rr(0, 0.7))); }
    P(xf(loft([{ y: 0.5, x: 0.34, z: 0.34 }, { y: 1, x: 0.5, z: 0.5 }, { y: 1.8, x: 0.36, z: 0.36 }, { y: 2.65, x: 0.04, z: 0.04 }], '#9bc53d', OCT, 0.16), X + s * 2.15, 0, 21.5)); P(xf(cyl(0.34, 0.26, 0.55, 8, blk), X + s * 2.15, 0.3, 21.5));
    const e = s > 0 ? -3.6 : -13.3; addPoly([...pt([[2.8, 14.9], [2.1, 16.2], [1.8, 18.3], [1.55, 22.6]]), [e, 22.6], [e, s > 0 ? 14.9 : 16.4]], true);
    const tx = X + s * 3.7; umbrella(tx, 19.4, '#26272b'); P(xf(cyl(0.72, 0.8, 0.74, 8, '#fdfaf2', 0.03), tx, 0.42, 19.4)); for (const c of [1, -1]) { P(xf(box(0.44, 0.07, 0.44, blk), tx + c * 1, 0.47, 19.6)); P(xf(box(0.06, 0.55, 0.44, blk), tx + c * 1.2, 0.75, 19.6)); }
  }
  palm(-4.6, 17.2, 13, true); palm(-5.0, 15.7, 14.5, true); palm(-12.1, 17.5, 14, true);
  P(xf(cyl(0.36, 0.25, 0.6, 8, '#c0633a'), -11.7, 0.32, 15.8)); P(xf(blob(0.55, '#5f8f4a', 0.2), -11.7, 1, 15.8)); for (let i = 0; i < 6; i++) P(xf(ico(0.1, 0, '#e2413c'), -11.7 + rr(-0.45, 0.45), 1 + rr(-0.1, 0.5), 15.4 + rr(-0.1, 0.3)));
  P(xf(box(0.08, 1.1, 0.08, blk), -4.3, 0.55, 14.6)); P(xf(box(0.95, 0.06, 0.6, '#9fb8c4'), -4.3, 1.15, 14.55, 0, -0.6));
  // Trellis wires with vines climbing the west post
  P(xf(box(0.12, 3.7, 0.12, blk), -12.9, 1.85, 16.6)); P(xf(box(0.12, 3.7, 0.12, blk), -3.9, 1.85, 16)); for (let i = 0; i < 15; i++) P(xf(blob(rr(0.18, 0.36), pick(['#a7c957', '#86b04a', '#c3d96a', '#f4efe6']), 0.3, 0), i < 11 ? -12.9 + rr(-0.25, 0.25) : -12.9 + (i - 10) * 0.32, i < 11 ? 0.4 + i * 0.32 : 3.6 + rr(-0.2, 0.2), 16.6 + rr(-0.2, 0.2)));

  // Black glazed facade, door and the (much too big) arched awning
  building([[-13.3, 22.6], [-3.6, 22.6], [-3.6, 33], [-13.3, 33]], { h: 3.4, path: road, wall: cream, roof: '#2a2c30', plain: true });
  P(xf(box(9.7, 2.1, 0.1, blk), -8.45, 1.98, 22.55)); P(xf(box(9.7, 0.5, 0.45, '#26292e'), -8.45, 3.15, 22.4));
  for (let x = -12.95; x < -3.8; x += 0.53) { if (Math.abs(x - X) < 1) continue; for (let j = 0; j < 3; j++) { const w = (Math.round(x * 7) + j) % 3; P(xf(box(0.43, 0.54, 0.08, w ? '#ffb866' : '#39464d', 0.1), x, 1.3 + j * 0.6, 22.48), !!w); } }
  P(xf(box(1.75, 3, 0.16, blk), X, 1.5, 22.5)); P(xf(box(1.25, 2.25, 0.12, '#34383e'), X, 1.13, 22.4)); for (const x of [-0.27, 0.27]) for (let j = 0; j < 3; j++) P(xf(box(0.46, 0.4, 0.08, '#ffb866', 0.1), X + x, 1.02 + j * 0.46, 22.34), true); P(xf(box(0.05, 0.3, 0.08, '#d9dde0'), X - 0.52, 1.1, 22.3));
  text('Open\nfor Dinner', 0.55, { color: '#f4f4f0', bg: '#5a5d61', font: 'Georgia, serif', weight: 500 }, X, 2.55, 22.36);
  P(xf(box(7.2, 0.95, 2.5, '#26292e'), X, 3.32, 21.35)); P(xf(extrude([...Array.from({ length: 15 }, (_, i) => [Math.cos(i / 14 * Math.PI) * 3.35, Math.sin(i / 14 * Math.PI) * 2.35])], 2.3, '#2b2f35'), X, 3.78, 20.2));
  const big = { font: "Futura, 'Arial Black', Avenir, sans-serif", weight: 800, pad: 20 }; text('LUCKY’S', 2.05, { ...big, color: '#6d7278' }, X - 0.05, 4.13, 20.09); const neon = text('LUCKY’S', 2.05, { ...big, color: '#f2f4f5' }, X, 4.2, 20.04); text('STEAKS  /  CHOPS  /  SEAFOOD', 0.52, { color: '#f2f4f5', font: 'Futura, Avenir, sans-serif', weight: 600 }, X, 3.12, 20.04);
  for (let i = 0; i < 34; i++) { const t = i / 33 * Math.PI, r = rr(0.1, 0.7); P(xf(blob(rr(0.35, 0.62), pick(['#c724a0', '#e23fb4', '#a81f8c', '#d95bc0', '#5f8f4a']), 0.28, 0), X + Math.cos(t) * (3.5 + r), 3.95 + Math.sin(t) * (2.45 + r * 0.7), 21.6 + rr(-0.5, 0.9))); }
  P(xf(box(1.1, 1.7, 1.1, '#fbf6ea'), -11.4, 4.2, 25)); P(xf(box(1.3, 0.2, 1.3, '#d8cdb8'), -11.4, 5.1, 25));
  // The enormous ficus behind the roof
  for (const [x, r] of [[-0.9, 0.35], [0, 0], [1.1, -0.4]]) P(xf(cyl(0.35, 0.6, 9, 7, '#a89478', 0.1), -7 + x, 5, 36, 0, 0, r)); for (let i = 0; i < 13; i++) { const t = i / 13 * 6.283; P(xf(blob(rr(2.6, 3.8), pick(['#3f6d3c', '#355f36', '#4f7f42']), 0.16), -7 + Math.cos(t) * (i ? 5 : 0), 10.5 + Math.sin(t * 2) * 2.4 + (i % 3) * 0.8, 36 + Math.sin(t) * 3)); }
  // Valet stand, up on the curb and clear of the cars nosed in below it
  { const x = -4.8, z = 11.95; P(xf(box(0.9, 1.15, 0.6, '#2a211d'), x, 0.57, z)); addCircle(x, z, 0.55); P(xf(cyl(0.04, 0.04, 2.6, 5, '#222'), x, 1.3, z + 0.5)); P(xf(cone(1.35, 0.6, 8, '#b8322c'), x, 2.8, z + 0.5)); k.shades.push({ x, z: z + 0.5, r: 1.35, y: 2.5 }); text('VALET\n$ yes', 0.7, { color: '#f7ead0', bg: '#2a211d', font: 'Georgia, serif' }, x, 0.68, z - 0.32); }
  return { neon };
}

// ---------- Los Arroyos, 1280: white parapet box, black awning, walled patio, long tiled wing (from Street View) ----------
export function buildArroyos(k) {
  const { scene, put, addPoly, addCircle, palm } = k;
  const A = { x: -31, z: -16.6 }, U = { x: 0.9755, z: -0.22 }, N = { x: 0.22, z: 0.9755 }, ry = Math.atan2(N.x, N.z);
  // Local frame: x east along the front, z out toward the road
  const W = (x, z) => [A.x + x * U.x + z * N.x, A.z + x * U.z + z * N.z], H = (g, glow) => put(xf(g, A.x, 0, A.z, ry), -45, glow);
  const sign = (s, h, o, x, y, z) => { const t = textPlane(s, h, o), q = W(x, z); t.position.set(q[0], y, q[1]); t.rotation.y = ry; scene.add(t); return t; };
  const poly = (x0, z0, x1, z1, low) => addPoly([W(x0, z0), W(x1, z0), W(x1, z1), W(x0, z1)], low);
  const white = '#fbf8f1', blk = '#1d1e21', char = '#4a4d54', must = '#dfa22e', logo = '"Elsie Swash Caps", Georgia, serif', clay = ['#bd7350', '#a9603f', '#cc8762', '#b26a4a'];
  H(xf(box(43, 0.05, 11.5, '#d2c4aa', 0.03), -19.5, 0.035, 3.6)); H(xf(box(4.3, 0.05, 10, '#a85a3e', 0.1), -12.9, 0.06, 3)); H(xf(box(11.2, 0.05, 5, '#9a5a43', 0.08), -5, 0.06, 4));

  // The box with the big sign
  H(xf(box(10.4, 6.2, 9, white, 0.015), -5.2, 3.1, -3)); H(xf(box(10.6, 0.12, 9.2, '#77716a'), -5.2, 6.24, -3)); poly(-10.4, -7.5, 0, 1.5);
  H(xf(box(3.3, 5, 0.3, white, 0.015), -11.4, 2.5, 0.2, -0.896)); H(xf(box(0.5, 0.35, 0.06, '#b9b4aa'), 0.02, 5.2, -1, Math.PI / 2));
  sign('Los Arroyos', 1.7, { color: '#17181a', font: logo, weight: 900 }, -5.3, 5.35, 1.56); sign('Montecito', 0.5, { color: '#17181a', font: logo, weight: 900 }, -5.3, 4.52, 1.56);
  H(xf(box(6.8, 0.1, 2.06, blk), -5.4, 3.55, 2.32, 0, 0.663)); for (const s of [1, -1]) H(xf(extrude([[0, 0], [1.62, 0], [0, 1.27]], 0.06, blk), -5.4 + s * 3.37, 2.92, 1.5, -Math.PI / 2)); H(xf(box(6.8, 0.62, 0.08, blk), -5.4, 2.68, 3.13));
  sign('Los Arroyos', 0.7, { color: '#ffffff', font: logo, weight: 900, pad: 8 }, -5.4, 2.69, 3.19);
  H(xf(box(6.5, 2.7, 0.12, blk), -5.4, 1.35, 1.54)); for (const [x, w, c] of [[-7.8, 1.3, '#ffc67a'], [-6.35, 1.2, '#e2904a'], [-4.7, 1.7, '#ffd292'], [-3, 1.3, '#ffc67a']]) H(xf(box(w, 2.2, 0.06, c, 0.1), x, 1.35, 1.62), true);
  // The front door: black frame, warm glass, opens out onto the patio
  const door = new THREE.Group(); { const l = [], g = []; for (const x of [-1.14, -0.06]) l.push(xf(box(0.12, 2.3, 0.07, blk), x, 1.15, 0)); for (const [y, h] of [[0.1, 0.2], [1.02, 0.07], [2.24, 0.12]]) l.push(xf(box(1.2, h, 0.07, blk), -0.6, y, 0)); l.push(xf(box(0.05, 0.5, 0.07, '#d9dde0'), -1.12, 1.2, 0.06)); for (const [y, h] of [[0.6, 0.78], [1.62, 1.14]]) g.push(xf(box(0.98, h, 0.02, '#ffcf92', 0.03), -0.6, y, 0)); door.add(mesh(l), mesh(g, MAT_GLOW, false, false)); const q = W(-5.75, 1.7); door.position.set(q[0], 0.03, q[1]); door.rotation.y = ry; scene.add(door); }

  // Charcoal patio wall with glass on top, string lights, closed mustard umbrellas
  const glass = [], wall = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; H(xf(box(L + 0.3, 1.05, 0.3, char, 0.05), cx, 0.52, cz, a)); glass.push(xf(xf(box(L, 0.85, 0.04, '#cfe3ea', 0), cx, 1.5, cz, a), A.x, 0, A.z, ry)); const n = Math.round(L / 1.9); for (let i = 0; i <= n; i++) H(xf(box(0.07, 1, 0.07, blk), x0 + (x1 - x0) * i / n, 1.55, z0 + (z1 - z0) * i / n)); poly(Math.min(x0, x1) - 0.15, Math.min(z0, z1) - 0.15, Math.max(x0, x1) + 0.15, Math.max(z0, z1) + 0.15, true); };
  wall(-10.6, 6.4, 0.6, 6.4); wall(0.6, 6.4, 0.6, 1.4); wall(-10.6, 6.4, -10.6, 3.7);
  { const m = mesh(glass, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.28, roughness: 0.1 }), false, false); solid(glass, m.geometry); scene.add(m); }
  for (const x of [-10.6, 0.6]) H(xf(cyl(0.05, 0.06, 4, 5, blk), x, 2, 6.4));
  const str = (x0, y0, z0, x1, y1, z1) => { for (let i = 0; i <= 12; i++) { const t = i / 12, y = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 0.45; H(xf(ico(0.07, 0, '#ffe2a0'), x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t), true); } };
  str(-10.6, 3.95, 6.4, 0.6, 3.95, 6.4); str(-10.6, 3.95, 6.4, -9.6, 4.6, 1.6); str(0.6, 3.95, 6.4, -0.6, 4.6, 1.6);
  const shut = (x, z) => { H(xf(cyl(0.035, 0.035, 3, 5, '#6b4a33'), x, 1.5, z)); H(xf(loft([{ y: 0, x: 0.17, z: 0.17 }, { y: 0.25, x: 0.24, z: 0.24 }, { y: 0.5, x: 0.15, z: 0.15 }, { y: 1.5, x: 0.05, z: 0.05 }], must, HEX, 0.12), x, 1.45, z, x)); H(xf(cyl(0.3, 0.34, 0.12, 8, blk), x, 0.12, z)); };
  for (const x of [-9.4, -6.6, -3.8, -0.9]) shut(x, 5.7);
  for (const [x, z] of [[-9.75, 5.05], [-0.1, 2.7]]) { H(xf(cyl(0.05, 0.16, 2.3, 6, '#3a3d42'), x, 1.15, z)); H(xf(cone(0.62, 0.22, 8, '#d9dde0'), x, 2.42, z)); H(xf(cyl(0.12, 0.12, 0.2, 6, '#ff9a4a', 0), x, 2.22, z), true); }
  const table = (x, z) => { H(xf(cyl(0.55, 0.55, 0.07, 8, '#7a5238'), x, 0.8, z)); H(xf(cyl(0.05, 0.2, 0.8, 5, blk), x, 0.4, z)); H(xf(cone(0.09, 0.16, 6, '#cfe87a'), x + 0.2, 0.98, z, 0, Math.PI)); H(xf(cyl(0.14, 0.1, 0.1, 6, '#e8c14a'), x - 0.15, 0.89, z + 0.1)); H(xf(cyl(0.07, 0.05, 0.07, 6, '#c8392e'), x, 0.87, z - 0.24)); for (const s of [1, -1]) { H(xf(box(0.45, 0.08, 0.45, '#5b3a26'), x + s * 0.85, 0.5, z)); H(xf(box(0.07, 0.95, 0.45, '#5b3a26'), x + s * 1.05, 0.5, z)); } addCircle(...W(x, z), 0.6); };
  for (const [x, z] of [[-8, 4.2], [-4.8, 4.4], [-1.7, 4.2]]) table(x, z);

  // Long low wing: parapets, terracotta shed roof, deep dark porch
  H(xf(box(29, 3.6, 6, '#4b382c', 0.05), -25.5, 1.8, -4.8)); H(xf(box(29, 0.14, 7.6, '#c9b79d'), -25.5, 3.62, -3.9)); poly(-40, -7.8, -10.4, -1.7);
  for (const [a, b, h] of [[-40, -28, 1.25], [-28, -15.6, 1.75], [-15.6, -11.6, 1.25]]) { H(xf(box(b - a, h, 0.4, white, 0.015), (a + b) / 2, 3.4 + h / 2, 0)); H(xf(box(b - a, 0.09, 0.5, '#77716a'), (a + b) / 2, 3.44 + h, 0)); }
  sign('COMPASS', 0.95, { color: '#17181a', font: 'Futura, "Barlow Condensed", sans-serif' }, -21.8, 4.35, 0.24); sign('BELROSE ESTATE JEWELERS', 0.55, { color: '#17181a' }, -31.6, 4.02, 0.24); sign('CALDWELL SNYDER', 0.55, { color: '#17181a', font: 'Futura, "Barlow Condensed", sans-serif' }, -37.4, 4.02, 0.24);
  H(xf(box(28.4, 0.12, 2.7, clay[1], 0.08), -25.8, 3.05, 1.35, 0, 0.3)); for (let x = -39.8; x < -11.7; x += 0.42) H(xf(cyl(0.12, 0.12, 2.75, 5, pick(clay), 0.1), x, 3.13, 1.36, 0, Math.PI / 2 + 0.3));
  H(xf(box(28.4, 0.24, 0.2, '#3b2a20'), -25.8, 2.6, 2.4)); for (let x = -39.8; x < -11; x += 5.6) { H(xf(box(0.3, 2.6, 0.3, white), x, 1.3, 2.4)); addCircle(...W(x, 2.4), 0.25); }
  sign('1280', 0.5, { color: '#f6ead0', bg: '#3b2a20', pad: 10 }, -13.2, 2.28, 2.62);
  for (let x = -37.6, i = 0; x < -12; x += 4.1, i++) { H(xf(box(3.5, 2.5, 0.1, blk), x, 1.35, -1.76)); for (const s of [-0.85, 0.85]) H(xf(box(1.5, 2.2, 0.08, ['#ffc67a', '#e8a65a', '#ffd9a0'][(i + (s > 0 ? 1 : 0)) % 3], 0.1), x + s, 1.35, -1.72), true); }
  H(xf(box(8, 0.1, 0.5, '#3b2a20'), -20, 1.1, 2.1)); for (let x = -23.4; x < -16; x += 1.1) { H(xf(cyl(0.2, 0.2, 0.08, 6, '#8a5a3c'), x, 0.78, 1.5)); H(xf(cyl(0.03, 0.14, 0.78, 5, blk), x, 0.39, 1.5)); }
  H(xf(box(0.75, 1.2, 0.5, blk), -15.1, 0.62, 2.9)); H(xf(box(0.5, 0.03, 0.34, '#f6efe0'), -15.1, 1.24, 2.95, 0, 0.3)); addCircle(...W(-15.1, 2.9), 0.45);
  for (const [x, z, a] of [[-11.35, 5.2, -Math.PI / 2], [-13.4, 7.2, 0]]) { const b = [box(1.6, 0.09, 0.5, '#8f5534')]; b[0] = xf(b[0], 0, 0.48, 0); for (const y of [0.68, 0.86, 1.04]) b.push(xf(box(1.6, 0.11, 0.06, '#8f5534'), 0, y, -0.24)); for (const s of [0.74, -0.74]) b.push(xf(box(0.09, 1.1, 0.09, '#6e3f26'), s, 0.55, -0.24), xf(box(0.09, 0.66, 0.09, '#6e3f26'), s, 0.33, 0.22), xf(box(0.09, 0.07, 0.5, '#6e3f26'), s, 0.68, 0)); b.forEach((g) => H(xf(g, x, 0.05, z, a))); addCircle(...W(x, z), 0.6); }

  // Agave bed, stubby palms, more shut umbrellas, blue curb signs
  H(xf(box(24.6, 0.3, 1.8, '#6e5a44', 0.1), -27.7, 0.15, 4.2)); poly(-40, 3.3, -15.4, 5.1, true);
  for (let x = -39.3, i = 0; x < -15.8; x += 1.35, i++) for (let j = 0; j < 9; j++) { const a = j / 9 * 6.28 + i, t = 0.45 + (j % 3) * 0.22; H(xf(xf(cone(0.13, 1.15, 4, ['#7ea37c', '#6b9470', '#93b48a'][j % 3], 0.08), 0, 0.55, 0, 0, t), x, 0.28, 4.2 + (i % 2 ? 0.25 : -0.25), a)); }
  for (const x of [-37.5, -31.5, -26.6, -18.4]) palm(...W(x, 4.2), 2.3); for (const x of [-34.6, -29.2, -24, -21, -16.4]) shut(x, 3);
  for (const x of [-21.6, -17]) { H(xf(cyl(0.04, 0.04, 2.5, 5, '#b9c0c4'), x, 1.25, 6)); H(xf(box(0.5, 0.75, 0.05, '#2b6fc9'), x, 2.35, 6)); H(xf(ico(0.11, 0, '#ffffff', 0), x, 2.5, 6.03, 0, 0, 0, [1, 1, 0.3])); H(xf(cyl(0.15, 0.15, 0.04, 8, '#ffffff', 0), x, 2.25, 6.03, 0, Math.PI / 2)); }

  // The big leaning eucalyptus on its clipped-hedge island
  const E = W(5.2, 8.6), bark = '#d8cdbb'; put(xf(loft([{ y: 0, x: 0.75, z: 0.75 }, { y: 1, x: 0.5, z: 0.5, ox: 0.1 }, { y: 4.2, x: 0.38, z: 0.38, ox: -0.5 }], bark, OCT, 0.1), E[0], 0, E[1]), E[0]);
  for (const [dx, dz, y] of [[-3.6, 0.3, 10], [0.9, -0.8, 11], [2.4, 1, 8.6]]) put(xf(loft([{ y: 3.9, x: 0.32, z: 0.32, ox: -0.5 }, { y: (y + 4) / 2, x: 0.24, z: 0.24, ox: -0.5 + dx * 0.45, oz: dz * 0.5 }, { y, x: 0.1, z: 0.1, ox: dx, oz: dz }], bark, HEX, 0.1), E[0], 0, E[1]), E[0]);
  for (const [dx, y, dz, r] of [[-3.8, 10, 0.3, 2.3], [-5.2, 8.3, 0.6, 1.4], [-1.6, 11.6, -0.6, 2.4], [1, 11.4, -0.8, 2.3], [2.8, 9.2, 1, 1.9], [0.4, 9.8, 1.3, 1.7], [3.7, 7.6, 0.7, 1.1]]) put(xf(blob(r, pick(['#6f7f45', '#61733e', '#7d8a50']), 0.24), E[0] + dx, y, E[1] + dz, dx, 0, 0, [1, 1.12, 0.95]), E[0]);
  addCircle(E[0], E[1], 0.8); H(xf(box(9.4, 0.16, 2.9, '#b5342c', 0.05), 4.6, 0.08, 8.6)); for (const x of [2, 7.6]) H(xf(hedgeBox(3.6, 0.95, 2.1, '#5f6b38'), x, 0.6, 8.6)); poly(-0.1, 7.2, 9.3, 10, true); for (let i = 0; i < 9; i++) H(xf(ico(0.11, 0, '#c8506e'), 0.6 + i, 1.08, 8.2 + (i % 3) * 0.4));
  const at = (x, z) => { const q = W(x, z); return { x: q[0], z: q[1] }; };
  return { W, ry, door, places: { arroyosDoor: at(-10.1, 2.6), arroyosVia: [{ ...at(-12.3, 7), r: 2.2 }, { ...at(-12.5, 3.4), r: 1.3 }], arroyosOut: { ...at(-13.7, 4.2), yaw: -1.25 } } };
}
