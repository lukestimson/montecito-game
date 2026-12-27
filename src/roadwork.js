// "Freeway 101½": a crew rolls up past the Honor Bar, closes the road and rips it out while locals lose it.
import { hush, spokenTime } from './voices.js';
import * as THREE from 'three';
import { box, cyl, cone, ico, blob, xf, loft, mesh, merge, textPlane, lerp, smooth, clamp, rr, pick, HEX, OCT, MAT, MAT_SHINY, MAT_GLOW } from './geo.js';
import { addCircle, DIG, removeCircle } from './street.js';
import { makePerson } from './people.js';
import { clearBubbles, el, ui, bubble } from './ui.js';
import { sfx } from './audio.js';

// Local frame: x = d (south positive), z = u along the road (west positive), origin at DIG.s
const { NU, NV, CU, CV } = DIG, HU = NU * CU / 2, HV = NV * CV / 2, DEEP = 2.35, EAST = -11.6, WEST = 21.6;
const ORANGE = '#ff7a1a', YEL = '#f4b321', DK = '#25272b', TRIG = 40;

const LINES = [
  ['ray', 'Step back, folks. We’re putting in a new freeway.'], ['margot', 'A FREEWAY?! This is MONTECITO!'], ['ray', 'Twelve lanes, ma’am. Right through here.'],
  ['preston', 'There’s already a freeway! It’s RIGHT THERE!'], ['ray', 'This one’s closer.'], ['bunny', 'I have Pilates in NINE MINUTES!'],
  ['dale', 'It’s got a carpool lane. You’re welcome.'], ['chip', 'I’m calling my lawyer. And HIS lawyer.'], ['ray', 'Should be done by 2041. 2046 if it rains.'],
  ['dottie', 'In my day the road stayed where you left it!'], ['dale', 'The on-ramp goes about where you’re standing.'], ['skye', 'My doodle is SENSITIVE TO DUST!'],
  ['ray', 'You’ll love the off-ramp. Ocean view.'], ['margot', 'I paid eleven million dollars for QUIET!'], ['dale', 'Quiet’s extra.'], ['preston', 'Who approved this?! I AM the who!'],
];
// Then the hole's finished, everybody has a minute, and it all goes back in the order it came out
const LATER = {
  rest: [['ray', 'Okay, that’s a hole. Everybody take a minute.']],
  fill: [['ray', 'Small thing, folks. We had the map upside down.'], ['margot', 'Put it back EXACTLY how it was!'], ['dale', 'Every piece goes back where it came from. It’s a puzzle.'], ['ray', 'Nobody saw a thing.']],
  leave: [['ray', 'All yours, folks. Carpinteria, here we come.']],
}, REST = 60;
const NAMES = { ray: 'Foreman Ray', dale: 'Dale', margot: 'Margot', preston: 'Preston', bunny: 'Bunny', chip: 'Chip', dottie: 'Dottie', skye: 'Skye' };

export const hardHat = (c) => merge([loft([{ y: -0.03, x: 0.2, z: 0.215 }, { y: 0.06, x: 0.195, z: 0.21 }, { y: 0.14, x: 0.145, z: 0.16 }, { y: 0.175, x: 0.05, z: 0.07 }], c, OCT, 0.04), loft([{ y: -0.05, x: 0.225, z: 0.26, oz: 0.035 }, { y: -0.025, x: 0.225, z: 0.26, oz: 0.035 }], c, OCT, 0.04), xf(box(0.05, 0.05, 0.3, c), 0, 0.165, 0)]);
const tag = (s, h, o, x, y, z, ry = 0) => { const t = textPlane(s, h, o); t.position.set(x, y, z); t.rotation.y = ry; return t; };
const TXT = 'Barlow Condensed, sans-serif';
const wheelZ = (x, z, r, w = 0.5) => [xf(cyl(r, r, w, 10, '#1b1c1f', 0.08), x, r, z, 0, 0, Math.PI / 2), xf(cyl(r * 0.5, r * 0.5, w + 0.04, 6, '#d9dde0'), x, r, z, 0, 0, Math.PI / 2)];

function makeExcavator() {
  const g = new THREE.Group(), turret = new THREE.Group(), boom = new THREE.Group(), stick = new THREE.Group(), bucket = new THREE.Group(), A = 10, B = 9.4;
  const tr = []; for (const s of [1, -1]) { tr.push(xf(loft([{ y: 0, x: 0.48, z: 2.3 }, { y: 0.25, x: 0.5, z: 2.75 }, { y: 0.85, x: 0.5, z: 2.75 }, { y: 1.1, x: 0.48, z: 2.3 }], DK), s * 1.45, 0, 0)); for (let z = -2.2; z <= 2.2; z += 0.55) tr.push(xf(box(1.08, 0.08, 0.3, '#3a3d42'), s * 1.45, 1.1, z), xf(cyl(0.24, 0.24, 1.06, 7, '#4a4e55'), s * 1.45, 0.5, z, 0, 0, Math.PI / 2)); } tr.push(xf(cyl(1.1, 1.1, 0.4, 10, DK), 0, 1.05, 0)); g.add(mesh(tr));
  turret.position.y = 1.25; turret.add(mesh([xf(box(3.3, 1.3, 3.8, YEL), 0, 0.75, -0.7), xf(loft([{ y: 0, x: 1.65, z: 0.75 }, { y: 1.5, x: 1.45, z: 0.6 }], DK), 0, 0.15, -2.75), xf(box(1.2, 0.5, 1.6, YEL), 0.95, 1.6, -1.1), xf(cyl(0.12, 0.12, 0.9, 6, DK), 1.2, 2.2, -1.5), xf(box(1.15, 1.75, 1.7, YEL), -1.02, 1.95, 0.45), xf(box(1.2, 0.95, 1.4, '#24323b'), -1.02, 2.2, 0.5), xf(box(0.95, 1.1, 0.1, '#3f5561'), -1.02, 2.15, 1.32), xf(box(0.7, 1.1, 1.1, '#3a3d42'), 0, 0.95, 1.1)], MAT_SHINY));
  for (const s of [1, -1]) turret.add(tag('FREEWAY CO.', 0.55, { color: '#1b1c1f', font: TXT, pad: 6 }, s * 1.67, 0.85, -0.7, s * Math.PI / 2));
  boom.position.set(0, 1.05, 1.1); boom.add(mesh([xf(loft([{ y: 0, x: 0.36, z: 0.42 }, { y: A * 0.45, x: 0.34, z: 0.72, oz: -0.35 }, { y: A, x: 0.24, z: 0.32 }], YEL, OCT), 0, 0, 0, 0, Math.PI / 2), xf(cyl(0.12, 0.12, A * 0.55, 6, '#d9dde0'), 0.5, 0.75, A * 0.55, 0, Math.PI / 2 - 0.06)], MAT_SHINY)); turret.add(boom);
  stick.position.z = A; stick.add(mesh([xf(loft([{ y: -0.9, x: 0.2, z: 0.25 }, { y: 0, x: 0.27, z: 0.46 }, { y: B, x: 0.17, z: 0.22 }], YEL, OCT), 0, 0, 0, 0, Math.PI / 2)], MAT_SHINY)); boom.add(stick);
  bucket.position.z = B; bucket.add(mesh([xf(box(1.9, 0.12, 1.25, DK), 0, -0.55, -0.5, 0, 0.5), xf(box(1.9, 1.05, 0.12, DK), 0, -0.62, 0.1, 0, 0.12), ...[1, -1].map((s) => xf(box(0.1, 0.9, 1.05, '#3a3d42'), s * 0.92, -0.65, -0.38)), ...[-0.75, -0.38, 0, 0.38, 0.75].map((x) => xf(cone(0.11, 0.42, 4, '#d9dde0'), x, -1.25, 0.14, 0, Math.PI)), xf(box(0.5, 0.5, 0.4, YEL), 0, -0.1, 0)], MAT_SHINY)); stick.add(bucket);
  g.add(turret);
  // Two-link reach: yaw 0 faces east down the pit, r is distance from the machine, y is wrist height
  return { group: g, turret, reach(yaw, r, y) { turret.rotation.y = Math.PI - yaw; const dz = r - 1.1, dy = y - 2.3, D = clamp(Math.hypot(dz, dy), 1.2, A + B - 0.05), up = Math.atan2(dy, dz) + Math.acos(clamp((A * A + D * D - B * B) / (2 * A * D), -1, 1)), el = Math.PI - Math.acos(clamp((A * A + B * B - D * D) / (2 * A * B), -1, 1)); boom.rotation.x = -up; stick.rotation.x = el; bucket.rotation.x = up - el; } };
}
function makeDump() {
  const g = new THREE.Group(), l = [box(2.2, 0.35, 10.4, DK)]; l[0] = xf(l[0], 0, 1.05, 1); for (const z of [-2.8, -1.4, 4.9]) for (const s of [1, -1]) l.push(...wheelZ(s * 1.2, z, 0.62));
  l.push(xf(box(2.7, 0.16, 6.6, ORANGE), 0, 1.4, -0.9)); for (const s of [1, -1]) { l.push(xf(box(0.14, 1.1, 6.6, ORANGE), s * 1.3, 1.95, -0.9)); for (let z = -3.8; z < 2.4; z += 1.2) l.push(xf(box(0.12, 1.1, 0.14, '#d9601a'), s * 1.42, 1.95, z)); } l.push(xf(box(2.7, 1.6, 0.14, ORANGE), 0, 2.2, 2.45), xf(box(2.5, 1.9, 1.7, ORANGE), 0, 2.15, 4), xf(box(2.55, 0.75, 1.1, '#24323b'), 0, 2.55, 4.15), xf(box(2.2, 0.75, 0.1, '#3f5561'), 0, 2.55, 4.88), xf(box(2.2, 1.05, 1.5, ORANGE), 0, 1.7, 5.5), xf(box(1.5, 0.7, 0.1, '#d9dde0'), 0, 1.7, 6.28), xf(box(2.5, 0.35, 0.25, DK), 0, 1.05, 6.35), xf(cyl(0.11, 0.11, 2.6, 6, '#d9dde0'), 1.35, 2.6, 2.9)); g.add(mesh(l, MAT_SHINY));
  for (const s of [1, -1]) g.add(tag('FREEWAY CO.', 0.75, { color: '#fff', font: TXT, pad: 6 }, s * 1.5, 1.98, -0.9, s * Math.PI / 2)); return g;
}
function makeBarricade() {
  const l = []; for (const [k, y] of [0.5, 0.92, 1.34].entries()) for (let i = 0; i < 12; i++) l.push(xf(box(0.44, 0.26, 0.07, (i + k) % 2 ? '#fdfaf2' : ORANGE, 0), -2.42 + i * 0.44, y, 0));
  for (const x of [-2.2, 2.2]) l.push(xf(box(0.09, 1.6, 0.09, '#d9dde0'), x, 0.8, 0), xf(box(0.12, 0.1, 1.3, '#d9dde0'), x, 0.06, 0)); return l;
}
const makeCone = (x, z) => [xf(box(0.44, 0.05, 0.44, DK), x, 0.03, z), xf(cone(0.18, 0.72, 7, ORANGE, 0.03), x, 0.4, z), xf(cyl(0.085, 0.125, 0.15, 7, '#ffffff', 0), x, 0.42, z)];

export function createRoadwork(g, finished) {
  const { street, npcs } = g, R = street.road, C = R.at(DIG.s), G = new THREE.Group(), kit = new THREE.Group(), site = new THREE.Group(); G.position.set(C.x, 0, C.z); G.rotation.y = Math.atan2(C.tx, C.tz); g.scene.add(G); G.add(site); site.add(kit);
  const W = (d, u, y = 0) => new THREE.Vector3(C.x + C.tz * d + C.tx * u, y, C.z - C.tx * d + C.tz * u), local = (x, z) => { const a = x - C.x, b = z - C.z; return { u: a * C.tx + b * C.tz, d: a * C.tz - b * C.tx }; };

  // ----- The hole: soil blocks under each slab, dirt walls, a floor with a leaking pipe -----
  const cells = []; for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) cells.push({ n: i * NV + j, d: -HV + (j + 0.5) * CV, u: -HU + (i + 0.5) * CU, j });
  const pit = []; for (const [k, c] of ['#54575f', '#8a6a4c', '#6e5440', '#7d5d42'].entries()) { const h = k ? 0.7 : 0.26, y = k ? -0.3 - (k - 0.5) * 0.7 : -0.18; for (const s of [1, -1]) pit.push(xf(box(0.3, h, HU * 2 + 0.6, c, 0.1), s * (HV + 0.15), y, 0), xf(box(HV * 2 + 0.6, h, 0.3, c, 0.1), 0, y, s * (HU + 0.15))); }
  pit.push(xf(box(HV * 2, 0.2, HU * 2, '#6b5138', 0.1), 0, -DEEP - 0.1, 0), xf(cyl(0.34, 0.34, HV * 1.25, 8, '#8fa3ad'), -HV * 0.36, -DEEP + 0.4, 2.4, 0, 0, Math.PI / 2), xf(cyl(0.34, 0.34, HV * 0.5, 8, '#8fa3ad'), HV * 0.75, -DEEP + 0.4, 2.4, 0, 0, Math.PI / 2)); for (let i = 0; i < 16; i++) pit.push(xf(blob(rr(0.25, 0.6), pick(['#7d5d42', '#5d4636', '#8a6a4c']), 0.25, 0), rr(-HV + 0.6, HV - 0.6), -DEEP + 0.05, rr(-HU + 0.6, HU - 0.6)));
  site.add(mesh(pit, MAT, false, true)); const spurt = mesh([xf(cone(0.22, 1.5, 6, '#a9dcec'), 0, 0.75, 0, 0, Math.PI), xf(ico(0.3, 0, '#d9f2f8'), 0, 1.5, 0)], MAT, false); spurt.position.set(HV * 0.38, -DEEP + 0.5, 2.4); spurt.visible = false; site.add(spurt);
  const soil = new THREE.InstancedMesh(merge([xf(box(CV, 0.26, CU, '#54575f'), 0, -0.19, 0), xf(box(CV, 2.05, CU, '#7d5d42', 0.1), 0, -1.34, 0)]), MAT, cells.length); soil.receiveShadow = true; soil.frustumCulled = false; const M = new THREE.Matrix4(); cells.forEach((c) => soil.setMatrixAt(c.n, M.makeTranslation(c.d, 0, c.u))); site.add(soil);
  const slabs = cells.map((c) => { const l = [xf(box(CV * 0.95, 0.22, CU * 0.95, '#5d5f69'), 0, 0, 0), xf(loft([{ y: -0.42, x: CV * 0.36, z: CU * 0.34 }, { y: -0.1, x: CV * 0.45, z: CU * 0.45 }], '#7d5d42', OCT, 0.14), 0, 0, 0)]; if (c.j === 1) l.push(xf(box(0.18, 0.03, CU * 0.9, '#e9bf4a', 0), 0, 0.12, 0)); const m = mesh(l); m.visible = false; site.add(m); return m; });
  const dug = (x, z) => { const q = local(x, z), i = Math.floor((q.u + HU) / CU), j = Math.floor((q.d + HV) / CV); return i >= 0 && i < NU && j >= 0 && j < NV && DIG.uniforms.uDug.value[i * NV + j] > 0.5; };
  const g0 = street.groundY; street.groundY = (x, z) => (dug(x, z) ? -DEEP : g0(x, z));

  // ----- Heavy machinery -----
  const ex = makeExcavator(), EX = { d: -1.5, u: HU + 3.7 }, dump = makeDump(), DU = { d: 5.4, u: HU + 5.4 }, tip = { yaw: 0.9, r: 9, y: 8 }; site.add(ex.group, dump); dump.position.x = DU.d; ex.group.position.x = EX.d;
  const beacon = mesh([xf(cyl(0.16, 0.18, 0.26, 7, '#ff9a1a', 0), 0, 0, 0)], MAT_GLOW, false, false), beacon2 = beacon.clone(); beacon.position.set(-1.02, 2.95, 0.4); ex.turret.add(beacon); beacon2.position.set(0, 3.25, 4); dump.add(beacon2);

  // ----- Barricades, cones, signs: they drop out of the sky -----
  const drops = []; const drop = (o, d, u) => { o.position.set(d, 0, u); kit.add(o); drops.push(o); return o; };
  for (const u of [EAST, WEST]) for (const d of [-5.75, 0, 5.75]) { const b = new THREE.Group(); b.add(mesh([...makeBarricade(), ...makeCone(-2.8, u < 0 ? -0.9 : 0.9), ...makeCone(0, u < 0 ? -1.1 : 1.1)])); if (d === 0) b.add(tag('ROAD CLOSED', 0.62, { color: '#17181a', bg: '#ffffff', border: '#17181a', font: TXT, pad: 34 }, 0, 1.12, u < 0 ? -0.06 : 0.06, u < 0 ? Math.PI : 0)); drop(b, d, u); }
  const fs = new THREE.Group(); fs.add(mesh([...[-2.3, 2.3].map((x) => xf(cyl(0.09, 0.11, 6, 6, '#9aa1a6'), x, 3, 0.1)), xf(box(5.3, 2.7, 0.12, '#17633c'), 0, 4.75, 0)])); fs.add(tag('FREEWAY 101½\nCOMING SOON', 2.6, { color: '#ffffff', bg: '#1f7a4a', border: '#ffffff', font: TXT, pad: 60 }, 0, 4.75, -0.07, Math.PI)); drop(fs, -11.1, EAST - 1.6); { const t = fs.children[1]; t.scale.setScalar(Math.min(1, 5.2 / t.userData.w)); }
  const mb = new THREE.Group(); mb.add(mesh([xf(box(3.1, 1.75, 0.2, '#17181a'), 0, 2.5, 0), xf(cyl(0.08, 0.08, 1.4, 6, '#3a3d42'), 0, 1.1, 0), xf(box(1.5, 0.4, 1.6, ORANGE), 0, 0.6, 0.1), ...wheelZ(0.85, 0.1, 0.3, 0.2), ...wheelZ(-0.85, 0.1, 0.3, 0.2)])); const msgs = ['NEW FREEWAY\n12 LANES', 'EXPECT DELAYS\nUNTIL 2041'].map((s) => { const t = tag(s, 1.5, { color: '#ffb020', bg: '#17181a', font: TXT }, 0, 2.5, -0.12, Math.PI); t.scale.setScalar(Math.min(1, 2.9 / t.userData.w)); mb.add(t); return t; }); drop(mb, 7.2, EAST - 3.1);
  const blink = [0, 1].map((k) => { const l = []; for (const u of [EAST, WEST]) for (const [i, x] of [-7.9, -3.6, -2.2, 2.2, 3.6, 7.9].entries()) if (i % 2 === k) l.push(xf(cyl(0.13, 0.13, 0.1, 8, '#ffb020', 0), x, 1.72, u, 0, Math.PI / 2)); const m = mesh(l, MAT_GLOW, false, false); kit.add(m); return m; });

  // ----- The crew, who mostly watch, and the locals, who do not -----
  const cast = new THREE.Group(), P = {}; site.add(cast); const crewBase = { topColor: ORANGE, vest: '#dff23a', top: 'plain', bottomColor: '#3f5a7d', shoes: 'boots', shoeColor: '#8a5a34' };
  const add = (k, d, u, ry, pose, o) => { const p = makePerson(o); p.pos.set(d, 0, u); p.group.rotation.y = ry; p.home = { d, u, ry }; if (pose) p.pose(pose, 1); cast.add(p.group); P[k] = p; return p; }, crew = (k, d, u, ry, pose, hat, o) => { const p = add(k, d, u, ry, pose, { ...crewBase, hair: 'none', ...o }); p.setCap(hardHat(hat)); return p; };
  crew('ray', 3.1, EAST + 1.2, Math.PI, 'point', '#ffffff', { skin: '#d9a077', beard: '#8f8a84', belly: 0.07, w: 1.18, h: 1.03 }); crew('dale', -3.2, EAST + 1.2, Math.PI, 'hold', YEL, { skin: '#8a5a40', smile: true, h: 1.06 });
  crew('jack', 6.6, EAST + 2.6, 0.5, 'push', YEL, { skin: '#e8b48c', beard: '#4a3228', glasses: '#26211f' }); crew('lean1', -6.4, EAST + 2.4, 0.5, 'hold', YEL, { skin: '#b9805a', belly: 0.05 }); crew('lean2', -5.1, EAST + 2.7, -0.4, 'hold', ORANGE, { skin: '#f1c9a5', smile: true, h: 0.98 });
  add('margot', 1.9, EAST - 1.9, 0.2, 'rage', { fem: true, angry: true, hair: 'bob', hairColor: '#e6c77f', topColor: '#f7f1e2', bottom: 'dress', bottomColor: '#f7f1e2', glasses: '#26211f', shoeColor: '#c9a86c', earrings: '#f2c14e' }); add('preston', 4.4, EAST - 1.7, -0.15, 'rage', { angry: true, hair: 'swoop', hairColor: '#c9c4bc', topColor: '#cfe0ea', vest: '#2f3e55', bottomColor: '#e9e1cf', shoeColor: '#a5683f', w: 1.08 });
  add('bunny', -0.7, EAST - 1.9, 0.1, 'hold', { fem: true, angry: true, hair: 'pony', hairColor: '#f2d98a', topColor: '#ffffff', sleeves: 'none', bottom: 'skirt', bottomColor: '#ffffff', shoeColor: '#f4f4f0', hat: ['#ffffff', '#e8789a'] }); add('chip', -5.2, EAST - 2.1, 0.35, 'phone', { angry: true, hair: 'fade', hairColor: '#4a3228', topColor: '#f2a7b5', sleeves: 'short', bottom: 'shorts', bottomColor: '#2f3e55', shoeColor: '#a5683f' });
  add('dottie', 6, EAST - 3, -0.6, 'rage', { fem: true, angry: true, h: 0.86, hair: 'bun', hairColor: '#f1eee6', topColor: '#b7a6dd', bottom: 'skirt', bottomColor: '#6b5b8a', glasses: '#8a5a34' }); add('skye', -2.7, EAST - 2.3, 0.2, 'hold', { fem: true, angry: true, hair: 'long', hairColor: '#8a5a34', topColor: '#4f8a8b', sleeves: 'none', bottomColor: '#2b2d3a', shoeColor: '#f4f4f0' });
  // Things in hands. Forearm-local: -y is forward and +z is up while the arm is held out.
  const held = (k, list, txt) => { const h = new THREE.Group(); h.add(mesh(list)); if (txt) { const t = textPlane(...txt); t.rotation.x = Math.PI / 2; t.position.set(0, -0.32, 0.98); h.add(t); } P[k].bone('foreR').add(h); };
  const pole = (z0, z1, c = '#c9a36a') => xf(cyl(0.02, 0.02, z1 - z0, 5, c), 0, -0.27, (z0 + z1) / 2, 0, Math.PI / 2), board = (w, h, c) => xf(box(w, 0.03, h, c, 0), 0, -0.29, 0.98);
  held('bunny', [pole(-0.35, 1), board(0.95, 0.56, '#ffffff')], ['NO\nFREEWAY', 0.54, { color: '#c8322b', bg: '#ffffff', font: 'Permanent Marker, cursive' }]); held('skye', [pole(-0.35, 1), board(1, 0.56, '#ffe9a3')], ['NAMA-STAY\nOFF MY ROAD', 0.54, { color: '#27466b', bg: '#ffe9a3', font: 'Permanent Marker, cursive' }]);
  held('dale', [pole(-0.75, 0.75, '#d9dde0'), xf(cyl(0.34, 0.34, 0.03, 8, '#ffffff', 0), 0, -0.29, 0.98, Math.PI / 8)], ['STOP', 0.44, { color: '#fff', bg: '#c8322b', font: TXT }]); for (const k of ['lean1', 'lean2']) held(k, [pole(-0.95, 0.35), xf(box(0.24, 0.03, 0.32, '#9aa1a6'), 0, -0.27, -1.05)]); held('ray', [xf(box(0.06, 0.2, 0.05, YEL), 0, -0.34, 0.04)]);
  const jackh = mesh([xf(cyl(0.09, 0.11, 0.6, 7, YEL), 0, 0.85, 0), xf(box(0.62, 0.07, 0.07, DK), 0, 1.13, 0), xf(cone(0.05, 0.6, 5, '#9aa1a6'), 0, 0.28, 0, 0, Math.PI)]); jackh.position.set(6.6 + Math.sin(0.5) * 0.5, 0, EAST + 2.6 + Math.cos(0.5) * 0.5); cast.add(jackh);

  // ----- Dust -----
  const puffs = Array.from({ length: 18 }, () => ({ t: 9, x: 0, y: 0, z: 0, s: 1, vx: 0, vz: 0 })), dust = new THREE.InstancedMesh(blob(0.5, '#cdb590', 0.2, 0), MAT, puffs.length); dust.frustumCulled = false; site.add(dust); let pi = 0; const Q = new THREE.Quaternion(), V = new THREE.Vector3(), SV = new THREE.Vector3();
  const poof = (d, y, u, n = 6, s = 1) => { for (let i = 0; i < n; i++) Object.assign(puffs[pi++ % puffs.length], { t: Math.random() * -0.1, x: d + rr(-1.4, 1.4) * s, y, z: u + rr(-1, 1) * s, s: rr(1.2, 2.4) * s, vx: rr(-1, 1), vz: rr(-1, 1) }); };

  // ----- State -----
  const S = { on: false, busy: false, dig: null, n: 0, carry: null, line: 0, talkT: 1, beepT: 0, drillT: 0, honkT: 4, fell: false, dropT: -1, t: 0, fill: false, rest: null, pack: null, cue: [], done: !!finished }; const order = [...cells].sort((a, b) => (b.u - a.u) || (a.d - b.d)); site.visible = true;
  const polar = (d, u) => { const a = d - EX.d, b = u - EX.u; return { yaw: Math.atan2(a, -b), r: Math.hypot(a, b) }; }, truckP = polar(DU.d, DU.u - 0.9);
  const goal = (yaw, r, y, dur) => ({ from: { ...tip }, to: { yaw, r, y }, dur, t: 0 });
  function nextDig() {
    const c = S.cell = order[S.fill ? S.n - 1 : S.n], p = polar(c.d, c.u), T = truckP; S.si = 0; S.dig = true;
    S.steps = S.fill ? [goal(T.yaw, T.r, 0, 0.7), goal(T.yaw, T.r, 0, 0.3), goal(p.yaw, p.r, 6.6, 0.85), goal(p.yaw, p.r, 1.35, 0.38), goal(p.yaw, p.r * 0.96, 5, 0.3)] : [goal(p.yaw, p.r, 4.5, 0.75), goal(p.yaw, p.r, 1.35, 0.32), goal(p.yaw, p.r * 0.94, 7.2, 0.6), goal(T.yaw, T.r, 0, 0.75), goal(T.yaw, T.r, 0, 0.3)];
  }
  const cut = (c, gone) => { DIG.uniforms.uDug.value[c.n] = gone ? 1 : 0; soil.setMatrixAt(c.n, gone ? M.makeScale(0, 0, 0) : M.makeTranslation(c.d, 0, c.u)); soil.instanceMatrix.needsUpdate = true; S.n += gone ? 1 : -1; spurt.visible = S.n >= 9; };
  function arrive(i) {
    const c = S.cell, near = site.visible && S.dist < 60;
    if (S.fill) { // top piece off the truck, and down into the very spot it came from
      if (i === 1) { S.carry = slabs[c.n]; S.stack--; dump.userData.dip = 1; if (near) sfx.thud(W(DU.d, DU.u)); }
      if (i === 3) { const p = g.player.pos, l = local(p.x, p.z), under = site.visible && p.y < -0.6 && Math.abs(l.d - c.d) < CV / 2 && Math.abs(l.u - c.u) < CU / 2; S.carry.visible = false; S.carry = null; cut(c, false); poof(c.d, 0.2, c.u, 8, 0.9); if (near) sfx.crunch(W(c.d, c.u)); if (under) { ui.alert('BACK UP TO STREET LEVEL'); sfx.pop(); } }
      return;
    }
    if (i === 1) { poof(c.d, 0.3, c.u, 8, 1); if (near) sfx.crunch(W(c.d, c.u)); cut(c, true); S.carry = slabs[c.n]; S.carry.visible = true; }
    if (i === 4 && S.carry) { S.carry.position.set(DU.d + rr(-0.12, 0.12), 1.95 + (S.stack = (S.stack ?? -1) + 1) * 0.44, DU.u - 0.9 + rr(-0.2, 0.2)); S.carry.rotation.set(0, Math.PI / 2 + rr(-0.14, 0.14), 0); S.carry = null; dump.userData.dip = 1; poof(DU.d, 2.4 + S.stack * 0.44, DU.u - 0.9, 3, 0.6); if (near) sfx.thud(); }
  }
  function digging(dt) {
    if (!S.dig && !S.fill && S.n >= order.length) { // that's the hole. A minute's break, then it all goes back
      if (S.rest === null) { S.rest = REST; S.cue = [...LATER.rest]; S.talkT = 0.6; } tip.y = lerp(tip.y, 6.5 + Math.sin(S.t * 1.3) * 0.2, Math.min(1, dt * 2)); if ((S.rest -= dt) > 0) return; S.fill = true; S.cue = [...LATER.fill]; S.talkT = 0.3;
    }
    if (!S.dig && S.fill && !S.n) { S.go = false; S.pack = 0; S.cue = [...LATER.leave]; S.talkT = 0.4; return; }
    if (!S.dig) nextDig(); const s = S.steps[S.si]; if (!s.t) { s.from = { ...tip }; if (S.fill ? S.si < 2 : S.si >= 3) s.to.y = 5.2 + ((S.stack ?? -1) - (S.fill ? 1 : 0)) * 0.44 - (S.si === (S.fill ? 1 : 4) ? 1.2 : 0); } s.t += dt; const k = smooth(s.t / s.dur); for (const a of ['yaw', 'r', 'y']) tip[a] = lerp(s.from[a], s.to[a], k);
    if (S.carry) { const a = Math.PI - tip.yaw; S.carry.position.set(EX.d + Math.sin(a) * tip.r, tip.y - 1.35, EX.u + Math.cos(a) * tip.r); S.carry.rotation.set(Math.sin(S.t * 5) * 0.07, a, Math.sin(S.t * 4) * 0.09); }
    if (s.t >= s.dur) { arrive(S.si); if (++S.si >= S.steps.length) S.dig = null; }
  }
  const say = (k, text, t = 3.4) => bubble(P[k].group, text, { who: NAMES[k], y: k === 'dottie' ? 1.8 : 2.1, t });

  function close() {
    const B = npcs.block = { a: DIG.s + EAST - 5, b: DIG.s + WEST + 3 }; const q = [0, 0]; for (const t of npcs.traffic) if (t.s > B.a - 9 && t.s < B.b + 9) { const i = t.dir > 0 ? 0 : 1; t.s = i ? B.b + 9 + q[i]++ * 9 : B.a - 9 - q[i]++ * 9; t.v = 0; }
    for (const e of [...npcs.list]) if (e.kind === 'car') npcs.remove(e);
    S.rings = []; S.heavy = []; const ring = (d, u, r, top, l = S.rings) => { const p = W(d, u), c = addCircle(p.x, p.z, r); if (top) c.top = top; l.push(c); }; for (const u of [EAST, WEST]) for (let d = -8.4; d <= 8.4; d += 0.7) ring(d, u, 0.32, 1.45); ring(EX.d, EX.u, 2.5, 0, S.heavy); for (const k of [-3, 0, 3, 5]) ring(DU.d, DU.u + k, 1.45, 0, S.heavy); ring(7.2, EAST - 3.1, 0.9); for (const d of [-8.8, -13.4]) ring(d, EAST - 1.6, 0.2);
    // Nobody gets paved over by the arriving fleet
    const p = g.player.pos, l = local(p.x, p.z); if (l.u > EAST - 5 && l.u < WEST + 2 && Math.abs(l.d) < 9) { const v = W(l.d >= 0 ? 10.6 : -10.6, l.u); p.x = v.x; p.z = v.z; }
  }
  // ----- Packing up: the barricades go back where they came from, everybody walks off, and the machines drive away down the road -----
  const CREW = ['ray', 'dale', 'jack', 'lean1', 'lean2'], motor = { g: { position: new THREE.Vector3() }, v: 6 }, tail = { dir: 1, s: 0 }; let rigs = null;
  function drive(m, dt) { // along the road from where it stood, easing over into the westbound lane
    m.v = Math.min(7.5, m.v + 1.9 * dt); m.go += m.v * dt; const u = m.u0 + m.go, k = smooth(clamp(m.go / 17, 0, 1)), q = R.at(DIG.s + u, lerp(m.d0, -2.35, k)), l = local(q.x, q.z), px = m.o.position.x, pz = m.o.position.z; if (!m.off) { const a = R.at(DIG.s + m.u0, m.d0), b = local(a.x, a.z); m.off = [m.d0 - b.d, m.u0 - b.u]; }
    m.o.position.x = l.d + m.off[0] * (1 - k); m.o.position.z = l.u + m.off[1] * (1 - k); const dx = m.o.position.x - px, dz = m.o.position.z - pz; if (Math.hypot(dx, dz) > 1e-4) m.o.rotation.y += (Math.atan2(dx, dz) - m.o.rotation.y) * Math.min(1, dt * 5);
    const w = W(m.o.position.x, m.o.position.z), p = g.player.pos, a = G.rotation.y + m.o.rotation.y, ex2 = p.x - w.x, ez = p.z - w.z, f = ex2 * Math.sin(a) + ez * Math.cos(a), s = ex2 * Math.cos(a) - ez * Math.sin(a); if (g.control && !g.grace && !g.world && p.y < 1.6 && Math.abs(s) < m.hw + 0.25 && Math.abs(f) < m.half + 0.2) g.flatten('works');
    m.w = w; if (Math.hypot(ex2, ez) > 100 || DIG.s + u > R.length - 8) m.o.visible = false;
  }
  const open = () => { if (!npcs.block) return; npcs.block = null; npcs.stops.push(tail); };
  function packing(dt) {
    const t = S.pack += dt; if (t > 1 && S.rings.length) { S.rings.forEach(removeCircle); S.rings = []; blink.forEach((b) => kit.remove(b)); sfx.whoosh(W(0, EAST)); }
    drops.forEach((o, i) => { const q = t - 1 - i * 0.13; if (q > 0) { if (!o.userData.up) { o.userData.up = 1; poof(o.position.x, 0.2, o.position.z, 2, 0.7); } o.position.y = 16 * q * q; if (o.position.y > 26) o.visible = false; } }); jackh.position.y = t > 1 ? 16 * (t - 1) ** 2 : jackh.position.y;
    let inn = true; for (const k in P) {
      const a = P[k]; if (!a.group.visible) continue; const crew = CREW.includes(k), side = Math.sign(a.home.d) || 1; a.way ||= crew ? [[2.4, 3], [DU.d - 2.5, DU.u + 4]] : [[side * 11.4, a.home.u - 2.5], [side * 11.4, a.home.u - 60]]; if (crew) inn = false; if (t < 1.2) { a.pose(null); a.update(dt, 0); continue; }
      const [x, z] = a.way[0], dx = x - a.pos.x, dz = z - a.pos.z, l = Math.hypot(dx, dz), v = crew ? 3.9 : 1.8; if (l < 0.35) { a.way.shift(); if (!a.way.length) a.group.visible = false; continue; } let da = (Math.atan2(dx, dz) - a.group.rotation.y) % 6.283; if (da > 3.142) da -= 6.283; if (da < -3.142) da += 6.283; a.group.rotation.y += da * Math.min(1, dt * 8); a.pos.x += dx / l * v * dt; a.pos.z += dz / l * v * dt; a.pos.y = 0; a.update(dt, v);
      if (!crew) { const w = W(a.pos.x, a.pos.z); if (Math.hypot(w.x - g.player.pos.x, w.z - g.player.pos.z) > 45) a.group.visible = false; }
    }
    if (t > 1) { const k = 1 - Math.exp(-dt * 1.4); tip.yaw = lerp(tip.yaw, Math.PI, k); tip.r = lerp(tip.r, 7.5, k); tip.y = lerp(tip.y, 5, k); } if (!rigs && !inn && t < 16) return;
    if (!rigs) { S.heavy.forEach(removeCircle); S.heavy = []; sfx.cardoor(W(DU.d, DU.u)); rigs = [{ o: dump, d0: DU.d, u0: DU.u, hw: 1.45, half: 6 }, { o: ex.group, d0: EX.d, u0: EX.u, hw: 2, half: 2.8 }].map((m) => ({ ...m, go: 0, v: 0 })); g.motors?.push(motor); sfx.honk(W(DU.d, DU.u)); }
    if (dump.visible) drive(rigs[0], dt); if (ex.group.visible && rigs[0].go > 19) { drive(rigs[1], dt); tail.s = DIG.s + rigs[1].u0 + rigs[1].go - 7; if (rigs[1].go > WEST - EX.u + 8) open(); } motor.g.position.copy((ex.group.visible && rigs[1].w) || rigs[0].w); if (!dump.visible && !ex.group.visible) leave();
  }
  // The road's the way it was, and stays that way for the rest of the trip
  function leave() {
    S.rings.forEach(removeCircle); S.heavy.forEach(removeCircle); S.rings = []; S.heavy = []; npcs.block = null; const i = npcs.stops.indexOf(tail), j = g.motors?.indexOf(motor) ?? -1; if (i >= 0) npcs.stops.splice(i, 1); if (j >= 0) g.motors.splice(j, 1);
    S.on = false; S.done = true; site.visible = false; g.trip?.write?.();
  }

  // Skip: straight to the end of the scene, with everything where it would have been
  const offer = (on) => { el.skip.textContent = on ? (g.input.touch ? 'Skip' : 'Skip (X)') : 'Skip intro'; el.skip.style.display = on ? 'block' : 'none'; el.skip.onclick = on ? () => { el.skip.blur(); S.cut = true; } : null; };
  addEventListener('keydown', (e) => { if (S.busy && !g.menu?.on && ['KeyX', 'Enter'].includes(e.code)) { S.cut = true; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  async function pullUp() {
    S.on = S.busy = true; S.cut = false; g.control = false; offer(true); const shot = (d, fn) => (S.cut ? null : g.shot(d, (k, t, dt) => { fn(k, t, dt); return S.cut; })), talk = (...a) => { if (!S.cut) say(...a); }; const obj = g.objective, via = g.via; g.setObjective(null); const c = g.camera, cam = (d, y, u, ld, ly, lu, f = 50) => { c.fov = c.aspect < 1 ? f * 1.35 : f; c.position.copy(W(d, u, y)); c.lookAt(W(ld, lu, ly)); }; ui.bars(true); close(); site.visible = true; kit.visible = cast.visible = false; S.roll = 1;
    await shot(0.05, () => cam(-6.5, 1, -2, 1, 2, 40)); ui.alert('IS THAT AN EXCAVATOR?!');
    await shot(3, (k, t, dt) => { const e = 1 - (1 - k) ** 2.4; ex.group.position.z = lerp(EX.u + 62, EX.u, e); dump.position.z = lerp(DU.u + 48, DU.u, Math.min(1, e * 1.06)); S.roll = 1 - k; S.beepT -= dt; if (S.beepT < 0) { S.beepT = 0.75; sfx.reverse(); } cam(-6.5 + k * 1.2, 1 + k * 0.5, -3.5 - k * 2, 1.5, 2.2 + k * 0.8, lerp(34, 12, e), 52); c.rotation.z += Math.sin(t * 40) * 0.0035 * e; }); S.roll = 0; ex.group.position.z = EX.u; dump.position.z = DU.u;
    kit.visible = cast.visible = true; S.dropT = 0; await shot(1.9, (k) => cam(6.4 - k * 1.2, 2.5, EAST - 10.5, -0.6, 1.7, EAST) /* on the road side of the street trees */);
    talk('ray', LINES[0][1], 3.1); S.go = true; await shot(3.1, (k) => cam(1 + k * 0.4, 1.75, EAST - 1.7 + k * 0.3, 2.4, 2.3 - k * 0.2, EAST + 5, 58));
    talk('margot', LINES[1][1], 2.6); await shot(2.6, (k) => cam(0.4 - k * 0.5, 1.6, EAST + 1.3, 1.6, 1.5, EAST - 3, 58));
    offer(false); if (S.cut) { hush(); clearBubbles(); S.dropT = -1; drops.forEach((o) => { o.position.y = 0; o.userData.hit = 1; }); g.cut(0.3); }
    S.line = 2; S.talkT = 1.2; ui.bars(false); if (!g.objective) g.setObjective(obj, via); /* unless a new task gave you somewhere to be meanwhile */ g.snap = true; g.control = true; S.busy = false; npcs.visits?.bring('jason', g); // a city planner happens to be walking by
  }

  function update(dt) {
    const p = g.player.pos, ps = R.project(p.x, p.z).s, l = local(p.x, p.z); S.dist = Math.hypot(l.u, l.d); S.t += dt;
    if (!S.on) { site.visible = false; if (!S.done && g.control && g.outside && !g.world && !g.shotFn && !g.flat && !g.sorry && !g.air && Math.abs(ps - DIG.s) < TRIG && Math.abs(l.d) < 26) pullUp(); return; }
    site.visible = g.outside && !g.world && (S.busy || S.dist < 170); if (!site.visible) { if (S.pack !== null) leave(); else if (S.go) { digging(dt); } return; } // the job goes on while you're away
    if (S.pack !== null) packing(dt); if (!S.on) return;
    const on = Math.sin(S.t * 9) > 0; blink[0].visible = on; blink[1].visible = !on; beacon.visible = beacon2.visible = Math.sin(S.t * 14) > -0.3; msgs[0].visible = S.t % 5 < 2.5; msgs[1].visible = !msgs[0].visible;
    if (S.dropT >= 0) { S.dropT += dt; drops.forEach((o, i) => { const t = S.dropT - i * 0.13, h = t < 0 ? 14 : t < 0.32 ? 14 * (1 - (t / 0.32) ** 2) : Math.abs(Math.sin((t - 0.32) * 11)) * Math.exp(-(t - 0.32) * 6) * 0.7; o.position.y = h; if (t >= 0.32 && !o.userData.hit) { o.userData.hit = 1; sfx.thud(W(o.position.x, o.position.z)); poof(o.position.x, 0.2, o.position.z, 2, 0.7); } }); if (S.dropT > 3) { S.dropT = -1; drops.forEach((o) => { o.position.y = 0; }); } }
    if (S.go) digging(dt); else if (S.pack === null) { tip.y = 8 + Math.sin(S.t * 3) * 0.15 * S.roll; } ex.reach(tip.yaw, tip.r, tip.y);
    const dip = dump.userData.dip = Math.max(0, (dump.userData.dip || 0) - dt * 3); dump.position.y = -Math.sin(dip * Math.PI) * 0.12; if (spurt.visible) spurt.scale.set(1, 0.85 + Math.sin(S.t * 17) * 0.18, 1);
    puffs.forEach((q, i) => { q.t += dt; const k = clamp(q.t / 1.1, 0, 1), s = q.t > 1.1 || q.t < 0 ? 0 : Math.sin(k * Math.PI) * q.s; q.x += q.vx * dt; q.z += q.vz * dt; dust.setMatrixAt(i, M.compose(V.set(q.x, q.y + k * 1.4, q.z), Q, SV.setScalar(s))); }); dust.instanceMatrix.needsUpdate = true;
    if (S.pack === null && (S.dist < 75 || S.busy)) {
      for (const k in P) { const a = P[k], w = W(a.home.d, a.home.u); a.update(dt, 0); if (k === 'margot' || k === 'preston' || k === 'dottie') a.pos.y = Math.abs(Math.sin(S.t * 7 + a.home.d)) * 0.07; const dx = p.x - w.x, dz = p.z - w.z, m = Math.hypot(dx, dz) || 1; if (m < 0.75 && g.control && p.y < 1.2) { p.x += dx / m * (0.75 - m); p.z += dz / m * (0.75 - m); } }
      const v = Math.sin(S.t * 90) * 0.035; jackh.position.y = v; P.jack.pos.y = v * 0.7; P.jack.bone('head').rotation.z = v * 2.5; P.lean1.bone('head').rotation.x = 0.12; P.ray.bone('head').rotation.y = Math.sin(S.t * 0.9) * 0.5;
    }
    if (S.busy || !g.control) return;
    S.drillT -= dt; if (S.pack === null && S.drillT < 0 && S.dist < 34) { S.drillT = rr(4, 8); sfx.drill(W(P.jack.home.d, P.jack.home.u)); } S.honkT -= dt; if (S.pack === null && S.honkT < 0 && S.dist < 50) { S.honkT = rr(9, 17); sfx.honk(W(rr(-3, 3), EAST + 9)); }
    S.talkT -= dt; if (S.talkT < 0 && Math.hypot(l.u - EAST, l.d) < 24) { const quip = S.cue.shift() || (S.fill ? null : LINES[S.line++ % LINES.length]); if (!quip) S.talkT = 9; else { const [k, t] = quip; S.talkT = Math.max(3.7, spokenTime(t, NAMES[k]) + 0.5); say(k, t); } }
    if (p.y < -1.4 && !S.fell) { S.fell = true; ui.alert('YOU FELL IN THE FREEWAY'); say('ray', 'Hey! You’re standing in the fast lane!'); S.talkT = 4; } else if (p.y > -0.1) S.fell = false;
  }
  return { update, state: S, W, spot: (d, u) => { const v = W(d, u); return { x: v.x, z: v.z }; }, east: EAST };
}
