// Things to do at home: a fridge that keeps your leftovers and groceries, a record player with five records, and a dresser with your clothes in it. All three homes have all three.
import * as THREE from 'three';
import { box, cyl, ico, loft, paint, xf, mesh, textPlane, smooth, lerp, clamp, RECT, MAT, MAT_SHINY, MAT_GLOW } from './geo.js';
import { sfx, isMuted } from './audio.js';
import { FOODS, GROCERIES, carryTogo } from './larder.js';
import { TOPS, bagName, belt, dressAs, hatName, hatOn, holding, putDown, stock, take, trousers, wardrobe } from './closet.js';
import { dogStatue, fancyBook, miniPorsche } from './market.js';
import { letGo } from './carry.js';
import { RECORDS } from './config.js';
import { createDeck } from './deck.js';
import { munch } from './eat.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), bx = (w, h, d, c, x, y, z, ry = 0, rx = 0, rz = 0) => xf(box(w, h, d, c, 0.03), x, y, z, ry, rx, rz);

// ---------- The fridge ----------
// Stands with its back to the wall, facing +z. Everything inside is lit by its own little light, so it only shows once the door is open
function makeFridge(w, h, c, trim, split) {
  const g = new THREE.Group(), D = 0.6, T = 0.05, z0 = -D / 2, y0 = 0.06, H = h - y0, L = [bx(w, H, T, c, 0, y0 + H / 2, z0 + T / 2), bx(w, T, D, c, 0, y0 + T / 2, 0), bx(w, T, D, c, 0, h - T / 2, 0), ...[1, -1].map((s) => bx(T, H, D, c, s * (w - T) / 2, y0 + H / 2, 0)), bx(w - 0.08, y0, D - 0.1, '#1d1e21', 0, y0 / 2, -0.02)]; g.add(mesh(L));
  const iw = w - T * 2, ih = H - T * 2, inside = new THREE.Group(), n = Math.max(3, Math.round(ih / 0.4)), Y = (i) => y0 + T + 0.012 + i * (ih - 0.02) / n, G = [box(iw, ih, 0.01, '#eaf2f4', 0.01)].map((q) => xf(q, 0, y0 + H / 2, z0 + T + 0.006)); for (const s of [1, -1]) G.push(xf(box(0.008, ih, D - 0.09, '#dbe7ea', 0.01), s * (iw / 2 - 0.004), y0 + H / 2, 0.015)); G.push(xf(box(iw, 0.008, D - 0.09, '#f7fbfb', 0), 0, h - T - 0.004, 0.015), xf(box(iw, 0.012, D - 0.09, '#d3e0e4', 0.01), 0, y0 + T + 0.006, 0.015), xf(box(0.16, 0.03, 0.12, '#fff6cf', 0), 0, h - T - 0.02, 0)); for (let i = 1; i < n; i++) G.push(xf(box(iw, 0.012, D - 0.12, '#c3d6dc', 0.01), 0, Y(i) - 0.007, 0)); inside.add(mesh(G, MAT_GLOW, false, false));
  // What was already in there
  const own = [...[0, 1, 2, 3].map((i) => xf(cyl(0.024, 0.024, 0.17, 7, '#4f8f6a', 0.02), -iw / 2 + 0.06 + i * 0.058, Y(n - 1) + 0.085, -0.12)), ...[0, 1, 2, 3].map((i) => xf(cyl(0.011, 0.02, 0.05, 6, '#4f8f6a', 0.02), -iw / 2 + 0.06 + i * 0.058, Y(n - 1) + 0.19, -0.12)), xf(ico(0.034, 0, '#f2d03d'), iw / 2 - 0.08, Y(0) + 0.034, 0.08)]; inside.add(mesh(own, MAT_GLOW, false, false));
  const door = new THREE.Group(), d = [bx(w, H, T, c, w / 2, y0 + H / 2, T / 2), bx(iw, ih, 0.008, '#eef3f4', w / 2, y0 + H / 2, -0.004)], s = []; if (split) d.push(bx(w + 0.004, 0.016, 0.006, '#2a1a18', w / 2, y0 + H * split, T + 0.001)); for (const [y, l] of split ? [[y0 + H * split - 0.2, 0.28], [y0 + H * split + 0.18, 0.2]] : [[y0 + H * 0.55, 0.7]]) s.push(bx(0.028, l, 0.03, trim, w - 0.07, y, T + 0.045), ...[1, -1].map((q) => bx(0.024, 0.024, 0.05, trim, w - 0.07, y + q * (l / 2 - 0.02), T + 0.022))); door.add(mesh(d), mesh(s, MAT_SHINY)); door.position.set(-w / 2, 0, D / 2 + 0.002); g.add(door, inside); inside.visible = false;
  const shelf = new THREE.Group(); inside.add(shelf); const cols = [-iw * 0.29, 0, iw * 0.29];
  return { g, door, h, w, open(k) { door.rotation.y = -1.95 * k; inside.visible = k > 0.001; }, stock(list) { shelf.clear(); list.slice(0, n * 3 - 3).forEach((f, i) => { const m = mesh(FOODS[f].make(), MAT_GLOW, false, false); m.position.set(cols[i % 3] + (i % 2) * 0.008, Y(Math.min(n - 1, 1 + Math.floor(i / 3)) % n), 0.09 - (i % 2) * 0.03); m.rotation.y = (i % 3 - 1) * -0.18; shelf.add(m); }); } };
}

// ---------- The record player ----------
function makePlayer(wood, legs) {
  const g = new THREE.Group(), W = 1, L = [bx(W, 0.05, 0.42, wood, 0, 0.6, 0), bx(W, 0.04, 0.42, wood, 0, 0.17, 0), ...[1, -1].map((s) => bx(0.04, 0.44, 0.42, wood, s * (W / 2 - 0.02), 0.385, 0)), bx(W, 0.44, 0.02, wood, 0, 0.385, -0.2), bx(0.03, 0.4, 0.38, wood, 0.02, 0.385, 0)]; for (const x of [1, -1]) for (const z of [1, -1]) L.push(xf(cyl(0.022, 0.014, 0.17, 6, legs), x * (W / 2 - 0.08), 0.085, z * 0.15));
  // Spines on the shelf below, a small speaker beside them
  for (let i = 0; i < 17; i++) L.push(bx(0.02, 0.31, 0.3, ['#c8453a', '#f0ead8', '#23344c', '#e0a040', '#5f7a6a', '#8a5a7a', '#d9c39a', '#2f7a88'][(i * 5) % 8], -0.445 + i * 0.026, 0.35, 0.02, 0, 0, i === 16 ? 0.12 : 0)); L.push(bx(0.4, 0.34, 0.3, '#2a2622', 0.255, 0.365, 0.02), xf(cyl(0.11, 0.11, 0.012, 12, '#4a443d', 0.02), 0.255, 0.34, 0.176, 0, Math.PI / 2), xf(cyl(0.04, 0.04, 0.02, 8, '#17181a', 0), 0.255, 0.34, 0.18, 0, Math.PI / 2), xf(cyl(0.03, 0.03, 0.012, 8, '#4a443d'), 0.255, 0.485, 0.176, 0, Math.PI / 2));
  L.push(bx(0.46, 0.07, 0.36, '#7a4a30', -0.24, 0.665, 0)); g.add(mesh(L)); const top = 0.7, cx = -0.29, S = [xf(cyl(0.16, 0.16, 0.014, 20, '#b9bdc0', 0.01), cx, top + 0.007, 0), xf(cyl(0.022, 0.026, 0.03, 8, '#d9dee0'), -0.07, top + 0.015, -0.12), xf(cyl(0.012, 0.012, 0.012, 7, '#d9b45a'), -0.07, top + 0.006, 0.13)]; g.add(mesh(S, MAT_SHINY));
  const disc = new THREE.Group(), label = new THREE.MeshStandardMaterial({ color: '#e8743a', flatShading: true, roughness: 0.7 }), lab = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.003, 14), label); lab.position.y = 0.0045; disc.add(mesh([cyl(0.15, 0.15, 0.006, 22, '#17181a', 0.05), ...[0.075, 0.1, 0.125].map((r) => xf(paint(new THREE.TorusGeometry(r, 0.0012, 3, 22), '#3a3b40', 0), 0, 0.0035, 0, 0, Math.PI / 2)), xf(box(0.05, 0.001, 0.008, '#5a5c62', 0), 0.11, 0.0036, 0)], MAT_SHINY), lab, new THREE.Mesh(xf(box(0.034, 0.002, 0.007, '#fdfaf2', 0), 0.018, 0.0065, 0), MAT)); disc.position.set(cx, top + 0.018, 0); g.add(disc);
  const arm = new THREE.Group(); arm.add(mesh([bx(0.009, 0.009, 0.2, '#d9dee0', 0, 0, 0.1), bx(0.02, 0.014, 0.036, '#2a2622', 0, -0.004, 0.205), xf(cyl(0.014, 0.014, 0.03, 7, '#8d9296'), 0, 0, -0.03, 0, Math.PI / 2)], MAT_SHINY)); arm.position.set(-0.07, top + 0.036, -0.12); g.add(arm);
  // The five that get played, out front in a little rack
  const rack = new THREE.Group(), sleeves = RECORDS.map((r, i) => { const m = mesh([bx(0.27, 0.27, 0.006, r.sleeve[0], 0, 0.135, 0), i === 2 || i === 4 ? xf(cyl(0.075, 0.075, 0.004, 12, r.sleeve[1], 0.02), 0, 0.15, 0.004, 0, Math.PI / 2) : bx(0.16, i % 2 ? 0.05 : 0.11, 0.004, r.sleeve[1], 0, 0.15, 0.004, 0, 0, i ? 0.785 : 0.1), bx(0.2, 0.02, 0.004, r.sleeve[1], 0, 0.035, 0.004)]); m.position.set(0, 0, -0.1 + i * 0.03); m.rotation.x = -0.2; rack.add(m); return m; }); rack.position.set(0.26, 0.632, 0.02); rack.add(mesh([bx(0.3, 0.02, 0.2, '#8a5a3a', 0, 0, -0.02), bx(0.3, 0.05, 0.012, '#8a5a3a', 0, 0.025, 0.085)])); g.add(rack);
  let on = null, k = 0; return { g, sleeves, get on() { return on; }, put(i) { on = i; if (i != null) label.color.set(RECORDS[i].label); }, tick(dt) { k = clamp(k + (on != null ? dt : -dt) / 0.9, 0, 1); const s = smooth(k); arm.rotation.y = lerp(0.12, -0.86, s); arm.rotation.x = Math.sin(s * Math.PI) * -0.16 + 0.03 * s; if (k > 0.02) disc.rotation.y -= dt * 3.5 * s; sleeves.forEach((m, i) => { m.position.y = lerp(m.position.y, i === on ? 0.09 : 0, Math.min(1, dt * 7)); }); } };
}

// ---------- The dresser ----------
function makeDresser(c, w = 1.15) {
  const g = new THREE.Group(), H = 0.86, D = 0.46, L = [bx(w, H - 0.1, D - 0.04, c, 0, H / 2 + 0.03, -0.02), bx(w + 0.05, 0.04, D + 0.03, c, 0, H, 0)], S = []; for (const x of [1, -1]) for (const z of [1, -1]) L.push(xf(cyl(0.028, 0.018, 0.1, 6, '#4a3020'), x * (w / 2 - 0.08), 0.05, z * (D / 2 - 0.08))); for (let i = 0; i < 2; i++) for (const s of [1, -1]) { L.push(bx(w / 2 - 0.05, 0.21, 0.02, c, s * w / 4, 0.24 + i * 0.235, D / 2 - 0.035)); S.push(xf(ico(0.017, 0, '#d9b45a'), s * w / 4, 0.24 + i * 0.235, D / 2 - 0.012)); }
  // A dish for your keys. The mirror over it is a real one (mirror.js)
  S.push(xf(cyl(0.07, 0.045, 0.025, 9, '#7f9a8c'), w / 2 - 0.085, H + 0.032, 0.14)); g.add(mesh(L), mesh(S, MAT_SHINY));
  const drawer = new THREE.Group(), dw = w - 0.07; drawer.add(mesh([bx(dw, 0.2, 0.02, c, 0, 0, 0), bx(dw - 0.06, 0.015, 0.34, '#d9c39a', 0, -0.08, -0.18), ...[1, -1].map((s) => bx(0.015, 0.13, 0.34, '#d9c39a', s * (dw / 2 - 0.03), -0.03, -0.18)), ...['#b9c9e6', '#f4efe3', '#2f3b44', '#c9764e', '#3a5f94'].map((q, i) => bx(0.17, 0.06 + (i % 2) * 0.02, 0.26, q, -0.4 + i * 0.2, -0.04, -0.18)), ...[1, -1].map((s) => xf(ico(0.018, 0, '#d9b45a'), s * w / 4, 0, 0.022))])); drawer.position.set(0, 0.72, D / 2 - 0.035); g.add(drawer);
  const top = new THREE.Group(), make = [() => dogStatue('poodle'), () => fancyBook('BEIGE\nA LIFE', '#cdb491', '#3b2d20'), () => miniPorsche('#d3241d')]; top.position.y = H + 0.02; g.add(top);
  return { g, open(k) { drawer.position.z = D / 2 - 0.035 + k * 0.27; }, show(goods) { top.clear(); goods.forEach((i) => { const o = make[i](); o.position.set([-w / 2 + 0.17, 0.06, w / 2 - 0.36][i], 0, 0.02); o.rotation.y = [0.4, 0.1, 0.9][i]; o.scale.setScalar(0.92); top.add(o); }); } };
}

// ---------- Put them in a room ----------
// at: { fridge: [x, z, ry, w, h, color, trim, split], player: [x, z, ry, wood, legs], dresser: [x, z, ry, color, w] }. ry: the way each one faces
export function furnish(k, at) {
  const put = (o, [x, z, ry], hw, hd) => { o.g.position.set(x, 0, z); o.g.rotation.y = ry; k.scene.add(o.g); const s = Math.abs(Math.sin(ry)) > 0.5; k.block(x - (s ? hd : hw), x + (s ? hd : hw), z - (s ? hw : hd), z + (s ? hw : hd)); o.x = x; o.z = z; o.ry = ry; const f = (d, a = 0) => V3(x + Math.sin(ry) * d + Math.cos(ry) * a, 0, z + Math.cos(ry) * d - Math.sin(ry) * a); o.f = f; o.spot = f(hd + 0.45); return o; };
  const [, , , fw, fh, fc, ft, fs] = at.fridge, dw = at.dresser[4] || 1.15;
  return { fridge: put(makeFridge(fw, fh, fc, ft, fs), at.fridge, fw / 2, 0.34), player: put(makePlayer(at.player[3], at.player[4]), at.player, 0.5, 0.23), dresser: Object.assign(put(makeDresser(at.dresser[3], dw), at.dresser, dw / 2 + 0.02, 0.26), { a: at.dresser[5] ?? 0.75 }) };
}

// ---------- Using them ----------
// Returns { offers, tick, stop }. offers go on the action buttons, stop when you leave
export function homeLife(g, ui, room) {
  const { fridge, player, dresser } = room.life, pl = g.player, cam = g.camera, deck = createDeck(), M = g.money, larder = (g.larder ||= []); let busy = false, low = 0; const c = stock(g); fridge.stock(larder); fridge.open(0); dresser.show(c.goods);
  const near = (o, r = 0.95) => { const d = Math.hypot(pl.pos.x - o.spot.x, pl.pos.z - o.spot.z); return d < r && { d }; }, save = () => g.trip.write?.(), tall = () => cam.aspect < 1;
  // The camera eases to a spot, holds there while you choose, and lets go again. You're put where the scene wants you
  const scene = async (eye, look, fov, fn) => {
    busy = true; if (tall()) deck.rest(true); g.control = false; g.vel = 0; ui.hint('', 1); const c0 = cam.position.clone(), q0 = cam.quaternion.clone(), f0 = cam.fov, q1 = new THREE.Quaternion(); let m = 0, extra = null; const aim = (dt) => { m = Math.min(1, m + dt / 0.6); const s = smooth(m); cam.position.copy(eye); cam.lookAt(look); q1.copy(cam.quaternion); cam.position.lerpVectors(c0, eye, s); cam.quaternion.slerpQuaternions(q0, q1, s); cam.fov = lerp(f0, fov, s); extra?.(dt); };
    await fn(aim, async (list) => { const i = await g.hold(ui.choose(list.map((o) => ({ label: o.label }))), aim); sfx.click(); return list[i]; }, (e) => { extra = e; }); ui.hush(); deck.rest(false); pl.group.visible = true; busy = false; if (g.world === room) { g.control = true; g.snap = true; } save();
  };
  const openFridge = () => {
    const eye = fridge.f(tall() ? 2.1 : 1.75, tall() ? 0 : 0.12).setY(fridge.h * 0.5 + 0.42), look = fridge.f(0, tall() ? 0 : 0.02).setY(fridge.h * 0.5 - (tall() ? 0.12 : 0.05)); return scene(eye, look, tall() ? 64 : 50, async (aim, ask) => {
      pl.group.visible = false; sfx.click(); await g.shot(0.7, (k, t, dt) => { fridge.open(smooth(k)); aim(dt); }); let first = true;
      for (;;) {
        const L = []; if (g.togo?.length) L.push({ label: 'Put the leftovers away', in: g.togo }); if (g.bag === 3) L.push({ label: 'Put the groceries away', in: GROCERIES }); for (const f of [...new Set(larder)].slice(0, 4)) L.push({ label: `Eat ${FOODS[f].dish}`, eat: f }); L.push({ label: 'Close the door' }); if (first && L.length === 1) ui.say(null, 'One lemon, four sparkling waters. Bring leftovers from a restaurant, or groceries from Honor Market.', 6000); first = false;
        const o = await ask(L); if (!o || (!o.in && !o.eat)) break;
        if (o.in) { if (o.in === g.togo) { larder.push(...g.togo); g.togo = []; carryTogo(g); } else { larder.push(...GROCERIES); g.bag = null; letGo(g, 'R'); } while (larder.length > 9) larder.shift(); sfx.setdown(); fridge.stock(larder); if (o.in === GROCERIES) g.apples = 6; ui.say(null, o.in === GROCERIES ? 'They’ll keep. The apple bowl is full again, too.' : 'They’ll keep.', 2600); }
        else { larder.splice(larder.indexOf(o.eat), 1); fridge.stock(larder); const hurt = M.hearts < 3; if (hurt) M.hearts++; await munch(g, o.eat, aim); ui.say(null, FOODS[o.eat].ate + (hurt ? ' One heart back.' : ''), 4600); }
        save();
      }
      await g.shot(0.5, (k, t, dt) => { fridge.open(1 - smooth(k)); aim(dt); }); fridge.open(0); sfx.setdown();
    });
  };
  const spin = (i) => { player.put(i); if (i == null) deck.stop(); else deck.play(RECORDS[i], () => { if (player.on === i) player.put(null); }); };
  const records = () => {
    const eye = player.f(tall() ? 1.75 : 1.35, 0.1).setY(1.5), look = player.f(0, tall() ? 0.02 : 0.02).setY(tall() ? 0.55 : 0.68); return scene(eye, look, tall() ? 60 : 48, async (aim, ask) => {
      pl.group.visible = false; const o = await ask([...RECORDS.map((r, i) => ({ label: r.song, i })), ...(player.on != null ? [{ label: 'Stop the record', i: null }] : []), { label: 'Leave it' }]); if (o && 'i' in o) { sfx.click(); spin(o.i); await g.shot(1.3, (k, t, dt) => aim(dt)); }
    });
  };
  const clothes = () => {
    const eye = dresser.f(tall() ? 3.6 : 3.35, tall() ? dresser.a * 0.4 : dresser.a).setY(1.45), look = dresser.f(0.7, tall() ? 0 : 0.1).setY(tall() ? 0.78 : 1), me = dresser.f(0.82, -0.12); return scene(eye, look, tall() ? 62 : 51, async (aim, ask, also) => {
      const p0 = pl.pos.clone(), face = Math.atan2(eye.x - me.x, eye.z - me.z), w = Math.atan2(me.x - p0.x, me.z - p0.z); await g.shot(0.6, (k, t, dt) => { pl.pos.lerpVectors(p0, me, smooth(k)); pl.group.rotation.y += Math.atan2(Math.sin((k < 0.5 ? w : face) - pl.group.rotation.y), Math.cos((k < 0.5 ? w : face) - pl.group.rotation.y)) * Math.min(1, dt * 9); pl.update(dt, 1.4 * (1 - k)); dresser.open(smooth(k * 1.6 - 0.6)); aim(dt); }); pl.group.rotation.y = face; sfx.rustle(); let sway = 0, pop = 0;
      also((dt) => { sway += dt; pop = Math.max(0, pop - dt * 3); pl.group.rotation.y = face + Math.sin(sway * 0.9) * 0.28; pl.group.scale.setScalar(1 + Math.sin(pop * Math.PI) * 0.035); }); const swap = (fn) => { fn(); sfx.rustle(); sfx.pop(); pop = 1; save(); };
      for (let page = 'main'; page;) {
        const at = c.on, L = page === 'main' ? [{ label: 'Clothes', go: 'tops' }, ...(c.hats.length ? [{ label: 'Hats', go: 'hats' }] : []), ...(c.bags.length || holding(g) ? [{ label: 'Bags', go: 'bags' }] : []), { label: 'Done', go: null }]
          : page === 'tops' ? [...Object.entries(TOPS).filter(([k, o]) => !o.bought || c.tops.includes(k)).map(([k, o]) => ({ label: (at === k ? '✓ ' : '') + o.label, do: () => dressAs(g, k) })), ...(c.jeans ? [{ label: (g.jeans ? '✓ ' : '') + 'Gene’s jeans', do: () => trousers(g) }] : []), ...(c.belt ? [{ label: (g.leather?.belt ? '✓ ' : '') + 'The belt', do: () => belt(g) }] : []), { label: 'Back', go: 'main' }]
          : page === 'hats' ? [{ label: (g.hat ? '' : '✓ ') + 'No hat', do: () => hatOn(g, null) }, ...c.hats.slice(-6).map((k) => ({ label: (g.hat === k ? '✓ ' : '') + hatName(k), do: () => hatOn(g, k) })), { label: 'Back', go: 'main' }]
          : [...(holding(g) ? [{ label: 'Put everything down', do: () => { putDown(g); dresser.show(c.goods); } }] : []), ...c.bags.filter((k) => g.leather?.L !== k && g.leather?.R !== k).map((k) => ({ label: bagName(k), do: () => take(g, k) })), { label: 'Back', go: 'main' }];
        const o = await ask(L); if (!o) break; if ('go' in o) page = o.go; else swap(o.do);
      }
      also(null); pl.group.scale.setScalar(1); await g.shot(0.35, (k, t, dt) => { dresser.open(1 - smooth(k)); aim(dt); }); dresser.open(0);
    });
  };
  return {
    offers: () => (busy ? [] : [[near(fridge), { label: 'Open the fridge', icon: 'fridge', run: openFridge }], [near(player), { label: player.on != null ? 'Change the record' : 'Play a record', icon: 'disc', run: records }], [near(dresser), { label: 'Open the dresser', icon: 'shirt', run: clothes }]].filter(([n]) => n).map(([n, o]) => ({ ...o, ...n }))),
    scene, fridge, tall,
    tick(dt) {
      player.tick(dt); deck.mute(isMuted());
      // On a phone everything moves down a little, so you're not behind the video
      low = clamp(low + (deck.on && tall() ? dt : -dt) / 0.5, 0, 1); if (low > 0) cam.setViewOffset(innerWidth, innerHeight, 0, -0.14 * smooth(low) * innerHeight, innerWidth, innerHeight); else if (cam.view?.enabled) cam.clearViewOffset();
    }, stop() { deck.stop(); low = 0; cam.clearViewOffset(); pl.group.scale.setScalar(1); },
  };
}
