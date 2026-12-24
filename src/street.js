// Coast Village Road, generated from OpenStreetMap footprints (meters; +x east, +z south).
import * as THREE from 'three';
import data from './data/street.json';
import { CONFIG } from './config.js';
import { buildLuckys, buildHonor, buildArroyos } from './landmarks.js';
import { srand, rnd, rr, pick, box, cyl, cone, blob, loft, paint, xf, mesh, merge, textPlane, clamp, MAT, MAT_GLOW, OCT, RECT, ico } from './geo.js';

const V = (x, z) => ({ x, z });

// ---------- Paths ----------
export class Path {
  constructor(pts, step = 5) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
    this.length = curve.getLength();
    const n = Math.ceil(this.length / step);
    this.p = curve.getSpacedPoints(n).map((q) => V(q.x, q.z));
    this.step = this.length / n;
    this.t = this.p.map((q, i) => {
      const a = this.p[Math.max(0, i - 1)], b = this.p[Math.min(n, i + 1)];
      const l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return V((b.x - a.x) / l, (b.z - a.z) / l);
    });
  }
  // Point at distance s, offset d to the south side of a westbound road.
  at(s, d = 0) {
    const f = clamp(s / this.step, 0, this.p.length - 1.001), i = Math.floor(f), k = f - i;
    const a = this.p[i], b = this.p[i + 1], ta = this.t[i], tb = this.t[i + 1];
    const tx = ta.x + (tb.x - ta.x) * k, tz = ta.z + (tb.z - ta.z) * k;
    return { x: a.x + (b.x - a.x) * k + tz * d, z: a.z + (b.z - a.z) * k - tx * d, tx, tz };
  }
  project(x, z) {
    let best = 1e9, bi = 0;
    for (let i = 0; i < this.p.length; i++) { const q = this.p[i], e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < best) { best = e; bi = i; } }
    const q = this.p[bi], t = this.t[bi];
    const dx = x - q.x, dz = z - q.z;
    return { s: bi * this.step + dx * t.x + dz * t.z, d: dx * t.z - dz * t.x };
  }
  ribbon(a, b, y, color, vary = 0.03, s0 = 0, s1 = this.length) {
    const v = []; const n = this.p.length;
    for (let i = 0; i < n - 1; i++) {
      const sa = i * this.step; if (sa < s0 || sa > s1) continue;
      const p = this.p[i], q = this.p[i + 1], t = this.t[i], u = this.t[i + 1];
      const P = [p.x + t.z * a, y, p.z - t.x * a], Q = [q.x + u.z * a, y, q.z - u.x * a];
      const R = [q.x + u.z * b, y, q.z - u.x * b], S = [p.x + t.z * b, y, p.z - t.x * b];
      v.push(...P, ...R, ...Q, ...P, ...S, ...R);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    // Always face up.
    const nn = new THREE.Vector3(v[3] - v[0], 0, v[5] - v[2]).cross(new THREE.Vector3(v[6] - v[0], 0, v[8] - v[2]));
    if (nn.y < 0) for (let i = 0; i < v.length; i += 9) for (let j = 0; j < 3; j++) { const pa = g.attributes.position.array, tt = pa[i + 3 + j]; pa[i + 3 + j] = pa[i + 6 + j]; pa[i + 6 + j] = tt; }
    return paint(g, color, vary);
  }
}

// ---------- Collision ----------
const polys = [], circles = [];
// Low ones (curbs, hedges) stop feet but not the camera.
export function addPoly(pts, low = false) {
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
  polys.push({ pts, low, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) });
}
export const addRect = (x0, z0, x1, z1) => addPoly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
export const addCircle = (x, z, r) => { const c = { x, z, r }; circles.push(c); return c; };
export const removeCircle = (c) => { const i = circles.indexOf(c); if (i >= 0) circles.splice(i, 1); };
// What you're standing on at height y: a car roof if you jumped onto one, else the ground.
export function carTop(x, z, y) { let t = 0; for (const c of circles) if (c.top && c.top > t && y >= c.top - 0.3 && Math.hypot(x - c.x, z - c.z) < c.r + 0.25) t = c.top; return t; }
export function collide(pos, r = 0.35) {
  for (const c of circles) {
    if (c.top && pos.y >= c.top - 0.3) continue;
    const dx = pos.x - c.x, dz = pos.z - c.z, m = c.r + r, d2 = dx * dx + dz * dz;
    if (d2 < m * m && d2 > 1e-6) { const d = Math.sqrt(d2); pos.x = c.x + dx / d * m; pos.z = c.z + dz / d * m; }
  }
  for (const b of polys) {
    if (pos.x < b.x0 - r || pos.x > b.x1 + r || pos.z < b.z0 - r || pos.z > b.z1 + r) continue;
    let inside = false, bd = 1e9, bx = 0, bz = 0;
    const P = b.pts, n = P.length;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ax, az] = P[j], [cx, cz] = P[i];
      if ((az > pos.z) !== (cz > pos.z) && pos.x < (cx - ax) * (pos.z - az) / (cz - az) + ax) inside = !inside;
      const vx = cx - ax, vz = cz - az, t = clamp(((pos.x - ax) * vx + (pos.z - az) * vz) / (vx * vx + vz * vz || 1), 0, 1);
      const qx = ax + vx * t, qz = az + vz * t, d = Math.hypot(pos.x - qx, pos.z - qz);
      if (d < bd) { bd = d; bx = qx; bz = qz; }
    }
    if (inside) { const d = bd || 1e-3; pos.x = bx + (bx - pos.x) / d * r; pos.z = bz + (bz - pos.z) / d * r; }
    else if (bd < r) { const d = bd || 1e-3; pos.x = bx + (pos.x - bx) / d * r; pos.z = bz + (pos.z - bz) / d * r; }
  }
}

// ---------- Static batching, tiled so off-screen blocks get culled ----------
const TILE = 90;
const tiles = new Map();
function put(g, x, glow = false) {
  const k = Math.floor(x / TILE) + (glow ? 'g' : 's');
  if (!tiles.has(k)) tiles.set(k, []);
  tiles.get(k).push(g);
}

const C = {
  walls: ['#f6ecd9', '#fbf6ea', '#f0dfc2', '#f7e6d0', '#e9d8bd', '#fffaf0', '#f3d9c0'],
  roof: ['#c4643a', '#b95a35', '#cf7446', '#a9502f'], trim: '#7a4a2e', glass: '#31454f',
  awn: ['#2f5d50', '#1f3f5c', '#c2453b', '#e7dcc2', '#26282b', '#d8a24a'],
  green: ['#5f8f4a', '#4f7f42', '#6fa052', '#87b05a', '#3f6d3c'], trunk: '#8a6446',
  asphalt: '#5d5f69', walk: '#d9c9b0',
};

// ---------- Props ----------
export function palm(x, z, h = 11, wrap = false) {
  const lean = rr(-0.5, 0.5), lz = rr(-0.4, 0.4);
  put(xf(loft([{ y: 0, x: 0.32, z: 0.32 }, { y: h * 0.5, x: 0.2, z: 0.2, ox: lean * 0.4, oz: lz * 0.4 }, { y: h, x: 0.15, z: 0.15, ox: lean, oz: lz }], wrap ? '#9a8c7c' : '#a08465', OCT, 0.1), x, 0, z), x);
  if (wrap) for (let y = 0.35; y < h * 0.42; y += 0.42) { const k = y / (h * 0.5), r = 0.35 - k * 0.12, a = y * 7; put(xf(cyl(r, r, 0.035, 8, '#2f5d50'), x + lean * 0.4 * k, y, z + lz * 0.4 * k, 0, 0.12), x); put(xf(ico(0.045, 0, '#ffe7ad'), x + lean * 0.4 * k + Math.cos(a) * r, y, z + lz * 0.4 * k + Math.sin(a) * r), x, true); }
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2 + rr(-0.2, 0.2), L = rr(2.4, 3.2), v = [];
    const seg = (t) => [t * L, 0.55 * Math.sin(t * 2.2) - t * t * 1.9, 0.34 * Math.sin(Math.PI * Math.min(1, t + 0.12))];
    for (let k = 0; k < 4; k++) {
      const p = seg(k / 4), q = seg((k + 1) / 4);
      for (const s of [1, -1]) {
        const A = [p[0], p[1], 0], B = [q[0], q[1], 0], D = [q[0], q[1] - 0.16, s * q[2]], E = [p[0], p[1] - 0.16, s * p[2]];
        v.push(...A, ...B, ...D, ...A, ...D, ...E, ...A, ...D, ...B, ...A, ...E, ...D);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    put(xf(paint(g, pick(['#6f9a4c', '#5d8a44', '#84a957']), 0.12), x + lean, h, z + lz, a), x);
  }
  addCircle(x, z, 0.4);
}
export function tree(x, z, s = 1, color) {
  put(xf(loft([{ y: 0, x: 0.3, z: 0.3 }, { y: 2.4, x: 0.18, z: 0.18, ox: 0.15 }], C.trunk, OCT, 0.1), x, 0, z, rr(0, 6), 0, 0, s), x);
  const c = color || pick(C.green);
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28 + rnd(), r = i ? 0.95 : 0; put(xf(blob(rr(1.1, 1.6), c, 0.16), x + Math.cos(a) * r * s, (3.3 + rr(-0.3, 0.7)) * s, z + Math.sin(a) * r * s, rnd() * 6, 0, 0, s), x); }
  addCircle(x, z, 0.4 * s);
}
export function bush(x, z, s = 1, color) { put(xf(blob(0.7, color || pick(C.green), 0.2), x, 0.4 * s, z, rnd() * 6, 0, 0, [s, s * 0.8, s]), x); }
function lamp(x, z, ang) {
  put(xf(cyl(0.07, 0.13, 4.4, 6, '#29494a'), x, 2.2, z), x);
  put(xf(cyl(0.22, 0.26, 0.5, 6, '#29494a'), x, 0.25, z), x);
  put(xf(box(0.9, 0.07, 0.07, '#29494a'), x + Math.cos(ang) * 0.4, 4.4, z - Math.sin(ang) * 0.4, ang), x);
  put(xf(cone(0.34, 0.4, 6, '#29494a'), x + Math.cos(ang) * 0.85, 4.35, z - Math.sin(ang) * 0.85), x);
  put(xf(ico(0.15, 0, '#ffe2a0'), x + Math.cos(ang) * 0.85, 4.12, z - Math.sin(ang) * 0.85), x, true);
  addCircle(x, z, 0.16);
}
function umbrella(x, z, c) {
  put(xf(cyl(0.04, 0.04, 2.4, 5, '#6b4a33'), x, 1.2, z), x); put(xf(cone(1.45, 0.65, 8, c), x, 2.6, z), x);
  put(xf(cyl(0.5, 0.45, 0.07, 8, '#7a5238'), x, 0.78, z), x); addCircle(x, z, 0.6);
}

// ---------- Buildings ----------
const scaleTo = (pts, k) => { const n = pts.length, cx = pts.reduce((a, p) => a + p[0], 0) / n, cz = pts.reduce((a, p) => a + p[1], 0) / n; return pts.map((p) => [cx + (p[0] - cx) * k, cz + (p[1] - cz) * k]); };
function band(a, ya, b, yb, color, vary = 0.04) {
  const v = []; const n = a.length;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; const p = [a[i][0], ya, a[i][1]], q = [a[j][0], ya, a[j][1]], r = [b[j][0], yb, b[j][1]], s = [b[i][0], yb, b[i][1]]; v.push(...p, ...r, ...q, ...p, ...s, ...r); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return paint(g, color, vary);
}
function lid(pts, y, color) {
  const tri = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), []); const v = [];
  for (const [a, b, c] of tri) v.push(pts[a][0], y, pts[a][1], pts[c][0], y, pts[c][1], pts[b][0], y, pts[b][1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; } }
  return paint(g, color, 0.03);
}
// Panel laid on a wall edge: u along the wall, y up, depth out.
function panel(e, u, y, w, h, d, color, glow) { put(xf(box(w, h, d, color, 0.04), e.ax + e.ux * u + e.nx * d * 0.5, y, e.az + e.uz * u + e.nz * d * 0.5, e.ry), e.ax, glow); }
function edges(pts) {
  return pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-3, ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L;
    return { ax: p[0], az: p[1], bx: q[0], bz: q[1], L, ux, uz, nx: uz, nz: -ux, ry: Math.atan2(uz, -ux) };
  });
}
function building(pts, o) {
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const wall = o.wall || pick(C.walls), h = o.h, roof = o.roof || pick(C.roof);
  put(band(pts, 0, pts, h, wall, 0.025), cx);
  if (o.hip) {
    const ev = scaleTo(pts, 1.05); put(band(pts, h - 0.12, ev, h - 0.05, C.trim), cx); put(band(ev, h - 0.05, scaleTo(pts, 0.3), h + o.hip, roof, 0.1), cx); put(lid(scaleTo(pts, 0.3), h + o.hip, roof), cx);
  } else {
    put(lid(pts, h - 0.35, '#c9b79d'), cx); const ev = scaleTo(pts, 1.015); put(band(ev, h - 0.05, scaleTo(pts, 0.985), h + 0.22, roof, 0.1), cx); put(band(pts, h - 0.12, ev, h - 0.05, C.trim), cx);
  }
  addPoly(pts);
  const es = edges(pts);
  if (o.plain) return es;
  for (const e of es) {
    if (e.L < 3) continue;
    const m = V((e.ax + e.bx) / 2, (e.az + e.bz) / 2), pr = o.path.project(m.x, m.z);
    const toRoad = o.path.at(pr.s), fx = toRoad.x - m.x, fz = toRoad.z - m.z, fl = Math.hypot(fx, fz) || 1;
    const facing = (e.nx * fx + e.nz * fz) / fl;
    e.facing = facing; e.dist = fl;
    if (fl > 60) continue;
    const front = facing > 0.7 && fl < 34, n = Math.max(1, Math.floor(e.L / (front ? 4.2 : 4.8))), w = e.L / n;
    const awn = pick(C.awn);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * w;
      if (front) {
        const door = i % 3 === 1 || n === 1;
        panel(e, u, 1.32, w * 0.74, 2.3, 0.09, '#6d4a36'); panel(e, u, 1.36, w * 0.66, 2.05, 0.13, rnd() < 0.55 ? '#ffd995' : C.glass, false);
        if (door) panel(e, u, 1.1, 1.05, 2.2, 0.2, pick(['#2f5d50', '#1f3f5c', '#7a3a2a', '#3a2a22']));
        if (rnd() < 0.7) { const g = xf(box(w * 0.82, 0.08, 1.15, awn, 0.08), 0, 0, 0, 0, 0.38); put(xf(g, e.ax + e.ux * u + e.nx * 0.55, 2.78, e.az + e.uz * u + e.nz * 0.55, e.ry), e.ax); }
        if (rnd() < 0.4) bush(e.ax + e.ux * (u + w * 0.45) + e.nx * 0.5, e.az + e.uz * (u + w * 0.45) + e.nz * 0.5, 0.6, pick(['#d14f7c', '#5f8f4a', '#4f7f42', '#e08a3c']));
      } else panel(e, u, 1.7, 1.15, 1.25, 0.08, C.glass);
      if (h > 5.6) { panel(e, u, 4.6, 1.2, 1.35, 0.1, rnd() < 0.4 ? '#ffd58a' : C.glass); panel(e, u - 0.78, 4.6, 0.32, 1.4, 0.12, '#33564f'); panel(e, u + 0.78, 4.6, 0.32, 1.4, 0.12, '#33564f'); }
      if (h > 8.4) panel(e, u, 7.5, 1.2, 1.35, 0.1, rnd() < 0.4 ? '#ffd58a' : C.glass);
    }
  }
  return es;
}

export const hitsBuilding = (x, z) => polys.some((b) => !b.low && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && inside(b.pts, x, z));
const inside = (pts, x, z) => { let r = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, az] = pts[j], [cx, cz] = pts[i]; if ((az > z) !== (cz > z) && x < (cx - ax) * (z - az) / (cz - az) + ax) r = !r; } return r; };

export function createStreet(scene) {
  srand(11);
  const road = new Path(data.road, 5), circle = new Path(data.circle, 4);
  const S = road.length;
  const near = (x) => { let s = 0; for (let i = 0; i < road.p.length; i++) if (Math.abs(road.p[i].x - x) < Math.abs(road.p[Math.round(s / road.step)].x - x)) s = i * road.step; return s; };

  // Ground
  const gnd = new THREE.PlaneGeometry(1900, 900, 60, 30).toNonIndexed(); gnd.rotateX(-Math.PI / 2);
  { const p = gnd.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, -0.03); }
  const ground = mesh(xf(paint(gnd, '#b7b183', 0.05), -480, 0, 0), MAT, false, true); scene.add(ground);

  const flat = [];
  flat.push(road.ribbon(9, 13.2, 0.0, C.walk, 0.045), road.ribbon(-13.2, -9, 0.0, C.walk, 0.045));
  flat.push(road.ribbon(13.2, 21, -0.012, '#c9b998', 0.05), road.ribbon(-21, -13.2, -0.012, '#c9b998', 0.05));
  flat.push(road.ribbon(8.75, 9.05, 0.035, '#efe5d2', 0.05), road.ribbon(-9.05, -8.75, 0.035, '#efe5d2', 0.05));
  flat.push(circle.ribbon(5.2, 7.4, 0.01, C.walk, 0.045), circle.ribbon(-7.4, -5.2, 0.01, C.walk, 0.045));
  flat.push(road.ribbon(-8.8, 8.8, 0.045, C.asphalt, 0.045));
  flat.push(circle.ribbon(-5.2, 5.2, 0.05, '#62646d', 0.045, 0, circle.length - 8));
  flat.push(road.ribbon(3.95, 4.1, 0.07, '#f3efe4', 0), road.ribbon(-4.1, -3.95, 0.07, '#f3efe4', 0));
  // Dashed center line, angled parking stripes, crosswalks
  for (let s = 4; s < S; s += 7) { const q = road.at(s); flat.push(xf(box(3, 0.02, 0.18, '#e9bf4a', 0), q.x, 0.07, q.z, Math.atan2(-q.tz, q.tx))); }
  for (let s = 24; s < S - 20; s += 3.6) for (const d of [6.4, -6.4]) { const q = road.at(s, d); flat.push(xf(box(5.2, 0.02, 0.1, '#e9e5da', 0), q.x, 0.068, q.z, Math.atan2(-q.tz, q.tx) + (d > 0 ? -1 : 1) * 1.05)); }
  for (const cx of [-52, 8, -160, -390, -560]) { const s = near(cx); for (let k = -7.5; k <= 7.5; k += 1.5) { const q = road.at(s, k); flat.push(xf(box(3.2, 0.02, 0.7, '#f3efe4', 0), q.x, 0.075, q.z, Math.atan2(-q.tz, q.tx))); } }
  { const s = circle.length - 16; for (let k = -4.2; k <= 4.2; k += 1.4) { const q = circle.at(s, k); flat.push(xf(box(3, 0.02, 0.65, '#f3efe4', 0), q.x, 0.075, q.z, Math.atan2(-q.tz, q.tx))); } }
  const fm = mesh(flat, MAT, false, true); scene.add(fm);

  // ----- Buildings from map footprints -----
  const allEdges = [];
  const skip = (b) => (b.a === '1277') || (b.a === '1266') || (b.p.some((p) => p[0] > -112 && p[0] < -66 && p[1] > 22 && p[1] < 74 && b.a !== '1253'));
  for (const b of data.buildings) {
    if (skip(b)) continue;
    // Footprints that spill over the road get left out.
    if (b.p.some((p) => Math.abs(road.project(p[0], p[1]).d) < 11.5 && road.project(p[0], p[1]).s > 2 && road.project(p[0], p[1]).s < S - 2)) { if (b.r < 11.5) continue; }
    const inn = b.a === '1295';
    const h = inn ? 10.2 : b.l ? 3 * +b.l + 1 : b.area > 900 ? pick([4.4, 7]) : b.area > 220 ? pick([4, 4.4, 6.8]) : rr(3.4, 4.2);
    const es = building(b.p, { h, path: road, wall: inn ? '#fdfaf3' : undefined, hip: b.p.length <= 6 && b.area < 700 && rnd() < 0.65 ? rr(1.2, 2) : 0 });
    es.forEach((e) => allEdges.push(e));
    if (inn) for (const e of es) if (e.facing > 0.7 && e.L > 8) for (let u = 3; u < e.L - 2; u += 4.4) { // arches of the Montecito Inn
      panel(e, u, 1.3, 2.6, 2.6, 0.16, '#3c2f2a'); put(xf(cyl(1.3, 1.3, 0.16, 12, '#3c2f2a'), e.ax + e.ux * u + e.nx * 0.08, 2.6, e.az + e.uz * u + e.nz * 0.08, e.ry, Math.PI / 2), e.ax);
    }
  }

  // ----- Lucky's and the Honor Bar, built from photos -----
  const kit = { scene, road, put, panel, building, lid, addPoly, addCircle, palm, tree, bush, umbrella, allEdges };
  const { neon } = buildLuckys(kit), honor = buildHonor(kit), honorDoor = honor.honorDoor; buildArroyos(kit);

  // ----- Baja Vault, under 1284 Coast Village Circle -----
  // Driveway runs west off the Circle between white retaining walls; condos and garage on its south side.
  put(xf(box(44, 0.04, 6, '#cbb089', 0.06), -80, 0.045, 57), -80);
  const white = '#fbf7ee';
  put(xf(box(26, 1.3, 0.35, white, 0.03), -80, 0.65, 53.6), -80); addRect(-93, 53.3, -67, 53.9);
  building([[-101, 62], [-75, 62], [-75, 74], [-101, 74]], { h: 9, path: road, wall: white, roof: '#c4643a', hip: 1.3, plain: true });
  for (let i = 0; i < 5; i++) for (const y of [4.7, 7.5]) { const x = -98 + i * 4.8; put(xf(box(1.5, 1.7, 0.12, rnd() < 0.5 ? '#ffd58a' : C.glass), x, y, 61.95), x); if (i % 2 === 0) { put(xf(box(2.6, 0.12, 1, white), x, y - 1, 61.5), x); for (let k = -1.2; k <= 1.2; k += 0.3) put(xf(box(0.05, 0.8, 0.05, '#23272a'), x + k, y - 0.55, 61.05), x); put(xf(box(2.6, 0.06, 0.06, '#23272a'), x, y - 0.15, 61.05), x); } }
  for (const x of [-96.5, -90, -83.5]) { put(xf(box(5, 2.5, 0.14, '#17181a'), x, 1.25, 61.95), x); put(xf(box(5.2, 0.24, 0.3, '#d8cdb8'), x, 2.6, 61.9), x); }
  put(xf(box(4, 10.5, 4, white, 0.02), -82, 5.25, 50.6), -82); put(xf(cone(3.3, 1, 4, '#c4643a', 0.1), -82, 11, 50.6, Math.PI / 4), -82); put(xf(box(0.7, 1, 0.1, C.glass), -80, 8.6, 50.6, Math.PI / 2), -82); addRect(-84, 48.6, -80, 52.6);
  // Grubby side passage: x -75..-71.4, gate at z 61
  put(xf(box(3.6, 0.04, 13, '#8f8676', 0.12), -73.2, 0.05, 67.4), -73);
  put(xf(box(0.35, 2.6, 13, '#ded3bd', 0.08), -71.2, 1.3, 67.6), -71); addRect(-71.4, 61, -71, 74.2);
  put(xf(box(3.8, 2.6, 0.35, '#d5c9b2', 0.08), -73.2, 1.3, 74.1), -73); addRect(-75, 73.9, -71, 74.4);
  for (const x of [-74.8, -71.5]) put(xf(box(0.3, 2.2, 0.3, white), x, 1.1, 61.2), x);
  const gate = new THREE.Group(); { const l = []; for (let k = 0.1; k < 3; k += 0.24) l.push(xf(box(0.05, 1.75, 0.05, '#202426'), k, 1, 0)); l.push(xf(box(3, 0.07, 0.07, '#202426'), 1.5, 1.8, 0), xf(box(3, 0.07, 0.07, '#202426'), 1.5, 0.25, 0)); gate.add(mesh(l)); } gate.position.set(-74.65, 0, 61.2); scene.add(gate);
  const vdoor = new THREE.Group(); vdoor.add(mesh([xf(box(0.12, 2.2, 1.15, '#54707a', 0.1), 0, 1.1, 0.575), xf(ico(0.06, 0, '#d9b45a'), 0.1, 1.05, 1)])); vdoor.position.set(-74.9, 0, 68.4); scene.add(vdoor);
  put(xf(box(0.14, 2.5, 1.6, '#4a4138'), -74.98, 1.25, 69), -75);
  for (const [bx, bz, c] of [[-72.1, 71.6, '#3f6d4e'], [-72.1, 70.4, '#35506b'], [-73.6, 73.2, '#5a5a55']]) { put(xf(box(0.75, 1.05, 0.75, c, 0.1), bx, 0.53, bz, rr(-0.2, 0.2)), bx); put(xf(box(0.8, 0.08, 0.82, '#22282a'), bx, 1.1, bz), bx); addCircle(bx, bz, 0.5); }
  for (let i = 0; i < 9; i++) put(xf(box(rr(0.1, 0.3), 0.03, rr(0.1, 0.3), pick(['#b9ae97', '#786f5f', '#e8e2d2']), 0.1), rr(-74.4, -71.8), 0.08, rr(62, 73), rnd() * 6), -73);
  const vs = textPlane('BAJA VAULT →', 0.5, { color: '#fffaf0', bg: '#27466b', font: "'Marker Felt','Comic Sans MS',cursive" }); vs.position.set(-74.6, 2.5, 61); vs.rotation.y = Math.PI; vs.position.x = -73.1; scene.add(vs);
  if (CONFIG.showAddress) { const ad = textPlane('1284', 0.6, { color: '#2c2c2c', font: 'Georgia, serif' }); ad.position.set(-66.77, 0.85, 53.6); ad.rotation.y = Math.PI / 2; scene.add(ad); put(xf(box(0.4, 1.5, 1.5, white), -67, 0.75, 53.6), -67); }
  for (let x = -91; x < -68; x += 1.5) bush(x, 53, 0.9, pick(['#c8506e', '#5f8f4a', '#4f7f42']));
  tree(-66, 63.5, 1.3); tree(-65.6, 47, 1.1);

  // ----- Shop signs on their real walls -----
  const hero = ["Lucky's", 'The Honor Bar', 'Los Arroyos', 'Caldwell Snyder', 'Belrose Estate Jewelers'];
  const signs = [], usedAt = [];
  for (const [name, x, z, no] of data.shops) {
    if (hero.includes(name) || Math.abs(road.project(x, z).d) > 48) continue;
    let best = null, bd = 24;
    for (const e of allEdges) {
      if (!(e.facing > 0.6) || e.dist > 40 || e.L < 2.5) continue;
      const u = clamp((x - e.ax) * e.ux + (z - e.az) * e.uz, 1.4, e.L - 1.4), px = e.ax + e.ux * u, pz = e.az + e.uz * u, d = Math.hypot(px - x, pz - z);
      if (d < bd) { bd = d; best = { px, pz, e }; }
    }
    const t = textPlane(name, 0.95, { color: pick(['#fff6e2', '#ffe9b8', '#ffffff']), bg: pick(['#2f5d50', '#1f3f5c', '#7a3a2a', '#26282b', '#8a5a2c', '#a83e35']), font: pick(['Georgia, serif', 'Futura, Avenir, sans-serif', "'Hoefler Text', Georgia, serif"]) });
    if (t.userData.w > 6) t.scale.setScalar(6 / t.userData.w);
    let y = 3.35, X, Z, ry;
    if (best) { X = best.px + best.e.nx * 0.35; Z = best.pz + best.e.nz * 0.35; ry = Math.atan2(best.e.nx, best.e.nz); }
    else { const pr = road.project(x, z); const sd = Math.sign(pr.d) || 1, q = road.at(pr.s, sd * 13.8), c = road.at(pr.s); X = q.x; Z = q.z; ry = Math.atan2(c.x - q.x, c.z - q.z); y = 2.2; put(xf(box(0.12, 2.2, 0.12, '#5a4332'), X, 1.1, Z), X); }
    while (usedAt.some((p) => Math.hypot(p[0] - X, p[1] - Z) < 4 && Math.abs(p[2] - y) < 0.9)) y += 1.05;
    usedAt.push([X, Z, y]); t.position.set(X, y, Z); t.rotation.y = ry; scene.add(t); signs.push({ name, x: X, z: Z });
  }

  // ----- Street furniture -----
  const clear = (x, z, r = 1.5) => !(x > -72 && x < -18 && z < 0 && z > -20) && !data.buildings.some((b) => inside(b.p, x, z)) && !(x > -30 && x < 12 && z > 5 && z < 20) && Math.hypot(x - honorDoor.x, z - honorDoor.z) > 5 && !(x > -106 && x < -56 && z > 20 && z < 76);
  for (let s = 30, i = 0; s < S - 20; s += 17, i++) for (const d of [9.7, -9.7]) {
    const q = road.at(s + (d > 0 ? 0 : 8), d); if (!clear(q.x, q.z)) continue;
    const cp = circle.project(q.x, q.z); if (Math.abs(cp.d) < 7.5 && cp.s > 0 && cp.s < circle.length) continue;
    const r = rnd(), ang = Math.atan2(-q.tz, q.tx) + (d > 0 ? 1 : -1) * Math.PI / 2;
    if (i % 3 === 0) lamp(q.x, q.z, d > 0 ? ang : ang); else if (r < 0.35) palm(q.x, q.z, rr(9, 14)); else if (r < 0.8) tree(q.x, q.z, rr(0.9, 1.3)); else { put(xf(cyl(0.16, 0.2, 0.7, 6, '#e0b23c'), q.x, 0.35, q.z), q.x); put(xf(ico(0.18, 0, '#e0b23c'), q.x, 0.75, q.z), q.x); addCircle(q.x, q.z, 0.22); }
  }
  for (let i = 0; i < 230; i++) {
    const s = rr(0, S), sd = pick([-1, 1]), q = road.at(s, sd * rr(24, 90));
    if (!clear(q.x, q.z)) continue; const cp = circle.project(q.x, q.z); if (Math.abs(cp.d) < 10) continue; if (Math.abs(road.project(q.x, q.z).d) < 20) continue;
    rnd() < 0.2 ? palm(q.x, q.z, rr(8, 15)) : tree(q.x, q.z, rr(1.2, 2.4));
  }
  for (let s = 0; s < circle.length - 20; s += 13) { const q = circle.at(s, pick([-9, 9])); if (clear(q.x, q.z) && Math.abs(road.project(q.x, q.z).d) > 16) tree(q.x, q.z, rr(1, 1.7)); }

  for (const [k, l] of tiles) scene.add(mesh(l, k.endsWith('g') ? MAT_GLOW : MAT, !k.endsWith('g'), !k.endsWith('g')));
  tiles.clear();

  // ----- Santa Ynez Mountains to the north, sun low in the west -----
  const ridge = (z, h, c, n, amp) => {
    const v = [], X0 = -1700, X1 = 900, st = (X1 - X0) / n; const hs2 = Array.from({ length: n + 1 }, (_, i) => h + Math.sin(i * 0.9) * amp * 0.5 + rr(-amp, amp)); const m = hs2.map((q) => q * rr(0.35, 0.55));
    for (let i = 0; i < n; i++) { const a = X0 + i * st, b = a + st; const P = [a, hs2[i], z], Q = [b, hs2[i + 1], z], M = [a + st * 0.5, m[i], z + 90], A = [a, -5, z + 170], B = [b, -5, z + 170]; v.push(...P, ...M, ...Q, ...P, ...A, ...M, ...M, ...B, ...Q, ...A, ...B, ...M); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const mm = mesh(paint(g, c, 0.09), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false, side: THREE.DoubleSide }), false, false); scene.add(mm);
  };
  ridge(-820, 230, '#a98bab', 26, 50); ridge(-560, 125, '#8d7f8b', 32, 30); ridge(-400, 48, '#8b9068', 40, 14);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1600, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {},
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; void main(){ vec3 n=normalize(d); float h=clamp(n.y,0.,1.); vec3 s=normalize(vec3(-.93,.16,-.3)); float g=max(dot(n,s),0.);
      vec3 c=mix(vec3(1.,.72,.47),vec3(.98,.62,.55),smoothstep(0.,.13,h)); c=mix(c,vec3(.55,.60,.80),smoothstep(.1,.42,h)); c=mix(c,vec3(.25,.42,.70),smoothstep(.4,1.,h));
      c+=vec3(1.,.55,.2)*pow(g,14.)*.45; c=mix(c,vec3(1.,.95,.78),smoothstep(.9972,.9980,g)); gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
    }`.replace('#include', '\n#include').replace('<colorspace_fragment>', '<colorspace_fragment>\n') }));
  scene.add(sky);
  const clouds = []; for (let i = 0; i < 22; i++) { const a = rr(0, 6.28), r = rr(500, 900), x = Math.cos(a) * r - 480, z = Math.sin(a) * r, y = rr(120, 260); for (let k = 0; k < 3; k++) clouds.push(xf(blob(rr(20, 36), '#ffd9c4', 0.15), x + k * 34, y + rr(-6, 6), z, 0, 0, 0, [1.3, 0.35, 0.8])); }
  scene.add(mesh(clouds, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false, emissive: '#5a3a44' }), false, false));

  return {
    road, circle, near, signs, sky, gate, vaultDoor: vdoor, neon,
    places: {
      luckysDoor: V(-8.2, 21), luckysOut: V(-8.2, 13), uberStop: V(6, 2.4), playerStart: V(5.6, 5.2),
honorDoor, honorSteps: honor.honorSteps, honorOut: honor.honorOut,
      vaultGate: V(-73.2, 59.4), vaultDoor: V(-73.9, 69),
    },
    honor, groundY: honor.groundY,
  };
}
