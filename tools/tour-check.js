// Flag down the trolley in a moment: await import('/tools/tour-check.js'); await bus(300)
await import('/tools/shop-check.js'); const w = window, g = w.g, N = g.npcs, T = N.traffic.find((t) => t.tr); w.T = T;
w.bus = async (s = 300, dir = 1) => { const q = g.street.road.at(s, -dir * 10.6); g.player.pos.set(q.x, 0, q.z); g.camYaw = Math.atan2(-q.x + g.street.road.at(s, 0).x, -q.z + g.street.road.at(s, 0).z); g.snap = true; await w.H.tk(2); T.wait = 0; T.dir = dir; T.s = s - dir * 9; T.way = 0; T.car.group.visible = true; for (const o of N.traffic) if (o !== T && Math.abs(o.s - s) < 30) o.s = s + 90; await w.H.tk(6); return w.lab(); };
w.aboard = async (s, dir) => { await w.bus(s, dir); w.tap('Hop on'); for (let i = 0; i < 30 && !(g.tour.on?.step === 1); i++) await w.H.tk(10); await w.H.tk(12); return w.lab(); };
w.look = (local) => { g.camYaw = T.car.group.rotation.y + local; };
w.jump = async (s) => { const q = g.street.road.at(s, 0); T.s = s; g.player.pos.set(q.x, 0, q.z); await w.H.tk(3); };
