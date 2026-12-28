// Pulling over to say hello on two wheels: where along your curb there's room to swing in, stop beside you, and swing back out again. Used by T-bone and by Charlie.
import { MEDIAN } from './signs.js';
import { collide } from './street.js';

export const sm = (k) => k * k * (3 - 2 * k);

// r: how much room they take up. ins and near: how long a swing they like, best first, to the curb and to the middle of your lane. own: never stops in a lane facing the wrong way
export function createPullover(npcs, { r = 0.42, ins = [14, 11.5, 9.5, 8, 7], near = [7, 5], own = false } = {}) {
  const R = npcs.st.road, q = { x: 0, y: 0, z: 0 };
  // Is that bit of road empty of parked cars, lamps and trees? A whole swing from one side to another? And straight on?
  const open = (at, o, k = r) => { const p = R.at(at, o); q.x = p.x; q.y = 0; q.z = p.z; collide(q, k); return Math.hypot(q.x - p.x, q.z - p.z) < 0.02; };
  const swing = (at, o0, o1, len, dir, k = r) => { const n = Math.max(14, Math.ceil(len / 0.8)); for (let i = 0; i <= n; i++) if (!open(at + dir * len * i / n, o0 + (o1 - o0) * sm(i / n), k)) return false; return true; };
  const ahead = (s, dir, o, far) => { for (let k = 0; k <= far; k += 1) if (!open(s + dir * k, o)) return false; return true; };
  const away = (at, len, dir) => ((e) => e < -18 || e > 9)((at + dir * len - MEDIAN.s) * dir); // room to straighten up before that sign in the divider
  // The nearest gap along your curb to ride into and back out of. Where it's parked solid, stop in the lane, and the cars can wait
  const gap = (s, dir, ps, pd) => {
    const side = pd < 0 ? -1 : 1, B = npcs.block; let best = null, low = 99;
    for (let i = 0; i < 41 && i * 0.25 < low; i++) for (const o1 of [9.3, 9, 3.3]) {
      const o = (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 0.5, at = ps - dir * (Math.abs(Math.abs(pd) - o1) < 1.5 ? 2.7 : 1.3) + o; if (Math.abs(o) >= low || (own && o1 < 4 && side === dir) || (B && at > B.a - 24 && at < B.b + 24) || at < 70 || at > R.length - 40) continue;
      const L = o1 < 4 ? near : ins, off = (x) => Math.abs(x - MEDIAN.s) > 9, len = L.find((l) => (at - s) * dir > l + 0.4 && off(at - dir * l) && swing(at - dir * l, 0, side * o1, l, dir)), out = len && L.find((l) => away(at, l, dir) && swing(at, side * o1, 0, l, dir)); if (!out) continue;
      const c = Math.abs(o) + (o1 < 4 ? 6 : (ins[0] - len) * 0.25 + (ins[0] - out) * 0.1); if (c < low) { low = c; best = { s: at, d: side * o1, len, out }; }
    } return best;
  };
  return { open, swing, ahead, away, gap };
}
