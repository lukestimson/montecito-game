// Corner street signs in the Coast Village lettering, and the carved wooden sign on the median.
import * as THREE from 'three';
import { box, cyl, cone, blob, ico, loft, paint, xf, rr, pick, clamp, smooth, OCT } from './geo.js';
import wood from './data/woodsign.json';

const FONT = '"Coast Village Sign", "Barlow Condensed", sans-serif', BG = '#6d5f2c';
export const MEDIAN = { x: -37, s: 0, half: 6.2, w: 1.4 };
// Cars drift out around the island
export const laneD = (s, d = 2.1) => { const k = Math.abs(s - MEDIAN.s); return k > 19 ? d : Math.max(d, d + (3.2 - d) * (1 - smooth((k - 7.5) / 11.5))); };

function plate(name, suffix, block, arrow) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.height = 200; x.font = `150px ${FONT}`; const w = x.measureText(name).width; x.font = `62px ${FONT}`; const e = Math.max(x.measureText(suffix || '').width, x.measureText(block || '').width), aw = arrow ? 130 : 0; c.width = Math.ceil(w + e + aw + 116);
  x.fillStyle = arrow ? '#5b3a22' : BG; x.fillRect(0, 0, c.width, 200); x.strokeStyle = '#f7f3e6'; x.lineWidth = 9; x.beginPath(); x.roundRect(12, 12, c.width - 24, 176, 22); x.stroke(); x.fillStyle = '#fbf8ee'; x.textBaseline = 'alphabetic'; x.font = `150px ${FONT}`; x.fillText(name, 44 + aw, 154); x.font = `62px ${FONT}`; if (suffix) x.fillText(suffix, 62 + aw + w, 152); if (block) x.fillText(block, 62 + aw + w, 84);
  if (arrow) { x.lineWidth = 17; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#fbf8ee'; x.beginPath(); x.moveTo(140, 146); x.lineTo(58, 60); x.moveTo(58, 112); x.lineTo(58, 60); x.lineTo(110, 60); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { m: new THREE.MeshBasicMaterial({ map: t }), r: c.width / 200 };
}

export function buildSigns(k) {
  const { scene, road, put, addCircle, addPoly, near } = k, H = 0.5, spots = [];
  const blade = (p, x, y, z, ry, off = 0) => { const w = H * p.r, cx = x + Math.cos(ry) * off, cz = z - Math.sin(ry) * off; put(xf(box(w + 0.03, H + 0.03, 0.045, '#d9d5c6'), cx, y, cz, ry), x); for (const s of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), p.m); m.position.set(cx + Math.sin(ry + s) * 0.026, y, cz + Math.cos(ry + s) * 0.026); m.rotation.y = ry + s; scene.add(m); } };
  // A post with one blade along each street. Blades run parallel to the street they name.
  const corner = (x, z, tx, tz, main, cross) => { spots.push([x, z]); put(xf(cyl(0.05, 0.06, 3.02, 7, '#8f9498'), x, 1.51, z), x); put(xf(box(0.07, 0.07, 0.07, '#8f9498'), x, 3.57, z), x); put(xf(ico(0.07, 0, '#8f9498'), x, 4.14, z), x); addCircle(x, z, 0.18); const a = Math.atan2(-tz, tx); blade(plate(...main), x, 3.29, z, a); blade(plate(...cross), x, 3.84, z, a + Math.PI / 2); };
  const at = (s, d) => road.at(s, d), put2 = (s, d, main, cross) => { const q = at(s, d); corner(q.x, q.z, q.tx, q.tz, main, cross); };
  const CV = (n) => ['COAST VILLAGE', 'RD', n], S = road.length, sx = (x) => near(x);
  corner(81.6, 11.2, 1, 0.08, CV('1295'), ['OLIVE MILL', 'RD', '100']); corner(79.4, -17.2, 1, -0.08, CV('1298'), ['OLIVE MILL', 'RD', '100']);
  put2(sx(-49.4), 10.3, CV('1260'), ['COAST VILLAGE', 'CIR', '1280']); put2(sx(-67.6), 9.9, CV('1255'), ['COAST VILLAGE', 'CIR', '1284']);
  put2(sx(-343.5), -10.2, CV('1187'), ['MIDDLE', 'RD', '100']); put2(sx(-355.5), 10.2, CV('1150'), ['MIDDLE', 'RD', '100']);
  put2(sx(-631), 10.2, CV('1070'), ['BUTTERFLY', 'LN', '100']); put2(sx(-644.5), 10.2, CV('1046'), ['COAST VILLAGE', 'CIR', '1100']);
  put2(S - 6, -10.2, CV('1000'), ['HOT SPRINGS', 'RD', '200']); put2(S - 5, 10.2, CV('1001'), ['HOT SPRINGS', 'RD', '200']);
  { const q = at(12, 10.6), w = plate('COAST VILLAGE', 'RD', '', true); spots.push([q.x, q.z]); put(xf(cyl(0.05, 0.05, 2, 6, '#6d4a36'), q.x, 1, q.z), q.x); addCircle(q.x, q.z, 0.18); blade(w, q.x, 2.25, q.z, Math.atan2(-q.tz, q.tx) + Math.PI / 2); }

  // ----- The median and its carved sign -----
  const M = MEDIAN, L = M.half, W = M.w, c = at(M.s, 0), ry = Math.atan2(-c.tz, c.tx), P = (g, glow) => put(xf(g, c.x, 0, c.z, ry), c.x, glow); // local x = west along the road, z = north or south across it
  const ring = (g) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a); return [Math.sign(cs) * Math.abs(cs) ** 0.75 * (L + g), Math.sign(sn) * Math.abs(sn) ** 0.7 * (W + g)]; }), slab = (pts, h, col, y = 0, v = 0.03) => P(xf(paint(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], -p[1]))), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), col, v), 0, y, 0));
  slab(ring(0.34), 0.075, '#e9bf4a', 0, 0); slab(ring(0.14), 0.24, '#d3cdbf'); slab(ring(-0.08), 0.29, '#8a6a4c', 0, 0.08);
  const R = ring(0.14).map(([x, z]) => [c.x + x * Math.cos(ry) + z * Math.sin(ry), c.z - x * Math.sin(ry) + z * Math.cos(ry)]); addPoly(R, true);
  // The board stands on a diagonal so it reads from the Lucky's sidewalk as you walk up
  const yaw = -2.32, bw = 4.1, bh = 1.62, by = 0.75, B = (g, glow) => P(xf(g, 0.5, 0, 0, yaw), glow);
  for (let i = 0; i < 6; i++) { const y = by + (i + 0.5) * bh / 6; B(xf(box(bw - (i === 5 ? 0.25 : 0), bh / 6 - 0.02, 0.16, pick(['#a3927c', '#978670', '#ab9a84', '#9c8b76']), 0.06), rr(-0.02, 0.02), y, 0)); } B(xf(box(bw + 0.06, 0.02, 0.1, '#5d5041'), 0, by + bh / 2, 0)); for (const s of [1, -1]) { B(xf(box(0.3, 0.09, 0.2, '#8f7f6a'), s * 0.2, by + bh + 0.03, 0)); B(xf(cyl(0.11, 0.13, by + bh + 0.1, 7, '#7d6d59', 0.08), s * (bw / 2 - 0.1), (by + bh + 0.1) / 2, 0)); B(xf(box(bw * 0.51, 0.13, 0.22, '#8a7964', 0.06), s * bw * 0.245, by + bh + 0.06, 0, 0, 0, -s * 0.045)); }
  const cv = document.createElement('canvas'), sc = 1800 / wood.w; cv.width = 1824; cv.height = Math.ceil(wood.h * sc) + 24; const x = cv.getContext('2d'); x.translate(12, 12); x.scale(sc, sc); x.beginPath(); for (const p of wood.p) { x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); } x.fillStyle = '#fbf8ef'; x.fill('evenodd'); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true }), tw = bw - 0.45, th = tw * cv.height / cv.width;
  for (const s of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), mat), g = new THREE.Group(), g2 = new THREE.Group(); m.position.set(Math.sin(s) * 0.09, by + bh / 2 + 0.02, Math.cos(s) * 0.09); m.rotation.y = s; g2.position.x = 0.5; g2.rotation.y = yaw; g2.add(m); g.add(g2); g.position.set(c.x, 0, c.z); g.rotation.y = ry; scene.add(g); }
  // Low red-brown hedge in front, blue agave behind, two white-barked eucalyptus
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) B(xf(blob(rr(0.24, 0.32), pick(['#8f3f34', '#a24a3a', '#7a3a34', '#5f7a48']), 0.22), -bw / 2 + 0.25 + i * (bw - 0.5) / 8, 0.48, s * 0.36)); const agave = (ax, az, s) => { for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; P(xf(cone(0.1 * s, 0.95 * s, 4, pick(['#7ba08f', '#8fb3a0', '#6d9480'])), ax + Math.cos(a) * 0.24 * s, 0.3 + 0.36 * s, az + Math.sin(a) * 0.24 * s, -a, 0, -0.7)); } }; agave(-3.4, 0.1, 1); agave(3, 0.3, 1); agave(-4.7, -0.1, 0.75); agave(5.3, 0.1, 0.6);
  for (const [ax, az, h, l] of [[4.4, 0.1, 8.4, 0.05], [-2.6, -0.4, 7.2, -0.06]]) { P(xf(loft([{ y: 0.2, x: 0.2, z: 0.2 }, { y: h * 0.45, x: 0.14, z: 0.14, ox: l * 6 }, { y: h, x: 0.07, z: 0.07, ox: l * 3 }], '#e6e0d2', OCT, 0.1), ax, 0, az)); for (let i = 0; i < 5; i++) P(xf(box(0.22, 0.3, 0.05, '#b9a58a'), ax + l * i, 0.8 + i * 0.8, az + 0.15)); for (let i = 0; i < 8; i++) { const a = i * 0.8; P(xf(blob(rr(0.75, 1.15), pick(['#7f9a6a', '#8fa878', '#6d8a5c']), 0.24), ax + l * 4 + Math.cos(a) * (i ? 1.1 : 0), h + rr(-0.7, 0.8), az + Math.sin(a) * 1.1)); } }
  return spots;
}
