// Sitting down somewhere: you stay put, look around as much as you like, and get up whenever you're ready.
import { clamp, smooth, angDiff } from './geo.js';
import { seatY } from './people.js';
import { sfx } from './audio.js';

// at: { x, z, top, ry }: where you sit, how high the seat is, which way you face. A spot that moves can change as you go. Resolves once you're up again
export function sit(g, at, { pose = 'sit', low = 0.42, label = 'Stand up', taps = () => [], back } = {}) {
  const pl = g.player, p0 = pl.pos.clone(), y0 = seatY(pl, at.top); let up = false, t = 0; const face = () => { g.camYaw = g.fp ? at.ry : at.ry + Math.PI; g.camPitch = g.fp ? 0.2 : 0.12; g.snap = true; };
  return new Promise((done) => {
    g.control = false; g.vel = 0; const a0 = pl.group.rotation.y; let fp = g.fp, was = null;
    // Turn, step back, and down onto the cushion
    g.shot(0.5, (k, s, dt) => { const q = smooth(k); pl.pos.x = p0.x + (at.x - p0.x) * q; pl.pos.z = p0.z + (at.z - p0.z) * q; pl.pos.y = p0.y + (y0 - p0.y) * q * q + Math.sin(q * Math.PI) * 0.06; pl.group.rotation.y = a0 + angDiff(a0, at.ry) * q; if (k > 0.45 && pl.poseName !== pose) pl.pose(pose); pl.update(dt, k < 0.4 ? 1.4 : 0); g.film(dt); }).then(() => {
      sfx.rustle(); g.low = low; const x0 = g.input.x, z0 = g.input.y; face();
      const rise = () => { if (up) return; up = true; g.seat = null; g.taps = null; g.low = 0; pl.pose(null); if (back) back(p0); pl.pos.copy(p0); g.vel = 0; if (!g.fp) g.camYaw = at.ry; g.snap = true; sfx.rustle(); done(); };
      g.taps = null; g.seat = (dt) => {
        t += dt; if (g.fp !== fp) { fp = g.fp; face(); } g.lookAround(); pl.pos.set(at.x, y0, at.z); pl.group.rotation.y = at.ry; pl.update(dt, 0); g.film(dt);
        const still = was !== true && Math.hypot(g.input.x - x0, g.input.y - z0) < 0.3 && Math.hypot(x0, z0) > 0.3; if (!still) was = true; if (t > 0.5 && (g.input.jump || (was && Math.hypot(g.input.x, g.input.y) > 0.6))) { g.input.jump = false; return rise(); } g.input.jump = false;
        g.taps = [...taps(), { label, icon: 'up', run: rise }].slice(0, 2);
      };
      g.stand = rise;
    });
  });
}
