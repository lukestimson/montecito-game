// People drawn from photos: Luke behind the Honor Bar, and Andrew, who did fire him.
import * as THREE from 'three';
import { box, cyl, ico, blob, loft, xf, mesh, MAT_SHINY, OCT, HEX } from './geo.js';
import { makePerson } from './people.js';

// All black: shirt, vest, tie, with a silver tie clasp. Brown waves pushed up and falling forward
export function makeLuke() {
  const shirt = '#15161a', vest = '#2e313a', tie = '#08080a', hair = '#33231a', hair2 = '#3d2a1f', p = makePerson({ skin: '#e9b692', hair: 'fade', hairColor: hair, browColor: '#3b291e', eye: '#5a6b52', topColor: shirt, cuff: '#1c1d22', bottomColor: '#141519', shoeColor: '#0c0c0e', h: 1.05, w: 0.93 });
  const l = [loft([{ y: -0.02, x: 0.146, z: 0.113 }, { y: 0.12, x: 0.146, z: 0.108 }, { y: 0.28, x: 0.19, z: 0.124, oz: 0.004 }, { y: 0.375, x: 0.158, z: 0.1 }], vest, OCT, 0.04), xf(box(0.052, 0.34, 0.02, tie, 0.02), 0, 0.2, 0.122, 0, -0.03), xf(box(0.05, 0.05, 0.03, tie, 0.02), 0, 0.41, 0.098, 0, 0.35, Math.PI / 4)];
  for (const s of [1, -1]) { l.push(xf(box(0.034, 0.2, 0.02, '#3c404a', 0.02), s * 0.062, 0.29, 0.122, 0, -0.1, s * 0.34), xf(box(0.085, 0.055, 0.03, '#1b1c21', 0.02), s * 0.052, 0.452, 0.076, s * 0.2, 0.5, s * -0.5), xf(box(0.07, 0.008, 0.012, '#0d0d10'), s * 0.085, 0.11, 0.115)); } for (let i = 0; i < 4; i++) l.push(xf(cyl(0.008, 0.008, 0.008, 6, '#4a4d55'), -0.04, 0.03 + i * 0.05, 0.121, 0, Math.PI / 2));
  l.push(loft([{ y: 0.42, x: 0.068, z: 0.066 }, { y: 0.485, x: 0.062, z: 0.062 }], shirt, HEX, 0.02)); p.bone('spine').add(mesh(l));
  p.bone('spine').add(mesh([xf(box(0.078, 0.013, 0.012, '#e4e8ec', 0.02), 0, 0.225, 0.136), xf(box(0.01, 0.017, 0.02, '#ffffff', 0), 0.034, 0.225, 0.137)], MAT_SHINY));
  const c = [], wave = (x, y, z, r, k = [1.25, 0.8, 1]) => c.push(xf(blob(r, (c.length % 3 ? hair : hair2), 0.14, 0), x, y, z, c.length * 1.3, 0.2, 0.3, k)); // the head bone sits at the neck, crown at about 0.4
  for (const [x, y, z, r] of [[-0.1, 0.385, 0.09, 0.062], [-0.035, 0.41, 0.115, 0.066], [0.035, 0.405, 0.12, 0.064], [0.1, 0.38, 0.095, 0.058], [-0.13, 0.35, 0.02, 0.06], [0.135, 0.35, 0.02, 0.058], [-0.06, 0.445, 0.04, 0.074], [0.03, 0.455, 0.045, 0.076], [0.09, 0.425, 0.02, 0.066], [-0.09, 0.42, -0.05, 0.075], [0.02, 0.44, -0.05, 0.08], [0.1, 0.41, -0.06, 0.07], [0, 0.39, -0.12, 0.085], [-0.09, 0.36, -0.11, 0.07], [0.09, 0.36, -0.11, 0.07]]) wave(x, y, z, r); for (const [x, y, r] of [[-0.075, 0.34, 0.032], [-0.02, 0.345, 0.036], [0.045, 0.335, 0.034], [0.09, 0.335, 0.026]]) wave(x, y, 0.15, r, [1, 1, 0.7]);
  const m = mesh(c); m.scale.set(1, 0.93, 1); p.bone('head').add(m); return p;
}

// Short, wide, in charge: navy blazer, open white collar, earpiece, clipboard
export function makeAndrew() {
  const navy = '#27324d', p = makePerson({ skin: '#dcae82', hair: 'fade', hairColor: '#15130f', browColor: '#15130f', eye: '#2a1710', topColor: navy, under: '#ffffff', cuff: '#ffffff', bottomColor: '#1a1c22', shoeColor: '#0f0f11', h: 0.87, w: 1.42, belly: 0.075, angry: true });
  const l = [xf(box(0.26, 0.05, 0.09, '#15130f', 0.1), 0, 0.395, 0.09, 0, -0.35)]; for (let i = 0; i < 6; i++) l.push(xf(cyl(0.004, 0.02, 0.06, 4, '#15130f'), (i - 2.5) * 0.045, 0.43, 0.09, i, 0.35)); l.push(xf(box(0.02, 0.04, 0.03, '#1b1c1f'), -0.172, 0.17, 0.01), xf(box(0.008, 0.16, 0.008, '#c9ced1'), -0.165, 0.08, -0.03, 0, 0.2)); p.bone('head').add(mesh(l));
  const b = []; for (const s of [1, -1]) b.push(xf(box(0.05, 0.24, 0.016, '#1d263c'), s * 0.09, 0.3, 0.165, 0, -0.22, s * 0.32)); b.push(xf(ico(0.011, 0, '#d9b45a'), 0.02, 0.1, 0.225), xf(box(0.06, 0.03, 0.008, '#d9b45a'), 0.13, 0.3, 0.158, 0, -0.2)); p.bone('spine').add(mesh(b));
  return p;
}
