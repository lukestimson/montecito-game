// How people share a sidewalk: they see each other coming, step around, and stop to look at whoever walks into them.
import { collide } from './street.js';
import { angDiff, clamp, lerp, rr } from './geo.js';

const LO = 8.45, STEP = 0.3, N = 18, ME = 0.34; // places to walk, side by side, from the gutter to the shop fronts
const rows = new Map(), spot = { x: 0, y: 0, z: 0 };
// Which of those places are taken by trees, lamps, tables and walls, looked up once per stretch of sidewalk
function row(road, side, s) {
  const i = Math.round(s / 0.6), k = i * 2 + (side > 0 ? 1 : 0), now = performance.now(); let r = rows.get(k); if (r && now - r.t < 30000) return r.a;
  const a = []; for (let j = 0; j < N; j++) { const q = road.at(i * 0.6, side * (LO + j * STEP)); spot.x = q.x; spot.y = 0; spot.z = q.z; collide(spot, 0.27); a.push(Math.hypot(spot.x - q.x, spot.z - q.z) > 0.03); } rows.set(k, { a, t: now }); return a;
}
const cell = (d) => clamp(Math.round((d - LO) / STEP), 0, N - 1);

export function createCrowd(npcs) {
  const road = npcs.st.road, things = []; let n = 0;
  // Everything on the sidewalk to walk around: d how far out from the middle of the road (and now, if it's still on its way there), r half its width, l half its length, v its speed along the road, far how early to react
  const thing = (o, s, d, side, r, l, v, far, now = d) => { const q = (things[n++] ||= {}); q.o = o; q.s = s; q.d = d; q.side = side; q.r = r; q.l = l; q.v = v; q.far = far; q.now = now; };
  function gather(g, pr) {
    n = 0; const pl = g.player.pos; if (Math.abs(pr.d) > 7.5 && pl.y < 1.2 && !g.ride) thing('you', pr.s, Math.abs(pr.d), Math.sign(pr.d), 0.34, 0.34, 0, 3.4);
    const D = g.driving || g.scoot?.D; if (D && Math.abs(pr.d) > 6.2) { const e = road.at(pr.s, 0); thing(D, pr.s, Math.abs(pr.d), Math.sign(pr.d), D.car.hw + 0.3, D.car.half + 0.25, D.v * (Math.sin(D.a) * e.tx + Math.cos(D.a) * e.tz), 15); }
    for (const k of npcs.about) { const W = npcs.guests[k]; for (const p of [...W.keep?.(g) || [], ...(W.mom ? [W.mom.pos] : []), ...(k === 'tanto' ? [npcs.tanto.group.position] : [])]) { const q = road.project(p.x, p.z); thing(W, q.s, Math.abs(q.d), Math.sign(q.d), 0.42, 0.45, 0, 5); } }
    for (const e of npcs.list) {
      if (e.kind === 'stroller') thing(e, e.s - e.dir * (0.2 + e.file * 1.35), e.mid, e.side, e.half, 1.3 + e.file * 1.35, e.dir * e.v, 12); else if (e.kind === 'dogs') thing(e, e.s, Math.abs(e.d), Math.sign(e.d), 1.5, 1.5, e.dir * 1.25, 9);
      else if (e.kind === 'car') { if (e.near) thing(e, e.s, 11.2, e.side, 1.35, 2.9, e.dir * 5, 17, e.at); }
      else if (e.cameo && e.cameo !== 'gene') { const q = road.project(e.root.position.x, e.root.position.z); if (Math.abs(q.d) < 15) thing(e, q.s, Math.abs(q.d), Math.sign(q.d), e.cameo === 'rob' ? 1.35 : e.cameo === 'ellen' ? 0.75 : 0.4, 0.7, 0, 6); }
    }
    const T = npcs.tbone; if (T?.on && T.mode && Math.abs(T.d) > 7) thing(T, T.s, Math.abs(T.d), Math.sign(T.d), 0.45, 1.1, 0, 5); // pulled over to say hello
    const C = npcs.charlie; if (C?.on && C.stop && Math.abs(C.d) > 7) thing(C, C.s, Math.abs(C.d), Math.sign(C.d), 0.45, 1.15, 0, 5); else if (C?.out) { const q = road.project(C.where.x, C.where.z); if (Math.abs(q.d) > 7 && Math.abs(q.d) < 15) thing(C, q.s, Math.abs(q.d), Math.sign(q.d), 0.4, 0.4, 0, 4); }
    for (const w of npcs.walkers) if (w.o) thing(w, w.s, w.o, w.side, ME, ME, w.dir * (w.v ?? w.sp), 4);
  }
  // A car coming down the sidewalk: some people leap clear, and some are on their phone
  const late = (w, q) => q.o.mine && Math.abs(q.v) > 2.4 && !(w.nimble ??= Math.random() < 0.4);
  // Pick a place to walk that's clear ahead, close to where they already are, passing on the right when it's a toss-up
  function plan(w, home) {
    const A = []; for (let k = 0; k < 7; k++) A.push(row(road, w.side, w.s + w.dir * k * 0.6)); let best = 1e9, goal = w.o, open = false, rush = false, tightly = false;
    for (let i = 0; i < N; i++) {
      const d = LO + i * STEP; let c = Math.abs(d - w.o) + Math.abs(d - home) * 0.22 + (d < 9.3 ? 2.2 : 0) - (Math.abs(d - (w.goal ?? home)) < 0.16 ? (w.tightly ? 1.6 : 0.4) : 0), clear = true;
      for (let k = 0; k < 7; k++) if (A[k][i]) { c += 26 - k * 3; if (k < 4) clear = false; break; }
      for (let j = 0; j < n; j++) { const q = things[j]; if (q.o === w || q.side !== w.side || late(w, q)) continue; const rel = (q.s - w.s) * w.dir; if (rel < -q.l - 0.35 || rel > q.far) continue; const you = q.o === 'you', gap = q.r + ME + (you ? 0.3 : 0.12) - Math.abs(d - q.d); if (gap <= 0) continue; if (q.v * w.dir > w.sp * 0.95) continue; /* walking off ahead of us */ c += (9 + gap * 9) * (1 - Math.max(0, rel) / (q.far * 1.4)) + (d - q.d) * w.side * w.dir * 0.3; clear = false; if (q.r > 0.8) tightly = true; if (Math.abs(q.v) > 3 && rel < 15) rush = true; }
      if (c < best) { best = c; goal = d; open = clear; }
    }
    w.goal = goal; w.open = open; w.tightly = tightly; if (w.rush && !rush) w.fume = 1.5; w.rush = rush;
  }
  // Stopped, facing you: a look the first time, folded arms the second, and the third time they give up and go the other way
  function update(dt, g, ps, pr, busy) {
    const pl = g.player.pos; gather(g, pr); const live = g.control && pl.y < 1.2 && !g.ride;
    for (const w of npcs.walkers) {
      if (w.down) continue; w.o ??= w.d; w.v ??= w.sp; w.lv ??= 0; const at = (w.s - ps) * w.dir, near = Math.abs(w.s - ps) < 62, h0 = npcs.heading(road, w.s, w.side * w.o, w.dir), dx = pl.x - h0.x, dz = pl.z - h0.z, dist = Math.hypot(dx, dz); w.a ??= h0.a;
      w.calm = Math.max(0, (w.calm || 0) - dt); if (!w.calm && !w.st) w.n = 0; const ahead = -at, over = Math.abs(w.o - Math.abs(pr.d)) < 0.62 && pr.d * w.side > 0;
      // Walked into, or finding you square in the way
      if (live && !w.st && (dist < 0.8 || (ahead > 0 && ahead < 1.25 && over && !w.open))) { w.n = (w.n || 0) + 1; w.st = 1; w.t = 0; w.calm = 9; w.dur = [rr(1.5, 2.1), rr(1.8, 2.3), 1.7][Math.min(2, w.n - 1)]; w.jolt = dist < 0.8 ? 1 : 0; }
      if (w.st && !live) w.st = 0;
      let v = 0, lat = 0, look = 0;
      if (w.st === 1) {
        w.t += dt; if (w.t > w.dur || (dist > 2.7 && w.t > 0.7)) { w.st = 2; w.t = 0; if (w.n >= 3) { w.dir = -w.dir; w.n = 0; w.goal = undefined; } }
      } else if (w.st === 2) { w.t += dt; if (w.t > 1.5) w.st = 0; }
      if (w.st !== 1) {
        w.fume = Math.max(0, (w.fume || 0) - dt); const wait = w.fume > 0 || busy && w.side * pr.d > 0 && at < -4.6 && at > -9; if (near) { if ((w.tick = (w.tick ?? Math.random() * 0.12) - dt) <= 0) { w.tick = 0.12; plan(w, w.d); } } else { w.goal = w.d; w.open = true; }
        v = wait ? 0 : w.sp; if (near) { for (let j = 0; j < n; j++) { const q = things[j]; if (q.o === w || q.side !== w.side || late(w, q)) continue; const rel = (q.s - w.s) * w.dir; if (rel < 0 || rel > 4 || Math.abs(w.o - q.d) > q.r + ME - 0.02) continue; v = Math.min(v, clamp((rel - q.l - ME - 0.12) * 1.5, 0, w.sp) + Math.max(0, q.v * w.dir) * 0.95); } const c = cell(w.o); if (row(road, w.side, w.s + w.dir * 0.75)[c] && !row(road, w.side, w.s)[c]) v = Math.min(v, 0.12); }
        const lim = w.rush ? 2.7 : 0.95; lat = clamp(((w.goal ?? w.o) - w.o) * 2.6, -lim, lim);
      }
      w.v = lerp(w.v, v, Math.min(1, dt * (v < w.v ? 9 : 4))); w.lv = lerp(w.lv, lat, Math.min(1, dt * 7)); w.s += w.dir * w.v * dt; w.o += w.lv * dt; if (w.jolt > 0) { w.jolt = Math.max(0, w.jolt - dt * 4); w.s += Math.sign(w.s - ps || 1) * w.jolt * 0.9 * dt; }
      w.near = near;
    }
    // Whatever happens, nobody goes through anybody
    const W = npcs.walkers; for (let i = 0; i < W.length; i++) if (W[i].near && !W[i].down) {
      const a = W[i]; for (let j = i + 1; j < W.length; j++) { const b = W[j]; if (!b.near || b.down || b.side !== a.side) continue; const ds = b.s - a.s, dd = b.o - a.o, d = Math.hypot(ds, dd); if (d > 0.62) continue; const m = (0.62 - d) * Math.min(1, dt * 34), u = d > 0.01 ? [ds / d, dd / d] : [0, 1]; a.s -= u[0] * m * 0.5; b.s += u[0] * m * 0.5; a.o -= u[1] * m * 0.5; b.o += u[1] * m * 0.5; }
      for (let j = 0; j < n; j++) { const q = things[j]; if (q.o === 'you' || q.side !== a.side || W.includes(q.o) || (q.o.mine && Math.abs(q.v) > 0.8)) continue; const ds = a.s - q.s, dd = a.o - q.now, ox = q.l + 0.26 - Math.abs(ds), od = q.r + 0.26 - Math.abs(dd); if (ox <= 0 || od <= 0) continue; const m = Math.min(1, dt * 16), out = a.o + Math.sign(dd || 1) * od; if (Math.abs(q.v) > 3) a.o += (out > 8.2 && out < 13.4 ? Math.sign(dd || 1) * od : -Math.sign(dd || 1) * (2 * q.r + 0.52 - od)) * m; else if (od < ox && out > 8.2 && out < 13.4) a.o += Math.sign(dd || 1) * od * m; else a.s += Math.sign(ds || 1) * ox * m; }
      a.o = clamp(a.o, 8.2, 13.45);
    }
  }
  // Where a walker is standing now, which way they're turned and what their head is doing
  function settle(w, dt, g, ps) {
    const pl = g.player.pos, h = npcs.heading(road, w.s, w.side * w.o, w.dir), p = w.p, dx = pl.x - h.x, dz = pl.z - h.z, dist = Math.hypot(dx, dz), want = Math.atan2(dx, dz); w.a ??= h.a;
    if (w.st === 1) w.a += angDiff(w.a, want) * Math.min(1, dt * 5.5); else w.a += angDiff(w.a, h.a + Math.atan2(w.side * w.dir * w.lv, Math.max(w.v, 0.55)) * 0.85) * Math.min(1, dt * 6);
    p.pos.set(h.x, 0, h.z); p.group.rotation.y = w.a; const act = w.st === 1 && w.n === 2 && w.t > 0.35 ? 'cross' : w.rush && Math.abs(w.lv) > 1.5 ? 'jump' : w.fume > 0.05 ? 'rage' : null; if (act !== (w.act || null)) { w.act = act; p.pose(act); } // arms folded, leaping clear of a car, or shaking their fists after it
    if (act === 'jump') p.pos.y = Math.abs(Math.sin(performance.now() / 90)) * 0.12;
    if (dist < 70) p.update(dt, Math.hypot(w.v, w.lv) < 0.08 ? 0 : Math.max(0.35, Math.hypot(w.v, w.lv)));
    // Eyes on you while they're stopped or stepping past; a glance from the curious ones as you go by
    w.nosy ??= Math.random() < 0.45; const off = angDiff(w.a, want), on = w.st || (w.nosy && dist < 3.6 && Math.abs(off) < 1.5 && g.control); w.eye = lerp(w.eye || 0, on ? 1 : 0, Math.min(1, dt * (on ? 7 : 4))); if (w.eye > 0.02 && dist < 20) { const t = clamp(off, -1.15, 1.15) * w.eye; p.nudge('head', w.st === 1 && w.n === 3 ? 0.08 * w.eye : -0.02, t * 0.75 + (w.st === 1 && w.n === 3 ? Math.sin(w.t * 11) * 0.3 * clamp(1.4 - w.t, 0, 1) : 0), w.st === 1 && w.n === 2 ? 0.16 * w.eye : 0); p.nudge('spine', w.jolt ? -0.22 * w.jolt : 0, t * 0.22); }
    return { h, dist };
  }
  // How far a regular should step to one side: out toward the shops for a stroller, and round any table, planter or lamp in the next few steps
  const wide = (s, side) => npcs.list.some((e) => (e.kind === 'stroller' || e.kind === 'dogs' || (e.cameo && e.cameo !== 'gene')) && (e.side ?? side) === side && Math.abs(e.s - s) < 9.5);
  const dodge = (W, now, lane = 0) => {
    const want = wide(W.s, W.side) ? 0.95 + lane * 0.5 : lane * 1.3, A = []; for (let k = -1; k < 8; k++) A.push(row(road, W.side, W.s + W.dir * k * 0.6)); let best = want, low = 1e9;
    for (let i = 1; i < N - 1; i++) { const o = LO + i * STEP - 11.25; if (o < -2.2 || o > 1.6) continue; let c = Math.abs(o - want) + Math.abs(o - now) * 0.35; for (let k = 0; k < 9; k++) c += (A[k][i] ? 14 - k : 0) + (A[k][i - 1] || A[k][i + 1] ? 3 : 0); if (c < low) { low = c; best = o; } }
    return Math.abs(best) < 0.2 ? 0 : best;
  };
  return { update, settle, dodge,
    // Keeps a point clear of everybody. Used by the dogs, who go round people rather than through them
    off(q, r) { for (const w of npcs.walkers) if (w.near) { const p = w.p.pos, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1; if (d < r) { q.x += dx / d * (r - d); q.z += dz / d * (r - d); } } return q; },
    stuck: (e) => npcs.walkers.some((w) => w.near && w.side === e.side && !w.open && Math.abs(w.s - e.s) < 4 && Math.abs(w.o - e.mid) < e.half + 0.3),
    // Somebody right in front of the strollers who hasn't got out of the way yet
    facing: (e) => npcs.walkers.some((w) => w.near && w.side === e.side && (w.s - e.s) * e.dir > 0.4 && (w.s - e.s) * e.dir < 2.5 && Math.abs(w.o - e.mid) < e.half + 0.2) };
}
