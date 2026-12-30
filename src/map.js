// The map in your pocket. A scrap of it sits in the corner; open it and you look down at the whole sheet in your hands, unfolding.
// Cars, the regulars and the people behind the counters move about on it as they really are, leaving footprints.
import * as THREE from 'three';
import { clamp, lerp, mesh, smooth, xf, MAT } from './geo.js';
import { armGeo, handGeo, PINCH } from './hand.js';
import { chart, createStamps, drawSheet } from './mapart.js';
import * as coastArt from './mapcoast.js';
import { SPOTS } from './homes.js';
import { input } from './input.js';
import { sfx } from './audio.js';
import { fit } from './fit.js';
import { inTown } from './coast.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), part = (t, a, b) => smooth((t - a) / (b - a)), $ = (q) => document.querySelector(q);
const OPEN = 1.35, SHUT = 0.75, UP = V3(0, 1, 0); // seconds to unfold it and to put it away
// Everybody who has something to say. The ones on foot are wherever they've got to; the ones with a job are at work
const REGULARS = { tino: 'Tino', julie: 'Julie', nicolie: 'Nicolie', tanto: 'Tanto & Pavo', brenda: 'Brenda & Copper', andreas: 'Andreas & Roscoe', wayne: 'Wayne & Sharol', janet: 'Janet & Brad', vadim: 'Vadim', doodle: 'Dog in a cap', ryan: 'Ryan & Angela', nicholas: 'Nicholas & Blake', jason: 'Jason & Jennifer', harrison: 'Harrison', sunny: 'Sunny Rose', mayor: 'Mayor Randy', star: 'Somebody famous' };
let solo = false; const named = (k) => (k === 'nicholas' && solo ? 'Nicholas' : REGULARS[k]); // not Blake, if that's you
const CAMEOS = { gene: 'Gene', terry: 'Terry Pillow', rob: 'Rob Lowe', ellen: 'Ellen' };
const STAFF = { luckys: 'Bartender', arroyos: 'Diego', honorbar: 'Luke', market: 'Margaux', keaty: 'Jason', vault: 'Baja girl', local: 'The host', homer: 'Homer', faherty: 'Kai', james: 'James', ups: 'Lorraine', point: 'Gus' };
// Where the regulars are when they aren't on the road: skiing, surfing, up a hill with the dog. In faint ink, until they set off. [across, down] on the wide sheet and on the tall one
const AWAY = { wayne: [1060, 226, 930, 520], vadim: [500, 318, 905, 760], andreas: [800, 312, 920, 990], brenda: [1230, 312, 880, 1165], ryan: [1640, 322, 890, 1320], tbone: [236, 318, 890, 330], charlie: [1520, 236, 855, 470], nicholas: [470, 934, 200, 1716], julie: [740, 868, 190, 1400], tanto: [1010, 872, 915, 1416], nicolie: [1310, 936, 190, 1505], doodle: [1760, 806, 890, 1740], tino: [960, 1016, 170, 1612], jason: [1895, 728, 840, 1850], harrison: [1400, 236, 905, 590], sunny: [400, 226, 890, 790], mayor: [620, 232, 845, 1945] };

export function createMap(g, renderer) { solo = !g.T.names.f;
  const R = g.street.road, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.05, 6), hold = new THREE.Group(), stamps = createStamps(), mini = $('#mini'), mc = mini.querySelector('canvas'), mx = mc.getContext('2d'), fold = $('#fold');
  g.sites = Object.fromEntries(Object.entries(SPOTS).map(([k, v]) => [k, v.door])); scene.add(new THREE.HemisphereLight('#fff4e2', '#a98a6a', 2.1), hold); { const l = new THREE.DirectionalLight('#fff1d6', 2.4); l.position.set(-1.2, 2, 2.4); scene.add(l); }
  const M = { on: false, k: 0, grip: { u: 0.05, yaw: -0.2, z: 0.002 }, hands: null, paper: null }; let C = null, sheet = null, t = 0, way = 0, saved = null, last = null, tick = 0, flick = 0, version = -1;

  // ---------- Paper ----------
  // Both sides fold over the middle first, then the top and bottom. a: the side flaps, b: the top and bottom ones, in radians from flat
  const N = 6, size = { w: 1, h: 1 }, state = { a: 0, b: 0 };
  const flap = (p, n, half, ang, top) => { const q = Math.abs(p) - half / 2, s = Math.sign(p); if (q <= 0) return [p, n]; const c = Math.cos(ang), i = Math.sin(ang); return [s * (half / 2 + q * c - n * i), q * i + n * c + top * (1 - c)]; };
  const pos = (u, v, out) => { let x = (u - 0.5) * size.w, y = (0.5 - v) * size.h, z = 0.02 * Math.pow(u * 2 - 1, 2) * Math.cos(state.a / 2); [y, z] = flap(y, z, size.h / 2, state.b, z + 0.003); [x, z] = flap(x, z, size.w / 2, state.a, 0.007); return out.set(x, y, z); };
  const lines = [0, 0.25, 0.75, 1], cuts = []; for (let i = 0; i < 3; i++) for (let j = 0; j < N; j++) cuts.push([lerp(lines[i], lines[i + 1], j / N), lerp(lines[i], lines[i + 1], (j + 1) / N)]);
  const cells = cuts.flatMap(([u0, u1]) => cuts.map(([v0, v1]) => [u0, u1, v0, v1])), geo = new THREE.BufferGeometry(), P = new Float32Array(cells.length * 18), UV = new Float32Array(cells.length * 12); cells.forEach(([u0, u1, v0, v1], i) => UV.set([u0, v1, u1, v1, u1, v0, u0, v1, u1, v0, u0, v0], i * 12)); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  const paper = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: null }, ink: { value: 0 }, me: { value: new THREE.Vector2(0.5, 0.5) }, ar: { value: 1 } }, vertexShader: 'varying vec2 u; varying vec3 p; void main() { u = uv; vec4 m = modelViewMatrix * vec4(position, 1.); p = m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec2 u; varying vec3 p; uniform sampler2D t; uniform float ink, ar; uniform vec2 me;
      float h(vec2 q) { return fract(sin(dot(floor(q), vec2(12.99, 78.23))) * 43758.5); } float n(vec2 q) { vec2 f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h(q), h(q + vec2(1., 0.)), f.x), mix(h(q + vec2(0., 1.)), h(q + 1.), f.x), f.y); }
      void main() { vec4 c = texture2D(t, u); if (c.a < .5) discard; vec3 blank = textureLod(t, u, 6.5).rgb; blank = mix(vec3(.9, .8, .6), blank, .55); vec3 k = normalize(cross(dFdx(p), dFdy(p))); float light = .74 + .3 * max(0., dot(k, normalize(vec3(-.35, .55, .8))));
        float d = length((u - me) * vec2(ar, 1.)) + (n(u * 26.) - .5) * .16, on = smoothstep(0., .14, ink * 1.9 * max(1., ar) - d); vec3 o = gl_FrontFacing ? mix(blank, c.rgb, on) : vec3(.86, .74, .52) - .035 * n(u * vec2(150., 90.)) - .03 * n(u * 9.); gl_FragColor = vec4(o * min(1.04, light), 1.); }` })); paper.frustumCulled = false; hold.add(paper);
  const bend = () => { const a = V3(); cells.forEach(([u0, u1, v0, v1], i) => { [[u0, v1], [u1, v1], [u1, v0], [u0, v1], [u1, v0], [u0, v0]].forEach(([u, v], j) => { pos(u, v, a); P.set([a.x, a.y, a.z], i * 18 + j * 3); }); }); geo.attributes.position.needsUpdate = true; };
  // Everything behind it goes a shade darker
  const dim = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthTest: false, depthWrite: false, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 u; void main() { u = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u; uniform float a; void main() { gl_FragColor = vec4(.08, .05, .03, a * (.34 + .3 * dot(u, u) * .5)); }' })); dim.renderOrder = -5; dim.frustumCulled = false; scene.add(dim);

  // ---------- Hands ----------
  const hands = [new THREE.Group(), new THREE.Group()]; let wearing = ''; hold.add(...hands);
  function dress() { const o = { ...g.look, ...g.outfit }, bare = ['none', 'short'].includes(o.sleeves), key = [o.skin, bare, o.topColor, o.coat].join(); if (key === wearing) return; wearing = key; hands.forEach((h, i) => { h.children[0]?.geometry.dispose(); h.clear(); const l = handGeo(o.skin, 'pinch', !!i), a = armGeo({ skin: o.skin, sleeve: bare ? null : o.topColor }, 0.5); a.forEach((q) => xf(q, 0, 0.012, 0)); h.add(mesh([...l, ...a], MAT, false, false)); }); }
  const X = V3(), Y = V3(), Z = V3(), B = new THREE.Matrix4(), E = V3(), turn = new THREE.Quaternion();
  function grip() { hands.forEach((h, i) => { const s = i ? -1 : 1, tall = C.tall, r = tall ? -0.95 : -0.6; X.set(0, 0, s); Y.set(s * Math.cos(r), Math.sin(r), 0); Z.crossVectors(X, Y); h.quaternion.setFromRotationMatrix(B.makeBasis(X, Y, Z)); turn.setFromAxisAngle(UP, -s * Math.min(state.a, 1.32)); h.quaternion.premultiply(turn); const G = M.grip; const m = G.u / size.w; pos(i ? m : 1 - m, tall ? 0.8 : 0.7, E); h.rotateOnWorldAxis(UP, s * G.yaw); h.scale.setScalar(tall ? 0.92 : 1); X.set(s * PINCH.x, PINCH.y, PINCH.z).multiplyScalar(h.scale.x).applyQuaternion(h.quaternion); h.position.copy(E).sub(X); h.position.z += G.z; }); }

  // ---------- Stamps on the paper ----------
  const MAX = 420, q0 = new THREE.PlaneGeometry(1, 1), ig = new THREE.InstancedBufferGeometry(), aT = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aS = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3), aU = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); ig.index = q0.index; ig.setAttribute('position', q0.attributes.position); ig.setAttribute('uv', q0.attributes.uv); ig.setAttribute('aT', aT); ig.setAttribute('aS', aS); ig.setAttribute('aU', aU); ig.instanceCount = 0;
  const atlas = new THREE.CanvasTexture(stamps.canvas); atlas.flipY = false; atlas.colorSpace = THREE.NoColorSpace; atlas.anisotropy = 4;
  const ink = new THREE.Mesh(ig, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: atlas } }, vertexShader: 'attribute vec4 aT, aU; attribute vec3 aS; varying vec2 u; varying float a; void main() { a = aS.z; u = mix(aU.xy, aU.zw, vec2(uv.x, 1. - uv.y)); float c = cos(aT.w), s = sin(aT.w); vec2 q = position.xy * aS.xy; vec4 m = modelViewMatrix * vec4(aT.xyz + vec3(q.x * c - q.y * s, q.x * s + q.y * c, 0.), 1.); m.xyz *= 1. + .01 / m.z; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec2 u; varying float a; uniform sampler2D t; void main() { vec4 c = texture2D(t, u); if (c.a * a < .01) discard; gl_FragColor = vec4(c.rgb, c.a * a); }' })); ink.renderOrder = 2; ink.frustumCulled = false; hold.add(ink);
  function press(list, alpha) {
    if (version !== stamps.version) { version = stamps.version; atlas.needsUpdate = true; } const n = Math.min(MAX, alpha > 0.01 ? list.length : 0), S = stamps.canvas.width, m = size.w / C.W, a = V3();
    for (let i = 0; i < n; i++) { const o = list[i], q = o.st; pos(clamp(o.x / C.W, 0, 1), clamp(o.y / C.H, 0, 1), a); aT.setXYZW(i, a.x, a.y, a.z + 0.0015 + i * 1e-5, -(o.r || 0)); aS.setXYZ(i, q.w * o.k * m, q.h * o.k * m, (o.a ?? 1) * alpha); aU.setXYZW(i, q.x / S, q.y / S, (q.x + q.w) / S, (q.y + q.h) / S); }
    ig.instanceCount = n; aT.needsUpdate = aS.needsUpdate = aU.needsUpdate = true;
  }

  // ---------- Who's where ----------
  const trails = new Map(), names = new Map(), at = (o) => C.of(o.x, o.z), dir = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  // Footprints: one foot after the other, each fading a few seconds after it lands
  function walk(key, p, out, { a = 1, paw = false, idle = null } = {}) {
    const U = C.tall ? 1.25 : 1; let T = trails.get(key); if (!T || Math.hypot(T.x - p[0], T.y - p[1]) > 70) trails.set(key, (T = { x: p[0], y: p[1], l: [], n: 0, r: idle ?? 0 })); T.seen = tick; const dx = p[0] - T.x, dy = p[1] - T.y, d = Math.hypot(dx, dy), step = 11 * U;
    if (d > step) { T.r = Math.atan2(dy, dx); const s = ++T.n % 2 ? 1 : -1; T.l.push({ x: p[0] - Math.sin(T.r) * s * 4.4 * U, y: p[1] + Math.cos(T.r) * s * 4.4 * U, r: T.r, s, t: g.now }); T.x = p[0]; T.y = p[1]; if (T.l.length > 7) T.l.shift(); T.at = g.now; }
    for (const f of T.l) { const age = g.now - f.t; if (age < 5) out.push({ st: paw ? stamps.paw() : stamps.foot(f.s > 0), x: f.x, y: f.y, r: f.r, k: U, a: a * clamp((5 - age) / 3, 0, 1) }); }
    if (!(g.now - T.at < 3.5)) for (const s of [1, -1]) out.push({ st: paw ? stamps.paw() : stamps.foot(s > 0), x: p[0] - Math.sin(T.r) * s * 4.8 * U, y: p[1] + Math.cos(T.r) * s * 4.8 * U, r: T.r, k: U, a }); // standing still
  }
  // Ribbons keep out of each other's way, and slide rather than jump
  function tag(key, text, p, tags, me, fade = 1) { const U = C.tall ? 1.24 : 1.06, st = stamps.name(text, me, U), side = C.tall && fade === 1 && key !== 'vault' ? (p[0] < C.W / 2 ? 1 : -1) * (st.w / 2 - 34) : 0; /* on the tall sheet names hang out over the road, clear of the logos */ tags.push({ key, st, x: p[0] + side, y: p[1] - 30 * U, k: 1, me, fade }); }
  function settle(tags, out) {
    tags.sort((a, b) => (b.me ? 1 : 0) - (a.me ? 1 : 0) || (a.key < b.key ? -1 : 1)); const put = [];
    for (const T of tags) { const y0 = T.y; for (let i = 0; i < 7; i++) { const c = put.find((o) => Math.abs(o.x - T.x) < (o.st.w + T.st.w) / 2 - 4 && Math.abs(o.y - T.y) < (o.st.h + T.st.h) / 2 - 6); if (!c) break; T.y = c.y - (c.st.h + T.st.h) / 2 + 6; } T.x = clamp(T.x, T.st.w / 2 + 16, C.W - T.st.w / 2 - 16); put.push({ x: T.x, y: T.y, st: T.st }); let N = names.get(T.key); if (!N) names.set(T.key, (N = { o: T.y - y0, a: 0 })); N.o = lerp(N.o, T.y - y0, 0.12); N.a = Math.min(1, N.a + 0.06); N.seen = tick; T.y = y0 + N.o; T.a = N.a * T.fade; }
    for (const T of tags.reverse()) out.push(T); for (const [k, N] of names) if (N.seen !== tick) names.delete(k); for (const [k, T] of trails) if (T.seen !== tick) trails.delete(k);
  }
  function live() {
    const out = [], tags = [], npcs = g.npcs, U = C.tall ? 1.25 : 1, here = g.outside && !g.world; tick++; if (here || !last) last = { x: g.player.pos.x, z: g.player.pos.z, a: g.driving ? g.driving.a : g.player.group.rotation.y };
    const o = g.objective; for (const q of C.sights) if (q.id && g.money.homes.includes(q.id)) out.push({ st: stamps.yours(), x: q.xy[0] + q.size * 0.36, y: q.xy[1] - q.size * 0.32, k: 0.8 * U });
    // Whatever you own, wherever you left it
    const mine = () => { for (const v of g.wheels?.own || []) { if (v === g.wheels.on || !v.m) continue; const G = v.m.o.group, p = at(G.position), n = at({ x: G.position.x + Math.sin(G.rotation.y) * 3, z: G.position.z + Math.cos(G.rotation.y) * 3 }); out.push(v.kind === 'bike' ? { st: stamps.bike(v.color), x: p[0], y: p[1], r: dir(p, n), k: 0.9 * U } : { st: stamps.car(v.type, v.color), x: p[0], y: p[1], r: dir(p, n), k: 0.92 * U }); } };
    // Everybody else who's playing, and any money they've dropped
    for (const q of g.others?.dots() || []) { if (!C.coast && !inTown(q.x, q.z)) continue; const p = at(q); if (q.sack) { out.push({ st: stamps.sack(), x: p[0], y: p[1], k: 0.9 * U }); continue; } const n = at({ x: q.x + Math.sin(q.a) * 5, z: q.z + Math.cos(q.a) * 5 }), v = q.v; out.push({ st: !v ? stamps.pal() : v[0] === 'car' ? stamps.car(v[1], v[2]) : stamps.bike(v[2]), x: p[0], y: p[1], r: dir(p, n), k: (v ? 0.95 : 0.78) * U }); tag('!' + q.id, q.name, p, tags); }
    if (C.coast) {
      mine(); const T = g.train; if (T?.on) for (let i = 0; i < 4; i++) { const a = T.at(i * 22), b = T.at(i * 22 + 10); if (!a || !b) continue; const p = at(b), n = at(a); out.push({ st: stamps.wagon(!i), x: p[0], y: p[1], r: dir(p, n), k: U }); if (!i) tag('train', 'The Surfliner', p, tags); }
      if (o && here) { const p = at(o); out.push({ st: stamps.cross(), x: p[0], y: p[1], k: 0.95 * U * (1 + Math.sin(g.now * 3.2) * 0.07) }); M.goal = p; } else M.goal = null;
      const p = at(last), n = at({ x: last.x + Math.sin(last.a) * 9, z: last.z + Math.cos(last.a) * 9 }), D = g.driving; out.push(D ? { st: stamps.car(D.car.type, D.car.color || '#c9ced2'), x: p[0], y: p[1], r: dir(p, n), k: U, me: true } : { st: stamps.me(), x: p[0], y: p[1], r: dir(p, n), k: 0.92 * U, me: true }); M.me = p; tag('me', g.first || 'You', p, tags, true); settle(tags, out); return out;
    } mine();
    npcs.walkers.forEach((w, i) => { if (w.p.group.visible) walk('w' + i, at(w.p.group.position), out, { a: 0.42 }); });
    // Cars keep to their own side of the road, a little further over than they really are so two can pass
    const car = (c, me) => { const G = c.group.position, a = c.group.rotation.y, q = R.project(G.x, G.z), e = R.project(G.x + Math.sin(a) * 3, G.z + Math.cos(a) * 3), w = (d) => (Math.abs(d) < 4 ? d * 1.75 : d + Math.sign(d) * 3), p = C.at(q.s, w(q.d)), n = C.at(e.s, w(e.d)); if (q.s < 31) return null; out.push({ st: stamps.car(c.type, c.color || '#c9ced2'), x: p[0], y: p[1], r: dir(p, n), k: (me ? 1 : 0.86) * U, a: clamp((q.s - 31) / 8, 0, 1) }); return p; };
    for (const T of npcs.traffic) { if (!T.car.group.visible) continue; const p = car(T.car); if (p && (T.tr || T.sk)) tag(T.tr ? 'trolley' : 'skeleton', T.tr ? 'The trolley' : 'Skeleton', p, tags); }
    // The regulars, whoever is out
    for (const k of npcs.about) { const W = npcs.guests[k].walk, p = C.at(W.s, W.side * 11.3); walk(k, p, out, { paw: k === 'doodle' }); tag(k, k === 'star' ? npcs.guests.star.who : named(k) || k, p, tags); }
    if (npcs.tbone.on) { const p = at(npcs.tbone.group.position); walk('tbone', p, out); tag('tbone', 'T-bone', p, tags); } if (npcs.charlie.busy) { const p = at(npcs.charlie.where); walk('charlie', p, out); tag('charlie', 'Charlie', p, tags); }
    for (const e of npcs.list) if (e.cameo) { const p = at(e.root.position); if (e.ro?.car) car(e.ro.car); else walk(e.cameo, p, out); tag(e.cameo, CAMEOS[e.cameo] || e.cameo, p, tags); }
    Object.entries(AWAY).forEach(([k, A], i) => { if (k === 'tbone' ? npcs.tbone.on : k === 'charlie' ? npcs.charlie.busy : npcs.about.includes(k)) return; const w = g.now * 0.11 + i * 1.7, r = k === 'wayne' ? 74 : 40, p = [A[C.tall ? 2 : 0] + Math.sin(w) * r * U, A[C.tall ? 3 : 1] + Math.sin(w * 2 + i) * 9]; if (k === 'tino') out.push({ st: stamps.foil(), x: p[0], y: p[1] + 4, r: Math.cos(w) > 0 ? 0.08 : Math.PI + 0.08, k: U, a: 0.75 }); else walk('away ' + k, p, out, { a: 0.5, paw: k === 'doodle' }); tag('away ' + k, k === 'tbone' ? 'T-bone' : k === 'charlie' ? 'Charlie' : named(k), p, tags, false, 0.66); });
    // People at work pace about by the door
    const work = (key, name, p, i, by) => { const w = g.now * 0.16 + i * 2.1, q = C.off(p, Math.sin(w) * 24 * U, Math.sin(w * 2) * 5); walk(key, q, out); tag(key, name, by || q, tags); };
    C.sights.forEach((q, i) => { if (q.k === 'vault') { const p = C.tall ? [q.xy[0], q.xy[1] - 62] : [q.xy[0] + 146, q.xy[1] + 14]; work(q.k, STAFF[q.k], p, i, C.tall ? p : null); } else if (STAFF[q.k]) work(q.k, STAFF[q.k], q.door, i); if (q.k === 'valet') work('enzo', 'Enzo', C.off(q.door, 26 * U, 0), i); if (q.k === 'works' && g.roadwork.state.on) work('ray', 'Foreman Ray & Dale', q.door, i, [q.xy[0] + (C.tall ? 90 : 0), q.xy[1] - q.size * 0.72 + 30 * U]); });
    if (o && here) { const p = at(o); out.push({ st: g.driving ? stamps.space() : stamps.cross(), x: p[0], y: p[1], k: 0.95 * U * (1 + Math.sin(g.now * 3.2) * 0.07) }); M.goal = p; } else M.goal = null;
    const p = g.driving ? car(g.driving.car, true) || at(last) : at(last), n = at({ x: last.x + Math.sin(last.a) * 2, z: last.z + Math.cos(last.a) * 2 }); if (!g.driving) out.push({ st: stamps.me(), x: p[0], y: p[1], r: dir(p, n), k: 0.92 * U, me: true }); M.me = p; tag('me', g.first || 'You', p, tags, true); settle(tags, out); return out;
  }

  // ---------- The scrap in the corner ----------
  function corner(list) {
    const w = mini.clientWidth, h = mini.clientHeight, d = Math.min(2, devicePixelRatio || 1) * (fit.p > 1 ? 1 / fit.p : 1); if (!w) return; if (mc.width !== Math.round(w * d) || mc.height !== Math.round(h * d)) { mc.width = Math.round(w * d); mc.height = Math.round(h * d); }
    const big = w > 130 * fit.p, z = (big ? 0.5 : 0.34) * (C.tall ? 0.82 : 1) * d * (big ? w / 216 : w / 72), sw = mc.width / z, sh = mc.height / z, x0 = clamp(M.me[0] - sw / 2, 0, C.W - sw), y0 = clamp(M.me[1] - sh / 2, 0, C.H - sh), S = stamps.canvas; mx.setTransform(1, 0, 0, 1, 0, 0); mx.fillStyle = '#e6cf9c'; mx.fillRect(0, 0, mc.width, mc.height); mx.imageSmoothingQuality = 'high'; mx.drawImage(sheet, x0, y0, sw, sh, 0, 0, mc.width, mc.height);
    for (const o of list) { if (!big && (o.key || o.st.h < 20)) continue; const x = (o.x - x0) * z, y = (o.y - y0) * z, k = o.k * z * (o.me && !o.key ? (big ? 1.15 : 1.7) : big ? 1 : 1.3); if (x < -60 || y < -60 || x > mc.width + 60 || y > mc.height + 60 || (o.key && o.me)) continue; mx.setTransform(k, 0, 0, k, x, y); mx.rotate(o.r || 0); mx.globalAlpha = o.a ?? 1; mx.drawImage(S, o.st.x, o.st.y, o.st.w, o.st.h, -o.st.w / 2, -o.st.h / 2, o.st.w, o.st.h); }
    mx.globalAlpha = 1; if (M.goal) { const c = stamps.cross(), m = 13 * d, x = (M.goal[0] - x0) * z, y = (M.goal[1] - y0) * z, a = clamp(x, m, mc.width - m), b = clamp(y, m, mc.height - m); if (a !== x || b !== y) { mx.setTransform(1, 0, 0, 1, a, b); const s = (big ? 0.42 : 0.34) * d; mx.drawImage(S, c.x, c.y, c.w, c.h, -c.w / 2 * s, -c.h / 2 * s, c.w * s, c.h * s); } } // off the edge: the X waits at the side it's on
  }

  // ---------- Opening and shutting ----------
  // One sheet at a time, wide or tall to suit the screen: the town, or the coast once you've left it. The last few are kept, so turning back costs nothing
  const drawn = new Map(); let out = false;
  function draft(ahead) {
    const tall = innerWidth < innerHeight, clear = g.roadwork.state.done; if (!M.on && !ahead) out = out ? g.away > 30 : g.away > 70; const far = ahead ? true : out, key = [tall, far || clear, far].join(); if (!ahead && C && C.key === key) return; let q = drawn.get(key);
    if (!q) { for (const [k, o] of drawn) if (!k.startsWith(tall + ',') || (!far && !k.endsWith('true'))) { o.T.dispose(); drawn.delete(k); } const art = far ? coastArt : { chart, drawSheet }, c = art.chart(R, tall); c.key = key; c.clear = clear; const s = art.drawSheet(g, c, [4, 4]), T = new THREE.CanvasTexture(s); T.flipY = false; T.colorSpace = THREE.NoColorSpace; T.anisotropy = 8; T.minFilter = THREE.LinearMipmapLinearFilter; renderer.initTexture(T); drawn.set(key, (q = { C: c, sheet: s, T })); }
    if (ahead) return; ({ C, sheet } = q); trails.clear(); names.clear(); const u = paper.material.uniforms; u.t.value = q.T; u.ar.value = C.W / C.H; size.w = tall ? 0.56 : 1; size.h = size.w * C.H / C.W;
  }
  const down = { p: V3(), q: new THREE.Quaternion(), f: 58 }, base = { p: V3(), q: new THREE.Quaternion(), f: 58 }, mat = new THREE.Matrix4(), keep = (o) => { const c = g.camera; o.p.copy(c.position); o.q.copy(c.quaternion); o.f = c.fov; };
  const can = () => !M.on && g.ready && g.outside && !g.world && !g.air && !g.ride && !g.flat && !g.sorry && !g.petting && !g.shotFn && !g.money.dying && (g.control || (g.driving && !g.driving.hold));
  M.open = () => {
    if (!can()) return; draft(); dress(); M.on = true; way = 1; t = 0; flick = 0; saved = !g.driving; keep(base); if (g.driving) g.driving.hold = true; else g.control = false; input.jump = false; document.body.classList.add('mapping'); sfx.paper(); const u = paper.material.uniforms, l = live(); u.me.value.set(M.me[0] / C.W, M.me[1] / C.H); press(l, 0);
    // Straight down at your own feet, or at the roof of the car you've just stopped
    const D = g.driving, a = D ? D.a : g.player.group.rotation.y, p = g.player.pos, y = D ? D.h + 3.1 : p.y + 1.62 * (g.look.h || 1), s = Math.sin(a), c = Math.cos(a), n = D ? -0.6 : 0.16; down.p.set(p.x + s * n, y, p.z + c * n); down.f = g.fov; down.q.setFromRotationMatrix(mat.lookAt(down.p, V3(p.x + s * (D ? 0.9 : 0.95), p.y, p.z + c * (D ? 0.9 : 0.95)), UP));
  };
  M.close = () => { if (!M.on || way < 0) return; way = -1; sfx.paper(); };
  const done = () => { M.on = false; way = 0; t = 0; M.k = 0; document.body.classList.remove('mapping'); if (g.driving) g.driving.hold = false; else if (saved) { g.camera.position.copy(base.p); g.camera.quaternion.copy(base.q); g.camera.fov = base.f; g.control = true; } input.lookX = input.lookY = 0; input.jump = false; };
  // Runs last thing before the picture's drawn, so it has the final say on the camera
  M.tick = (dt) => {
    if (!M.on) { const show = document.body.classList.contains('play') && g.outside && !g.world && !document.body.classList.contains('scene'); mini.classList.toggle('on', show); if (show && ++flick % 3 === 0) { draft(); corner(live()); } return; }
    if (g.world || !g.outside || g.flat || g.sorry || g.petting || g.shotFn) { saved = false; return done(); } // something's come up
    if (g.driving) keep(base); t = clamp(t + way * dt / (way > 0 ? OPEN : SHUT), 0, 1); if (way < 0 && t <= 0) return done(); if (way > 0 && !M.two && t > 0.5) { M.two = true; sfx.paper(); } if (way < 0) M.two = false;
    const k = (M.k = part(t, 0, 0.36)), c = g.camera; c.position.lerpVectors(base.p, down.p, k); c.quaternion.slerpQuaternions(base.q, down.q, k); c.fov = lerp(base.f, down.f, k); if (k > 0.3) { g.player.mesh.visible = false; if (g.player.cap) g.player.cap.visible = false; }
    // Fit the sheet to the screen, with room at the bottom for the button on a phone
    draft(); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); const vh = 2 * Math.tan(cam.fov * Math.PI / 360), short = fit.short, d = Math.max(size.w / (vh * cam.aspect * (C.tall ? 0.95 : 0.9)), size.h / (vh * (C.tall ? 0.84 : short ? 0.95 : 0.86))), up = part(t, 0.04, 0.42); hold.position.set(0, lerp(-vh * d * 1.05, vh * d * (C.tall ? 0.035 : short ? 0 : 0.03), up), -d); hold.rotation.x = lerp(-0.9, -0.1, up); dim.material.uniforms.a.value = k;
    state.a = Math.PI * (1 - part(t, 0.3, 0.62)) + 0.05; state.b = Math.PI * (1 - part(t, 0.52, 0.8)) + 0.05; bend(); grip(); paper.material.uniforms.ink.value = part(t, 0.7, 1) * (way > 0 ? 1 : 1); press(live(), part(t, 0.86, 1)); fold.classList.toggle('on', way > 0 && t > 0.8);
  };
  M.hands = hands; M.paper = paper; M.draw = () => { if (!M.on) return; const auto = renderer.autoClear; renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, cam); renderer.autoClear = auto; };
  M.warm = () => { draft(); dress(); setTimeout(() => (window.requestIdleCallback || setTimeout)(() => draft(true)), 9000); }; // the coast's sheet gets drawn while nothing's going on
  mini.onclick = () => { mini.blur(); M.open(); }; fold.onclick = () => { fold.blur(); M.close(); }; addEventListener('keydown', (e) => { if (e.repeat) return; if (e.code === 'KeyT') M.on ? M.close() : M.open(); else if (M.on && e.code === 'Escape') M.close(); }); $('#c').addEventListener('pointerdown', (e) => { if (M.on && t > 0.9 && outside(e)) M.close(); }); // or tap anywhere off the paper
  const outside = (e) => { const a = V3(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { pos(u, v, a); hold.localToWorld(a).project(cam); x0 = Math.min(x0, a.x); x1 = Math.max(x1, a.x); y0 = Math.min(y0, a.y); y1 = Math.max(y1, a.y); } const x = e.clientX / innerWidth * 2 - 1, y = 1 - e.clientY / innerHeight * 2; return x < x0 || x > x1 || y < y0 || y > y1; };
  Object.defineProperty(M, 't', { get: () => t }); return M;
}
