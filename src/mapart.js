// The paper map, drawn in ink: the real road and buildings, bent and stretched the way a hand-drawn map is, with a little logo for every place worth walking to.
// It comes in two shapes: wide, with north at the top, and tall for a phone held upright, with west at the top.
import data from './data/street.json';
import { clamp, lerp } from './geo.js';

export const INK = '#4a2a17', FAINT = 'rgba(74, 42, 23, .5)', RED = '#b8322c', NAVY = '#27466b', CREAM = '#fbf1da';
export const SIGN = "'Coast Village Sign', 'Barlow Condensed', sans-serif", HAND = "italic 600 %px 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif", BOLD = "800 %px 'Barlow Condensed', 'Arial Narrow', sans-serif";
export const font = (f, n) => f.replace('%', n), TAU = Math.PI * 2;
let seed = 11; export const reseed = (n) => { seed = n; }, rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd(); // its own dice, so the map comes out the same every time and the street does too

// ---------- Where things go ----------
// The busy blocks by Lucky's and the Honor Bar get more paper than the quiet stretch before Local: [metres along the road, share of the sheet]
const WIDE = [[30, 0], [60, 0.035], [86, 0.09], [215, 0.5], [300, 0.62], [480, 0.67], [500, 0.69], [572, 0.768], [630, 0.868], [790, 0.957], [1066, 1]], TALL = [[30, 0], [60, 0.03], [86, 0.075], [215, 0.52], [300, 0.64], [480, 0.685], [500, 0.703], [572, 0.782], [630, 0.872], [790, 0.962], [1066, 1]];
export function chart(R, tall) {
  const W = tall ? 1080 : 2048, H = tall ? 1960 : 1080, L = tall ? H : W, m0 = tall ? 170 : 160, m1 = tall ? 310 : 165, K = tall ? TALL : WIDE, k = tall ? 1.16 : 1;
  const run = (s) => { let i = 1; while (i < K.length - 1 && s > K[i][0]) i++; const [a, p] = K[i - 1], [b, q] = K[i]; return m0 + (L - m0 - m1) * lerp(p, q, clamp((s - a) / (b - a), 0, 1)); };
  const bend = []; for (let s = 0; s <= 1070; s += 10) { let z = 0; for (let j = -3; j <= 3; j++) z += R.at(clamp(s + j * 9, 0, R.length), 0).z / 7; bend.push((z - 24) * 1.15 * k); }
  const wide = (d) => { const a = Math.abs(d); return Math.sign(d) * k * (a < 9 ? a * 3.7 : a < 12.4 ? 33.3 + (a - 9) * 4 : a < 60 ? 46.9 + (a - 12.4) * 2.5 : 165.9 + (a - 60) * 1.4); };
  const at = (s, d) => { const i = clamp(s / 10, 0, bend.length - 1.001), j = i | 0, off = lerp(bend[j], bend[j + 1], i - j) + wide(d) - (tall ? 10 : 24), u = run(s); return tall ? [W / 2 - off, H - u] : [W - u, H / 2 + off]; };
  return { W, H, tall, k, at, of(x, z) { const q = R.project(x, z); return at(q.s, q.d); }, off: (p, a, c) => (tall ? [p[0] - c, p[1] - a] : [p[0] - a, p[1] + c]) }; // off: nudge a point west and south
}

// ---------- Pen and ink ----------
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function pen(x) {
  const wob = (pts, j) => pts.map(([a, b]) => [a + rr(-j, j), b + rr(-j, j)]);
  const trace = (pts, closed) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); if (closed) x.closePath(); };
  // A line gone over twice, never quite in the same place
  const line = (pts, { w = 3, c = INK, j = 1, closed = false, fill } = {}) => { x.lineJoin = x.lineCap = 'round'; if (fill) { trace(pts, closed); x.fillStyle = fill; x.fill(); } x.strokeStyle = c; for (const q of [1, 0.45]) { x.lineWidth = w * q; trace(wob(pts, j), closed); x.stroke(); } };
  const text = (t, px, py, f, { c = INK, a = 'center', rot = 0, halo, sp = 0 } = {}) => { x.save(); x.translate(px, py); x.rotate(rot); x.font = f; x.textAlign = a; x.textBaseline = 'middle'; if ('letterSpacing' in x) x.letterSpacing = sp + 'px'; if (halo) { x.strokeStyle = halo; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeText(t, 0, 0); } x.fillStyle = c; x.fillText(t, 0, 0); x.restore(); };
  const spot = (px, py, r, fill, w = 3) => { x.beginPath(); x.arc(px, py, r, 0, TAU); if (fill) { x.fillStyle = fill; x.fill(); } if (w) { x.lineWidth = w; x.strokeStyle = INK; x.stroke(); } };
  return { line, text, spot, trace };
}

// ---------- The logos ----------
// Each is drawn in a box 100 across, centred on nothing: x is the canvas, p the pen
export const box = (a, b, w, h) => [[a, b], [a + w, b], [a + w, b + h], [a, b + h]];
const LOGO = {
  motors(x, p) { // something red with the top down
    p.line([[-44, 10], [-42, -2], [-24, -6], [-10, -22], [8, -22], [16, -7], [40, -3], [45, 10]], { closed: true, fill: '#c8303a' }); p.line([[-8, -19], [-19, -6], [12, -6], [6, -19]], { closed: true, fill: '#a9cbd0', w: 2 }); for (const a of [-25, 26]) { p.spot(a, 11, 10, '#33302e'); p.spot(a, 11, 4, CREAM, 2); } p.line([[-2, -44], [-2, -30], [22, -30], [22, -44]], { closed: true, fill: CREAM, w: 2 }); p.text('$$$', 10, -37, `800 12px 'Barlow Condensed', sans-serif`, { c: RED }); },
  maddogs(x, p) { // a bicycle, flying the flag
    for (const a of [-23, 23]) { p.spot(a, 14, 18, 'rgba(251, 241, 218, .8)'); p.spot(a, 14, 3, INK, 0); } p.line([[-23, 14], [-10, -10], [14, -10], [2, 14], [-23, 14]], { c: '#2e7a78', w: 4 }); p.line([[2, 14], [-13, -17]], { c: '#2e7a78', w: 4 }); p.line([[23, 14], [12, -20], [22, -24]], { w: 4 }); p.line([[-20, -18], [-6, -18]], { w: 5 }); p.line([[-23, 10], [-30, -40]], { w: 2 }); p.line(box(-30, -42, 26, 16), { closed: true, fill: NAVY, w: 2 }); p.line([[-30, -34], [-4, -34]], { c: RED, w: 4, j: 0.3 }); p.line([[-17, -42], [-17, -26]], { c: RED, w: 4, j: 0.3 }); },
  bird(x, p) { // an egret, unimpressed
    p.line([[-6, 40], [-6, 14]], { w: 2.5 }); p.line([[4, 40], [4, 14]], { w: 2.5 }); p.line([[-30, 10], [-14, -6], [8, -4], [14, 6], [4, 16], [-16, 16]], { closed: true, fill: '#fffdf4' }); p.line([[10, 2], [18, -14], [8, -26], [14, -38]], { w: 6, c: '#fffdf4' }); p.line([[13, 3], [21, -14], [11, -26], [17, -38]], { w: 2 }); p.line([[14, -40], [36, -34], [15, -33]], { closed: true, fill: '#e8a93c', w: 2 }); x.beginPath(); for (const a of [-40, -12, 16]) { x.moveTo(a, 42); x.quadraticCurveTo(a + 7, 34, a + 14, 42); } x.lineWidth = 2; x.strokeStyle = '#3d6474'; x.stroke(); },
  volley(x, p) { p.line([[-38, 34], [-38, -20]], { w: 4 }); p.line([[38, 34], [38, -20]], { w: 4 }); p.line(box(-38, -20, 76, 20), { closed: true, fill: 'rgba(251, 241, 218, .8)', w: 2 }); for (let i = 1; i < 7; i++) p.line([[-38 + i * 11, -20], [-38 + i * 11, 0]], { w: 1.3 }); p.line([[-38, -10], [38, -10]], { w: 1.3 }); p.spot(12, -34, 10, '#f2c33d'); p.line([[4, -38], [20, -30]], { w: 1.6 }); },
  parasol(x, p) { p.line([[0, 40], [6, -14]], { w: 4 }); p.line([[-36, -6], [-22, -30], [8, -40], [34, -26], [42, 2]], { closed: true, fill: '#f2bf4a' }); p.line([[-36, -6], [-22, -30], [8, -40], [2, -3]], { closed: true, fill: CREAM, w: 2 }); p.line([[-42, 40], [40, 40]], { w: 3, c: '#a9803f' }); },
  wharf(x, p) { p.line([[-44, 4], [44, 4]], { w: 6 }); for (let i = 0; i < 6; i++) p.line([[-38 + i * 15, 6], [-38 + i * 15, 32]], { w: 3 }); p.line([[-6, 2], [-6, -18], [28, -18], [28, 2]], { closed: true, fill: '#f6ead0', w: 2.5 }); p.line([[-12, -16], [11, -34], [34, -16]], { closed: true, fill: '#c2603a', w: 2.5 }); p.line([[-40, 38], [40, 38]], { w: 2, c: '#3d6474' }); },
  villa(x, p) { p.line([[-40, 28], [-40, -6], [40, -6], [40, 28]], { closed: true, fill: '#fffaf0' }); p.line([[-46, -4], [0, -26], [46, -4]], { closed: true, fill: '#4d6f8c' }); for (const a of [-30, -8, 14]) p.line(box(a, 4, 14, 14), { closed: true, fill: '#a9cbd0', w: 2 }); p.line([[-46, 34], [46, 34]], { w: 3, c: '#a9803f' }); },
  point(x, p) { // a pump, and the number going up
    p.line(box(-26, -44, 42, 84), { closed: true, fill: '#c8322c' }); p.line(box(-19, -36, 28, 20), { closed: true, fill: CREAM, w: 2 }); p.text('$99', -5, -25.5, font(BOLD, 15), {}); p.line(box(-32, 38, 54, 8), { closed: true, fill: '#5a4a3c', w: 2.5 }); x.beginPath(); x.moveTo(16, -6); x.bezierCurveTo(40, -2, 22, 34, 34, 34); x.bezierCurveTo(46, 34, 40, -8, 38, -22); x.lineWidth = 4.5; x.strokeStyle = INK; x.stroke(); p.line([[28, -36], [40, -34], [40, -20], [32, -20]], { closed: true, fill: '#2b52a0', w: 2.5 });
    p.line(box(-50, 6, 90, 21), { closed: true, fill: '#1f55a5' }); p.text('POINT MARKET', -5, 17.5, font(BOLD, 15), { c: CREAM });
  },
  ups(x, p) { // a box with the shield on it
    p.line([[-40, -14], [0, -30], [40, -14], [40, 30], [0, 46], [-40, 30]], { closed: true, fill: '#c4965f' }); p.line([[-40, -14], [0, 2], [40, -14]], { w: 2.5 }); p.line([[-24, -21], [16, -5], [16, 8]], { w: 5, c: '#ecd6a4' });
    x.beginPath(); x.moveTo(-23, -44); x.quadraticCurveTo(0, -52, 23, -44); x.lineTo(23, -16); x.quadraticCurveTo(20, 4, 0, 13); x.quadraticCurveTo(-20, 4, -23, -16); x.closePath(); x.fillStyle = '#4a2c17'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#f2b233'; x.stroke(); p.text('ups', 0, -20, "700 25px 'Avenir Next', Avenir, sans-serif", { c: '#f2b233' });
  },
  luckys(x, p) { // the black arch over the door, bougainvillea and all
    x.beginPath(); x.moveTo(-50, 30); x.lineTo(-50, 4); x.quadraticCurveTo(0, -52, 50, 4); x.lineTo(50, 30); x.closePath(); x.fillStyle = '#231c1a'; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke();
    for (let i = 0; i <= 16; i++) { const t = i / 16, q = (1 - t) * (1 - t), r = 2 * t * (1 - t), w = t * t, px = -50 * q + 50 * w, py = 4 * q - 52 * r + 4 * w; p.spot(px + rr(-3, 3), py + rr(-4, 2), rr(5, 8), i % 4 === 2 ? '#6d8a45' : i % 2 ? '#d6418a' : '#e76aa6', 0); }
    p.text('LUCKY’S', 0, 6, "800 28px 'Avenir Next Condensed', 'Barlow Condensed', sans-serif", { c: '#fff' }); p.text('STEAKS · CHOPS', 0, 22, font(BOLD, 10), { c: '#e8d9bd' });
  },
  arroyos(x, p) { // the black awning, with papel picado under it
    p.line(box(-44, -38, 88, 70), { closed: true, fill: '#f6ead0', w: 3 }); p.text('Los', 0, -27, "900 17px 'Elsie Swash Caps', Georgia, serif", {}); p.text('Arroyos', 0, -10, "900 23px 'Elsie Swash Caps', Georgia, serif", {});
    p.line([[-38, 2], [38, 2], [46, 20], [-46, 20]], { closed: true, fill: '#241d1b' }); const C = ['#d8573f', '#e8b83f', '#4f8a8b', '#d6418a', '#6d8a45']; for (let i = 0; i < 6; i++) p.line([[-42 + i * 14, 21], [-29 + i * 14, 21], [-29 + i * 14, 31], [-35.5 + i * 14, 36], [-42 + i * 14, 31]], { closed: true, fill: C[i % 5], w: 1.5, j: 0.4 });
  },
  honorbar(x, p) { // a martini, two olives
    p.line([[-34, -44], [34, -44], [0, -6]], { closed: true, fill: 'rgba(255, 250, 235, .9)' }); p.line([[-24, -33], [24, -33], [0, -6]], { closed: true, fill: '#c9d59a', w: 1.5 }); p.line([[0, -6], [0, 14]], {}); p.line([[-16, 15], [16, 15]], { w: 4 }); p.line([[-14, -54], [20, -24]], { w: 2.5 }); p.spot(2, -40, 6, '#7d9440', 2); p.spot(12, -31, 6, '#7d9440', 2);
    p.line(box(-50, 20, 100, 22), { closed: true, fill: '#1f3a30' }); p.text('THE HONOR BAR', 0, 31.5, font(BOLD, 17), { c: CREAM });
  },
  market(x, p) { // a paper bag with a loaf sticking out
    p.line([[8, -50], [20, -54], [26, -14], [12, -14]], { closed: true, fill: '#d99f52' }); for (const y of [-44, -34, -24]) p.line([[11, y], [21, y - 5]], { w: 1.5 }); for (const [a, b, c] of [[-20, -36, '#6d8a45'], [-10, -44, '#6d8a45'], [-26, -26, '#89a35a'], [-14, -28, '#6d8a45']]) p.spot(a, b, 9, c, 2);
    p.line([[-34, -22], [-26, -17], [-17, -22], [-8, -17], [1, -22], [10, -17], [19, -22], [28, -17], [34, -22], [32, 42], [-32, 42]], { closed: true, fill: '#d8b483' }); p.text('HONOR', 0, 5, font(BOLD, 20), {}); p.text('MARKET', 0, 23, font(BOLD, 20), {});
  },
  vault(x, p) { // a cap on a nail
    p.spot(0, -46, 4, '#8b8f93', 2); x.beginPath(); x.moveTo(-34, 6); x.bezierCurveTo(-34, -48, 30, -52, 34, 2); x.closePath(); x.fillStyle = '#2f5d8f'; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); p.line([[-4, -38], [-10, -18], [-12, 5]], { w: 1.8 }); p.spot(-2, -39, 4, '#274d78', 2);
    x.beginPath(); x.moveTo(-14, 6); x.quadraticCurveTo(20, -4, 34, 2); x.quadraticCurveTo(58, 10, 50, 22); x.quadraticCurveTo(24, 10, -14, 16); x.closePath(); x.fillStyle = '#23486f'; x.fill(); x.stroke(); p.text('B', 12, -16, "700 22px 'Snell Roundhand', Yellowtail, cursive", { c: CREAM });
  },
  keaty(x, p) { // a yard sign
    p.line([[-34, -44], [-34, 44]], { w: 5 }); p.line([[-40, -34], [40, -34]], { w: 4 }); p.line(box(-26, -28, 62, 46), { closed: true, fill: '#fdfaf2' }); p.line(box(-26, -28, 62, 15), { closed: true, fill: '#23344c', w: 2 }); p.text('FOR SALE', 5, -20, font(BOLD, 13), { c: CREAM }); p.text('Sotheby’s', 5, 2, font(BOLD, 14), { c: '#15264b' });
  },
  local(x, p) { // the stairs go down
    p.line([[-44, -4], [-44, 40], [40, 40], [40, 28], [19, 28], [19, 17], [-2, 17], [-2, 6], [-23, 6], [-23, -4]].map(([a, b]) => [a, b]), { closed: true, fill: '#c9a87a' }); p.line([[-34, -8], [36, 20]], { w: 2.5 }); for (const t of [0, 0.35, 0.7, 1]) p.line([[-34 + 70 * t, -8 + 28 * t], [-34 + 70 * t, 4 + 28 * t]], { w: 2 });
    p.line(box(-44, -42, 88, 28), { closed: true, fill: '#2d3b34' }); p.text('LOCAL', 0, -27, font(BOLD, 26), { c: CREAM, sp: 4 });
  },
  homer(x, p) { // the leather bag, in the navy window
    p.line(box(-44, -44, 88, 80), { closed: true, fill: '#25375f' }); p.text('HOMER', 0, -29, font(BOLD, 24), { c: CREAM, sp: 3 }); x.beginPath(); x.arc(0, -2, 16, Math.PI, TAU); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); x.lineWidth = 3; x.strokeStyle = '#c98a4a'; x.stroke(); p.line([[-28, -3], [28, -3], [32, 26], [-32, 26]], { closed: true, fill: '#b9743a' }); p.line([[-30, 7], [30, 7]], { w: 2 }); p.line(box(-5, 3, 10, 9), { closed: true, fill: '#e3bf62', w: 2 });
  },
  james(x, p) { // one purse, a lot of room
    p.line(box(-44, -40, 88, 76), { closed: true, fill: '#d9d0c2' }); x.beginPath(); x.arc(0, 2, 15, Math.PI, TAU); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); x.lineWidth = 2.5; x.strokeStyle = '#b3a48f'; x.stroke(); p.line([[-19, 1], [-8, 7], [8, 7], [19, 1], [17, 22], [0, 27], [-17, 22]], { closed: true, fill: '#b3a48f' });
  },
  faherty(x, p) { // sun, wave, board
    p.spot(0, -8, 32, '#f0a94a'); for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; p.line([[Math.cos(a) * 37, -8 + Math.sin(a) * 37], [Math.cos(a) * 47, -8 + Math.sin(a) * 47]], { w: 3 }); }
    x.save(); x.beginPath(); x.arc(0, -8, 32, 0, TAU); x.clip(); x.beginPath(); x.moveTo(-40, 8); for (let i = 0; i < 4; i++) x.quadraticCurveTo(-30 + i * 20, -4, -20 + i * 20, 8); x.lineTo(40, 40); x.lineTo(-40, 40); x.fillStyle = '#4f7f8f'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = INK; x.stroke(); x.restore();
    p.line([[-3, -34], [4, -34], [9, -6], [7, 20], [0, 27], [-7, 20], [-9, -6]], { closed: true, fill: CREAM, w: 2.5 }); p.line([[0, -34], [0, 26]], { w: 2, c: RED }); p.line(box(-44, 24, 88, 19), { closed: true, fill: CREAM }); p.text('FAHERTY', 0, 34, font(BOLD, 18), { c: '#23344c', sp: 2 });
  },
  trelune(x, p) { // three moons
    for (const [a, b, r] of [[-26, -18, 17], [4, -30, 17], [32, -14, 17]]) { x.beginPath(); x.arc(a, b, r, 0.9, 5.1); x.quadraticCurveTo(a - r * 0.35, b - r * 0.1, a + r * Math.cos(0.9), b + r * Math.sin(0.9)); x.closePath(); x.fillStyle = '#e8c763'; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); }
    p.line(box(-46, 12, 92, 24), { closed: true, fill: '#7a2430' }); p.text('TRE LUNE', 0, 24.5, "700 16.5px 'Hoefler Text', Georgia, serif", { c: CREAM });
  },
  gallery(x, p) { // a seascape in a gold frame
    p.line(box(-42, -36, 84, 64), { closed: true, fill: '#d2a344' }); p.line(box(-32, -26, 64, 44), { closed: true, fill: '#a9cbd0', w: 2 }); p.spot(14, -13, 7, '#f0a94a', 2); p.line([[-32, 0], [-14, -14], [2, 0]], { fill: '#8c7fa0', w: 2 }); x.fillStyle = '#4f7f8f'; x.fillRect(-31, 1, 62, 16); for (const y of [6, 12]) p.line([[-24, y], [-8, y - 2], [8, y], [24, y - 2]], { w: 1.5, c: CREAM });
  },
  deli(x, p) { // a very serious sandwich
    p.line([[-40, 12], [40, 12], [36, 28], [-36, 28]], { closed: true, fill: '#d99f52' }); p.line([[-44, 6], [-32, 13], [-20, 5], [-8, 13], [4, 5], [16, 13], [28, 5], [44, 9], [42, -2], [-42, -2]], { closed: true, fill: '#89a35a', w: 2 }); p.line(box(-42, -9, 84, 9), { closed: true, fill: '#c8483a', w: 2 }); x.beginPath(); x.moveTo(-40, -9); x.quadraticCurveTo(0, -56, 40, -9); x.closePath(); x.fillStyle = '#e0a95a'; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); p.line([[0, -52], [0, -30]], { w: 2.5 }); p.spot(0, -52, 5, '#7d9440', 2); for (const [a, b] of [[-16, -20], [-2, -24], [14, -20]]) p.line([[a, b], [a + 5, b - 2]], { w: 2, c: CREAM });
  },
  works(x, p) { // men at work, in theory
    p.line([[0, -46], [44, -2], [0, 42], [-44, -2]], { closed: true, fill: '#f08a2c', w: 4 }); p.spot(-6, -20, 6, INK, 0); p.line([[-6, -12], [-10, 6], [-20, 20]], { w: 6 }); p.line([[-10, 6], [2, 20]], { w: 6 }); p.line([[-7, -8], [10, 2]], { w: 5 }); p.line([[2, -8], [20, 14]], { w: 3 }); p.line([[14, 20], [22, 10], [30, 18]], { closed: true, fill: INK });
  },
  valet(x, p) { p.line(box(-4, -4, 8, 44), { closed: true, fill: '#7a5230' }); x.beginPath(); x.moveTo(-44, -4); x.quadraticCurveTo(0, -56, 44, -4); x.closePath(); x.fillStyle = RED; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); for (const a of [-16, 16]) p.line([[0, -30], [a, -5]], { w: 2 }); },
  home(x, p) { p.line([[-30, -4], [-30, 34], [30, 34], [30, -4]], { closed: true, fill: '#f6ead0' }); p.line([[-40, -2], [0, -38], [40, -2]], { closed: true, fill: '#c2603a' }); p.line(box(-8, 10, 16, 24), { closed: true, fill: '#6b4430', w: 2.5 }); p.line(box(14, 6, 10, 10), { closed: true, fill: '#a9cbd0', w: 2 }); p.line(box(-24, 6, 10, 10), { closed: true, fill: '#a9cbd0', w: 2 }); },
};
export function logo(x, key, px, py, size, tilt = 0) { x.save(); x.translate(px, py); x.rotate(tilt); x.scale(size / 100, size / 100); LOGO[key](x, pen(x)); x.restore(); }

// ---------- What's on it ----------
// key, name written under it, where the door is, then how far to push the logo off the door (west, south) on the wide sheet and on the tall one, and how big
export function sights(g) {
  const P = g.street.places, S = g.street.stores.spots, H = g.sites, v = (p) => (Array.isArray(p) ? { x: p[0], z: p[1] } : p), desk = g.valets[0].pos;
  return [
    { k: 'valet', at: { x: desk.x + 2.4, z: 12 }, w: [-46, 28, 70], t: [-40, 44, 74] },
    { k: 'luckys', at: P.luckysDoor, w: [14, 72, 146], t: [22, 122, 156] },
    { k: 'arroyos', at: P.arroyosDoor, w: [0, -86, 134], t: [0, -112, 146] },
    { k: 'honorbar', at: P.honorDoor, w: [-26, 74, 132], t: [-44, 124, 142] },
    { k: 'market', at: P.marketDoor, w: [2, 78, 118], t: [8, 122, 128] },
    { k: 'keaty', at: P.officeDoor, w: [38, 68, 112], t: [32, 122, 118] },
    { k: 'vault', name: 'Baja Vault', at: P.vaultDoor, w: [-70, 122, 116], t: [-60, 196, 126] },
    ...(g.roadwork.state.done ? [] : [{ k: 'works', name: 'Road crew', at: g.roadwork.spot(0, 0), w: [0, -116, 100], t: [0, -134, 112] }]), // they've filled it in and gone
    { k: 'gallery', name: 'Portico Gallery', at: v(S.gallery), w: [-16, 66, 110], t: [-30, 118, 112] },
    { k: 'local', at: v(g.street.local.hostAt), w: [-6, 66, 116], t: [-44, 122, 130] },
    { k: 'ups', name: 'The UPS Store', at: g.street.local.ups.door, w: [-20, 178, 92], t: [-44, 262, 100] },
    { k: 'point', at: g.street.point.pump, w: [22, 104, 112], t: [36, 146, 118] },
    { k: 'james', name: 'James', at: P.jamesDoor, w: [0, 74, 96], t: [0, 118, 104] },
    { k: 'faherty', at: P.fahertyDoor, w: [-34, 78, 122], t: [0, 122, 130] },
    { k: 'trelune', at: v(S.treLune), w: [14, 190, 124], t: [34, 268, 130] },
    { k: 'deli', name: 'Montesano Deli', at: v(S.deli), w: [-10, -92, 112], t: [-20, -124, 118] },
    { k: 'maddogs', name: 'Mad Dogs & Englishmen', at: g.street.maddogs.door, w: [-14, -84, 92], t: [-66, -140, 92] },
    { k: 'motors', name: 'Coast Village Motors', at: g.dealer.at, w: [-34, -168, 92], t: [14, -110, 92] },
    { k: 'homer', at: v(S.homer), w: [40, 78, 122], t: [44, 122, 130] },
    ...(H ? [['flat', [0, -78, 92], [20, -108, 98]], ['townhouse', [66, 116, 92], [84, 224, 98]], ['studio', [72, 66, 84], [78, 112, 86]]].map(([id, w, t]) => ({ k: 'home', id, at: H[id], w, t })) : []),
  ];
}

// ---------- Old paper ----------
export function base(x, p, W, H, tall, U, folds) {
  // Old paper: blotchy, darker at the edges, soft where it's been folded a hundred times
  x.save(); const edge = [], rag = (a0, b0, a1, b1) => { const n = Math.round(Math.hypot(a1 - a0, b1 - b0) / 16); for (let i = 0; i < n; i++) { const t = i / n, q = 3 + Math.abs(Math.sin(i * 0.37 + a0)) * 5 + rnd() * 5; edge.push([lerp(a0, a1, t) + (a0 === a1 ? (a0 ? -q : q) : 0), lerp(b0, b1, t) + (b0 === b1 ? (b0 ? -q : q) : 0)]); } }; rag(0, 0, W, 0); rag(W, 0, W, H); rag(W, H, 0, H); rag(0, H, 0, 0); p.trace(edge, true); x.clip();
  x.fillStyle = '#ecd6a4'; x.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { const a = rnd() * W, b = rnd() * H, r = rr(60, 300), q = x.createRadialGradient(a, b, 0, a, b, r), dark = rnd() < 0.55; q.addColorStop(0, dark ? `rgba(176, 124, 62, ${rr(0.05, 0.13)})` : `rgba(255, 244, 212, ${rr(0.1, 0.26)})`); q.addColorStop(1, 'rgba(236, 214, 164, 0)'); x.fillStyle = q; x.fillRect(a - r, b - r, r * 2, r * 2); }
  x.globalAlpha = 0.09; x.strokeStyle = '#7a4a22'; x.lineWidth = 1; for (let i = 0; i < 700; i++) { const a = rnd() * W, b = rnd() * H, q = rnd() * TAU, l = rr(6, 26); x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(q) * l, b + Math.sin(q) * l); x.stroke(); } x.globalAlpha = 1;
  const burn = (gx, gy, gw, gh, a0, b0, a1, b1) => { const q = x.createLinearGradient(a0, b0, a1, b1); q.addColorStop(0, 'rgba(112, 62, 22, .55)'); q.addColorStop(0.35, 'rgba(140, 84, 34, .2)'); q.addColorStop(1, 'rgba(140, 84, 34, 0)'); x.fillStyle = q; x.fillRect(gx, gy, gw, gh); }, B = 90 * U; burn(0, 0, W, B, 0, 0, 0, B); burn(0, H - B, W, B, 0, H, 0, H - B); burn(0, 0, B, H, 0, 0, B, 0); burn(W - B, 0, B, H, W, 0, W - B, 0);
  { const [a, b] = tall ? [880, 1790] : [640, 900]; x.strokeStyle = 'rgba(134, 74, 28, .2)'; for (const [r, w] of [[64, 7], [60, 2.500]]) { x.lineWidth = w; x.beginPath(); x.arc(a, b, r * U, 0.3, 5.6); x.stroke(); } } // somebody put a margarita down on it
  for (let i = 1; i < folds[0]; i++) { const a = W * i / folds[0]; x.fillStyle = 'rgba(96, 54, 22, .16)'; x.fillRect(a - 1.5, 0, 3, H); x.fillStyle = 'rgba(255, 246, 220, .4)'; x.fillRect(a + 1.5, 0, 3, H); } for (let i = 1; i < folds[1]; i++) { const b = H * i / folds[1]; x.fillStyle = 'rgba(96, 54, 22, .16)'; x.fillRect(0, b - 1.5, W, 3); x.fillStyle = 'rgba(255, 246, 220, .4)'; x.fillRect(0, b + 1.5, W, 3); }
  return edge;
}
export function compass(p, tall, U, a, b) {
  const r = 58 * U, N = tall ? 0 : -Math.PI / 2; p.spot(a, b, r * 0.72, null, 2); p.spot(a, b, r * 0.62, null, 1.2); for (let i = 0; i < 8; i++) { const t = N + i * TAU / 8, l = i % 2 ? 0.62 : 1, q = i % 2 ? 0.1 : 0.17, e = [a + Math.cos(t) * r * l, b + Math.sin(t) * r * l]; p.line([[a, b], [a + Math.cos(t + 0.6) * r * q, b + Math.sin(t + 0.6) * r * q], e], { closed: true, fill: INK, w: 1.5, j: 0.4 }); p.line([[a, b], [a + Math.cos(t - 0.6) * r * q, b + Math.sin(t - 0.6) * r * q], e], { closed: true, fill: CREAM, w: 1.5, j: 0.4 }); } p.text('N', a + Math.cos(N) * r * 1.28, b + Math.sin(N) * r * 1.28, `400 ${30 * U}px ${SIGN}`, { c: RED });
}

// ---------- The sheet ----------
export function drawSheet(g, C, folds) {
  seed = 11; const { W, H, tall, k, at, of } = C, c = canvas(W, H), x = c.getContext('2d'), p = pen(x), U = tall ? 1.3 : 1, R = g.street.road, D = g.street.circle;
  const edge = base(x, p, W, H, tall, U, folds);

  // Mountains to the north, the sea to the south
  x.save(); if (tall) { x.translate(W, 0); x.rotate(Math.PI / 2); } const LN = tall ? H : W, DP = tall ? W : H; // draws as if north were up either way
  for (const [y, h, n, a] of [[150, 84, 15, 0.45], [196, 62, 19, 0.75]]) for (let i = 0; i < n; i++) { const a0 = (i + rr(0.1, 0.9)) / n * (LN - 150) + 60, b0 = y * (tall ? 0.86 : 1) + rr(-8, 8), q = h * rr(0.75, 1.2), w = q * rr(1, 1.35); x.globalAlpha = a; p.line([[a0 - w, b0], [a0 - w * 0.4, b0 - q * 0.62], [a0 - w * 0.22, b0 - q * 0.55], [a0, b0 - q], [a0 + w * 0.3, b0 - q * 0.6], [a0 + w * 0.42, b0 - q * 0.66], [a0 + w, b0]], { w: 2.5, fill: 'rgba(226, 200, 150, .55)' }); for (let j = 1; j < 5; j++) p.line([[a0 + w * 0.1 * j, b0 - q * (1 - 0.19 * j)], [a0 + w * 0.17 * j - 6, b0 - q * (0.72 - 0.17 * j)]], { w: 1.5 }); }
  x.globalAlpha = 0.6; for (let r = 0; r < 4; r++) for (let i = 0; i < LN / 74; i++) { const a = i * 74 + (r % 2) * 37 + rr(-6, 6), b = DP - 34 - r * 25 * (tall ? 0.8 : 1); if (rnd() < 0.2 + r * 0.13) continue; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 9, b - 11, a + 18, b); x.quadraticCurveTo(a + 27, b - 11, a + 36, b); x.lineWidth = 2.2; x.strokeStyle = '#3d6474'; x.stroke(); } x.globalAlpha = 1;
  p.text(tall ? 'T H E   P A C I F I C' : 'T H E   P A C I F I C ,   A   B L O C K   T H A T   W A Y', LN * (tall ? 0.76 : 0.43), DP - (tall ? 118 : 138), font(HAND, 23 * U), { c: '#3d6474' }); x.restore();

  // Side street first, then the main road on top of it
  const strip = (path, s0, s1, st, half, w, fill) => { const a = [], b = []; for (let s = s0; s <= s1; s += st) { for (const [l, d] of [[a, half], [b, -half]]) { const q = path.at(s, d); l.push(path === R ? at(s, d) : of(q.x, q.z)); } } p.trace([...a, ...b.reverse()], true); x.fillStyle = fill; x.fill(); p.line(a, { w }); p.line(b, { w }); };
  strip(D, 8, D.length - 13, 12, 4.4, 2, 'rgba(214, 178, 118, .6)'); strip(R, 30, 1062, 12, 12.4, 1.4, 'rgba(250, 236, 200, .55)'); strip(R, 30, 1062, 12, 9, 3.2, '#d9bb84'); { const l = []; for (let s = 34; s < 1050; s += 5) l.push(at(s, 0)); x.setLineDash([16, 13]); x.lineWidth = 2.4; x.strokeStyle = '#fff3d3'; p.trace(l); x.stroke(); x.setLineDash([]); }
  for (const X of [-52, 8]) { const s = g.street.near(X); for (let d = -7.5; d <= 7.5; d += 2.5) { const a = at(s - 1.1, d), b = at(s + 1.1, d); p.line([a, b], { w: 5, c: CREAM, j: 0.3 }); } }
  // Every building really on the street
  for (const b of data.buildings) { const q = b.p.map(([a, z]) => R.project(a, z)); if (q.some((o) => Math.abs(o.d) < 12.6 && o.s > 40) || q.every((o) => o.s < 32) || q.some((o) => o.s > 720)) continue; const l = q.map((o) => at(o.s, o.d)), span = (i) => Math.max(...l.map((o) => o[i])) - Math.min(...l.map((o) => o[i])); if (Math.min(span(0), span(1)) < 20) continue; const m = l.reduce((a, o) => [a[0] + o[0] / l.length, a[1] + o[1] / l.length], [0, 0]); p.line(l, { closed: true, w: 2.4, c: 'rgba(74, 42, 23, .72)', fill: 'rgba(196, 128, 74, .24)' }); x.globalAlpha = 0.4; for (const o of l) p.line([o, [lerp(o[0], m[0], 0.62), lerp(o[1], m[1], 0.62)]], { w: 1.4 }); x.globalAlpha = 1; }
  // Trees wherever there's room
  for (let i = 0; i < 190; i++) { const s = rr(40, 700), sd = rnd() < 0.5 ? -1 : 1, d = sd * (rnd() < 0.35 ? rr(12.6, 13.6) : rr(20, 74)), [a, b] = at(s, d), q = rr(5, 9) * U; if (data.buildings.some((o) => { const P = o.p.map(([m, z]) => R.project(m, z)); return s > Math.min(...P.map((e) => e.s)) - 3 && s < Math.max(...P.map((e) => e.s)) + 3 && d > Math.min(...P.map((e) => e.d)) - 3 && d < Math.max(...P.map((e) => e.d)) + 3; }) && Math.abs(d) > 14) continue; if (rnd() < 0.3) { for (let j = 0; j < 6; j++) { const t = j / 6 * TAU + rnd(); p.line([[a, b], [a + Math.cos(t) * q * 1.3, b + Math.sin(t) * q * 1.3]], { w: 1.8, c: '#5f7340', j: 0.5 }); } } else p.spot(a, b, q, 'rgba(126, 148, 74, .55)', 1.6); }

  // Names on the roads
  const label = (t, s, d, size, o) => { const a = at(s - 6, d), b = at(s + 6, d), e = at(s, d); let r = Math.atan2(a[1] - b[1], a[0] - b[0]); if (tall) r = r > 0 ? r - Math.PI : r; p.text(t, ...e, `400 ${size * U}px ${SIGN}`, { rot: r, ...o }); };
  label('COAST VILLAGE ROAD', 256, 0, 23, { c: INK, halo: '#d9bb84', sp: 3 }); label('COAST VILLAGE ROAD', 530, 0, 20, { c: INK, halo: '#d9bb84', sp: 2 });
  // Logos: a dotted line back to the door, the drawing, the name
  const L = (C.sights = sights(g)); for (const q of L) { const o = tall ? q.t : q.w, d = (q.door = of(q.at.x, q.at.z)), [a, b] = (q.xy = C.off(d, o[0], o[1])); q.size = o[2]; if (q.k !== 'valet') { x.setLineDash([3, 9]); x.lineCap = 'round'; x.lineWidth = 4; x.strokeStyle = RED; x.beginPath(); x.moveTo(...d); x.lineTo(a, b); x.stroke(); x.setLineDash([]); } }
  for (const q of L) { const [a, b] = q.xy, r = q.size, halo = x.createRadialGradient(a, b, r * 0.3, a, b, r * 0.72); halo.addColorStop(0, 'rgba(244, 226, 184, .95)'); halo.addColorStop(1, 'rgba(244, 226, 184, 0)'); x.fillStyle = halo; x.fillRect(a - r, b - r, r * 2, r * 2); logo(x, q.k, a, b, r, rr(-0.05, 0.05)); if (q.name) p.text(q.name, a, b + r * 0.6, `400 ${22 * U}px ${SIGN}`, { halo: '#efdcae', sp: 1 }); }

  // Title, compass, and the edge of the known world
  const T = tall ? [W / 2, 150] : [W - 330, 905]; { const w = 250 * (tall ? 1.42 : 1), h = 56 * U; p.line([[T[0] - w, T[1] - h * 0.55], [T[0] - w - 46, T[1] - h * 0.2], [T[0] - w - 26, T[1] + h * 0.3], [T[0] - w - 46, T[1] + h * 0.85], [T[0] - w, T[1] + h * 0.6]], { closed: true, fill: '#d9b878' }); p.line([[T[0] + w, T[1] - h * 0.55], [T[0] + w + 46, T[1] - h * 0.2], [T[0] + w + 26, T[1] + h * 0.3], [T[0] + w + 46, T[1] + h * 0.85], [T[0] + w, T[1] + h * 0.6]], { closed: true, fill: '#d9b878' }); p.line(box(T[0] - w, T[1] - h, w * 2, h * 2), { closed: true, fill: '#f6e7c0', w: 4 }); p.line(box(T[0] - w + 9, T[1] - h + 9, w * 2 - 18, h * 2 - 18), { closed: true, w: 1.5 }); p.text('COAST VILLAGE', ...[T[0], T[1] - 15 * U], `400 ${46 * U}px ${SIGN}`, { sp: 3 }); p.text('and everyone on it, as we speak', T[0], T[1] + 27 * U, font(HAND, 24 * U), {}); }
  compass(p, tall, U, ...(tall ? [140, 1810] : [185, 880]));
  { const e = at(1066, 0), w = at(30, 0), F = font(HAND, 22 * U), two = (a, b, m, n) => { p.text(a, m, n - 13 * U, F, { c: FAINT }); p.text(b, m, n + 13 * U, F, { c: FAINT }); }; if (tall) { p.text('here be realtors', e[0], e[1] - 30, F, { c: FAINT }); p.text('to the roundabout', w[0], w[1] + 34, F, { c: FAINT }); } else { two('here be', 'realtors', e[0] - 62, e[1]); two('to the', 'roundabout', w[0] + 72, w[1]); } }
  x.restore(); x.lineWidth = 3; x.strokeStyle = 'rgba(92, 50, 20, .6)'; p.trace(edge, true); x.stroke(); return c;
}

// ---------- Everything that moves ----------
// One sheet of stamps for cars, footprints and name ribbons, filled in as they're needed
export function createStamps(size = 1024) {
  const c = canvas(size, size), x = c.getContext('2d'), p = pen(x), got = new Map(), S = { canvas: c, version: 0 }; let ax = 4, ay = 4, row = 0;
  S.get = (key, w, h, draw) => { let q = got.get(key); if (q) return q; if (ax + w + 4 > size) { ax = 4; ay += row + 4; row = 0; } if (ay + h > size) return got.values().next().value; q = { x: ax, y: ay, w, h }; ax += w + 4; row = Math.max(row, h); x.save(); x.beginPath(); x.rect(q.x, q.y, w, h); x.clip(); x.translate(q.x + w / 2, q.y + h / 2); draw(x, p); x.restore(); got.set(key, q); S.version++; return q; };
  // Cars seen from above, pointing right, in their own color
  S.car = (type, color) => S.get(`car ${type} ${color}`, 62, 34, () => { const big = ['gwagon', 'range', 'x5m'].includes(type), l = type === 'trolley' ? 29 : big ? 24 : 25, w = type === 'trolley' ? 13 : 11.5; if (type === 'cybertruck') { p.line([[-l, -w], [l - 5, -w], [l, 0], [l - 5, w], [-l, w]], { closed: true, fill: color, j: 0.3 }); p.line(box(-l + 3, -w + 3.5, 22, w * 2 - 7), { closed: true, fill: '#6b6f73', w: 2, j: 0.3 }); p.line([[3, -w + 3], [14, 0], [3, w - 3]], { closed: true, fill: '#33302e', w: 2, j: 0.3 }); return; }
    if (type === 'trolley') { p.line(box(-l, -w, l * 2, w * 2), { closed: true, fill: '#b8322c', j: 0.3 }); p.line(box(-l + 4, -w + 4, l * 2 - 12, w * 2 - 8), { closed: true, fill: CREAM, w: 2, j: 0.3 }); for (let i = 0; i < 4; i++) p.line([[-19 + i * 11, -w + 4], [-19 + i * 11, w - 4]], { w: 1.8, j: 0.2 }); return; }
    p.line([[-l, -w + 3], [-l + 4, -w], [l - 8, -w], [l, -w + 5], [l, w - 5], [l - 8, w], [-l + 4, w], [-l, w - 3]], { closed: true, fill: color, j: 0.3 }); p.line(big ? box(-l + 5, -w + 3, 30, w * 2 - 6) : [[-14, -w + 3], [6, -w + 3], [10, 0], [6, w - 3], [-14, w - 3]], { closed: true, fill: '#33302e', w: 1.8, j: 0.2 }); if (!['jaguar', 'targa', 'pagoda'].includes(type)) p.line(box(big ? -l + 9 : -10, -w + 5, big ? 19 : 12, w * 2 - 10), { closed: true, fill: color, w: 1.5, j: 0.2 }); });
  S.foot = (left) => S.get('foot' + left, 22, 14, () => { const s = left ? 1 : -1; x.fillStyle = INK; x.beginPath(); x.ellipse(3.500, s * 0.8, 5.500, 3.600, s * 0.12, 0, TAU); x.fill(); x.beginPath(); x.ellipse(-6.500, 0, 3, 2.700, 0, 0, TAU); x.fill(); });
  S.paw = () => S.get('paw', 16, 14, () => { x.fillStyle = INK; x.beginPath(); x.ellipse(-2, 0, 3.200, 3.600, 0, 0, TAU); x.fill(); for (const [a, b] of [[2, -4], [4.500, -1.500], [4.500, 1.500], [2, 4]]) { x.beginPath(); x.arc(a, b, 1.500, 0, TAU); x.fill(); } });
  // A ribbon with somebody's name on it
  S.name = (t, me, U = 1) => { const n = 25 * U; x.font = font(HAND, n); const w = Math.ceil(x.measureText(t).width + 44 * U), h = Math.ceil(40 * U); return S.get(`name ${t} ${me} ${U}`, w + 6, h + 6, () => { const a = w / 2, b = h * 0.36; p.line([[-a, -b], [a, -b], [a - 9 * U, 0], [a, b], [-a, b], [-a + 9 * U, 0]], { closed: true, fill: me ? '#c8481c' : '#f8ebc8', w: 2.4, j: 0.4 }); p.text(t, 0, 1, font(HAND, n), { c: me ? '#fff6df' : INK }); }); };
  S.bike = (color) => S.get(`bike ${color}`, 40, 18, () => { p.line([[-15, 0], [15, 0]], { w: 5, c: color, j: 0.3 }); for (const a of [-13, 13]) p.line([[a - 5, 0], [a + 5, 0]], { w: 5, j: 0.2 }); p.line([[8, -6], [8, 6]], { w: 2.5, j: 0.3 }); });
  S.wagon = (front) => S.get('wagon' + front, 44, 26, () => { p.line(front ? [[-17, -8], [8, -8], [18, 0], [8, 8], [-17, 8]] : box(-18, -8, 36, 16), { closed: true, fill: front ? '#2f5f8a' : '#d8dde0', w: 2.6, j: 0.3 }); p.line([[-14, 0], [front ? 8 : 14, 0]], { w: 3, c: front ? '#d8dde0' : '#2f5f8a', j: 0.2 }); });
  S.foil = () => S.get('foil', 48, 28, () => { p.line([[-20, 0], [-12, -6], [12, -6], [21, 0], [12, 6], [-12, 6]], { closed: true, fill: '#f8ebc8', w: 2.6, j: 0.3 }); p.line([[-8, 0], [10, 0]], { w: 2, c: RED, j: 0.2 }); for (const s of [-1, 1]) p.line([[-14, s * 10], [4, s * 11]], { w: 1.8, c: '#3d6474', j: 0.4 }); });
  S.me = () => S.get('me', 52, 46, () => p.line([[21, 0], [-17, -17], [-9, 0], [-17, 17]], { closed: true, fill: '#ff6a1a', w: 4, j: 0.3 }));
  S.pal = () => S.get('pal', 52, 46, () => p.line([[21, 0], [-17, -17], [-9, 0], [-17, 17]], { closed: true, fill: '#2f7fc4', w: 4, j: 0.3 })); // somebody else who's really playing
  S.sack = () => S.get('sack', 34, 38, () => { p.line([[-5, -10], [-9, -15], [0, -12], [9, -15], [5, -10], [12, 3], [9, 13], [-9, 13], [-12, 3]], { closed: true, fill: '#e2bd6e', w: 3, j: 0.3 }); p.text('$', 0, 3, font(HAND, 17), { c: '#2f6b2c' }); });
  S.cross = () => S.get('cross', 50, 50, () => { for (const [c0, w] of [[CREAM, 15], [RED, 9]]) { x.strokeStyle = c0; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(-15, -14); x.lineTo(15, 15); x.moveTo(15, -15); x.lineTo(-14, 14); x.stroke(); } });
  S.yours = () => S.get('yours', 60, 60, () => { x.beginPath(); x.moveTo(0, 21); x.bezierCurveTo(-34, -4, -18, -30, 0, -12); x.bezierCurveTo(18, -30, 34, -4, 0, 21); x.closePath(); x.fillStyle = '#d8322a'; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); });
  S.space = () => S.get('space', 44, 44, () => p.line(box(-16, -16, 32, 32), { closed: true, w: 7, c: '#ff7a1a', j: 0.4 }));
  return S;
}
