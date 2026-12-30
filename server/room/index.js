// Everybody on Coast Village Road at the same time. The game says where you are; the room passes it on to everyone else in it, and nothing more.
// It also keeps the one thing players share: the money bags people drop when somebody runs them over. First to one gets it, and the room decides who was first.
// Nothing here says who or where anybody really is: no names, no addresses, only which character they picked.
import { DurableObject } from 'cloudflare:workers';
import { cleanMeta, okState, EMOTES, MOST } from './rules.js';

const FULL = 30, HOUSE = 10; // the most in a room, and the most from one address
// Each room's share of a day: messages in, and hours awake. All together it's a little under Cloudflare's free allowance, so the rooms close for the night before the account runs out
const DAY = [[1200000, 17], [400000, 6], [200000, 3]];
const REST = 4003, BAG = 180000, HIT = 6000; // closed for the day; how long a bag lies there; how long after being hit you can still drop one
const day = (t) => Math.floor(t / 86400000), far = (a, b) => Math.hypot(a[1] - b[1], a[3] - b[3]) / 100;

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/play') return new Response(null, { status: 404 }); if (request.headers.get('Upgrade') !== 'websocket') return new Response(null, { status: 426 });
    if (!env.ORIGIN.split(' ').includes(request.headers.get('Origin'))) return new Response(null, { status: 403 }); if (!(await env.JOIN.limit({ key: request.headers.get('CF-Connecting-IP') || 'local' })).success) return new Response(null, { status: 429 });
    // The first room with space, so friends end up together
    for (let i = 0; i < DAY.length; i++) { const r = await env.ROOM.get(env.ROOM.idFromName(`room ${i}`), { locationHint: 'wnam' }).fetch(new Request(request, { headers: new Headers([...request.headers, ['X-Room', String(i)]]) })); if (r.status === 101) return r; }
    return new Response(null, { status: 503 });
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.all = new Map(); this.bags = []; this.used = { d: 0, n: 0, ms: 0 }; this.room = 0; this.last = 0; this.sent = 0; this.swept = 0; this.kept = 0; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    for (const ws of ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a) this.all.set(ws, { ...a, s: null, dirty: false, tok: 40, at: 0, bad: 0, hit: null }); } // back from a nap
    ctx.blockConcurrencyWhile(async () => { const q = await ctx.storage.get(['bags', 'used', 'room', 'nbag']); this.bags = q.get('bags') || []; this.used = q.get('used') || this.used; this.room = q.get('room') || 0; this.nbag = q.get('nbag') || 0; });
  }

  async fetch(request) {
    const t = Date.now(), i = Number(request.headers.get('X-Room')) || 0, ip = request.headers.get('CF-Connecting-IP') || 'local'; if (i !== this.room) { this.room = i; this.ctx.storage.put('room', i); }
    this.sweep(t, true); if (this.spent(t) || this.all.size >= FULL || [...this.all.values()].filter((p) => p.ip === ip).length >= HOUSE) return new Response(null, { status: 503 });
    const { 0: client, 1: server } = new WebSocketPair(), ids = new Set([...this.all.values()].map((p) => p.id)); let id = 1; while (ids.has(id)) id++;
    this.ctx.acceptWebSocket(server); const p = { id, ip, n: 0, m: null, born: t, s: null, dirty: false, tok: 40, at: t, bad: 0, hit: null }; this.all.set(server, p); this.save(server, p); return new Response(null, { status: 101, webSocket: client });
  }
  save(ws, p) { ws.serializeAttachment({ id: p.id, ip: p.ip, n: p.n, m: p.m, born: p.born }); }
  tell(o, but) { const q = JSON.stringify(o); for (const [ws, p] of this.all) if (ws !== but && p.m) try { ws.send(q); } catch { /* on its way out */ } }

  // ---------- The day's allowance ----------
  spent(t) { const u = this.used; if (u.d !== day(t)) { this.used = { d: day(t), n: 0, ms: 0 }; return false; } const [n, h] = DAY[this.room] || DAY.at(-1); return u.n >= n || u.ms >= h * 3600000; }
  count(t) {
    const over = this.spent(t), u = this.used; u.n++; u.ms += Math.min(10000, Math.max(0, t - this.last)); this.last = t; if (u.n - this.kept >= 2000 || u.n < this.kept) { this.kept = u.n; this.ctx.storage.put('used', u); }
    if (!over) return false; this.ctx.storage.put('used', u); console.warn(JSON.stringify({ message: 'room closed for the day', room: this.room, messages: u.n })); for (const ws of this.all.keys()) try { ws.close(REST, 'closed for the day'); } catch { /* gone */ } this.all.clear(); return true;
  }

  // ---------- Coming and going ----------
  // The game says ping every 25 seconds. Anybody who's gone quiet for a minute and a half has lost their connection
  sweep(t, now) { if (!now && t - this.swept < 15000) return; this.swept = t; for (const [ws, p] of [...this.all]) if (t - Math.max(p.born, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() || 0) > 90000) this.gone(ws, 1001); if (this.bags.some((b) => t - b.t > BAG)) { this.bags = this.bags.filter((b) => t - b.t <= BAG); this.keep(); } }
  gone(ws, code) { const p = this.all.get(ws); if (!p) return; this.all.delete(ws); try { ws.close(code || 1000); } catch { /* already shut */ } for (const b of this.bags) if (b.o === p.id) b.o = 0; /* the next one in gets this number, not this money */ if (p.m) this.tell({ out: p.id }); }
  webSocketClose(ws) { this.gone(ws); } webSocketError(ws) { this.gone(ws); }
  keep() { this.ctx.storage.put({ bags: this.bags, nbag: this.nbag }); }

  webSocketMessage(ws, raw) {
    const t = Date.now(), p = this.all.get(ws); if (!p || this.count(t)) return; this.sweep(t); if (!this.all.has(ws)) return;
    p.tok = Math.min(60, p.tok + (t - p.at) * 0.02); p.at = t; if (p.tok < 1 || typeof raw !== 'string' || raw.length > 900) { if (++p.bad > 400) this.gone(ws, 1008); return; } p.tok--;
    let q; try { q = JSON.parse(raw); } catch { p.bad++; return; }
    if (Array.isArray(q)) { if (!p.m || !okState(q)) { p.bad++; return; } p.s = q; p.dirty = true; return this.flush(t, !!(q[11] & 4) || !!(q[11] & 2)); }
    if (!q || typeof q !== 'object') return;
    if (q.m) return this.meta(ws, p, cleanMeta(q.m)); if (!p.m) return;
    if (Number.isInteger(q.e) && q.e >= 0 && q.e < EMOTES) return this.tell({ e: [p.id, q.e] }, ws);
    if (Number.isInteger(q.h)) return this.hit(p, q.h, t); if (Number.isInteger(q.d)) return this.drop(p, q.d, t); if (Number.isInteger(q.g)) return this.grab(p, q.g, t);
  }
  meta(ws, p, m) {
    if (!m) { p.bad++; return; } const first = !p.m, same = p.m && p.m.who === m.who && p.m.f === m.f; p.m = m;
    if (!same) { const taken = new Set([...this.all.values()].filter((o) => o !== p && o.m && o.m.who === m.who && o.m.f === m.f).map((o) => o.n)); p.n = 1; while (taken.has(p.n)) p.n++; } this.save(ws, p); // the second Chad is Chad 2
    if (first) { const t = Date.now(); ws.send(JSON.stringify({ hi: { id: p.id, n: p.n, all: [...this.all.values()].filter((o) => o !== p && o.m).map((o) => [o.id, o.n, o.m]), bags: this.bags.filter((b) => t - b.t < BAG).map((b) => this.show(b, t)) } })); }
    this.tell({ [first ? 'in' : 'm']: [p.id, p.n, m] }, ws);
  }
  // Where everybody is, in one go. A handful of people get it at once; in a crowd it goes out about twelve times a second. There's no timer, so a quiet room goes to sleep
  flush(t, now) { if (!now && this.all.size > 8 && t - this.sent < 80) return; this.sent = t; const l = [...this.all.values()].filter((p) => p.dirty && p.s); if (!l.length) return; for (const p of l) p.dirty = false; for (const [ws, o] of this.all) { if (!o.m) continue; const s = l.filter((p) => p !== o).map((p) => [p.id, ...p.s]); if (s.length) try { ws.send(JSON.stringify({ s })); } catch { /* on its way out */ } } }

  // ---------- Run over ----------
  // Somebody says they've hit somebody. They have to be on wheels, moving, and near enough for it to be true
  hit(p, id, t) {
    const [ws, v] = [...this.all].find(([, o]) => o.id === id && o !== p) || []; if (!v?.m || !p.s || !v.s || p.s[5] !== 2 || v.s[5] !== 1 || v.s[11] & 10 || Math.abs(p.s[6]) < 200 || far(p.s, v.s) > 9 + Math.abs(p.s[6]) / 200 || Math.abs(p.s[2] - v.s[2]) > 250 || (v.hit && t - v.hit.t < HIT)) return;
    v.hit = { by: p.id, t, paid: false }; try { ws.send(JSON.stringify({ h: [p.id, p.s[4]] })); } catch { /* gone */ }
  }
  // The one who was hit says how much fell out of their pocket
  drop(p, n, t) {
    if (!p.hit || p.hit.paid || t - p.hit.t > HIT || !p.s || n < 1 || n > MOST) return; p.hit.paid = true; const a = (p.id * 2.4 + t / 700) % 6.283, b = { i: ++this.nbag, n, t, x: p.s[1] + Math.round(Math.cos(a) * 230), y: p.s[2], z: p.s[3] + Math.round(Math.sin(a) * 230), o: p.id, k: p.n, m: { ...p.m, v: null, at: null } };
    this.bags.push(b); if (this.bags.length > 24) this.tell({ g: [this.bags.shift().i, 0, 0] }); this.keep(); this.tell({ b: this.show(b, t) });
  }
  show(b, t) { return [b.i, b.n, b.x, b.y, b.z, b.o, b.k, b.m, t - b.t]; }
  grab(p, i, t) {
    const b = this.bags.find((q) => q.i === i); if (!b || !p.s || !p.s[5] || t - b.t > BAG || Math.hypot(p.s[1] - b.x, p.s[3] - b.z) > 900) return; this.bags.splice(this.bags.indexOf(b), 1); this.keep(); this.tell({ g: [b.i, p.id, b.n] });
  }
}
