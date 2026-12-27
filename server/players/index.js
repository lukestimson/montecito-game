// The private half: who's playing now and everybody who has. Cloudflare's login stands in front of the whole Worker, and nothing is answered unless it has let you through.
import page from './page.html';
import { STEPS } from '../steps.js';

const now = () => Math.floor(Date.now() / 1000), LOG = 'SELECT id, started, secs, device, far, me, ip, city, region, country, until > ?1 AS live FROM plays';
// One home shares one address, or on the newer long kind the first half of one
const net = (ip) => { if (!ip?.includes(':')) return ip || null; const [a, b] = ip.toLowerCase().split('::'), x = a ? a.split(':') : [], y = b ? b.split(':') : []; return [...x, ...(b === undefined ? [] : Array(Math.max(0, 8 - x.length - y.length)).fill('0')), ...y].slice(0, 4).map((h) => h.replace(/^0+(?=.)/, '')).join(':'); };
const rows = (list, home) => list.map((p) => ({ key: p.id.slice(0, 8), started: p.started, secs: p.secs, device: p.device, got: STEPS[p.far]?.[1] || '', live: !!p.live, me: !!p.me, near: !!home && net(p.ip) === home, ip: p.ip, city: p.city, region: p.region, country: p.country }));
export default {
  async fetch(request, env, ctx) {
    const safe = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' }, json = (o, status = 200) => Response.json(o, { status, headers: safe });
    if (!ctx.access) return new Response('Sign in first', { status: 403, headers: safe }); if (request.method !== 'GET') return json({ error: 'GET only' }, 405);
    const url = new URL(request.url), t = now(), home = net(request.headers.get('CF-Connecting-IP'));
    try {
      if (url.pathname === '/') { const n = crypto.randomUUID(); return new Response(page.replaceAll('NONCE', n), { headers: { ...safe, 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${n}'; style-src 'nonce-${n}'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` } }); }
      // Who's on, and the latest page of the log
      if (url.pathname === '/now') { const [live, log] = await env.DB.batch([env.DB.prepare(`${LOG} WHERE until > ?1 ORDER BY started DESC LIMIT 200`).bind(t), env.DB.prepare(`${LOG} ORDER BY started DESC, id DESC LIMIT 50`).bind(t)]), n = await env.DB.prepare('SELECT COUNT(*) AS n FROM plays WHERE until > ?').bind(t).first('n'); return json({ t, n, live: rows(live.results, home), log: rows(log.results, home), last: log.results.at(-1)?.id || null }); }
      // Older plays, fifty at a time
      if (url.pathname === '/log') { const s = Number(url.searchParams.get('before')), id = url.searchParams.get('id') || ''; if (!Number.isInteger(s) || s <= 0 || id.length > 40) return json({ error: 'bad page' }, 400); const { results } = await env.DB.prepare(`${LOG} WHERE started < ?2 OR (started = ?2 AND id < ?3) ORDER BY started DESC, id DESC LIMIT 50`).bind(t, s, id).all(); return json({ log: rows(results, home), last: results.at(-1)?.id || null }); }
      // Totals, and how many started each hour for a month, so your own browser can sort them into your own days
      if (url.pathname === '/totals') { const [all, hours, mean] = await env.DB.batch([env.DB.prepare('SELECT n FROM hours WHERE h = 0'), env.DB.prepare('SELECT h, n FROM hours WHERE h > ?1 ORDER BY h').bind(Math.floor(t / 3600) - 32 * 24), env.DB.prepare('SELECT AVG(secs) AS secs FROM (SELECT secs FROM plays WHERE until <= ?1 ORDER BY started DESC LIMIT 200)').bind(t)]); return json({ all: all.results[0]?.n || 0, hours: hours.results.map((q) => [q.h, q.n]), mean: mean.results[0]?.secs ?? null }); }
      return json({ error: 'not found' }, 404);
    } catch (e) { console.error(JSON.stringify({ message: 'player page failed', path: url.pathname, error: e instanceof Error ? e.message : String(e) })); return json({ error: 'The counter had a problem' }, 500); }
  },
};
