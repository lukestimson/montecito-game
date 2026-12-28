// The little player that comes up while a record spins. The music is the artist's own YouTube upload, shown the way YouTube asks: a visible player at least 200 px on a side.
// Nothing is loaded from YouTube until you put a record on.
const HOST = 'https://www.youtube-nocookie.com';
export function createDeck() {
  let el = null, away = false, frame = null, done = null, quiet = null, seen = 0; const send = (func, args = []) => frame?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), HOST);
  const hear = (e) => { if (e.origin !== HOST || e.source !== frame?.contentWindow) return; let m; try { m = JSON.parse(e.data); } catch { return; } const s = m.event === 'onStateChange' ? m.info : m.info?.playerState; if (m.event === 'onReady' || m.event === 'initialDelivery') { quiet = null; } if (s === 1) seen = 1; if (m.event === 'onStateChange' || (quiet && m.info?.muted === false)) quiet = null; if (m.event === 'onError') { el.classList.add('off'); el.querySelector('small').textContent = 'This one’s scratched. Try another record'; } else if (s === 0 && seen) over(); };
  // A click on the player would keep the keyboard, so hand it straight back
  const back = () => setTimeout(() => { if (frame && document.activeElement === frame) { frame.blur(); window.focus(); } }, 60);
  const over = () => { const f = done; stop(); f?.(); };
  function stop() { removeEventListener('message', hear); removeEventListener('blur', back); el?.remove(); el = frame = done = null; seen = 0; away = false; document.body.classList.remove('record'); }
  return {
    stop, get on() { return !!el && !away; },
    // On a phone there's no room for it beside the fridge or the dresser, so the record waits
    rest(m) { if (!el || m === away) return; away = m; el.hidden = m; send(m ? 'pauseVideo' : 'playVideo'); }, mute(m) { if (!frame || m === quiet) return; quiet = m; send(m ? 'mute' : 'unMute'); },
    play(r, ended) {
      stop(); done = ended; quiet = null; el = document.createElement('div'); el.id = 'deck'; el.innerHTML = '<div><b></b><small></small></div><button type="button" aria-label="Stop the record">✕</button>'; el.querySelector('b').textContent = r.song; el.querySelector('small').textContent = r.by; el.querySelector('button').onclick = (e) => { e.stopPropagation(); over(); };
      frame = document.createElement('iframe'); frame.title = `${r.song}, ${r.by}, on YouTube`; frame.allow = 'autoplay; encrypted-media'; frame.referrerPolicy = 'strict-origin-when-cross-origin'; frame.src = `${HOST}/embed/${r.id}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`; frame.onload = () => frame?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1 }), HOST);
      el.append(frame); document.body.append(el); document.body.classList.add('record'); addEventListener('message', hear); addEventListener('blur', back);
    },
  };
}
