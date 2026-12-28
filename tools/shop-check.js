// Quick helpers on top of play-check.js: what the buttons say, press one, stand somewhere, walk into a visit. await import('/tools/shop-check.js')
await import('/tools/play-check.js'); const w = window, g = w.g; g.money.cash = 100000; w.N.visits.off = true;
w.lab = () => [...document.querySelectorAll('#pets button.on span')].map((e) => e.textContent);
w.tap = (t) => { const b = [...document.querySelectorAll('#pets button.on')].find((e) => e.textContent.includes(t)); if (!b) throw new Error(`no "${t}" in ${w.lab()}`); b.click(); };
w.put = async (x, z, yaw) => { g.player.pos.set(x, 0, z); if (yaw !== undefined) g.camYaw = g.player.group.rotation.y = yaw; g.snap = true; await w.H.tk(3); };
w.when = async (q, f) => { let v; while (!(v = f())) await w.nap(30); return v; };
w.clean = () => document.querySelector('#sheet')?.remove();
// visit('james', 'jamesVisit'): in through the door, fades and all
w.visit = async (file, fn, ...more) => { const m = await w.mod(file), { ui } = await w.mod('ui'); w.gone = false; m[fn](g, ui, w.when, ...more).then(() => { w.gone = true; }); await w.nap(1200); await w.H.tk(40); await w.nap(700); await w.H.tk(20); return g.world?.place; };
// Run a scene forward, taking the first answer each time, until stop() or a choice containing `text` is up
w.runTo = async (text, stop = () => false, max = 400) => { for (let i = 0; i < max; i++) { await w.H.tk(6); await w.nap(12); const c = [...document.querySelectorAll('#choices button')]; if (stop()) return 'stop'; if (c.some((b) => b.textContent.includes(text))) return text; if (c.length) { await w.nap(120); c[0].click(); } } return 'timeout'; };
