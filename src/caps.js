// The Baja Montecito caps, modelled from the product photos. Every logo is a traced outline (data/baja.json), stitched onto the crown.
import * as THREE from 'three';
import A from './data/baja.json';
import { lerp } from './geo.js';

const TAU = Math.PI * 2, H = 0.192, small = Math.min(innerWidth, innerHeight) < 600, Q = small ? 0.5 : 1;
const LOOK = {
  wool: { crown: '#c0945f', bill: '#b88d58', button: '#c0945f', thread: '#e3bd7c', wool: true, strap: '#17171a', logo: ['peak', 0.186, 0.044, '#141416'], est: true },
  cowboy: { crown: '#e6decb', bill: '#213b5e', button: '#213b5e', thread: '#cdc3ab', strap: '#e6decb', logo: ['cowboy', 0.112, 0.036, '#223f6b'], script: '#28348c' },
  navy: { crown: '#1b3350', bill: '#1b3350', button: '#1b3350', thread: '#2f4d72', strap: '#1b3350', logo: ['peak', 0.186, 0.044, '#f4f2ea'] }, // the dog's
  birnam: { crown: '#f47a1f', bill: '#f47a1f', button: '#f47a1f', thread: '#ffb06a', strap: '#f47a1f', crest: '#fffaf2' }, // Ryan's
  shelton: { crown: '#1d3f56', bill: '#1d3f56', button: '#1d3f56', thread: '#35637f', strap: '#1d3f56', patch: true, script: '#f4efe6', shelton: '#f4efe6' },
};
export const isCap = (k) => Object.hasOwn(LOOK, k);
export const KINDS = Object.keys(LOOK).filter((k) => k !== 'navy' && k !== 'birnam'); // on the shelf in the Vault

// ---------- Shape. a: 0 is the front, +90° the wearer's left. v: 0 at the rim, 1 at the button ----------
function S(a, v) {
  const f = Math.max(0, Math.cos(a)), p = v * Math.PI / 2, r = Math.pow(Math.max(0, Math.cos(p)), lerp(0.9, 0.7, f)) * (1 + 0.016 * (Math.abs(Math.sin(3 * a)) - 0.6) * (1 - v * v));
  return new THREE.Vector3(Math.sin(a) * 0.172 * r, H * Math.pow(Math.sin(p), lerp(1.02, 0.96, f)), Math.cos(a) * 0.19 * r - 0.008 * v);
}
const E = 0.004, across = (a, v) => S(a + E, v).sub(S(a - E, v)), up = (a, v) => S(a, Math.min(0.995, v + E)).sub(S(a, Math.max(0, v - E)));
const normal = (a, v) => across(a, v).cross(up(a, v)).normalize(), girth = (a, v) => across(a, v).length() / (2 * E);
// How far up the crown you are after s metres of cloth
function climb(a, s) { let v = 0, d = 0, p = S(a, 0); while (d < s && v < 0.98) { v += 0.004; const q = S(a, v); d += q.distanceTo(p); p = q; } return v; }

function sheet(nu, nv, at, uv = (i, j) => [i, j]) {
  const p = [], t = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = at(i / nu, j / nv); p.push(q.x, q.y, q.z); t.push(...uv(i / nu, j / nv)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; ix.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

// ---------- Cloth ----------
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext('2d')]; };
const tex = (c, color = true) => { const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const trace = (x, paths, s = 1, ox = 0, oy = 0) => { x.beginPath(); for (const p of paths) { for (let i = 0; i < p.length; i += 2) x[i ? 'lineTo' : 'moveTo'](ox + p[i] * s, oy + p[i + 1] * s); x.closePath(); } };
export { A as ART };
const weave = {};
function cloth(wool) {
  if (weave[wool]) return weave[wool]; const [c, x] = canvas(128, 128); x.fillStyle = '#808080'; x.fillRect(0, 0, 128, 128);
  if (wool) for (let i = 0; i < 2600; i++) { const k = Math.random() * 255 | 0; x.strokeStyle = `rgba(${k},${k},${k},.35)`; x.beginPath(); const a = Math.random() * 6.3, u = Math.random() * 128, v = Math.random() * 128; x.moveTo(u, v); x.lineTo(u + Math.cos(a) * 5, v + Math.sin(a) * 5); x.stroke(); }
  else for (let i = -16; i < 32; i++) { x.strokeStyle = i % 2 ? '#c8c8c8' : '#4a4a4a'; x.lineWidth = 3; x.beginPath(); x.moveTo(i * 8, 0); x.lineTo(i * 8 + 64, 128); x.stroke(); }
  const t = tex(c, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; return weave[wool] = t;
}
function dye(x, w, h, o, color) {
  x.fillStyle = color; x.fillRect(0, 0, w, h);
  if (o.wool) for (let i = 0; i < 16000 * Q; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(92,60,24,.13)' : 'rgba(255,232,190,.16)'; x.fillRect(Math.random() * w, Math.random() * h, 3.5 * Q, 2 * Q); }
  else { x.strokeStyle = 'rgba(0,0,0,.05)'; x.lineWidth = 1.4 * Q; const d = 7 * Q; for (let i = -h; i < w; i += d) { x.beginPath(); x.moveTo(i, h); x.lineTo(i + h * 0.6, 0); x.stroke(); } }
}
const mat = (map, o, rx, ry, extra = {}) => { const b = cloth(!!o.wool).clone(); b.repeat.set(rx, ry); b.needsUpdate = true; return new THREE.MeshStandardMaterial({ map, bumpMap: b, bumpScale: o.wool ? 1.1 : 0.5, roughness: 0.95, side: THREE.DoubleSide, ...extra }); };

function crown(o) {
  const W = 2048 * Q, Hc = 720 * Q, [c, x] = canvas(W, Hc), X = (a) => (a / TAU + 0.5) * W, Y = (v) => (1 - v) * Hc, px = 2 * Q; dye(x, W, Hc, o, o.crown);
  const dash = (pts, col, w, d) => { x.strokeStyle = col; x.lineWidth = w; x.setLineDash(d || []); x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); x.stroke(); x.setLineDash([]); };
  // Six panels: a seam between each, a row of stitching either side
  for (let k = -3; k <= 3; k++) { const a = k * TAU / 6, off = (q) => Array.from({ length: 25 }, (_, i) => { const v = i / 24 * 0.985; return [a + q / Math.max(0.04, girth(a, v)), v]; }); dash(off(0), 'rgba(0,0,0,.42)', 1.6 * px); dash(off(0.0014), 'rgba(255,255,255,.12)', px); for (const s of [1, -1]) { dash(off(s * 0.0058), 'rgba(0,0,0,.28)', 1.2 * px, [7 * px, 3 * px]); dash(off(s * 0.0066), o.thread, 0.7 * px, [7 * px, 3 * px]); } }
  dash([[-Math.PI, 0.012], [Math.PI, 0.012]], 'rgba(0,0,0,.35)', 3 * px); dash([[-Math.PI, 0.045], [Math.PI, 0.045]], 'rgba(0,0,0,.22)', px, [7 * px, 3 * px]);
  for (let k = 0; k < 6; k++) { const a = (k + 0.5) * TAU / 6 - Math.PI, v = 0.64, rx = 0.0062 / girth(a, v) / TAU * W, ry = 0.0062 / 0.25 * Hc; for (const [s, col, w] of [[1.12, 'rgba(0,0,0,.25)', 3.4], [1, o.thread, 2.6]]) { x.strokeStyle = col; x.lineWidth = w * px; x.beginPath(); x.ellipse(X(a), Y(v), rx * s, ry * s, 0, 0, TAU); x.stroke(); } x.fillStyle = '#15110e'; x.beginPath(); x.ellipse(X(a), Y(v), rx * 0.55, ry * 0.55, 0, 0, TAU); x.fill(); }
  // The arch above the strap
  for (const u of [0, W]) { const rx = 0.5 / TAU * W, ry = 0.4 * Hc; x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = px * 1.3; x.setLineDash([7 * px, 3 * px]); x.beginPath(); x.ellipse(u, Hc, rx + 12 * px, ry + 12 * px, 0, 0, TAU); x.stroke(); x.setLineDash([]); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.ellipse(u, Hc, rx, ry, 0, 0, TAU); x.fill(); x.globalCompositeOperation = 'source-over'; }
  return [sheet(84, 22, (i, j) => S((i - 0.5) * TAU, j)), mat(tex(c), o, o.wool ? 7 : 26, o.wool ? 2.4 : 8, { alphaTest: 0.5 })];
}

const reach = (t) => 0.158 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.9)), 0.56);
function brim(t, k, under = 0) { const a = t * 1.1, b = S(a, 0), e = reach(t) * k, n = e / 0.158, xx = b.x + e * Math.sin(a) * 0.06; return new THREE.Vector3(xx, 0.006 - 0.02 * n - Math.pow(n, 0.8) * 1.95 * xx * xx - under, b.z - 0.004 + e); }
function bill(o) {
  const W = 1024 * Q, Hc = 512 * Q, [c, x] = canvas(W, Hc), T = (i) => i * 2 - 1; dye(x, W, Hc, o, o.bill);
  for (let r = 0; r < 7; r++) { const y = Hc * (0.06 + r * 0.095); x.lineWidth = 2.4 * Q; x.strokeStyle = 'rgba(0,0,0,.3)'; x.setLineDash([11 * Q, 5 * Q]); x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); x.lineWidth = 1.2 * Q; x.strokeStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.moveTo(0, y + 2 * Q); x.lineTo(W, y + 2 * Q); x.stroke(); }
  const plain = new THREE.MeshStandardMaterial({ color: o.bill, roughness: 1, side: THREE.DoubleSide });
  return [[sheet(48, 12, (i, j) => brim(T(i), j)), mat(tex(c), o, o.wool ? 3 : 12, o.wool ? 1.5 : 5)], [sheet(48, 6, (i, j) => brim(T(i), j, 0.0065)), plain], [sheet(48, 1, (i, j) => brim(T(i), 1, 0.0065 * (1 - j)).add(new THREE.Vector3(0, 0, 0.0008))), plain]];
}

// ---------- Embroidery ----------
// A patch of cloth that hugs the crown: w × h metres, centred a0 round and s0 up from the rim
function patch(m, w, h, a0, s0, { rot = 0, off = 0.0016 } = {}) {
  const c = Math.cos(rot), s = Math.sin(rot); return [sheet(30, 14, (i, j) => { const u = (i - 0.5) * w, y = (j - 0.5) * h, px = u * c - y * s, py = u * s + y * c, v = climb(a0, Math.max(0, s0 + py)), a = a0 + px / girth(a0, v); return S(a, v).addScaledVector(normal(a, v), off); }), m];
}
function stitched(w, h, draw, extra = {}) {
  const [c, x] = canvas(w, h), [b, y] = canvas(w, h); y.fillStyle = '#000'; y.fillRect(0, 0, w, h); draw(x, false); y.shadowColor = '#fff'; y.shadowBlur = 5 * Q; draw(y, true);
  return new THREE.MeshStandardMaterial({ map: tex(c), bumpMap: tex(b, false), bumpScale: 3, roughness: 0.62, transparent: true, alphaTest: 0.08, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, ...extra });
}
const satin = (x, w, h, col, tilt = 0.5, gap = 5) => { x.save(); x.clip('evenodd'); x.fillStyle = col; x.fillRect(0, 0, w, h); x.lineWidth = gap * 0.42 * Q; for (let i = -h, k = 0; i < w + h; i += gap * Q, k++) { x.strokeStyle = k % 2 ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.22)'; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h * tilt, h); x.stroke(); } x.restore(); };
function logo(name, width, col, tilt) {
  const L = A[name], pad = 0.05, w = 1024 * Q, s = w * (1 - pad * 2) / L.w, h = L.h * s + w * pad * 2;
  return [stitched(w, h, (x, bump) => { const o = w * pad; if (!bump) { x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 7 * Q; x.shadowOffsetY = 4 * Q; trace(x, L.p, s, o, o); x.fillStyle = col; x.fill('evenodd'); x.restore(); trace(x, L.p, s, o, o); satin(x, w, h, col, tilt); } else { trace(x, L.p, s, o, o); x.fillStyle = '#fff'; x.fill('evenodd'); } }), width / (1 - pad * 2), width / (1 - pad * 2) * h / w];
}
// Jeff Shelton's Passion Flower tile: a square patch with a thick stitched border
function tile() {
  const w = 1024 * Q, b = 0.075 * w, F = A.flower, s = (w - b * 2) / F.w;
  return stitched(w, w, (x, bump) => {
    if (bump) { x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, w, w); x.fillStyle = '#ddd'; x.fillRect(0, 0, w, b); x.fillRect(0, w - b, w, b); x.fillRect(0, 0, b, w); x.fillRect(w - b, 0, b, w); x.fillStyle = '#fff'; for (const [, p] of F.layers) { trace(x, p, s, b, b); x.fill('evenodd'); } return; }
    x.beginPath(); x.roundRect(0, 0, w, w, 0.035 * w); satin(x, w, w, '#1c4c60', 0, 7); x.save(); x.beginPath(); x.rect(b, b, w - b * 2, w - b * 2); satin(x, w, w, '#efe8e0', 0.9, 6); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 5 * Q; x.strokeRect(b, b, w - b * 2, w - b * 2); x.restore();
    F.layers.forEach(([col, p], i) => { trace(x, p, s, b, b); satin(x, w, w, col, [0.35, -0.5, 0.8, 0.2, 0.6][i], 6); });
  }, { depthWrite: true, bumpScale: 2.2 });
}

// Birnam Wood: three trees on a hill in a shield, the name underneath
function crest(col) {
  const w = 720 * Q, h = 760 * Q; return stitched(w, h, (x, bump) => {
    x.save(); x.scale(w / 144, h / 152); x.strokeStyle = x.fillStyle = bump ? '#fff' : col; x.lineCap = x.lineJoin = 'round'; if (!bump) { x.shadowColor = 'rgba(90,30,0,.5)'; x.shadowBlur = 4 * Q; x.shadowOffsetY = 2 * Q; } const P = (d, lw) => { x.lineWidth = lw; x.stroke(new Path2D(d)); };
    P('M24 4H120C115 10 112 17 112 26V74C112 92 92 92 72 106C52 92 32 92 32 74V26C32 17 29 10 24 4Z', 3.6); P('M31 21q6.800 8 13.700 0q6.800 8 13.700 0q6.800 8 13.600 0q6.800 8 13.700 0q6.800 8 13.700 0q6.800 8 13.600 0', 2.8);
    const tree = (cx, top, bot, r) => { const m = (top + bot) / 2, H = bot - top; P(`M${cx} ${top}C${cx + r * 1.35} ${top + H * 0.28} ${cx + r * 1.2} ${bot - 2} ${cx} ${bot}C${cx - r * 1.2} ${bot - 2} ${cx - r * 1.35} ${top + H * 0.28} ${cx} ${top}Z`, 3); P(`M${cx} ${top + H * 0.22}V${bot + 9}`, 3); for (const k of [0.36, 0.58, 0.8]) P(`M${cx - r * 0.62} ${top + H * (k - 0.13)}L${cx} ${top + H * k}L${cx + r * 0.62} ${top + H * (k - 0.13)}`, 2.3); }; tree(50, 40, 73, 11); tree(94, 40, 73, 11); tree(72, 31, 72, 13);
    P('M34 85C50 77 62 79 76 85S100 88 110 80M44 93C58 85 80 90 98 91', 2.6); x.textAlign = 'center'; x.font = '600 21px Georgia, serif'; x.fillText('BIRNAM WOOD', 72, 129, 140); x.font = '500 12px Georgia, serif'; x.letterSpacing = '3px'; x.fillText('MONTECITO', 73.500, 146, 100); x.restore();
  }, { bumpScale: 2.4 });
}

const cache = {};
function parts(kind) {
  if (cache[kind]) return cache[kind]; const o = LOOK[kind], l = [crown(o), ...bill(o)], std = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide, ...more });
  const knob = new THREE.SphereGeometry(0.0135, 14, 8); knob.scale(1, 0.62, 1); knob.translate(0, H + 0.002, -0.008); l.push([knob, std(o.button)]);
  // Strap, engraved clasp and wire loop
  const at = (a, y, d) => { const v = y / 0.34, n = normal(a, v); return S(a, v).addScaledVector(n, d); }; l.push([sheet(24, 1, (i, j) => at(Math.PI + (i - 0.5) * 1.12, 0.004 + j * 0.027, -0.002)), std(o.strap, o.wool ? { roughness: 0.38 } : {})]);
  { const [c, x] = canvas(160, 128); x.fillStyle = '#d4d3ce'; x.fillRect(0, 0, 160, 128); x.fillStyle = '#efeeea'; x.fillRect(0, 0, 160, 10); trace(x, A.cipher.p, 0.21, 28, 18); x.fillStyle = '#8f8d86'; x.fill('evenodd'); l.push([sheet(6, 1, (i, j) => at(Math.PI + 0.13 + i * 0.22, 0.0015 + j * 0.032, 0.0025)), new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.3, metalness: 0.35, side: THREE.DoubleSide })]); for (const [a0, a1, y0, y1] of [[0.4, 0.42, 0.001, 0.035], [0.4, 0.5, 0.032, 0.035], [0.4, 0.5, 0.001, 0.004]]) l.push([sheet(3, 1, (i, j) => at(Math.PI + a0 + i * (a1 - a0), y0 + j * (y1 - y0), 0.003)), std('#d9d8d2', { roughness: 0.3, metalness: 0.35 })]); }
  if (o.logo) { const [n, w, s, col] = o.logo, [m, pw, ph] = logo(n, w, col, 0.55); l.push(patch(m, pw, ph, 0, s + ph / 2)); }
  if (o.crest) l.push(patch(crest(o.crest), 0.104, 0.11, 0, 0.026 + 0.055));
  if (o.patch) { l.push(patch(std('#143546'), 0.092, 0.092, 0, 0.034 + 0.0445, { off: 0.002 })); l.push(patch(tile(), 0.089, 0.089, 0, 0.034 + 0.0445, { off: 0.0042 })); }
  if (o.script) { const [m, pw, ph] = logo('script', 0.106, o.script, 0.3); l.push(patch(m, pw, ph, 1.62, 0.036)); }
  if (o.shelton) { const [m, pw, ph] = logo('shelton', 0.1, o.shelton, 0.3); l.push(patch(m, pw, ph, -1.62, 0.036, { rot: -0.17 })); }
  if (o.est) { const w = 512 * Q, h = 150 * Q; l.push(patch(stitched(w, h, (x, b) => { x.font = `600 ${112 * Q}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = b ? '#fff' : '#17150f'; x.fillText('est. 1890', w / 2, h / 2, w * 0.94); }), 0.055, 0.016, Math.PI - 0.92, 0.024)); }
  return cache[kind] = l;
}
const build = (l) => { const g = new THREE.Group(); l.forEach(([ge, m], i) => { const q = new THREE.Mesh(ge, m); q.castShadow = i < 2; q.receiveShadow = true; q.renderOrder = i > 3 ? 1 : 0; g.add(q); }); return g; };
export const makeFineCap = (kind) => build(parts(kind));
// Just the bill, for the first-person view, lit a little from within so it never goes black
export const makeFineBill = (kind) => build(parts(kind).slice(1, 4).map(([g, m]) => { m = m.clone(); m.emissive.set(LOOK[kind].bill); m.emissiveIntensity = kind === 'wool' ? 0.12 : 0.4; return [g, m]; }));
