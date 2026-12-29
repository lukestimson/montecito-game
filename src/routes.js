// Finds the way along the coast's streets, on the right-hand side, for anything that has to get somewhere: traffic, bikes, the car being tested.
import { ROADS } from './coast.js';
import { FREEWAY } from './roundabout.js';

const nodes = new Map(), N = []; // every point of every street that something can turn at
const node = (p) => { const k = `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`; let n = nodes.get(k); if (n === undefined) { n = N.length; nodes.set(k, n); N.push({ x: p[0], z: p[1], y: p[2], to: [] }); } return n; };
const link = (a, b, k, d) => N[a].to.push({ b, k, d, L: Math.hypot(N[a].x - N[b].x, N[a].z - N[b].z) || 0.01 });
for (const r of ROADS) { const n = r.P.map(node); for (let i = 1; i < n.length; i++) { const side = r.one ? 0 : r.k === 'b' ? r.w * 0.5 : r.w * 0.47; link(n[i - 1], n[i], r.k, side); if (!r.one) link(n[i], n[i - 1], r.k, side); } }
// The 101 through town is drawn in roundabout.js: join its two sides to the rest
{ const side = (d) => FREEWAY.map((p, i) => { const a = FREEWAY[Math.max(0, i - 1)], b = FREEWAY[Math.min(FREEWAY.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d, -5.55]; });
  const end = (p, last) => { let b, bd = 1e9; for (const r of ROADS) if (r.k === 'f') { const q = r.P[last ? r.P.length - 1 : 0], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; b = q; } } return node(b); };
  for (const P of [side(7.5), side(-7.5).reverse()]) { const n = [end(P[0], true), ...P.slice(1, -1).map(node), end(P[P.length - 1], false)]; for (let i = 1; i < n.length; i++) link(n[i - 1], n[i], 'f', 0); } }

const INTO = new Map(); for (const n of N) for (const e of n.to) INTO.set(e.b, [...(INTO.get(e.b) || []), e.k]);
const closest = (x, z, kinds, leaving) => { let b = 0, bd = 1e9; N.forEach((n, i) => { if (leaving ? !n.to.some((e) => kinds.includes(e.k)) : !INTO.get(i)?.some((k) => kinds.includes(k))) return; const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; b = i; } }); return b; };
// From one spot to another along these kinds of street: points with a height, a lane to the right of the middle
export function route(from, to, kinds = 'acs', { cost = {}, lane = true } = {}) {
  const A = closest(...from, kinds, true), B = closest(...to, kinds), D = new Float64Array(N.length).fill(1e9), prev = new Int32Array(N.length).fill(-1), via = [], heap = [[0, A]]; D[A] = 0;
  while (heap.length) { let m = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[m][0]) m = i; const [d, n] = heap.splice(m, 1)[0]; if (n === B) break; if (d > D[n]) continue; for (const e of N[n].to) { if (!kinds.includes(e.k)) continue; const q = d + e.L * (cost[e.k] || 1); if (q < D[e.b]) { D[e.b] = q; prev[e.b] = n; via[e.b] = e; heap.push([q, e.b]); } } }
  if (prev[B] < 0) return null; const P = []; for (let n = B; n >= 0; n = prev[n]) { P.unshift([N[n].x, N[n].z, N[n].y, via[n]?.d ?? null]); if (n === A) break; } if (P.length > 1) P[0][3] = P[1][3];
  if (!lane) return P.map((p) => p.slice(0, 3));
  return P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = ((p[3] ?? 0) + (P[i + 1]?.[3] ?? p[3] ?? 0)) / 2; return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d, p[2]]; });
}
// A line of points as something to move along
export class Line {
  constructor(P, loop = false) { const Q = [P[0]]; for (const p of P.slice(1)) if (Math.hypot(p[0] - Q[Q.length - 1][0], p[1] - Q[Q.length - 1][1]) > 0.6) Q.push(p); if (loop) Q.push(Q[0]); this.P = Q; this.loop = loop; this.S = [0]; for (let i = 1; i < Q.length; i++) this.S.push(this.S[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); this.L = this.S[Q.length - 1]; }
  // Eased round the corners by looking a little way either side. d: to the right
  at(s, d = 0, r = 2.5, o = {}) { const a = this.raw(s - r), b = this.raw(s + r), m = this.raw(s), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; o.tx = (b[0] - a[0]) / l; o.tz = (b[1] - a[1]) / l; o.x = (a[0] + b[0] + m[0] * 2) / 4 - o.tz * d; o.z = (a[1] + b[1] + m[1] * 2) / 4 + o.tx * d; o.y = (a[2] + b[2] + m[2] * 2) / 4; o.up = (b[2] - a[2]) / l; return o; }
  raw(s) { const { S, P, L } = this; if (this.loop) s = ((s % L) + L) % L; else s = Math.min(L, Math.max(0, s)); let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const k = (s - S[a]) / (S[b] - S[a] || 1), p = P[a], q = P[b]; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]; }
  near(x, z) { let b = 0, bd = 1e9; for (let i = 0; i < this.P.length; i++) { const d = (this.P[i][0] - x) ** 2 + (this.P[i][1] - z) ** 2; if (d < bd) { bd = d; b = i; } } return { s: this.S[b], d: Math.sqrt(bd) }; }
}
