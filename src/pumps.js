// Pumping gas at the Point Market. Gus hands you the job, cars pull in off the road, you fill each one to the number they asked for, and they tip like it's nothing.
import * as THREE from 'three';
import { angDiff, box, clamp, cyl, ico, lerp, mesh, paint, smooth, xf } from './geo.js';
import { makeCar } from './cars.js';
import { makePerson } from './people.js';
import { addCircle, Path } from './street.js';
import { solid } from './drive.js';
import { startShift } from './shift.js';
import { PUMPS, STARS } from './config.js';
import { cash } from './money.js';
import { bubble, ui } from './ui.js';
import { spokenTime } from './voices.js';
import { pumping, sfx } from './audio.js';
import { input } from './input.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), ease = (dt, r) => 1 - Math.exp(-dt * r), any = (a) => a[Math.floor(Math.random() * a.length)], mix = (l) => l.map((k) => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), rnd = (a, b) => a + (b - a) * Math.random();

export function createPumps(g) {
  const { street, npcs, scene } = g, R = street.road, { pump: P, gus: G0 } = street.point, V = PUMPS, M = g.money, home = -2.3, boss = makePerson({ skin: '#d99a72', hair: 'swoop', hairColor: '#e3ded3', beard: '#e9e4d8', topColor: '#1f55a5', bottomColor: '#1f55a5', under: '#f4f1ea', shoeColor: '#4a3226', hat: ['#c8322c', '#c8322c'], belly: 0.045, smile: true, h: 1.0 });
  boss.pos.set(G0.x, 0, G0.z); boss.group.rotation.y = home; scene.add(boss.group); addCircle(G0.x, G0.z, 0.32); let S = null, turn = null, guests = [], order = [], famous = [], sent = 0, lucky = 0; const seen = {};
  const near = () => Math.hypot(g.player.pos.x - boss.pos.x, g.player.pos.z - boss.pos.z), say = (t, ms = 3) => bubble(boss.group, t, { who: 'Gus', y: 2.15, t: ms, wait: false }), face = (p) => { turn = p && Math.atan2(p.x - boss.pos.x, p.z - boss.pos.z); };
  g.everyFrame.add((dt) => { if (!g.outside || Math.abs(g.player.pos.x - G0.x) > 90) return; boss.group.rotation.y += angDiff(boss.group.rotation.y, turn ?? home) * ease(dt, 6); boss.pose(turn === null && !S ? 'wave' : boss.poseName === 'wave' && S ? null : boss.poseName); boss.update(dt, 0); });

  // ---------- The number on the pump ----------
  const gauge = document.createElement('div'); gauge.id = 'gauge'; gauge.innerHTML = '<small></small><b></b><i></i><u><s></s></u>'; document.body.append(gauge); const [gAsk, gNum, gGal, gBar] = ['small', 'b', 'i', 's'].map((q) => gauge.querySelector(q));
  const read = (v, ask) => { gNum.textContent = `$${v.toFixed(2)}`; gGal.textContent = `${(v / 7.89).toFixed(3)} gal of Supreme`; gBar.style.width = Math.min(100, v / ask * 100) + '%'; gauge.classList.toggle('near', v > ask * 0.85 && v < ask - 0.5); gauge.classList.toggle('dot', Math.abs(v - ask) <= 0.5); gauge.classList.toggle('over', v > ask + 0.5); };

  // ---------- Customers ----------
  const unseen = (x, z) => { const e = g.camera.matrixWorld.elements, dx = x - e[12], dz = z - e[14], l = Math.hypot(dx, dz) || 1, half = Math.atan(Math.tan(g.camera.fov * Math.PI / 360) * g.camera.aspect); return Math.acos(clamp(-(dx * e[8] + dz * e[10]) / (l * (Math.hypot(e[8], e[10]) || 1)), -1, 1)) > half + 0.28; };
  const next = () => { const c = sent++; if (c === lucky || (c > lucky && Math.random() < 0.14)) { if (!famous.length) famous = mix(STARS); const q = famous.shift(); return { G: q, star: true, base: rnd(...V.star), car: q.car, ask: q.gas[0], line: q.gas[1] }; } if (!order.length) order = mix(V.guests); const q = order.shift(), i = (seen[q.who] = (seen[q.who] ?? Math.floor(Math.random() * q.asks.length)) + 1) % q.asks.length; return { G: q, car: q.car, ask: q.asks[i][0], line: q.asks[i][1] }; };
  const drop = (l, q) => { const i = l.indexOf(q); if (i >= 0) l.splice(i, 1); };

  // side 1 is the lane nearer the market, -1 the far one. Off the road, up to the pump, round past the shop and back out
  function send(side) {
    const q = next(), car = makeCar(q.car[0], q.car[1], { s: q.car[0] === 'gwagon' ? 1.08 : 1 }), X = P.x + side * P.lane, turnS = R.project(X - 7.5, 5).s, e = { ...q, name: q.car[2], car, side, X, state: 'road', wait: 0, v: 0, p: 0, u: 0, path: null }, t = { car, s: 0, dir: -1, sp: 8, v: 7, guest: true }, stop = { dir: -1, s: turnS - 10.5, only: t } /* traffic pulls up 7 m short of a stop, so this one only slows it down */; e.filler = V3(X - side * car.hw * 0.97, 0.95, P.z); const Zstop = P.z + car.half * 0.52;
    car.group.visible = false; scene.add(car.group); const G = car.group;
    const along = (dt, want, end) => { // drives itself along its path, and waits for anybody standing in front
      const a = G.rotation.y, sn = Math.sin(a), cs = Math.cos(a), me = g.player.pos, ahead = [{ x: me.x, z: me.z, r: 0.5, on: me.y < 1 }, ...guests.filter((o) => o !== e && o.car.group.visible).map((o) => ({ x: o.car.group.position.x, z: o.car.group.position.z, r: 1.6, on: true }))].some((o) => { if (!o.on) return false; const dx = o.x - G.position.x, dz = o.z - G.position.z, f = dx * sn + dz * cs, w = Math.abs(dx * cs - dz * sn); return f > 0 && f < car.half + 1.7 + o.r && w < car.hw + o.r; });
      e.held = ahead ? (e.held || 0) + dt : 0; if (e.held > 2.2) { e.held = -4; sfx.honk(G.position); } const left = e.path.length - e.p, lim = ahead ? 0 : end ? Math.min(want, Math.sqrt(2 * 1.9 * Math.max(0, left)) + 0.12) : want; e.v += clamp(lim - e.v, -9 * dt, 3.2 * dt); e.p += Math.max(0, e.v) * dt; const w = e.path.at(e.p); G.position.set(w.x, 0, w.z); G.rotation.y += angDiff(G.rotation.y, Math.atan2(w.tx, w.tz)) * ease(dt, 14); car.roll(e.v * dt);
      const dx = me.x - G.position.x, dz = me.z - G.position.z, f = dx * sn + dz * cs, l = dx * cs - dz * sn; if (me.y < 1 && Math.abs(f) < car.half + 0.3 && Math.abs(l) < car.hw + 0.3 && g.control) { const o = Math.sign(l) * (car.hw + 0.32) - l; me.x += cs * o; me.z -= sn * o; } return left;
    };
    const person = () => { const p = (e.man = makePerson(q.G.look)); p.group.visible = false; scene.add(p.group); return p; }; person(); const seat = () => V3(X + side * (car.hw - 0.25), 0, G.position.z + 0.15), stand = () => V3(X + side * (car.hw + 0.62), 0, G.position.z + 0.15);
    e.tick = (dt) => {
      if (e.state === 'road') {
        if (!e.on) { e.wait += dt; for (const s of e.wait > 5 ? [turnS + 84] : [turnS + 30, turnS + 42, turnS + 54, turnS + 66]) { const p = R.at(s, 2.1); if (npcs.traffic.some((o) => o.car.group.visible && o.dir === -1 && Math.abs(o.s - s) < 10) || (e.wait <= 5 && !unseen(p.x, p.z))) continue; e.on = true; t.s = s; G.visible = true; npcs.traffic.push(t); npcs.stops.push(stop); break; } return; }
        if (t.s < turnS + 1) { drop(npcs.traffic, t); drop(npcs.stops, stop); const o = G.position, a = R.at(R.project(o.x, o.z).s - 2.2, 2.1); e.path = new Path([[o.x, o.z], [a.x, a.z], [X - 2.6, a.z + 1.3], [X - 0.35, a.z + 5.2], [X, a.z + 10], [X, Zstop - 5], [X, Zstop]], 0.5); e.v = Math.max(1.5, t.v); e.state = 'in'; }
      } else if (e.state === 'in') { if (along(dt, 4.6, true) < 0.12) { e.state = 'there'; G.position.set(X, 0, Zstop); G.rotation.y = 0; e.solid = solid(car); e.t = 0; sfx.cardoor(G.position); if (q.star) ui.alert(`${q.G.who.toUpperCase()} NEEDS GAS`, true); } }
      else if (e.state === 'there' || e.state === 'boarding') { // out the door, says how much, and back in when it's done
        const p = e.man, a = seat(), b = stand(); if (!p.group.visible) { p.group.visible = true; p.group.position.copy(a); p.group.rotation.y = side * Math.PI / 2; p.pose('sit', 1); } e.t += dt; const k = smooth(clamp(e.t / 0.6, 0, 1)), out = e.state === 'there' ? k : 1 - k; p.group.position.lerpVectors(a, b, out); p.group.position.y = -0.12 * (1 - out); if (e.t > 0.15) p.pose(e.state === 'boarding' ? 'sit' : e.happy > 0 ? 'cheer' : null); e.happy -= dt;
        if (e.state === 'there') { const me = g.player.pos; p.group.rotation.y += angDiff(p.group.rotation.y, Math.atan2(me.x - b.x, me.z - b.z)) * ease(dt, 6); if (e.t > 0.6 && !e.asked) { e.asked = true; bubble(p.group, e.line, { who: q.G.who, y: 2.08 * (q.G.look.h || 1), t: 4.2 }); } } else p.group.rotation.y += angDiff(p.group.rotation.y, 0) * ease(dt, 6);
        p.update(dt, 0); if (e.state === 'boarding' && e.t > 0.7) { sfx.cardoor(G.position); p.group.visible = false; e.solid?.(); e.solid = null; e.state = 'out'; e.p = 0; e.v = 0; const o = G.position, m = R.at(R.project(-656, 6).s, 2.1), y = 38; e.path = new Path(side > 0 ? [[X, o.z], [X, o.z + 3], [X + 1.6, y - 1.8], [X + 5.5, y], [-671, y - 0.3], [-666, y - 3], [-664, y - 8.5], [-664, 20], [-663.6, 13.5], [-661, m.z + 1.7], [m.x, m.z]] : [[X, o.z], [X, o.z + 4], [X + 0.7, y - 1.2], [X + 3.4, y + 0.4], [-680, y + 0.2], [-671, y - 0.3], [-666, y - 3], [-664, y - 8.5], [-664, 20], [-663.6, 13.5], [-661, m.z + 1.7], [m.x, m.z]], 0.5); }
      } else if (e.state === 'out') { const left = e.path.length - e.p, s = R.project(-659, 6).s, busy = left > 5.5 && left < 13 && npcs.traffic.some((o) => o.car.group.visible && o.dir === -1 && o.s > s - 7 && o.s < s + 24); if (along(dt, busy ? 0 : 5, false) < 0.3) { t.s = R.project(G.position.x, G.position.z).s; t.v = e.v; t.sp = 8.5; npcs.traffic.push(t); e.state = 'away'; } }
      else if (e.state === 'away') { const d = Math.hypot(G.position.x - g.player.pos.x, G.position.z - g.player.pos.z); if (d > 100 || (d > 38 && unseen(G.position.x, G.position.z)) || !g.outside) e.gone(); }
    };
    e.gone = () => { drop(npcs.traffic, t); drop(npcs.stops, stop); e.solid?.(); scene.remove(G, e.man.group); drop(guests, e); e.state = 'gone'; }; e.leave = () => { e.state = 'boarding'; e.t = 0; }; guests.push(e); return e;
  }

  // ---------- Filling up ----------
  const RUBBER = '#1d1e21'; function hose(e) { // from the pump to the car, sagging a little
    const a = V3(P.x + e.side * 0.52, 1.42, P.z + 0.42), b = e.filler.clone().add(V3(-e.side * 0.3, 0.06, 0)), m = a.clone().lerp(b, 0.5); m.y = 0.42; m.z += 0.12; const c = new THREE.CatmullRomCurve3([a, a.clone().lerp(m, 0.5).add(V3(0, -0.16, 0)), m, m.clone().lerp(b, 0.55).add(V3(0, -0.12, 0)), b]), tube = new THREE.TubeGeometry(c, 14, 0.034, 5).toNonIndexed(); for (const k of ['uv', 'normal']) tube.deleteAttribute(k);
    const s = -e.side, N = [xf(box(0.3, 0.1, 0.08, '#c8322c', 0.03), s * 0.2, 0.05, 0, 0, 0, s * -0.12), xf(cyl(0.022, 0.022, 0.24, 6, '#c9ced2'), s * 0.02, 0.01, 0, 0, 0, Math.PI / 2 + s * 0.2), xf(box(0.16, 0.022, 0.05, RUBBER), s * 0.22, -0.05, 0, 0, 0, s * 0.25)].map((q) => xf(q, e.filler.x, e.filler.y, e.filler.z)); const o = mesh([paint(tube, RUBBER, 0.02), ...N]); scene.add(o); return o;
  }
  function splash(e) { const n = 14, l = Array.from({ length: n }, () => { const o = mesh(ico(rnd(0.025, 0.055), 0, any(['#e9c46a', '#f2d889', '#d9a94a'])), undefined, false, false); o.position.copy(e.filler); scene.add(o); return { o, v: V3(-e.side * rnd(0.6, 2.4), rnd(1, 3.2), rnd(-1.4, 1.4)) }; }), pud = mesh(xf(paint(new THREE.CircleGeometry(0.62, 9), '#8f7a4a', 0.04), 0, 0, 0, 0, -Math.PI / 2), undefined, false, true); pud.position.set(e.filler.x - e.side * 0.45, 0.085, e.filler.z); scene.add(pud); let t = 0; sfx.splat(e.filler); const f = (dt) => { t += dt; for (const q of l) { q.v.y -= 9 * dt; q.o.position.addScaledVector(q.v, dt); if (q.o.position.y < 0.08) q.o.visible = false; } const k = Math.min(1, t * 3) * clamp((9 - t) / 2, 0, 1); pud.scale.set(k || 0.001, 1, k || 0.001); if (t > 9) { g.everyFrame.delete(f); scene.remove(pud); for (const q of l) scene.remove(q.o); } }; g.everyFrame.add(f); }
  async function fill(e) {
    const pl = g.player, cam = g.camera, tall = cam.aspect < 1, s = e.side, spot = V3(e.filler.x - s * 0.58, 0, e.filler.z + s * 0.16), eye = V3(e.filler.x - s * (tall ? 1.15 : 1.35), 1.85, e.filler.z - (tall ? 3.9 : 3.3)), aim = V3(e.filler.x - s * 0.2, tall ? 0.75 : 1, e.filler.z + 0.5), h = hose(e), hand = e.filler.clone().add(V3(-s * 0.24, 0.07, 0)); let v = 0, on = false, t = 0, done = false, spill = 0;
    g.control = false; g.vel = 0; g.setObjective(null); ui.hint('', 1); g.cut(0.3); pl.pos.copy(spot); pl.group.rotation.y = s * Math.PI / 2; pl.pose(null, 1); gAsk.textContent = `Stop at $${e.ask}`; read(0, e.ask); gauge.classList.add('on'); sfx.nozzle(); const hum = pumping();
    const go = () => { on = true; t = 0; }, halt = () => { on = false; sfx.click(); if (v >= e.ask - 0.5) done = true; }, act = () => (on ? halt() : go()); go(); const key = (ev) => { if (ev.code === 'Space' && !ev.repeat && g.taps) { ev.preventDefault(); act(); } }; addEventListener('keydown', key);
    const gone = new Promise((res) => { const f = (dt) => {
      if (on) { t += dt; const r = 5 + Math.min(17, t * 5.5); v += r * dt; if (v > e.ask + 0.8 && (spill -= dt) < 0) { spill = 0.7; splash(e); } if (v > e.ask + 14) halt(); } hum.set(on ? 1 : 0, 0.85 + Math.min(1, t / 3) * 0.35); read(v, e.ask);
      g.taps = done || S.over ? null : on ? [{ label: 'Stop', icon: 'no', run: act }] : [{ label: 'A little more', icon: 'pump', run: act }, { label: 'That’s enough', icon: 'no', run: () => { done = true; } }]; if (done || S.over) { g.everyFrame.delete(f); res(); } }; g.everyFrame.add(f); });
    await g.hold(gone, (dt) => { pl.reach = { R: hand }; pl.update(dt, 0); cam.position.copy(eye); cam.fov = tall ? 66 : 52; cam.lookAt(aim); });
    removeEventListener('keydown', key); hum.stop(); g.taps = null; input.jump = false; gauge.classList.remove('on', 'near', 'dot', 'over'); pl.reach = null; scene.remove(h); h.geometry.dispose(); g.cut(0.3); g.camYaw = pl.group.rotation.y = s * Math.PI / 2; g.snap = true; g.control = true; return v;
  }

  // ---------- The shift ----------
  async function shift(c) {
    const pl = g.player, cam = g.camera, first = !M.jobs.pumps?.n; g.control = false; g.setObjective(null); sent = 0; lucky = Math.floor(rnd(0, 3)); let spare = 0; S = startShift(g, c, { word: 'PUMPS', last: 'LAST CAR', time: V.time }); const me = S, vest = (on) => { if (on) pl.wear({ vest: '#1f55a5' }); else { delete g.outfit.vest; pl.wear({}); } };
    npcs.clearHazards(); npcs.tbone.hide(); npcs.charlie.hide(); ui.hint('', 1); ui.bars(true); const spot = V3(boss.pos.x - 1.35, 0, boss.pos.z + 1.25), p0 = pl.pos.clone(), y0 = pl.group.rotation.y, to = Math.atan2(boss.pos.x - spot.x, boss.pos.z - spot.z), tall = cam.aspect < 1, eye = V3(boss.pos.x + (tall ? 1.4 : 1.9), 1.7, boss.pos.z + (tall ? 5.6 : 4.4)), aim = V3(boss.pos.x - 0.7, tall ? 1.25 : 1.2, boss.pos.z + 0.4), c0 = cam.position.clone(), l0 = (g.lookAtV || aim).clone(), lk = V3(0, 0, 0), f0 = cam.fov; face(spot); boss.pose('hold');
    const line = async (t) => { ui.say('Gus', t); await g.shot(Math.max(1.8, spokenTime(t, 'Gus') + 0.15), (k, s, dt) => { pl.update(dt, 0); boss.nudge('head', Math.sin(s * 7) * 0.05, 0, 0); cam.position.copy(eye); cam.lookAt(aim); }); };
    const drive = (dt) => { for (const e of [...guests]) e.tick(dt); if (me.over || !me.ready) return; spare -= dt; if (me.left > 9 && spare < 0) { const free = [1, -1].filter((s) => !guests.some((e) => e.side === s && ['road', 'in', 'there', 'boarding'].includes(e.state))); if (free.length && guests.filter((e) => e.state === 'road').length < 1) { spare = 3.5; send(any(free)); } } }; g.everyFrame.add(drive);
    send(1); await g.shot(0.9, (k, s, dt) => { const m = smooth(k); pl.pos.set(lerp(p0.x, spot.x, m), 0, lerp(p0.z, spot.z, m)); pl.group.rotation.y = y0 + angDiff(y0, to) * m; pl.update(dt, 1.4 * (1 - k)); cam.position.lerpVectors(c0, eye, m); lk.lerpVectors(l0, aim, m); cam.lookAt(lk); cam.fov = lerp(f0, tall ? 62 : 46, m); });
    await line(first ? V.hello : V.again); sfx.rustle(); g.cut(0.3); vest(true); if (first) await line(V.rules); ui.say('', '', 1); g.lookAtV = aim.clone(); ui.bars(false); boss.pose(null); face(null); g.camYaw = pl.group.rotation.y = -Math.PI * 0.62; g.control = true; await S.begin('Wait for a car');

    while (!me.over) {
      const up = () => guests.filter((e) => e.state === 'there' && e.asked); let e = up()[0]; if (!e) { c.text('Here comes one'); g.setObjective(null); if (me.left <= 0 && !guests.some((q) => ['road', 'in', 'there'].includes(q.state))) break; if (!await me.until(() => up().length || (me.left <= 0 && !guests.some((q) => ['road', 'in', 'there'].includes(q.state))))) break; e = up()[0]; if (!e) break; }
      me.run = true; const T = me.left, at = (q) => V3(q.filler.x - q.side * 0.6, 0, q.filler.z); c.text(`$${e.ask} in the ${e.name}`); const goal = at(e); g.setObjective(goal, []); let lit = true; /* the marker steps aside once you're standing in it */ if (!me.n) ui.hint('Walk up between the pump and the car', 5000); let pick = null;
      me.near = () => { if (!g.control || g.air || pick) return null; const q = up().find((o) => { const w = at(o); return Math.hypot(pl.pos.x - w.x, pl.pos.z - w.z) < 1.35; }); return q ? { label: `Pump $${q.ask}`, icon: 'pump', run: () => { pick = q; } } : null; };
      if (!await me.until(() => { const d = Math.hypot(pl.pos.x - goal.x, pl.pos.z - goal.z); if (lit && d < 1.5) { lit = false; g.setObjective(null); } else if (!lit && d > 2.6) { lit = true; g.setObjective(goal, []); } return pick; })) break; e = pick; if (!me.n) ui.hint(input.touch ? 'Tap Stop at the number they asked for' : 'Press E at the number they asked for', 5000); c.text(`Stop at $${e.ask}`); const v = await fill(e); if (me.over) break;
      // How close, and how quick
      const off = v - e.ask, dot = Math.abs(off) <= 0.5, close = dot ? 1 : clamp(1 - Math.abs(off) / 9, 0, 1) * 0.8, fast = clamp(1 - (T - me.left - 7) / 16, 0, 1), over = off > 0.8, tip = Math.max(V.least, e.star ? Math.round(e.base * (0.55 + 0.3 * close + 0.15 * fast) / 1000) * 1000 : Math.round((V.tip + V.exact * close + V.fast * fast - (over ? V.spill : 0)) / 50) * 50); me.n++; e.happy = dot || e.star ? 1.4 : 0;
      await me.until(((t) => (dt) => (t += dt) > 0.35)(0)); me.pay(tip, e.star ? 22 : 8, e.man.pos); sfx.coin(); if (e.star) { ui.alert(`${cash(tip)} FROM ${e.G.who.toUpperCase()}`, true); sfx.shopbell(); say(any(V.famous), 3.6); } else { if (dot) ui.alert('ON THE DOT', true); say(dot ? V.dot[me.n % V.dot.length] : over ? V.over[me.n % V.over.length] : off < -3 ? V.short : V.fine[me.n % V.fine.length]); } const q = e; g.after(e.star ? 1.6 : 0.7, () => { if (q.state === 'there') q.leave(); }); await me.until(((t) => (dt) => (t += dt) > 0.6)(0));
      if (me.left <= 0 && !up().length) break;
    }

    // Knocking off. Whoever's still about drives themselves home
    g.setObjective(null); me.near = null; const quit = me.over;
    if (quit) { await me.dark(); g.everyFrame.delete(drive); for (const e of [...guests]) e.gone(); vest(false); if (quit === 'quit') { pl.pos.set(boss.pos.x - 1.5, 0, boss.pos.z + 1.2); g.camYaw = pl.group.rotation.y = Math.atan2(1.5, -1.2); g.snap = true; g.control = true; face(pl.pos); ui.fade(false, 350); say(V.quit); } }
    else { me.pay(V.wage); say(V.good, 4); for (const e of guests) if (e.state === 'there') e.leave(); const rest = () => { if (guests.length) return; g.everyFrame.delete(drive); g.everyFrame.delete(rest); }; g.everyFrame.add(rest); g.after(3.2, () => { if (!g.shift && !g.world) g.cut(0.3); vest(false); }); }
    g.after(4, () => face(null)); await me.finish('pumps', `${me.n} CAR${me.n === 1 ? '' : 'S'} · ${cash(me.made)}`); S = null;
  }
  return { shift, near: () => !S && g.outside && !g.world && near() < 3.2, offers: () => { const o = S?.near?.(); return o ? [o] : []; }, get state() { return S; }, get guests() { return guests; }, boss };
}
