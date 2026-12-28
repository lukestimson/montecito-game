// Food you can take with you: the rest of a dinner in a to-go bag, groceries from Honor Market, and what each of them looks like on a fridge shelf.
import * as THREE from 'three';
import { box, cyl, cone, ico, blob, loft, xf, mesh, textPlane, HEX, OCT, RECT } from './geo.js';
import { hang, letGo } from './carry.js';
import { ui } from './ui.js';
import { sfx } from './audio.js';

const FUT = 'Futura, Avenir, sans-serif', KRAFT = '#c99f6b', WHITE = '#fbf8f0', RED = '#b8322a';
// The little white takeout box: folded flaps, wire handle
const takeout = (c, more = []) => [loft([{ y: 0, x: 0.052, z: 0.045 }, { y: 0.1, x: 0.07, z: 0.06 }], WHITE, RECT, 0.03), ...[1, -1].map((s) => xf(box(0.136, 0.05, 0.004, WHITE, 0.03), 0, 0.117, s * 0.036, 0, -s * 0.98)), xf(box(0.036, 0.03, 0.004, c, 0), 0, 0.05, 0.0565, 0, 0.15), ...more];
const strands = () => Array.from({ length: 5 }, (_, i) => xf(box(0.006, 0.05 + (i % 3) * 0.018, 0.006, '#f0cf7a', 0.05), -0.04 + i * 0.02, 0.085, 0.067, 0, 0.1, (i - 2) * 0.12));
// dish: what the button calls it. ate: what a second helping is like
export const FOODS = {
  pasta: { dish: 'the spaghetti', ate: 'Cold spaghetti, standing up, lit by a fridge. Perfect.', make: () => takeout(RED, strands()) },
  sandwich: { dish: 'the chicken sandwich', ate: 'Still crispy. Nobody knows how they do it.', make: () => [xf(box(0.17, 0.05, 0.13, KRAFT, 0.03), 0, 0.025, 0), xf(box(0.175, 0.03, 0.135, '#d8b283', 0.03), 0, 0.066, 0, 0, -0.06), xf(loft([{ y: 0, x: 0.05, z: 0.035 }, { y: 0.025, x: 0.036, z: 0.026 }], '#e2a552', HEX), 0, 0.075, 0.035), xf(box(0.05, 0.03, 0.004, '#23344c', 0), 0, 0.028, 0.067)] },
  tacos: { dish: 'Diego’s tacos', ate: 'Diego would be proud. Diego would also reheat them.', make: () => [xf(box(0.19, 0.045, 0.13, '#8b9092', 0.03), 0, 0.023, 0), ...[-0.05, 0.02].map((x, i) => xf(cyl(0.05, 0.05, 0.022, 9, i ? '#e8c06a' : '#efcb7d', 0.05), x, 0.06, 0, 0.25, Math.PI / 2, 0, [1, 1, 0.8])), ...[0, 1, 2].map((i) => xf(blob(0.014, ['#7fae3f', '#c43a25', '#7a4526'][i], 0.2, 0), -0.03 + i * 0.03, 0.1, 0.01))] },
  berries: { dish: 'the strawberries', ate: 'Four dollars a strawberry. You can taste all four.', make: () => [xf(box(0.15, 0.035, 0.11, '#3f7a4a', 0.04), 0, 0.018, 0), ...[0, 1, 2, 3, 4, 5].map((i) => xf(cone(0.024, 0.045, 6, '#d8322f', 0.06), -0.046 + (i % 3) * 0.046, 0.055, i > 2 ? 0.025 : -0.025, 0, Math.PI + (i % 2 ? 0.3 : -0.3))), ...[0, 1, 2, 3, 4, 5].map((i) => xf(cone(0.013, 0.01, 5, '#5f9a45', 0), -0.046 + (i % 3) * 0.046, 0.082, i > 2 ? 0.025 : -0.025))] },
  oat: { dish: 'the oat milk', ate: 'Straight from the carton. It’s your house.', make: () => [xf(box(0.085, 0.17, 0.085, '#dfe7ea', 0.02), 0, 0.085, 0), xf(loft([{ y: 0, x: 0.0425, z: 0.0425 }, { y: 0.04, x: 0.0425, z: 0.004 }], '#dfe7ea', RECT, 0.02), 0, 0.17, 0), xf(box(0.086, 0.06, 0.086, '#4f86a8', 0), 0, 0.075, 0), xf(cyl(0.014, 0.014, 0.014, 7, '#4f86a8', 0), 0, 0.19, 0.03, 0, 0.8)] },
  egg: { dish: 'the egg', ate: 'You eat the egg. Its name was Gregory.', make: () => [xf(cyl(0.024, 0.032, 0.035, 8, '#7e95b8', 0.03), 0, 0.018, 0), xf(loft([{ y: 0, x: 0.018, z: 0.018 }, { y: 0.02, x: 0.03, z: 0.03 }, { y: 0.048, x: 0.022, z: 0.022 }, { y: 0.062, x: 0.004, z: 0.004 }], '#c98f66', OCT, 0.03), 0, 0.03, 0)] },
};
export const GROCERIES = ['berries', 'oat', 'egg'];
// All three together, as they stand on the marble at Honor Market, with a baguette nobody mentioned
export function groceries() { const l = [...FOODS.oat.make().map((g) => xf(g, -0.06, 0, -0.03, 0.2)), ...FOODS.berries.make().map((g) => xf(g, 0.05, 0, 0.04, 0.1)), ...FOODS.egg.make().map((g) => xf(g, -0.065, 0, 0.065)), xf(loft([{ y: 0, x: 0.018, z: 0.018 }, { y: 0.05, x: 0.03, z: 0.028 }, { y: 0.27, x: 0.03, z: 0.028 }, { y: 0.32, x: 0.012, z: 0.012 }], '#d99a4a', OCT, 0.08), 0.045, 0, -0.05, 0, -0.06, -0.16)]; for (let i = 0; i < 4; i++) l.push(xf(box(0.045, 0.006, 0.006, '#f2dcae', 0.02), 0.058 + i * 0.0085, 0.1 + i * 0.05, -0.025 - i * 0.003, 0, 0, 0.5)); const g = new THREE.Group(); g.add(mesh(l)); return g; }

// ---------- To go ----------
function makeBag(n) {
  const g = new THREE.Group(), H = 0.2 + Math.min(n, 3) * 0.015, l = [loft([{ y: 0, x: 0.1, z: 0.062 }, { y: H, x: 0.106, z: 0.068 }], KRAFT, RECT, 0.04), xf(box(0.19, 0.003, 0.115, '#8a6a42', 0), 0, H + 0.001, 0)], DROP = 0.1;
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const p = (j) => { const a = Math.PI * j / 5; return [-Math.cos(a) * 0.045, H + Math.sin(a) ** 0.7 * DROP, s * 0.064 * (1 - Math.sin(a) * 0.96)]; }, a = p(i), b = p(i + 1), d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), c = cyl(0.0055, 0.0055, d.length() + 0.004, 5, '#a87a4a', 0.05); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); c.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); l.push(c); }
  const m = mesh(l); m.position.y = -H - DROP; g.add(m); for (const s of [1, -1]) { const t = textPlane('TO GO', 0.055, { color: '#4a2f1c', font: FUT, weight: 700, pad: 4 }); t.position.set(0, -H * 0.5 - DROP, s * 0.0675); if (s < 0) t.rotation.y = Math.PI; g.add(t); } g.floor = -H - DROP; return g;
}
// The bag in your hand always matches what you're carrying
export function carryTogo(g) { if (g.togo?.length) hang(g, 'T', makeBag(g.togo.length)); else letGo(g, 'T'); }
export function boxUp(g, kind) { (g.togo ||= []).push(kind); if (g.togo.length > 6) g.togo.shift(); carryTogo(g); sfx.paper(); g.trip.write?.(); g.after(2.4, () => ui.hint(g.money.homes.length ? 'Leftovers in hand. Your fridge is at home' : 'Leftovers in hand. They’ll go in the fridge once you’ve got a home', 5200)); }
// Finish it, or take the rest with you? True for to go
export const toGo = async (g, menu, aim) => (await g.hold(menu.choose([{ label: 'Finish it' }, { label: 'Box up the rest' }]), aim)) === 1;
