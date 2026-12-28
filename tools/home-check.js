// Walks into a home you haven't bought, so everything in it can be tried. Open ?skip=2&at=-400,20 then: const H = await import('/tools/home-check.js'); await H.go('studio')
const g = window.__g, mod = (f) => import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes(`/src/${f}.js`)));
export const tk = async (n) => { for (let i = 0; i < n; i++) { window.__tick(1 / 60); if (i % 20 === 19) await new Promise((r) => setTimeout(r, 0)); } };
let leave = false; const when = async (q, f) => { while (!leave && !f()) await new Promise((r) => setTimeout(r, 30)); };
export async function go(id) { leave = false; const { homeVisit } = await mod('homes'), { ui } = await mod('ui'); g.npcs.enabled = false; homeVisit(g, ui, when, id, false); await new Promise((r) => setTimeout(r, 1200)); await tk(30); await new Promise((r) => setTimeout(r, 700)); return g.world?.place; }
export const out = () => { leave = true; };
export const at = async (x, z, yaw, pitch = 0.2) => { g.player.pos.set(x, 0, z); if (yaw !== undefined) { g.camYaw = g.player.group.rotation.y = yaw; g.camPitch = pitch; } g.snap = true; await tk(3); return g.world.offers(g).map((o) => o.label); };
export const press = (label) => { const o = [...(g.taps || []), ...(g.taps ? [] : g.world.offers(g))].find((q) => q.label.includes(label)); o?.run(g); return !!o; };
export const pickIt = (t) => { const b = [...document.querySelectorAll('#choices button')].find((q) => q.textContent.includes(t)); b?.click(); return !!b; };
