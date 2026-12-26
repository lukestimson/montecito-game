// Travel montage: one template, dressed for the traveler's origin and cut to that country's score. 13 to 15 seconds.
import * as THREE from 'three';
import { smooth, clamp, MAT, MAT_SHINY, MAT_GLOW } from './geo.js';
import { homeScene, makeBag } from './home.js';
import { makePerson } from './people.js';
import { makeEarth } from './earth.js';
import { makeCabin } from './cabin.js';
import { makeGate } from './gate.js';
import { makeBridge, makeDesk } from './shots.js';
import { ui, el } from './ui.js';
import { load, score, setHome } from './audio.js';

const BPM = { KENYA: 124, KOREA: 104, INDIA: 112, LA: 100 };

export async function playIntro(g) {
  const { T, name, look, renderer } = g; const S = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.05, 400);
  const hemi = new THREE.HemisphereLight('#fff2dc', '#8a6a5a', 1.9), sun = new THREE.DirectionalLight('#ffe0b0', 2.4); S.fog = new THREE.Fog('#ffffff', 1e4, 1e5); S.add(hemi, sun, sun.target); // fog stays switched on, just far away, so no shader has to be rebuilt mid-montage
  const light = (x, y, z, tx = 0, tz = 0) => { sun.target.position.set(tx, 0, tz); sun.position.set(tx + x * 2.5, y * 2.5, tz + z * 2.5); };
  const daylight = () => { hemi.color.set('#fff2dc'); hemi.groundColor.set('#8a6a5a'); hemi.intensity = 1.9; sun.color.set('#ffe0b0'); sun.intensity = 2.4; light(4, 7, 6); S.fog.near = 1e4; S.fog.far = 1e5; }; sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; daylight();
  const groups = [], grp = (...o) => { const q = new THREE.Group(); q.visible = false; q.add(...o); S.add(q); groups.push(q); return q; };
  cam.aspect = innerWidth / innerHeight; const tall = cam.aspect < 0.8, baseF = tall ? 74 : 55;
  // 1 home
  const home = homeScene(T), g1 = grp(home.g); const trav = makePerson(look); trav.pos.set(0.2, 0, -5); trav.group.rotation.y = Math.PI; const bag = makeBag(T); bag.position.set(0.55, 0, -4.8); g1.add(trav.group, bag);
  // 2 the ticket, 3 the jet bridge, 4 the window seat, 5 the Earth, 6 the officer's desk. The passport photo is a real one, taken of the traveler just now
  const gate = makeGate(T, name, look, tall), g2 = grp(gate.g), bridge = makeBridge(T), g3 = grp(bridge.g), cabin = makeCabin(T, look, tall), g4 = grp(cabin.g), earth = makeEarth(T, tall), g5 = grp(earth.g);
  const photo = new THREE.WebGLRenderTarget(282, 360, { samples: 4 }); { const p = makePerson(look); p.pose('stand', true); p.group.rotation.y = -0.12; const q = grp(p.group), c = new THREE.PerspectiveCamera(20, 282 / 360, 0.1, 20), y = 1.56 * (look.h || 1); c.position.set(0, y + 0.02, 1.75); c.lookAt(0, y - 0.05, 0); q.visible = true; S.background = new THREE.Color('#dbe6ec'); renderer.setRenderTarget(photo); renderer.render(S, c); renderer.setRenderTarget(null); S.remove(q); groups.pop(); }
  const desk = makeDesk(T, name, look, photo.texture), g6 = grp(desk.g);

  // Everything below runs on the score's own clock, counted in beats, so cuts, footsteps, the scanner and the stamp land on the music.
  // The scores (tools/sound/intros.py) carry the scene sounds too. Cuts at beats 4, 8, 12, 16, 20 and 23.5; the stamp hits on 24, and its page holds until 28 while the last chord rings.
  g.renderOverride = { scene: S, cam }; let skip = false; const doSkip = () => { skip = true; };
  let tt = 0;
  groups.forEach((q) => (q.visible = true)); S.traverse((o) => { o.userData.fc = o.frustumCulled; o.frustumCulled = false; }); renderer.compile(S, cam); renderer.render(S, cam); S.traverse((o) => { o.frustumCulled = o.userData.fc; }); groups.forEach((q) => (q.visible = false));
  setHome(T.country); const file = `snd/intro-${T.country.toLowerCase()}.mp3`; load(file); await ui.begin(name, `${T.city} to Montecito`); g.trip.mark('intro');
  el.skip.style.display = 'block'; el.skip.onclick = doSkip; const music = await score(file), spb = 60 / BPM[T.country], beat = g.beat = () => (g.fakeBeat ?? music.t() / spb); let from = 0;
  const shot = async (group, to, fn, bg, label, low) => {
    const a0 = from; from = to; if (skip) return; groups.forEach((q) => (q.visible = q === group)); S.background = new THREE.Color(bg); daylight(); ui.marker(label || '', low); const seed = Math.random() * 50;
    await g.shot(60, (_, __, dt) => { music.tick(dt); const b = beat(); if (skip || b >= to - 0.02) { if (!skip) g.cut(0.42 * spb); return true; } tt += dt; cam.fov = baseF; cam.rotation.set(0, 0, 0); fn(clamp((b - a0) / (to - a0), 0, 1), b, dt); const a = 0.0065; cam.rotation.z += Math.sin(tt * 1.9 + seed) * a; cam.rotation.x += Math.sin(tt * 1.5 + seed) * a * 0.6; cam.rotation.y += Math.sin(tt * 1.2) * a * 0.8; cam.fov += (1 - smooth(clamp((b - a0) / 1.6, 0, 1))) * 2; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
  };
  // Walk so a foot comes down exactly on each beat
  const stride = (p, b, dt) => { const sp = 1.8; p.ph = Math.PI * b + 1.75 - dt * (2.2 + sp * 1.75); p.update(dt, sp); };
  music.t() < 0.1 && ui.fade(false, 250);

  // The suitcase leans into the hand that's nearest to it
  trav.group.updateMatrixWorld(true); const side = ['L', 'R'].sort((a, b) => trav.palm(b).x - trav.palm(a).x)[0];
  const roll = (b, dt) => { trav.pos.z = 1.4 - b * 0.82; bag.position.set(trav.pos.x + 0.36, 0.02, trav.pos.z + 0.74); bag.rotation.x = -0.5 + Math.sin(b * Math.PI * 2) * 0.012; bag.updateMatrixWorld(true); trav.reach = { [side]: bag.localToWorld(new THREE.Vector3(0, 1, 0)) }; stride(trav, b, dt); S.fog.color.set(home.haze); S.fog.near = 22; S.fog.far = 150; light(-6, 4.2, 2.2, 0, trav.pos.z - 7); hemi.intensity = 1.6; sun.intensity = 3; };
  await shot(g1, 4, (k, b, dt) => { roll(b, dt); const z = trav.pos.z; cam.position.set(-2.25 + k * 0.3, 0.36 + k * 0.14, z + 1.75 - k * 0.25); cam.lookAt(tall ? 0.68 : 0.5, 0.82 + k * 0.1, z - 0.2); }, home.sky, '');
  await shot(g1, 8, (k, b, dt) => { roll(b, dt); cam.position.set((tall ? -0.4 : -0.75) + k * 0.35, 1.2 + k * 0.1, trav.pos.z + 3 + k * 0.5); cam.lookAt(0.6, 2 + k * 0.6, trav.pos.z - 9); }, home.sky, `${T.city}<small>5:12 am</small>`);
  await shot(g2, 12, (k, b, dt) => gate.update(b, dt, cam), '#e9b48c', '');
  // Down at the wheels and shoes first, then up to the open door. Same traveler, same suitcase
  if (!skip) g3.add(trav.group, bag);
  await shot(g3, 16, (k, b, dt) => { const z = trav.pos.z = -1.1 - (b - 12) * 0.95, e = smooth(clamp((k - 0.12) / 0.7, 0, 1)); trav.pos.x = tall ? e * 0.12 : 0.26; bag.position.set(trav.pos.x + 0.36, 0.02, z + 0.74); bag.rotation.x = -0.5 + Math.sin(b * Math.PI * 2) * 0.012; bag.updateMatrixWorld(true); trav.reach = { [side]: bag.localToWorld(new THREE.Vector3(0, 1, 0)) }; stride(trav, b, dt); bridge.crew.update(dt, 0); hemi.intensity = 1.5; cam.position.set(-0.5 + e * 0.28, 0.26 + e * 1.5, z + 1.7 + e * 0.85); cam.lookAt(0.32 - e * 0.32, 0.3 + e * 0.95, z - 0.4 - e * 4); light(-2, 7, 5, 0, z - 2); }, '#f0b27c', '');
  // A new sky on every beat: day, sunset, night, dawn
  await shot(g4, 20, (k, b, dt) => cabin.update(clamp(b - 16, 0, 3.99), tt, dt, cam, { sun, hemi, fog: S.fog }), '#7fc0e8', '');
  await shot(g5, 23.5, (k, b) => { earth.update(smooth(clamp((b - 20) / 3, 0, 1)), b - 20, cam, tall); hemi.color.set('#cfe0ff'); hemi.groundColor.set('#40507a'); hemi.intensity = 0.42; sun.color.set('#fff0d8'); sun.intensity = 3.6; sun.position.copy(earth.light).multiplyScalar(10); }, '#070a18', `${T.place || T.country[0] + T.country.slice(1).toLowerCase()} to<br>Santa Barbara${T.loop ? '<small>Still faster than the 101</small>' : ''}`, true);
  await shot(g6, 28, (k, b) => desk.update(b, cam, tall), '#5a3826', '');
  if (skip) music.stop(0.35); ui.marker(''); el.skip.style.display = 'none'; g.renderOverride = null; photo.dispose(); sun.dispose(); S.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; if (m && m !== MAT && m !== MAT_SHINY && m !== MAT_GLOW) { m.map?.dispose?.(); m.dispose?.(); } }); return skip;
}
