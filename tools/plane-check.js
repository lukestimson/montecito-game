// Tanto and the paper airplane: await import('/tools/plane-check.js'); await tan(480); tap('Fold')
await import('/tools/shop-check.js'); const w = window, g = w.g, N = g.npcs;
w.tan = async (s = 480, dir = 1, side = -1) => { N.visits.off = true; N.visits.only('tanto', s, dir, side); const q = g.street.road.at(s + dir * 2.4, side * 11.1); g.player.pos.set(q.x, 0, q.z); await w.H.tk(4); const p = N.tanto.group.position; g.camYaw = Math.atan2(p.x - q.x, p.z - q.z); g.snap = true; await w.H.tk(10); return [N.tanto.s, w.lab()]; };
w.FL = g.plane.fly;
