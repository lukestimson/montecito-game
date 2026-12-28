// Handy things for trying the game from the browser's console. Open ?skip=2&at=-400,20 then: await import('/tools/play-check.js')
// Puts these on window: g, N (everyone on the street), H (home-check), mod('faherty') for a source file, sheet([[before, frames], ...], columns) for a page of stills, until(fn), kit() for a bag full of everything, err for anything that broke.
const w = window; w.g = w.__g; w.N = w.g.npcs; w.H = await import('/tools/home-check.js'); w.err = [];
addEventListener('unhandledrejection', (e) => w.err.push(e.reason?.stack || String(e.reason))); addEventListener('error', (e) => w.err.push(e.message));
w.mod = (f) => import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes(`/src/${f}.js`)));
w.nap = (ms) => new Promise((r) => setTimeout(r, ms));
w.until = async (fn, ms = 9000) => { const t = performance.now(); while (!fn() && performance.now() - t < ms) { await w.H.tk(4); await w.nap(8); } return !!fn(); };
w.sheet = async (list, cols = 2, sc = 0.5) => {
  document.querySelector('#sheet')?.remove(); const c = document.querySelector('#c'), k = document.createElement('canvas'), W = c.width * sc, H = c.height * sc; k.id = 'sheet'; k.width = W * cols; k.height = H * Math.ceil(list.length / cols); k.style.cssText = 'position:fixed;inset:0;z-index:99;width:100vw;height:auto;max-height:100vh;object-fit:contain;background:#222'; const x = k.getContext('2d');
  for (const [i, [f, n]] of list.entries()) { if (f) await f(); await w.H.tk(n - 1); w.__tick(1 / 60); x.drawImage(c, (i % cols) * W, Math.floor(i / cols) * H, W, H); } document.body.append(k); return w.err;
};
w.kit = async () => {
  const g = w.g, { own } = await w.mod('homer'), { ownFaherty } = await w.mod('faherty'), { boxUp } = await w.mod('larder'); g.money.homes.push('studio'); for (const k of ['linen', 'linen-coral', 'linen-sage', 'linen-sand', 'flannel', 'flannel-red', 'flannel-ochre', 'flannel-cream']) g.stow('tops', k);
  g.giveHat('cowboy'); own(g, 'mini'); own(g, 'kelley'); g.stow('belt'); g.stow('jeans'); g.stow('goods', 0); g.stow('goods', 2); ownFaherty(g, 'board'); boxUp(g, 'pasta'); boxUp(g, 'pasta'); boxUp(g, 'tacos');
};
w.home = async (id) => { document.querySelector('#sheet')?.remove(); if (w.g.world) { w.H.out(); await w.until(() => !w.g.world); await w.nap(1200); await w.H.tk(10); } return w.H.go(id); };
