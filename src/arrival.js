// How every trip begins: an old yellow cab comes round the Olive Mill roundabout, down Coast Village Road, swings a U-turn
// at Lucky's, and you climb out of the back. Everything runs off one timetable, so the motion is the same at any frame rate.
import * as THREE from 'three';
import { box, cyl, ico, cone, xf, paint, lerp, smooth, clamp, mesh, textPlane, MAT_SHINY, MAT_GLOW, MAT } from './geo.js';
import { makeCar, addCar } from './cars.js';
import { hull, panel, both, strut } from './exotics.js';
import { makePerson, seatY } from './people.js';
import { handGeo, armGeo } from './hand.js';
import { ui } from './ui.js';
import { sfx } from './audio.js';
import { laneD } from './signs.js';
import { hush, spokenTime } from './voices.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), Y = '#f7b916', INK = '#17181b', CH = '#dfe3e6', GLASS = '#1d2830', HP = Math.PI / 2;
const RY = (q) => xf(q, 0, 0, 0, -HP); // cars are drawn nose toward +x, and face +z once assembled
const HOOD = [[2.38, [0.66, 0.42], [0.84, 0.5], [0.84, 0.8], [0.66, 0.88], [0, 0.93]], [2.1, [0.75, 0.34], [0.93, 0.44], [0.94, 0.86], [0.76, 0.97], [0, 1.02]], [1.4, [0.78, 0.32], [0.95, 0.44], [0.96, 0.9], [0.78, 1.0], [0, 1.1]], [0.95, [0.78, 0.32], [0.95, 0.44], [0.95, 0.94], [0.82, 1.03], [0, 1.11]]];
const BODY = [...HOOD, [0, [0.78, 0.32], [0.94, 0.44], [0.95, 0.96], [0.87, 1.04], [0, 1.05]], [-1.2, [0.78, 0.32], [0.95, 0.44], [0.96, 0.96], [0.86, 1.04], [0, 1.05]], [-1.65, [0.78, 0.32], [0.97, 0.44], [0.97, 0.92], [0.82, 1.02], [0, 1.07]], [-2.25, [0.76, 0.36], [0.93, 0.46], [0.93, 0.84], [0.76, 0.93], [0, 0.99]], [-2.55, [0.64, 0.44], [0.83, 0.52], [0.81, 0.76], [0.62, 0.83], [0, 0.87]]];

// Whitewall tyre with a full chrome moon cap
const wheel = (r, w = 0.24) => [xf(cyl(r, r, w, 18, '#1a1b1d', 0.06), 0, 0, 0, 0, HP), ...[1, -1].flatMap((f) => [xf(cyl(r * 0.84, r * 0.84, 0.012, 20, '#f1eee6', 0.02), 0, 0, f * w / 2, 0, HP), xf(cyl(r * 0.7, r * 0.7, 0.016, 18, '#1f2022', 0.04), 0, 0, f * (w / 2 + 0.002), 0, HP), xf(cyl(r * 0.62, r * 0.62, 0.03, 16, CH, 0.06), 0, 0, f * (w / 2 + 0.006), 0, HP), xf(cyl(f > 0 ? r * 0.2 : r * 0.5, f > 0 ? r * 0.5 : r * 0.2, 0.05, 12, '#c4c9cd', 0.08), 0, 0, f * (w / 2 + 0.036), 0, HP)])];

addCar('cab', { hw: 0.97, r: 0.38, wx: [1.45, -1.45], wheel: (r) => { const l = wheel(r); return l[0]; },
  body: () => [hull(BODY, Y, 0.03),
    hull([[1.0, [0.8, 1.02], [0.76, 1.04], [0, 1.1]], [0.52, [0.855, 1.02], [0.7, 1.56], [0, 1.62]], [-0.9, [0.86, 1.02], [0.71, 1.59], [0, 1.65]], [-1.36, [0.84, 1.02], [0.66, 1.52], [0, 1.57]], [-1.82, [0.78, 1.0], [0.6, 1.05], [0, 1.09]]], GLASS, 0.03),
    hull([[0.62, [0.7, 1.52], [0.63, 1.6], [0, 1.66]], [0.3, [0.74, 1.56], [0.67, 1.67], [0, 1.73]], [-0.95, [0.75, 1.58], [0.67, 1.69], [0, 1.75]], [-1.46, [0.67, 1.48], [0.6, 1.59], [0, 1.65]]], Y, 0.03),
    ...both((s) => [strut([1.02, 1.04, s * 0.8], [0.56, 1.58, s * 0.7], 0.065, Y), strut([-0.08, 1.02, s * 0.872], [-0.08, 1.6, s * 0.725], 0.08, Y), panel([[-1.12, 1.03, s * 0.872], [-1.86, 1.03, s * 0.79], [-1.44, 1.56, s * 0.678], [-1.2, 1.6, s * 0.72]], Y),
      // Black and white checkers down the side, chrome along the sill and the belt
      ...Array.from({ length: 40 }, (_, i) => { const x = 1.98 - i * 0.1; return ((q) => xf(box(0.1, 0.075, 0.03, q, 0), x, 0.775 + (i % 2) * 0.075, s * 0.948))(INK); }), ...Array.from({ length: 40 }, (_, i) => xf(box(0.1, 0.075, 0.028, '#f6f3ea', 0), 1.98 - i * 0.1, 0.85 - (i % 2) * 0.075, s * 0.948)),
      xf(box(2.86, 0.028, 0.03, CH), -0.42, 1.035, s * 0.868), xf(box(3.0, 0.05, 0.05, CH), 0, 0.37, s * 0.9), ...[0.86, -0.08, -1.08].map((x) => xf(box(0.012, 0.52, 0.02, '#8a6410'), x, 0.7, s * 0.945)), ...[0.06, -0.94].map((x) => xf(box(0.17, 0.028, 0.045, CH), x, 0.955, s * 0.955)), xf(cyl(0.052, 0.052, 0.1, 9, CH), 0.86, 1.14, s * 0.97, 0, 0, HP), xf(box(0.02, 0.1, 0.02, CH), 0.86, 1.08, s * 0.93), xf(cyl(0.045, 0.045, 0.02, 9, '#93a5b1'), 0.805, 1.14, s * 0.97, 0, 0, HP),
      // Round headlights in chrome rings, bullet indicators, bumper guards, round tail lights
      xf(cyl(0.155, 0.17, 0.12, 14, CH), 2.36, 0.72, s * 0.67, 0, 0, -HP), xf(cyl(0.05, 0.03, 0.09, 8, '#f0861c'), 2.4, 0.5, s * 0.7, 0, 0, -HP), xf(box(0.09, 0.3, 0.09, CH), 2.6, 0.45, s * 0.42), xf(box(0.09, 0.28, 0.09, CH), -2.68, 0.47, s * 0.42), xf(cyl(0.105, 0.105, 0.05, 12, CH), -2.5, 0.68, s * 0.68, 0, 0, HP),
      ...[1.45, -1.45].flatMap((x) => [xf(cyl(0.435, 0.435, 0.2, 16, '#0e0f11', 0), x, 0.38, s * 0.865, 0, HP), ...Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) / 8 * Math.PI * 1.04 - 0.06; return xf(box(0.2, 0.05, 0.16, Y, 0.04), x + Math.cos(a) * 0.435, 0.38 + Math.sin(a) * 0.435, s * 0.92, 0, 0, a + HP); })])]),
    // Grille, bumpers, hood ornament, roof light base, aerial
    xf(box(0.06, 0.28, 0.98, '#26282b'), 2.4, 0.7, 0), ...[0, 1, 2, 3, 4].map((i) => xf(box(0.05, 0.026, 1.0, CH), 2.43, 0.59 + i * 0.055, 0)), ...[0.5, -0.5].map((z) => xf(box(0.06, 0.32, 0.05, CH), 2.42, 0.7, z)), xf(box(0.06, 0.05, 1.04, CH), 2.42, 0.86, 0), xf(box(0.12, 0.13, 1.84, CH), 2.54, 0.42, 0), xf(box(0.12, 0.13, 1.8, CH), -2.62, 0.45, 0), xf(box(0.3, 0.03, 0.035, CH), 1.95, 1.055, 0), xf(cone(0.03, 0.12, 5, CH), 2.12, 1.075, 0, 0, 0, -HP), xf(box(0.34, 0.05, 0.74, '#8a6410'), -0.22, 1.755, 0), xf(cyl(0.008, 0.008, 0.62, 5, '#33363a'), 0.72, 1.36, 0.74, 0, 0, 0.18), xf(box(0.6, 0.012, 0.03, CH), -2.0, 1.04, 0, 0, 0, 0.12)],
  lights: [], glow: () => [xf(box(0.26, 0.2, 0.66, '#fff1c4', 0), -0.22, 1.87, 0), ...both((s) => [xf(cyl(0.125, 0.125, 0.05, 14, '#fff4d4', 0), 2.42, 0.72, s * 0.67, 0, 0, -HP), xf(cyl(0.08, 0.08, 0.05, 12, '#c4241a', 0), -2.53, 0.68, s * 0.68, 0, 0, HP)])] });

export function makeCab(look) {
  const cab = makeCar('cab', Y), { inner } = cab, put = (t, h, o, x, y, z, ry) => { const m = textPlane(t, h, { font: '"Barlow Condensed", Arial, sans-serif', weight: 800, pad: 4, ...o }); m.position.set(-z, y, x); m.rotation.y = ry; inner.add(m); return m; };
  // Real wheels: each on its own, and the front pair steers
  const axles = cab.spin.splice(0); for (const a of axles) inner.remove(a); const steer = []; for (const x of [1.45, -1.45]) for (const s of [1, -1]) { const w = new THREE.Group(), t = new THREE.Group(); w.add(mesh(wheel(0.38).map(RY), MAT_SHINY)); t.position.set(s * 0.875, 0.38, x); t.add(w); inner.add(t); cab.spin.push(w); if (x > 0) steer.push(t); }
  const outside = [...inner.children]; for (const f of [1, -1]) put('TAXI', 0.17, { color: '#16171a', pad: 2 }, -0.22 + f * 0.134, 1.872, 0, f > 0 ? 0 : Math.PI); for (const s of [1, -1]) { put('TAXI', 0.2, { color: '#16171a', pad: 0 }, 0.42, 0.62, s * 0.968, -s * HP); put('$94 TO ANYWHERE', 0.085, { color: '#16171a', pad: 0 }, -0.58, 0.62, s * 0.968, -s * HP); } put('805 TAXI', 0.13, { color: '#24357f', bg: '#f4f4f0', pad: 9, border: '#c33' }, -2.69, 0.62, 0, Math.PI); put('805 TAXI', 0.13, { color: '#24357f', bg: '#f4f4f0', pad: 9, border: '#c33' }, 2.61, 0.55, 0, 0);
  const brake = mesh(both((s) => [RY(xf(cyl(0.1, 0.1, 0.06, 12, '#ff5a3c', 0), -2.54, 0.68, s * 0.68, 0, 0, HP))]), MAT_GLOW, false, false); brake.visible = false; inner.add(brake); outside.push(...inner.children.filter((c) => !outside.includes(c) && c !== brake));

  // ----- The back seat, and everything you can see from it -----
  const room = new THREE.Group(), VIN = '#6b2f27', TRIM = '#2b2624', LINER = '#d8cbab'; room.visible = false; inner.add(room);
  const bench = (x, y, h, rake, w = 1.56) => [xf(box(0.17, h, w, VIN, 0.05), x, y, 0, 0, 0, rake), xf(cyl(0.085, 0.085, w, 8, '#7a382e', 0.05), x + Math.sin(-rake) * h / 2, y + h / 2, 0, 0, HP), ...Array.from({ length: 11 }, (_, i) => xf(box(0.19, h * 0.94, 0.012, '#4d211b'), x, y, -w / 2 + (i + 0.5) * w / 11, 0, 0, rake))];
  const door = (s) => [xf(box(1.0, 0.62, 0.05, TRIM, 0.05), -0.58, 0.72, s * 0.9), xf(box(0.92, 0.3, 0.03, VIN, 0.05), -0.58, 0.84, s * 0.868), xf(box(1.0, 0.04, 0.08, CH), -0.58, 1.03, s * 0.885), xf(box(0.4, 0.06, 0.09, '#4d211b'), -0.66, 0.8, s * 0.83), xf(box(0.17, 0.03, 0.035, CH), -0.3, 0.93, s * 0.835), xf(box(0.03, 0.14, 0.03, CH), -0.85, 0.7, s * 0.84, 0, 0, 0.5), xf(ico(0.028, 0, '#1c1c1e'), -0.89, 0.63, s * 0.82), strut([-0.12, 1.03, s * 0.885], [-0.12, 1.57, s * 0.74], 0.05, Y), strut([-1.06, 1.03, s * 0.885], [-1.12, 1.57, s * 0.73], 0.05, Y), strut([-0.12, 1.57, s * 0.74], [-1.12, 1.57, s * 0.73], 0.045, Y)];
  const l = [hull(HOOD, Y, 0.03), xf(box(0.3, 0.03, 0.035, CH), 1.95, 1.055, 0), xf(cone(0.03, 0.12, 5, CH), 2.12, 1.075, 0, 0, 0, -HP), ...bench(0.12, 0.86, 0.6, 0.12), ...bench(-1.12, 0.92, 0.72, 0.2), xf(box(0.56, 0.2, 1.56, VIN, 0.05), 0.42, 0.58, 0), xf(box(0.6, 0.2, 1.56, VIN, 0.05), -0.82, 0.56, 0), xf(box(2.6, 0.04, 1.7, '#241f1d'), -0.1, 0.36, 0),
    xf(box(0.34, 0.16, 1.62, TRIM, 0.05), 0.98, 1.0, 0, 0, 0, -0.1), xf(box(0.03, 0.05, 1.6, CH), 0.8, 1.0, 0), xf(box(0.02, 0.1, 0.34, '#efe6cd'), 0.8, 1.055, -0.42), ...[-0.5, -0.42, -0.34].map((z) => xf(box(0.01, 0.05, 0.008, '#b3261f'), 0.787, 1.05, z, 0.3)), xf(paint(new THREE.TorusGeometry(0.2, 0.016, 6, 18), '#1d1a19', 0.04), 0.62, 1.06, -0.42, HP, 0, 0).applyMatrix4(new THREE.Matrix4()), strut([0.62, 1.06, -0.42], [0.86, 0.96, -0.42], 0.035, '#1d1a19'), xf(box(0.02, 0.03, 0.38, CH), 0.615, 1.06, -0.42),
    // Roof lining, windscreen frame, pillars, the front doors and the far rear one
    xf(box(1.95, 0.03, 1.5, LINER, 0.03), -0.42, 1.635, 0), xf(box(0.07, 0.06, 1.5, TRIM), 0.57, 1.595, 0), ...both((s) => [strut([1.02, 1.03, s * 0.8], [0.56, 1.6, s * 0.7], 0.065, TRIM), xf(box(0.96, 0.62, 0.05, TRIM, 0.05), 0.42, 0.72, s * 0.9), xf(box(0.96, 0.04, 0.08, CH), 0.42, 1.03, s * 0.885), strut([-0.05, 1.03, s * 0.885], [-0.05, 1.6, s * 0.745], 0.07, TRIM), strut([0.56, 1.59, s * 0.715], [-1.3, 1.6, s * 0.735], 0.06, LINER), panel([[-1.14, 1.0, s * 0.872], [-1.7, 1.0, s * 0.79], [-1.4, 1.62, s * 0.69], [-1.18, 1.62, s * 0.73]], LINER)]), ...door(-1),
    // The mirror with a palm tree hanging off it, and the meter
    strut([0.56, 1.6, 0], [0.54, 1.53, 0], 0.02, CH), xf(box(0.03, 0.075, 0.27, '#1d1a19'), 0.53, 1.5, 0), xf(box(0.012, 0.058, 0.25, '#8fa6b4'), 0.512, 1.5, 0), xf(box(0.15, 0.17, 0.3, '#1c1d20', 0.04), 0.74, 1.15, 0.12), xf(box(0.012, 0.082, 0.25, '#3a0b08'), 0.662, 1.17, 0.12), xf(cyl(0.012, 0.012, 0.1, 6, CH), 0.74, 1.27, 0.22), xf(box(0.05, 0.05, 0.1, '#b3261f'), 0.74, 1.33, 0.22), xf(box(0.014, 0.2, 0.34, '#f4efe2'), 0.012, 0.98, 0.36, 0, 0, 0.12)];
  room.add(mesh(l.map(RY), MAT, true, true)); const tag = (t, h, x, y, z, o) => { const m = textPlane(t, h, { font: '"Barlow Condensed", Arial, sans-serif', weight: 700, pad: 0, ...o }); m.position.set(-z, y, x); m.rotation.set(-0.12, Math.PI, 0, 'YXZ'); room.add(m); }; tag('$94.00', 0.078, 0.653, 1.172, 0.12, { color: '#ff4a32' }); tag('NO SURFBOARDS', 0.05, -0.002, 1.018, 0.36, { color: '#1c1d20' }); tag('NO SAND · NO REFUNDS', 0.038, 0.001, 0.945, 0.36, { color: '#b3261f' });
  const D = new THREE.Group(); D.position.set(-0.9, 0, -0.1); { const m = mesh([...door(1), xf(box(1.0, 0.66, 0.03, Y, 0.03), -0.58, 0.7, 0.935), ...Array.from({ length: 10 }, (_, i) => xf(box(0.1, 0.075, 0.012, INK, 0), -0.13 - i * 0.1, 0.775 + (i % 2) * 0.075, 0.955)), xf(box(0.17, 0.028, 0.045, CH), -0.94, 0.95, 0.96)].map((q) => xf(RY(q), 0.9, 0, 0.1)), MAT, true, true); D.add(m); } room.add(D);
  const palm = new THREE.Group(); palm.add(mesh([xf(cyl(0.003, 0.003, 0.13, 4, '#e9e2cf'), 0, -0.065, 0), xf(box(0.012, 0.09, 0.006, '#8a5a35'), 0, -0.18, 0, 0, 0, 0.1), ...[0, 1, 2, 3, 4].map((i) => xf(cone(0.012, 0.075, 3, '#2f8f4a'), Math.cos(i * 0.785) * 0.03, -0.128 + Math.sin(i * 0.785) * 0.018, 0, 0, 0, i * 0.785 - HP))], MAT, false, false)); palm.position.set(0, 1.48, 0.51); room.add(palm);
  // Up front: flat cap, moustache, forty years of this
  const him = makePerson({ skin: '#d9a07a', hair: 'short', hairColor: '#8d8a86', topColor: '#6f7f5c', sleeves: 'short', bottomColor: '#3a3c44',  belly: 0.25, h: 0.9 }); him.pose('drive', 1); him.group.position.set(0.42, seatY(him, 0.68) + 0.2, 0.3); room.add(him.group); { const c = mesh([xf(cyl(0.165, 0.19, 0.075, 9, '#4a4640', 0.08), 0, 0.3, -0.015, 0, -0.1), xf(box(0.2, 0.022, 0.12, '#3d3a35', 0.05), 0, 0.272, 0.17, 0, 0.2), ...[1, -1].map((s) => xf(box(0.062, 0.03, 0.03, '#a3a09b', 0.08), s * 0.03, 0.112, 0.158, 0, 0, s * -0.32))], MAT, false, false); him.bone('head').add(c); }
  // Your own arm, for the door
  const bare = look.sleeves === 'short' || look.sleeves === 'none' || look.shuka, arm = new THREE.Group(), hand = mesh([...handGeo(look.skin), ...armGeo({ skin: look.skin, sleeve: bare ? null : look.topColor, cuff: look.cuff }, 0.5)], MAT, false, false); hand.quaternion.setFromEuler(new THREE.Euler(0, 0, Math.PI)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(HP, 0, 0))); arm.add(hand); arm.scale.setScalar(1.15); arm.visible = false;
  return Object.assign(cab, { room, door: D, palm, him, arm, steer, brake, within(on) { room.visible = on; for (const o of outside) o.visible = !on || steer.includes(o); } });
}

// ----- The timetable -----
function plan(street) {
  const R = street.road, W = street.east.routes.west[0], P = R.constructor, pts = [], q = (s, d) => { const e = R.at(s, d); pts.push([e.x, e.z]); };
  for (let s = -92; s < 40; s += 2.5) { const e = W.at(s); pts.push([e.x, e.z]); } for (let s = 46; s <= 72; s += 4) q(s, -laneD(s)); q(76, -2.7); q(79.5, -4.4); const r = 4.55, sc = 84.5, dc = -1.5; for (let a = 0.12; a < Math.PI; a += 0.3) q(sc + Math.sin(a) * r, dc - Math.cos(a) * r); q(83, 3.02); q(80.5, 3.0); const stop = street.near(6.1); q(stop + 0.2, 3.0); q(stop - 5, 3.0);
  const path = new P(pts, 0.5), find = (x, z, from = 0) => { let b = 1e9, u = 0; for (let k = from; k < path.length; k += 0.25) { const e = path.at(k), d = Math.hypot(e.x - x, e.z - z); if (d < b) { b = d; u = k; } } return u; }, mark = (s, d) => { const e = R.at(s, d); return find(e.x, e.z); };
  const end = path.length - 5.05, uRoad = mark(46, -2.1), uTurn = mark(78, -3.6), a0 = find(121.4, -4), V = (u) => { let v = lerp(10.2, 13.6, smooth((u - uRoad + 26) / 24)); v = lerp(v, 5.6, smooth((u - uTurn + 21) / 21)); return Math.min(v, Math.sqrt(2 * 3.1 * Math.max(0, end - u)) + 0.05); };
  const T = [a0], H = 1 / 240; for (let u = a0; u < end - 0.01; ) { u = Math.min(end, u + V(u) * H); T.push(u); } const dur = T.length * H, U = (t) => { const f = clamp(t / H, 0, T.length - 1.001), i = Math.floor(f); return lerp(T[i], T[i + 1], f - i); }, when = (u) => T.findIndex((k) => k >= u) * H;
  // Front and back wheels both follow the path, so the nose swings the way a real car's does
  const pose = (u) => { const f = path.at(Math.min(path.length - 0.01, u + 1.4)), b = path.at(Math.max(0, u - 1.4)); return { x: (f.x + b.x) / 2, z: (f.z + b.z) / 2, a: Math.atan2(f.x - b.x, f.z - b.z) }; }, bend = (u) => { const a = pose(u - 1), b = pose(u + 1); return Math.atan2(Math.sin(b.a - a.a), Math.cos(b.a - a.a)) / 2; };
  return { path, U, V, dur, pose, bend, when, uRoad, uTurn, end, a0 };
}

export async function dropOff(g) {
  const { street, player, camera, npcs } = g, cab = g.cab, start = street.places.playerStart, P = plan(street), motor = { g: cab.group, v: 11 }, R = street.road, tall = () => (camera.aspect < 0.9 ? 1.32 : camera.aspect < 1.3 ? 1.12 : 1);
  // Skip: straight to the sidewalk, paid up, with the cab pulling away behind you. A second tap left over from skipping the flight doesn't count
  const t0 = performance.now(); let cut = false; const skip = () => { if (performance.now() - t0 > 450) cut = true; }, key = (e) => { if (!g.menu?.on && !e.repeat && ['KeyX', 'Enter'].includes(e.code)) { skip(); e.preventDefault(); e.stopImmediatePropagation(); } };
  addEventListener('keydown', key, true); ui.leave(skip, g.input.touch); const shot = async (d, fn) => { if (!cut) await g.shot(d, (k, t, dt) => { if (!cut) fn(k, t, dt); return cut; }); };
  g.motors.push(motor); cab.group.visible = true; cab.within(false); player.group.visible = false; player.pos.set(start.x, 0, start.z); ui.bars(true); ui.fade(false, 250);
  // Everyone else keeps clear of the cab's lane
  let a = 0, b = 0; const oncoming = [60, 18, -24, 128, 142, 160]; for (const t of npcs.traffic) if (!t.sk && !t.tr) { t.way = undefined; t.s = t.dir > 0 ? 150 + a++ * 16 : oncoming[b++ % 6] + Math.floor(b / 7) * 20; } npcs.cabbie = [{ s: 99, dir: -1 }];
  const sus = { p: 0, pv: 0, r: 0, rv: 0 }, spring = (dt, ax, ay) => { for (let n = Math.ceil(dt * 240), h = dt / n; n > 0; n--) { sus.pv += (-(sus.p - ax * -0.0085) * 60 - sus.pv * 6.5) * h; sus.p += sus.pv * h; sus.rv += (-(sus.r - ay * 0.0105) * 60 - sus.rv * 7) * h; sus.r += sus.rv * h; } cab.inner.rotation.set(sus.p, 0, sus.r); cab.inner.position.y = Math.abs(sus.r) * 0.12; };
  let u = P.a0, vel = P.V(u), c = 0; const ride = (t, dt) => { const n = P.U(t), v = dt ? (n - u) / dt : vel, k = P.bend(n), q = P.pose(n); cab.roll(n - u); spring(dt, P.V(n) < 0.3 ? 0 : clamp((P.V(n + 0.2) - P.V(n)) * P.V(n) / 0.2, -4, 3), k * v * v); u = n; vel = v; motor.v = Math.max(0.5, v); cab.group.position.set(q.x, 0, q.z); cab.group.rotation.y = q.a; c = q.a; for (const w of cab.steer) w.rotation.y = clamp(k * 3.1, -0.62, 0.62); cab.brake.visible = P.V(n + 0.6) < P.V(n) - 0.12; return q; };
  const look = (pos, at, fov, up = 0) => { camera.fov = fov * tall(); camera.position.copy(pos); camera.lookAt(at); if (up) camera.rotateZ(up); }, mid = (n, w = 5) => { let x = 0, z = 0; for (let i = -4; i <= 4; i++) { const q = P.path.at(clamp(n + i * w / 4, 0, P.path.length - 0.01)); x += q.x / 9; z += q.z / 9; } return V3(x, 0, z); };
  const t1 = P.when(P.uRoad - 31), t2 = P.when(P.uRoad + 1), t3 = P.when(P.uTurn - 9); let sq = 0;
  // 1. High over the roundabout, coming down as the cab comes round. 2. Behind it, over the crosswalk and into town.
  // 3. Alongside, past the Montecito Inn. 4. On the sidewalk by Lucky's while it whips round and pulls up.
  await shot(P.dur + 0.45, (k, t, dt) => {
    const q = ride(t, dt), C = V3(q.x, 0.9, q.z); npcs.cabbie[0].s = 99;
    if (t < t1) { const e = smooth(t / t1), m = mid(u, 9); g.sunAt = { x: 100, z: -6 }; look(V3(lerp(69, 73.5, e), lerp(19, 8.2, e), lerp(-37, -15.5, e)), V3(lerp(103, m.x, 0.2 + e * 0.78), lerp(-1.5, 0.6, e), lerp(2, m.z, 0.2 + e * 0.78)), lerp(50, 47, e)); }
    else if (t < t2) { const e = (t - t1) / (t2 - t1), f = mid(u + 7, 7), h = mid(u - lerp(8.6, 6.8, smooth(e)), 7), n = V3(f.z - h.z, 0, h.x - f.x).normalize(); g.sunAt = null; look(V3(h.x, lerp(2.7, 1.75, smooth(e)), h.z).addScaledVector(n, lerp(-1.5, 0.7, smooth(e))), V3(f.x, 1.15, f.z), 50); }
    else if (t < t3) { const e = smooth((t - t2) / (t3 - t2)), s = R.project(q.x, q.z).s, h = R.at(s + lerp(5.4, 2.2, e), -7.7), f = R.at(s + lerp(0.6, -0.5, e), -2); look(V3(h.x, lerp(0.8, 1.2, e), h.z), V3(f.x, lerp(1.35, 1.2, e), f.z), 52); }
    else { const e = smooth((t - t3) / (P.dur - t3)), m = mid(u, 2.5), z = R.at(street.near(12.6), 7.9); look(V3(lerp(13.6, 11.9, e), lerp(1.15, 1.45, e), z.z + lerp(0.4, 0, e)), V3(lerp(m.x, q.x - 1.2, e), lerp(1.3, 1.15, e), lerp(m.z, q.z + 0.8, e * e)), lerp(50, 47, e)); }
    if (sq === 0 && u > P.uTurn + 1.5) { sq = 1; sfx.brake(cab.group.position); } if (sq === 1 && u > P.end - 5) { sq = 2; sfx.brake(cab.group.position); }
  });

  // 5. In the back seat. He turns round, you pay, you open the door and climb out
  cab.within(true); g.sunAt = { x: start.x, z: start.z }; camera.add(cab.arm); motor.v = 0.5; cab.group.updateMatrixWorld(true); cab.brake.visible = false; for (const w of cab.steer) w.rotation.y = 0;
  const M = cab.group.matrixWorld.clone(), W = (x, y, z) => V3(-z, y, x).applyMatrix4(M), line = 'Here we are. That’s $94. Welcome to Montecito.', talk = Math.max(3.3, spokenTime(line, 'Cabbie')), A = 0.35, B = A + talk + 0.1, OUT = B + 1.25, STAND = OUT + 1.35, WALK = STAND + 1.9, END = WALK + 0.7, sign = V3(-7.6, 3.5, 21), yaw = Math.atan2(street.places.luckysDoor.x - start.x, street.places.luckysDoor.z - start.z);
  const E = [[0, W(-0.74, 1.3, 0.3)], [B, W(-0.72, 1.3, 0.32)], [B + 0.8, W(-0.68, 1.27, 0.46)], [OUT, W(-0.64, 1.25, 0.66)], [STAND - 0.45, W(-0.6, 1.4, 1.35)], [STAND + 0.15, V3(start.x + 0.16, 1.58, W(-0.6, 0, 2.2).z)], [WALK, V3(start.x, 1.6, start.z)], [END + 9, V3(start.x, 1.6, start.z)]];
  const L = [[0, W(0.55, 1.2, 0.02)], [A + 0.5, W(0.3, 1.32, -0.24)], [B - 0.35, W(0.3, 1.3, -0.2)], [B + 0.55, W(-0.5, 1.04, 1.2)], [OUT, W(-0.62, 1.05, 2.2)], [STAND - 0.2, V3(start.x - 2.6, 1.7, start.z + 4)], [WALK - 0.5, sign], [END + 9, sign]];
  const along = (K, t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; return K[i][1].clone().lerp(K[i + 1][1], smooth((t - K[i][0]) / (K[i + 1][0] - K[i][0]))); }, eye = V3(0, 0, 0), aim = V3(0, 0, 0); let said = 0, opened = 0, shut = 0, foot = STAND - 0.1; eye.copy(E[0][1]); aim.copy(L[0][1]);
  const glide = (v, to, dt, r) => v.lerp(to, 1 - Math.exp(-dt * r));
  await shot(END, (k, t, dt) => {
    spring(dt, 0, 0); cab.him.update(dt, 0); { const w = smooth((t - A + 0.25) / 0.6) * (1 - smooth((t - B + 0.5) / 0.7)), n = Math.sin(t * 7) * 0.05 * w; cab.him.nudge('spine', 0, -0.85 * w, 0.06 * w); cab.him.nudge('head', n + 0.08 * w, -1.2 * w, 0); } cab.palm.rotation.set(Math.sin(t * 5.2) * 0.32 * Math.exp(-t * 0.5), 0, Math.sin(t * 4.3) * 0.2 * Math.exp(-t * 0.4));
    if (!said && t > A) { said = 1; ui.say('Cabbie', line, talk * 1000 + 250); }
    const o = smooth((t - B - 0.72) / 0.72), cl = smooth((t - STAND - 0.35) / 0.32); cab.door.rotation.y = o * 1.12 * (1 - cl); if (!opened && t > B + 0.66) { opened = 1; sfx.cardoor(cab.group.position); } if (!shut && t > STAND + 0.6) { shut = 1; sfx.cardoor(cab.group.position); cab.within(false); cab.arm.visible = false; }
    // The hand comes up to the handle, shoves, and drops away
    const up = smooth((t - B - 0.1) / 0.5) * (1 - smooth((t - B - 1.25) / 0.4)); cab.arm.visible = up > 0.01 && !shut; cab.arm.position.set(lerp(0.34, 0.13, up), lerp(-0.62, -0.17, up), lerp(-0.3, -0.42, up) - o * 0.13); cab.arm.rotation.set(0.1, lerp(0.5, 0.22, up), 0);
    glide(eye, along(E, t), dt, 14); glide(aim, along(L, t), dt, 9); const w = clamp((t - STAND + 0.2) / 0.3, 0, 1) * (1 - smooth((t - WALK + 0.35) / 0.35)), bob = Math.abs(Math.sin((t - STAND) * 5.4)) * 0.026 * w; if (w > 0.5 && t > foot) { foot += Math.PI / 5.4; sfx.step('stone', 0.8); }
    look(V3(eye.x, eye.y + bob, eye.z), aim, lerp(62, 58, smooth((t - OUT) / 1.5))); if (shut && t > STAND + 1.1) drive(dt);
  });
  removeEventListener('keydown', key, true); ui.leave(null);
  if (cut) { g.cut(0.35); hush(); ui.hush(); ride(P.dur, 0); sus.p = sus.pv = sus.r = sus.rv = 0; cab.inner.rotation.set(0, 0, 0); cab.inner.position.y = 0; cab.brake.visible = false; for (const w of cab.steer) w.rotation.y = 0; cab.door.rotation.y = 0; cab.within(false); sfx.cardoor(cab.group.position); }
  camera.remove(cab.arm); g.sunAt = null; ui.bars(false);

  // 6. Bars away, and the view settles in over your shoulder
  player.group.rotation.y = yaw; g.camYaw = yaw; g.camPitch = 0.2; player.pose(null, 1); const p0 = camera.position.clone(), l0 = aim.clone().sub(p0).normalize(), f0 = camera.fov;
  if (cut) camera.fov = g.fov; else if (!g.fp) await g.shot(1.5, (k, t, dt) => { drive(dt); player.update(dt, 0); const s = smooth(k), T = g.camTarget(); player.group.visible = camera.position.distanceTo(V3(player.pos.x, 1.6, player.pos.z)) > 0.75; camera.position.lerpVectors(p0, T.pos, s); camera.position.y += Math.sin(s * Math.PI) * 0.12; camera.fov = lerp(f0, g.fov, s); camera.lookAt(camera.position.clone().add(l0.clone().lerp(T.look.clone().sub(T.pos).normalize(), s))); });
  player.group.visible = true; g.snap = true; let gone = false; g.everyFrame.add((dt) => { if (!gone) drive(dt); });

  // Off he goes, back round the roundabout and onto the 101
  function drive(dt) {
    const N = drive.s ??= R.project(cab.group.position.x, cab.group.position.z).s; drive.v = Math.min(11, (drive.v || 0) + dt * 2.6); drive.s = N - drive.v * dt; const s = drive.s, O = street.east.routes.east[0], at = (s) => (s >= 44 ? R.at(s, lerp(laneD(s), 3.0, smooth((s - 66) / 13))) : O.at(s)), f = at(s - 1.4), b = at(s + 1.4); cab.group.position.set((f.x + b.x) / 2, 0, (f.z + b.z) / 2); cab.group.rotation.y = Math.atan2(f.x - b.x, f.z - b.z); cab.roll(drive.v * dt); spring(dt, 0, 0); motor.v = Math.max(0.5, drive.v); npcs.cabbie[0].s = s + 4;
    if (s < -128) { gone = true; npcs.cabbie = null; g.motors.splice(g.motors.indexOf(motor), 1); g.scene.remove(cab.group); }
  }
}
