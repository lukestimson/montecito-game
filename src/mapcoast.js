// The other side of the map: everything past the end of Coast Village Road, from the wharf to Miramar Beach. Same pen, same paper.
import { clamp, lerp } from './geo.js';
import { ROADS } from './coast.js';
import D from './data/coast.json';
import { FREEWAY } from './roundabout.js';
import { base, box, canvas, compass, font, HAND, INK, logo, pen, reseed, rnd, rr, SIGN } from './mapart.js';

const X0 = -4760, X1 = 1600, Z0 = -540, Z1 = 1330, SEA = '#3d6474';
// Wide with north at the top, or tall with west at the top, like the town's
export function chart(R, tall) {
  const W = tall ? 1080 : 2048, H = tall ? 1960 : 1080, L = (tall ? H : W) - 150, N = tall ? 200 : 236, D2 = (tall ? W : H) - N - 60, of = (x, z) => { const a = 75 + (x - X0) / (X1 - X0) * L, b = N + (z - Z0) / (Z1 - Z0) * D2; return tall ? [W - b, a] : [a, b]; };
  return { W, H, tall, k: 1, coast: true, of, at: (s, d) => { const q = R.at(clamp(s, 0, R.length), d); return of(q.x, q.z); }, off: (p, a, c) => (tall ? [p[0] - c, p[1] - a] : [p[0] - a, p[1] + c]) };
}
const sights = (g) => [
  { k: 'motors', name: 'Coast Village Motors', at: g.dealer.at, w: [16, -110, 84], t: [-20, -110, 92] },
  { k: 'maddogs', name: 'Mad Dogs & Englishmen', at: g.street.maddogs.door, w: [-52, -186, 78], t: [-130, -170, 84] },
  { k: 'luckys', at: g.street.places.luckysDoor, w: [-62, -96, 90], t: [-40, -120, 100] },
  { k: 'bird', name: 'Bird Refuge', at: { x: -1720, z: 90 }, w: [0, -118, 104], t: [0, -140, 112] },
  { k: 'volley', name: 'East Beach', at: { x: -2470, z: 505 }, w: [10, 92, 104], t: [10, 130, 112] },
  { k: 'wharf', name: 'Stearns Wharf', at: { x: -4403, z: 1007 }, w: [-120, 40, 100], t: [-130, 50, 108] },
  { k: 'parasol', name: 'Butterfly Beach', at: { x: -330, z: 440 }, w: [26, 116, 100], t: [30, 140, 108] },
  { k: 'villa', name: 'Miramar Beach', at: { x: 960, z: 235 }, w: [20, 132, 104], t: [20, 160, 112] },
];

export function drawSheet(g, C, folds) {
  reseed(23); const { W, H, tall, of } = C, c = canvas(W, H), x = c.getContext('2d'), p = pen(x), U = tall ? 1.3 : 1, R = g.street.road, pts = (P) => P.map((q) => of(q[0], q[1])), edge = base(x, p, W, H, tall, U, folds);
  // The Pacific, with the lagoon behind the beach
  const S = D.shore.filter(([a]) => a > X0 - 400 && a < X1 + 500), s = pts(S), last = s.at(-1), sea = tall ? [...s, [last[0], H + 40], [-40, H + 40], [-40, -40], [s[0][0], -40]] : [...s, [W + 40, last[1]], [W + 40, H + 40], [-40, H + 40], [-40, s[0][1]]];
  x.save(); p.trace(edge, true); x.clip(); p.trace(sea, true); x.fillStyle = 'rgba(96, 146, 156, .34)'; x.fill(); x.lineWidth = 16; x.strokeStyle = 'rgba(244, 222, 168, .9)'; x.lineJoin = 'round'; p.trace(s); x.stroke(); p.line(s, { w: 3.4 }); for (const q of [18, 32]) { x.globalAlpha = 0.5 - q * 0.009; p.line(s.map(([a, b]) => (tall ? [a - q, b] : [a, b + q])), { w: 1.6, c: SEA }); } x.globalAlpha = 1;
  { const q = pts(D.ring); p.trace(q, true); x.fillStyle = 'rgba(96, 146, 156, .42)'; x.fill(); p.line(q, { closed: true, w: 2.4 }); }
  // Waves, wherever it's deep enough
  const wet = (a, b) => { let i = 1; const [u, v] = tall ? [b, W - a] : [a, b]; const Q = s.map(([m, n]) => (tall ? [n, W - m] : [m, n])); while (i < Q.length - 1 && Q[i][0] < u) i++; const [m, n] = Q[i - 1], [o, r] = Q[i]; return v - lerp(n, r, clamp((u - m) / (o - m || 1), 0, 1)); };
  x.lineWidth = 2.2; x.strokeStyle = SEA; x.globalAlpha = 0.55; for (let i = 0; i < 260; i++) { const a = rnd() * W, b = rnd() * H; if (wet(a, b) < 62) continue; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 9, b - 11, a + 18, b); x.quadraticCurveTo(a + 27, b - 11, a + 36, b); x.stroke(); } x.globalAlpha = 1;
  // Mountains
  x.save(); if (tall) { x.translate(W, 0); x.rotate(Math.PI / 2); } const LN = tall ? H : W; for (const [y, h, n, a] of [[140, 84, 15, 0.45], [186, 62, 19, 0.75]]) for (let i = 0; i < n; i++) { const a0 = (i + rr(0.1, 0.9)) / n * (LN - 150) + 60, b0 = y * (tall ? 0.86 : 1) + rr(-8, 8), q = h * rr(0.75, 1.2), w = q * rr(1, 1.35); x.globalAlpha = a; p.line([[a0 - w, b0], [a0 - w * 0.4, b0 - q * 0.62], [a0 - w * 0.22, b0 - q * 0.55], [a0, b0 - q], [a0 + w * 0.3, b0 - q * 0.6], [a0 + w * 0.42, b0 - q * 0.66], [a0 + w, b0]], { fill: '#e2c48c', w: 2.6 }); } x.restore(); x.globalAlpha = 1;
  // Roads, the little ones first
  const inside = (P) => P.some(([a, b]) => a > X0 - 60 && a < X1 + 60 && b > Z0 - 40), of2 = (k) => ROADS.filter((r) => k.includes(r.k) && inside(r.P)).map((r) => pts(r.P)), ink = (l, w, col) => { x.lineJoin = x.lineCap = 'round'; x.lineWidth = w; x.strokeStyle = col; for (const q of l) { p.trace(q); x.stroke(); } }, town = [[]]; for (let q = 0; q <= R.length; q += 12) { const o = R.at(q, 0); town[0].push(of(o.x, o.z)); }
  ink(of2('s'), 1.6, 'rgba(74, 42, 23, .34)'); { const l = [...of2('c')], a = [...of2('a'), ...town]; ink(l, 7.5, INK); ink(a, 12, INK); ink(l, 4, '#e6cd98'); ink(a, 7.5, '#f3dfae'); }
  { const F = [...of2('f'), pts(FREEWAY)]; ink(F, 15, INK); ink(of2('r'), 7, INK); ink(of2('r'), 3.6, '#dfa56c'); ink(F, 10, '#dfa56c'); x.setLineDash([12, 10]); ink(F, 1.6, '#fff3d3'); x.setLineDash([]); }
  { const l = of2('t'); ink(l, 2.6, INK); x.setLineDash([2.2, 9]); x.lineCap = 'butt'; for (const q of l) { p.trace(q); x.lineWidth = 11; x.strokeStyle = INK; x.stroke(); } x.setLineDash([]); } x.setLineDash([3, 7]); ink(of2('b'), 2.6, '#b8322c'); x.setLineDash([]); ink(of2('w'), 9, INK); ink(of2('w'), 4.5, '#c79a62');
  // Trees, palms mostly
  for (let i = 0; i < 230; i++) { const X = rr(X0 + 60, X1 - 40), Z = rr(Z0 + 40, 900), [a, b] = of(X, Z), q = rr(5, 9) * U; if (wet(a, b) > -16 || (X > -2120 && X < -1440 && Z > -110) || ROADS.some((r) => 'afcrt'.includes(r.k) && r.P.some((o) => Math.hypot(o[0] - X, o[1] - Z) < 46))) continue; if (rnd() < 0.45) { for (let j = 0; j < 6; j++) { const t = j / 6 * 6.283 + rnd(); p.line([[a, b], [a + Math.cos(t) * q * 1.3, b + Math.sin(t) * q * 1.3]], { w: 1.8, c: '#5f7340', j: 0.5 }); } } else p.spot(a, b, q, 'rgba(126, 148, 74, .55)', 1.6); }
  // Names on the roads
  const label = (t, x0, z0, x1, z1, size, o) => { const a = of(x0, z0), b = of(x1, z1); let r = Math.atan2(b[1] - a[1], b[0] - a[0]); if (r > Math.PI / 2) r -= Math.PI; if (r < -Math.PI / 2) r += Math.PI; if (tall) r = r > 0 ? r - Math.PI : r; p.text(t, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, `400 ${size * U}px ${SIGN}`, { rot: r, halo: '#ecd6a4', sp: 2, ...o }); };
  label('THE 101', -3300, 190, -3000, 130, 24, { c: '#8a4a1c' }); label('THE 101', 900, 20, 1200, 40, 22, { c: '#8a4a1c' }); label('CABRILLO BLVD', -3560, 700, -3080, 560, 21); label('COAST VILLAGE', -800, 60, -200, 90, 20, {}); label('CHANNEL DR', -980, 380, -640, 420, 16); label('STATE ST', -4520, 640, -4420, 860, 17);
  p.text('T H E   P A C I F I C', ...of(tall ? -2700 : -1500, 1130), font(HAND, 30 * U), { c: SEA, rot: tall ? -Math.PI / 2 : 0 });
  const L = (C.sights = sights(g)); for (const q of L) { const o = tall ? q.t : q.w, d = (q.door = of(q.at.x, q.at.z)), [a, b] = (q.xy = C.off(d, o[0], o[1])); q.size = o[2]; x.setLineDash([3, 9]); x.lineCap = 'round'; x.lineWidth = 4; x.strokeStyle = '#b8322c'; x.beginPath(); x.moveTo(...d); x.lineTo(a, b); x.stroke(); x.setLineDash([]); }
  for (const q of L) { const [a, b] = q.xy, r = q.size, halo = x.createRadialGradient(a, b, r * 0.3, a, b, r * 0.72); halo.addColorStop(0, 'rgba(244, 226, 184, .95)'); halo.addColorStop(1, 'rgba(244, 226, 184, 0)'); x.fillStyle = halo; x.fillRect(a - r, b - r, r * 2, r * 2); logo(x, q.k, a, b, r, rr(-0.05, 0.05)); if (q.name) p.text(q.name, a, b + r * 0.6, `400 ${21 * U}px ${SIGN}`, { halo: '#efdcae', sp: 1 }); }
  // Title and compass
  const T = tall ? [330, 170] : [W - 300, H - 116], w = (tall ? 250 : 220), h = 48 * U; p.line(box(T[0] - w, T[1] - h, w * 2, h * 2), { closed: true, fill: '#f6e7c0', w: 4 }); p.line(box(T[0] - w + 9, T[1] - h + 9, w * 2 - 18, h * 2 - 18), { closed: true, w: 1.5 }); p.text('THE COAST', T[0], T[1] - 13 * U, `400 ${40 * U}px ${SIGN}`, { sp: 3 }); p.text('not to scale, unlike the prices', T[0], T[1] + 24 * U, font(HAND, 22 * U), {}); compass(p, tall, U, ...(tall ? [150, H - 160] : [W * 0.3, H - 120]));
  x.restore(); x.lineWidth = 3; x.strokeStyle = 'rgba(92, 50, 20, .6)'; p.trace(edge, true); x.stroke(); return c;
}
