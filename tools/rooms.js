// Look at the homes and the realtor's office without playing up to them.
// Open ?skip=2&at=-400,20 then: const V = await import('/tools/rooms.js'); await V.home('studio'); V.cam([3, 2, 2], [0, 1, 0]); V.out()
const g = window.__g; let room;
export async function home(id) { const H = await import('/src/homes.js'); out(); g.npcs.enabled = false; room = H.makeHome(id, g); g.control = false; g.enter(room, ...room.start, Math.PI); return room; }
export async function office() { const O = await import('/src/office.js'); out(); room = O.makeOffice(g); g.control = false; g.enter(room, ...room.start, Math.PI); return room; }
export function cam(a, b, fov = 58, me = false) { g.control = false; g.player.group.visible = me; g.shotFn = { dur: 1e9, t: 0, r() {}, fn: () => { g.camera.position.set(...a); g.camera.lookAt(...b); g.camera.fov = fov; } }; }
export function walk() { g.shotFn = null; g.player.group.visible = true; g.control = true; g.snap = true; }
export function out() { if (!room) return; g.shotFn = null; g.player.group.visible = true; room.shut?.(); g.exit(-400, 20, 0); g.control = true; room = null; }
