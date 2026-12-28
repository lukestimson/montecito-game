// Keeps the trip when you leave the page: who you are, which task you're on, where you stand and what you've picked up.
// It stays in this browser only. "Start over" clears it, and so does choosing another character.
import { idOf } from './config.js';
import { forget } from './snaps.js';
const KEY = 'trip', ids = ['from', 'f', 'skip', 'task', 'at'], q = new URLSearchParams(location.search), testing = ids.some((k) => q.has(k)); // test links never load or touch a saved trip
const put = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private mode */ } };
export function savedTrip() { if (testing) return {}; try { const o = JSON.parse(localStorage.getItem(KEY)); return o?.v === 1 ? o : {}; } catch { return {}; } }

export function createTrip(g, old) {
  const s = { v: 1, step: null, p: null, via: null, ...old, country: idOf(g.T), fem: g.fem }; let live = false, begun = false, t = 0;
  const write = () => { if (!live || testing || !s.step) return; Object.assign(s, { hat: g.hat, bag: g.bag, leather: g.leather && { ...g.leather }, jeans: g.jeans, shirt: g.shirt, board: g.board, closet: g.closet, larder: g.larder, togo: g.togo, faherty: g.fahertyDone, gene: g.metGene, signed: g.signed, apples: g.apples, egg: g.egg, dinner: g.dinner, works: g.roadwork.state.done, skipped: [...(g.skipped || [])], said: g.homesick.count(), met: g.npcs.seen, ages: g.npcs.visits.save(), money: g.money.save() }); put(s); };
  const spot = () => { const p = g.player.pos; if (g.outside && !g.world) { s.p = [p.x, p.z, g.camYaw].map((n) => Math.round(n * 100) / 100); s.via = g.objective ? g.via.length : null; } };
  addEventListener('pagehide', write); document.addEventListener('visibilitychange', () => { if (document.hidden) write(); });
  return {
    start() { live = true; },
    write,
    get step() { return begun ? s.step : null; }, // nothing until you've tapped to begin
    // A new step begins from here
    mark(step) { begun = true; s.step = step; spot(); s.via = null; write(); },
    // Every couple of seconds, while you're standing on the ground outside and free to walk
    update(dt) { if ((t -= dt) > 0) return; t = 2; const p = g.player.pos; if (!g.control || !g.outside || g.world || g.air || g.ride || Math.abs(p.y - g.street.groundY(p.x, p.z)) > 0.3) return; spot(); write(); },
    startOver() { live = false; if (!testing) forget(); put({ v: 1, was: idOf(g.T) + +g.fem, ages: g.npcs.visits.save() }); /* a new traveler, but whoever you haven't run into for longest still comes by first */ location.reload(); },
    // Off again as somebody you chose
    pick(country, fem) { live = false; if (testing) { const u = new URL(location); for (const k of ['skip', 'task', 'at', 'yaw']) u.searchParams.delete(k); u.searchParams.set('from', country.toLowerCase()); u.searchParams.set('f', +fem); return location.assign(u); } forget(); put({ v: 1, was: idOf(g.T) + +g.fem, pick: { country, fem }, ages: g.npcs.visits.save() }); location.reload(); },
  };
}
