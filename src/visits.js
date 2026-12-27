// Who comes by, and when. One of the regulars at a time, and never the same person twice in a few minutes.
// Tino, Julie, Nicolie, and Tanto & Pavo get a turn about every four minutes of play; somebody famous about as often, and everybody else takes the turns in between, whoever you haven't seen for longest first.
// Nicholas and Blake are there to meet every new arrival (see greet).
// A turn only counts once you've really come across them, so ducking into a shop doesn't use it up.
import { rr } from './geo.js';

const OFTEN = ['tino', 'julie', 'nicolie', 'tanto'], OTHERS = ['brenda', 'andreas', 'wayne', 'janet', 'vadim', 'doodle', 'ryan', 'nicholas', 'jason', 'harrison', 'sunny', 'star'], NEW = ['star', 'jason', 'harrison', 'sunny'], ALL = [...OFTEN, ...OTHERS];
const FAR = 80, NEAR = 30; // metres: walking in from down the street, or from just out of sight

export function createVisits(npcs, old) {
  const R = npcs.st.road, age = {}, due = {}, mix = (l) => l.map((k) => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), plan = (k) => { due[k] = OFTEN.includes(k) ? rr(190, 220) : k === 'star' ? rr(230, 290) : rr(400, 520); };
  const V = { age, due, rest: 9, off: false, tails: [] }; let met = false, still = 0, at = 0, away = 0, out = 0; ALL.forEach(plan);
  // First time in town: a different order for everyone, with the four of them spread over the first few minutes. After that, carry on from where you left off
  if (old && ALL.every((k) => NEW.includes(k) || old[k] >= 0)) for (const k of ALL) age[k] = old[k] ?? due[k] - 40; else { const A = mix(OFTEN), B = ['star', 'harrison', 'sunny', 'jason', ...mix(OTHERS.filter((k) => !NEW.includes(k)))]; [A[0], B[0], A[1], A[2], B[1], A[3], ...B.slice(2)].forEach((k, i) => { age[k] = Math.max(0, due[k] - i * 36); }); }
  // How far to the side of where the camera points a spot on the sidewalk is, and whether that's well out of the picture
  const angle = (g, s, d) => { const q = R.at(s, d), e = g.camera.matrixWorld.elements, x = q.x - e[12], z = q.z - e[14]; return Math.acos(Math.max(-1, Math.min(1, -(x * e[8] + z * e[10]) / ((Math.hypot(x, z) || 1) * (Math.hypot(e[8], e[10]) || 1))))); };
  const half = (g) => Math.atan(Math.tan(g.camera.fov * Math.PI / 360) * g.camera.aspect), hidden = (g, s, d) => angle(g, s, d) > half(g) + 0.3;
  // Whoever is due: the four first, then the longest wait. Tino goes to the front of the line
  const late = (k) => age[k] - due[k] + (k === 'tino' ? 45 : 0);
  const next = () => { for (const L of [[...OFTEN, 'star'], OTHERS]) { const k = L.filter((q) => age[q] >= due[q] && !V.tails.some((T) => T.k === q)).sort((a, b) => late(b) - late(a))[0]; if (k) return k; } return null; };
  V.tick = (dt, g) => { if (!g.control && !g.world && !g.petting && !g.flat) return; for (const k of ALL) age[k] += dt; away += dt; }; // runs indoors too
  V.save = () => Object.fromEntries(ALL.map((k) => [k, Math.round(age[k])]));
  // Already standing there when you arrive, x metres along the street, facing you. They get going once you do
  V.greet = (k, x, z) => { const p = R.project(x, z); npcs.star = k; npcs.bend = 0; met = false; Object.assign(npcs.guests[k].walk, { s: p.s, dir: p.s > R.project(x + 5, z).s ? -1 : 1, side: p.d >= 0 ? 1 : -1, a: null, stay: true }); npcs.guests[k].show(true); };
  // Somebody in particular, walking up the street toward you while the picture cuts. Whoever was out goes home
  V.bring = (k, g) => { if (V.off || npcs.star === k || V.tails.some((T) => T.k === k)) return; const pr = R.project(g.player.pos.x, g.player.pos.z), ok = (s) => s > 52 && s < R.length - 16, dir = [g.travelDir(), -g.travelDir()].find((q) => ok(pr.s + q * 15)); if (!dir) return; if (npcs.star) { npcs.guests[npcs.star].show(false); if (met) plan(npcs.star); } npcs.star = k; npcs.bend = 0; met = false; Object.assign(npcs.guests[k].walk, { s: pr.s + dir * 15, dir: -dir, side: pr.d >= 0 ? 1 : -1, a: null }); npcs.guests[k].show(true); };
  V.update = (dt, g, pr) => {
    if (npcs.star && npcs.guests[npcs.star].walk.stay) { if (!g.control) { at = pr.s; away = 0; return; } npcs.guests[npcs.star].walk.stay = false; }
    if (g.ghost) return; // somebody looking out of a window
    const S = npcs.star, ps = pr.s, back = away > 6; away = 0; out = back ? 2.5 : Math.max(0, out - dt); if (Math.abs(ps - at) > 6) { at = ps; still = 0; } else still += dt;
    // Somebody you've met who's well on their way keeps walking off, while the next one sets out. Catch up with them and they're yours again
    V.tails = V.tails.filter((T) => { const W = npcs.guests[T.k].walk, on = (W.s - ps) * W.dir; if (!g.petting && (back || on > 85 || on < -90 || W.s < 48 || W.s > R.length - 12 || (Math.abs(on) > 42 && hidden(g, W.s, W.side * 11.3)))) { npcs.guests[T.k].show(false); return false; } if (!npcs.star && !g.petting && Math.abs(on) < 16) { npcs.star = T.k; npcs.bend = T.bend; met = true; plan(T.k); return false; } if (Math.abs(on) < 16) age[T.k] = 0; return true; });
    if (S) {
      const W = npcs.guests[S].walk, on = (W.s - ps) * W.dir, d = W.side * 11.3; let gone = on > 85 || on < -90 || W.s < 48 || W.s > R.length - 12;
      if (g.control || g.petting) { const q = R.at(W.s, d), l = Math.hypot(q.x - g.player.pos.x, q.z - g.player.pos.z); if (l < 16 && (g.petting || l < 4 || angle(g, W.s, d) < half(g))) { if (!met) npcs.seen[S] = (npcs.seen[S] || 0) + 1; met = true; age[S] = 0; } }
      if ((Math.abs(on) > 42 && (met || on > 0) && hidden(g, W.s, d)) || back) gone = true; // out of sight behind you, or you were indoors while they went by
      if (met && !gone && !g.petting && on > 20 && npcs.bend < 0.5) { V.tails.push({ k: S, bend: npcs.bend }); npcs.star = null; plan(S); V.rest = rr(12, 17); return; }
      if (g.petting || !gone) return; npcs.guests[S].show(false); npcs.star = null; if (met) plan(S); else age[S] = Math.min(age[S], due[S] + 1); V.rest = met ? rr(12, 17) : 3; if (!back) return;
    }
    if (V.off || !(g.control || back) || Math.abs(pr.d) > 22 || npcs.list.some((e) => e.cameo)) return; if ((V.rest -= dt) > 0 && !out) return;
    const k = next(); if (!k || (V.rest > 0 && !OFTEN.includes(k))) return; const w = g.travelDir(), side = pr.d >= 0 ? 1 : -1, ok = (s) => s > 52 && s < R.length - 16;
    let dir = back && ok(ps + w * NEAR) ? w /* the screen is still black, so they can already be on their way toward you */ : (still > 4 || out) && [w, -w].find((q) => ok(ps + q * NEAR) && hidden(g, ps + q * NEAR, side * 11.3)), far = NEAR; if (!dir) { far = FAR; dir = [w, -w].find((q) => ok(ps + q * FAR)); } if (!dir) return;
    npcs.star = k; met = false; out = 0; Object.assign(npcs.guests[k].walk, { s: ps + dir * far, dir: -dir, side, a: null }); npcs.guests[k].show(true);
  };
  return V;
}
