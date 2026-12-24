// Tanto out for his evening roll, with Pavo at the handles.
import * as THREE from 'three';
import { box, cyl, cone, loft, xf, mesh, textPlane, OCT, HEX, MAT } from './geo.js';
import { makePerson } from './people.js';

export function makeTantoAndPavo() {
  const group = new THREE.Group(), red = '#c9252d', navy = '#232b49', blk = '#1b1c1f';
  const tanto = makePerson({ skin: '#ecb795', hair: 'bald', hairColor: '#cfcac1', browColor: '#d9d4ca', glasses: '#101216', topColor: red, bottomColor: '#17181d', shoes: 'boots', shoeColor: '#f6f5f0', sole: '#d9d9d2', smile: true, w: 1.06, belly: 0.015 });
  tanto.pose('sit', 1); tanto.group.position.set(0, 0.07, 0); group.add(tanto.group);
  // Quilted jacket: puffy collar, dark zip, diamond stitching
  const j = [loft([{ y: 0.4, x: 0.15, z: 0.12 }, { y: 0.47, x: 0.12, z: 0.115 }, { y: 0.52, x: 0.1, z: 0.105 }], '#b51f27', OCT, 0.1), xf(box(0.022, 0.42, 0.014, '#3a1a1e'), 0, 0.25, 0.142, 0, -0.06)];
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) j.push(xf(box(0.2, 0.009, 0.008, '#a81d25'), s * 0.095, 0.12 + i * 0.09, 0.139 - i * 0.004, 0, -0.05, s * 0.6), xf(box(0.2, 0.009, 0.008, '#a81d25'), s * 0.095, 0.12 + i * 0.09, 0.139 - i * 0.004, 0, -0.05, -s * 0.6));
  tanto.bone('spine').add(mesh(j));
  for (const [n, s] of [['shinL', 1], ['shinR', -1]]) tanto.bone(n).add(mesh([-1, 0, 1].map((i) => xf(box(0.012, 0.22, 0.012, '#7d8390'), s * 0.066, -0.11, i * 0.022))));
  // Navy trucker cap with white mesh back and the Chuck's patch
  const back = OCT.map(([x, z]) => [x, Math.min(z, 0.12)]), H = tanto.bone('head');
  const cap = [loft([{ y: 0, x: 0.178, z: 0.19 }, { y: 0.09, x: 0.178, z: 0.188 }, { y: 0.17, x: 0.135, z: 0.145 }, { y: 0.21, x: 0.05, z: 0.055 }], navy, OCT, 0.04), loft([{ y: -0.004, x: 0.184, z: 0.197 }, { y: 0.09, x: 0.184, z: 0.195 }, { y: 0.17, x: 0.14, z: 0.151 }, { y: 0.206, x: 0.052, z: 0.058 }], '#eceef2', back, 0.05), xf(cyl(0.022, 0.022, 0.02, 6, navy), 0, 0.216, 0)];
  for (let i = -2; i <= 2; i++) cap.push(xf(box(0.085, 0.016, 0.2, navy, 0.05), i * 0.066, 0.008 - Math.abs(i) * 0.012, 0.25 - Math.abs(i) * 0.022, i * 0.12, 0.12, -i * 0.17)); cap.push(xf(box(0.3, 0.006, 0.006, '#dfe4ee', 0), 0, 0.022, 0.19));
  const cm = mesh(cap); cm.position.y = 0.29; H.add(cm);
  const patch = textPlane('Chuck’s', 0.085, { color: '#e23b3f', bg: navy, border: '#ffffff', font: "'Permanent Marker', cursive", pad: 34 }); patch.position.set(0, 0.36, 0.197); patch.rotation.x = -0.06; H.add(patch); const yr = textPlane('57th', 0.045, { color: '#f2a33a', bg: navy, border: '#ffffff', font: "'Permanent Marker', cursive", pad: 34 }); yr.position.set(0.045, 0.424, 0.183); yr.rotation.x = -0.35; H.add(yr);

  const pavo = makePerson({ skin: '#b9794f', hair: 'short', hairColor: '#17131a', topColor: '#e3e1f3', sleeves: 'short', bottomColor: '#2b3350', shoeColor: '#f4f4f0', belt: '#4a2f22', smile: true, h: 1.03, w: 1.04 });
  pavo.pose('push', 1); pavo.group.position.set(0, 0, -0.98); group.add(pavo.group);
  // Sunglasses parked on his head, spiky hair, patterned polo, silver watch
  const g = [xf(box(0.3, 0.02, 0.03, blk), 0, 0.335, 0.165)]; for (const s of [1, -1]) g.push(xf(box(0.125, 0.07, 0.024, '#3a4048', 0.15), s * 0.07, 0.325, 0.18, 0, -0.3), xf(box(0.014, 0.018, 0.2, blk), s * 0.168, 0.32, 0.07)); for (let i = 0; i < 9; i++) g.push(xf(cone(0.035, 0.09, 4, '#17131a'), ((i % 3) - 1) * 0.075, 0.45, 0.07 - Math.floor(i / 3) * 0.07, i, 0.25)); pavo.bone('head').add(mesh(g));
  const polo = [xf(box(0.09, 0.05, 0.03, '#f4f3fb'), 0.055, 0.44, 0.075, 0, 0.3, -0.5), xf(box(0.09, 0.05, 0.03, '#f4f3fb'), -0.055, 0.44, 0.075, 0, 0.3, 0.5)]; for (let i = 0; i < 20; i++) polo.push(xf(box(0.03, 0.008, 0.006, '#a9a6d6'), ((i * 37) % 17 - 8) * 0.018, 0.08 + (i % 7) * 0.045, 0.128 - (i % 7) * 0.003, 0, -0.04, i)); pavo.bone('spine').add(mesh(polo)); pavo.bone('foreL').add(mesh([xf(cyl(0.05, 0.05, 0.03, 7, '#cfd5da'), 0, -0.19, 0)]));

  // Transport chair: slim black frame, four small wheels, push handles, footrests, blue pad
  const c = [xf(box(0.5, 0.05, 0.46, blk), 0, 0.46, 0), xf(box(0.52, 0.03, 0.44, '#9cc3e0', 0.1), 0, 0.495, 0.01), xf(box(0.48, 0.44, 0.04, blk), 0, 0.74, -0.24, 0, -0.08)];
  for (const s of [1, -1]) { const x = s * 0.29; c.push(xf(box(0.03, 0.62, 0.03, blk), x, 0.72, -0.25), xf(box(0.03, 0.03, 0.2, blk), x, 1.02, -0.34), xf(box(0.045, 0.045, 0.13, '#3a3d42'), x, 1.02, -0.45), xf(box(0.055, 0.04, 0.34, '#2a2c30'), x, 0.7, 0), xf(box(0.03, 0.55, 0.03, blk), x, 0.42, 0.2), xf(box(0.03, 0.03, 0.62, blk), x, 0.26, -0.03), xf(box(0.03, 0.32, 0.03, blk), x, 0.36, -0.25), xf(box(0.025, 0.36, 0.025, blk), s * 0.17, 0.26, 0.38, 0, -0.5), xf(box(0.15, 0.025, 0.2, '#3a3d42'), s * 0.12, 0.1, 0.5, 0, -0.15)); }
  group.add(mesh(c)); const wheels = []; for (const [x, z, r] of [[0.31, -0.3, 0.17], [-0.31, -0.3, 0.17], [0.29, 0.24, 0.13], [-0.29, 0.24, 0.13]]) { const w = mesh([xf(cyl(r, r, 0.045, 10, '#17181a'), 0, 0, 0, 0, 0, Math.PI / 2), xf(cyl(r * 0.55, r * 0.55, 0.05, 6, '#8d949a'), 0, 0, 0, 0, 0, Math.PI / 2)]); w.position.set(x, r, z); w.userData.r = r; wheels.push(w); group.add(w); }
  return { group, tanto, pavo, update(dt, sp, near) { tanto.pose(near ? 'sitwave' : 'sit'); tanto.update(dt, 0); pavo.update(dt, sp); wheels.forEach((w) => (w.rotation.x += sp * dt / w.userData.r)); } };
}
