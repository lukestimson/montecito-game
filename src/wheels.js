// Everything with wheels that belongs to you. You drive or ride it anywhere, and it stays exactly where you leave it, however far you go and for as long as you're gone.
// If you'd rather have it back, somebody will bring it round to your front door when you ask there.
// Cars run on drive.js. Bicycles run the way the scooter does: main.js moves you as if you were on foot, only faster, and this puts you on the saddle.
import * as THREE from 'three';
import { angDiff, clamp, lerp } from './geo.js';
import { makeCar } from './cars.js';
import { BIKES, makeBicycle, sitOn } from './ebike.js';
import { createDrive, solid, spotFree, turbo } from './drive.js';
import { openUp } from './wheelman.js';
import { collide, stall, stallAt } from './street.js';
import { SPOTS } from './homes.js';
import { MONEY } from './config.js';
import { cash } from './money.js';
import { ui } from './ui.js';
import { input } from './input.js';
import { sfx } from './audio.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ease = (dt, r) => 1 - Math.exp(-dt * r), NEAR = 330, FAR = 380;
// name, what it costs here (the real price, and then a little more for the zip code), what they say about it, colors, and how it goes: top speed and pull
export const CARS = {
  gwagon: { name: 'Mercedes-AMG G 63', short: 'G Wagon', price: 214900, about: 'Has never been off-road. Neither have its owners', colors: ['#17181b', '#e9e6df', '#5d6b4a', '#8e9aa5'], top: 15, quick: 8 },
  x5m: { name: 'BMW X5 M Competition', short: 'X5 M', price: 142900, about: '617 horsepower for school pickup', colors: ['#27466b', '#1d1f22', '#cfd3d0', '#6b2a30'], top: 16.5, quick: 9 },
  m4: { name: 'BMW M4 Competition', short: 'M4', price: 98500, about: 'You can hear it from Carpinteria', colors: ['#3f7f5a', '#d9b233', '#e9e6df', '#27466b'], top: 18, quick: 10 },
  benz: { name: 'Mercedes-Benz S 580', short: 'S-Class', price: 143900, about: 'The seats give a massage. You’ll need it after the price', colors: ['#c9ced2', '#1d1f22', '#27466b', '#6b2a30'], top: 15.5, quick: 8 },
  audi: { name: 'Audi Q7 Prestige', short: 'Q7', price: 84900, about: 'Three rows. One for the dogs', colors: ['#8e9aa5', '#e9e6df', '#1d1f22', '#3f5a4a'], top: 14.5, quick: 7.5 },
  range: { name: 'Range Rover Autobiography', short: 'Range Rover', price: 176500, about: 'Comes with its own parking spot at the mechanic', colors: ['#e9e6df', '#3f5a4a', '#1d1f22', '#b9a68a'], top: 15, quick: 7.5 },
  jaguar: { name: '1966 Jaguar E-Type', short: 'E-Type', price: 189000, about: 'Mostly hood. Runs on Sundays, when it feels like it', colors: ['#1d4a33', '#8f1d24', '#e8dfc8', '#27466b'], top: 15.5, quick: 7.5 },
  f8: { name: 'Ferrari F8 Tributo', short: 'Ferrari', price: 369000, about: 'Zero to Butterfly Beach in four minutes', colors: ['#d3202a', '#e8c22e', '#1d1f22', '#e9e6df'], top: 20.5, quick: 12.5 },
  rolls: { name: 'Rolls-Royce Phantom', short: 'Phantom', price: 598000, about: 'The umbrella in the door is included. It hasn’t rained since March', colors: ['#1c2a4a', '#1d1f22', '#6b2a30', '#3f5a4a'], top: 14.5, quick: 7 },
  targa: { name: '1973 Porsche 911 Targa', short: 'Targa', price: 178000, about: 'Smells like crayons and good decisions', colors: ['#f3eee2', '#e8892c', '#3f7f5a', '#4d8fb8'], top: 16, quick: 8.5 },
  corvette: { name: 'Corvette Stingray', short: 'Corvette', price: 79900, about: 'The cheapest way on this lot to annoy a Ferrari', colors: ['#2b3542', '#d3202a', '#e8892c', '#e9e6df'], top: 19, quick: 11.5 },
  lambo: { name: 'Lamborghini Huracán', short: 'Lamborghini', price: 318000, about: 'Every driveway in town is too steep for it', colors: ['#8fc31f', '#e8892c', '#e8c22e', '#1d1f22'], top: 20.5, quick: 12.5 },
  maserati: { name: 'Maserati GranTurismo', short: 'Maserati', price: 179500, about: 'Italian for “it’s in the shop”', colors: ['#27466b', '#1d1f22', '#8f1d24', '#c9ced2'], top: 17.5, quick: 9.5 },
  pagoda: { name: '1969 Mercedes 280 SL', short: 'Pagoda', price: 158000, about: 'One owner. He cried when he dropped it off', colors: ['#b9cdd1', '#8f1d24', '#f3eee2', '#3f5a4a'], top: 14, quick: 7 },
  cybertruck: { name: 'Tesla Cybertruck Cyberbeast', short: 'Cybertruck', price: 119000, about: 'Dents are a feature. Skeleton sold separately', colors: ['#c3c9cd', '#2a2c30', '#8d9398', '#d8cbb2'], top: 18, quick: 11 },
};
const OUCH = ['THAT’LL BUFF OUT', 'YOU OWN THIS ONE, REMEMBER?', 'RIGHT ON THE NICE SIDE', 'THE RESALE VALUE JUST SIGHED', 'PARKING BY EAR'];
export const priceOf = (v) => (v.kind === 'bike' ? BIKES : CARS)[v.type].price;
const spec = (v) => (v.kind === 'bike' ? BIKES : CARS)[v.type], called = (v) => spec(v).short || spec(v).name.replace(/^The /, '');

export function createWheels(g, old) {
  const { scene } = g, W = { own: (Array.isArray(old) ? old : []).filter((v) => (v.kind === 'bike' ? BIKES : CARS)[v.type]).map((v) => ({ ...v })), on: null }; let tick = 0, told = {}, next = null;
  for (const v of W.own) { if (v.on && v.at) next = v; delete v.on; } // you left in the middle of a drive: carry on driving
  const home = () => g.money.homes.at(-1) || null, isBike = (v) => v.kind === 'bike';

  // ---------- Outside your place ----------
  let lot = null; // { id, car: [[x, z, a], …], bike: […] }
  const spots = () => {
    const id = home() || 'shops'; if (lot?.id === id) return lot; if (id === 'shops') { const [x, z, a] = g.street.maddogs.bike; return (lot = { id, car: [[-971, -70.5, 0.35], [-976.5, -72.5, 0.35], [-961, -70, 0.35]], bike: [[x, z, a], [x + 1.3, z, a], [x - 1.3, z, a]] }); } // no home yet: back where you bought them
     const S = SPOTS[id], R = g.street.road, C = g.street.circle, car = [], bike = [], { x, z, yaw } = S.out;
    if (id === 'townhouse') { const s = C.project(-62, 60).s; for (const e of [-7, 0, 7, 14, -14]) for (const d of [4.1, -4.1]) { const q = C.at(s + e, d); if (q.x > -66.5 && q.z > 30 && spotFree(q.x, q.z, Math.atan2(q.tx, q.tz), 2.5, 1)) car.push([q.x, q.z, Math.atan2(q.tx, q.tz)]); } }
    else { const p = R.project(x, z), sd = Math.sign(p.d) || 1, i0 = stallAt(p.s); for (const e of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]) { const P = stall(R, i0 + e, sd); if (spotFree(P.x, P.z, P.a, 2.45, 1.02)) car.push([P.x, P.z, P.a]); } }
    const sx = Math.cos(yaw), sz = -Math.sin(yaw); for (const o of [0.2, 1.4, 3, 4.6, 6.4, 8.4, 11]) for (const e of [2.2, 3.3, -2.2, -3.3, 4.4, -4.4, 5.5, -5.5, 1, -1]) { if (bike.length > 2) break; const X = x + sx * e + Math.sin(yaw) * o, Z = z + sz * e + Math.cos(yaw) * o, q = { x: X, y: 0, z: Z }; collide(q, 0.45); if (Math.hypot(q.x - X, q.z - Z) < 0.02 && !bike.some((b) => Math.hypot(b[0] - X, b[1] - Z) < 0.95)) bike.push([X, Z, yaw + 0.25]); }
    return (lot = { id, car: car.slice(0, 3), bike: bike.slice(0, 3) });
  };
  // Where it is. One that's never been anywhere takes the first free space at home, and from then on that's where it's parked
  const taken = ([x, z], b) => W.own.some((o) => o.at && isBike(o) === b && Math.hypot(o.at[0] - x, o.at[2] - z) < (b ? 0.8 : 3)), space = (b) => spots()[b ? 'bike' : 'car'].find((P) => !taken(P, b));
  const placeOf = (v) => { if (v.at) return v.at; const P = space(isBike(v)); return P ? (v.at = [P[0], g.street.groundY(P[0], P[1], 0.5), P[1], P[2]]) : null; };

  // ---------- The real thing ----------
  const away = (v) => { const M = v.m; if (!M) return; M.free?.(); scene.remove(M.o.group); M.o.group.traverse((q) => q.geometry?.dispose()); v.m = null; };
  const show = (v, [x, y, z, a]) => {
    if (!v.m) { const o = isBike(v) ? makeBicycle(v.type, v.color) : makeCar(v.type, v.color); if (!isBike(v)) openUp(o); o.group.userData.wild = true; scene.add(o.group); v.m = { o, free: null, D: null, k: '' }; }
    const M = v.m, k = [x, z, a].join(); if (M.k === k) return M; M.k = k; M.free?.(); const G = M.o.group; G.position.set(x, g.street.groundY(x, z, y + 0.5), z); G.rotation.set(0, a, isBike(v) ? -0.09 : 0, 'YXZ'); G.updateMatrixWorld(true);
    if (isBike(v)) { M.o.stand.visible = true; M.o.steer(0.35); M.free = null; } else { M.free = solid(M.o); M.D = null; } return M;
  };
  W.show = (v) => { const P = placeOf(v); return P ? show(v, P) : null; };

  // ---------- Driving ----------
  function drive(v) {
    if (W.on || g.driving || g.scoot || g.petting) return; const P = placeOf(v); if (!P) return; const M = show(v, P), S = CARS[v.type]; M.free?.(); M.free = null; W.on = v; use(v); g.cut(0.35); sfx.cardoor(M.o.group.position);
    M.D ||= createDrive(g, M.o, { dents: OUCH, max: S.top, quick: S.quick, onDent: () => { const n = Math.min(g.money.cash, MONEY.body); if (!n) return ''; g.money.change(-n); return cash(n); } }); M.D.goal = null; M.D.start(); v.at ||= P;
    if (!told.car) { told.car = true; ui.hint(input.touch ? 'Push the stick to drive, hold the bolt for turbo. Stop to get out' : 'W to drive, hold Shift for turbo, Space to honk. Stop and press E to get out', 6500); }
  }
  function park() {
    const v = W.on; if (!v) return; if (isBike(v)) return off(); const M = v.m, D = M.D; W.on = null; sfx.cardoor(M.o.group.position); g.cut(0.3); D.stop(); M.free = D.free; const G = M.o.group; v.at = [G.position.x, G.position.y, G.position.z, G.rotation.y]; M.k = [v.at[0], v.at[2], v.at[3]].join(); g.control = true; g.grace = 1.5; g.trip.write?.();
  }

  // ---------- Riding ----------
  const motor = { g: null, v: 0, ev: true, boost: 0 }, boost = turbo(motor), S = { on: false, roll: 0, pull: 2, eye: 0.06, get k() { return boost.k; } }; let sit = null, bike = null, was = 0, sore = 0;
  const D = S.D = { x: 0, z: 0, a: 0, v: 0, ground: 0, mine: true, car: { hw: 0.3, half: 0.85 }, kick() { g.vel *= 0.75; } };
  function ride(v) {
    if (W.on || g.scoot || g.petting) return; const P = placeOf(v); if (!P) return; const M = show(v, P), p = g.player, a = M.o.group.rotation.y; W.on = v; use(v); v.at ||= P; bike = M.o; M.k = ''; p.pos.copy(M.o.group.position); S.on = true; S.roll = 0; was = g.head = p.group.rotation.y = a; g.scoot = S; g.camYaw = a; g.camPitch = 0.2; g.vel = 0; g.snap = false; g.grace = 2; bike.stand.visible = false; sit = sitOn(p, bike); motor.g = bike.group; if (!g.motors.includes(motor)) g.motors.push(motor); sfx.jump();
    if (!told.bike) { told.bike = true; ui.hint(input.touch ? 'Push the stick to ride, hold the bolt for full assist' : 'WASD to ride, hold Shift for full assist, Space to hop', 6000); }
  }
  function off() {
    if (!S.on) return; const v = W.on, p = g.player, a = p.group.rotation.y, i = g.motors.indexOf(motor); S.on = false; W.on = null; if (g.scoot === S) g.scoot = null; if (i >= 0) g.motors.splice(i, 1); motor.boost = 0; sit.off(); sit = null; g.vel = Math.min(g.vel || 0, 4); g.kick = 0;
    const c = p.pos.clone(), s = [1, -1].map((k) => { const x = c.x + Math.cos(a) * 0.65 * k, z = c.z - Math.sin(a) * 0.65 * k, q = { x, y: c.y, z }; collide(q, 0.3); return { n: Math.hypot(q.x - x, q.z - z), x: q.x, z: q.z }; }).sort((q, r) => q.n - r.n)[0]; p.pos.x = s.x; p.pos.z = s.z; v.at = [c.x, c.y, c.z, a]; show(v, v.at); bike = null; sfx.setdown(c); g.trip.write?.();
  }
  S.top = (dt, mag) => { const q = BIKES[W.on?.type || 'cruiser']; return q.top + q.boost * boost.tick(dt, input.run && mag > 0.4 && g.vel > 1, g.player.pos); }; S.turn = (sp) => Math.min(3.6, 30 / Math.max(sp, 1));
  S.ride = (dt) => {
    const p = g.player, a = p.group.rotation.y, r = clamp(angDiff(was, a) / Math.max(dt, 1e-3), -4, 4), y = p.o.h ? bike.saddle.y + 0.075 * p.o.h - 0.84 * p.o.h : 0.03, G = bike.group; was = a; sore = Math.max(0, sore - dt); S.roll = lerp(S.roll, g.air ? 0 : clamp(-r * g.vel * 0.018, -0.5, 0.5), ease(dt, 8)); if (p.poseName !== 'bike') p.pose('bike');
    G.position.copy(p.pos); G.rotation.set(g.air ? clamp(-g.vy * 0.03, -0.3, 0.3) : 0, a, S.roll, 'YXZ'); p.flat.position.set(-Math.sin(S.roll) * y, Math.cos(S.roll) * y, bike.saddle.z + 0.02); p.flat.rotation.set(0, 0, S.roll); bike.roll(g.vel * dt); bike.steer(clamp(r * 0.14, -0.4, 0.4)); G.updateMatrixWorld(true); sit.tick();
    motor.v = g.vel; D.x = p.pos.x; D.z = p.pos.z; D.a = a; D.v = g.vel; D.hold = !!g.air; D.ground = p.pos.y;
  };
  S.crash = (hard) => { if (hard < 9 || sore > 0) return; sore = 1.6; sfx.crunch(g.player.pos); navigator.vibrate?.(50); ui.alert(['HELMET WORKS', 'THE CARBON FIBER FELT THAT', 'ON YOUR LEFT. AND YOUR RIGHT'][Math.floor(Math.random() * 3)], true); };

  // ---------- Yours ----------
  const use = (v) => { W.own.splice(W.own.indexOf(v), 1); W.own.unshift(v); };
  // Standing at your own front door: have one you left somewhere brought round, last used first
  const fetch = () => {
    const id = home(); if (!id) return []; const o = SPOTS[id].out, p = g.player.pos; if (Math.hypot(p.x - o.x, p.z - o.z) > 5) return []; const v = W.own.find((q) => !q.at || Math.hypot(q.at[0] - o.x, q.at[2] - o.z) > 60); if (!v) return [];
    return [{ label: `Have the ${called(v)} brought home`, icon: isBike(v) ? 'bike' : 'key', run: () => {
      const b = isBike(v); let P = space(b); if (!P) { P = spots()[b ? 'bike' : 'car'][0]; const q = P && W.own.find((q) => q.at && q !== v && isBike(q) === b && Math.hypot(q.at[0] - P[0], q.at[2] - P[1]) < (b ? 0.8 : 3)); if (!q) return; q.at = null; away(q); } // no room: swap it for the one in the first space
      g.cut(0.4); sfx.cardoor(p); away(v); v.at = [P[0], g.street.groundY(P[0], P[1], 0.5), P[1], P[2]]; use(v); W.show(v); g.trip.write?.();
    } }];
  };
  Object.assign(W, {
    home, park, drive, ride, called, go: (v) => (isBike(v) ? ride(v) : drive(v)), has: (t) => W.own.some((v) => v.type === t),
    // Bought: it's yours from here on. at: where it's standing right now, [x, y, z, a]
    add(kind, type, color, at) { const v = { kind, type, color, at }; W.own.unshift(v); W.show(v); g.trip.write?.(); return v; },
    save: () => W.own.map((v) => { const q = W.on === v ? [g.player.pos.x, g.player.pos.y, g.player.pos.z, g.driving ? g.driving.a : g.player.group.rotation.y] : v.at; return { kind: v.kind, type: v.type, color: v.color, at: q && q.map((n) => Math.round(n * 100) / 100), ...(W.on === v && { on: true }) }; }),
    offers() {
      if (W.on) { const v = W.on; return isBike(v) ? (g.vel < 5 ? [{ label: 'Hop off', icon: 'bike', run: off }] : []) : Math.abs(g.driving?.v ?? 9) < 2.2 && !g.driving.hold ? [{ label: 'Get out', icon: 'door', run: park }] : []; }
      if (g.scoot || g.air || g.high || !W.own.length) return []; const back = fetch(); const p = g.player.pos; let b = null, bd = 1e9; for (const v of W.own) { const M = v.m; if (!M) continue; const G = M.o.group; if (Math.abs(G.position.y - p.y) > 1.2) continue; const s = Math.sin(G.rotation.y), c = Math.cos(G.rotation.y), dx = p.x - G.position.x, dz = p.z - G.position.z, l = Math.max(0, Math.abs(dx * s + dz * c) - (M.o.half || 0.9)), w = Math.max(0, Math.abs(dx * c - dz * s) - (M.o.hw || 0.2)), d = Math.hypot(l, w); if (d < bd) { bd = d; b = v; } }
      if (!b || bd > 1.35) return back; const l = [{ label: `${isBike(b) ? 'Ride' : 'Drive'} the ${called(b)}`, icon: isBike(b) ? 'bike' : 'key', run: () => W.go(b) }];
      return l.concat(back);
    },
    // Get on it the moment you're free to
    soon(v) { next = v; },
    update(dt) {
      if (next && g.control && g.outside && !g.world) { const v = next; next = null; W.go(v); }
      if (S.on && !g.control && !g.map?.on && !g.flat) off(); if (S.on && g.flat) off(); if (g.world || !g.outside) return; if ((tick -= dt) < 0) { tick = 0.4; arrange(); }
    },
  });
  // Only built when you're near enough to see them, and one at a time, so building it never shows
  function arrange() {
    const p = g.player.pos; for (const v of W.own) { if (v === W.on) continue; const at = placeOf(v); if (!at) continue; const d = Math.hypot(at[0] - p.x, at[2] - p.z); if (d > FAR) { away(v); continue; } if (d > NEAR || v.m) continue; if (W.show(v)) return; }
  }
  return W;
}
