// Plays valet shifts by itself, faster than real time, and reports what happened.
// Open ?skip=2&task=9 then: const V = await import('/tools/valet-check.js'); await V.ready(); V.run({ shifts: 1 }); … V.log
const g = window.__g, zz = (ms) => new Promise((r) => setTimeout(r, ms)); let input; export const log = []; export const st = { stop: false, done: false };
const mod = (f) => performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes(`/src/${f}.js`));
export async function ready() { input = (await import(mod('input'))).input; g.money.off = true; g.npcs.visits.off = true; for (let i = 0; i < 100 && !(g.roadwork.state.on && !g.roadwork.state.busy && g.control); i++) await zz(200); }
export async function begin() { const p = g.player.pos; p.set(-7.6, 0, 10.8); g.snap = true; g.control = true; for (let i = 0; i < 50 && !g.offers().some((o) => /valet/.test(o.label)); i++) await zz(100); g.offers().find((o) => /valet/.test(o.label)).run(); }
const R = () => g.street.road;
// Where to steer: down the lane, round if it's behind you, then into the space
function route(D) { const P = D.goal, S0 = g.valet.stop, W = (s, d) => { const q = R().at(s, d); return [q.x, q.z]; }, dir = [Math.sin(P.a), Math.cos(P.a)], into = [[P.x - dir[0] * 5.2, P.z - dir[1] * 5.2], [P.x + dir[0] * 0.1, P.z + dir[1] * 0.1], [P.x + dir[0] * 3, P.z + dir[1] * 3]];
  if (P.side > 0) return [W(S0 - 4, 2), W((S0 + P.s) / 2, 2), W(P.s + 9, 1.6), ...into]; const u = P.s > S0 ? S0 - 5 : Math.max(48.5, P.s - 14), west = P.s - u; return [...(P.s > S0 ? [] : [W(S0 - 8, 2.2), W(u + 6, 2.4)]), W(u, 2.4), W(u - 3.6, 0.6), W(u - 4.4, -2.2), W(u - 2.4, -4.6), W(u + 1.5, -4.4), ...(west > 22 ? [W(u + 7, -3.2), W(P.s - 12, -3.2)] : []), W(P.s - 7, -2.2), ...into]; }
export async function run({ shifts = 1, wild = 0, dt = 1 / 60, per = 12, slow = 0 } = {}) {
  st.done = false; for (let k = 0; k < shifts && !st.stop; k++) {
    await begin(); let D = null, path = [], i = 0, t = 0, worst = 0, stuck = 0, T0 = g.now; const cars = [];
    while ((g.shift || t < 3) && !st.stop && t < 400) {
      for (let n = 0; n < per; n++) {
        const d = g.driving; if (d && d !== D) { D = d; path = route(D); i = 0; D.t0 = t; cars.push({ goal: [Math.round(D.goal.s), D.goal.side], type: D.car.type }); }
        if (d) {
          const at = [D.x, D.z]; while (i < path.length - 2 && Math.hypot(path[i][0] - at[0], path[i][1] - at[1]) < 3.4) i++; const T = path[i], w = Math.atan2(T[0] - at[0], T[1] - at[1]); let da = Math.atan2(Math.sin(w - D.a), Math.cos(w - D.a)); const f = D.fit(), last = i >= path.length - 3, want = last ? (f.u > -0.25 ? 0 : Math.min(4.5, Math.sqrt(2 * 3 * Math.max(0, -f.u - 0.15)))) : Math.abs(da) > 0.5 ? 4.4 : 9 + wild * 4;
          input.x = Math.max(-1, Math.min(1, -da * 2.2)) + (wild ? (Math.random() - 0.5) * wild : 0); input.y = D.v > want + 0.4 ? -0.6 : D.v < want ? 0.8 : 0; if (Math.abs(D.v) < 0.15 && !last) stuck += dt; else stuck = 0; if (stuck > 4) { log.push(`STUCK at ${D.x.toFixed(1)},${D.z.toFixed(1)} wp ${i}`); stuck = 0; i = Math.min(path.length - 1, i + 1); }
          const q = R().project(D.x, D.z); worst = Math.max(worst, Math.abs(q.d)); if (t - D.t0 > 45) { log.push('gave up on a space'); D.x = D.goal.x; D.z = D.goal.z; D.a = D.goal.a; D.v = 0; }
        } else { input.x = input.y = 0; if (D) { Object.assign(cars.at(-1), { took: +(t - D.t0).toFixed(1), dents: D.dents, w: +D.fit().w.toFixed(2), u: +D.fit().u.toFixed(2), da: +D.fit().da.toFixed(2) }); D = null; } const o = g.objective; if (g.control && g.shift && o && !g.flat) { const p = g.player.pos, dx = o.x - p.x, dz = o.z - p.z, l = Math.hypot(dx, dz); if (l > 1.5) { p.x += dx / l * 8 * dt; p.z += dz / l * 8 * dt; } } }
        window.__tick(dt); t += dt; await null; await null; if (g.driving && st.watch) st.watch(g.driving);
      } await zz(slow);
    }
    log.push({ secs: Math.round(t), cars, cash: g.money.cash, worst: +worst.toFixed(2), card: document.querySelector('#task').innerText.replace(/\n/g, ' ') });
  } input.x = input.y = 0; st.done = true;
}
