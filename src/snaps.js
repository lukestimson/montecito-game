// Your selfies. Every one you take is kept as a small picture, and pinned up as a Polaroid on the corkboard in whatever home you own.
// The pictures live in this browser only, apart from the trip itself so saving stays quick.
import * as THREE from 'three';
import { box, cyl, ico, xf, mesh, textPlane, MAT_SHINY } from './geo.js';
import { sfx } from './audio.js';

const KEY = 'snaps', MOST = 12, PX = 256, ids = ['from', 'f', 'skip', 'task', 'at'], testing = ids.some((k) => new URLSearchParams(location.search).has(k)), V3 = THREE.Vector3;
let list = []; if (!testing) try { list = JSON.parse(localStorage.getItem(KEY)) || []; } catch { /* none yet */ }
const keep = () => { if (testing) return; for (;;) try { return localStorage.setItem(KEY, JSON.stringify(list)); } catch { if (list.length < 2) return; list.shift(); } }; // no room left: the oldest one goes
export const forget = () => { list = []; try { localStorage.removeItem(KEY); } catch { /* private mode */ } };
export const snaps = () => list;
// Called as the flash goes off. The picture is what's on screen at that moment, cropped square
export function selfieWith(g, who) {
  g.onDrawn = (cv) => { const s = Math.min(cv.width, cv.height * 0.82), k = document.createElement('canvas'); k.width = k.height = PX; const x = k.getContext('2d'); x.filter = 'saturate(1.08) contrast(1.04)'; x.drawImage(cv, (cv.width - s) / 2, (cv.height - s) * 0.42, s, s, 0, 0, PX, PX); list.push({ who, pic: k.toDataURL('image/jpeg', 0.8) }); while (list.length > MOST) list.shift(); keep(); };
}

const W = 0.265, H = 0.318, PIC = 0.228, BW = 1.62, BH = 1.12, PINS = ['#d8322a', '#2f6fb0', '#f2c14e', '#3f8f5a'], ORDER = [5, 6, 1, 2, 9, 10, 4, 7, 0, 3, 8, 11]; // from the middle out
const frac = (n) => { const v = Math.sin(n * 91.7) * 4371.3; return v - Math.floor(v); };
function polaroid({ who, pic }, i) {
  const g = new THREE.Group(), t = new THREE.Texture(), im = new Image(); im.onload = () => { t.needsUpdate = true; }; t.image = im; t.colorSpace = THREE.SRGBColorSpace; im.src = pic; g.add(mesh([xf(box(W, H, 0.004, '#fdfbf4', 0.01), 0, 0, 0)]));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(PIC, PIC), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); p.position.set(0, (H - PIC) / 2 - 0.0185, 0.0032); p.receiveShadow = true; g.add(p);
  const first = who.length > 13 ? who.split(' ')[0] : who, l = textPlane(first, 0.034, { color: '#2b2622', font: 'Permanent Marker', weight: 400, pad: 4 }), k = Math.min(1, (W - 0.03) / l.geometry.parameters.width); l.scale.setScalar(k); l.position.set(0, -H / 2 + 0.032, 0.0034); g.add(l);
  g.add(mesh([xf(ico(0.0125, 0, PINS[i % 4]), 0, H / 2 - 0.013, 0.014), xf(cyl(0.004, 0.006, 0.012, 6, PINS[i % 4]), 0, H / 2 - 0.013, 0.007, 0, Math.PI / 2)], MAT_SHINY)); g.rotation.z = (frac(i + 3) - 0.5) * 0.2; return g;
}
// at: [x, y, z, ry], flat against a wall
export function hangCork(g, ui, room, life) {
  const [x, y, z, ry, size = 1] = room.cork, o = new THREE.Group(), L = [box(BW, BH, 0.03, '#c79a64', 0.02)]; for (let i = 0; i < 90; i++) L.push(xf(box(0.02 + frac(i) * 0.03, 0.012, 0.001, ['#b5854f', '#d6ae7a', '#a87845'][i % 3], 0), (frac(i * 3.1) - 0.5) * (BW - 0.1), (frac(i * 7.7) - 0.5) * (BH - 0.1), 0.0155, 0, 0, frac(i * 1.7) * 3)); for (const s of [1, -1]) L.push(xf(box(BW + 0.08, 0.05, 0.05, '#7a4f34', 0.05), 0, s * BH / 2, 0.01), xf(box(0.05, BH + 0.05, 0.05, '#7a4f34', 0.05), s * BW / 2, 0, 0.01)); o.add(mesh(L)); o.position.set(x + Math.sin(ry) * 0.02, y, z + Math.cos(ry) * 0.02); o.rotation.y = ry; o.scale.setScalar(size); room.scene.add(o);
  // Newest in the middle
  const all = [...list].reverse(); all.forEach((q, i) => { const c = ORDER[i], p = polaroid(q, list.length - i); p.position.set((c % 4 - 1.5) * 0.375 + (frac(i + 20) - 0.5) * 0.04, (1 - Math.floor(c / 4)) * 0.345 + (frac(i + 40) - 0.5) * 0.02, 0.0185 + i * 0.0004); o.add(p); });
  if (!all.length) { const n = new THREE.Group(); n.add(mesh([box(0.36, 0.3, 0.003, '#ffe27a', 0.01)])); const t = textPlane('SELFIES\nGO HERE', 0.13, { color: '#3a2c14', font: 'Permanent Marker', weight: 400, pad: 6 }); t.position.z = 0.003; n.add(t, mesh([xf(ico(0.014, 0, PINS[0]), 0, 0.13, 0.012)], MAT_SHINY)); n.position.set(0.02, 0.03, 0.0185); n.rotation.z = -0.06; o.add(n); }
  const p = g.player.pos, f = (d) => new V3(x + Math.sin(ry) * d, y, z + Math.cos(ry) * d); let busy = false;
  const look = () => { busy = true; return life.scene(f(life.tall() ? 2.6 : 1.55).setY(y + 0.02), f(0), life.tall() ? 50 : 48, async (aim, ask) => { g.player.group.visible = false; sfx.click(); if (!all.length) ui.say(null, 'Nothing here yet. Somebody famous is usually out walking. Take a selfie with them.', 5200); await ask([{ label: all.length ? 'Lovely' : 'Will do' }]); }).then(() => { busy = false; }); };
  return { offers: () => { const s = f(0.95), d = Math.hypot(p.x - s.x, p.z - s.z); return !busy && life.offers && d < 1.05 ? [{ label: all.length ? 'Look at your photos' : 'Look at the corkboard', icon: 'cam', run: look, d: d + 0.25 }] : []; } };
}
