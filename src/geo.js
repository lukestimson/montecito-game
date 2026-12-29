// Faceted geometry helpers. Everything is non-indexed, vertex-colored, flat shaded.
import * as THREE from 'three';

let seed = 7;
export function srand(s) { seed = s >>> 0; }
export const dice = () => seed; // so a late addition can roll its own dice and hand these back untouched
export function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
export const rr = (a, b) => a + (b - a) * rnd();
export const pick = (a) => a[Math.floor(rnd() * a.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

const _c = new THREE.Color();
// Paint every triangle one color with slight per-facet variation (hand-painted low-poly look).
export function paint(geo, color, vary = 0.05) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  _c.set(color);
  for (let i = 0; i < n; i += 3) {
    const k = 1 + (rnd() - 0.5) * 2 * vary;
    for (let j = 0; j < 3; j++) { col[(i + j) * 3] = _c.r * k; col[(i + j) * 3 + 1] = _c.g * k; col[(i + j) * 3 + 2] = _c.b * k; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}

export function xf(g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
    Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
  g.applyMatrix4(m);
  return g;
}

// Names a piece of a car, so wheelman.js can find it again once they're all merged
export const tag = (g, part, o) => { g.userData = { part, ...o }; return g; };
export const box = (w, h, d, color, vary) => paint(new THREE.BoxGeometry(w, h, d), color, vary);
export const cyl = (r1, r2, h, n, color, vary) => paint(new THREE.CylinderGeometry(r1, r2, h, n), color, vary);
export const cone = (r, h, n, color, vary) => paint(new THREE.ConeGeometry(r, h, n), color, vary);
export const ico = (r, d, color, vary) => paint(new THREE.IcosahedronGeometry(r, d), color, vary);

// Jittered blob (foliage, rocks, hair puffs)
export function blob(r, color, jitter = 0.18, detail = 1, vary = 0.08) {
  const g = new THREE.IcosahedronGeometry(r, detail);
  const p = g.attributes.position; const seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!seen.has(k)) seen.set(k, 1 + (rnd() - 0.5) * 2 * jitter);
    const s = seen.get(k);
    p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s);
  }
  g.userData.soft = true; return paint(g, color, vary);
}

export const HEX = [[-0.55, 1], [0.55, 1], [1, 0.15], [0.72, -0.9], [-0.72, -0.9], [-1, 0.15]];
export const OCT = [[-0.62, 1], [0.62, 1], [1, 0.4], [0.95, -0.45], [0.5, -1], [-0.5, -1], [-0.95, -0.45], [-1, 0.4]];
export const RECT = [[-1, 1], [1, 1], [1, -1], [-1, -1]];

// Loft a closed solid through rings [{y, x(width half), z(depth half), ox, oz}] using a cross-section.
export function loft(rings, color, section = OCT, vary = 0.05) {
  const v = []; const n = section.length;
  const pt = (r, i) => { const s = section[i % n]; return [s[0] * r.x + (r.ox || 0), r.y, s[1] * r.z + (r.oz || 0)]; };
  for (let k = 0; k < rings.length - 1; k++) {
    const a = rings[k], b = rings[k + 1];
    for (let i = 0; i < n; i++) {
      const p = pt(a, i), q = pt(a, i + 1), r = pt(b, i + 1), s = pt(b, i);
      v.push(...p, ...q, ...r, ...p, ...r, ...s);
    }
  }
  const cap = (r, up) => {
    const c = [r.ox || 0, r.y, r.oz || 0];
    for (let i = 0; i < n; i++) { const p = pt(r, i), q = pt(r, i + 1); up ? v.push(...c, ...p, ...q) : v.push(...c, ...q, ...p); }
  };
  cap(rings[0], false); cap(rings[rings.length - 1], true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  // Rings may be listed bottom-up or top-down; fix the winding so faces point outward.
  if (rings[0].y > rings[rings.length - 1].y) flip(g);
  return paint(g, color, vary);
}
export function flip(g) {
  const p = g.attributes.position.array;
  for (let i = 0; i < p.length; i += 9) for (let j = 0; j < 3; j++) { const t = p[i + 3 + j]; p[i + 3 + j] = p[i + 6 + j]; p[i + 6 + j] = t; }
  return g;
}

// Extrude an XY side profile along Z, with the top narrowed (car bodies, wedges).
export function profile(pts, halfW, color, taper = () => 1, vary = 0.04) {
  const shape = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(shape, { depth: 2, bevelEnabled: false, steps: 1 });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = (p.getZ(i) - 1) * halfW * taper(p.getX(i), p.getY(i)); p.setZ(i, z); }
  return paint(g, color, vary);
}

export function merge(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, o); nor.set(g.attributes.normal.array, o); col.set(g.attributes.color.array, o);
    o += g.attributes.position.count * 3; g.dispose();
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  m.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  m.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return m;
}

export const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, metalness: 0 });
export const MAT_SHINY = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.28, metalness: 0.25 });
export const MAT_GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });

export function mesh(list, mat = MAT, cast = true, receive = true) {
  const m = new THREE.Mesh(Array.isArray(list) ? merge(list) : list, mat);
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

// Text drawn to a canvas texture. Returns a plane mesh of the given height.
export function textPlane(text, h, o = {}) {
  const c = document.createElement('canvas'); const x = c.getContext('2d');
  const px = 96; const font = `${o.weight || 700} ${px}px ${o.font || 'Georgia, serif'}`;
  x.font = font; const pad = o.pad ?? 28;
  const lines = String(text).split('\n');
  const w = Math.ceil(Math.max(...lines.map((l) => x.measureText(l).width))) + pad * 2;
  c.width = Math.min(2048, w); c.height = Math.ceil(px * 1.25 * lines.length + pad);
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, c.width, c.height); }
  if (o.border) { x.strokeStyle = o.border; x.lineWidth = 8; x.strokeRect(8, 8, c.width - 16, c.height - 16); }
  if (o.glow) { x.shadowColor = o.glow; x.shadowBlur = 24; }
  x.fillStyle = o.color || '#fff';
  lines.forEach((l, i) => x.fillText(l, c.width / 2, pad / 2 + px * 1.25 * (i + 0.52), c.width - pad));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const Mat = o.lit ? THREE.MeshStandardMaterial : THREE.MeshBasicMaterial;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * c.width / c.height, h),
    new Mat({ map: t, transparent: !o.bg, side: o.double ? THREE.DoubleSide : THREE.FrontSide, toneMapped: !!o.lit }));
  m.userData.w = h * c.width / c.height;
  return m;
}
