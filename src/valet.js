// Parking cars at Lucky's. Enzo hands you the job, guests pull up, you put each car in the orange space and run the keys back.
import * as THREE from 'three';
import { angDiff, box, clamp, cyl, lerp, mesh, paint, rr, smooth, xf, MAT_GLOW, MAT_SHINY } from './geo.js';
import { makeCar } from './cars.js';
import { makePerson } from './people.js';
import { collide, stall, stallAt } from './street.js';
import { createDrive, solid } from './drive.js';
import { VALET, STARS } from './config.js';
import { cash } from './money.js';
import { bubble, ui } from './ui.js';
import { spokenTime } from './voices.js';
import { input } from './input.js';
import { sfx } from './audio.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), ease = (dt, r) => 1 - Math.exp(-dt * r), any = (a) => a[Math.floor(Math.random() * a.length)], mix = (l) => l.map((k) => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
const DESK = { x: -7.75, z: 11.15 }; // where you hand over the keys, on the red carpet in front of Enzo

// The space you're after, painted on the road: an outline and three arrows. Orange, then green once you're in it
function marker() {
  const make = (c) => { const l = [], y = 0.1; for (const s of [1, -1]) l.push(xf(box(0.16, 0.03, 5.3, c, 0), s * 1.42, y, 0)); l.push(xf(box(3, 0.03, 0.16, c, 0), 0, y, 2.62)); for (const z of [-2.1, -1.1, -0.1]) for (const s of [1, -1]) l.push(xf(box(0.9, 0.03, 0.2, c, 0), s * 0.29, y, z, s * 0.72)); return mesh(l, MAT_GLOW, false, false); };
  const g = new THREE.Group(), a = make('#ff7a1a'), b = make('#5fd06a'); b.visible = false; g.add(a, b); g.visible = false; return { g, green(on) { a.visible = !on; b.visible = on; } };
}
// A key big enough to see from across the street, on a red Lucky's tag
function makeKey() {
  const G = '#e3bf62', m = mesh([xf(paint(new THREE.TorusGeometry(0.055, 0.016, 5, 9), G, 0.05), 0, -0.02, 0, Math.PI / 2), xf(box(0.022, 0.16, 0.03, G, 0.04), 0, -0.14, 0), xf(box(0.022, 0.022, 0.05, G, 0.04), 0, -0.2, 0.034), xf(box(0.022, 0.022, 0.04, G, 0.04), 0, -0.16, 0.03), xf(box(0.02, 0.13, 0.08, '#b8322c', 0.03), 0.02, -0.1, -0.07, 0, 0.5), xf(cyl(0.02, 0.02, 0.026, 6, '#f7ead0', 0), 0.02, -0.12, -0.08, 0, 0.5, Math.PI / 2)], MAT_SHINY, true, false); m.scale.setScalar(1.15); return m;
}

export function createValet(g) {
  const { street, npcs, scene } = g, R = street.road, boss = g.valets[0], home = boss.group.rotation.y, S0 = R.project(-8.4, 6).s, lot = [], mark = marker(), zebra = [-52, 8].map((x) => street.near(x)); scene.add(mark.g); let S = null, turn = null;
  const M = g.money, V = VALET, say = (t, ms = 3) => bubble(boss.group, t, { who: 'Enzo', y: 2.15, t: ms, wait: false });

  // ---------- Which space ----------
  const free = (P) => [1.4, 0, -1.4].every((o) => { const x = P.x + Math.sin(P.a) * o, z = P.z + Math.cos(P.a) * o, q = { x, y: 0, z }; collide(q, 1.12); return Math.hypot(q.x - x, q.z - z) < 0.02; }) && !lot.some((c) => Math.hypot(c.P.x - P.x, c.P.z - P.z) < 2);
  function choose(n) { // the first is straight ahead, the next one's a U-turn, and after that it's anybody's guess
    const L = { ahead: [], round: [], back: [] }; for (let i = stallAt(50); i <= stallAt(168); i++) for (const side of [1, -1]) { const P = stall(R, i, side); if (zebra.some((z) => Math.abs(z - P.s) < 4.6) || !free(P)) continue; if (side > 0) { if (P.s < S0 - 12) L.ahead.push(P); } else if (P.s > S0 + 6) L.round.push(P); else if (P.s < S0 - 14 && P.s > 61) L.back.push(P); } // with room to turn round before the end
    const near = (l, far) => l.filter((P) => Math.abs(P.s - S0) < far), kinds = n === 0 ? [L.ahead, near(L.round, 40)] : n === 1 ? [near(L.round, 34)] : Math.random() < 0.6 ? [L.round, L.back] : [L.back, L.round]; return any(kinds.find((l) => l.length) || [...L.round, ...L.back, ...L.ahead]);
  }

  // ---------- Guests and their cars ----------
  const unseen = (x, z) => { const e = g.camera.matrixWorld.elements, dx = x - e[12], dz = z - e[14], l = Math.hypot(dx, dz) || 1, half = Math.atan(Math.tan(g.camera.fov * Math.PI / 360) * g.camera.aspect); return Math.acos(clamp(-(dx * e[8] + dz * e[10]) / (l * (Math.hypot(e[8], e[10]) || 1)), -1, 1)) > half + 0.28; };
  // Now and then it's somebody famous: once in the first three cars, and about one in four after that. Everybody on the list gets a turn before anybody comes back
  const famous = []; function nextStar() { if (!famous.length) famous.push(...mix(STARS)); const G = famous.shift(); return { G, star: true, base: rr(...V.star), car: G.car, line: G.valet }; }
  function nextGuest() { const c = S.sent++; if (c === S.lucky || (c > S.lucky && Math.random() < 0.25)) return nextStar(); const i = S.n % V.guests.length; if (!i) S.order = mix(V.guests); const G = S.order[i], k = Math.floor(S.n / V.guests.length); S.first[G.who] ??= Math.random() < 0.5 ? 0 : 1; const j = (S.first[G.who] + k) % 2; S.n++; return { G, car: G.cars[j], line: G.lines[j] }; }
  // They come down the road like anybody else and stop at the red carpet. They set off from wherever you aren't looking
  function send() {
    const q = nextGuest(), car = makeCar(q.car[0], q.car[1], { s: q.car[0] === 'gwagon' ? 1.08 : 1 }), t = { car, s: 0, dir: -1, sp: 9.2, v: 8.5, guest: true }, e = { ...q, name: q.car[2], car, t, on: false, there: false, wait: 0 }; e.stop = { dir: -1, s: S0 - 7, only: t }; car.group.visible = false; scene.add(car.group);
    e.tick = (dt) => {
      if (e.there) return; if (!e.on) {
        e.wait += dt; for (const s of e.wait > 5 ? [S0 + 76] : [S0 + 34, S0 + 44, S0 + 54, S0 + 64]) { const p = R.at(s, 2.1); if (npcs.traffic.some((o) => o.car.group.visible && o.dir === -1 && Math.abs(o.s - s) < 10) || (g.driving && Math.hypot(g.driving.x - p.x, g.driving.z - p.z) < 12) || (e.wait <= 5 && !unseen(p.x, p.z))) continue; e.on = true; t.s = s; car.group.visible = true; npcs.traffic.push(t); npcs.stops.push(e.stop); break; } return;
      }
      if (t.s - S0 < 0.45 && t.v < 0.6) { e.there = true; npcs.traffic.splice(npcs.traffic.indexOf(t), 1); e.stop.only = null; e.stop.s = t.s; e.solid = solid(car); sfx.cardoor(car.group.position); alight(e); if (q.star) ui.alert(`${q.G.who.toUpperCase()} JUST PULLED UP`, true); }
    };
    e.leave = () => { const i = npcs.stops.indexOf(e.stop); if (i >= 0) npcs.stops.splice(i, 1); const j = npcs.traffic.indexOf(t); if (j >= 0) npcs.traffic.splice(j, 1); e.solid?.(); e.solid = null; }; return e;
  }
  // Out of the curb side, across the carpet and in to dinner
  function alight(e) {
    const p = makePerson(e.G.look), c = e.car.group.position, a = e.car.group.rotation.y, side = (w, l) => V3(c.x - Math.cos(a) * w + Math.sin(a) * l, 0, c.z + Math.sin(a) * w + Math.cos(a) * l), way = [side(e.car.hw - 0.25, -0.2), side(e.car.hw + 0.55, -0.2), V3(-8.45, 0, 9.4), V3(-8.45, 0, 14), V3(-8.25, 0, 20.8)]; let i = 1, t = 0; p.group.position.copy(way[0]); p.group.rotation.y = a - Math.PI / 2; scene.add(p.group); p.pose('sit', 1);
    const walk = (dt) => {
      t += dt; const q = p.group.position; if (t < 0.55) { const k = smooth(t / 0.55); q.lerpVectors(way[0], way[1], k); q.y = lerp(-0.12, 0, k); if (t > 0.15) p.pose(null); p.update(dt, 0); return; } q.y = 0;
      if (t < 0.7 && !e.spoke) { e.spoke = true; bubble(p.group, e.line, { who: e.G.who, y: 2.05, t: 3.2, wait: true }); p.pose('point'); e.talk = Math.max(1.6, spokenTime(e.line, e.G.who) - 0.6); } if (t < 0.55 + (e.talk || 0)) { const w = Math.atan2(g.player.pos.x - q.x, g.player.pos.z - q.z); p.group.rotation.y += angDiff(p.group.rotation.y, w) * ease(dt, 7); p.update(dt, 0); return; } p.pose(null);
      const T = way[Math.max(2, i)]; i = Math.max(2, i); const dx = T.x - q.x, dz = T.z - q.z, l = Math.hypot(dx, dz); if (l < 0.25) { if (++i >= way.length) { g.everyFrame.delete(walk); sfx.door(q); scene.remove(p.group); return; } } p.group.rotation.y += angDiff(p.group.rotation.y, Math.atan2(dx, dz)) * ease(dt, 8); q.x += dx / (l || 1) * 1.7 * dt; q.z += dz / (l || 1) * 1.7 * dt; p.update(dt, 1.7);
    }; g.everyFrame.add(walk);
  }
  // Parked cars from an earlier shift are gone once you're well away, or looking somewhere else
  const clear = () => { for (const c of [...lot]) { const d = Math.hypot(c.P.x - g.player.pos.x, c.P.z - g.player.pos.z); if (!S && (!g.outside || d > 95 || (d > 34 && unseen(c.P.x, c.P.z)))) { lot.splice(lot.indexOf(c), 1); c.free?.(); scene.remove(c.car.group); } } };

  // ---------- Around the shift ----------
  const until = (fn) => new Promise((res) => { const f = (dt) => { if (S.over) { g.everyFrame.delete(f); return res(false); } if (fn(dt)) { g.everyFrame.delete(f); res(true); } }; g.everyFrame.add(f); });
  const at = (p, r) => { g.setObjective(p, []); return until(() => g.control && !g.air && Math.hypot(g.player.pos.x - p.x, g.player.pos.z - p.z) < r); };
  const clock = (c) => { const t = Math.max(0, Math.ceil(S.left)); c.label((S.left > 0 ? `VALET ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : 'LAST CAR') + (S.cost ? ` · HITS −${cash(S.cost)}` : '') + (S.made ? ` · ${cash(S.made)}` : '')); };
  const face = (p) => { turn = p && Math.atan2(p.x - boss.pos.x, p.z - boss.pos.z); };
  const key = makeKey(), hold = (on) => { key.removeFromParent(); if (on) { const p = g.player, q = p.carry ? (p.carryL ? null : 'foreL') : 'foreR'; if (q) { key.position.set(0, -0.33, 0.02); p.bone(q).add(key); } } };
  const vest = (on) => { if (on) g.player.wear({ vest: '#b8322c' }); else { delete g.outfit.vest; g.player.wear({}); } };
  g.everyFrame.add((dt) => { boss.group.rotation.y += angDiff(boss.group.rotation.y, turn ?? home) * ease(dt, 6); clear(); });

  async function shift(c) {
    S = g.shift = { n: 0, sent: 0, lucky: Math.floor(Math.random() * 3), cars: 0, dents: 0, cost: 0, made: 0, left: V.time, run: false, over: false, first: {}, order: [], quit() { if (S && !S.over && S.ready && !g.petting) S.over = 'quit'; } }; const me = S, pl = g.player, cam = g.camera; let e = null, D = null; g.control = false; g.setObjective(null);
    const tick = (dt) => { if (me.run) { me.left -= dt; clock(c); } if (M.dying) me.over ||= 'hurt'; e?.tick(dt); npcs.hazT = 9; }; g.everyFrame.add(tick);
    // Enzo has a word
    npcs.clearHazards(); npcs.tbone.hide(); ui.hint('', 1); ui.bars(true); const p0 = pl.pos.clone(), y0 = pl.group.rotation.y, spot = V3(-8.15, 0, 12.75), to = Math.atan2(boss.pos.x - spot.x, boss.pos.z - spot.z), tall = cam.aspect < 1; e = send(); face(spot); boss.pose('hold');
    const eye = tall ? V3(-7.35, 1.6, 7.2) : V3(-7.7, 1.55, 8.4), aim = V3(-7.15, tall ? 1.3 : 1.2, 12.6), c0 = cam.position.clone(), l0 = (g.lookAtV || aim).clone(), lk = V3(0, 0, 0), f0 = cam.fov, line = async (t) => { ui.say('Enzo', t); await g.shot(Math.max(1.8, spokenTime(t, 'Enzo') + 0.15), (k, s, dt) => { pl.update(dt, 0); boss.nudge('head', Math.sin(s * 7) * 0.05, 0, 0); cam.position.copy(eye); cam.lookAt(aim); }); };
    await g.shot(0.9, (k, s, dt) => { const m = smooth(k); pl.pos.set(lerp(p0.x, spot.x, m), 0, lerp(p0.z, spot.z, m)); pl.group.rotation.y = y0 + angDiff(y0, to) * m; pl.update(dt, 1.4 * (1 - k)); cam.position.lerpVectors(c0, eye, m); lk.lerpVectors(l0, aim, m); cam.lookAt(lk); cam.fov = lerp(f0, tall ? 64 : 46, m); });
    await line(M.shifts ? V.again : V.hello); sfx.rustle(); g.cut(0.3); vest(true); if (!M.shifts) await line(V.rules); g.lookAtV = aim.clone(); ui.bars(false); boss.pose('wave'); face(null); g.camYaw = pl.group.rotation.y = 0.35 + Math.PI; g.control = true; me.ready = true; await c.start(`Get in the ${e.name}`, 'VALET 2:00');

    while (!me.over) {
      // Into the next car, once it's here
      c.text(e.there ? `Get in the ${e.name}` : 'Wait for the next car'); const q = R.at(S0, 2.1); g.setObjective({ x: q.x, z: q.z }, []); let told = e.there;
      if (!await until(() => { if (e.there && !told) { told = true; c.text(`Get in the ${e.name}`); } const p = pl.pos, k = e.car.group.position; return e.there && g.control && !g.air && Math.abs(p.y) < 0.4 && Math.hypot(p.x - k.x, p.z - k.z) < 2.75; })) break;
      const e0 = e, P = choose(me.cars), par = 4.5 + Math.abs(P.s - S0) / 7 + (P.side > 0 ? 0 : P.s > S0 ? 3 : 5); e.leave(); g.cut(0.35); sfx.cardoor(e.car.group.position); D = createDrive(g, e.car, { limits: [43.5, g.roadwork.state.done ? R.length - 60 : 184], far: 'That’s as far as Enzo lets you take it', dents: V.dents, onDent: () => { const off = e0.star ? Math.round(e0.base / 1000) * 100 : V.dent; me.dents++; me.cost += off; clock(c); return cash(off); } }); D.goal = P; D.start(); me.run = true; mark.g.position.set(P.x, 0, P.z); mark.g.rotation.y = P.a; mark.green(false); mark.g.visible = true; g.setObjective({ x: P.x, z: P.z }, []); c.text('Park it in the orange space');
      if (!me.cars) ui.hint(input.touch ? 'Push the stick to drive, pull it back to brake, hold the bolt for turbo' : 'W to drive, A and D to steer, S to brake and reverse, hold Shift for turbo, Space to honk', 6500); const was = e; e = null; let still = 0, t = 0, gone = false;
      if (!await until((dt) => { t += dt; if (!gone && Math.hypot(D.x - q.x, D.z - q.z) > 13 && me.left > 6) { gone = true; e = send(); } const f = D.fit(), inn = Math.abs(f.u) < 1 && Math.abs(f.w) < 0.68 && Math.abs(f.da) < 0.3; mark.green(inn); still = Math.abs(D.v) < 0.3 ? still + dt : 0; if (still > 1.4 && still < 1.4 + dt * 1.5 && !inn && f.far < 2.6) ui.hint('Nearly. Get it between the lines', 2500); return inn && still > 0.4; })) break;
      // Out you get. Tips depend on the clock, the lines and the bodywork
      const f = D.fit(), straight = 1 - clamp((Math.abs(f.w) / 0.68 + Math.abs(f.da) / 0.3) / 2, 0, 1), fast = 1 - clamp((t - par) / (par * 1.5), 0, 1), tip = Math.max(V.least, was.star ? Math.round(was.base * (0.6 + 0.25 * fast + 0.15 * straight - 0.1 * D.dents) / 1000) * 1000 : Math.round((V.tip + V.fast * fast + V.straight * straight - V.dent * D.dents) / 50) * 50), hits = D.dents; D.hold = true; if (f.back) ui.alert('BACKED IN. SHOW-OFF.'); else if (!hits && straight > 0.8) ui.alert('PERFECT'); sfx.setdown();
      g.cut(0.35); sfx.cardoor(was.car.group.position); D.stop(boss.pos); lot.push({ car: was.car, P, free: D.free }); D = null; mark.g.visible = false; hold(true); g.control = true; me.cars++;
      // Run the keys back
      c.text('Run the keys back to Enzo'); if (me.cars === 1 && !input.touch) ui.hint('Hold Shift to run', 3000); const t0 = me.left; if (!e && me.left > 6) e = send(); if (!await at(DESK, 1.7)) break;
      hold(false); me.made += tip; M.change(tip); M.burst(boss.pos, was.star ? 22 : 8); if (was.star) { ui.alert(`${cash(tip)} FROM ${was.G.who.toUpperCase()}`, true); sfx.shopbell(); } sfx.clink(); setTimeout(sfx.coin, 160); face(pl.pos); g.after(3, () => face(null)); clock(c); g.trip.write?.(); if (was.star) say(was.G.enzo, 4.5); if (!e) { if (was.star) await until(((t) => (dt) => (t += dt) > 3.4)(0)); break; } if (!was.star) say(hits ? V.dented[me.cars % V.dented.length] : t0 - me.left > 22 ? V.slow : V.clean[(me.cars - 1) % V.clean.length]);
    }

    // Knocking off
    me.run = false; hold(false); g.setObjective(null); mark.g.visible = false; const quit = me.over;
    if (quit) { // wherever you are, the car gets parked for you while the screen's dark
      if (quit === 'hurt') await new Promise((r) => { const w = () => { if (!M.dying) { g.everyFrame.delete(w); r(); } }; g.everyFrame.add(w); }); else await ui.fade(true, 300);
      if (D) { const k = D.car; D.stop(boss.pos); D.free(); scene.remove(k.group); } if (e) { e.leave(); scene.remove(e.car.group); } e = null; vest(false);
      if (quit === 'quit') { g.flat = g.sorry = null; pl.flat.scale.set(1, 1, 1); pl.flat.rotation.set(0, 0, 0); pl.flat.position.set(0, 0, 0); pl.pose(null, 1); pl.pos.set(-8.2, 0, 11.6); g.camYaw = pl.group.rotation.y = Math.atan2(boss.pos.x + 8.2, boss.pos.z - 11.6); g.snap = true; g.control = true; face(pl.pos); ui.fade(false, 350); say(V.quit); }
    } else { g.control = true; me.made += V.wage; M.change(V.wage); say(me.dents > me.cars / 2 ? V.rough : V.good, 4); M.shifts++; if (e) { e.leave(); scene.remove(e.car.group); e = null; } g.after(3.2, () => { if (!g.shift && !g.world) { g.cut(0.3); vest(false); } else vest(false); }); }
    g.everyFrame.delete(tick); const best = me.made > M.best; if (best) M.best = me.made; g.trip.write?.();
    c.text(quit ? 'Shift over' : best && M.shifts > 1 ? 'Shift over. Your best yet' : 'Shift over'); c.label(`${me.cars} CAR${me.cars === 1 ? '' : 'S'} · ${me.dents ? `${me.dents} DENT${me.dents > 1 ? 'S' : ''}` : 'NO DENTS'} · ${cash(me.made)}`); g.after(4, () => face(null)); await new Promise((r) => setTimeout(r, quit ? 1200 : 2600)); await c.end(); S = g.shift = null; await c.back();
  }
  return { shift, lot, choose, stop: S0, near: () => !S && g.outside && !g.world && Math.hypot(g.player.pos.x - boss.pos.x, g.player.pos.z - boss.pos.z) < 3.3, get state() { return S; } };
}
