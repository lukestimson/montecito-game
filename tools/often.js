// How long do you go without seeing each of the regulars? Plays for many minutes at a few different paces and measures it, on its own terms: within 16 m and in front of the camera.
// Open ?skip=2&at=-150,11.2 then: await (await import('/tools/often.js')).run('walk', 30)
// everybodyBy: minutes until you'd seen the lot. most: how many were out at once. crowded: seconds with three or more within 6 m. bump: seconds two of them overlapped
export const STYLES = {
  walk: { v: 3.4 }, run: { v: 8.5 }, north: { v: 3.4, side: -1 }, // up and down the street
  stand: { v: 3, go: 7, stay: 60 }, // mostly standing about, looking down the road
  shops: { v: 3.4, go: 35, stay: 70, inside: true }, // in and out of shops
  turns: { v: 4.5, turn: 13 }, // keeps changing their mind
};
export async function run(style = 'walk', mins = 30, { reload = 0, s0 = 330 } = {}) {
  window.requestAnimationFrame = () => 0; // stop drawing: this only counts
  const g = window.__g, N = g.npcs, R = g.street.road, o = { side: 1, ...STYLES[style] }, dt = 1 / 30, last = {}, gaps = {}, n = {}, log = []; let way = 1, s = s0, u = 0, w = 0, t = 0, most = 0, bump = 0, near2 = 0; const bumps = {}; const V = reload && await import('/src/visits.js');
  const flat = g.flatten; g.flatten = () => {}; N.traffic.length = 0; for (const e of [...N.list]) N.remove(e); for (const k in N.guests) { last[k] = 0; gaps[k] = []; n[k] = 0; }
  for (; t < mins * 60; t += dt) {
    if (reload && Math.floor(t / reload) !== Math.floor((t - dt) / reload) && t > 1) { /* leave and come back */ N.visits.only(); N.visits = V.createVisits(N, N.visits.save()); }
    u += dt; const still = o.go && u > o.go; if (o.go && u > o.go + o.stay) { u = 0; if (Math.random() < 0.4) way = -way; } if (o.turn && (w += dt) > o.turn) { w = 0; way = -way; }
    if (s > R.length - 60) way = -1; if (s < 90) way = 1; const inside = still && o.inside; g.outside = !inside; g.control = true;
    if (!still) s += way * o.v * dt; const q = R.at(s, o.side * 11.3), a = R.at(s + way, o.side * 11.3), p = g.player.pos; if (!inside) { p.x = q.x; p.z = q.z; p.y = 0; g.camYaw = Math.atan2(a.x - q.x, a.z - q.z); }
    g.camera.updateMatrixWorld(); window.__tick(dt); if (inside) continue; most = Math.max(most, N.about.length);
    // Two of them inside each other, near enough to notice
    { const A = N.about.map((k) => [k, k === 'tanto' ? [N.tanto.group.position] : N.guests[k].keep?.(g) || []]); for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const d = Math.min(...A[i][1].flatMap((a) => A[j][1].map((b) => Math.hypot(a.x - b.x, a.z - b.z)))); if (d < 0.5 && Math.hypot(A[i][1][0].x - p.x, A[i][1][0].z - p.z) < 40) { bump += dt; const k = A[i][0] + '+' + A[j][0]; const L = (q) => { const T = N.visits.out.find((x) => x.k === q), W = N.guests[q].walk; return `${q} lane ${T.lane} bend ${T.bend.toFixed(1)} dir ${W.dir} s ${(W.s - g.ps()).toFixed(1)}`; }; bumps[k] ||= { s: 0, at: L(A[i][0]) + ' / ' + L(A[j][0]) }; bumps[k].s += dt; } } if (A.filter(([, l]) => l.some((a) => Math.hypot(a.x - p.x, a.z - p.z) < 6)).length > 2) near2 += dt; }
    for (const k of N.about) { const W = N.guests[k].walk, G = k === 'tanto' ? N.tanto.group.position : N.guests[k].keep?.(g)?.[0] || R.at(W.s, W.side * 11.2), dx = G.x - p.x, dz = G.z - p.z, d = Math.hypot(dx, dz), f = (dx * Math.sin(g.camYaw) + dz * Math.cos(g.camYaw)) / (d || 1); if (d < 16 && f > 0.6) { if (t - last[k] > 40 || !n[k]) { gaps[k].push(t - last[k]); n[k]++; log.push(`${k}@${Math.round(t)}`); } last[k] = t; } }
    if (Math.round(t / dt) % 300 === 0) await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
  }
  g.flatten = flat; g.outside = true; const out = {}, first = {}; for (const k in n) first[k] = gaps[k].length ? +(gaps[k][0] / 60).toFixed(1) : null; for (const k in n) { gaps[k].push(t - last[k]); out[k] = `${n[k]}x, longest wait ${(Math.max(...gaps[k]) / 60).toFixed(1)} min, shortest ${n[k] > 1 ? (Math.min(...gaps[k].slice(1, -1)) / 60).toFixed(1) : '-'}`; }
  return { style, mins, everybodyBy: Object.values(first).includes(null) ? null : Math.max(...Object.values(first)), longestWait: Math.max(...Object.values(gaps).flat()) / 60, most, crowded: +near2.toFixed(0), bump: +bump.toFixed(1), bumps, first, out, order: log.slice(0, 26).join(' ') };
}
