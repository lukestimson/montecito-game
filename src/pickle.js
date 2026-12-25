// Ryan has a court at noon and needs a fourth. He has always needed a fourth. Angela has heard.
import * as THREE from 'three';
import { box, cyl, ico, loft, xf, mesh, paint, lerp, clamp, angDiff, MAT, MAT_SHINY, OCT, HEX } from './geo.js';
import { makePerson } from './people.js';
import { makeFineCap } from './caps.js';
import { bubble } from './ui.js';
import { sfx } from './audio.js';

const SAY = [['You want to play pickleball? Got a court reserved at noon but need a 4th!', 'He’s asked eleven people today. One of them was a dog.'], ['It’s basically tennis, but you win more!', 'It’s always noon. We always need a fourth.'], ['Rule number one: stay out of the kitchen!', 'Yes, he owns it all in orange. No, I didn’t help.']];

// ---------- The paddle, drawn in the pixels of the reference photo ----------
const PX = 0.27 / 770, OUT = [[205, 56], [485, 56], [560, 84], [598, 150], [606, 400], [606, 600], [572, 676], [400, 800], [394, 850], [296, 850], [290, 800], [118, 676], [84, 600], [84, 400], [92, 150], [130, 84]], HOLE = [[208, 640], [240, 628], [345, 660], [450, 628], [482, 640], [480, 668], [452, 692], [368, 740], [322, 740], [238, 692], [210, 668]];
let art; function face() {
  if (art) return art; const c = document.createElement('canvas'), x = c.getContext('2d'), S = 0.75; c.width = 690 * S; c.height = 900 * S; x.scale(S, S); x.fillStyle = '#c5bc8f'; x.fillRect(0, 0, 690, 900); x.lineJoin = 'round';
  x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 2; for (let i = 0; i < 26; i++) { x.beginPath(); for (let j = 0; j <= 30; j++) x.lineTo(60 + j * 19, 40 + i * 32 + Math.sin(j * 0.55 + i * 0.5) * 14); x.stroke(); }
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(162, 287); x.quadraticCurveTo(370, 160, 620, 200); x.lineTo(620, 482); x.quadraticCurveTo(330, 535, 122, 390); x.lineTo(210, 346); x.closePath(); x.fill();
  x.strokeStyle = '#c5bc8f'; x.lineWidth = 27; x.beginPath(); x.moveTo(630, 330); x.quadraticCurveTo(520, 190, 400, 216); x.quadraticCurveTo(350, 226, 308, 258); x.lineTo(620, 430); x.stroke(); x.beginPath(); x.moveTo(178, 312); x.lineTo(400, 428); x.quadraticCurveTo(490, 476, 630, 440); x.stroke();
  x.fillStyle = '#17181a'; x.beginPath(); x.moveTo(60, 466); x.lineTo(430, 640); x.lineTo(620, 730); x.lineTo(620, 900); x.lineTo(60, 900); x.closePath(); x.fill(); x.strokeStyle = 'rgba(214,206,170,.45)'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(84, 500 + i * 22); x.lineTo(300 - i * 8, 604 + i * 18); x.stroke(); }
  x.fillStyle = '#17181a'; x.beginPath(); x.ellipse(250, 126, 27, 14, 0, 0, 7); x.fill(); x.strokeStyle = '#c5bc8f'; x.lineWidth = 5; x.beginPath(); x.moveTo(228, 121); x.lineTo(270, 133); x.stroke(); x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = 'italic 900 34px Arial Black, Arial, sans-serif'; x.fillText('SELKIRK', 284, 124, 170); x.font = '700 40px Arial, sans-serif'; x.letterSpacing = '6px'; x.fillText('LUXX', 384, 562, 150); x.letterSpacing = '0px'; x.save(); x.translate(412, 764); x.rotate(-0.55); x.font = 'italic 700 17px Arial, sans-serif'; x.fillText('CONTROL AIR', 0, 0, 110); x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return art = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 });
}
export function makePaddle() {
  const g = new THREE.Group(), P = (l) => l.map(([x, y]) => new THREE.Vector2((x - 345) * PX, (1040 - y) * PX)), shape = new THREE.Shape(P(OUT)); shape.holes = [new THREE.Path(P(HOLE))]; const D = 0.013, body = new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false }); body.translate(0, 0, -D / 2);
  g.add(mesh([paint(body.toNonIndexed ? (body.index ? body.toNonIndexed() : body) : body, '#1b1c1e', 0.02), xf(cyl(0.0175, 0.0175, 0.13, 8, '#f4f3ef', 0.03), 0, -0.002, 0, 0, 0, 0, [1.05, 1, 0.85]), ...[0, 1, 2, 3, 4].map((i) => xf(cyl(0.0184, 0.0184, 0.003, 8, '#d6d4cd', 0), 0, -0.05 + i * 0.025, 0, 0, 0, 0.16, [1.05, 1, 0.85])), xf(cyl(0.019, 0.019, 0.012, 8, '#141517', 0), 0, 0.066, 0, 0, 0, 0, [1.05, 1, 0.85]), xf(cyl(0.021, 0.02, 0.01, 8, '#141517', 0), 0, -0.07, 0, 0, 0, 0, [1.05, 1, 0.85])]));
  for (const s of [1, -1]) { const f = new THREE.ShapeGeometry(shape), p = f.attributes.position, u = f.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) / PX + 345) / 690, 1 - (1040 - p.getY(i) / PX) / 900); const m = new THREE.Mesh(f, face()); m.position.z = s * (D / 2 + 0.0006); if (s < 0) m.rotation.y = Math.PI; g.add(m); }
  g.scale.setScalar(1.28); return g;
}

// ---------- Ryan ----------
export function makeRyan() {
  const O = '#f47a1f', D = '#d9620f', skin = '#d39a78', p = makePerson({ skin, hair: 'bald', hairColor: '#a7a39d', browColor: '#8a7f74', eye: '#5b6e78', topColor: O, sleeves: 'short', bottom: 'shorts', bottomColor: O, shoeColor: O, sole: '#fbe9d8', smile: false, h: 1.1, w: 1.06 }), l = [];
  // Tennis polo: stand-up collar, open placket, hem over the shorts
  l.push(loft([{ y: -0.085, x: 0.182, z: 0.134 }, { y: 0.03, x: 0.172, z: 0.128 }, { y: 0.2, x: 0.184, z: 0.132 }, { y: 0.33, x: 0.202, z: 0.124 }], O, OCT, 0.035), xf(box(0.36, 0.012, 0.012, D, 0.03), 0, -0.075, 0.1315)); for (const s of [1, -1]) l.push(xf(box(0.1, 0.052, 0.014, '#ff8a30', 0.03), s * 0.064, 0.432, 0.082, s * 0.55, -0.42, s * -0.42), xf(box(0.02, 0.05, 0.13, '#ff8a30', 0.03), s * 0.093, 0.445, 0.01, 0, 0, s * 0.36)); l.push(xf(paint(new THREE.CircleGeometry(0.052, 3).toNonIndexed(), skin, 0.02), 0, 0.392, 0.1255, 0, -0.3, -Math.PI / 2, [1.5, 0.72, 1]), xf(box(0.03, 0.11, 0.008, D, 0.02), 0, 0.302, 0.1315, 0, -0.04), xf(ico(0.0065, 0, '#fff3e6'), 0, 0.325, 0.137), xf(ico(0.0065, 0, '#fff3e6'), 0, 0.28, 0.1375)); p.bone('spine').add(mesh(l));
  // Orange crew socks, white swoosh of trainer foam, elbow strap from too much pickleball
  for (const q of ['L', 'R']) { const s = q === 'L' ? 1 : -1; p.bone('shin' + q).add(mesh([loft([{ y: -0.31, x: 0.046, z: 0.05 }, { y: -0.2, x: 0.054, z: 0.058 }, { y: -0.185, x: 0.055, z: 0.059 }], O, OCT, 0.04), loft([{ y: -0.212, x: 0.056, z: 0.06 }, { y: -0.2, x: 0.056, z: 0.06 }], '#fff3e6', OCT, 0.02)])); if (q === 'R') p.bone('foreR').add(mesh([loft([{ y: -0.085, x: 0.054, z: 0.058 }, { y: -0.035, x: 0.058, z: 0.062 }], '#1b1b1e', OCT, 0.04), xf(box(0.03, 0.036, 0.02, '#2c2c31'), s * 0.055, -0.06, 0.01)])); }
  // The laugh: he's always mid-laugh
  const arc = (r, c, n = 9) => paint(new THREE.CircleGeometry(r, n, Math.PI, Math.PI).toNonIndexed(), c, 0), laugh = new THREE.Group(); laugh.add(mesh([xf(arc(0.066, '#7c2a2c'), 0, 0.02, 0, 0, 0, 0, [1, 1.02, 1]), xf(arc(0.058, '#ffffff'), 0, 0.017, 0.0022, 0, 0, 0, [1, 0.42, 1]), xf(arc(0.034, '#e07a7c'), 0, -0.018, 0.002, 0, 0, 0, [1, 0.72, 1]), ...[1, -1].map((s) => xf(box(0.012, 0.05, 0.008, '#b97f5f', 0), s * 0.079, 0.026, -0.006, s * 0.3, 0, s * 0.4))], MAT, false, false)); laugh.position.set(0, 0.098, 0.1475); p.bone('head').add(laugh);
  const cap = makeFineCap('birnam'); cap.scale.setScalar(1.05); cap.position.set(0, 0.278, 0.004); cap.rotation.set(-0.06, 0, 0); p.bone('head').add(cap);
  const paddle = makePaddle(); p.bone('foreR').add(paddle); return { p, paddle, laugh };
}

// ---------- Angela ----------
export function makeAngela() {
  const K = '#19191d', p = makePerson({ fem: true, skin: '#e9bb98', hair: 'waves', hairUp: 0.15, hairOpen: 0.026, hairColor: '#0f0e12', hair2: '#1d1b22', browColor: '#1a1618', eye: '#4a3526', topColor: K, sleeves: 'short', bottomColor: '#202026', shoeColor: '#141417', sole: '#f4f2ee', smile: true, lips: '#b85a5c', earrings: '#e3bf62', h: 1.03, w: 1.02 }), l = [];
  l.push(loft([{ y: -0.06, x: 0.156, z: 0.112 }, { y: 0.02, x: 0.148, z: 0.107 }, { y: 0.1, x: 0.14, z: 0.103 }], K, OCT, 0.07), xf(paint(new THREE.CircleGeometry(0.05, 3).toNonIndexed(), '#e9bb98', 0.02), 0, 0.392, 0.107, 0, -0.32, -Math.PI / 2, [1.35, 0.8, 1])); { const t = paint(new THREE.TorusGeometry(0.062, 0.0032, 4, 16).toNonIndexed(), '#e8c565', 0); l.push(xf(t, 0, 0.418, 0.045, 0, Math.PI / 2 - 0.5)); }
  // Denim jacket knotted at the waist, washed black, and shades pushed up in her hair
  for (const s of [1, -1]) l.push(xf(loft([{ y: -0.15, x: 0.016, z: 0.012 }, { y: -0.03, x: 0.024, z: 0.016 }, { y: 0.02, x: 0.016, z: 0.012 }], '#3b3d45', HEX, 0.08), s * 0.032, -0.065, 0.125, 0, -0.06, s * 0.24)); l.push(loft([{ y: -0.1, x: 0.163, z: 0.12 }, { y: -0.04, x: 0.166, z: 0.122 }], '#3b3d45', OCT, 0.08), xf(box(0.05, 0.036, 0.03, '#4a4c55', 0.06), 0, -0.062, 0.128, 0, 0, 0.3), xf(loft([{ y: -0.36, x: 0.13, z: 0.02 }, { y: -0.18, x: 0.15, z: 0.03 }, { y: -0.04, x: 0.135, z: 0.03 }], '#363841', OCT, 0.08), 0, 0, -0.118, 0, 0.09)); p.bone('spine').add(mesh(l));
  p.bone('head').add(mesh([...[1, -1].map((s) => xf(cyl(0.05, 0.046, 0.016, 8, '#121215', 0.04), s * 0.062, 0.375, 0.128, 0, 0.95, 0, [1.12, 1, 0.9])), xf(box(0.034, 0.01, 0.012, '#c9a24d', 0), 0, 0.382, 0.14, 0, -0.5), ...[1, -1].map((s) => xf(box(0.008, 0.012, 0.15, '#121215', 0), s * 0.142, 0.352, 0.05, 0, 0.18))], MAT_SHINY)); return p;
}

export function createPickle(npcs) {
  const { scene, st } = npcs, R = st.road, { p: ryan, paddle, laugh } = makeRyan(), angela = makeAngela(), S = { s: 0, dir: -1, side: 1, a: null, hold: 0 }, V = new THREE.Vector3(), ball = mesh([ico(0.043, 1, '#d8ec3a', 0.05), ...Array.from({ length: 12 }, (_, i) => { const y = 1 - (i + 0.5) / 6, a = i * 2.4, r = Math.sqrt(1 - y * y); return xf(ico(0.0085, 0, '#7f9120', 0), Math.cos(a) * r * 0.0405, y * 0.0405, Math.sin(a) * r * 0.0405); })]); scene.add(ryan.group, angela.group, ball); let wait = 0, next = null, i = 0, up = 0, t = 0, hop = 0;
  const two = [{ p: ryan, d: 11.9, who: 'Ryan', y: 2.35 }, { p: angela, d: 10.7, who: 'Angela', y: 2.2 }], say = (k, text, o) => bubble(two[k].p.group, text, { who: two[k].who, y: two[k].y, t: 4, ...o });
  // Walking: paddle hangs at his side. Asking: paddle out flat, ball going tock, tock, tock
  ryan.after = () => { const a = ryan.bone('armR'), f = ryan.bone('foreR'), tap = Math.max(0, 1 - hop * 9) * 0.1; if (up > 0.01) { a.rotation.set(lerp(a.rotation.x, -0.42 + tap, up), lerp(a.rotation.y, 0, up), lerp(a.rotation.z, -0.2, up)); f.rotation.set(lerp(f.rotation.x, -1.14 + tap, up), 0, lerp(f.rotation.z, 0.1, up)); } paddle.position.set(0, -0.285, 0.02); paddle.rotation.set(lerp(0.2, 0, up), lerp(1.25, 0, up), Math.PI); laugh.scale.y = 0.85 + Math.abs(Math.sin(t * 5)) * 0.2; };
  return { walk: S, ryan, angela, show(on) { for (const q of two) { q.p.group.visible = on; q.p.pose(null); q.a = undefined; } ball.visible = false; S.hold = wait = up = 0; next = null; }, keep: () => two.map((q) => ({ x: q.p.pos.x, y: 1.75, z: q.p.pos.z, r: 0.35, w: 2 })),
    update(dt, g, pl) {
      t += dt; const near = S.a === null ? 99 : Math.min(...two.map((q) => Math.hypot(q.p.pos.x - pl.x, q.p.pos.z - pl.z))), chat = g.control && near < 4.6 && S.hold < 13, v = 1.2; S.hold = chat ? S.hold + dt : near > 9 ? 0 : S.hold; if (!chat) S.s += S.dir * v * dt; up = clamp(up + (chat ? dt * 3 : -dt * 3), 0, 1);
      for (const q of two) { const h = npcs.heading(R, S.s, S.side * q.d, S.dir); if (q.a === undefined) q.a = h.a; q.p.pos.set(h.x, 0, h.z); q.a += angDiff(q.a, chat ? Math.atan2(pl.x - h.x, pl.z - h.z) : h.a) * Math.min(1, dt * 4); q.p.group.rotation.y = q.a; q.p.pose(chat && q.p === angela && S.hold > 3 && S.hold < 4.6 ? 'waveL' : null); q.p.update(dt, chat ? 0 : v); if (g.control && pl.y < 1.2) { const ex = pl.x - h.x, ez = pl.z - h.z, d = Math.hypot(ex, ez) || 1; if (d < 0.68) { pl.x += ex / d * (0.68 - d); pl.z += ez / d * (0.68 - d); } } } S.a = 0;
      const was = hop; hop += dt; const T = 0.62; if (hop > T) { hop %= T; if (up > 0.9 && g.control) sfx.tock?.(ryan.pos); } ball.visible = up > 0.85; if (ball.visible) { ryan.group.updateMatrixWorld(true); paddle.localToWorld(V.set(0, 0.25, 0)); const k = hop / T; ball.position.set(V.x, V.y + 0.05 + 4 * k * (1 - k) * 0.42, V.z); ball.rotation.x += dt * 7; }
      wait -= dt; if (next && (next.t -= dt) < 0) { say(1, next.text, { wait: true }); next = null; wait = 8; } if (!g.control || next || wait > 0 || near > 7.5) return; const [a, b] = SAY[i++ % SAY.length]; say(0, a, { wait: near > 5, t: 4.4 }); next = { t: 3.6, text: b };
    } };
}
