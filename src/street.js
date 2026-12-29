// Coast Village Road, generated from OpenStreetMap footprints (meters; +x east, +z south).
import * as THREE from 'three';
import data from './data/street.json';
import { buildCarpark, mouth, MOUTHS, onCarpark } from './carpark.js';
import { buildVillage, redrawn, inTheWay, VILLAGE_SHOPS } from './village.js';
import { buildMadDogs, MAD_CORNER } from './maddogs.js';
import { buildPoint, driveway, PUMP, onLot, POINT_CORNERS, POINT_SHOPS } from './pointmarket.js';
import { CONFIG } from './config.js';
import { buildLuckys, buildHonor, buildArroyos } from './landmarks.js';
import { buildPlaza, GARAGE } from './plaza.js';
import { buildLocal, isLocal, LOCAL_SHOPS, SUNK } from './local.js';
import { buildSigns, MEDIAN, laneD } from './signs.js';
import { buildRoundabout, EAST, FREEWAY, FREEWAY_CUT } from './roundabout.js';
import { buildStorefronts, STORES, replaced } from './storefronts.js';
import { solid, top, footing } from './climb.js';
import { aprons, curbstones, lower, lowerAll, mapCurbs, offCurb, ZONE } from './curb.js';
import { dice, srand, rnd, rr, pick, box, cyl, cone, blob, loft, paint, xf, mesh, merge, textPlane, clamp, MAT, MAT_GLOW, OCT, RECT, ico } from './geo.js';
import * as coast from './coast.js';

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

// The marked parking spaces along the road: which one is nearest, and one by its number. side: 1 south, -1 north. a: which way a car faces, nose to the curb
export const stallAt = (s) => Math.round((s - 51) / 3.6);
export const stall = (road, i, side) => { const s = 51 + i * 3.6, q = road.at(s, side * 6.4); return { i, side, s, x: q.x, z: q.z, a: Math.atan2(q.tx, q.tz) + (side > 0 ? Math.PI : 0) - 1.05 }; };

// ---------- Diggable road ----------
// The road crew tears out a grid of slabs centered at s. The road and ground shader skips any slab marked in uDug.
export const DIG = { s: 222, NU: 5, NV: 3, CU: 3, CV: 4.8, uniforms: { uCut: { value: FREEWAY.map((p) => new THREE.Vector2(p[0], p[1])) }, uC: { value: new THREE.Vector2() }, uT: { value: new THREE.Vector2(1, 0) }, uDug: { value: new Array(15).fill(0) } } };
// edge: leave out whatever is over the road, this many metres from the curb. The sidewalk stops there and the road, lower down, shows
const paving = (edge) => { const m = MAT.clone(); m.customProgramCacheKey = () => `paving${edge}`; m.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, DIG.uniforms, ZONE); const { NU, NV, CU, CV } = DIG, f = (n) => n.toFixed(3), R = GARAGE, L = SUNK;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRW; uniform vec2 uC; uniform vec2 uT; uniform float uDug[${NU * NV}]; uniform vec2 uCut[${FREEWAY.length}]; uniform sampler2D uZone; uniform vec4 uZoneAt;`).replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>${edge === undefined ? '' : `
    { vec2 q = (vRW.xz - uZoneAt.xy) * uZoneAt.zw; if (q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0 && (texture2D(uZone, q).r * 2.0 - 1.0) * 2.0 < ${f(edge)}) discard; }`}
    if (vRW.x > ${f(R.x0)} && vRW.x < ${f(R.x1)} && vRW.z > ${f(R.z0)} && vRW.z < ${f(R.z1)}) discard;
    { vec2 q = vRW.xz - vec2(${f(L.a[0])}, ${f(L.a[1])}); float u = dot(q, vec2(${f(L.U[0])}, ${f(L.U[1])})), n = dot(q, vec2(${f(L.N[0])}, ${f(L.N[1])})); if (u > ${f(L.u0)} && u < ${f(L.u1)} && n > ${f(L.n0)} && n < ${f(L.n1)}) discard; } // Local's patio
    if (vRW.z + 0.62 * vRW.x > 40.0) { float w = 1e9; for (int i = 0; i < ${FREEWAY.length - 1}; i++) { vec2 a = uCut[i], v = uCut[i + 1] - a, q = vRW.xz - a; w = min(w, length(q - v * clamp(dot(q, v) / dot(v, v), 0.0, 1.0))); } if (w < ${f(FREEWAY_CUT)}) discard; } // the 101 runs below
    { vec2 q = vRW.xz - uC; ivec2 c = ivec2(floor(vec2((dot(q, uT) + ${f(NU * CU / 2)}) / ${f(CU)}, (dot(q, vec2(uT.y, -uT.x)) + ${f(NV * CV / 2)}) / ${f(CV)}))); if (c.x >= 0 && c.x < ${NU} && c.y >= 0 && c.y < ${NV} && uDug[c.x * ${NV} + c.y] > 0.5) discard; }`);
}; return m; };
const ROAD_MAT = paving(), WALK_MAT = paving(0.12), CURB_MAT = paving(-0.3); CURB_MAT.side = THREE.DoubleSide;

// ---------- Collision ----------
const polys = [], circles = [];
let mute = false; // on: things get placed as usual (same dice), but nothing is kept
// Low ones (curbs, hedges) stop feet but not the camera. Give one a top and you can jump it.
export function addPoly(pts, low = false, top = 0) {
  if (mute) return;
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
  const b = { pts, low, top, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; polys.push(b); return b;
}
export const addRect = (x0, z0, x1, z1) => addPoly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
// Umbrella canopies: the camera ducks under them instead of poking through
export const shades = [];
export const addCircle = (x, z, r) => { const c = { x, z, r }; if (!mute) circles.push(c); return c; };
export const keepCircle = (c) => { if (!circles.includes(c)) circles.push(c); };
export const removeCircle = (c) => { const i = circles.indexOf(c); if (i >= 0) circles.splice(i, 1); };
// geo: it's part of the street's own shapes, so once you're off the ground climb.js knows it better. edge: the end of the map, however high you jump. who: a person
const HEAD = 1.7, passed = (c, y) => !c.edge && (c.geo || y >= (c.top || (c.r < 0.5 ? HEAD : 99)) - 0.3);
// What you're standing on at height y: a car roof if you jumped onto one, else the ground.
export function carTop(x, z, y) { let t = -99; for (const c of circles) if (c.top && !c.geo && !c.who && c.top > t && y >= c.top - 0.3 && Math.hypot(x - c.x, z - c.z) < c.r + 0.25) t = c.top; return t > -99 ? t : 0; }
// free: outlines to leave out. up: your feet are off the ground, so only what climb.js can't see still counts
export function collide(pos, r = 0.35, free = null, up = false) {
  coast.collide(pos, r, free); const under = pos.y < -2; // down on the 101, beneath the bridges
  for (const c of circles) {
    if (up ? passed(c, pos.y) : (c.top && pos.y >= c.top - 0.3) || free?.has(c)) continue;
    const dx = pos.x - c.x, dz = pos.z - c.z, m = c.r + r, d2 = dx * dx + dz * dz;
    if (d2 < m * m && d2 > 1e-6) { const d = Math.sqrt(d2); pos.x = c.x + dx / d * m; pos.z = c.z + dz / d * m; }
  }
  for (const b of polys) {
    if (pos.x < b.x0 - r || pos.x > b.x1 + r || (under && b.over) || pos.z < b.z0 - r || pos.z > b.z1 + r || (up ? passed(b, pos.y) : (b.top && pos.y >= b.top - 0.3) || free?.has(b))) continue;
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

// People standing about don't stop a car. What happens next is up to smush.js
export const folk = { has: (o) => o.who === true };
// The outlines you came down inside of, by jumping over their edge. They let you be until you've walked out again
export function landedIn(x, z, r, was) {
  const s = new Set(); for (const c of circles) if ((!was || was.has(c)) && Math.hypot(x - c.x, z - c.z) < c.r + r - 0.02) s.add(c);
  for (const b of polys) { if ((was && !was.has(b)) || b.edge || x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r) continue; const q = { x, y: 0, z }, P = b.pts; let hit = inside(P, x, z); for (let i = 0, j = P.length - 1; i < P.length && !hit; j = i++) { const [ax, az] = P[j], vx = P[i][0] - ax, vz = P[i][1] - az, t = clamp(((q.x - ax) * vx + (q.z - az) * vz) / (vx * vx + vz * vz || 1), 0, 1); hit = Math.hypot(ax + vx * t - x, az + vz * t - z) < r - 0.02; } if (hit) s.add(b); }
  return s.size ? s : null;
}
// Everything standing by the time the street is built is drawn in its shapes, except cars (they say so) and people, who have none
function settle() { for (const c of circles) { if (c.car) continue; c.geo = c.r > 0.5 || [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].some(([a, b]) => top(c.x + a * c.r, c.z + b * c.r, 60, 0.35) > 0.35); if (!c.geo) c.who = true; } for (const b of polys) b.geo = !b.edge; }

// ---------- Static batching, tiled so off-screen blocks get culled ----------
const TILE = 90;
const tiles = new Map();
function put(g, x, glow = false) {
  if (mute) return;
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
const lane = (x, z, r) => !!coast.streetAt(x, z, r); // a side street comes through here, so nothing gets planted on it
const clearOf = (f, r) => (x, z, ...o) => { const m = mute; mute ||= lane(x, z, r); f(x, z, ...o); mute = m; };
export const palm = clearOf(palm0, 0.8), tree = clearOf(tree0, 0.9), bush = clearOf(bush0, 0.6);
function palm0(x, z, h = 11, wrap = false) {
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
    g.userData.soft = true; put(xf(paint(g, pick(['#6f9a4c', '#5d8a44', '#84a957']), 0.12), x + lean, h, z + lz, a), x);
  }
  addCircle(x, z, 0.4);
}
function tree0(x, z, s = 1, color) {
  put(xf(loft([{ y: 0, x: 0.3, z: 0.3 }, { y: 2.4, x: 0.18, z: 0.18, ox: 0.15 }], C.trunk, OCT, 0.1), x, 0, z, rr(0, 6), 0, 0, s), x);
  const c = color || pick(C.green);
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28 + rnd(), r = i ? 0.95 : 0; put(xf(blob(rr(1.1, 1.6), c, 0.16), x + Math.cos(a) * r * s, (3.3 + rr(-0.3, 0.7)) * s, z + Math.sin(a) * r * s, rnd() * 6, 0, 0, s), x); }
  addCircle(x, z, 0.4 * s);
}
function bush0(x, z, s = 1, color) { put(xf(blob(0.7, color || pick(C.green), 0.2), x, 0.4 * s, z, rnd() * 6, 0, 0, [s, s * 0.8, s]), x); }
function lamp(x, z, ang) {
  if (lane(x, z, 0.4)) return;
  put(xf(cyl(0.07, 0.13, 4.4, 6, '#29494a'), x, 2.2, z), x);
  put(xf(cyl(0.22, 0.26, 0.5, 6, '#29494a'), x, 0.25, z), x);
  put(xf(box(0.9, 0.07, 0.07, '#29494a'), x + Math.cos(ang) * 0.4, 4.4, z - Math.sin(ang) * 0.4, ang), x);
  put(xf(cone(0.34, 0.4, 6, '#29494a'), x + Math.cos(ang) * 0.85, 4.35, z - Math.sin(ang) * 0.85), x);
  put(xf(ico(0.15, 0, '#ffe2a0'), x + Math.cos(ang) * 0.85, 4.12, z - Math.sin(ang) * 0.85), x, true);
  addCircle(x, z, 0.16);
}
function umbrella(x, z, c) {
  shades.push({ x, z, r: 1.45, y: 2.27 });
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

export const hitsBuilding = (x, z) => !coast.inTown(x, z) ? coast.blocked(x, z) : polys.some((b) => !b.low && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && inside(b.pts, x, z));
const inside = (pts, x, z) => { let r = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, az] = pts[j], [cx, cz] = pts[i]; if ((az > z) !== (cz > z) && x < (cx - ax) * (z - az) / (cz - az) + ax) r = !r; } return r; };

export function createStreet(scene) {
  srand(11);
  const road = new Path(data.road, 5), circle = new Path(data.circle, 4);
  const S = road.length; { const q = road.at(DIG.s); DIG.uniforms.uC.value.set(q.x, q.z); DIG.uniforms.uT.value.set(q.tx, q.tz).normalize(); }
  const near = (x) => { let s = 0; for (let i = 0; i < road.p.length; i++) if (Math.abs(road.p[i].x - x) < Math.abs(road.p[Math.round(s / road.step)].x - x)) s = i * road.step; return s; };

  MEDIAN.s = near(MEDIAN.x);

  // Ground
  const gnd = new THREE.BufferGeometry(); gnd.setAttribute('position', new THREE.Float32BufferAttribute(coast.townGround(), 3)); gnd.computeVertexNormals();
  const ground = mesh(paint(gnd, '#b7b183', 0.05), WALK_MAT, false, true); scene.add(ground);

  // Where the curbs run, and the driveways that cut through them
  const ds = (x) => road.project(x, 8).s, cs = (z) => circle.project(-58.5, z).s, drive = (l) => l.map(([a, b]) => ({ P: road, e: 1, s0: ds(b), s1: ds(a) })), gs = [cs(GARAGE.z0), cs(GARAGE.z1)].sort((a, b) => a - b); mapCurbs(road, circle, [8.8, 5.2], [...drive([PUMP.in, PUMP.out, ...MOUTHS]), { P: circle, e: Math.sign(circle.project(-66, 67).d), s0: gs[0], s1: gs[1] }]);
  const walk = [], flat = [];
  walk.push(road.ribbon(9, 13.2, 0.0, C.walk, 0.045, EAST), road.ribbon(-13.2, -9, 0.0, C.walk, 0.045, EAST));
  walk.push(road.ribbon(13.2, 21, -0.012, '#c9b998', 0.05, EAST), road.ribbon(-21, -13.2, -0.012, '#c9b998', 0.05, EAST));
  for (const q of [8.75, -9.05]) { const l = road.ribbon(q, q + 0.3, 0.035, '#efe5d2', 0.05, EAST), P = l.attributes.position.array, i = P.findIndex((v, j) => j % 18 === 0 && road.project(v, P[j + 2]).s > 46.5); for (const k of ['position', 'normal', 'color']) l.setAttribute(k, new THREE.BufferAttribute(l.attributes[k].array.slice(0, i), 3)); flat.push(l); } // past here the curb stands up (curb.js)
  walk.push(circle.ribbon(5.2, 7.4, 0.01, C.walk, 0.045), circle.ribbon(-7.4, -5.2, 0.01, C.walk, 0.045));
  flat.push(road.ribbon(-8.8, 8.8, 0.045, C.asphalt, 0.045, EAST));
  flat.push(circle.ribbon(-5.2, 5.2, 0.05, '#62646d', 0.045, 0, circle.length - 8));
  flat.push(road.ribbon(3.95, 4.1, 0.07, '#f3efe4', 0, EAST), road.ribbon(-4.1, -3.95, 0.07, '#f3efe4', 0, EAST));
  // Dashed center line, angled parking stripes, crosswalks
  for (let s = 4; s < S; s += 7) { if (s < EAST + 3 || Math.abs(s - MEDIAN.s) < MEDIAN.half + 2) continue; const q = road.at(s); flat.push(xf(box(3, 0.02, 0.18, '#e9bf4a', 0), q.x, 0.07, q.z, Math.atan2(-q.tz, q.tx))); }
  const WALKS = [-52, 8, -160, -390, -560], zebra = WALKS.map(near), valet = (x) => (x > -20.6 && x < 4.2) || (x > 17 && x < 25);
  for (let s = 49.2; s < S - 20; s += 3.6) for (const d of [6.4, -6.4]) { const q = road.at(s, d), line = xf(box(5.2, 0.02, 0.1, '#e9e5da', 0), q.x, 0.068, q.z, Math.atan2(-q.tz, q.tx) - 1.05); if (zebra.some((z) => Math.abs(z - s) < 2.9) || (d > 0 && (driveway(q.x, 1.6) || mouth(q.x, 0.8) || valet(q.x) || Math.abs(circle.project(q.x, q.z).d) < 5.6))) continue; flat.push(line); }
  for (const cx of WALKS) { const s = near(cx); for (let k = -7.5; k <= 7.5; k += 1.5) { const q = road.at(s, k); flat.push(xf(box(3.2, 0.02, 0.7, '#f3efe4', 0), q.x, 0.075, q.z, Math.atan2(-q.tz, q.tx))); } }
  { const s = circle.length - 16; for (let k = -4.2; k <= 4.2; k += 1.4) { const q = circle.at(s, k); flat.push(xf(box(3, 0.02, 0.65, '#f3efe4', 0), q.x, 0.075, q.z, Math.atan2(-q.tz, q.tx))); } }
  scene.add(mesh(flat.map(lowerAll), ROAD_MAT, false, true), mesh(walk, WALK_MAT, false, true));
  { const d0 = dice(), c = '#e9dfcc', s = [paint(curbstones(road, 8.8, 47, S - 2, (x, z) => Math.abs(circle.project(x, z).d) - 5.2), c, 0.05), paint(curbstones(circle, 5.2, 0, circle.length, (x, z) => Math.abs(road.project(x, z).d) - 8.8), c, 0.05)], a = paint(aprons(), '#cfc4b0', 0.04); srand(d0); scene.add(mesh(s, CURB_MAT, false, true), mesh(a, MAT, false, true)); }

  // ----- Buildings from map footprints -----
  const allEdges = [];
  const skip = (b) => replaced(b) || (b.a === '1277') || (b.a === '1266') || (b.p.some((p) => p[0] > -112 && p[0] < -66 && p[1] > 22 && p[1] < 74 && b.a !== '1253'));
  for (const b of data.buildings) {
    if (skip(b)) continue;
    // Footprints that spill over the road get left out.
    if (b.p.some((p) => Math.abs(road.project(p[0], p[1]).d) < 11.5 && road.project(p[0], p[1]).s > 2 && road.project(p[0], p[1]).s < S - 2)) { if (b.r < 11.5) continue; }
    const inn = b.a === '1295';
    const h = inn ? 10.2 : b.l ? 3 * +b.l + 1 : b.area > 900 ? pick([4.4, 7]) : b.area > 220 ? pick([4, 4.4, 6.8]) : rr(3.4, 4.2);
    mute = inn || b.a === '1298' || isLocal(b) || redrawn(b) || [...POINT_CORNERS, MAD_CORNER].some(([x, z]) => b.p[0][0] === x && b.p[0][1] === z); // rebuilt by hand in roundabout.js, local.js and village.js
    const es = building(b.p, { h, path: road, wall: inn ? '#fdfaf3' : undefined, hip: b.p.length <= 6 && b.area < 700 && rnd() < 0.65 ? rr(1.2, 2) : 0 });
    if (mute) { mute = false; continue; }
    es.forEach((e) => allEdges.push(e));
  }

  // ----- Lucky's and the Honor Bar, built from photos -----
  const kit = { scene, road, put, panel, building, lid, addPoly, addCircle, removeCircle, keepCircle, palm, tree, bush, umbrella, allEdges, shades };
  const { neon } = buildLuckys(kit), honor = buildHonor(kit), honorDoor = honor.honorDoor, arroyos = buildArroyos(kit);

  // ----- The alley, Honor Market, 1284 and the Baja Vault -----
  const plaza = buildPlaza({ ...kit, lamp }, honor);

  // ----- Tre Lune, Homer, Montesano Market & Deli, Portico Gallery -----
  const stores = buildStorefronts(kit), local = buildLocal(kit);

  // ----- Shop signs on their real walls -----
  const hero = ["Lucky's", 'The Honor Bar', 'Honor Market', 'Los Arroyos', 'Caldwell Snyder', 'Belrose Estate Jewelers', 'Montecito Inn', 'Coast & Olive', 'Lion\'s Tale', 'Sushi by Scratch Restaurants', 'Cottage Urgent Care', ...STORES];
  const signs = [], usedAt = [];
  for (const [name, x, z, no] of data.shops) {
    if (hero.includes(name) || Math.abs(road.project(x, z).d) > 48) continue;
    if (LOCAL_SHOPS.includes(name) || VILLAGE_SHOPS.includes(name) || POINT_SHOPS.includes(name)) { rnd(); rnd(); rnd(); continue; } // drawn in local.js and village.js; the dice roll on as if they were here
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

  // ----- Corner street signs and the wooden median sign -----
  const posts = buildSigns({ ...kit, near });

  // ----- Street furniture -----
  const clear = (x, z, r = 1.5) => !posts.some((p) => Math.hypot(p[0] - x, p[1] - z) < 4.5) && !(x > -72 && x < -18 && z < 0 && z > -20) && !data.buildings.some((b) => inside(b.p, x, z)) && !stores.foot.some((p) => inside(p, x, z)) && !(x > -30 && x < 12 && z > 5 && z < 20) && Math.hypot(x - honorDoor.x, z - honorDoor.z) > 5 && !(x > -106 && x < -56 && z > 20 && z < 76);
  const freeway = new Path(FREEWAY, 8), apart = (x, z) => x > 44 || Math.abs(freeway.project(x, z).d) < 22; // the roundabout plants its own
  for (let s = 30, i = 0; s < S - 20; s += 17, i++) for (const d of [9.7, -9.7]) {
    const q = road.at(s + (d > 0 ? 0 : 8), d); if (!clear(q.x, q.z)) continue;
    const cp = circle.project(q.x, q.z); if (Math.abs(cp.d) < 7.5 && cp.s > 0 && cp.s < circle.length) continue;
    const r = rnd(), ang = Math.atan2(-q.tz, q.tx) + (d > 0 ? 1 : -1) * Math.PI / 2; mute = apart(q.x, q.z) || (i % 3 && inTheWay(q.x, q.z)) || (d > 0 && (driveway(q.x, 1.2) || mouth(q.x, 2.4)));
    if (i % 3 === 0) lamp(q.x, q.z, d > 0 ? ang : ang); else if (r < 0.35) palm(q.x, q.z, rr(9, 14)); else if (r < 0.8) tree(q.x, q.z, rr(0.9, 1.3)); else { put(xf(cyl(0.16, 0.2, 0.7, 6, '#e0b23c'), q.x, 0.35, q.z), q.x); put(xf(ico(0.18, 0, '#e0b23c'), q.x, 0.75, q.z), q.x); addCircle(q.x, q.z, 0.22); }
    mute = false;
  }
  for (let i = 0; i < 230; i++) {
    const s = rr(0, S), sd = pick([-1, 1]), q = road.at(s, sd * rr(24, 90));
    if (!clear(q.x, q.z)) continue; const cp = circle.project(q.x, q.z); if (Math.abs(cp.d) < 10) continue; if (Math.abs(road.project(q.x, q.z).d) < 20) continue;
    mute = apart(q.x, q.z) || local.over(q.x, q.z) || onLot(q.x, q.z) || onCarpark(q.x, q.z); rnd() < 0.2 ? palm(q.x, q.z, rr(8, 15)) : tree(q.x, q.z, rr(1.2, 2.4)); mute = false;
  }
  for (let s = 0; s < circle.length - 20; s += 13) { const q = circle.at(s, pick([-9, 9])); if (clear(q.x, q.z) && Math.abs(road.project(q.x, q.z).d) > 16) tree(q.x, q.z, rr(1, 1.7)); }

  // ----- The Olive Mill roundabout, the Montecito Inn and the 101 -----
  const east = buildRoundabout({ ...kit, Path, laneD });

  // ----- The storefronts from Lucky's to Portico Gallery, and Faherty -----
  const village = buildVillage({ ...kit, lamp }), point = buildPoint({ ...kit, lamp }), maddogs = buildMadDogs({ ...kit, lamp }), carpark = buildCarpark({ ...kit, lamp });

  for (const [k, l] of tiles) { l.forEach(lower); const m = mesh(l, k.endsWith('g') ? MAT_GLOW : MAT, !k.endsWith('g'), !k.endsWith('g')); solid(l, m.geometry); scene.add(m); }
  tiles.clear(); settle();

  // ----- Santa Ynez Mountains to the north, sun low in the west -----
  const ridge = (z, h, c, n, amp) => {
    const v = [], X0 = -7600, X1 = 5200, st = (X1 - X0) / n; const hs2 = Array.from({ length: n + 1 }, (_, i) => h + Math.sin(i * 0.9) * amp * 0.5 + rr(-amp, amp)); const m = hs2.map((q) => q * rr(0.35, 0.55));
    for (let i = 0; i < n; i++) { const a = X0 + i * st, b = a + st; const P = [a, hs2[i], z], Q = [b, hs2[i + 1], z], M = [a + st * 0.5, m[i], z + 230], A = [a, -5, z + 420], B = [b, -5, z + 420]; v.push(...P, ...M, ...Q, ...P, ...A, ...M, ...M, ...B, ...Q, ...A, ...B, ...M); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const mm = mesh(paint(g, c, 0.09), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false, side: THREE.DoubleSide }), false, false); scene.add(mm);
  };
  ridge(-2500, 700, '#a98bab', 44, 150); ridge(-1900, 420, '#8d7f8b', 56, 100); ridge(-1500, 180, '#8b9068', 72, 52);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1600, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {},
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; void main(){ vec3 n=normalize(d); float h=clamp(n.y,0.,1.); vec3 s=normalize(vec3(-.93,.16,-.3)); float g=max(dot(n,s),0.);
      vec3 c=mix(vec3(1.,.72,.47),vec3(.98,.62,.55),smoothstep(0.,.13,h)); c=mix(c,vec3(.55,.60,.80),smoothstep(.1,.42,h)); c=mix(c,vec3(.25,.42,.70),smoothstep(.4,1.,h));
      c+=vec3(1.,.55,.2)*pow(g,14.)*.45; c=mix(c,vec3(1.,.95,.78),smoothstep(.9972,.9980,g)); gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
    }`.replace('#include', '\n#include').replace('<colorspace_fragment>', '<colorspace_fragment>\n') }));
  sky.renderOrder = -10; scene.add(sky);
  const clouds = []; for (let i = 0; i < 22; i++) { const a = rr(0, 6.28), r = rr(500, 900), x = Math.cos(a) * r - 480, z = Math.sin(a) * r, y = rr(120, 260); for (let k = 0; k < 3; k++) clouds.push(xf(blob(rr(20, 36), '#ffd9c4', 0.15), x + k * 34, y + rr(-6, 6), z, 0, 0, 0, [1.3, 0.35, 0.8])); }
  const cloud = mesh(clouds, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false, emissive: '#5a3a44' }), false, false); scene.add(cloud);

  for (const o of scene.children) o.userData.still = true; // none of this ever moves, so curb.js can leave it be
  return {
    road, circle, near, signs, sky, cloud, arroyos, local, gate: plaza.gate, vaultDoor: plaza.vaultDoor, neon, plaza, stores, village, point, maddogs, carpark, ceil: (x, z) => plaza.ceil(x, z) || stores.ceil(x, z),
    places: {
      luckysDoor: V(-8.2, 21), luckysOut: V(-8.2, 13), playerStart: V(5.2, 10.6),
honorDoor, honorSteps: honor.honorSteps, honorOut: honor.honorOut, ...arroyos.places,
      ...plaza.places, ...village.places,
    },
    honor, east, groundY: (x, z, y) => coast.groundY(x, z, y) + (coast.inTown(x, z) ? honor.groundY(x, z) + plaza.groundY(x, z) + local.groundY(x, z) : 0),
  };
}
