// The public half: the game checks in here while somebody's playing. It only ever takes a note; nothing can be read from it.
import { STEPS } from '../steps.js';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/, now = () => Math.floor(Date.now() / 1000);
// The more people are on, the less often each one checks in: about 20,000 check-ins and 5,000 new plays on the busiest day, so the game can't use up the allowance the rest of the account shares
const MOST = 5000; let crowd = { n: 0, at: 0 }; // how many are on, looked up at most every 30 seconds
async function pace(env, t) { if (t - crowd.at >= 30) crowd = { n: (await env.DB.prepare('SELECT COUNT(*) AS n FROM (SELECT 1 FROM plays WHERE until > ? LIMIT 210)').bind(t).first('n')) || 0, at: t }; return Math.min(900, Math.max(30, Math.ceil(crowd.n * 4.3))); }

export default {
  async fetch(request, env) {
    const from = request.headers.get('Origin'), headers = { 'Access-Control-Allow-Origin': env.ORIGIN, Vary: 'Origin', 'Cache-Control': 'no-store' }, say = (status, body = null) => new Response(body && JSON.stringify(body), { status, headers: body ? { ...headers, 'Content-Type': 'application/json' } : headers });
    if (new URL(request.url).pathname !== '/beat') return say(404); if (request.method !== 'POST') return say(405); if (from !== env.ORIGIN) return say(403);
    const size = Number(request.headers.get('Content-Length')); if (!size || size > 400) return say(413);
    const ip = request.headers.get('CF-Connecting-IP') || 'local'; let place = []; try { place = JSON.parse(decodeURIComponent(request.headers.get('X-Place') || '[]')); } catch { /* no place, then */ }
    try {
      if (!(await env.OFTEN.limit({ key: ip })).success) return say(429);
      let b; try { b = JSON.parse(await request.text()); } catch { return say(400); }
      const far = STEPS.findIndex((s) => s[0] === b?.step), secs = Math.floor(Number(b?.secs)), me = b?.me === 1 ? 1 : 0; if (!ID.test(b?.id) || !['phone', 'computer'].includes(b.device) || !(secs >= 0) || far < 0) return say(400);
      const t = now(), next = b.bye ? 0 : await pace(env, t), until = b.bye ? t : t + Math.ceil(next * 1.5) + 20;
      const r = await env.DB.prepare('UPDATE plays SET seen = ?1, until = ?2, secs = MAX(secs, MIN(?3, ?1 - started + 30)), far = MAX(far, ?4), me = MAX(me, ?6) WHERE id = ?5').bind(t, until, secs, far, b.id, me).run();
      if (!r.meta.changes && !b.bye) {
        if (!(await env.NEW.limit({ key: ip })).success) return say(429); if ((await env.DB.prepare('SELECT SUM(n) AS n FROM hours WHERE h > ?').bind(Math.floor(t / 3600) - 24).first('n')) >= MOST) { console.warn(JSON.stringify({ message: 'daily limit reached, new plays not counted' })); return say(429); }
        await env.DB.prepare('INSERT INTO plays (id, started, seen, until, secs, device, far, me, ip, city, region, country) VALUES (?1, ?2, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11) ON CONFLICT (id) DO NOTHING').bind(b.id, t, until, Math.min(secs, 30), b.device, far, me, ip, ...[0, 1, 2].map((i) => String(place[i] || '').slice(0, 80) || null)).run();
      }
      return b.bye ? say(204) : say(200, { next });
    } catch (e) { console.error(JSON.stringify({ message: 'check-in failed', error: e instanceof Error ? e.message : String(e) })); return say(500); }
  },
};
