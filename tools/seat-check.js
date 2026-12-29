// You at the wheel of every car. Open ?skip=2&at=2,8.5 then: const S = await import('/tools/seat-check.js'); await S.all(['benz', 'targa'], 'back') for a sheet of pictures
// Views: back (what you see when you drive), side, front, top, tyre. turn: -1 to 1
const V = await import('/tools/drive-check.js'); const g = window.__g, mod = (f) => import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes(`/src/${f}.js`)));
export const TYPES = ['gwagon', 'x5m', 'm4', 'benz', 'audi', 'range', 'jaguar', 'f8', 'rolls', 'targa', 'corvette', 'lambo', 'maserati', 'pagoda', 'cybertruck', 'cabrio'], COL = { gwagon: '#5d6b4a', x5m: '#27466b', m4: '#3f7f5a', benz: '#c9ced2', audi: '#e9e6df', range: '#e9e6df', jaguar: '#1d4a33', f8: '#d3202a', rolls: '#1c2a4a', targa: '#e8892c', corvette: '#d3202a', lambo: '#8fc31f', maserati: '#27466b', pagoda: '#b9cdd1', cybertruck: '#c3c9cd', cabrio: '#f28dba' };
const EYE = { back: null, near: [0.3, 2.35, -4.6, 0, 1, 0.4, 42], side: [3.7, 1.5, 0.5, 0, 0.95, 0.1, 50], front: [1.7, 1.6, 4.2, 0, 0.9, 0.3, 45], top: [0.9, 4.2, -1.5, 0.1, 0.8, 0, 42], tyre: [3.2, 0.7, 3.2, 0.7, 0.45, 1.3, 36] };
// Out on the grass by East Beach, with nothing else about
const { createDrive } = await mod('drive'), { makeCar } = await mod('cars'), AT = [-2150, 330]; g.coast.ready(...AT, 9000);
function put(t) { const o = g.driving; if (o) { o.stop(); o.free?.(); g.scene.remove(o.car.group); } const m = makeCar(t, COL[t]); m.group.position.set(AT[0], g.street.groundY(AT[0], AT[1], 5), AT[1]); m.group.rotation.y = 0.6; g.scene.add(m.group); const D = createDrive(g, m, {}); D.start(); return D; }
export async function all(types = TYPES, view = 'back', turn = 0.8, cols = 4, w = 520, h = 390) {
  const c = document.createElement('canvas'), src = g.renderer.domElement; c.width = cols * w; c.height = Math.ceil(types.length / cols) * h; const x = c.getContext('2d');
  for (const [i, t] of types.entries()) {
    V.free(); const D = put(t); await V.go(0, 0, 2); D.v = 0; for (let k = 0; k < 30; k++) { D.st = 0.66 * turn; D.place(1 / 60); D.look(1 / 60, true); }
    const E = EYE[view], s = Math.sin(D.a), k = Math.cos(D.a), q = ([X, Y, Z]) => [D.x + X * k + Z * s, D.ground + Y, D.z - X * s + Z * k]; if (E) V.cam(...q(E), ...q(E.slice(3)), E[6]); const tick = D.tick; D.tick = () => { D.st = 0.66 * turn; D.place(1 / 60); if (!E) D.look(1 / 60, true); }; await V.tk(4); D.tick = tick;
    const a = src.width / src.height, W = Math.min(src.width, src.height * w / h), H = W * h / w; window.__tick(1 / 600); x.drawImage(src, (src.width - W) / 2, (src.height - H) / 2, W, H, (i % cols) * w, Math.floor(i / cols) * h, w, h); x.fillStyle = '#fff'; x.font = '700 20px sans-serif'; x.fillText(t, (i % cols) * w + 10, Math.floor(i / cols) * h + 24);
  }
  document.querySelector('#sheet')?.remove(); c.id = 'sheet'; c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;z-index:9999;background:#222'; document.body.append(c); return types.length;
}
export const shut = () => document.querySelector('#sheet')?.remove();
