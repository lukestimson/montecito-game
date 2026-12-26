// Lays the paper map flat over the page, to look at the drawing on its own.
// Open ?skip=2&at=6,2 then: const M = await import('/tools/map-sheet.js'); await M.show(false) wide, or show(true) tall
const zz = (ms) => new Promise((r) => setTimeout(r, ms));
export async function show(tall, zoom) {
  for (let i = 0; i < 120 && !window.__g?.ready; i++) await zz(200); const mod = (f) => performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes(`/src/${f}.js`)).pop(), g = window.__g;
  g.sites ||= Object.fromEntries(Object.entries((await import(mod('homes'))).SPOTS).map(([k, v]) => [k, v.door])); const A = await import(mod('mapart') || '/src/mapart.js'), C = A.chart(g.street.road, tall), t = performance.now(), c = A.drawSheet(g, C, tall ? [2, 4] : [6, 2]), ms = Math.round(performance.now() - t);
  document.querySelector('#mapt')?.remove(); c.id = 'mapt'; c.style.cssText = zoom ? `position:fixed;z-index:99;transform-origin:0 0;transform:scale(${zoom[2]});left:${-zoom[0] * zoom[2]}px;top:${-zoom[1] * zoom[2]}px` : 'position:fixed;inset:0;margin:auto;max-width:100%;max-height:100%;z-index:99'; document.body.append(c); return { ms };
}
