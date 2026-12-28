// What the street sounds like around you: passing cars, far-off surf, a bird now and then, music leaking out of the bars, your own footsteps. Kept quiet on purpose.
import { fx, listen, loop, place, sfx, surf } from './audio.js';
import { clamp, rr } from './geo.js';

export function createSoundscape(g) {
  const waves = surf(), jazz = loop('snd/jazz.mp3', 17.1429, 'music'), shop = loop('snd/shop.mp3', 22.8571, 'music'), chat = loop('snd/chat.mp3', 12), water = loop('snd/water.mp3', 4), voices = Array.from({ length: 3 }, () => ({ l: loop('snd/car.mp3', 3), o: null, d: 0, v: 0 }));
  const P = g.street.places, doors = [P.luckysDoor, P.honorDoor, P.arroyosDoor].filter(Boolean); g.motors = []; let bird = 4, tick = 0;
  // What's underfoot
  const floor = () => { const p = g.player.pos; if (g.world) return g.world.floor || 'wood'; if (p.y < -0.3) return 'dirt'; if (g.ride || p.y > 0.7) return 'hollow'; const q = g.street.road.project(p.x, p.z); return Math.abs(q.d) < 0.9 ? 'grass' : 'stone'; };
  g.player.onStep = (sp) => { if (!g.renderOverride && g.player.group.visible) sfx.step(floor(), clamp(0.45 + sp * 0.11, 0.5, 1)); };
  function cars(dt, quiet) {
    const near = []; if (!quiet) { const add = (o, v, ev, b = 0, hi = false) => { const q = place(o.position, hi ? 8 : 5, hi ? 85 : 40); if (q.v > 0.01) near.push({ o, sp: v, ev, b, hi, ...q }); }; for (const t of g.npcs.traffic) if (t.car.group.visible) add(t.car.group, t.v, !!t.sk); for (const e of g.npcs.list) if (e.kind === 'car') add(e.root, 7); for (const m of g.motors) add(m.g, m.v, !!m.ev, m.boost || 0, m.hi); near.sort((a, b) => a.d - b.d); near.length = Math.min(near.length, 3); }
    for (const c of voices) if (c.o && !near.some((q) => q.o === c.o)) { c.v = Math.max(0, c.v - dt * 3); c.l.set(c.v, { ease: 0.08 }); if (!c.v) c.o = null; }
    for (const q of near) {
      const c = voices.find((s) => s.o === q.o) || voices.find((s) => !s.o); if (!c) continue; const fresh = c.o !== q.o; c.o = q.o; const closing = fresh ? 0 : clamp((c.d - q.d) / dt, -16, 16); c.d = q.d; c.v = q.v * (0.07 + 0.2 * clamp(q.sp / 9, 0, 1)) * (q.ev ? 0.75 : 1) * (1 + q.b * (q.hi ? 0.3 : 0.55));
      c.l.set(c.v, { pan: q.pan, rate: ((q.hi ? 1.05 : q.ev ? 1.35 : 0.72) + q.sp * 0.032 + q.b * 0.28) * (1 + closing * 0.009), lp: 900 + 7000 * q.v }); // pitch bends a little as it goes by
    }
  }
  return {
    update(dt) {
      listen(g.renderOverride?.cam || g.camera); const W = g.world, film = !!g.renderOverride, out = !W && !film; cars(dt, !out); if ((tick -= dt) > 0) return; tick = 0.1;
      waves.set(out ? 0.16 : 0); const S = W?.sound; jazz.set(S === 'bar' ? 0.2 : 0, { ease: 0.4 }); shop.set(S === 'vault' ? 0.22 : 0, { ease: 0.5 }); chat.set(S === 'bar' ? 0.13 : S === 'market' ? 0.09 : 0, { ease: 0.4 });
      if (out) { let q = null; for (const d of doors) { const k = place(d, 3, 17); if (!q || k.v > q.v) q = k; } if (q) { jazz.set(q.v * 0.16, { pan: q.pan, lp: 620, ease: 0.3 }); chat.set(q.v * 0.06, { pan: q.pan, lp: 700, ease: 0.3 }); } }
      const F = g.street.plaza.home.fountain, w = out && F ? place(F, 2.5, 18) : null; water.set(w ? w.v * 0.17 : 0, { pan: w?.pan || 0 });
      if (out && g.ready && (bird -= 0.1) < 0) { bird = rr(5, 13); fx(Math.random() < 0.22 ? 'gull' : 'bird', { v: rr(0.05, 0.11), pan: rr(-0.7, 0.7), rate: rr(0.9, 1.12) }); }
    },
  };
}
