// What every job shares: the clock, the task card, knocking off early, and what happens if you get run over in the middle of it. Pumps and the UPS Store use it.
import { ui } from './ui.js';
import { cash } from './money.js';

const pad = (n) => String(n).padStart(2, '0');
// c: the task card. o: { word: 'PUMPS', last: 'LAST CAR', time, tick(dt) }
export function startShift(g, c, o) {
  const M = g.money, S = (g.shift = { n: 0, made: 0, left: o.time, run: false, over: false, ready: false, quit() { if (S.ready && !S.over && !g.petting) S.over = 'quit'; } });
  const clock = () => { const t = Math.max(0, Math.ceil(S.left)); c.label((S.left > 0 ? `${o.word} ${Math.floor(t / 60)}:${pad(t % 60)}` : o.last) + (S.made ? ` · ${cash(S.made)}` : '')); };
  const tick = (dt) => { if (S.run && !S.over) { S.left -= dt; clock(); } if (M.dying) S.over ||= 'hurt'; g.npcs.hazT = 9; o.tick?.(dt); }; g.everyFrame.add(tick);
  return Object.assign(S, {
    clock, begin: (text) => { S.ready = true; return c.start(text, `${o.word} ${Math.floor(o.time / 60)}:${pad(o.time % 60)}`); },
    until: (fn) => new Promise((res) => { const f = (dt) => { if (S.over) { g.everyFrame.delete(f); return res(false); } if (fn(dt)) { g.everyFrame.delete(f); res(true); } }; g.everyFrame.add(f); }),
    // Money in hand
    pay(n, bills, at) { S.made += n; M.change(n); if (bills) M.burst(at || g.player.pos, bills); clock(); g.trip.write?.(); },
    // Wait for the ambulance, or for the screen to go dark
    async dark() { S.run = false; g.setObjective(null); if (S.over === 'hurt') await new Promise((r) => { const w = () => { if (!M.dying) { g.everyFrame.delete(w); r(); } }; g.everyFrame.add(w); }); else await ui.fade(true, 300); g.flat = g.sorry = null; const f = g.player.flat; f.scale.set(1, 1, 1); f.rotation.set(0, 0, 0); f.position.set(0, 0, 0); g.player.pose(null, 1); },
    // The card says how it went. id: which job, so your best is remembered
    async finish(id, line) { S.run = false; g.everyFrame.delete(tick); const j = (M.jobs[id] ||= { n: 0, best: 0 }), quit = S.over, best = S.made > j.best; if (!quit) j.n++; if (best) j.best = S.made; g.trip.write?.(); c.text(!quit && best && j.n > 1 ? 'Shift over. Your best yet' : 'Shift over'); c.label(line); await new Promise((r) => setTimeout(r, quit ? 1200 : 2600)); await c.end(); g.shift = null; await c.back(); },
  });
}
