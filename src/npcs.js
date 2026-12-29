// Walkers, obstacles, cameos and traffic. Everyone moves along a Path as (s, d).
import * as THREE from 'three';
import { makePerson, randomLocal, makeDog, DOG_TYPES, POSES } from './people.js';
import { makeCar, makeSkeleton } from './cars.js';
import { lerp, clamp, pick, rr } from './geo.js';
import { ui, bubble } from './ui.js';
import { sfx } from './audio.js';
import { makeTantoAndPavo } from './tanto.js';
import { laneD } from './signs.js';
import { createCopper } from './copper.js';
import { createSkiers } from './skiers.js';
import { createAndreas } from './roscoe.js';
import { createTbone } from './tbone.js';
import { createTino } from './tino.js';
import { createCouple } from './gratitude.js';
import { createTrolley } from './trolley.js';
import { createJulie, createVadim } from './offers.js';
import { createDoodle } from './doodle.js';
import { createPickle } from './pickle.js';
import { createVolley } from './volley.js';
import { createBrothers } from './brothers.js';
import { createJason } from './jason.js';
import { createHarrison, HYPE } from './harrison.js';
import { createSunny } from './sunny.js';
import { createMayor } from './mayor.js';
import { createStars } from './stars.js';
import { createCrowd } from './crowd.js';
import { createVisits } from './visits.js';
import { makeStroller } from './stroller.js';

const face = (dx, dz) => Math.atan2(dx, dz);
export const HIT_LINES = { train: ['THE SURFLINER DOES NOT STOP FOR LINEN', 'YOU MISSED YOUR TRAIN. IT DIDN’T MISS YOU', 'NEXT STOP: CARPINTERIA'], works: ['ROAD WORK ENDS ON YOU', 'PAVED', 'YOU ARE NOW ROAD SURFACE'], volley: ['ACE!', '23 IS NOT TO BE MESSED WITH', 'RECEIVED WITH YOUR FACE'], trolley: ['YOU ARE NOW PART OF THE TOUR', 'NEXT STOP: YOU', 'TROLLEY’D'], car: ['FLATTER THAN A CREPE AT JEANNINE’S', 'G WAGON: 1  YOU: 0', 'VALET PARKED ON YOU'], stroller: ['STROLLER’D', 'RIGHT OF WAY: HERS', 'YOU HAVE BEEN PARENTED'], charlie: ['ZERO TO SIXTY, OVER YOU', 'HE SAID EXCUSE ME', 'TIRE TRACKS LOOK GOOD ON YOU'], tbone: ['T-BONED', 'FLATTENED IN FORMALWEAR', 'TUXEDO: 1  YOU: 0'] };
// Lower bodies you can jump clean over
// Height of a car's body at a grid of points, measured once, so you can stand on the hood, the roof or in the bed
const GX = 5, GZ = 15, ray = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0);
function shell(car) { const g = car.group, m = car.inner.children.filter((o) => o.isMesh), A = []; g.updateWorldMatrix(true, true); for (let i = 0; i < GX; i++) for (let j = 0; j < GZ; j++) { const o = new THREE.Vector3((i / (GX - 1) - 0.5) * 1.7 * car.hw / g.scale.x, 5, (j / (GZ - 1) - 0.5) * 1.9 * car.half / g.scale.x).applyMatrix4(g.matrixWorld); ray.set(o, DOWN); const h = ray.intersectObjects(m, false)[0]; A.push(h ? h.point.y - g.position.y : 0); } return A; }
// Tanto's lines. WARN plays when he's rolling right at you, TALK the rest of the time.
const WARN = ['Watch out! I don’t know if I can control this thing!', 'Old Timer coming through!'];
const TALK = [['tanto', 'I just picked this guy up on the side of the road!'], ['pavo', 'Good evening! Tanto is showing me the whole street.'], ['tanto', 'Pavo will take me wherever I want to go. We’re rolling on over to Fosters Freeze!'], ['tanto', 'That chicken was way overdone, but I don’t give a rip.'], ['pavo', 'One more lap, Tanto?']];

export class NPCs {
  constructor(scene, street) {
    this.scene = scene; this.st = street; this.list = []; this.walkers = []; this.traffic = []; this.stops = []; this.hazT = 9; this.hazI = 0; this.enabled = false;
    this.seen = {}; this.spare = Array.from({ length: 9 }, () => { const p = randomLocal(); p.group.visible = false; scene.add(p.group); return p; });
    for (let i = 0; i < 13; i++) { const p = randomLocal(); scene.add(p.group); this.walkers.push({ p, s: rr(40, 260), side: i % 2 ? 1 : -1, d: rr(10.7, 12.5), dir: Math.random() < 0.5 ? 1 : -1, sp: rr(1, 1.7) }); }
    this.crowd = createCrowd(this); this.bent = 0;
    // Mostly German, mostly silver. Once in a while something to turn your head: whatever drives out of sight can come back as another car
    const make = (fun) => ([t, c]) => { const car = makeCar(t, c); car.fun = fun; car.group.visible = false; scene.add(car.group); if (t === 'pagoda') { const p = (car.who = makePerson({ skin: '#e2a878', hair: 'swoop', hairColor: '#d9d5cc', glasses: '#26211f', topColor: '#f4f1ea', bottomColor: '#cbbf9f', scarf: '#27466b', smile: true })); p.pose('drive', 1); p.group.position.set(0.36, 0.46, -0.42); car.inner.add(p.group); } return car; };
    const plain = [['benz', '#c9ced2'], ['x5m', '#2f4a66'], ['audi', '#6d757c'], ['gwagon', '#17181b'], ['range', '#2f4a3c'], ['m4', '#dfe2e4'], ['benz', '#1b1c1f'], ['audi', '#f0efeb'], ['gwagon', '#efece4'], ['x5m', '#efeeea']].map(make(false)), fun = [['pagoda', '#e9dcc0'], ['lambo', '#8fc31f'], ['rolls', '#5b1f2a'], ['corvette', '#2b3542'], ['f8', '#d3202a'], ['targa', '#f3eee2'], ['maserati', '#27466b'], ['lambo', '#e8762c']].map(make(true));
    this.garage = [...plain.sort(() => Math.random() - 0.5), ...fun.sort(() => Math.random() - 0.5)];
    for (let i = 0; i < 8; i++) { const car = this.garage.splice(i === 3 ? this.garage.findIndex((c) => c.fun) : 0, 1)[0]; car.group.visible = true; this.traffic.push({ car, s: 60 + i * 48, dir: i % 2 ? 1 : -1, sp: rr(7, 9.5), v: 8 }); }
    // Silver Cybertrucks pass through now and then, skeleton waving from the bed
    [[1, 14], [-1, 34]].forEach(([dir, wait]) => { const car = makeCar('cybertruck', '#c3c9cd', { s: 1.06 }), sk = makeSkeleton(); sk.group.position.set(0, 1.14, -1.85); sk.group.scale.setScalar(0.92); car.inner.add(sk.group); car.group.visible = false; scene.add(car.group); this.traffic.push({ car, sk, s: -9999, dir, sp: 7.5, v: 7.5, wait }); });
    { const tr = createTrolley(scene); this.traffic.push({ car: tr.car, tr, s: -9999, dir: 1, sp: 5.4, v: 5.4, wait: 20 }); } // the sightseeing trolley
  }
  // Everyone who gets a scripted part is made up front, so nobody has to be built in the middle of a scene
  cast(ages) { this.tanto = { ...makeTantoAndPavo(), s: 0, dir: -1, side: 1, i: 0, wait: 0, a: null }; this.scene.add(this.tanto.group); this.tanto.group.visible = false; this.copper = createCopper(this);
    const T = this.tanto; T.walk = T; T.show = (on) => { T.group.visible = on; }; T.roll = T.update; this.guests = { brenda: this.copper, tanto: { walk: T, show: T.show, update: (dt, g, pl) => this.rollTanto(dt, g, pl) }, wayne: createSkiers(this), andreas: createAndreas(this), tino: createTino(this), janet: createCouple(this), julie: createJulie(this), vadim: createVadim(this), doodle: createDoodle(this), ryan: createPickle(this), nicolie: createVolley(this), nicholas: createBrothers(this), jason: createJason(this), harrison: createHarrison(this), sunny: createSunny(this), mayor: createMayor(this), star: createStars(this) }; for (const k in this.guests) this.guests[k].show(false); this.tbone = createTbone(this); this.visits = createVisits(this, ages); }
  // What E (and Q) would do right now, and what speech bubbles must not cover
  get about() { return this.visits.out.map((T) => T.k); } // the regulars out right now
  pets() { const p = this.player?.player.pos, R = this.st.road, l = (k) => { const W = this.guests[k].walk, q = R.at(W.s, W.side * 11.2); return Math.hypot(q.x - p.x, q.z - p.z) - (k === this.first ? 1 : 0); }; let f = null; const a = p ? this.about.map((k) => [l(k), k]).sort((a, b) => a[0] - b[0]).flatMap(([, k]) => { const o = this.guests[k].pets?.() || []; if (o.length) f ??= k; return o; }) : []; this.first = f; return a; } // whoever is nearest first
  keep(g) { return this.about.flatMap((k) => this.guests[k].keep?.(g) || []); }
  rollTanto(dt, g, pl) {
    const T = this.tanto, R = this.st.road;
    const p = T.group.position, dist = Math.hypot(p.x - pl.x, p.z - pl.z), near = dist < 6.5 && !T.hold, sp = T.hold ? 0 : dist < 3 ? 0.35 : 1.05; T.s += T.dir * sp * dt; const h = this.heading(R, T.s, T.side * 11.1, T.dir); p.set(h.x, 0, h.z); if (T.a === null) T.a = h.a; let da = (h.a - T.a) % 6.283; if (da > 3.142) da -= 6.283; if (da < -3.142) da += 6.283; T.a += da * Math.min(1, dt * 3); T.group.rotation.y = T.a; T.update(dt, sp, near);
    T.wait -= dt; if (near && T.wait < 0 && g.control) { const f = T.group.rotation.y, dx = pl.x - T.group.position.x, dz = pl.z - T.group.position.z, d = Math.hypot(dx, dz), ahead = d < 7 && (dx * Math.sin(f) + dz * Math.cos(f)) / (d || 1) > 0.6; const [who, line] = ahead && !T.warned ? ['tanto', WARN[(T.w = (T.w || 0) + 1) % 2 ? 0 : 1]] : TALK[T.i++ % TALK.length]; T.warned = ahead; T.wait = 8; bubble(T[who].group, line, { who: who === 'tanto' ? 'Tanto' : 'Pavo', y: who === 'tanto' ? 1.75 : 2.05, t: 4.5, wait: !ahead }); }
    if (g.control && pl.y < 1) for (const o of [0.25, -0.75]) { const x = p.x + Math.sin(T.a) * o, z = p.z + Math.cos(T.a) * o, d = Math.hypot(pl.x - x, pl.z - z) || 1; if (d < 0.85) { pl.x += (pl.x - x) / d * (0.85 - d); pl.z += (pl.z - z) / d * (0.85 - d); } }
  }
  // Where a car in its lane is: along the town's road, or beyond it, through the roundabout and out one of three ways
  lane(s, dir, way = 0) { if (s >= 44) return this.heading(this.st.road, s, (dir > 0 ? -1 : 1) * laneD(s), dir); const q = this.st.east.routes[dir > 0 ? 'west' : 'east'][way].at(s); return { x: q.x, z: q.z, a: face(q.tx, q.tz) }; }
  // Another car takes this one's place, while nobody can see
  // A clear stretch of lane to appear in, or the clearest of a dozen tries
  spot(t, roll) { let best = -1; for (let i = 0; i < 12 && best < 13; i++) { const s = roll(), d = Math.min(99, ...this.traffic.filter((o) => o !== t && o.dir === t.dir && o.car.group.visible).map((o) => Math.abs(o.s - s)), this.charlie?.on ? Math.abs(this.charlie.s - s) - 40 : 99); if (d > best) { best = d; t.s = s; } } }
  swap(t) { const f = this.traffic.filter((o) => o !== t && o.car.fun).length, want = f === 0 ? Math.random() < 0.6 : f === 1 && Math.random() < 0.2, i = this.garage.findIndex((c) => c.fun === want); if (i < 0) return; t.car.group.visible = false; const c = this.garage.splice(i, 1)[0]; this.garage.push(t.car); t.car = c; c.group.visible = true; t.ro = undefined; }
  // The trolley at the end of its line: the street turns under it like a cable car's turntable. First it lets the other lane go by
  turn(t, dt) { const T = t.turn, S = (T.stops ||= [1, -1].map((dir) => { const q = { s: t.s - dir * 11, dir, not: t }; this.stops.push(q); return q; })), clear = !this.traffic.some((o) => o !== t && o.car.group.visible && Math.abs(o.s - t.s) < 9.5 && (o.dir !== t.dir)); if (!T.k && (!clear || t.v > 0.25)) return null; if (!T.k) sfx.trolley(t.car.group.position); T.k = Math.min(1, T.k + dt / 5); const k = T.k * T.k * (3 - 2 * T.k), h = this.heading(this.st.road, t.s, (t.dir > 0 ? -1 : 1) * laneD(t.s) * (1 - 2 * k), t.dir); h.a += Math.PI * k; if (T.k === 1) { for (const q of S) this.stops.splice(this.stops.indexOf(q), 1); t.dir *= -1; t.turn = null; t.v = 0; } return h; }
  heading(path, s, d, dir) { if (this.bent && path === this.st.road) d += Math.sign(d) * this.bent; const q = path.at(s, d); return { x: q.x, z: q.z, a: face(q.tx * dir, q.tz * dir) }; }

  // ---------- obstacles ----------
  dogMom(path, s, d, dir) {
    const mom = makePerson({ fem: true, skin: pick(['#e2a878', '#f1c9a5', '#b9805a', '#8a5a40']), hair: pick(['pony', 'bun', 'long']), hairColor: pick(['#e6c77f', '#8a5a34', '#2b211e', '#a8502e', '#d9d5cc']), glasses: '#26211f', topColor: pick(['#e8789a', '#4f8a8b', '#f2c14e', '#8a6bb0', '#f4f1ea', '#d8573f']), sleeves: 'none', bottomColor: pick(['#2b2d3a', '#4a5a49', '#6b3a4a', '#26282b']), shoeColor: '#f4f4f0', belt: '#f2c14e', h: 1.02 });
    this.scene.add(mom.group); const dogs = DOG_TYPES.slice(0, 6).map((t, i) => { const k = makeDog({ ...t, collar: pick(['#d3241d', '#27466b', '#2f7a43']) }); this.scene.add(k.group); return { k, a: (i / 6) * 6.28, w: rr(0.5, 1.1) * (i % 2 ? 1 : -0.6), r: rr(1.25, 2.1), t: rr(0, 6), x: 0, z: 0 }; });
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6 * 6), 3)); const leash = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#c2453b' })); leash.frustumCulled = false; this.scene.add(leash);
    let tight = 0; const paw = { x: 0, z: 0 }, e = { kind: 'dogs', s, d, dir, alertText: 'MONTECITO MOMMA COMING THROUGH!', objs: [mom.group, leash, ...dogs.map((q) => q.k.group)], root: mom.group, bark: 0, side: Math.sign(d),
      update: (dt, pl) => {
        const G = this.player, stop = !!G.sorry || !!G.petting; e.s += stop ? 0 : dir * 1.25 * dt; tight = lerp(tight, this.starBy(e, d) ? 1 : 0, Math.min(1, dt * 1.6)); e.d = d + Math.sign(d) * (Math.sin(e.s * 0.22) * 0.8 * (1 - tight) - tight * 1.05); const h = this.heading(path, e.s, e.d, dir); mom.pos.set(h.x, 0, h.z); mom.group.rotation.y = h.a; mom.update(dt, stop ? 0 : 1.3); const arr = lg.attributes.position.array; { const k = Math.hypot(pl.x - h.x, pl.z - h.z) || 1; if (k < 0.7 && G.control) { pl.x += (pl.x - h.x) / k * (0.7 - k); pl.z += (pl.z - h.z) / k * (0.7 - k); } }
        dogs.forEach((q, i) => { if (q.sq > 0) { const g = q.k.group, b = g.userData.s ||= g.scale.x; q.sq -= dt; const k = q.sq > 0.45 ? 0.05 : q.sq > 0 ? 1 + Math.cos((0.45 - q.sq) * 22) * -q.sq * 2 : 1, w = q.sq > 0.45 ? 1.45 : 1; g.scale.set(b * w, b * Math.max(0.05, k), b * w); if (q.sq <= 0) q.back = 1; arr.set([h.x, 0.95, h.z, q.x, 0.08, q.z], i * 6); return; }
          q.t += dt; const sniff = Math.sin(q.t * 0.9 + i) > 0.55; q.a += q.w * dt * (sniff ? 0.15 : 1); const r = q.r + Math.sin(q.t * 1.3) * 0.3, ease = q.back > 0 ? Math.min(1, dt * 3.5) : 1; paw.x = h.x + Math.cos(q.a) * r * (1 - tight * 0.4); paw.z = h.z + Math.sin(q.a) * r * (1 - tight * 0.4); const { x: tx, z: tz } = this.crowd.off(paw, 0.62); q.back = Math.max(0, (q.back || 0) - dt * 0.6); const x = lerp(q.x, tx, ease), z = lerp(q.z, tz, ease); const g = q.k.group; if (Math.hypot(x - q.x, z - q.z) > 0.002) { const ta = face(x - q.x, z - q.z); let da = (ta - g.rotation.y) % 6.283; if (da > 3.14) da -= 6.283; if (da < -3.14) da += 6.283; g.rotation.y += da * Math.min(1, dt * 7); } g.position.set(x, 0, z); g.rotation.x = sniff ? 0.18 : 0; q.x = x; q.z = z; q.k.update(dt, sniff ? 0.2 : 1); if (G.control && !G.grace && pl.y < 0.45 && Math.hypot(pl.x - x, pl.z - z) < 0.5) { q.sq = 3; G.squashDog({ x, z }); } arr.set([h.x, 0.95, h.z, x, 0.42 * g.scale.x, z], i * 6); });
        lg.attributes.position.needsUpdate = true; return false;
      } }; return e;
  }
  strollers(path, s, dir, side) {
    const A = makePerson({ fem: true, skin: pick(['#f1c9a5', '#e2a878', '#b9805a']), hair: pick(['bun', 'pony', 'bob']), hairColor: pick(['#8a5a34', '#e6c77f', '#2b211e', '#a8502e']), topColor: pick(['#f4f1ea', '#e7b7a0', '#a9c3b0', '#27466b']), bottom: 'wide', bottomColor: pick(['#cbbf9f', '#5f6f86', '#f4f1ea']), glasses: '#26211f', shoeColor: '#f4f4f0' }), Bp = makePerson({ skin: pick(['#e8b48c', '#dca47a', '#8a5a40']), hair: pick(['swoop', 'fade', 'short']), hairColor: '#4a3228', topColor: pick(['#a9c3d6', '#f4f1ea', '#c2453b', '#4f7f42']), bottom: 'shorts', bottomColor: pick(['#2f3e55', '#cbbf9f', '#6b5a4a']), shoeColor: '#f4f4f0', beard: pick(['#4a3228', '#4a3228', undefined]) });
    // Five kids across. They drop into single file for the regulars, but not for you
    A.pose('push', 1); Bp.pose('push', 1); const g = new THREE.Group(), U = [{ st: makeStroller(3, pick(['#c8664a', '#6b5a8e', '#3f7f9a'])), p: A, x: -0.62, z: 0.75, hw: 0.9 }, { st: makeStroller(2, pick(['#4f8a8b', '#c9973f', '#5a6b4a'])), p: Bp, x: 0.92, z: 0.95, hw: 0.62 }]; for (const u of U) { u.x0 = u.x; u.z0 = u.z; g.add(u.st.group, u.p.group); } this.scene.add(g); let file = 0;
    const over = (lx, lz) => U.some((u) => Math.abs(lx - u.x) < u.hw && lz > u.z - 0.72 && lz < u.z + 0.6), e = { kind: 'stroller', s, dir, side, mid: 11.6, half: 1.55, file: 0, v: 1.35, alertText: pick(['TRIPLE-WIDE! FIVE KIDS! NO BRAKES!', 'FAMILY OF SEVEN HAS THE RIGHT OF WAY!']), objs: [g], root: g, ro: { g, flat: 1.4, over, kind: 'stroller' }, update: (dt, pl) => {
      const f = !(this.player.ride === e.ro) && (this.starBy(e, side) || this.crowd.stuck(e)) ? 1 : 0; file += clamp(f - file, -dt * 0.7, dt * 0.7); const k = (e.file = file * file * (3 - 2 * file)); e.half = lerp(1.55, 0.92, k); e.mid = lerp(11.6, 10.15, k); const go = this.crowd.facing(e) && this.player.ride !== e.ro ? 0 : 1.35; e.v = lerp(e.v, go, Math.min(1, dt * (go ? 3 : 7))); e.s += dir * e.v * dt; const h = this.heading(path, e.s, side * e.mid, dir); g.position.set(h.x, 0, h.z); g.rotation.y = h.a;
      for (const u of U) { u.x = lerp(u.x0, 0, k); u.z = u.z0 - (u === U[1] ? k * 2.75 : 0); u.st.group.position.set(u.x, 0, u.z); u.p.group.position.set(u.x, 0, u.z - 1.13); u.p.update(dt, e.v < 0.1 ? 0 : e.v); u.p.nudge('head', 0, Math.sin(e.s * 0.7 + u.x0) * 0.22); u.st.update(dt, e.v); }
      const dx = pl.x - h.x, dz = pl.z - h.z, c = Math.cos(h.a), n = Math.sin(h.a), lx = dx * c - dz * n, lz = dx * n + dz * c; return pl.y < 0.82 && U.some((u) => Math.abs(lx - u.x) < u.hw + 0.06 && lz > u.z - 1.45 && lz < u.z + 0.65); } }; return e;
  }
  // Is one of the regulars about to need some room?
  starBy(e, side) { return this.about.some((k) => { const W = this.guests[k].walk; return W.side * side > 0 && Math.abs(W.s - e.s) < 9.5; }); }
  rogueCar(path, s, dir, side) {
    const t = Math.random() < 0.6 ? 'gwagon' : 'maserati', car = makeCar(t, t === 'gwagon' ? pick(['#1d1f22', '#f3f1ec', '#b8c4a8']) : '#8e2430', { s: t === 'gwagon' ? 1.15 : 1 }); this.scene.add(car.group); const dr = makePerson({ fem: true, hair: 'long', hairColor: '#e6c77f', glasses: '#26211f' });
    const lane = dir > 0 ? -2 : 2; let d = lane, honk = false; const e = { kind: 'car', s, dir, alertText: t === 'gwagon' ? 'G WAGON ON THE SIDEWALK!' : 'MASERATI, MID-TEXT, INCOMING!', objs: [car.group], root: car.group, side, ro: { g: car.group, car, kind: 'car' }, range: 24,
      update: (dt, pl, ps) => { const ahead = (ps - e.s) * dir, on = ahead < 26 && ahead > -9 && !this.about.some((k) => { const W = this.guests[k].walk; return W.side === side && Math.abs((W.s - e.s) * dir - 5) < 12; }); e.at = Math.abs(d); e.near = on || e.at > 7.6; const sp = on ? 5 : 8; e.s += dir * sp * dt; const pd = d; d = lerp(d, on ? side * 11.2 : Math.sign(lane) * laneD(e.s, 2), Math.min(1, dt * 1.1)); const h = this.heading(path, e.s, d, dir); car.group.position.set(h.x, 0, h.z); car.group.rotation.y = h.a + Math.atan2((d - pd) * dir, sp * dt); car.inner.rotation.z = Math.sin(e.s * 0.9) * 0.03; car.inner.position.y = Math.abs(d) > 8 ? Math.abs(Math.sin(e.s * 1.7)) * 0.07 : 0; car.roll(sp * dt); if (ahead < 15 && ahead > 0 && !honk) { honk = true; sfx.honk(car.group.position); } return this.carHit(car, pl); } }; return e;
  }
  local(g, p) { const dx = p.x - g.position.x, dz = p.z - g.position.z, c = Math.cos(g.rotation.y), n = Math.sin(g.rotation.y); return [dx * c - dz * n, dx * n + dz * c]; }
  // Roof height of a rideable thing under a point, or 0 when you're not over it
  roof(o, lx, lz) { if (o.flat) return o.over(lx, lz) ? o.flat : 0; const c = o.car; if (Math.abs(lx) > c.hw + 0.18 || Math.abs(lz) > c.half + 0.15) return 0; const A = c.shell ||= shell(c), i = clamp(Math.round((lx / (1.7 * c.hw) + 0.5) * (GX - 1)), 0, GX - 1), j = clamp(Math.round((lz / (1.9 * c.half) + 0.5) * (GZ - 1)), 0, GZ - 1); return A[i * GZ + j] || 0.9; }
  // What the player is standing on or about to land on. Come down from higher than about half its height and you're aboard.
  under(p, cur) { let b = null; for (const o of this.rides || []) { const [x, z] = this.local(o.g, p), h = Math.abs(x) < 3.5 && Math.abs(z) < (o.car ? o.car.half + 0.2 : 4) ? this.roof(o, x, z) : 0; if (h && (o === cur || p.y > h * 0.55) && (!b || h > b.y)) b = { o, y: h }; } return b; }
  carHit(car, pl) { const [x, z] = this.local(car.group, pl); return Math.abs(x) < car.hw + 0.15 && Math.abs(z) < car.half + 0.1 && pl.y < this.roof({ car }, x, z) * 0.55; }

  add(e) { e.warned = false; this.list.push(e); return e; }
  remove(e) { for (const o of e.objs) this.scene.remove(o); const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); }
  clearHazards() { for (const e of [...this.list]) if (e.kind) this.remove(e); }

  // ---------- cameos: walk in from ahead, speak once when close ----------
  cameo(name, path, s, d, dir) {
    this.seen[name] = (this.seen[name] || 0) + 1; const mk = CAMEOS[name](this), g = mk.group; this.scene.add(g); let said = false;
    const e = { cameo: name, s, d, dir, objs: [g], root: g, update: (dt, pl) => { const h = this.heading(path, e.s, d, dir), dist = Math.hypot(pl.x - h.x, pl.z - h.z); const stop = mk.stops && dist < 4.5 && (e.hold = (e.hold || 0) + dt) < 5; if (!stop) e.s += dir * mk.speed * dt; g.position.set(h.x, 0, h.z); g.rotation.y = stop ? lerp(g.rotation.y, h.a, 0.1) : h.a; mk.update(dt, stop ? 0 : mk.speed, pl); if (!said && dist < 11) { said = true; mk.speak(this.player); } if (dist < 0.6 && !mk.big) { pl.x += (pl.x - h.x) * 0.2; pl.z += (pl.z - h.z) * 0.2; } return false; } };
    return this.add(e);
  }
  geneDrive(path, s, dir, onOffer) {
    const car = makeCar('jaguar', '#1d4a33', { s: 1.08 }); const gene = makePerson({ skin: '#e0a57c', hair: 'flowy', hairColor: '#f1eee6', beard: '#f1eee6', topColor: '#6f8fae', bottomColor: '#3a5678', glasses: '#26211f', smile: true, scarf: '#d8cdb8' }); gene.pose('drive', 1); gene.group.position.set(-0.38, 0.42, -0.45); car.inner.add(gene.group); this.scene.add(car.group);
    const lane = dir > 0 ? -2.2 : 2.2; let st = 0, off = false; const e = { cameo: 'gene', s, dir, objs: [car.group], root: car.group, ro: { g: car.group, car, kind: 'car' }, gene, update: (dt, pl, ps) => { const gap = (ps - e.s) * dir; let sp = 9; if (st === 0 && gap < 22) sp = clamp((gap - 1) * 1.1, 1.6, 9); if (st === 0 && gap < 2.2) { st = 1; sp = 0; } if (st === 1) { sp = 0; if (!off) { off = true; sfx.honk(car.group.position); onOffer(e, () => { st = 2; }); } } const h = this.heading(path, e.s, Math.sign(lane) * laneD(e.s, 2.2), dir); e.s += dir * sp * dt; car.group.position.set(h.x, 0, h.z); car.group.rotation.y = h.a; car.roll(sp * dt); gene.update(dt, 0); const t = performance.now() / 1000; gene.bone('head').rotation.y = st === 1 ? 0.9 : Math.sin(t) * 0.1; return false; } }; return this.add(e);
  }

  update(dt, g) {
    const pl = g.player.pos, pr = this.st.road.project(pl.x, pl.z), ps = pr.s; this.player = g; const ride = g.ride, seat = ride && this.local(ride.g, pl), ra = ride?.g.rotation.y, rx = ride?.g.position.x, rz = ride?.g.position.z; this.visits.update(dt, g, pr); const go = (k, T) => { if (T.down) return; const W = this.guests[k].walk, D = g.driving; if (D && Math.abs(D.v) < 2.4 && pr.d * W.side > 6) { const n = (ps - W.s) * W.dir; if (n > -1 && n < D.car.half + 1.7) W.queue = true; } /* somebody's parked on the sidewalk */ T.bend = lerp(T.bend, this.crowd.dodge(W, T.bend, T.lane || 0), Math.min(1, dt * 1.9)); this.bent = T.bend; this.guests[k].update(dt, g, pl); this.bent = 0; }; for (const T of [...this.visits.out]) go(T.k, T);
    // Everyone else gives the regulars room: step to the curb or the wall to pass, and wait politely out of the shot while someone is being petted
    const busy = !!(g.petting || g.sorry), S = this.st.road.length;
    for (const w of this.walkers) {
      if (w.down) continue; const far = w.s - ps; if (far > 95 || far < -65) { w.s = far > 0 ? ps - 60 : ps + rr(70, 94); w.o = w.d; w.a = w.goal = undefined; w.st = w.n = w.eye = w.lv = 0; w.fume = 0; w.rush = false; if (w.act) { w.act = null; w.p.pose(null); } const i = Math.floor(Math.random() * this.spare.length), p = this.spare[i]; w.p.group.visible = false; this.spare[i] = w.p; w.p = p; } /* someone else walks on, not the same face again */
      w.s = clamp(w.s, 6, S - 6); if (w.s <= 7) w.dir = 1; if (w.s >= S - 7) w.dir = -1;
    }
    this.crowd.update(dt, g, ps, pr, busy);
    for (const w of this.walkers) {
      if (w.down) continue; const { h, dist } = this.crowd.settle(w, dt, g, ps); w.p.group.visible = dist < 90 && !(busy && (dist < 4.4 || Math.hypot(h.x - g.camera.position.x, h.z - g.camera.position.z) < 2.6)); w.p.mesh.castShadow = dist < 28;
      if (dist < 0.72 && g.control && pl.y < 1.2) { pl.x += (pl.x - h.x) / (dist || 1) * (0.72 - dist); pl.z += (pl.z - h.z) / (dist || 1) * (0.72 - dist); }
    }
    // Every few minutes somebody walking by has seen Harrison. Not while he's right there
    if (g.control && !ride && (this.hype = (this.hype ?? rr(70, 130)) - dt) < 0 && !this.about.includes('harrison')) { const f = g.travelDir(), w = this.walkers.find((q) => !q.st && !q.rush && q.p.group.visible && q.side * pr.d > 0 && (q.s - ps) * f > 1 && Math.hypot(q.p.pos.x - pl.x, q.p.pos.z - pl.z) < 6); if (w) { const k = w.p.o.fem ? 'f' : 'm', n = (this.hyped = (this.hyped || 0) + 1); bubble(w.p.group, HYPE[k][n % 3 ? 0 : 1], { who: 'A local', voice: `Local ${k}`, y: 2.05, t: 4, wait: true }); this.hype = rr(280, 400); } }
    let hit = null; if (!this.tbone.down) this.tbone.update(dt, g, pl, pr); if (g.control && !g.grace && !ride && this.tbone.hit(pl)) hit = 'tbone'; const CH = this.charlie, CL = CH?.inLane; if (g.control && !g.grace && !ride && CH?.hit(pl)) hit = 'charlie';
    for (const t of this.traffic) {
      const X = t.sk || t.tr; if (X) { if (t.wait > 0) { if (g.control) t.wait -= dt; if (t.wait > 0) { t.car.group.visible = false; t.s = -9999; continue; } t.s = ps - t.dir * 105; const full = this.traffic.some((o) => o !== t && o.dir === t.dir && o.car.group.visible && Math.abs(o.s - t.s) < 12) || (this.charlie?.on && Math.abs(this.charlie.s - t.s) < 50); if (full || t.s < -140 || t.s > this.st.road.length - 4) { t.wait = full ? 0.7 : 5; t.s = -9999; continue; } t.car.group.visible = true; t.v = t.sp; t.tr?.start(); } X.update(dt, g, pl, t.s, ps, t.dir); if (t.tr?.riding?.()) { const [a, b] = t.tr.ends(); if (!t.turn && (t.dir > 0 ? t.s > b : t.s < a)) t.turn = { k: 0 }; } else if (t.turn) { /* nobody aboard: finish the turn first */ } else if ((t.s - ps) * t.dir > 120 || t.s < -145 || t.s > this.st.road.length - 4) { t.way = undefined; t.wait = t.tr ? rr(45, 75) : rr(18, 34); if (t.tr) t.dir = Math.random() < 0.5 ? 1 : -1; continue; } }
      let ahead = 1e9; for (const o of this.traffic) if (o !== t && o.dir === t.dir && o.car.group.visible) { const far = (o.s - t.s) * t.dir; if (far > 0 || (far === 0 && this.traffic.indexOf(o) < this.traffic.indexOf(t))) ahead = Math.min(ahead, Math.max(0, far - (o.car.half + t.car.half - 4.8))); } /* only a car truly in front holds you up, or two side by side would wait for each other forever */ for (const o of this.list) if (o.cameo === 'gene' && o.dir === t.dir) { const k = (o.s - t.s) * t.dir; if (k > 0) ahead = Math.min(ahead, k); }
      const Z = this.tbone; if (Z.on && Z.mode && Z.d * t.dir < -0.9 && Math.abs(Z.d) < 4.4) { const k = (Z.s - t.s) * t.dir; if (k > 0) ahead = Math.min(ahead, k); } if (CL && CL.d * t.dir < -0.6) { const k = (CL.s - t.s) * t.dir; if (k > 0) ahead = Math.min(ahead, k); } // stopped in the lane to chat
      for (const C of [...(this.cabbie || []), ...this.stops]) if (C.dir === t.dir && !C.off && C.not !== t && (!C.only || C.only === t)) { const k = (C.s - t.s) * t.dir; if (k > -2) ahead = Math.min(ahead, Math.max(0, k)); }
      { const D = g.driving; if (D && D.car !== t.car) { const G = t.car.group, [x, z] = this.local(G, D), c = Math.abs(Math.cos(D.a - G.rotation.y)), n = Math.sqrt(1 - c * c); if (z > 0 && z < 13 && Math.abs(x) < t.car.hw + D.car.hw * c + D.car.half * n + 0.15) ahead = Math.min(ahead, Math.max(0, z - (D.car.hw * n + D.car.half * c + t.car.half - 4.8))); } } // you, wherever you've got to
      const B = this.block; if (B) { const k = ((t.dir > 0 ? B.a : B.b) - t.s) * t.dir; if (k > -4) ahead = Math.min(ahead, Math.max(0, k)); }
      const spun = t.turn && this.turn(t, dt); if (t.turn) ahead = 0; t.v = lerp(t.v, ahead < 12 ? clamp(ahead - 7, 0, t.sp) : t.sp, dt * 3); t.s += t.dir * t.v * dt; const lo = ps < 180 ? -150 : ps - 130; if (t.guest) { /* on the way to the valet */ } else if (t.s > ps + 170 || t.s > this.st.road.length - 3) { this.spot(t, () => (ps < 180 ? -148 + Math.random() * 40 : ps - 80 - Math.random() * 40)); t.way = undefined; if (!X) this.swap(t); } else if (t.s < lo) { this.spot(t, () => ps + 110 + Math.random() * 50); t.way = undefined; if (!X) this.swap(t); }
      if (B && t.s > B.a - 4 && t.s < B.b + 4) { t.s = t.dir > 0 ? B.a - 9 : B.b + 9; for (let n = 0; n < 8 && this.traffic.some((o) => o !== t && o.dir === t.dir && Math.abs(o.s - t.s) < 8); n++) t.s -= t.dir * 9; t.v = 0; }
      t.way ??= Math.floor(Math.random() * 3); const q = spun || this.lane(t.s, t.dir, t.way); t.car.group.position.set(q.x, 0, q.z); t.car.group.rotation.y = q.a; t.car.roll(t.v * dt); t.tr?.after?.(dt); if (t.car.who) { t.car.who.update(dt, 0); t.car.who.nudge('head', 0, Math.sin(t.s * 0.13) * 0.4); } t.ro ||= { g: t.car.group, car: t.car, kind: 'car' }; if (g.control && !g.grace && ride !== t.ro && this.carHit(t.car, pl)) hit = t.tr ? 'trolley' : 'car';
    }
    if (this.enabled && g.control && Math.abs(pr.d) < 20) { this.hazT -= dt; if (this.hazT < 0) { this.hazT = this.hazGap || rr(11, 15); const side = pr.d >= 0 ? 1 : -1, dir = -g.travelDir(ps), at = ps - dir * 36; if (at > 50 && at < this.st.road.length - 6) { let k = this.hazI++ % 3; if (k === 1 && this.block && ps > this.block.a - 70 && ps < this.block.b + 70) k = 2; this.add(k === 0 ? this.dogMom(this.st.road, at, side * 11, dir) : k === 1 ? this.rogueCar(this.st.road, ps - dir * 58, dir, side) : this.strollers(this.st.road, at, dir, side)); } } }
    for (const e of [...this.list]) {
      if (e.down) continue;
      const h = e.update(dt, pl, ps); const p = e.root.position, dist = Math.hypot(p.x - pl.x, p.z - pl.z);
      if (e.alertText && !e.warned && dist < (e.range || 17)) { e.warned = true; ui.alert(e.alertText); if (e.kind === 'dogs') sfx.bark(p); else sfx.alarm(); }
      if (h && g.control && !g.grace && ride !== e.ro) hit = e.kind; if (dist < 9) e.seen = true; if ((e.seen && dist > 48) || dist > 130 || (e.kind && (e.s < 3 || e.s > this.st.road.length - 3))) this.remove(e);
    }
    // Carry the rider along, unless the ride was whisked away
    if (ride) { const o = ride.g, mx = o.position.x - rx, mz = o.position.z - rz; if (!o.parent || !o.visible || Math.hypot(mx, mz) > 2.5) g.ride = null; else if (g.control) { const c = Math.cos(o.rotation.y), n = Math.sin(o.rotation.y); pl.x = o.position.x + seat[0] * c + seat[1] * n; pl.z = o.position.z - seat[0] * n + seat[1] * c; let da = (o.rotation.y - ra) % 6.283; if (da > 3.142) da -= 6.283; if (da < -3.142) da += 6.283; g.player.group.rotation.y += da; g.camYaw += da; if (g.head !== undefined) g.head += da; g.drift = [mx / dt, mz / dt]; } }
    this.rides = [...this.traffic.filter((t) => t.ro && t.car.group.visible).map((t) => t.ro), ...this.list.filter((e) => e.ro).map((e) => e.ro)];
    if (hit && g.control) g.flatten(hit);
  }
}

const duo = (ps, gap = 0.75, z = []) => { const g = new THREE.Group(); ps.forEach((p, i) => { p.group.position.set((i - (ps.length - 1) / 2) * gap, 0, z[i] || 0); g.add(p.group); }); return g; };
const CAMEOS = {
  terry() { const p = makePerson({ skin: '#eab48e', hair: 'swoop', hairColor: '#d9d5cc', topColor: '#bcd2ea', under: '#ffffff', cuff: '#ffffff', bottomColor: '#e9e1cf', belt: '#7a4526', shoeColor: '#7a4526', cane: true, h: 1.03 }); return { group: p.group, speed: 0.9, stops: true, update(dt, s) { p.update(dt, s); }, speak(g) { bubble(p.group, `Hello ${g.fem ? 'miss' : 'son'}, come on in and see my fine collection of leather goods.`, { who: 'Terry Pillow', t: 6 }); } }; },
  rob() { const blk = { topColor: '#17171a', bottomColor: '#17171a', shoeColor: '#111', glasses: '#0c0c0e' }; const r = makePerson({ ...blk, skin: '#dca47a', hair: 'swoop', hairColor: '#3a2820', smile: true, h: 1.02, w: 0.97 }); const G = [0, 1, 2].map((i) => makePerson({ ...blk, skin: ['#8a5a40', '#e8b48c', '#b9805a'][i], hair: ['bald', 'fade', 'fade'][i], h: 1.16, w: 1.35, angry: true, tie: '#111', under: '#fff' })); const all = [G[0], r, G[1], G[2]]; const g = duo(all.slice(0, 3), 0.95, [0.5, 0, 0.5]); G[2].group.position.set(0, 0, -1.2); g.add(G[2].group); return { group: g, speed: 1.5, update(dt, s, pl) { all.forEach((p) => p.update(dt, s)); const h = r.bone('head'); h.rotation.y = lerp(h.rotation.y, 0.7, 0.2); }, speak() { bubble(r.group, 'This is, <i>literally</i>, the best sidewalk I have ever walked on.', { who: 'Rob Lowe', t: 6 }); } }; },
  ellen() { const e = makePerson({ fem: true, skin: '#f1c9a5', hair: 'swoop', hairColor: '#ead9a0', topColor: '#27466b', under: '#ffffff', bottomColor: '#e9e1cf', shoeColor: '#f4f4f0', eye: '#4a86b8' }), p = makePerson({ fem: true, skin: '#f4cfae', hair: 'long', hairColor: '#ecd592', topColor: '#f4f1ea', bottom: 'dress', bottomColor: '#f4f1ea', shoeColor: '#c9a86c', h: 1.02 }); e.pose('handL'); p.pose('handR'); const g = duo([e, p], 0.72); return { group: g, speed: 1.05, stops: true, update(dt, s) { e.update(dt, s); p.update(dt, s); e.bone('head').rotation.y = -0.6; }, speak() { bubble(e.group, 'Hmm, this house would be a nice addition to my collection.', { think: true, voice: 'Ellen', t: 6.5 }); } }; },
};
