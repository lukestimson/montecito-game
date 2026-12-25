// What's printed in the passport: Montecito's mountains and palms at sunset across both pages, and Coast Village's own badge for the stamp.
import { FRAME, WIDTHS, TEXT, SCRIPT } from './data/logo.js';
import { clamp } from './geo.js';

// Every trip gets the same picture, so it's drawn with its own dice
const dice = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), css = (c) => `rgb(${c.map((v) => clamp(Math.round(v), 0, 255)).join()})`;
const ramp = (stops, t) => { const u = clamp(t, 0, 1) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(u)); return mix(stops[i], stops[i + 1], u - i); };
const along = (pts, x) => { let i = 0; while (i < pts.length - 2 && pts[i + 1][0] < x) i++; const [a, b] = [pts[i], pts[i + 1]]; return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0]), 0, 1); };

// The badge, w wide, centred on 0,0
export function badge(x, w) {
  const f = new Path2D(FRAME), k = w / 1000; x.save(); x.scale(k, k); x.lineJoin = 'round';
  for (const [c, lw] of [['#2f5a85', WIDTHS[0]], ['#ffffff', WIDTHS[1]]]) { x.fillStyle = x.strokeStyle = c; x.lineWidth = lw; x.fill(f); x.stroke(f); }
  x.lineJoin = 'miter'; x.fillStyle = '#fef7ec'; x.fill(f); x.strokeStyle = '#31748c'; x.lineWidth = WIDTHS[2]; x.stroke(f); x.fillStyle = '#2f5a83'; x.fill(new Path2D(TEXT), 'evenodd'); x.fillStyle = '#45abb9'; x.fill(new Path2D(SCRIPT), 'evenodd'); x.restore();
}
// Its frame as points, for cutting the rubber stamp to the same shape
export const badgeShape = () => FRAME.slice(1, -1).split('L').map((p) => p.split(' ').map(Number));

// A stamp's ink never lands perfectly even: a few specks stay dry
export function badgeInk(size = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), r = dice(77); x.translate(size / 2, size / 2); badge(x, size * 0.9); x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 420; i++) { const s = 0.6 + r() ** 5 * 4.2; x.globalAlpha = 0.25 + r() * 0.5; const X = (r() - 0.5) * size, Y = (r() - 0.5) * size; x.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.2566 + r(); x.lineTo(X + Math.cos(a) * s, Y + Math.sin(a) * s); } x.fill(); } return c;
}

// Mountains the way they look from the beach at sunset, cut into facets. W x H is the whole spread; the big peak sits on the right-hand page
export function sunset(W = 1536, H = 1024) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = dice(1284), rr = (a, b) => a + (b - a) * r();
  const poly = (pts, col) => { x.fillStyle = x.strokeStyle = col; x.lineWidth = 1; x.lineJoin = 'round'; x.beginPath(); pts.forEach((p) => x.lineTo(p[0], p[1])); x.closePath(); x.fill(); x.stroke(); };
  // Sky in facets, pale gold up high and hot at the ridge, with long lilac clouds
  const SKY = ['#e9d3a4', '#f6d797', '#fbc67c', '#f8a867', '#f08a5c'].map(hex); mesh(0, W, 76, (X) => 0, () => H * 0.42, 6, (u, v) => css(ramp(SKY, v + rr(-0.07, 0.07))));
  for (const [cx, cy, w, h, t] of [[210, 92, 190, 17, 0.5], [470, 150, 150, 12, 0.3], [880, 74, 210, 20, 0.6], [1010, 128, 130, 11, 0.35], [1290, 112, 230, 24, 0.75], [1430, 178, 170, 15, 0.55], [640, 60, 120, 10, 0.25], [1180, 192, 150, 11, 0.4]]) { const top = [], bot = [], n = 9; for (let i = 0; i <= n; i++) { const u = i / n, X = cx + (u - 0.5) * 2 * w, e = Math.sin(u * Math.PI) ** 0.6; top.push([X, cy - e * h * rr(0.5, 1.15)]); bot.push([X + rr(-6, 6), cy + e * h * rr(0.25, 0.6)]); } for (let i = 0; i < n; i++) { const a = mix(hex('#f4b98a'), hex('#a8788a'), t + rr(-0.12, 0.12)); poly([top[i], top[i + 1], bot[i]], css(mix(a, hex('#ffd9a0'), 0.18))); poly([top[i + 1], bot[i + 1], bot[i]], css(a)); } }

  function mesh(x0, x1, step, top, bottom, rows, col) { // a band of jittered triangles between two lines
    const cols = Math.ceil((x1 - x0) / step) + 2, P = []; for (let j = 0; j <= rows; j++) { P.push([]); for (let i = 0; i <= cols; i++) { const X = x0 + (i - 1 + (j % 2) * 0.5) * step + (j ? rr(-0.28, 0.28) * step : 0), a = top(X), b = bottom(X), v = j / rows + (j && j < rows ? rr(-0.3, 0.3) / rows : 0); P[j].push([X, a + (b - a) * v, v]); } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = P[j][i], b = P[j][i + 1], d = P[j + 1][i], e = P[j + 1][i + 1]; for (const t of j % 2 ? [[a, b, e], [a, e, d]] : [[a, b, d], [b, e, d]]) poly(t, col((t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][2] + t[1][2] + t[2][2]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3)); }
  }
  // Ridge lines, back to front. Spurs run down to the right; their far sides fall into plum shadow
  const LIT = ['#4d2140', '#742a3c', '#a83632', '#d24a2e', '#ec6a34', '#f79a4a'].map(hex), fold = (X, Y, lean, len, ph) => { const u = (X - Y * lean) / len + ph + Math.sin(Y * 0.011 + X * 0.004) * 0.32, f = u - Math.floor(u); return f < 0.62 ? 0.55 + f * 0.5 : 0.86 - (f - 0.62) * 2.1; };
  const far = [[-40, 330], [70, 300], [150, 312], [260, 262], [350, 276], [430, 250], [520, 268], [600, 292], [680, 290], [760, 262], [835, 266], [880, 246], [905, 222], [960, 226], [1010, 212], [1040, 188], [1074, 188], [1094, 212], [1150, 232], [1210, 238], [1262, 236], [1286, 218], [1340, 246], [1400, 270], [1440, 278], [1474, 318], [1512, 276], [1560, 262], [1600, 270]], mid = [[-40, 520], [90, 470], [190, 430], [300, 404], [400, 450], [520, 528], [640, 590], [760, 604], [880, 560], [1010, 476], [1120, 412], [1216, 366], [1262, 352], [1310, 384], [1390, 430], [1470, 452], [1600, 500]], near = [[-40, 640], [120, 610], [260, 660], [420, 700], [580, 668], [700, 690], [860, 742], [1010, 700], [1140, 716], [1290, 690], [1420, 722], [1600, 680]];
  const range = (line, base, step, rows, lean, len, ph, tone, warm) => mesh(-20, W + 20, step, (X) => along(line, X), () => base, rows, (X, v, Y) => { const f = fold(X, Y, lean, len, ph); return css(mix(ramp(LIT, f * tone + rr(-0.07, 0.07) - v * 0.1), hex(warm), 0.1)); });
  range(far, 690, 40, 10, 0.72, 150, 0.15, 0.98, '#ff9a6a'); range(mid, 800, 38, 8, 0.85, 175, 0.4, 0.92, '#e0522e'); range(near, 960, 44, 6, 1.1, 230, 0.7, 0.66, '#7a2a3a');
  // A villa with its lights on, trees along the beach road, then the palms
  poly([[1200, 846], [1330, 846], [1330, 880], [1200, 880]], '#c9683e'); poly([[1192, 846], [1212, 832], [1318, 832], [1338, 846]], '#6d2a34'); for (let i = 0; i < 6; i++) poly([[1210 + i * 20, 854], [1221 + i * 20, 854], [1221 + i * 20, 872], [1210 + i * 20, 872]], '#ffd27a');
  const DK = ['#1f1226', '#2b1830', '#3a1f38', '#4a2538']; for (let i = 0; i < 46; i++) { const X = i * 35 - 20, R = rr(30, 62), Y = 930 + rr(-26, 12); for (let k = 0; k < 7; k++) { const a = -Math.PI + (k / 7) * Math.PI, b = a + Math.PI / 7; poly([[X, Y + 24], [X + Math.cos(a) * R, Y + Math.sin(a) * R * 0.8 + 6], [X + Math.cos(b) * R, Y + Math.sin(b) * R * 0.8 + 6]], DK[k < 3 ? 2 : k < 5 ? 1 : 0]); } } poly([[0, 930], [W, 930], [W, H], [0, H]], DK[0]);
  const palm = (X, top, s, lean) => { const foot = X - lean, n = 7; for (let i = 0; i < n; i++) { const p = (t) => [foot + lean * t ** 1.6, H + (top - H) * t], w = (t) => (7.5 - t * 3.4) * s, a = p(i / n), b = p((i + 1) / n), wa = w(i / n), wb = w((i + 1) / n) * 1.1; poly([[a[0] - wa, a[1]], [a[0] + wa * 0.1, a[1]], [b[0] + wb * 0.1, b[1]], [b[0] - wb, b[1]]], '#4a2538'); poly([[a[0], a[1]], [a[0] + wa, a[1]], [b[0] + wb, b[1]], [b[0], b[1]]], DK[0]); }
    // skirt of old fronds, then the fan of new ones
    for (let k = 0; k < 9; k++) { const a = Math.PI * (0.16 + 0.085 * k), l = rr(34, 50) * s; poly([[X - 6 * s, top + 4], [X + 6 * s, top + 4], [X + Math.cos(a) * l * 0.62, top + 14 * s + Math.sin(a) * l]], DK[k % 2 ? 1 : 0]); }
    for (let k = 0; k < 19; k++) { const a = Math.PI * (0.9 + (k / 18) * 1.2) + rr(-0.05, 0.05), l = rr(50, 68) * s, d = 0.1, tip = [X + Math.cos(a) * l, top - 8 * s + Math.sin(a) * l * 0.92 + Math.abs(Math.cos(a)) * 13 * s], q = (t, o) => [X + Math.cos(a + o) * l * t, top - 8 * s + Math.sin(a + o) * l * t]; poly([[X, top], q(0.62, -d * 1.9), tip, q(0.62, d * 1.9)], DK[k % 3 === 0 ? 2 : k % 3]); poly([[X, top], q(0.62, -d * 1.9), tip], DK[Math.cos(a) < 0 ? 3 : 1]); } };
  for (const p of [[52, 640, 1.1, 8], [150, 720, 0.86, -7], [214, 706, 0.92, 9], [370, 668, 1, 6], [500, 730, 0.84, -8], [604, 676, 1.04, 7], [700, 742, 0.8, 4], [822, 640, 1.08, -9], [876, 716, 0.86, 8], [968, 756, 0.76, 5], [1096, 778, 0.74, -6], [1218, 764, 0.78, 6], [1372, 728, 0.86, -5], [1424, 652, 1.06, 9], [1500, 700, 0.94, 7]]) palm(...p);
  return c;
}
