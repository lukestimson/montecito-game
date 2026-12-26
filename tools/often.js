// How long do you go without seeing each of the regulars? Plays for many minutes at a few different paces and measures it, on its own terms: within 16 m and in front of the camera.
// Open ?skip=2&at=-150,11.2 then: await (await import('/tools/often.js')).run('walk', 30)
export const STYLES = {
  walk: { v: 3.4 }, run: { v: 8.5 }, north: { v: 3.4, side: -1 }, // up and down the street
  stand: { v: 3, go: 7, stay: 60 }, // mostly standing about, looking down the road
  shops: { v: 3.4, go: 35, stay: 70, inside: true }, // in and out of shops
  turns: { v: 4.5, turn: 13 }, // keeps changing their mind
};
export async function run(style = 'walk', mins = 30, { reload = 0, s0 = 330 } = {}) {
  window.requestAnimationFrame = () => 0; // stop drawing: this only counts
  const g = window.__g, N = g.npcs, R = g.street.road, o = { side: 1, ...STYLES[style] }, dt = 1 / 30, last = {}, gaps = {}, n = {}, log = []; let way = 1, s = s0, u = 0, w = 0, t = 0, visits = 0, was = null, V = reload && await import('/src/visits.js');
  const flat = g.flatten; g.flatten = () => {}; N.traffic.length = 0; for (const e of [...N.list]) N.remove(e); for (const k in N.guests) { last[k] = 0; gaps[k] = []; n[k] = 0; }
  for (; t < mins * 60; t += dt) {
    if (reload && Math.floor(t / reload) !== Math.floor((t - dt) / reload) && t > 1) { /* leave and come back */ if (N.star) { N.guests[N.star].show(false); N.star = was = null; } N.visits = V.createVisits(N, N.visits.save()); }
    u += dt; const still = o.go && u > o.go; if (o.go && u > o.go + o.stay) { u = 0; if (Math.random() < 0.4) way = -way; } if (o.turn && (w += dt) > o.turn) { w = 0; way = -way; }
    if (s > R.length - 60) way = -1; if (s < 90) way = 1; const inside = still && o.inside; g.outside = !inside; g.control = true;
    if (!still) s += way * o.v * dt; const q = R.at(s, o.side * 11.3), a = R.at(s + way, o.side * 11.3), p = g.player.pos; if (!inside) { p.x = q.x; p.z = q.z; p.y = 0; g.camYaw = Math.atan2(a.x - q.x, a.z - q.z); }
    g.camera.updateMatrixWorld(); window.__tick(dt); if (inside) continue; const k = N.star; if (k !== was) { if (k) visits++; was = k; }
    for (const k of N.about) { const W = N.guests[k].walk, G = k === 'tanto' ? N.tanto.group.position : N.guests[k].keep?.(g)?.[0] || R.at(W.s, W.side * 11.2), dx = G.x - p.x, dz = G.z - p.z, d = Math.hypot(dx, dz), f = (dx * Math.sin(g.camYaw) + dz * Math.cos(g.camYaw)) / (d || 1); if (d < 16 && f > 0.6) { if (t - last[k] > 40 || !n[k]) { gaps[k].push(t - last[k]); n[k]++; log.push(`${k}@${Math.round(t)}`); } last[k] = t; } }
    if (Math.round(t / dt) % 300 === 0) await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
  }
  g.flatten = flat; g.outside = true; const out = {}; for (const k in n) { gaps[k].push(t - last[k]); out[k] = `${n[k]}x, longest wait ${(Math.max(...gaps[k]) / 60).toFixed(1)} min, shortest ${n[k] > 1 ? (Math.min(...gaps[k].slice(1, -1)) / 60).toFixed(1) : '-'}`; }
  return { style, mins, visits, out, order: log.slice(0, 26).join(' ') };
}
