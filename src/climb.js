// What you can bump into, land on and climb once your feet leave the ground. It reads the very shapes that get drawn, so
// anything you can see has a top, an edge and an underside, and there is nothing in the way where you see nothing.
// Down on the ground the simple outlines in street.js still do the work.
const CELL = 3, key = (i, j) => i * 100003 + j, cells = new Map(), pieces = [];
export const BODY = 1.5, STEP = 0.36; // how much of you has to fit, and how high you step without jumping

// Remember every piece of a batch: geo is the list merged in order
export function solid(list, geo) {
  const P = geo.attributes.position.array; let at = 0;
  for (const g of list) {
    const n = g.attributes.position.count * 3, o = at; at += n; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = o; i < o + n; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    if (Math.max(x1 - x0, y1 - y0, z1 - z0) < 0.2 || (y1 < 0.3 && y0 > -0.3) || Math.max(x1 - x0, z1 - z0) > 400) continue; // bulbs and buttons, paving, the ground itself
    const d = g.userData.down, Q = d ? P.slice(o, o + n) : P; if (d) { for (let i = 1; i < n; i += 3) Q[i] -= d; y0 -= d; y1 -= d; } // it stands on the road, which is only drawn lower
    const p = { P: Q, o: d ? 0 : o, n, x0, x1, y0, y1, z0, z1, soft: !!g.userData.soft && y1 > 1.7 }; pieces.push(p); // leaves overhead give way, a hedge doesn't
    for (let i = Math.floor((x0 - 0.35) / CELL); i <= Math.floor((x1 + 0.35) / CELL); i++) for (let j = Math.floor((z0 - 0.35) / CELL); j <= Math.floor((z1 + 0.35) / CELL); j++) { const k = key(i, j), l = cells.get(k); l ? l.push(p) : cells.set(k, [p]); }
  }
}
const NONE = [], near = (x, z) => cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || NONE;

// Every face straight above or below a point: fn(height, which way it faces: up is positive, 1 for flat, near 0 for a wall)
function plumb(x, z, lo, hi, leaves, fn) {
  for (const p of near(x, z)) {
    if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1 || p.y0 > hi || p.y1 < lo || (p.soft && !leaves)) continue; const P = p.P;
    for (let i = p.o, e = p.o + p.n; i < e; i += 9) {
      const ax = P[i] - x, az = P[i + 2] - z, bx = P[i + 3] - x, bz = P[i + 5] - z, cx = P[i + 6] - x, cz = P[i + 8] - z, u = bx * cz - bz * cx, v = cx * az - cz * ax, w = ax * bz - az * bx; if (!((u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0))) continue;
      const s = u + v + w; if (Math.abs(s) < 1e-7) continue; const y = (P[i + 1] * u + P[i + 4] * v + P[i + 7] * w) / s; if (y < lo || y > hi) continue;
      const ex = P[i + 3] - P[i], ey = P[i + 4] - P[i + 1], ez = P[i + 5] - P[i + 2], fx = P[i + 6] - P[i], fy = P[i + 7] - P[i + 1], fz = P[i + 8] - P[i + 2], nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; fn(y, ny / (Math.hypot(nx, ny, nz) || 1));
    }
  }
}
// The highest thing to stand on here, no higher than max
export function top(x, z, max, min = -9) { let t = -99; plumb(x, z, min, max, true, (y, n) => { if (n > 0.3 && y > t) t = y; }); return t; }
// The same under your feet, toes included, so a wall top or a railing holds you
export function footing(x, z, max) { let t = top(x, z, max); if (t < max - 0.75) for (const [a, b] of TOES) { const q = top(x + a, z + b, max); if (q > t) t = q; } return t; }
const TOES = [[0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]];
// The first underside between two heights
export function lid(x, z, a, b) { let t = 99; plumb(x, z, a, b, false, (y, n) => { if (n < -0.2 && y < t) t = y; }); return t; }
// Is this point inside something? Going up from inside a solid you leave through one more top than underside
export function inside(x, z, y) { let n = 0; plumb(x, z, y, 60, false, (_, f) => { if (Math.abs(f) > 0.05) n += Math.sign(f); }); return n > 0; }

// ---------- Your body as an upright cylinder ----------
const poly = new Float64Array(30), out = { d: 0, x: 0, z: 0 };
function clip(src, n, y, sgn, dst) { let m = 0; for (let i = 0, j = n - 1; i < n; j = i++) { const a = (src[j * 3 + 1] - y) * sgn, b = (src[i * 3 + 1] - y) * sgn; if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); for (let k = 0; k < 3; k++) dst[m * 3 + k] = src[j * 3 + k] + (src[i * 3 + k] - src[j * 3 + k]) * t; m++; } if (b >= 0) { for (let k = 0; k < 3; k++) dst[m * 3 + k] = src[i * 3 + k]; m++; } } return m; }
const A = new Float64Array(9), B = new Float64Array(30);
// The nearest thing touching a cylinder: how far off, and where. Null when there's room
export function touch(x, z, r, y0, y1) {
  let best = r; for (const p of near(x, z)) {
    if (p.soft || x + r < p.x0 || x - r > p.x1 || z + r < p.z0 || z - r > p.z1 || p.y0 > y1 || p.y1 < y0) continue; const P = p.P;
    for (let i = p.o, e = p.o + p.n; i < e; i += 9) {
      const ay = P[i + 1], by = P[i + 4], cy = P[i + 7]; if ((ay < y0 && by < y0 && cy < y0) || (ay > y1 && by > y1 && cy > y1)) continue; const ax = P[i], bx = P[i + 3], cx = P[i + 6]; if (Math.min(ax, bx, cx) > x + best || Math.max(ax, bx, cx) < x - best) continue; const az = P[i + 2], bz = P[i + 5], cz = P[i + 8]; if (Math.min(az, bz, cz) > z + best || Math.max(az, bz, cz) < z - best) continue;
      for (let k = 0; k < 9; k++) A[k] = P[i + k]; let n = clip(A, 3, y0, 1, B); if (n) n = clip(B, n, y1, -1, poly); if (!n) continue;
      let pos = false, neg = false, area = 0; for (let a = 0, b = n - 1; a < n; b = a++) {
        const qx = poly[b * 3], qz = poly[b * 3 + 2], vx = poly[a * 3] - qx, vz = poly[a * 3 + 2] - qz, L = vx * vx + vz * vz, t = L ? Math.max(0, Math.min(1, ((x - qx) * vx + (z - qz) * vz) / L)) : 0, sx = qx + vx * t, sz = qz + vz * t, d = Math.hypot(x - sx, z - sz), s = vx * (z - qz) - vz * (x - qx); if (s > 1e-9) pos = true; else if (s < -1e-9) neg = true; area += qx * poly[a * 3 + 2] - poly[a * 3] * qz; if (d < best) { best = d; out.x = sx; out.z = sz; }
      }
      if (Math.abs(area) > 1e-4 && pos !== neg) { out.d = 0; return out; } // right through the middle of you
    }
  }
  if (best >= r) return null; out.d = best; return out;
}
// Does a straight step at this height go through a face?
function through(x0, z0, x1, z1, y) {
  const dx = x1 - x0, dz = z1 - z0; if (Math.abs(dx) + Math.abs(dz) < 1e-6) return false; const l0 = near(x0, z0), l1 = near(x1, z1), xa = Math.min(x0, x1), xb = Math.max(x0, x1), za = Math.min(z0, z1), zb = Math.max(z0, z1);
  for (const l of l0 === l1 ? [l0] : [l0, l1]) for (const p of l) {
    if (p.soft || p.y0 > y || p.y1 < y || xb < p.x0 || xa > p.x1 || zb < p.z0 || za > p.z1) continue; const P = p.P;
    for (let i = p.o, e = p.o + p.n; i < e; i += 9) {
      let n = 0, ax = 0, az = 0, bx = 0, bz = 0; for (let j = 0, k = 6; j < 9; k = j, j += 3) { const h0 = P[i + k + 1] - y, h1 = P[i + j + 1] - y; if ((h0 >= 0) === (h1 >= 0)) continue; const t = h0 / (h0 - h1), x = P[i + k] + (P[i + j] - P[i + k]) * t, z = P[i + k + 2] + (P[i + j + 2] - P[i + k + 2]) * t; if (n++) { bx = x; bz = z; } else { ax = x; az = z; } } if (n < 2) continue;
      const s0 = dx * (az - z0) - dz * (ax - x0), s1 = dx * (bz - z0) - dz * (bx - x0); if (s0 > 0 === s1 > 0) continue; const ex = bx - ax, ez = bz - az, t0 = ex * (z0 - az) - ez * (x0 - ax), t1 = ex * (z1 - az) - ez * (x1 - ax); if (t0 > 0 !== t1 > 0) return true;
    }
  } return false;
}
// Slide a step along whatever is in the way. Says whether anything was. Squeezed from two sides you stay put: never through a wall
export function slide(pos, x0, z0, r = 0.3) {
  const a = pos.y + STEP, b = pos.y + BODY - 0.12, back = () => { pos.x = x0; pos.z = z0; return true; }; let bumped = false;
  for (let i = 0; i < 4; i++) { const h = touch(pos.x, pos.z, r, a, b); if (!h) break; bumped = true; if (h.d < 1e-3) break; const k = Math.min(0.25, r - h.d + 0.002) / h.d; pos.x += (pos.x - h.x) * k; pos.z += (pos.z - h.z) * k; }
  for (const h of [0.45, 0.9, 1.3]) if (through(x0, z0, pos.x, pos.z, pos.y + h) && !inside(x0, z0, pos.y + h)) return back();
  if (bumped) { const now = touch(pos.x, pos.z, r - 0.04, a, b); if (now) { const d = now.d, was = touch(x0, z0, r - 0.04, a, b); if (!was || (was.d > d && was.d > 1e-3)) return back(); } } return bumped;
}
// Room to stand with your feet at y
export const fits = (x, z, y, r = 0.24) => !touch(x, z, r, y + STEP, y + BODY);
export const stats = () => ({ pieces: pieces.length, cells: cells.size });
