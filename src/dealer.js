// Coast Village Motors, on the lot in front of the Country Mart: fifteen cars, one of each, and Sterling, who is very happy for you.
// Walk up to a car to look it over, pick a color and take it home. What's for sale, and for how much, is in wheels.js.
import * as THREE from 'three';
import { angDiff, blob, box, cyl, ico, lerp, mesh, paint, textPlane, xf, MAT_GLOW, MAT_SHINY } from './geo.js';
import { PADS } from './coast.js';
import { addCircle, addPoly } from './street.js';
import { CARS } from './wheels.js';
import { makeCar } from './cars.js';
import { makePerson } from './people.js';
import { solid } from './drive.js';
import { cash } from './money.js';
import { bubble, clearBubbles } from './ui.js';
import { speak } from './voices.js';
import { lookOver } from './lookover.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = PADS[0][1], AT = { x: -978, z: -82 }, APRON = [-971, Y, -70.5, 0.35], SPIN = [-957.4, -79.5];
const HELLO = ['Welcome to Coast Village Motors! Nobody leaves on foot.', 'Go ahead, touch it. Everybody touches it.'], AGAIN = ['Back already? I knew that one would get lonely.', 'My favorite customer! I say that to everyone with a parking space.'];
const SOLD = ['Sold! It already looks better with you in it.', 'Congratulations! Your neighbors are going to be so supportive.', 'The keys are in it. So is a cucumber water.'], SHORT = ['No problem at all. The bus stop is right over there.', 'That’s the Montecito price. It’s the regular price, but it went to private school.'];
const BACK = ['lambo', 'range', 'm4', 'benz', 'gwagon', 'x5m', 'audi', 'cybertruck', 'maserati'], FRONT = ['corvette', 'pagoda', 'targa', 'jaguar', 'rolls'];

export function createDealer(g) {
  const { scene } = g, G = new THREE.Group(), stock = []; G.userData.wild = true; G.visible = false; scene.add(G); let man = null, turn = 0, said = -1e9, n = 0, built = false; const free = [];

  function build() {
    built = true; const l = [], gl = [], sh = [], b = (w, h, d, c, x, y, z, ry = 0, rx = 0, rz = 0, v = 0.03) => l.push(xf(box(w, h, d, c, v), x, y, z, ry, rx, rz));
    // The lot: pale paving, a white line either side of every car, a low curb with lavender along the back
    { const s = new THREE.Shape(PADS[0][0].map(([x, z]) => new THREE.Vector2(x, -z))); l.push(xf(paint(new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false }), '#c9beab', 0.02).rotateX(-Math.PI / 2), 0, Y - 0.6, 0)); }
    for (let i = 0; i <= 9; i++) b(0.09, 0.012, 5, '#fbf7ec', -1001.1 + i * 4.25, Y + 0.006, -93.5, 0, 0, 0, 0); for (let i = 0; i <= 5; i++) b(0.09, 0.012, 5, '#fbf7ec', -996 + i * 6, Y + 0.006, -81, 0, 0, 0, 0);
    b(40, 0.22, 0.24, '#efe6d3', -982, Y + 0.1, -97.2); for (let i = 0; i < 26; i++) l.push(xf(blob(0.36, ['#8f7fb8', '#7f8f5a', '#a394c9'][i % 3], 0.2, 0), -1001 + i * 1.52, Y + 0.25, -98 + (i % 2) * 0.2, i));
    // The office: three walls of glass under a tile roof that's trying to look like it's always been here
    const [ox, oz] = [-956.4, -93.6], W = 3.6, D = 3.4, H = 3; b(W * 2, 0.14, D * 2, '#e9e0cf', ox, Y + 0.07, oz); b(W * 2, H, 0.2, '#fbf6ea', ox, Y + H / 2, oz - D + 0.1); for (const [x, z] of [[-W, D], [W, D], [-W, 0], [W, 0], [0, D], [-W, -D + 0.1], [W, -D + 0.1]]) b(0.2, H, 0.2, '#fbf6ea', ox + x * 0.97, Y + H / 2, oz + z * 0.97);
    for (const [w, d, x, z] of [[W * 2, 0.05, 0, D - 0.1], [0.05, D * 2, W - 0.1, 0], [0.05, D * 2, -W + 0.1, 0]]) sh.push(xf(box(w * 0.96, H - 0.6, d * 0.96 || d, '#8fb0b4', 0.02), ox + x, Y + H / 2 + 0.05, oz + z)); for (let i = 0; i < 5; i++) { const k = 1 - i * 0.2; b(W * 2 * k + 0.9, 0.3, D * 2 * k + 0.9, ['#b9583a', '#c4643a', '#a34c33'][i % 3], ox, Y + H + 0.15 + i * 0.28, oz); }
    gl.push(xf(box(W * 1.7, 0.05, 0.2, '#ffe6b8', 0), ox, Y + H - 0.08, oz + D - 0.35)); b(1.8, 0.9, 0.7, '#8a6446', ox + 1, Y + 0.6, oz + D + 0.95); b(1.9, 0.06, 0.8, '#fbf6ea', ox + 1, Y + 1.08, oz + D + 0.95); for (let i = 0; i < 3; i++) sh.push(xf(cyl(0.045, 0.035, 0.16, 7, '#cfe6d2'), ox + 0.5 + i * 0.2, Y + 1.19, oz + D + 0.95)); // cucumber water
    addPoly([[ox - W, oz - D], [ox + W, oz - D], [ox + W, oz + D], [ox - W, oz + D]]);
    // String lights from pole to pole
    const P = [[-1001.5, -88], [-990, -72.6], [-976, -66], [-953, -66], [-953, -87], [-966, -88], [-984, -88]], top = 4.7; for (const [x, z] of P) { b(0.14, top, 0.14, '#3a2d26', x, Y + top / 2, z); addCircle(x, z, 0.14); }
    for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [6, 2], [5, 3]]) { const [ax, az] = P[i], [cx, cz] = P[j], L = Math.hypot(cx - ax, cz - az), k = Math.round(L / 1.6), y = (t) => Y + top - 0.1 - Math.sin(t * Math.PI) * L * 0.045, w = Math.atan2(cx - ax, cz - az); for (let q = 0; q < k; q++) { const t = q / k, u = (q + 1) / k, d = y(u) - y(t); b(0.02, 0.02, Math.hypot(L / k, d) + 0.02, '#2a221d', lerp(ax, cx, (t + u) / 2), (y(t) + y(u)) / 2, lerp(az, cz, (t + u) / 2), w, -Math.atan2(d, L / k), 0, 0); if (q) gl.push(xf(ico(0.075, 0, '#ffdf9e', 0), lerp(ax, cx, t), y(t) - 0.08, lerp(az, cz, t))); } }
    // The sign by the road, and the turntable
    { const x = -984.6, z = -68.6, a = 0.62; b(0.24, 3.6, 0.24, '#fbf6ea', x, Y + 1.8, z, a); b(4.6, 1.5, 0.22, '#23344c', x, Y + 3.9, z, a); b(4.8, 0.1, 0.3, '#d9b45a', x, Y + 4.7, z, a); b(4.8, 0.1, 0.3, '#d9b45a', x, Y + 3.1, z, a); addCircle(x, z, 0.3); for (const s of [1, -1]) for (const [t, h, y] of [['COAST VILLAGE', 0.5, 4.2], ['MOTORS', 0.62, 3.58]]) { const q = textPlane(t, h, { color: '#fbf3e2', font: "'Trajan Pro', Cinzel, Georgia, serif", weight: 700, pad: 6 }); q.position.set(x + Math.sin(a) * 0.12 * s, Y + y, z + Math.cos(a) * 0.12 * s); q.rotation.y = a + (s < 0 ? Math.PI : 0); G.add(q); } }
    { const t = textPlane('COAST VILLAGE MOTORS', 0.36, { color: '#23344c', font: "'Trajan Pro', Cinzel, Georgia, serif", weight: 700, pad: 6 }); t.position.set(ox, Y + H - 0.32, oz + D + 0.02); G.add(t); }
    l.push(xf(cyl(3.1, 3.25, 0.16, 20, '#efe6d3', 0.03), SPIN[0], Y + 0.06, SPIN[1])); gl.push(xf(cyl(3.14, 3.14, 0.05, 20, '#ffe6b8', 0), SPIN[0], Y + 0.1, SPIN[1]));
    G.add(mesh(l), mesh(sh, MAT_SHINY), mesh(gl, MAT_GLOW, false, false));
    // One of each, every one in its first color
    const put = (type, x, z, a, up = 0) => { const c = { type, x, z, a, y: Y + up, i: 0, S: CARS[type], hub: new THREE.Group() }; c.hub.position.set(x, c.y, z); c.hub.rotation.y = a; G.add(c.hub); stock.push(c); dress(c); c.car.group.updateMatrixWorld(true); return c; };
    BACK.forEach((t, i) => put(t, -998.975 + i * 4.25, -93.4, 0)); FRONT.forEach((t, i) => put(t, -993 + i * 6, -80.9, 0)); put('f8', ...SPIN, 0.6, 0.14).turn = true;
    for (const c of stock) { const o = { group: new THREE.Group(), half: c.car.half, hw: c.car.hw }; o.group.position.set(c.x, c.y, c.z); o.group.rotation.y = c.a; o.group.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.35, 3).translate(0, 0.675, 0))); if (c.turn) addCircle(c.x, c.z, 2.7).top = c.y + 1.3; else free.push(solid(o)); }
    man = makePerson({ skin: '#d9a078', hair: 'swoop', hairColor: '#b9b2a6', topColor: '#23344c', under: '#fdfaf2', sleeves: 'long', bottomColor: '#efe4cc', shoeColor: '#8a5a36', tie: '#e8892c', smile: true, h: 1.02 }); man.pos.set(-963.6, Y, -87.6); man.group.rotation.y = -0.6; G.add(man.group); { const o = addCircle(man.pos.x, man.pos.z, 0.32); o.who = true; }
  }
  function dress(c) { if (c.car) { c.hub.remove(c.car.group); c.car.group.traverse((q) => q.geometry?.dispose()); } c.car = makeCar(c.type, c.S.colors[c.i], { parked: true }); c.hub.add(c.car.group); }
  const say = (t, s = 4.2) => { said = g.now || 0; return innerHeight < 480 && !g.control ? speak('Sterling', t) : bubble(man.group, t, { who: 'Sterling', y: 2.1, t: s, wait: false }); };

  async function look(g, ui, c) {
    const turn = c.turn ? 0.1 : c.a, back = await lookOver(g, ui, { S: c.S, x: c.x, y: c.y, z: c.z, a: turn, i: c.i, paint: (i) => { c.i = i; dress(c); }, near: 6.6, up: 0.55, say, sold: SOLD, short: SHORT }); if (!back) return;
    // It's brought round to the front, engine running, and you're in it
    await ui.fade(true); g.exit(APRON[0] - 2.2, APRON[2], APRON[3]); const v = g.wheels.add('car', c.type, back, [...APRON]); g.after(0.05, () => { g.wheels.drive(v); ui.fade(false); g.after(1.2, () => ui.hint(g.wheels.home() ? 'It’s yours. Leave it anywhere and it’ll be back outside your place' : 'It’s yours. Buy a home and it’ll always be parked out front', 6500)); });
  }
  const clearApron = () => { const v = g.wheels.own.find((o) => o.at && Math.hypot(o.at[0] - APRON[0], o.at[2] - APRON[2]) < 6); if (v) v.at = [APRON[0] - 9 - Math.random() * 3, Y, APRON[2] + 1, APRON[3]]; };

  return {
    look, at: AT, stock, get built() { return built; }, near: () => Math.hypot(g.player.pos.x - AT.x, g.player.pos.z - AT.z) < 40,
    offers() {
      if (!built || !G.visible || !g.doors || g.doors.visit || g.air || g.scoot || g.high || !(g.roaming || g.objective)) return []; const p = g.player.pos; let b = null, bd = 1.5; for (const c of stock) { const a = c.turn ? c.hub.rotation.y : c.a, s = Math.sin(a), k = Math.cos(a), dx = p.x - c.x, dz = p.z - c.z, d = c.turn ? Math.hypot(dx, dz) - 2.6 : Math.hypot(Math.max(0, Math.abs(dx * s + dz * k) - c.car.half), Math.max(0, Math.abs(dx * k - dz * s) - c.car.hw)); if (d < bd) { bd = d; b = c; } }
      return b ? [{ label: `${b.S.short}: ${cash(b.S.price)}`, icon: 'key', run: () => { clearApron(); g.visit(look, b); } }] : [];
    },
    update(dt) {
      const p = g.player.pos, d = Math.hypot(p.x - AT.x, p.z - AT.z), on = d < 270; if (on && !built) build(); G.visible = on && built; if (!on) return; turn += dt * 0.3; const S = stock.at(-1); S.hub.rotation.y = S.a + turn;
      if (d < 60) { const q = man.pos, r = Math.hypot(p.x - q.x, p.z - q.z), w = r < 14 ? Math.atan2(p.x - q.x, p.z - q.z) : -0.6; man.group.rotation.y += angDiff(man.group.rotation.y, w) * (1 - Math.exp(-dt * 4)); const P = r < 14 && (g.now || 0) - said < 3.5 ? 'wave' : null; if (man.poseName !== P) man.pose(P); man.update(dt, 0); if (r < 11 && g.control && !g.doors?.visit && (g.now || 0) - said > 26) { const l = g.wheels.own.some((v) => v.kind === 'car') ? AGAIN : HELLO; say(l[n++ % l.length]); } }
    },
  };
}
