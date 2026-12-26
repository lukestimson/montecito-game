// Boarding: you hold out a paper ticket, the gate agent takes it, scans it on the beat and hands it back. Seen through the traveler's own eyes.
import * as THREE from 'three';
import { box, cyl, ico, loft, xf, mesh, textPlane, paint, clamp, lerp, smooth, rr, MAT, MAT_SHINY, MAT_GLOW, OCT } from './geo.js';
import { makePerson } from './people.js';
import { makeAirliner } from './airliner.js';
import { handGeo, armGeo, PINCH } from './hand.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), TW = 0.27, TH = 0.112;
const AGENTS = { KENYA: { skin: '#6d4531', hairColor: '#1d1513' }, KOREA: { skin: '#f0c9a6', hairColor: '#1b1719' }, INDIA: { skin: '#b17b52', hairColor: '#1c1412' }, LA: { skin: '#d9a077', hairColor: '#7a4a2a' } };

// The ticket: printed card with a tear-off stub
function ticketFace(T, name) {
  const c = document.createElement('canvas'), W = c.width = 1280, H = c.height = 531, x = c.getContext('2d'), ink = '#1b2233', soft = '#7b8090', S = 905; x.fillStyle = '#fdf9ef'; x.fillRect(0, 0, W, H);
  const F = (w, s) => (x.font = `${w} ${s}px "Barlow Condensed", "Arial Narrow", sans-serif`), t = (s, X, Y, w, z, col = ink, max) => { F(w, z); x.fillStyle = col; x.fillText(s, X, Y, max); };
  x.fillStyle = '#22314f'; x.fillRect(0, 0, W, 86); T.flag.forEach((f, i) => { x.fillStyle = f; x.fillRect(i * W / 3, 86, W / 3 + 1, 11); });
  const jet = (X, Y, s, col) => { x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = col; x.beginPath(); [[22, 0], [14, -3], [3, -3], [-8, -19], [-13, -19], [-6, -3], [-15, -3], [-20, -9], [-24, -9], [-20, 0], [-24, 9], [-20, 9], [-15, 3], [-6, 3], [-13, 19], [-8, 19], [3, 3], [14, 3]].forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p)); x.fill(); x.restore(); };
  jet(58, 43, 1.25, '#ff8a3a'); t('MIDDLE SEAT AIRWAYS', 100, 60, 700, 50, '#fff'); x.textAlign = 'right'; t('BOARDING PASS', S - 30, 57, 600, 38, '#ffcf9f'); x.textAlign = 'left'; t('BOARDING PASS', S + 34, 57, 600, 38, '#ffcf9f');
  t('Passenger', 40, 136, 500, 25, soft); t(name.toUpperCase(), 40, 180, 700, 44, ink, 420);
  t(T.code, 36, 318, 700, 150); t('SBA', 400, 318, 700, 150); jet(318, 268, 2.1, '#ff6a1a'); x.strokeStyle = '#ff6a1a'; x.lineWidth = 5; x.setLineDash([9, 9]); x.beginPath(); x.moveTo(232, 268); x.lineTo(266, 268); x.moveTo(368, 268); x.lineTo(392, 268); x.stroke(); x.setLineDash([]); t(T.city, 42, 356, 600, 32, soft); t('Santa Barbara', 406, 356, 600, 32, soft);
  [['Flight', 'MS 1284'], ['Gate', '38'], ['Boards', '5:12'], ['Group', '9 of 9']].forEach(([a, b], i) => { const X = 40 + i * 148; t(a, X, 408, 500, 25, soft); t(b, X, 452, 700, 44); }); t('Legroom sold separately.', 40, 504, 500, 26, soft);
  x.fillStyle = '#ff6a1a'; x.fillRect(640, 120, 235, 118); t('Seat', 658, 152, 600, 27, '#fff'); t('38E', 656, 224, 700, 84, '#fff'); t('middle', 768, 222, 600, 34, '#fff');
  const code = (X, Y, n, m, a, b) => { x.fillStyle = ink; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (i < 2 || i > n - 3 ? i % 2 === (i < 2 ? 0 : (n - 1) % 2) || i === 0 || i === n - 1 : Math.random() < 0.52) x.fillRect(X + i * a, Y + j * b, a + 0.4, b + 0.4); }; code(640, 262, 47, 20, 5, 11.6);
  // Stub, below its header
  t(name.toUpperCase(), S + 34, 150, 700, 34, ink, 310); t(`${T.code} to SBA`, S + 34, 218, 700, 60); t('MS 1284', S + 34, 270, 600, 36, soft); t('38E', S + 34, 356, 700, 84); t('middle', S + 150, 354, 600, 34, '#ff6a1a'); for (let i = 0, X = S + 34; X < W - 44; i++) { const w = 2 + Math.random() * 7; x.fillStyle = ink; x.fillRect(X, 388, w, 92); X += w + 2 + Math.random() * 6; } t('Sorry about the seat.', S + 34, 512, 500, 25, soft);
  x.fillStyle = '#b9b2a0'; for (let y = 6; y < H; y += 17) { x.beginPath(); x.arc(S, y, 3.4, 0, 7); x.fill(); } const g = x.createLinearGradient(S - 14, 0, S + 14, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,.09)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(S - 14, 0, 28, H);
  const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; return q;
}
export function makeTicket(T, name) {
  const g = new THREE.Group(), bend = (geo) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - (p.getX(i) / TW * 2) ** 2 * 0.006); geo.computeVertexNormals(); return geo; };
  const mat = new THREE.MeshStandardMaterial({ map: ticketFace(T, name), roughness: 0.75, emissive: '#ffffff', emissiveIntensity: 0.12 }); mat.emissiveMap = mat.map; const face = new THREE.Mesh(bend(new THREE.PlaneGeometry(TW, TH, 12, 1)), mat); face.position.z = 0.0009;
  const back = mesh([paint(bend(new THREE.BoxGeometry(TW, TH, 0.0014, 12, 1, 1)), '#efe7d4', 0.01)]); g.add(face, back); return { g, mat };
}

function hall(T, low) {
  const g = new THREE.Group(), L = [], S = [], G = [], navy = '#22314f', steel = '#aeb8be';
  // Floor, carpet and ceiling
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) L.push(xf(box(1.96, 0.1, 1.96, (i + j) % 2 ? '#7b8792' : '#828e99', 0.02), (i - 4) * 2, -0.05, 1 - j * 2)); L.push(xf(box(3.4, 0.02, 9, '#35506e', 0.05), 3.6, 0.01, -4.4)); G.push(xf(box(24, 0.2, 16, '#b9b4aa', 0), 0, 4.5, -5)); for (let i = 0; i < 7; i++) L.push(xf(box(24, 0.16, 0.12, '#cfd0cb', 0.02), 0, 4.32, 1.4 - i * 1.9)); for (let i = 0; i < 6; i++) for (const x of [-4.2, 0, 4.2]) G.push(xf(box(2.6, 0.05, 0.22, '#fff6e0', 0), x, 4.36, 0.5 - i * 1.9));
  // Wall of glass
  for (let i = 0; i <= 10; i++) S.push(xf(box(0.12, 4.4, 0.2, steel, 0.03), -8 + i * 1.6, 2.2, -8.2)); for (const y of [0.35, 1.05, 3.1]) S.push(xf(box(17, 0.09, 0.16, steel, 0.03), 0, y, -8.2)); L.push(xf(box(17, 0.36, 0.3, '#c9ccc8', 0.02), 0, 0.18, -8.2));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(17, 4.4), new THREE.MeshBasicMaterial({ color: '#cfe6f2', transparent: true, opacity: 0.12, depthWrite: false })); glass.position.set(0, 2.2, -8.25); g.add(glass);
  // Outside: apron, our plane at the stand, trucks, hills against an early sky
  L.push(xf(box(180, 0.1, 90, '#8d9196', 0.04), 0, -3.4, -54), xf(box(60, 0.02, 0.5, '#f2c14e'), 0, -3.33, -20, 0.12)); const plane = makeAirliner(T); plane.position.set(-3, 0.2, -30); plane.rotation.y = 1.2; plane.scale.setScalar(0.78); g.add(plane);
  for (let i = 0; i < 9; i++) L.push(xf(loft([{ y: -3.4, x: rr(12, 18), z: 8 }, { y: rr(1, 6), x: rr(3, 7), z: 2 }], '#8a86a0', OCT, 0.05), -72 + i * 18, 0, -98)); for (const [x, z, c] of [[9, -19, '#f4f1ea'], [-15, -21, '#ffb52e']]) { L.push(xf(box(4, 1.7, 1.8, c, 0.03), x, -2.2, z), xf(box(1.3, 1.2, 1.7, '#e9e6dd', 0.03), x + 2.6, -2.5, z), xf(box(0.5, 0.6, 1.5, '#2b3540'), x + 3.1, -2.2, z)); for (const k of [-1.2, 1, 2.8]) L.push(xf(cyl(0.45, 0.45, 1.9, 8, '#1b1b1d'), x + k, -3, z, 0, Math.PI / 2)); }
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(300, 90, 1, 14), new THREE.ShaderMaterial({ depthWrite: false, fog: false, vertexShader: 'flat varying float h; void main(){ h=position.y/45.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'flat varying float h; void main(){ gl_FragColor=vec4(mix(mix(vec3(1.,.66,.36),vec3(.95,.52,.42),smoothstep(-.25,.05,h)),vec3(.25,.36,.62),smoothstep(0.,.5,h)),1.);\n#include <colorspace_fragment>\n }' })); sky.position.set(0, 16, -120); sky.renderOrder = -5; g.add(sky); G.push(xf(cyl(6, 6, 0.2, 14, '#ffe9b0', 0), 34, 6, -112, 0, Math.PI / 2));
  // The door to the jet bridge, with its sign
  L.push(xf(box(2.7, 3.2, 0.5, '#dcdcd6', 0.02), 3.7, 1.6, -7.4), xf(box(1.7, 2.35, 0.1, '#3a4552', 0.02), 3.7, 1.18, -7.14), xf(box(1.5, 2.2, 0.06, '#7d8a96', 0.03), 3.7, 1.12, -7.1)); for (let i = 0; i < 4; i++) L.push(xf(box(1.4 - i * 0.24, 2.05 - i * 0.26, 0.03, i % 2 ? '#93a0aa' : '#66727e', 0.02), 3.7, 1.05, -7.06 + i * 0.012)); G.push(xf(box(2.5, 0.52, 0.12, '#1b2740', 0), 3.7, 2.86, -7.1));
  const sign = (s, h, x, y, z, o) => { const p = textPlane(s, h, { font: 'Barlow Condensed, sans-serif', pad: 10, ...o }); p.position.set(x, y, z); g.add(p); return p; }; sign('Gate 38    Santa Barbara', 0.32, 3.7, 2.86, -7.03, { color: '#ffd9a0' });
  // Hanging board
  L.push(xf(box(3.9, 1.12, 0.14, '#1a2130', 0.02), -2.6, 3.02, -5.4)); for (const x of [-4, -1.2]) S.push(xf(cyl(0.025, 0.025, 0.9, 6, steel), x, 3.95, -5.4)); [['5:55', 'Santa Barbara', 'Boarding', '#8df0a8'], ['6:20', 'London', 'Delayed', '#ffb36b'], ['6:40', 'Somewhere else', 'Go to gate', '#dfe6ee']].forEach(([a, b, c, col], i) => { const y = 3.36 - i * 0.33; for (const [s, X, k] of [[a, -4.12, '#dfe6ee'], [b, -2.95, '#ffffff'], [c, -1.28, col]]) sign(s, 0.27, X, y, -5.32, { color: k }); });
  // Rows of seats with a few people who got here far too early
  for (const [x, z] of [[-4.6, -6.3], [0.4, -6.6]]) { S.push(xf(box(3.4, 0.07, 0.1, '#8b949a'), x, 0.36, z)); for (let i = 0; i < 5; i++) L.push(xf(box(0.56, 0.07, 0.5, navy, 0.05), x - 1.36 + i * 0.68, 0.43, z), xf(box(0.56, 0.54, 0.07, navy, 0.05), x - 1.36 + i * 0.68, 0.76, z - 0.26, 0, -0.16)); }
  for (const [x, z, o] of [[-4.6, -6.2, { skin: '#c98d62', hair: 'short', topColor: '#d9742b', bottomColor: '#3c4a5e' }], [-5.96, -6.2, { fem: true, skin: '#e8b48c', hair: 'bob', topColor: '#5f8f8a', bottomColor: '#2c3340' }], [1.08, -6.5, { skin: '#8a5a3c', hair: 'fade', topColor: '#e9e2d0', bottomColor: '#5a4a3c', hat: ['#27466b', '#27466b'] }]]) { const p = makePerson(o); p.pos.set(x, 0, z); p.pose('sit', true); g.add(p.group); }
  // Rope line
  for (const [x, z] of [[1.7, -1.6], [2.1, -3.2], [2.3, -5]]) S.push(xf(cyl(0.02, 0.02, 0.95, 8, '#d9b25c'), x, 0.48, z), xf(cyl(0.14, 0.17, 0.04, 10, '#d9b25c'), x, 0.03, z), xf(ico(0.04, 0, '#d9b25c'), x, 0.98, z)); for (const [a, b] of [[[1.7, -1.6], [2.1, -3.2]], [[2.1, -3.2], [2.3, -5]]]) for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6, dip = (1 - (u * 2 - 1) ** 2) * 0.2; L.push(xf(box(0.035, 0.035, 0.32, '#a8313a', 0.06), lerp(a[0], b[0], u), 0.9 - dip, lerp(a[1], b[1], u), Math.atan2(b[0] - a[0], b[1] - a[1]), (u - 0.5) * -0.7)); }
  // Podium: wood front, stone top, keyboard, screen turned to the agent, stack of tickets, bell
  L.push(xf(box(1.5, 0.98, 0.42, '#8a5f43', 0.05), 0, 0.49, -0.5), xf(box(1.62, 0.05, 0.54, '#eee9df', 0.02), 0, 1.005, -0.48)); S.push(xf(box(0.03, 0.2, 0.03, '#33383f'), 0.5, 1.12, -0.6), xf(box(0.44, 0.27, 0.025, '#22262c'), 0.5, 1.28, -0.58, 0.35, 0.08), xf(box(0.34, 0.016, 0.12, '#30353c'), 0.36, 1.04, -0.62, 0.1), xf(cyl(0.045, 0.05, 0.02, 12, '#d9b25c'), -0.42, 1.045, -0.4), xf(ico(0.034, 1, '#e8c56e'), -0.42, 1.062, -0.4)); L.push(xf(box(0.3, 0.012, 0.16, '#22314f', 0.03), -0.56, 1.034, -0.52)); for (let i = 0; i < 5; i++) L.push(xf(box(0.22, 0.004, 0.09, i % 2 ? '#fdf9ef' : '#f0e8d6', 0.02), -0.56, 1.043 + i * 0.005, -0.52, i * 0.03 - 0.06));
  const logo = textPlane('MIDDLE SEAT AIRWAYS', 0.05, { color: '#fff', font: 'Barlow Condensed, sans-serif', pad: 4 }); logo.position.set(0.507, 1.29, -0.553); logo.rotation.set(0.08, 0.35, 0, 'YXZ'); g.add(logo);
  g.add(mesh(L, MAT, false), mesh(S, MAT_SHINY, false), mesh(G, MAT_GLOW, false, false)); return { g, plane };
}

// Read a list of [beat, ...numbers] at beat b, easing from one line to the next
const keys = (K, b) => { let i = 0; while (i < K.length - 2 && b > K[i + 1][0]) i++; const a = K[i], c = K[i + 1], k = smooth(clamp((b - a[0]) / (c[0] - a[0]), 0, 1)); return a.map((v, j) => lerp(v, c[j], k)); };

export function makeGate(T, name, look, low) {
  const g = new THREE.Group(), H = hall(T, low); g.add(H.g); const A = AGENTS[T.country], navy = '#22314f', ticket = makeTicket(T, name); g.add(ticket.g);
  const agent = makePerson({ fem: true, ...A, hair: 'bob', h: 1.0, topColor: navy, under: '#ffffff', scarf: '#ff6a1a', bottomColor: navy, smile: true, earrings: '#f2c14e', hands: false }); agent.pos.set(-0.02, 0, -0.94); agent.pose('hold', true); g.add(agent.group);
  { const head = agent.bone('head'), y = 0.392, hat = mesh([xf(loft([{ y: 0, x: 0.088, z: 0.094 }, { y: 0.045, x: 0.094, z: 0.1 }, { y: 0.075, x: 0.07, z: 0.078 }], navy, OCT, 0.04), 0.012, y, -0.01, 0, -0.16, -0.12), xf(loft([{ y: 0.004, x: 0.0915, z: 0.0975 }, { y: 0.017, x: 0.094, z: 0.1 }], '#ff6a1a', OCT, 0.03), 0.012, y, -0.01, 0, -0.16, -0.12), xf(ico(0.013, 0, '#f2c14e'), 0.012, y + 0.044, 0.09)], MAT, false, false); head.add(hat); const tag = textPlane('Here to help', 0.027, { color: '#22314f', bg: '#f2c14e', font: 'Barlow Condensed, sans-serif', pad: 12 }); tag.position.set(-0.098, 1.2 - 0.9, 0.124); tag.rotation.set(-0.06, -0.2, 0); agent.bone('spine').add(tag); for (const s of [-1, 1]) agent.bone('spine').add(mesh([xf(box(0.034, 0.012, 0.03, '#f2c14e'), s * 0.135, 1.348 - 0.9, 0.01, 0, 0, s * -0.28)], MAT, false, false)); }
  // Two pairs of hands: yours, and the agent's
  const bare = look.sleeves === 'short' || look.sleeves === 'none' || look.shuka, mine = mesh([...handGeo(look.skin), ...armGeo({ skin: look.skin, sleeve: bare ? null : look.topColor, cuff: look.cuff, bands: T.country === 'KENYA' ? ['#f4f1ea', '#c2342f', '#2f7a43', '#17171a'] : look.earrings || look.watch || look.hoops ? ['#f2c14e'] : [] }, 0.42)]), cuff = () => [loft([{ y: 0.002, x: 0.027, z: 0.034 }, { y: 0.026, x: 0.029, z: 0.035 }], '#ffffff', OCT, 0.02), xf(ico(0.031, 0, navy, 0.04), 0, 0.036, 0)], takes = mesh([...handGeo(A.skin), ...cuff()]);
  const gunG = (q) => xf(q, -0.034, -0.105, 0); // the scanner, built inside the agent's closed left hand
  const gun = mesh([...handGeo(A.skin, 'fist', true), ...cuff(), gunG(xf(box(0.03, 0.036, 0.13, '#2b2f36', 0.04), 0, 0.004, -0.005, 0, 0.12)), gunG(xf(box(0.052, 0.15, 0.046, '#ffc52e', 0.03), 0, -0.02, 0.078)), gunG(xf(box(0.058, 0.05, 0.052, '#2b2f36', 0.04), 0, -0.1, 0.08)), gunG(xf(box(0.036, 0.05, 0.012, '#2b2f36', 0.04), 0, 0.01, 0.104))]); g.add(mine, takes, gun);
  const lampM = new THREE.MeshBasicMaterial({ color: '#ff3b2e', toneMapped: false }), lamp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 0.008), lampM); lamp.position.set(-0.034, -0.12, 0.106); gun.add(lamp);
  // The beam: a thin fan from the scanner's mouth to a bright line on the barcode
  const fanG = new THREE.BufferGeometry(); fanG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); const beamM = new THREE.MeshBasicMaterial({ color: '#ff3b2e', transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.AdditiveBlending }), fan = new THREE.Mesh(fanG, beamM), lineM = new THREE.MeshBasicMaterial({ color: '#ff2a1e', toneMapped: false, transparent: true, opacity: 0.95 }), line = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.0022, 0.0006), lineM); fan.frustumCulled = false; line.position.set(0.026, 0, 0.0022); ticket.g.add(line); g.add(fan);

  // Ticket: beat, x, y, z, lean back, turn, roll. Then the camera: beat, eye, what it looks at
  const TK = [[8, 0.04, 1.34, 0.38, 0.62, -0.1, 0.12], [8.35, 0.02, 1.375, 0.33, 0.56, -0.05, 0.07], [8.95, -0.01, 1.2, -0.24, 0.92, 0.04, 0.03], [9.12, -0.015, 1.195, -0.26, 0.95, 0.06, 0.02], [9.5, -0.03, 1.215, -0.34, 0.74, 0.08, 0.03], [10.1, -0.03, 1.215, -0.34, 0.74, 0.08, 0.03], [10.35, -0.03, 1.24, -0.34, 0.72, 0.08, 0], [11.05, 0, 1.22, -0.2, 0.78, 0, -0.02], [11.45, 0, 1.22, -0.18, 0.78, 0, -0.02], [12, 0.03, 1.27, 0.08, 0.62, -0.08, 0.05]];
  const CK = low ? [[8, 0, 1.56, 0.96, 0, 1.3, -0.2], [9, 0, 1.52, 0.52, -0.01, 1.28, -0.6], [10, 0, 1.5, 0.4, -0.01, 1.29, -0.7], [12, 0, 1.54, 0.56, 0, 1.32, -0.7]] : [[8, 0, 1.53, 0.86, 0, 1.38, -0.2], [9, 0.02, 1.48, 0.46, -0.01, 1.38, -0.6], [10, 0.02, 1.47, 0.34, -0.01, 1.4, -0.7], [12, 0.03, 1.5, 0.52, 0.02, 1.43, -0.7]];
  // How each hand sits on the card: fingers behind it, thumb in front. d is the way the fingers point across the card, at the grip point
  const grip = (d, at) => { const m = new THREE.Matrix4(), X = V3(0, 0, 1), Y = V3(-d[0], -d[1], 0).normalize(), Z = X.clone().cross(Y); m.makeBasis(X, Y, Z); return m.setPosition(V3(at[0], at[1], 0.0005).sub(PINCH.clone().applyMatrix4(m))); };
  const G1 = grip([-0.72, 0.7], [0.1, -0.034]), G2 = grip([0.42, -0.9], [-0.1, 0.024]), m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), p = V3(), d = V3(), away = V3(), X = V3(), Y = V3(), Z = V3(), w0 = V3(), w1 = V3(), one = V3(1, 1, 1);
  // The rig reaches with its palm; these hands hang from the wrist, so aim a palm's length beyond it along the forearm
  const wrist = (s, at) => { const f = agent.bone('fore' + s); w0.copy(at).add(d.set(0, 0, 0.075)); for (let i = 0; i < 4; i++) { agent.grab(s, w0); f.updateWorldMatrix(true, false); f.localToWorld(d.set(0, -1, 0)); d.sub(w1.setFromMatrixPosition(f.matrixWorld)).normalize(); w0.copy(at).addScaledVector(d, 0.075); } agent.grab(s, w0); };
  agent.reach = { L: V3(), R: V3() }; const lookAt = V3();
  return { g, agent,
    // b: beat. Taken on 9, beep on 10, back in your hand by 11.5
    update(b, dt, cam) {
      const k = keys(TK, b), T0 = ticket.g; T0.position.set(k[1], k[2], k[3]); T0.rotation.set(-k[4], k[5], k[6], 'YXZ'); T0.updateMatrixWorld(true);
      // Your hand holds the card, lets go once the agent has it, and comes back for it
      const off = b < 10 ? smooth((b - 9.12) / 0.45) : 1 - smooth((b - 10.75) / 0.55); m.copy(T0.matrixWorld).multiply(G1); m.decompose(mine.position, mine.quaternion, one); mine.position.add(away.set(0.3, -0.3, 0).applyQuaternion(T0.quaternion).multiplyScalar(off)); // slides off along the card, so no finger passes through it
      mine.visible = off < 0.98;
      // The agent's hand comes up to meet it, then goes where the card goes
      const on = smooth((b - 8.25) / 0.65) * (1 - smooth((b - 11.55) / 0.4)); m.copy(T0.matrixWorld).multiply(G2); m.decompose(p, q, one); const wait = b < 9 ? w0.set(-0.2, 1.1, -0.5) : w0.set(-0.12, 1.16, -0.42); takes.position.copy(wait).lerp(p, on); takes.quaternion.copy(q); agent.reach.R.copy(takes.position);
      // Scanner up, across, and down again. After the beep that hand is free to wave you on
      const up = smooth((b - 8.95) / 0.45) * (1 - smooth((b - 10.4) / 0.4)), sweep = clamp((b - 9.42) / 0.56, 0, 1), beep = b >= 10; p.set(0.026, 0, 0).applyMatrix4(T0.matrixWorld); gun.position.set(lerp(0.24, low ? 0.17 : 0.2, up), lerp(1.1, 1.4, up), lerp(-0.6, -0.37, up)); Y.copy(gun.position).sub(p.clone().lerp(w1.set(0.1, 1.02, -0.4), 1 - up)).normalize(); Z.set(0, 1, 0).addScaledVector(Y, -Y.y).normalize(); X.crossVectors(Y, Z); gun.quaternion.setFromRotationMatrix(m.makeBasis(X, Y, Z)); agent.reach.L.copy(gun.position); gun.updateMatrixWorld(true);
      const lit = b > 9.42 && b < 10.32; line.visible = fan.visible = lit; const col = beep ? '#3dff86' : '#ff2a1e'; lineM.color.set(col); beamM.color.set(col); lampM.color.set(beep && b < 10.9 ? '#3dff86' : '#ff3b2e'); line.position.y = lerp(0.006, -0.046, beep ? 0.5 : 0.5 - Math.cos(sweep * Math.PI * 3) * 0.5); if (lit) { T0.updateMatrixWorld(true); const a = fanG.attributes.position; w0.set(-0.034, -0.236, 0.08).applyMatrix4(gun.matrixWorld); a.setXYZ(0, w0.x, w0.y, w0.z); w0.set(-0.031, 0, 0).applyMatrix4(line.matrixWorld); a.setXYZ(1, w0.x, w0.y, w0.z); w0.set(0.031, 0, 0).applyMatrix4(line.matrixWorld); a.setXYZ(2, w0.x, w0.y, w0.z); a.needsUpdate = true; } ticket.mat.emissive.set(beep && b < 10.6 ? '#b8ffd0' : '#ffffff'); ticket.mat.emissiveIntensity = 0.12 + (beep ? Math.exp(-(b - 10) * 5) * 0.5 : 0);
      agent.update(dt, 0); agent.bone('spine').rotation.x = 0.1 + smooth((b - 8.4) / 0.5) * 0.1 - smooth((b - 9.2) / 0.4) * 0.1 + smooth((b - 10.4) / 0.5) * 0.06; const nod = b > 10.15 && b < 11 ? Math.sin((b - 10.15) / 0.85 * Math.PI * 2) * 0.1 : 0; agent.bone('head').rotation.set(b > 9.15 && b < 10.1 ? 0.24 : 0.02 + nod, b > 9.15 && b < 10.1 ? -0.1 : 0.03, b > 10.2 ? 0.07 : 0); agent.group.updateMatrixWorld(true); for (const s of ['R', 'L']) wrist(s, agent.reach[s]);
      const c = keys(CK, b); cam.fov = low ? 66 : 52; cam.position.set(c[1], c[2], c[3]); cam.lookAt(lookAt.set(c[4], c[5], c[6]));
    } };
}
