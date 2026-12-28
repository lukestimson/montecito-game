// Who comes by, and when. Everybody gets a turn in the first five minutes or so of every sitting, whoever you haven't seen for longest first, and then round again.
// Two or three are on their way at any time, spaced out along the street, so nobody waits for anybody else to finish. If you fall behind (a long lunch, say), they come thicker until you've caught up.
// Nicholas and Blake are there to meet every new arrival (see greet).
// A turn only counts once you've really come across them, so ducking into a shop doesn't use it up.
import { clamp, rr } from './geo.js';

const ALL = ['tino', 'julie', 'nicolie', 'tanto', 'brenda', 'andreas', 'wayne', 'janet', 'vadim', 'doodle', 'ryan', 'nicholas', 'jason', 'harrison', 'sunny', 'mayor', 'star'];
const FAR = 80, NEAR = 30, ROUND = 210, COMING = 3, MOST = 7; // metres: walking in from down the street, or from just out of sight. Seconds to get through everybody. How many on their way at once, and out altogether

export function createVisits(npcs, old) {
  const R = npcs.st.road, age = {}, due = {}, fresh = new Set(ALL), plan = (k) => { due[k] = rr(210, 260); };
  const V = { age, due, fresh, clock: 0, rest: 2, off: false, out: [] }; let still = 0, at = 0, away = 0;
  // Carry on from where you left off, with anybody new in town at the front. First time here: a different order for everyone
  for (const k of ALL) { plan(k); age[k] = old?.[k] >= 0 ? old[k] : 900 + Math.random() * 300; }
  // How far to the side of where the camera points a spot on the sidewalk is, and whether that's well out of the picture
  const angle = (g, s, d) => { const q = R.at(s, d), e = g.camera.matrixWorld.elements, x = q.x - e[12], z = q.z - e[14]; return Math.acos(Math.max(-1, Math.min(1, -(x * e[8] + z * e[10]) / ((Math.hypot(x, z) || 1) * (Math.hypot(e[8], e[10]) || 1))))); };
  const half = (g) => Math.atan(Math.tan(g.camera.fov * Math.PI / 360) * g.camera.aspect), hidden = (g, s, d) => angle(g, s, d) > half(g) + 0.3;
  const walk = (k) => npcs.guests[k].walk, isOut = (k) => V.out.some((T) => T.k === k), ok = (s) => s > 52 && s < R.length - 16;
  const send = (k, s, dir, side) => { const T = { k, bend: 0, lane: null, met: false }; V.out.push(T); Object.assign(walk(k), { s, dir, side, a: null }); npcs.guests[k].show(true); return T; };
  const clear = () => { for (const T of V.out) npcs.guests[T.k].show(false); V.out = []; };
  // Whoever you haven't met this time, then whoever it's been a while since
  const next = () => { const by = (l, f) => l.filter((k) => !isOut(k)).sort((a, b) => f(b) - f(a))[0]; return by([...fresh], (k) => age[k]) || by(ALL.filter((k) => age[k] >= due[k]), (k) => age[k] - due[k]); };
  const gap = () => { const n = [...fresh].filter((k) => !isOut(k)).length; return n ? clamp((ROUND - V.clock) / n, 3, 14) : 13; }, behind = () => V.clock > ROUND * (1 - (fresh.size - 2) / ALL.length);
  V.tick = (dt, g) => { if (!g.control && !g.world && !g.petting && !g.flat) return; for (const k of ALL) age[k] += dt; away += dt; V.clock += dt; }; // runs indoors too
  V.save = () => Object.fromEntries(ALL.map((k) => [k, Math.round(age[k])]));
  // Already standing there when you arrive, x metres along the street, facing you. They get going once you do
  V.greet = (k, x, z) => { const p = R.project(x, z); clear(); send(k, p.s, p.s > R.project(x + 5, z).s ? -1 : 1, p.d >= 0 ? 1 : -1); walk(k).stay = true; };
  // Somebody in particular, walking up the street toward you while the picture cuts. Whoever was out goes home
  V.bring = (k, g) => { if (V.off || isOut(k)) return; const pr = R.project(g.player.pos.x, g.player.pos.z), dir = [g.travelDir(), -g.travelDir()].find((q) => ok(pr.s + q * 15)); if (!dir) return; clear(); send(k, pr.s + dir * 15, -dir, pr.d >= 0 ? 1 : -1); V.rest = 8; };
  // Just this one, for the checks in tools/
  V.only = (k, s, dir, side) => { clear(); if (k) return send(k, s, dir, side); };
  // When two of them are about to pass, one takes the curb and the other the shop fronts, and they stick to it until they're clear. A third goes down the middle
  const lanes = () => V.out.forEach((T, i) => {
    const W = walk(T.k), by = V.out.filter((o) => o !== T && walk(o.k).side === W.side && Math.abs(walk(o.k).s - W.s) < 10); if (!by.length) { T.lane = null; return; }
    const taken = by.filter((o) => V.out.indexOf(o) < i).map((o) => o.lane); if (T.lane !== null && !taken.includes(T.lane)) return;
    const right = W.dir * W.side > 0 ? 1 : -1; T.lane = [right, -right, 0].find((q) => !taken.includes(q)) ?? T.lane ?? right;
  });
  // Somewhere to set out from: up ahead when you're on the move, or just out of the picture when you're standing about. Never on top of somebody else
  const spot = (g, ps, side, back) => {
    const w = g.travelDir(), free = (s) => ok(s) && V.out.every((T) => walk(T.k).side !== side || Math.abs(walk(T.k).s - s) > 13), try_ = (dirs, far, unseen) => { for (const f of far) for (const q of dirs) if (free(ps + q * f) && (!unseen || hidden(g, ps + q * f, side * 11.3))) return [ps + q * f, -q]; };
    if (back) return try_([w, -w], [22, 37, 52]); // the screen is still black, so they can already be on their way
    return (still > 4 && try_([w, -w], [NEAR, NEAR + 14], true)) || try_([w], [FAR, FAR + 14, FAR + 28]) || try_([-w], still > 2 ? [NEAR, NEAR + 14] : [], true) || try_([-w], [FAR, FAR + 14]);
  };
  V.update = (dt, g, pr) => {
    if (V.out[0] && walk(V.out[0].k).stay) { if (!g.control) { at = pr.s; away = 0; return; } walk(V.out[0].k).stay = false; }
    if (g.ghost) return; // somebody looking out of a window
    const ps = pr.s, back = away > 6, side = pr.d >= 0 ? 1 : -1; away = 0; if (Math.abs(ps - at) > 6) { at = ps; still = 0; } else still += dt;
    if (back) clear(); // you were indoors while they went by
    V.out = V.out.filter((T) => {
      const W = walk(T.k), on = (W.s - ps) * W.dir, d = W.side * 11.3, q = R.at(W.s, d), l = Math.hypot(q.x - g.player.pos.x, q.z - g.player.pos.z);
      if ((g.control || g.petting) && l < 16 && (g.petting || l < 4 || angle(g, W.s, d) < half(g))) { if (!T.met) { npcs.seen[T.k] = (npcs.seen[T.k] || 0) + 1; plan(T.k); } T.met = true; fresh.delete(T.k); }
      if (T.met && l < 16) age[T.k] = 0;
      if (g.petting) return true;
      const unseen = hidden(g, W.s, d), far = Math.abs(on) > (T.met ? 32 : 42); if (!T.met && W.side !== side && Math.abs(pr.d) > 6 && Math.abs(on) > 30 && unseen) W.side = side, W.a = null; // you crossed over, so they did too
      const gone = on > (T.met ? 62 : 85) || on < -125 || W.s < 48 || W.s > R.length - 12 || (far && unseen && (T.met || on > 0)); if (gone) npcs.guests[T.k].show(false); return !gone;
    });
    // One or two at a time around you. Anybody else waits their turn a few steps off, though not for long
    { const l = (T) => Math.abs(walk(T.k).s - ps), by = V.out.filter((T) => l(T) < 11), here = V.out.filter((T) => l(T) < 6.5 && walk(T.k).side === side).length, line = { 1: 0, '-1': 0 }; for (const T of V.out) { const W = walk(T.k), wait = here > 1 && W.side === side && l(T) > 7 + line[W.dir] * 3.5 && l(T) < 10 + line[W.dir] * 3.5 && (W.s - ps) * W.dir < 0 && (T.held || 0) < 9; if (wait) line[W.dir]++; T.held = wait ? (T.held || 0) + dt : l(T) > 14 ? 0 : T.held; W.queue = wait; W.hurry = by.length > 1 && by.includes(T); } } lanes();
    if (V.off || g.petting || !(g.control || back) || Math.abs(pr.d) > 22) return; if ((V.rest -= dt) > 0 && !back) return;
    for (let i = 0; i < (back && fresh.size ? 3 : 1); i++) { if (V.out.length >= MOST || V.out.filter((T) => !T.met).length >= COMING + behind()) return; const k = next(), p = k && spot(g, ps, side, back); if (!p) return; send(k, p[0], p[1], side); V.rest = gap(); }
  };
  return V;
}
