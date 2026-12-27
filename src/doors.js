// Doors that stay open all evening. Walk up to one whenever you're free to walk and you're in. Whatever you were on your way to do waits for you outside.
// shut: () => why you can't come in yet, if you can't
// Each door: { at: {x, z}, r: how close, out: where you come back out, run: async () => the visit, busy: () => a task is using it right now }
import { ui } from './ui.js';

export function createDoors(g, list) {
  const ready = new Set(list), far = (d, r) => Math.hypot(g.player.pos.x - d.at.x, g.player.pos.z - d.at.z) > r; let visit = null, kept = null;
  const go = (d) => {
    ready.delete(d); visit = d; kept = { o: g.objective, via: [...(g.via || [])], r: g.reachR }; g.objective = g.reachR = null; g.control = false; g.npcs.clearHazards();
    d.run().then(() => { if (visit !== d) return; visit = null; ready.delete(d); g.objective = kept.o; g.via = kept.via; g.reachR = kept.r; g.control = true; });
  };
  return {
    go,
    get visit() { return visit; },
    update() {
      if (!g.outside || g.world) { ready.clear(); return; } if (visit || !g.control || g.air || g.ride || g.high || (!g.objective && !g.roaming)) return; // after any visit you walk away from a door before it takes you again
      for (const d of list) {
        if (far(d, 2.6)) { ready.add(d); continue; } if (!ready.has(d) || far(d, d.r) || d.busy?.()) continue;
        const no = d.shut?.(); if (no) { ready.delete(d); ui.hint(no, 4200); continue; }
        const o = g.objective; if (o && Math.hypot(o.x - d.at.x, o.z - d.at.z) < 3) continue; // you were sent here: the task takes it from here
        go(d); return;
      }
    },
    // The task was skipped: forget any visit and say where to put you back outside. A door you're standing at won't take you until you've walked away from it
    drop() { const d = visit; visit = kept = null; ready.clear(); return d; },
  };
}
