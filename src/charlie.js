// Charlie and his new bike. He tears through the traffic, and now and then he pulls over to show it off and hand you the keys.
// Bring it back within a minute or he comes to get it: on foot, very fast, in full leathers.
import * as THREE from 'three';
import { angDiff, clamp, lerp, mesh, rr, smooth, MAT } from './geo.js';
import { MONEY } from './config.js';
import { makeBike, makeCharlie, seat } from './cbr.js';
import { armGeo, handGeo } from './hand.js';
import { createPullover, sm } from './pullover.js';
import { MEDIAN, laneD } from './signs.js';
import { collide } from './street.js';
import { turbo } from './drive.js';
import { bubble, clearBubbles, ui } from './ui.js';
import { speaking, spokenTime } from './voices.js';
import { input } from './input.js';
import { sfx } from './audio.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ease = (dt, r) => 1 - Math.exp(-dt * r), UP = V3(0, 1, 0), X = V3(1, 0, 0), Z = V3(0, 0, 1);
const HELLO = 'Check out my new bike!';
const OFFER = 'You want to take her for a spin? Just bring her right back!';
const AGAIN = ['Me again! She still smells brand new!', 'You look like a person who needs a test drive!', 'Check out my new bike!'];
const ZOOM = ['Woooo! Did you see that?!', 'Excuse me! Pardon me! Zero to sixty!', 'Can’t stop! Okay, I can, but I don’t want to!'];
const GO = 'One lap! She’s brand new! Be nice to her!';
const LATE = 'Okay, that’s enough test drive! Bring her back!';
const RUN = ['Hey! That’s my bike!', 'It’s called a test drive! Not a keep drive!', 'I can run all day! I’ve got great boots!', 'I still have payments on that!'];
const GOT = 'Got you! Phew. Okay. Good ride, though, right?';
const BACK = ['She’s the best, right?! Come find me any time!', 'Not a scratch! I checked!'];
const OUCH = 'Is that a scratch? That’s a scratch.';
const FOUND = 'There you are, beautiful! Did they park you all alone?';
export const BIKE = { zoom: 24, cruise: 15, boost: 12, lend: 60, warn: 20 };
const AXLE = -0.7, KP = 22, KD = 7.6, HARD = 34, LOOK = 2; // where a wheelie turns, how hard he steers, and how far ahead he looks, in seconds
const RIDING = 0, IN = 1, STAY = 2, OUT = 3, HOME = 4, TRADE = 5, WAIT = 6, CHASE = 7, FETCH = 8; // HOME is back the way you came, when you've left it somewhere with no road

export function createCharlie(g) {
  const { scene, npcs } = g, R = g.street.road, bike = makeBike(), man = makeCharlie(), group = new THREE.Group(), tilt = new THREE.Group(), lean = new THREE.Group(), L = V3(), Rr = V3(), BARS = { L, R: Rr }, SIT = seat(man.o.h), pull = createPullover(npcs, { r: 0.45, ins: [20, 17, 14, 11.5, 9.5, 8], near: [9, 7, 5], own: true });
  tilt.position.z = AXLE; lean.position.z = -AXLE; tilt.add(lean); group.add(tilt); lean.add(bike.group, man.group); group.visible = false; scene.add(group);
  const motor = { g: group, v: 0, ev: false, hi: true, boost: 0 }, who = man.group.userData.person;
  let m = RIDING, on = false, wait = rr(26, 34), s = 0, d = 0, dir = 1, v = 0, vd = 0, goal = 0, hold = 0, a = 0, roll = 0, pitch = 0, pop = 0, T = null, stop = null, look = 0, tick = 0, held = 0, jam = 0, panic = false, tries = 0, runs = 0, since = 9, said = false, passed = false, talk = -1, step = 0, line = '', foot = 0, hi = false, nA = 0, nZ = 0, t0 = 0, lastPs = 0, pv = 0; const fix = { x: 0, z: 0, a: 0 }, seen = new Map();
  const say = (text, o = {}) => bubble(m === WAIT || m === CHASE || m === FETCH || m === TRADE ? man.group : group, text, { who: 'Charlie', y: m === WAIT || m === CHASE || m === FETCH || m === TRADE ? 2.3 : 2.15, t: 3.6, ...o });

  // ---------- On the bike ----------
  const aboard = () => { lean.add(bike.group, man.group); bike.group.position.set(0, 0, 0); bike.group.rotation.set(0, 0, 0); bike.group.visible = man.group.visible = true; man.group.rotation.set(0, 0, 0); man.group.position.set(0, SIT.y, SIT.z); man.flat.position.set(0, 0, 0); man.flat.rotation.set(0, 0, 0); bike.stand.visible = false; sit(); };
  const sit = () => { hi = false; foot = 0; man.pose('moto'); man.reach = BARS; }, wave = (left) => { hi = true; foot = left ? 1 : -1; man.pose(left ? 'motoL' : 'motoR'); man.reach = left ? { R: Rr } : { L }; };
  const show = (k) => { on = k; group.visible = k; const i = g.motors?.indexOf(motor) ?? -1; if (k && i < 0) g.motors?.push(motor); else if (!k && i >= 0) g.motors.splice(i, 1); };
  function place(x, z, y, want, dt) { const k = Math.exp(-dt * 5); fix.x *= k; fix.z *= k; fix.a *= k; a = want + fix.a; group.position.set(x + fix.x, y, z + fix.z); group.rotation.y = a; }
  function pose(dt, bank, near, pl) {
    roll = lerp(roll, bank, ease(dt, 9)); pop = Math.max(0, pop - dt); pitch = lerp(pitch, pop > 0 ? 0.52 : 0, ease(dt, pop > 0 ? 5 : 3.4)); lean.rotation.z = roll; lean.position.y = 0; tilt.rotation.x = -pitch; bike.roll(v * dt); motor.v = v; motor.boost = clamp((v - 14) / 12, 0, 1);
    if (near > 90) return; bike.turn(clamp(-roll * 0.25, -0.3, 0.3)); bike.mph(v); group.updateMatrixWorld(true); bike.bar(1, L); bike.bar(-1, Rr); man.update(dt, 0); const y = near < 26 ? clamp(angDiff(a, Math.atan2(pl.x - group.position.x, pl.z - group.position.z)), -1.15, 1.15) : 0; man.eyes = lerp(man.eyes || 0, m === RIDING ? y * 0.6 : y, ease(dt, 5)); man.nudge('head', pitch * 0.6, man.eyes); if (hi) man.nudge('spine', 0, man.eyes * 0.25);
  }
  // Everything on the road worth missing: how far along, which way it's going, how far across, and how big
  const cars = [], put = (...q) => cars.push(q); // s, speed, d, half its length, half its width
  function gather(pr, pl) {
    cars.length = 0; for (const t of npcs.traffic) if (t.car.group.visible) put(t.s, t.dir * t.v, t.turn ? 0 : -t.dir * laneD(t.s), t.car.half + 1.15, t.turn ? 5 : t.car.hw + 0.5);
    for (const e of npcs.list) if (e.cameo === 'gene') put(e.s, e.dir * 5, -e.dir * laneD(e.s, 2.2), 3.4, 1.6); else if (e.kind === 'car' && e.at < 8) put(e.s, e.dir * 7, e.side * e.at, 3.6, 1.7);
    for (const c of npcs.cabbie || []) if (!c.off) put(c.s, 0, -c.dir * 2.1, 3.6, 1.6); const D = g.driving; if (D) { const e = R.at(pr.s, 0); put(pr.s, D.v * (Math.sin(D.a) * e.tx + Math.cos(D.a) * e.tz), pr.d, D.car.half + 1.4, D.car.hw + 0.8); } else if (pl.y < 1.3 && Math.abs(pr.d) < 7) put(pr.s, pv, pr.d, 1.7, 1);
  }
  const free = (x, y) => { if (Math.abs(y) < 1.35 && Math.abs(x - MEDIAN.s) < 8.6) return false; const B = npcs.block; if (B && x > B.a - 7 && x < B.b + 7) return false; if (Math.abs(y) < 3.6) return true; const i = Math.round(x), j = Math.round(y * 2), k = i * 64 + j; let q = seen.get(k); if (q === undefined) seen.set(k, (q = pull.open(i, j / 2))); return q; };
  const struck = (x, y, u) => cars.some((c) => Math.abs(x - c[0] - c[1] * u) < c[3] && Math.abs(y - c[2]) < c[4]);
  // Head for that line now, on the gas (1), steady (0) or hard on the brakes (-1): how long until something's in the way?
  const risk = (to, gas = 0) => { let y = d, w = vd, x = 0, sp = v; for (let u = 0.1; u <= LOOK; u += 0.1) { w += clamp((to - y) * KP - w * KD, -HARD, HARD) * clamp(sp / 7, 0.15, 1) * 0.1; y += w * 0.1 * clamp(sp / 3, 0, 1); x += sp * 0.1; sp = gas > 0 ? Math.min(BIKE.zoom, sp + 1) : gas ? Math.max(0, sp - 1.8) : sp; if (!free(s + dir * (gas < 0 ? x : Math.max(x, 8 * u)), y) || struck(s + dir * x, y, u)) return u; } return LOOK + 0.1; };
  // The whole swing in to the curb or back out, played ahead of time: does anybody drive through it?
  const speedIn = (w, left, dt) => Math.min(w + dt * 6, Math.max(0.5, Math.sqrt(9 * left))), speedOut = (w, dt) => Math.min(13, w + dt * 8);
  const sweep = (o0, o1, len, out, x0 = 0) => { let x = x0, w = v; for (let u = 0; u < 4 && x < len; u += 0.1) { const y = o0 + (o1 - o0) * sm(clamp(x / len, 0, 1)); if (Math.abs(y) < 6 && struck(s + dir * (x - x0), y, u)) return false; w = out ? speedOut(w, 0.1) : speedIn(w, len - x, 0.1); x += w * 0.1; } return true; };

  function send(ps, way, from = 150) {
    dir = way; s = clamp(ps - dir * from, 24, R.length - 14); d = goal = 0; vd = 0; v = BIKE.zoom; hold = 0; m = RIDING; stop = T = null; look = held = tries = 0; said = passed = false; roll = pitch = pop = 0; fix.x = fix.z = fix.a = 0; talk = -1; seen.clear(); runs++; since++; aboard(); show(true);
  }
  const off = () => { show(false); m = RIDING; wait = since >= 2 ? rr(14, 22) : rr(55, 85); };

  function ridePast(dt, pl, pr, near) {
    const ps = pr.s, k = (s - ps) * dir; if (k > 175 || (dir > 0 ? s > R.length - 9 : s < 20)) return off();
    jam = v < 1 && !T ? jam + dt : 0; if (jam > 1.6) { jam = 0; dir = -dir; fix.a = Math.PI; said = passed = true; tries = 9; v = 2; sfx.brake(group.position); pop = 0.8; return; } // road closed: round he goes
    const chat = !C.pass && since >= 2 && tries < 2 && g.control && g.outside && !g.scoot && !g.air && Math.abs(pr.d) < 16 && k < -3 && k > -80, left = T ? (T.s - s) * dir - T.len : 0; gather(pr, pl);
    if (!chat && !(T && left < 1.5)) T = null; else if (chat && k < -16 && (!T || left > 9) && (look -= dt) < 0) { look = 0.25; const q = pull.gap(s, dir, ps + clamp(pv * -k / 14, -9, 9), pr.d); if (q && (q.s - s) * dir - q.len > (v * v - 70) / 21 + 1) T = q; } // too late to brake for that one
    // Which line to take. He'd rather be changing lanes than not, as long as there's a gap to change into
    const LANES = [-5.1, -laneD(s), 0, laneD(s), 5.1], pick = (gas, bold) => { let best = -99, to = goal; for (const y of LANES) { const q = Math.min(risk(y, gas), LOOK) * 10 + (bold && Math.abs(y - goal) > 1 ? 1.5 : 0) + Math.random() * 1.6 - Math.abs(y) * 0.12; if (q > best) { best = q; to = y; } } if (Math.abs(to - goal) > 1) hold = rr(0.45, 1); goal = to; };
    hold -= dt; if ((tick -= dt) < 0) {
      tick = 0.07; if (T && left < 34) { const need = Math.min(LOOK, left / Math.max(v, 4) + 0.3); if (Math.abs(d) < 0.7 || risk(0) > need) goal = 0; else pick(0, false); panic = false; }
      else { if (hold < 0 || risk(goal, 1) < LOOK) pick(1, hold < 0); panic = risk(goal, 1) < LOOK; if (panic) pick(-1, false); }
    }
    const set = T && Math.abs(d) < 0.35 && Math.abs(vd) < 1.2 && sweep(d, T.d, T.len, false); let top = panic ? 0 : BIKE.zoom; if (T) top = Math.min(top, Math.sqrt(20 * Math.max(0, left) + (set ? Math.min(81, 9 * T.len) : 0))); held = T && left < 0.8 && !set ? held + dt : T ? 0 : held;
    v += clamp(top - v, -(T ? 13 : 18) * dt, 10 * dt); s += dir * v * dt; const ad = clamp((goal - d) * KP - vd * KD, -HARD, HARD) * clamp(v / 7, 0.15, 1); vd += ad * dt; d += vd * dt * clamp(v / 3, 0, 1);
    if (T && set && left < 0.4 && v < 11) { m = IN; stop = { ...T, s0: s, d0: d, len: Math.max(3, (T.s - s) * dir) }; T = null; t0 = held = 0; talk = -1; } else if (T && (held > 8 || left < -1.2)) { T = null; held = 0; tries++; }
    if (!T && !pop && pitch < 0.02 && near < 60 && k < -12 && v > 20 && !panic && Math.abs(vd) < 1 && Math.random() < dt * 0.55) pop = 0.85;
    const h = npcs.heading(R, s, d, dir); place(h.x, h.z, 0, h.a + Math.atan2(vd * dir, Math.max(v, 3)), dt); pose(dt, clamp(-ad * dir * 0.03, -0.78, 0.78) * clamp(v / 10, 0, 1), near, pl);
    if (!said && near < 34 && k < 0 && !T && since < 2) { said = true; say(ZOOM[nZ++ % ZOOM.length], { t: 3, wait: false }); } if (!passed && k > 0) { passed = true; if (near < 16) { sfx.whoosh(group.position); if (near < 5 && g.control) g.kick = (g.kick || 0) + 3; } }
  }

  function atCurb(dt, pl, pr, near) {
    t0 += dt; const was = m, go = m === OUT ? stop.out : stop.len, from = m === OUT ? stop.s : stop.s0, left = go * (1 - clamp((s - from) * dir / go, 0, 1)), [lx, lz] = npcs.local(group, pl), blocked = g.control && !g.scoot && Math.abs(lx) < 0.8 && lz > 0 && lz < 2.6 && pl.y < 1.2; let bank = 0;
    if (m === STAY) {
      v = 0; if (talk < 0) { if (g.control && near < 15 && (!speaking() || t0 > 4)) { line = npcs.seen.charlie ? AGAIN[nA++ % AGAIN.length] : HELLO; npcs.seen.charlie = 1; talk = 0; step = 0; wave(lx > 0); say(line, { wait: false }); } else if (t0 > 7) { m = OUT; t0 = 0; sit(); } }
      else { talk += dt; if (step === 0 && talk > Math.max(2.4, spokenTime(line, 'Charlie') + 0.3)) { step = 1; talk = 0.01; man.reach = BARS; if (near < 9) say(OFFER, { t: 5, wait: false }); } if (step === 1 && talk > (near < 5.5 ? 17 : 6)) { m = OUT; t0 = 0; sit(); } }
      bank = -0.15 * foot;
    } else { gather(pr, pl); const lane = m === OUT && Math.abs(d) > (left > go - 0.1 ? 1.5 : 4) && t0 < 12 && !sweep(stop.d, 0, go, true, go - left); v = blocked || lane ? lerp(v, 0, ease(dt, 12)) : m === IN ? speedIn(v, left, dt) : speedOut(v, dt); s += dir * v * dt; }
    const y = clamp((s - from) * dir / go, 0, 1), o0 = m === OUT ? stop.d : stop.d0, o1 = m === OUT ? 0 : stop.d; let slope = 0; if (was !== STAY && m !== STAY) { d = o0 + (o1 - o0) * sm(y); slope = (o1 - o0) * 6 * y * (1 - y) / go; bank = clamp(-(o1 - o0) * 6 * (1 - 2 * y) / (go * go) * v * v * dir * 0.05, -0.5, 0.5); }
    if (m === IN && (y > 0.995 || (blocked && v < 0.3 && Math.abs(d) > 8.4))) { m = STAY; t0 = 0; sfx.brake(group.position); stop.s = s; stop.d = d; } else if (was === OUT && y >= 1) { m = RIDING; vd = 0; goal = 0; hold = 0.4; since = 0; said = passed = true; pop = 0.8; look = 9; }
    if (m === STAY && g.control && !g.scoot && pl.y < 1.2 && Math.abs(lx) < 0.6 && Math.abs(lz) < 1.25) { const w = (0.6 - Math.abs(lx)) * (Math.sign(lx) || 1); pl.x += Math.cos(a) * w; pl.z -= Math.sin(a) * w; }
    const h = npcs.heading(R, s, d, dir); place(h.x, h.z, 0, h.a + Math.atan2(slope * dir, 1), dt); pose(dt, bank, near, pl);
  }

  // He's got her back. Straight out onto the road if there's room, or home along the way you rode her
  let path = null, pi = 0;
  function leave() {
    const q = group.position, pr = R.project(q.x, q.z), e = R.at(pr.s, 0), f = Math.sin(a) * e.tx + Math.cos(a) * e.tz, w0 = f < 0 ? -1 : 1, x0 = q.x, z0 = q.z, a0 = a; since = 0; said = passed = true; seen.clear(); show(true); talk = -1; T = null; v = 0; m = HOME;
    if (Math.abs(pr.d) < 13.5 && pr.s > 50 && pr.s < R.length - 30 && q.y < 0.4) for (const w of [w0, -w0]) { const l = [14, 11.5, 9.5, 8, 6].find((n) => pull.away(pr.s, n, w) && pull.swing(pr.s, pr.d, 0, n, w, 0.3)); if (l) { m = OUT; dir = w; s = pr.s; d = pr.d; stop = { s, d, out: l }; t0 = 0; break; } }
    if (m === OUT) { const h = npcs.heading(R, s, d, dir); fix.x = x0 - h.x; fix.z = z0 - h.z; fix.a = angDiff(h.a, a0); if (Math.abs(fix.a) > 1.6) sfx.brake(q); return; }
    path = trail.slice().reverse(); pi = 0; fix.x = fix.z = fix.a = 0; if (path.length < 3) off();
  }
  function goHome(dt, pl, near) {
    v = Math.min(20, v + dt * 9); let go = v * dt; const p = group.position; for (let j = Math.min(path.length - 1, Math.floor(pi) + 60); j > pi + 5; j--) if (Math.hypot(path[j].x - p.x, path[j].z - p.z) < 2) { pi = j; break; } // skip any circles you rode
    while (go > 0 && pi < path.length - 1.001) { const i = Math.floor(pi), l = Math.max(0.05, Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z)), k = Math.min(go / l, i + 1 - pi + 1e-4); pi += k; go -= k * l; }
    const at = (t) => { const i = clamp(Math.floor(t), 0, path.length - 2), k = clamp(t - i, 0, 1), A = path[i], B = path[i + 1]; return [lerp(A.x, B.x, k), lerp(A.y, B.y, k), lerp(A.z, B.z, k)]; }, [x, y, z] = at(pi), [x2, , z2] = at(pi + 3), e = ease(dt, 14), w = Math.atan2(x2 - x, z2 - z), da = angDiff(a, w); p.set(lerp(p.x, x, e), lerp(p.y, y, ease(dt, 20)), lerp(p.z, z, e)); a += da * ease(dt, 7); group.rotation.y = a; pose(dt, clamp(-da * v * 0.05, -0.6, 0.6), near, pl);
    const pr = R.project(p.x, p.z); if (near > 85) return off(); if (pi >= path.length - 1.01 || (Math.abs(pr.d) < 4 && pi > 8 && pr.s > 60 && pr.s < R.length - 40)) { const u = v; leave(); if (m === HOME) off(); else v = Math.min(u, 9); }
  }

  // ---------- Handing her over, and handing her back ----------
  const S = { on: false, parked: false, get k() { return boost.k; }, pull: 2, eye: 0, back: 0.25, nod: 0.1, roll: 0 }, mine = { g: bike.group, v: 0, ev: false, hi: true, boost: 0 }, boost = turbo(mine), trail = []; let lost = 0, ghost = 0, clock = 0, far = 0, was = 0, wheel = 0, told = false, scuffs = 0, sore = 0, hands = null, home = V3(), late = 0, ci = 0, side = 1, beside = 0, zeal = 0, shout = 0, nR = 0, nB = 0, stuck = 0, fetching = '', idle = 0;
  const spotBy = (c, w, out = 1.15) => { let best = null; for (const k of [1, -1]) for (const e of [0, -1, 0.9]) { const x = c.x + Math.cos(w) * out * k + Math.sin(w) * e, z = c.z - Math.sin(w) * out * k + Math.cos(w) * e, q = { x, y: c.y, z }; collide(q, 0.32); const l = Math.hypot(q.x - c.x, q.z - c.z), n = Math.hypot(q.x - x, q.z - z) * 4 + Math.abs(e) * 0.3 + (l < 0.75 ? 6 : 0); (best ||= []).push({ n, k, x: q.x, z: q.z }); } return best.sort((p, q) => p.n - q.n); };
  const unseat = () => { const p = g.player, i = g.motors.indexOf(mine); S.on = false; if (g.scoot === S) g.scoot = null; if (i >= 0) g.motors.splice(i, 1); mine.boost = 0; p.reach = null; p.flat.position.set(0, 0, 0); p.flat.rotation.set(0, 0, 0); if (p.poseName === 'moto') p.pose(null); g.kick = 0; g.vel = Math.min(g.vel || 0, 4); hands?.gone(); hands = null; };
  function trade(kind) {
    if (g.petting) return; const lend = kind === 'lend', p = g.player, yaw = lend ? a : bike.group.rotation.y, c = V3(); if (lend) { group.updateMatrixWorld(true); c.copy(group.position); show(false); } else { c.copy(p.pos); unseat(); S.parked = false; }
    m = TRADE; clearBubbles(); g.control = false; g.vel = 0; man.reach = null; const m0 = V3(); if (lend) man.group.getWorldPosition(m0); else m0.copy(man.group.position); scene.add(bike.group, man.group); bike.group.position.copy(c); bike.group.rotation.set(0, yaw, 0); bike.turn(0); bike.mph(0); bike.stand.visible = true; man.group.visible = bike.group.visible = true;
    const SP = seat(p.o.h), sat = V3(c.x + Math.sin(yaw) * SIT.z, c.y + SIT.y, c.z + Math.cos(yaw) * SIT.z), getOn = lend ? p : man, getOff = lend ? man : p, start = lend ? p.pos.clone() : m0.clone(), sd = Math.sign((start.x - c.x) * Math.cos(yaw) - (start.z - c.z) * Math.sin(yaw)) || 1, all = spotBy(c, yaw), up = all.filter((q) => q.k === sd)[0], down = all.filter((q) => q.k === -sd && q.n < 3)[0] || all.filter((q) => q.k === sd && q !== up)[0], A = V3(up.x, c.y, up.z), B = V3(down.x, c.y, down.z), yo = Math.atan2(down.x - c.x, down.z - c.z);
    const w0 = Math.atan2(A.x - c.x, A.z - c.z), views = [0.9, -0.9, 2.2, -2.2].map((q) => { const o = { x: c.x + Math.sin(w0 + q) * 4.6, y: 0, z: c.z + Math.cos(w0 + q) * 4.6 }, x = o.x, z = o.z; collide(o, 0.4); return [Math.hypot(o.x - x, o.z - z) + Math.abs(angDiff(w0 + q, Math.atan2(g.camera.position.x - c.x, g.camera.position.z - c.z))) * 0.5, w0 + q]; }).sort((q, r) => q[0] - r[0]), view = views[0][1];
    const words = lend ? GO : kind === 'got' ? GOT : scuffs ? OUCH : BACK[nB++ % BACK.length], reachOn = lend ? 0.95 : 0.6, T1 = reachOn + 0.5, end = lend ? 2.5 : 3; let n = 0; if (kind === 'got') { ui.alert('TEST DRIVE OVER', true); sfx.whoosh(c); navigator.vibrate?.(60); }
    // One of them hops off one side while the other runs up and hops on from the other
    const seatAt = (q, k, from, lift) => { if (q === p) { q.pos.lerpVectors(from, c, k); q.flat.position.set(0, SP.y * k + lift, SP.z * k); } else { q.group.position.lerpVectors(from, sat, k); q.group.position.y += lift; } };
    g.petting = { t: 0, run: (dt) => {
      const f = g.petting; f.t += dt; const u = f.t, then = (at, i) => u > at && n === i && (n++, true);
      { const k = smooth(clamp((u - 0.12) / 0.6, 0, 1)); seatAt(getOff, 1 - k, B, Math.sin(k * Math.PI) * (kind === 'got' ? 1 : 0.45)); if (u < 0.12) { if (getOff.poseName !== 'moto') getOff.pose('moto'); } else if (u < 0.74) { if (getOff.poseName !== 'jump') getOff.pose('jump'); getOff.group.rotation.y += angDiff(getOff.group.rotation.y, yo) * ease(dt, 6); } else { const w = Math.atan2(getOn.group.position.x - B.x, getOn.group.position.z - B.z); getOff.group.rotation.y += angDiff(getOff.group.rotation.y, w) * ease(dt, 9); const P = lend ? 'wave' : null; if (getOff.poseName !== P) getOff.pose(P); } getOff.update(dt, 0); }
      if (u < reachOn) { const k = smooth(clamp(u / (reachOn - 0.1), 0, 1)); getOn.group.position.lerpVectors(start, A, k); const w = k < 0.9 && start.distanceTo(A) > 0.4 ? Math.atan2(A.x - start.x, A.z - start.z) : Math.atan2(c.x - A.x, c.z - A.z); getOn.group.rotation.y += angDiff(getOn.group.rotation.y, w) * ease(dt, 13); if (getOn.poseName) getOn.pose(null); getOn.update(dt, k < 0.96 ? clamp(start.distanceTo(A) / reachOn * 1.3, 1, 9) : 0); }
      else { const k = smooth(clamp((u - reachOn) / 0.5, 0, 1)); if (getOn.poseName !== 'moto') { getOn.pose('moto'); sfx.jump(); } getOn.group.rotation.y += angDiff(getOn.group.rotation.y, yaw) * ease(dt, 11); seatAt(getOn, k, A, Math.sin(k * Math.PI) * 0.34); if (k > 0.95) { bike.group.updateMatrixWorld(true); getOn.reach = { L: bike.bar(1, L), R: bike.bar(-1, Rr) }; } getOn.update(dt, 0); }
      if (then(0.72, 0)) sfx.land(); if (then(lend ? 1.05 : 0.9, 1)) say(words, { t: 3.4, wait: false }); if (then(T1, 2)) { sfx.setdown(c); if (lend) ui.alert('TEST DRIVE', true); }
      const e = ease(dt, 5), D = g.camera.aspect < 0.8 ? 5.4 : 4.3, mid = V3((c.x * 2 + B.x) / 3, c.y + 1, (c.z * 2 + B.z) / 3); g.camera.position.lerp(V3(mid.x + Math.sin(view) * D, c.y + 1.9, mid.z + Math.cos(view) * D), e); g.lookAtV = (g.lookAtV || mid.clone()).lerp(mid, e); g.camera.fov = lerp(g.camera.fov, g.fov, e); g.camera.lookAt(g.lookAtV);
      if (u > end) { g.petting = null; g.control = true; getOff.pose(null); if (lend) { man.group.position.copy(B); mount(yaw); lent(B); } else { p.pos.copy(B); p.flat.position.set(0, 0, 0); g.grace = 2; g.head = p.group.rotation.y; reclaim(c, yaw); } }
    } };
  }
  function lent(at) { // he goes and stands on the sidewalk, more or less patiently
    m = WAIT; clock = far = late = scuffs = 0; trail.length = 0; const pr = R.project(at.x, at.z), sd = pr.d < 0 ? -1 : 1; let best = 99; for (const e of [0, 1, -1, 2, -2, 3, -3, 4.5, -4.5]) for (const o of [10.9, 10.4, 11.5]) { const c = Math.abs(e) + Math.abs(o - 10.9); if (c < best && pull.open(pr.s + e, sd * o, 0.7)) { best = c; const q = R.at(pr.s + e, sd * o); home.set(q.x, 0, q.z); } } if (best > 50 || Math.abs(pr.d) > 14) home.copy(at);
  }
  function reclaim(c, yaw) { a = yaw; group.position.copy(c); group.rotation.y = yaw; roll = pitch = pop = 0; aboard(); show(true); leave(); }

  // ---------- Your turn ----------
  function mount(yaw) {
    const p = g.player; S.on = true; S.eye = 1.37 - 1.6 * (p.o.h || 1); S.parked = false; S.roll = wheel = pop = 0; was = g.head = p.group.rotation.y = yaw; g.scoot = S; g.camYaw = yaw; g.camPitch = 0.2; g.vel = 0; g.snap = false; g.grace = 2; p.pose('moto'); bike.stand.visible = false; if (!g.motors.includes(mine)) g.motors.push(mine); hands ||= grips();
    if (!told) { told = true; ui.hint(input.touch ? 'Push the stick to ride, hold the bolt for turbo. Then bring it back to Charlie' : 'WASD to ride, hold Shift for turbo. Then bring it back to Charlie', 7000); }
  }
  // Got off, or been knocked off: she waits where you left her
  function drop() {
    if (!S.on) return; const p = g.player, yaw = p.group.rotation.y, y = p.pos.y; unseat(); S.parked = true; idle = 0; const q = spotBy(p.pos, yaw, 0.7)[0], gy = g.street.groundY(q.x, q.z); bike.group.position.set(q.x, y > gy + 0.5 ? y : gy, q.z); if (y > gy + 0.5) bike.group.position.set(p.pos.x, y, p.pos.z); bike.group.rotation.set(0, yaw, 0.11, 'YXZ'); bike.stand.visible = true; bike.turn(0.3); bike.mph(0); sfx.setdown(bike.group.position);
  }
  // Your own two hands on the bars, for looking through your own eyes
  function grips() {
    const o = { ...g.player.o, ...g.outfit }, bare = ['none', 'short'].includes(o.sleeves), G = new THREE.Group(), l = []; for (const s1 of [1, -1]) {
      const z = V3(-s1, 0, 0), y = V3(s1 * 0.22, 0.45, -0.86); y.addScaledVector(z, -y.dot(z)).normalize(); const x = y.clone().cross(z), h = new THREE.Group(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); h.add(mesh(handGeo(o.skin, 'fist', s1 > 0), MAT, false, false)); h.scale.setScalar(1.12);
      const f = new THREE.Group(); f.add(mesh(armGeo({ skin: o.skin, sleeve: bare ? null : o.topColor, cuff: o.cuff }, 0.42), MAT, false, false)); f.scale.setScalar(1.12); G.add(h, f); l.push({ s1, q, h, f, w: V3(s1 * -0.03, -0.112, 0).multiplyScalar(1.12).applyQuaternion(q), elbow: V3(s1 * 0.36, 0.94, -0.12) });
    } bike.group.add(G); G.visible = false; const w = V3();
    return { tick(show1) { G.visible = show1; if (!show1) return; for (const k of l) { bike.bar(k.s1, w); bike.group.worldToLocal(w); k.h.quaternion.copy(k.q); k.h.position.copy(w).sub(k.w); k.f.position.copy(k.h.position); k.f.quaternion.setFromUnitVectors(UP, w.copy(k.elbow).sub(k.h.position).normalize()); } }, gone() { G.removeFromParent(); G.traverse((q) => q.geometry?.dispose()); } };
  }
  const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P1 = V3();
  S.turn = (sp) => Math.min(3.6, 36 / Math.max(sp, 1)); S.top = (dt, mag) => BIKE.cruise + BIKE.boost * boost.tick(dt, input.run && mag > 0.4 && g.vel > 1, g.player.pos);
  S.ride = (dt) => {
    const p = g.player, yaw = p.group.rotation.y, rate = clamp(angDiff(was, yaw) / Math.max(dt, 1e-3), -4, 4), up = boost.k > 0.12 && boost.k < 0.93 && input.run && g.vel < BIKE.cruise + BIKE.boost * 0.8; was = yaw; sore = Math.max(0, sore - dt); S.roll = lerp(S.roll, g.air ? 0 : clamp(-rate * g.vel * 0.026, -0.72, 0.72), ease(dt, 7)); wheel = lerp(wheel, g.air ? clamp(g.vy * 0.035, -0.3, 0.35) : up ? 0.42 : 0, ease(dt, up ? 5 : 4));
    // One pose for the two of you: up on the back wheel first, then over into the bend
    Q1.setFromAxisAngle(X, -wheel); Q2.setFromAxisAngle(Z, S.roll); const local = Q1.clone().multiply(Q2), put1 = (x, y, z, out) => out.set(x, y, z).applyQuaternion(Q2).add(P1.set(0, 0, -AXLE)).applyQuaternion(Q1).add(P1.set(0, 0, AXLE)), q = seat(p.o.h);
    put1(0, q.y, q.z, p.flat.position); p.flat.quaternion.copy(local); if (p.poseName !== 'moto') p.pose('moto'); const G = bike.group, r = V3(); put1(0, 0, 0, r).applyAxisAngle(UP, yaw).add(p.pos); G.position.copy(r); G.quaternion.setFromAxisAngle(UP, yaw).multiply(local); G.visible = true;
    bike.roll(g.vel * dt); bike.turn(clamp(rate * 0.12, -0.35, 0.35)); bike.mph(g.vel); G.updateMatrixWorld(true); p.reach = { L: bike.bar(1, L), R: bike.bar(-1, Rr) }; mine.v = g.vel; D.x = p.pos.x; D.z = p.pos.z; D.a = yaw; D.v = g.vel; D.hold = !!g.air || p.pos.y > 0.8; D.ground = p.pos.y; hands?.tick(g.fp);
    const e = trail.at(-1); if (!e || Math.hypot(e.x - p.pos.x, e.z - p.pos.z) > 0.8) { trail.push({ x: p.pos.x, y: p.pos.y, z: p.pos.z }); if (trail.length > 600) { trail.shift(); ci--; } }
  };
  const D = S.D = { x: 0, z: 0, a: 0, v: 0, ground: 0, mine: true, car: { hw: 0.32, half: 0.95 }, kick() { g.vel *= 0.75; } }; // to everyone on foot she's as good as a car
  S.crash = (hard) => { if (hard < 8 || sore > 0) return; sore = 1.6; scuffs++; sfx.crunch(g.player.pos); navigator.vibrate?.(60); ui.alert(['YOU SCRATCHED CHARLIE’S BIKE', 'HE’S GOING TO NOTICE THAT', 'THAT WAS THE GOOD SIDE'][(scuffs - 1) % 3], true); g.money.fee(MONEY.scratch, 'Paint job'); };

  // ---------- On foot ----------
  // Runs towards a point, sliding round whatever's in the way
  function run(dt, x, z, sp, y = 0) {
    const q = man.group.position, dx = x - q.x, dz = z - q.z, l = Math.hypot(dx, dz), go = Math.min(l, sp * dt), x0 = q.x, z0 = q.z; if (l > 1e-3) { q.x += dx / l * go; q.z += dz / l * go; ghost = Math.max(0, ghost - dt); if (stuck > 1.2 && m !== CHASE) { stuck = 0; ghost = 1.2; } if (!ghost) { const c = { x: q.x, y: q.y, z: q.z }; collide(c, 0.3); if (m === WAIT) { const b = bike.group.position, ex = c.x - b.x, ez = c.z - b.z, n = Math.hypot(ex, ez) || 1, w = 0.95; if (n < w) { c.x = b.x + ex / n * w - ez / n * go; c.z = b.z + ez / n * w + ex / n * go; } } q.x = c.x; q.z = c.z; } } const did = Math.hypot(q.x - x0, q.z - z0); stuck = l > 0.6 && did < go * 0.35 ? stuck + dt : Math.max(0, stuck - dt * 2); hop(dt, y);
    if (did > 0.002) man.group.rotation.y += angDiff(man.group.rotation.y, Math.atan2(q.x - x0, q.z - z0)) * ease(dt, 10); return { left: l - go, sp: did / Math.max(dt, 1e-3) };
  }
  // Straight over the top of any car that's in his way
  function hop(dt, y = 0) { const q = man.group.position; let top = Math.max(y, g.street.groundY(q.x, q.z)); const w = man.group.rotation.y; for (const t of npcs.traffic) if (t.car.group.visible && Math.abs(t.car.group.position.x - q.x) < 7 && Math.abs(t.car.group.position.z - q.z) < 7) for (const e of [0, 1.2, 2.2]) { P1.set(q.x + Math.sin(w) * e, 0, q.z + Math.cos(w) * e); const [lx, lz] = npcs.local(t.car.group, P1); top = Math.max(top, npcs.roof({ car: t.car }, lx, lz) || 0); } q.y = lerp(q.y, top, ease(dt, top > q.y ? 16 : 7)); }
  const stand = (dt, pl, p = null) => { const q = man.group.position, w = Math.atan2(pl.x - q.x, pl.z - q.z); man.group.rotation.y += angDiff(man.group.rotation.y, w) * ease(dt, 4); if (man.poseName !== p) man.pose(p); hop(dt); man.update(dt, 0); };
  const jog = (dt, sp) => { if (man.poseName) man.pose(null); man.update(dt, Math.min(sp, 11)); };
  const quiet = () => { if (S.on) drop(); S.parked = false; aboard(); off(); }; // he came for it while you weren't looking
  function chase(dt, pl, near) {
    const n = trail.length - 1, vp = g.vel || 0; zeal += dt * 0.07; if (n < 2) { const r = run(dt, pl.x, pl.z, 11); jog(dt, r.sp); if (near < 1.6) trade('got'); return; }
    if ((look -= dt) < 0) { look = 0.25; const q = man.group.position; for (let j = n; j > ci + 4; j--) if (Math.hypot(trail[j].x - q.x, trail[j].z - q.z) < 2.4 && Math.abs(trail[j].y - q.y) < 1) { ci = j; break; } }
    const lag = Math.max(0, (n - ci) * 0.85) + (ci > n - 1 ? 0 : 0), cap = 17 + zeal + Math.max(0, lag - 14) * 0.55, sp = lag > 3.5 ? cap : Math.min(cap, vp + 2.5 + lag * 2); ci = clamp(ci + sp * dt / 0.85, 0, n); const i = clamp(Math.floor(ci), 0, n - 1), k = clamp(ci - i, 0, 1), A = trail[i], B = trail[i + 1], h = g.player.group.rotation.y; let x = lerp(A.x, B.x, k), z = lerp(A.z, B.z, k), y = lerp(A.y, B.y, k);
    if (lag < 3) { const p = [side, -side].map((q) => ({ q, x: pl.x + Math.cos(h) * 1.35 * q + Math.sin(h) * 0.45, y: pl.y, z: pl.z - Math.sin(h) * 1.35 * q + Math.cos(h) * 0.45 })), ok = p.find((q) => { const o = { x: q.x, y: q.y, z: q.z }; collide(o, 0.3); return Math.hypot(o.x - q.x, o.z - q.z) < 0.05; }); if (ok) { side = ok.q; x = ok.x; z = ok.z; y = pl.y; } }
    if (stuck > 1.1 && near <= 6 && vp < 4 && !g.air) return g.high || pl.y > 0.6 ? yank(pl) : trade('got');
    if (stuck > 1.1 && near > 6) { stuck = 0; if (++lost < 3) behind(pl, 18); else { const c = g.camera.position, h = Math.atan2(c.x - pl.x, c.z - pl.z); ci = n; man.group.position.set(c.x + Math.sin(h) * 2, pl.y, c.z + Math.cos(h) * 2); } return; } // he's lost your tracks: he finds them again
    const r = run(dt, x, z, Math.max(sp * 1.25, vp + 5), y); jog(dt, Math.max(r.sp, 5)); if (near < 3.4) { man.nudge('head', 0, clamp(angDiff(man.group.rotation.y, Math.atan2(pl.x - man.group.position.x, pl.z - man.group.position.z)), -1, 1)); }
    // Beside you for a while, telling you about it. Slow down and he's got you
    beside = near < 3 ? beside + dt * (vp < 4 ? 4 : 1) : Math.max(0, beside - dt * 0.5); if (beside > 6 && !g.air && near < 3) return g.high || pl.y > 0.6 ? yank(pl) : trade('got');
    if ((shout -= dt) < 0 && near < 32 && !speaking()) { shout = rr(5.5, 7.5); say(RUN[nR++ % RUN.length], { wait: false }); }
  }
  // Hiding up on a roof or a wall doesn't help: he pulls you down to the ground first
  function yank(pl) {
    const from = pl.clone(), to = V3(); let best = 1e9; for (let i = 0; i < 48; i++) { const r = 1.8 + Math.floor(i / 12) * 1.1, o = { x: from.x + Math.sin(i * Math.PI / 6) * r, y: 0, z: from.z + Math.cos(i * Math.PI / 6) * r }, x = o.x, z = o.z; o.y = g.street.groundY(x, z); collide(o, 0.9); const c = Math.hypot(o.x - x, o.z - z) * 20 + r + Math.max(0, o.y - from.y) * 9 + Math.hypot(x - man.group.position.x, z - man.group.position.z) * 0.1; if (c < best) { best = c; to.set(o.x, g.street.groundY(o.x, o.z), o.z); } }
    g.vel = 0; g.control = false; g.high = false; sfx.whoosh(from); const f = g.petting = { t: 0, run: (dt) => { f.t += dt; const k = clamp(f.t / 0.5, 0, 1); pl.lerpVectors(from, to, smooth(k)); pl.y = lerp(from.y, to.y, k * k) + Math.sin(k * Math.PI) * 0.5; S.ride(dt); run(dt, to.x + 1.6, to.z, 6); jog(dt, 5); g.camera.position.lerp(V3(g.camera.position.x, to.y + 2.6, g.camera.position.z), ease(dt, 2)); g.camera.lookAt(g.lookAtV = (g.lookAtV || pl.clone()).lerp(V3(pl.x, pl.y + 1, pl.z), ease(dt, 8))); if (k >= 1) { sfx.land(); g.petting = null; trade('got'); } } };
  }
  // Picks him up again somewhere along your tracks, close behind but out of sight
  function behind(pl, crumbs) {
    const n = trail.length - 1, f = V3(), c = g.camera.position; if (n < 0) return; g.camera.getWorldDirection(f); let j = clamp(n - crumbs, 0, n); while (j > 0 && (trail[j].x - c.x) * f.x + (trail[j].z - c.z) * f.z > 0 && Math.hypot(trail[j].x - pl.x, trail[j].z - pl.z) < 80) j--; ci = j; man.group.position.set(trail[j].x, trail[j].y, trail[j].z);
  }
  function begin(pl) { // out of time
    m = CHASE; zeal = beside = stuck = lost = 0; shout = 0.6; look = 0; ui.alert('CHARLIE WANTS HIS BIKE BACK', true); sfx.alarm(); ui.hint(input.touch ? 'Stop and he’ll take it. Hold the bolt to escape!' : 'Slow down and he’ll take it, or hold Shift and outrun him', 6000);
    const q = man.group.position, n = trail.length - 1; let best = 1e9; ci = 0; for (let j = 0; j <= n; j++) { const l = Math.hypot(trail[j].x - q.x, trail[j].z - q.z); if (l < best) { best = l; ci = j; } }
    if ((n - ci) * 0.85 > 40 || best > 12) behind(pl, 28);
  }
  function fetch(dt, pl) {
    const b = bike.group.position, q = man.group.position, l = Math.hypot(b.x - q.x, b.z - q.z); if (l > 1.05) { const r = run(dt, b.x, b.z, fetching === 'back' ? 5.5 : 11, b.y); jog(dt, r.sp); return; }
    if (idle >= 0) { idle = -1; const w = fetching === 'back' ? (scuffs ? OUCH : BACK[nB++ % BACK.length]) : FOUND; say(w, { t: 3.6, wait: false }); far = 0; } far += dt; if (far < (fetching === 'back' ? 1.6 : 2.4)) return stand(dt, fetching === 'back' ? pl : b, null); S.parked = false; sfx.jump(); reclaim(b.clone(), bike.group.rotation.y);
  }
  const away = () => { const b = bike.group.position, f = [1, -1].map((w) => { const pr = R.project(b.x, b.z), e = R.at(pr.s, 0), x = b.x + e.tx * 26 * w, z = b.z + e.tz * 26 * w; return [Math.hypot(x - g.camera.position.x, z - g.camera.position.z), x, z]; }).sort((p, q) => q[0] - p[0])[0]; const o = { x: f[1], y: 0, z: f[2] }; collide(o, 0.4); man.group.position.set(o.x, 0, o.z); }; // comes running from up the street
  function onFoot(dt, pl) {
    const q = man.group.position, near = Math.hypot(q.x - pl.x, q.z - pl.z), b = bike.group.position, gap = Math.hypot(b.x - pl.x, b.z - pl.z), out = g.outside && !g.world; man.group.visible = bike.group.visible = true; if (S.on && !g.control && !g.map?.on && !g.petting) drop();
    if (!out || (!S.on && gap > 80)) { if ((far += dt) > 5 || gap > 80) quiet(); return; } if (m !== FETCH) far = 0; if (g.map?.on || g.menu?.on) return; const live = g.control || S.parked; if (live && m === WAIT) clock += dt;
    if (S.parked && m !== FETCH && (idle += dt) > 1) { const home1 = Math.hypot(b.x - q.x, b.z - q.z); if (clock > 4 && home1 < 9 && gap > 1) { m = FETCH; fetching = 'back'; idle = 0; stuck = 0; } else if (m === CHASE || clock > BIKE.lend || (idle > 5 && gap > 32)) { m = FETCH; fetching = 'lost'; idle = 0; stuck = 0; if (home1 > 30) away(); } }
    if (m === FETCH) { if (S.on) { m = clock > BIKE.lend ? CHASE : WAIT; if (m === CHASE) begin(pl); return; } return fetch(dt, pl); }
    if (m === CHASE) { if (S.on) chase(dt, pl, near); else jog(dt, 0); return; }
    if (late < 1 && clock > BIKE.lend - BIKE.warn) { late = 1; ui.hint('Charlie wants his bike back. 20 seconds!', 5000); } if (late < 2 && clock > BIKE.lend) { late = 2; if (near < 30) say(LATE, { wait: false }); if (S.on) begin(pl); return; }
    if (Math.hypot(home.x - q.x, home.z - q.z) > 0.35 && stuck < 1) { const r = run(dt, home.x, home.z, 4.4); jog(dt, r.sp); } else { stand(dt, pl, near < 16 ? (late ? 'cross' : 'wave') : null); if (g.control && !g.air && near < 0.6 && pl.y < 1.2) { pl.x += (pl.x - q.x) / (near || 1) * (0.6 - near); pl.z += (pl.z - q.z) / (near || 1) * (0.6 - near); } }
  }

  const C = { group, man, S, bike, send, off: drop, get plan() { return T; }, get tries() { return tries; },
    get on() { return on; }, get mode() { return m; }, get s() { return s; }, get d() { return d; }, get v() { return v; }, get stop() { return stop; }, get clock() { return clock; }, set clock(k) { clock = k; },
    pass: false, due() { since = 9; }, get busy() { return on || m > HOME; }, get out() { return m > TRADE; }, get where() { return m >= TRADE ? man.group.position : group.position; },
    hide() { if (m > TRADE) quiet(); else if (m !== TRADE) off(); },
    // Which lane he's stopped in, so the cars behind can wait
    get inLane() { if (on && (m || v < 9) && m !== HOME && Math.abs(d) < 4.4) return { s, d }; if (m > TRADE) { const p = R.project(man.group.position.x, man.group.position.z); return Math.abs(p.d) < 3.8 && man.group.position.y < 0.5 ? p : null; } return null; },
    hit(pl) { if (!on || v < 4) return false; const [x, z] = npcs.local(group, pl); return Math.abs(x) < 0.5 && Math.abs(z) < 1.1 && pl.y < 1.4; },
    offers() {
      const p = g.player.pos, q = man.group.position; if (S.on) return g.vel < 5 ? [...(m === WAIT && clock > 3 && Math.hypot(q.x - p.x, q.z - p.z) < 7 ? [{ label: 'Give it back', icon: 'moto', run: () => trade('back') }] : []), { label: 'Hop off', icon: 'scoot', run: drop }] : [];
      if (m === STAY && talk >= 0 && !g.scoot && !g.air && !g.high && p.y < 0.5 && Math.hypot(group.position.x - p.x, group.position.z - p.z) < 3.4) return [{ label: 'Test drive', icon: 'moto', run: () => trade('lend') }];
      const b = bike.group.position; if (S.parked && fetching !== 'back' && !g.scoot && !g.air && Math.abs(b.y - p.y) < 0.6 && Math.hypot(b.x - p.x, b.z - p.z) < 2) return [{ label: 'Ride the bike', icon: 'moto', run: () => { g.player.pos.copy(b); mount(bike.group.rotation.y); sfx.jump(); } }]; return [];
    },
    update(dt) {
      if (m === TRADE || !g.ready) return; const pl = g.player.pos, pr = R.project(pl.x, pl.z); pv = lerp(pv, clamp((pr.s - lastPs) / Math.max(dt, 1e-3), -9, 9), ease(dt, 3)); lastPs = pr.s; man.group.userData.person = m === STAY || m === WAIT || m === CHASE ? who : null; if (C.down) return; if (m > TRADE) return onFoot(dt, pl);
      if (!on) { const go = g.control || g.driving; if (!go || !g.outside || g.world || g.shift || Math.abs(pr.d) > 24 || npcs.tbone.on || (g.scoot && since > 1) || (wait -= dt) > 0) return; const B = npcs.block, w0 = Math.random() < 0.65 ? -g.travelDir() : g.travelDir(), room = (w) => clamp(pr.s - w * 150, 24, R.length - 14), way = [w0, -w0].find((w) => { const e = room(w), z = clamp(pr.s + w * 120, 10, R.length - 10); return Math.abs(e - pr.s) > 80 && !(B && Math.min(e, z) < B.b + 14 && Math.max(e, z) > B.a - 14); }); if (!way) { wait = 4; return; } send(pr.s, way); }
      if (!g.outside || g.world) return off(); const near = Math.hypot(group.position.x - pl.x, group.position.z - pl.z); if (m === RIDING) ridePast(dt, pl, pr, near); else if (m === HOME) goHome(dt, pl, near); else atCurb(dt, pl, pr, near);
    } };
  return C;
}
