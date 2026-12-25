// Counts how often anybody on the sidewalk is inside anybody else. import('/tools/crowd.js?v='+Date.now()) then await m.watch(60)
const g = window.__g;
export async function watch(sec = 60, dt = 1 / 30) {
  const N = g.npcs, out = { frames: 0, walkers: 0, regular: 0, stroller: 0, dogs: 0, car: 0, tree: 0, deepest: 9, stops: 0 }, seen = new Set(), { collide } = await import('/src/street.js');
  for (let i = 0; i < sec / dt; i++) {
    window.__tick(dt); out.frames++; const pl = g.player.pos, W = N.walkers.filter((w) => w.p.group.visible && Math.hypot(w.p.pos.x - pl.x, w.p.pos.z - pl.z) < 45);
    for (let a = 0; a < W.length; a++) {
      const A = W[a].p.pos; if (W[a].st === 1 && !seen.has(W[a].t < dt * 1.5 ? i : -1)) if (W[a].t < dt * 1.5) out.stops++;
      for (let b = a + 1; b < W.length; b++) { const B = W[b].p.pos, d = Math.hypot(A.x - B.x, A.z - B.z); if (d < 0.5) { out.walkers++; out.deepest = Math.min(out.deepest, d); } }
      if (N.star) for (const q of N.guests[N.star].keep?.(g) || []) { const d = Math.hypot(A.x - q.x, A.z - q.z); if (d < 0.5) { out.regular++; (out.who ||= {})[N.star] = (out.who[N.star] || 0) + 1; } }
      for (const e of N.list) { const [x, z] = N.local(e.root, A); if (e.kind === 'stroller' && e.ro.over(x, z)) out.stroller++; if (e.kind === 'car' && Math.abs(x) < e.ro.car.hw && Math.abs(z) < e.ro.car.half) out.car++; if (e.kind === 'dogs' && Math.hypot(x, z) < 0.45) out.dogs++; }
    }
    if (i % 6 === 5) await new Promise((r) => setTimeout(r));
  }
  return JSON.stringify(out);
}
