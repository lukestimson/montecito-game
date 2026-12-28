// The Esc menu: everything stops while it's open. On a phone it's the button with three lines.
import { ui, el, holdWaits } from './ui.js';
import { input, lookMode } from './input.js';
import { hold, isMuted } from './audio.js';
import { createPicker } from './picker.js';
import { idOf } from './config.js';

const $ = (s) => document.querySelector(s);

// mute: turns the sound on and off. going: is there a trip that would be lost? redraw: paint the game once more, standing still
export function createMenu(g, renderer, { mute, going, redraw }) {
  const box = $('#pause'), btn = $('#menu'), [keep, who, sound, over] = box.querySelectorAll('button'), title = box.querySelector('b'); let on = false, stale = false, picker = null, asking = false;
  const M = { get on() { return on; } }, body = document.body, busy = () => el.begin.classList.contains('on');
  const words = () => { sound.textContent = isMuted() ? 'Turn sound on' : 'Turn sound off'; };
  function open() { if (on || g.map?.on || g.inv?.on || asking || el.ask.classList.contains('on')) return false; on = true; hold(true); holdWaits(true); input.rest(); lookMode('free'); body.classList.add('paused'); return true; }
  function close() { if (!on) return; on = false; box.classList.remove('on'); body.classList.remove('paused'); holdWaits(false); hold(false); input.rest(true); }

  M.open = () => { if (!open()) return; title.textContent = busy() ? 'Menu' : 'Paused'; keep.textContent = busy() ? 'Go back' : 'Keep playing'; over.hidden = busy() || !going(); words(); box.classList.add('on'); keep.focus({ preventScroll: true }); };
  // straight: from the first screen, with no menu behind it to come back to
  M.pick = async (straight) => {
    if (straight && !open()) return; box.classList.remove('on'); picker ||= createPicker(renderer); const c = await picker.open({ country: idOf(g.T), fem: g.fem }, going());
    if (c && (c.T !== g.T || c.fem !== !!g.fem)) { body.classList.add('leaving'); return g.trip.pick(idOf(c.T), c.fem); } // a new page, a new person
    stale = true; if (c || straight) { close(); if (c && busy() && !going()) el.begin.click(); return; } box.classList.add('on'); who.focus({ preventScroll: true });
  };
  keep.onclick = close; who.onclick = () => M.pick(); sound.onclick = () => { mute(); words(); };
  over.onclick = async () => { asking = true; const yes = await ui.ask(); asking = false; if (yes) return g.trip.startOver(); over.focus({ preventScroll: true }); };
  btn.onclick = () => { btn.blur(); M.open(); }; el.who.onclick = () => { el.who.blur(); M.pick(true); }; box.onclick = (e) => { if (e.target === box) close(); };

  // Keys go to the menu alone while it's open: nothing leaks through to the game
  addEventListener('keydown', (e) => {
    if (asking || el.ask.classList.contains('on')) return;
    if (!on) { if (e.code === 'Escape' && !e.repeat && !g.map?.on && !g.inv?.on) { e.stopImmediatePropagation(); e.preventDefault(); M.open(); } return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return; e.stopImmediatePropagation(); const up = picker?.on;
    if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) up ? picker.shut() : close(); } else if (e.code === 'KeyM' && !e.repeat) { mute(); words(); }
    else if (e.code === 'Tab') { const l = [...(up ? $('#pick') : box).querySelectorAll('button')].filter((b) => !b.hidden), i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? l.length - 1 : 1)) % l.length].focus(); }
    else if (up) picker.key(e); else { const d = { ArrowDown: 1, ArrowUp: -1, KeyS: 1, KeyW: -1 }[e.code]; if (d) { const l = [...box.querySelectorAll('button')].filter((b) => !b.hidden); e.preventDefault(); l[(l.indexOf(document.activeElement) + d + l.length) % l.length].focus(); } }
  }, true);
  // While the mouse is looking around, the browser keeps the first Esc for itself and only says the mouse has been let go. Switching to another window does that too, so check we're still in front
  input.onFreed = () => setTimeout(() => { if (!on && !g.inv?.on && document.hasFocus() && !document.hidden && body.classList.contains('play')) M.open(); }, 60);
  addEventListener('resize', () => { if (picker?.on) picker.layout(); }); M.stale = () => { stale = true; };

  // Runs instead of the game, once a frame
  M.tick = (dt) => { if (picker?.on) { picker.tick(dt); picker.draw(); } else if (stale) { stale = false; redraw(); } };
  body.classList.add('menued'); return M;
}
