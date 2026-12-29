// Everything on the move out on the coast: cars along Cabrillo and the beach roads, bikes both ways on the bike path, joggers, and a river of traffic on the 101.
// They go along real streets (routes.js), on the right, stop for you, for each other and for the train, and are only ever drawn near you.
import * as THREE from 'three';
import { box, cyl, xf, merge, paint, angDiff, clamp, lerp, loft } from './geo.js';
import { makeCar } from './cars.js';
import { makePerson, randomLocal } from './people.js';
import { BIKES, helmet, makeBicycle, sitOn } from './ebike.js';
import { Line, route } from './routes.js';
import { groundY, inTown } from './coast.js';
import { bubble } from './ui.js';
import { sfx } from './audio.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)], rr = (a, b) => a + Math.random() * (b - a), ease = (dt, r) => 1 - Math.exp(-dt * r);
const there = (a, b, k, o) => { const p = route(a, b, k, o), q = route(b, a, k, o); return p && q ? new Line([...p, ...q], true) : null; }; // out and back again
const CARS = [['x5m', '#f4f4f2'], ['gwagon', '#1d1f23'], ['range', '#2c4a3a'], ['audi', '#8d949c'], ['benz', '#e9e6de'], ['targa', '#c9b48a'], ['m4', '#3f6fae'], ['pagoda', '#b9d3cf'], ['jaguar', '#1d4a33'], ['cybertruck', '#b9bdc0'], ['corvette', '#d2202a'], ['maserati', '#1f2a44']];
const HI = ['Good morning!', 'On your left!', 'Beautiful day!', 'Is that the ocean? Every day, I can’t believe it!', 'Tell me this isn’t paradise!'];

export function createCruise(g, mobile) {
  const { scene } = g, S = { cars: [], bikes: [], gates: [] }; let ready = false, t = 0, lines = null, paths = null, fast = null, hello = 9;

  // ---------- Where they go ----------
  const side = (L, d) => { if (L) L.off = d; return L; }; // bikes keep to the edge where there's no path for them
  const plan = () => {
    lines = [there([-1090, -118], [-4403, 1000], 'ac'), there([-616, 423], [80, 210], 'ac'), there([-1369, 21], [-1067, 320], 'ac'), there([383, -48], [1423, 250], 'acs'), there([-2890, 530], [-3310, 40], 'ac'), there([-1080, -140], [40, -520], 'acs')].filter(Boolean);
    paths = [there([-1444, 43], [-4400, 1064], 'b'), there([-1067, 320], [-616, 423], 'b'), side(there([-616, 423], [80, 210], 'c'), 1.5), side(there([863, -38], [1423, 250], 'cs'), 1.3)].filter(Boolean); fast ||= freeway();
  };

  // ---------- Making them ----------
  const N = mobile ? 6 : 9, M = mobile ? 7 : 12;
  function build() {
    ready = true; plan();
    for (let i = 0; i < N; i++) { const [k, c] = CARS[i % CARS.length], car = makeCar(k, c), who = driver(); if (car.open) { car.inner.add(who.group); who.group.position.set(0.38, 0.05, -0.2); } car.group.visible = false; scene.add(car.group); S.cars.push({ car, L: null, s: 0, v: 0, sp: rr(9.5, 12.5), stuck: 0, who: car.open ? who : null, ro: { g: car.group, car, kind: 'car' } }); }
    const kinds = ['cruiser', 'racer', 'cargo', 'step', 'fat', 'racer', 'jog', 'cruiser', 'step', 'fat', 'jog', 'cruiser'];
    for (let i = 0; i < M; i++) {
      const k = kinds[i], root = new THREE.Group(); root.visible = false; scene.add(root); const lift = new THREE.Group(); root.add(lift); const b = { root, L: null, s: 0, v: 0, d: rr(-0.12, 0.12), talk: 0, stuck: 0, lean: 0, a: 0 };
      if (k === 'jog') { const p = makePerson({ ...pick([{ fem: true, hair: 'pony', hairColor: '#7a4f30', topColor: '#e8697a', sleeves: 'none' }, { hair: 'short', hairColor: '#8d8d88', topColor: '#6fa8c8', sleeves: 'short' }]), skin: pick(['#e0a57c', '#b57a52', '#f0c39c']), bottom: 'shorts', bottomColor: '#24262c', shoeColor: '#f4f4f0' }); lift.add(p.group); root.userData.own = { set: (v) => { b.down = v; } }; Object.assign(b, { p, sp: rr(2.9, 3.5), half: 0.4, jog: true }); }
      else {
        const spec = BIKES[k], bike = makeBicycle(k, pick(spec.colors), { flowers: i % 2 === 0, bread: i % 3 === 0, board: (k === 'cruiser' && i > 6) || (k === 'fat' && i < 6) ? pick(['#f4f1ea', '#a9cbe0', '#e8d27a']) : null }), p = k === 'racer' ? makePerson({ skin: pick(['#e0a57c', '#c98d62']), hair: 'short', hairColor: '#9a958c', topColor: pick(['#d2202a', '#2b5fd0', '#e8d23a']), sleeves: 'short', bottom: 'shorts', bottomColor: '#17181b', shoeColor: '#f4f4f0', shades: null, glasses: '#1b1c1f', w: 0.92 }) : k === 'fat' ? makePerson({ skin: pick(['#e8b48c', '#d69a6c']), hair: pick(['tousle', 'swoop', 'curtain']), hairColor: pick(['#d9b46c', '#7a5434']), h: 0.9, topColor: pick(['#f4f1ea', '#2f3e55', '#8fb58a']), sleeves: 'short', bottom: 'shorts', bottomColor: pick(['#c9b48c', '#3d5a78']), shoeColor: '#f4f4f0' }) : randomLocal();
        lift.add(bike.group, p.group); root.userData.hop = lift; /* hit one with a car and they bunny-hop it */ bike.stand.visible = false; const sit = sitOn(p, bike); if (k === 'racer' || (k === 'cargo') || (k === 'step' && i % 2)) p.setCap(helmet(pick(['#f4f4f0', '#d2202a', '#2b5fd0', '#1d1e22'])));
        if (k === 'cargo') { b.kids = [0, 1].map((n) => { const q = makePerson({ kid: true, h: 0.62 - n * 0.06, skin: p.o.skin, hair: n ? 'pony' : 'short', hairColor: p.o.hairColor, topColor: ['#e8d27a', '#e8697a'][n], sleeves: 'short', bottom: 'shorts', bottomColor: '#4a5568', shoeColor: '#f4f4f0' }); q.pose('sit', 1); q.group.position.set(0, 0.73 - 0.388 * q.o.h, -0.62 - n * 0.4); q.setCap(helmet(['#e8b23c', '#f0a9a0'][n])); lift.add(q.group); return q; }); }
        Object.assign(b, { p, bike, sit, sp: { racer: 9.2, fat: 7.4, cargo: 5.2, step: 5.6, cruiser: 4.3 }[k] * rr(0.93, 1.07), half: 1 });
      }
      S.bikes.push(b);
    }
    standIns(); for (const b of S.bikes) b.root.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !b.jog) o.castShadow = o.castShadow && !mobile; });
  }
  // From far off, a plain car the same colour does just as well
  let plain = null; const KIND = { x5m: 1, gwagon: 1, range: 1, cybertruck: 2 };
  function standIns() { if (!fast) return; const C = new THREE.Color(); plain = [0, 1, 2].map((k) => { const m = new THREE.InstancedMesh(fast.shapes[k], fast.mat, S.cars.length); m.frustumCulled = false; m.receiveShadow = true; S.cars.forEach((c, i) => { m.setColorAt(i, C.set(c.car.color)); m.setMatrixAt(i, hide); }); scene.add(m); return m; }); }
  function stand(m, i, far) { if (!plain) return; const k = KIND[m.car.type] || 0; if (far) { EU.set(-Math.atan(m.up || 0), m.a, 0); plain[k].setMatrixAt(i, M4.compose(V.set(m.x, m.y, m.z), Q.setFromEuler(EU), ONE)); } else if (m.far !== false) plain[k].setMatrixAt(i, hide); m.far = far; plain[k].instanceMatrix.needsUpdate = true; }
  const driver = () => { const p = randomLocal(); p.pose('drive', 1); return p; };

  // ---------- Putting them near you ----------
  // Somewhere along the closest routes, out past where you'd notice them turning up
  function spots(list, x, z, R) { const out = []; for (const L of list) for (let i = 0; i < L.P.length - 1; i++) { const [ax, az] = L.P[i], d = Math.hypot(ax - x, az - z); if (d < R * 1.15 && d > R * 0.72) out.push([L, L.S[i] + Math.random() * (L.S[i + 1] - L.S[i])]); } return out; }
  const o1 = {}, o2 = {};
  function place(m, list, all, p, R, first) {
    let c = spots(list, p.x, p.z, R); if (first) { const w = []; for (const L of list) for (let i = 0; i < L.P.length - 1; i++) { const d = Math.hypot(L.P[i][0] - p.x, L.P[i][1] - p.z); if (d < R && d > 24) w.push([L, L.S[i]]); } c = c.concat(w); } if (!c.length) return false;
    for (let n = 0; n < 6; n++) { const [L, s] = pick(c), q = L.at(s, 0, 2.5, o1); if (inTown(q.x, q.z) || all.some((k) => k !== m && k.L && Math.hypot(k.x - q.x, k.z - q.z) < (m.car ? 16 : 5))) continue; const f = scene.fog.far; if (!first && Math.hypot(q.x - p.x, q.z - p.z) < Math.min(R * 0.72, f)) continue; m.L = L; m.s = s; m.v = m.sp; m.x = q.x; m.z = q.z; m.y = q.y; m.a = Math.atan2(q.tx, q.tz); m.stuck = 0; return true; } return false;
  }

  // Who's in the way, straight ahead of this one? How many metres clear
  function clear(m, half, hw, look, p, D) {
    const s = Math.sin(m.a), c = Math.cos(m.a); let gap = look, line = -1, clearOf = 0; if (m.car) for (const G of S.gates) { const dx = G.x - m.x, dz = G.z - m.z, f = dx * s + dz * c; if (f > G.r + half - 0.6 && f < G.r + half + 14 && Math.abs(dx * c - dz * s) < 6) { line = Math.max(0, f - G.r - half); clearOf = f + G.r + half; gap = Math.max(look, clearOf); } } const see = (x, z, r, y) => { const dx = x - m.x, dz = z - m.z, f = dx * s + dz * c, w = Math.abs(dx * c - dz * s); if (f > 0 && f - half - r < gap && w < hw + r && Math.abs((y ?? m.y) - m.y) < 2.5) gap = Math.max(0, f - half - r); };
    if (m.free > 0) return gap; if (!g.world && !D && g.outside) see(p.x, p.z, 0.4, p.y); if (D) { const e = D.car.half; for (const k of [-0.7, 0, 0.7]) see(D.x + Math.sin(D.a) * e * k, D.z + Math.cos(D.a) * e * k, D.car.hw + 0.1, D.ground); }
    for (const q of S.cars) if (q !== m && q.L && !(m.L === q.L && Math.cos(q.a - m.a) < -0.5)) for (const k of [-0.6, 0, 0.6]) see(q.x + Math.sin(q.a) * q.car.half * k, q.z + Math.cos(q.a) * q.car.half * k, q.car.hw * 0.9, q.y); if (m.car) for (const q of S.bikes) if (q.L) see(q.x, q.z, 0.4, q.y);
    for (const G of S.gates) if (G.shut) { const dx = G.x - m.x, dz = G.z - m.z, f = dx * s + dz * c, w = Math.abs(dx * c - dz * s); if (w < 9 && f > G.r - 1 && f - G.r - half < gap) gap = Math.max(0, f - G.r - half); }
    if (line >= 0 && gap < clearOf) gap = Math.min(gap, line); return Math.min(gap, look); // no waiting on the tracks: hang back till there's room on the other side
  }
  function go(m, half, hw, dt, p, D) {
    const n = m.L.at(m.s + 5, 0, 2.5, o2), turn = Math.abs(angDiff(m.a, Math.atan2(n.tx, n.tz))), look = 5 + m.v * m.v / 9 + m.v * 0.4, gap = clear(m, half, hw, look, p, D), top = Math.min(m.sp, m.car ? 3.6 + 9 * Math.max(0, 1 - turn * 1.3) : 99), want = gap < look - 0.01 ? Math.min(top, Math.max(0, (gap - (m.car ? 1.6 : 0.7)) * 1.3)) : top;
    m.v += clamp(want - m.v, -(m.car ? 11 : 6) * dt, 3.2 * dt); if (m.v < 0.05 && want < 0.1) m.v = 0; m.free = Math.max(0, (m.free || 0) - dt); m.stuck = m.v < 0.3 ? m.stuck + dt : 0; if (m.stuck > 14 && Math.hypot(m.x - p.x, m.z - p.z) > 9 && !S.gates.some((G) => G.shut && Math.hypot(G.x - m.x, G.z - m.z) < 80)) { m.free = 3; m.stuck = 0; }
    m.s = (m.s + m.v * dt) % m.L.L; const e = m.L.at(m.s, (m.d || 0) + (m.L.off || 0), m.car ? 3 : 1.4, o1); m.x = e.x; m.z = e.z; m.y = groundY(e.x, e.z, e.y + 0.4); const a = Math.atan2(e.tx, e.tz), da = angDiff(m.a, a); m.a += da * ease(dt, 9); m.up = lerp(m.up ?? e.up, e.up, ease(dt, 6)); return da;
  }

  // ---------- The freeway ----------
  function freeway() {
    const W = route([1890, 40], [-4740, 645], 'f', { lane: false }), E = route([-4742, 672], [1900, 60], 'f', { lane: false }); if (!W || !E) return null;
    const glass = '#33404a', dark = '#1c1d21', wheels = (x, r, w) => x.flatMap((z) => [1, -1].map((s) => xf(cyl(r, r, 0.24, 8, dark, 0), s * w, r, z, 0, 0, Math.PI / 2))), lamps = (z, w, y) => [1, -1].flatMap((s) => [xf(box(0.34, 0.14, 0.05, '#fff3cf', 0), s * w, y, z), xf(box(0.34, 0.14, 0.05, '#ff3b2e', 0), s * w, y + 0.08, -z)]);
    const body = (P) => xf(loft(P.map(([y, x, z, oz]) => ({ y, x, z, oz: oz || 0 })), '#ffffff', [[-0.9, 1], [0.9, 1], [1, 0.9], [1, -0.9], [0.9, -1], [-0.9, -1], [-1, -0.9], [-1, 0.9]], 0.02));
    const shapes = [
      [[body([[0.3, 0.88, 2.25], [0.75, 0.93, 2.3], [0.92, 0.88, 2.2]])], [xf(body([[0.9, 0.8, 1.25, -0.25], [1.42, 0.62, 0.72, -0.3]]), 0, 0, 0)], [...wheels([1.4, -1.4], 0.34, 0.84), ...lamps(2.28, 0.6, 0.66)]],
      [[body([[0.36, 0.92, 2.3], [0.9, 0.97, 2.35], [1.1, 0.93, 2.25]])], [body([[1.08, 0.88, 1.7, -0.45], [1.75, 0.76, 1.4, -0.5]])], [...wheels([1.45, -1.45], 0.4, 0.86), ...lamps(2.32, 0.64, 0.8)]],
      [[xf(box(1.96, 0.62, 5.3, '#ffffff', 0.02), 0, 0.74, 0), xf(box(1.8, 0.62, 1.7, '#ffffff', 0.02), 0, 1.3, 0.5)], [xf(box(1.84, 0.42, 1.4, glass, 0), 0, 1.36, 0.5), xf(box(1.5, 0.36, 1.74, glass, 0), 0, 1.36, 0.5), xf(box(1.66, 0.05, 2.1, dark, 0), 0, 1.06, -1.5)], [...wheels([1.7, -1.7], 0.42, 0.88), ...lamps(2.66, 0.68, 0.8)]],
      [[xf(box(2.5, 2.7, 9.6, '#ffffff', 0.02), 0, 2.45, -1.6)], [xf(box(2.3, 1.7, 2, '#c8483a', 0.03), 0, 1.5, 4.6), xf(box(2.1, 0.7, 0.06, glass, 0), 0, 1.95, 5.62), xf(box(2.34, 0.6, 0.9, glass, 0), 0, 1.95, 4.9), xf(box(1, 0.5, 11, dark, 0), 0, 0.8, 0)], [...wheels([4.4, 0.6, -4.2, -5.3], 0.5, 1.05), ...lamps(5.62, 0.8, 0.95)]],
    ].map(([a, b, c], i) => { if (i < 2) b = b.map((q) => paint(q, glass, 0.03)); const m = merge([...a, ...b, ...c].map((q) => q)); const C = m.attributes.color.array; m.userData.tint = C; return m; });
    // Only the white paint takes each car's colour, so the glass, tyres and lamps stay as they are
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\n vColor.xyz = mix(color.xyz, color.xyz * instanceColor.xyz, step(0.78, min(color.x, min(color.y, color.z))));\n#endif'); };
    const R = mobile ? 620 : 1050, per = mobile ? 40 : 30, cars = [], n = [0, 0, 0, 0], PAINT = ['#f4f4f2', '#e8e8e6', '#c9ced2', '#8f959c', '#3a3d44', '#24262b', '#9e2b2b', '#2f4a72', '#4a6a5a', '#c9b48a', '#b5563a'];
    for (const [i, P] of [W, E].entries()) { const L = new Line(P); for (const d of [-1.85, 1.85]) for (let s = 0; s < R * 2; s += per * rr(0.65, 1.5)) { const q = Math.random(), k = q < 0.42 ? 0 : q < 0.76 ? 1 : q < 0.93 ? 2 : 3; if (k === 3 && d < 0) continue; cars.push({ L, i, d, s, k, n: n[k]++, v: (d < 0 ? 27 : 23) * rr(0.96, 1.04), c: k === 3 ? '#f1efe8' : pick(PAINT), half: [2.3, 2.35, 2.66, 6][k], hw: [0.93, 0.97, 0.98, 1.25][k], x: 0, z: 1e6, y: 0, a: 0 }); } }
    const meshes = shapes.map((s, k) => { const m = new THREE.InstancedMesh(s, mat, Math.max(1, n[k])); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.count = n[k]; scene.add(m); return m; }), C = new THREE.Color(); for (const c of cars) meshes[c.k].setColorAt(c.n, C.set(c.c));
    const lanes = [0, 1].flatMap((i) => [-1.85, 1.85].map((d) => cars.filter((c) => c.i === i && c.d === d).sort((a, b) => a.s - b.s))), F = { cars, meshes, R, shapes, mat, at: [0, 0], on: false, lanes, L: [cars.find((c) => c.i === 0).L, cars.find((c) => c.i === 1).L] }; return F;
  }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), hide = new THREE.Matrix4().makeScale(0, 0, 0);
  function flow(dt, p, D, by) { // the town can't see down into the 101 except from the bridges
    const F = fast; if (!F) return; if (!by) { if (F.on) for (const m of F.meshes) m.visible = false; F.on = false; return; } const near = F.L.map((L) => L.near(p.x, p.z)), on = Math.min(near[0].d, near[1].d) < Math.min(F.R, scene.fog.far); for (const m of F.meshes) m.visible = on; F.on = on; if (!on) return; const me = D ? { x: D.x, z: D.z, y: D.ground, h: D.car.half, w: D.car.hw } : g.outside && !g.world ? { x: p.x, z: p.z, y: p.y, h: 0.4, w: 0.35 } : null;
    for (const lane of F.lanes) for (let i = 0; i < lane.length; i++) {
      const c = lane[i], mid = near[c.i].s, w = F.R * 2; let ahead = 1e9; const nx = lane[(i + 1) % lane.length]; { let d = (nx.s - c.s) % w; if (d <= 0) d += w; ahead = d - c.half - nx.half; }
      if (me && Math.hypot(c.x - me.x, c.z - me.z) < 90 && Math.abs(me.y - c.y) < 3) { const s = Math.sin(c.a), q = Math.cos(c.a), dx = me.x - c.x, dz = me.z - c.z, f = dx * s + dz * q, l = Math.abs(dx * q - dz * s); if (f > 0 && l < c.hw + me.w + 0.35) ahead = Math.min(ahead, f - c.half - me.h); if (l < 5 && f > -3 && f < 26 && !(c.honk > t)) { if (l < 2.4) { c.honk = t + 6; sfx.honk({ x: c.x, y: c.y, z: c.z }); } } }
      const want = clamp((ahead - 6) * 0.75, 0, c.v); c.u = (c.u ?? c.v) + clamp(want - (c.u ?? c.v), -17 * dt, 5 * dt); c.s += c.u * dt; let s = c.s - mid; s = ((s + F.R) % w + w) % w - F.R; c.s = mid + s; const e = c.s < 0 || c.s > c.L.L ? null : c.L.at(c.s, c.d, 4, o1);
      if (!e) { c.x = 0; c.z = 1e6; F.meshes[c.k].setMatrixAt(c.n, hide); continue; } c.x = e.x; c.z = e.z; c.y = e.y + 0.03; c.a = Math.atan2(e.tx, e.tz); EU.set(-Math.atan(e.up), c.a, 0); M4.compose(V.set(c.x, c.y, c.z), Q.setFromEuler(EU), ONE); F.meshes[c.k].setMatrixAt(c.n, M4);
    }
    for (const m of F.meshes) m.instanceMatrix.needsUpdate = true;
  }

  // ---------- Each frame ----------
  const local = (m, p) => { const s = Math.sin(m.a), c = Math.cos(m.a), dx = p.x - m.x, dz = p.z - m.z; return [dx * c - dz * s, dx * s + dz * c]; };
  function update(dt) {
    const p = g.player?.pos; if (!p || g.world) { hideAll(); return; } t += dt; const D = g.driving; const by = g.away > 0 || p.x < -820 || (p.x > 24 && p.z < 190); if (!ready) { if (g.away > 0 || p.x < -820) build(); else { if (by) fast ||= freeway(); flow(dt, p, D, by); return; } }
    flow(dt, p, D, by); if (plain) for (const m of plain) m.visible = true; const eye = g.camera.position, R = Math.min(mobile ? 150 : 210, scene.fog.far * 0.9), first = !S.live && !S.was; let any = false; S.live = true;
    S.cars.forEach((m, i) => {
      if (!m.L || Math.hypot(m.x - p.x, m.z - p.z) > R * 1.3) { m.L = null; m.car.group.visible = false; stand(m, i, false); if (!place(m, lines, S.cars, p, R, first)) return; } any = true;
      go(m, m.car.half, m.car.hw, dt, p, D); if (inTown(m.x, m.z)) { m.L = null; m.car.group.visible = false; stand(m, i, false); return; } const G = m.car.group, dist = Math.hypot(m.x - eye.x, m.z - eye.z), far = plain && dist > (m.far ? 58 : 64); stand(m, i, far); G.visible = !far; G.position.set(m.x, m.y, m.z); G.rotation.set(-Math.atan(m.up), m.a, 0, 'YXZ'); m.car.roll(m.v * dt); if (m.who && !far) m.who.update(dt, 0);
      const [x, z] = local(m, p); if (g.control && !D && !g.grace && m.v > 1.6 && Math.abs(p.y - m.y) < 1.1 && Math.abs(x) < m.car.hw + 0.25 && z > 0 && z < m.car.half + 0.45) g.flatten('car'); if (m.v < 0.4 && m.stuck > 2.5 && !(m.honk > t) && z > 0 && z < 9 && Math.abs(x) < 2) { m.honk = t + 5; sfx.honk(G.position); }
    });
    for (const b of S.bikes) {
      if (!b.L || Math.hypot(b.x - p.x, b.z - p.z) > R * 1.1) { b.L = null; b.root.visible = false; if (!place(b, paths, S.bikes, p, R * 0.85, first)) continue; } any = true; if (b.down) continue;
      const da = go(b, b.half, 0.45, dt, p, D), d = Math.hypot(b.x - eye.x, b.z - eye.z), q = b.root; q.visible = true; q.position.set(b.x, b.y, b.z);
      if (b.jog) { q.rotation.y = b.a; if (d < 120) b.p.update(dt, b.v); continue; }
      b.lean = lerp(b.lean, clamp(-da * b.v * 0.5, -0.35, 0.35), ease(dt, 6)); q.rotation.set(-Math.atan(b.up), b.a, b.lean, 'YXZ'); b.bike.roll(b.v * dt); b.bike.steer(clamp(da * 1.5, -0.4, 0.4)); if (d < 110) { q.updateMatrixWorld(true); b.sit.tick(); b.p.update(dt, 0); if (b.kids && d < 45) b.kids.forEach((k, i) => { k.update(dt, 0); k.nudge('head', 0, Math.sin(t * 0.8 + i * 2) * 0.6); }); }
      const [x, z] = local(b, p); if (g.control && !D && Math.abs(p.y - b.y) < 1.2 && Math.abs(x) < 0.55 && Math.abs(z) < 1.05) { const w = (0.55 - Math.abs(x)) * (Math.sign(x) || 1); p.x += Math.cos(b.a) * w; p.z -= Math.sin(b.a) * w; }
      if (d < 13 && z > 0 && g.control && (hello -= dt) < 0) { hello = rr(16, 30); bubble(q, HI[(S.n = (S.n || 0) + 1) % HI.length], { who: 'A local', voice: b.p.o.fem ? 'Wren' : 'Grant', y: 2.2, t: 3, wait: true }); }
    }
    S.any = any;
  }
  function hideAll() { if (S.live) { S.was = true; for (const m of S.cars) m.car.group.visible = false; for (const b of S.bikes) b.root.visible = false; if (plain) for (const m of plain) m.visible = false; } S.live = false; if (fast?.on) { for (const m of fast.meshes) m.visible = false; fast.on = false; } }
  // Everything big enough to dent, near a spot: for whoever's driving
  S.solid = (x, z) => { const out = []; for (const m of S.cars) if (m.L && Math.hypot(m.x - x, m.z - z) < 14 && m.car.group.visible) out.push(m); if (fast?.on) for (const c of fast.cars) if (Math.abs(c.x - x) < 14 && Math.abs(c.z - z) < 14) { c.ro ||= { car: { group: { visible: true, position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } }, half: c.half, hw: c.hw }, set v(q) { c.u = q; } }; c.ro.car.group.position.x = c.x; c.ro.car.group.position.y = c.y; c.ro.car.group.position.z = c.z; c.ro.car.group.rotation.y = c.a; out.push(c.ro); } return out; };
  S.hitFast = (p) => { if (!fast?.on) return false; return fast.cars.some((c) => { if (Math.abs(c.x - p.x) > 8 || Math.abs(c.z - p.z) > 8 || Math.abs(c.y - p.y) > 1.4 || (c.u ?? 0) < 2) return false; const [x, z] = local(c, p); return Math.abs(x) < c.hw + 0.25 && Math.abs(z) < c.half + 0.4; }); };
  S.update = (dt) => { update(dt); if (g.control && !g.driving && !g.grace && !g.world && S.hitFast(g.player.pos)) g.flatten('car'); }; S.refresh = () => { S.live = S.was = false; for (const m of [...S.cars, ...S.bikes]) m.L = null; }; Object.defineProperty(S, 'fast', { get: () => fast }); Object.defineProperty(S, 'lines', { get: () => lines }); return S;
}
