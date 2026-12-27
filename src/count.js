// Lets the counter know somebody's playing: a check-in every half minute or so, with a random number for this visit, phone or computer, minutes played and the task you're on.
// The other end, in server/, adds the address it came from and roughly where that is. If it can't get through the game never notices.
const TO = import.meta.env.VITE_COUNT || (location.hostname === 'lukestimson.github.io' ? 'https://montecito-game.pages.dev/beat' : ''), test = ['from', 'f', 'skip', 'task', 'at'].some((k) => new URLSearchParams(location.search).has(k)); // only the real site counts, and never a test link
const KEY = 'visit', AWAY = 180, GAP = 1800; // three minutes without touching anything is away; half an hour away and it's a new visit

export function countPlays(device, step) {
  if (!TO || test || !crypto.randomUUID) return; const now = () => Date.now() / 1000; let v = null, on = false, touched = 0, clock = now(), next = 30, wait = 0, busy = false;
  try { v = JSON.parse(sessionStorage.getItem(KEY)); } catch { /* private mode */ }
  // The player page links here with #me, which marks this browser's plays as the owner's from then on. It comes straight back off the address, so a link copied from here doesn't mark anybody else's
  let me = false; try { if (location.hash === '#me') { history.replaceState(null, '', location.pathname + location.search); localStorage.setItem('me', '1'); } me = localStorage.getItem('me') === '1'; } catch { /* private mode */ }
  const keep = () => { v.at = now(); try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } };
  const send = async (bye) => {
    const s = step(); if (!s || (busy && !bye)) return; keep(); wait = 0; if (!bye) busy = true;
    try { const r = await fetch(TO, { method: 'POST', body: JSON.stringify({ id: v.id, device, step: s, secs: Math.floor(v.secs), ...(me && { me: 1 }), ...(bye && { bye: 1 }) }), keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout?.(10000) }); if (!bye) next = r.ok ? Math.min(900, Math.max(15, (await r.json()).next || 30)) : 60; } catch { if (!bye) next = 60; }
    if (!bye) busy = false;
  };
  const start = () => { if (!v?.id || now() - v.at > GAP) v = { id: crypto.randomUUID(), secs: 0, at: now() }; on = true; clock = now(); send(); }, stop = () => { if (on) { on = false; send(true); } };
  const touch = () => { touched = now(); };
  for (const e of ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel']) addEventListener(e, touch, { passive: true, capture: true });
  setInterval(() => { const t = now(), d = t - clock; clock = t; if (d > GAP) { on = false; v = null; return; } /* the lid was shut */ const here = !document.hidden && t - touched < AWAY && step(); if (!on) { if (here) start(); return; } if (!here) return stop(); v.secs += Math.min(d, 2); if ((wait += d) >= next) send(); }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); }); addEventListener('pagehide', stop);
}
