// What's in your dresser: everything you've bought, plus two outfits that come with the house. Changing is instant, and what you're wearing is still there after a break.
import { ownFaherty } from './faherty.js';
import { own as wear } from './homer.js';
import { letGo } from './carry.js';
import { HOMER, SHOP } from './config.js';
import { CLOTHS } from './clothes.js';

const JEANS = '#3a5f94', PLAIN = { shirt: null, kurta: false, coat: false, vest: null, sash: null, scarf: null, shuka: null, tie: null, jacket: null, zip: null, stripe: null, popped: null, belt: null };
export const TOPS = {
  own: { label: 'What I flew in' },
  whites: { label: 'Tennis whites', on: { ...PLAIN, topColor: '#fbfaf5', sleeves: 'short', under: '#fbfaf5', trim: null, bottom: 'shorts', bottomColor: '#f6f4ec', shoeColor: '#ffffff', sole: '#5f9a5a' } },
  robe: { label: 'The good robe', on: { ...PLAIN, coat: true, topColor: '#7a2436', sleeves: 'long', under: '#f4ead6', trim: null, bottom: 'pants', bottomColor: '#5f1c2b', shoeColor: '#c9a05a', sole: '#8a6a3a' } },
  ...Object.fromEntries(Object.entries(CLOTHS).map(([k, c]) => [k, { label: `${c.name} ${c.of === 'linen' ? 'linen shirt' : 'flannel'}`, bought: true }])),
};
export const wardrobe = (g) => { const c = (g.closet ||= { tops: [], hats: [], jeans: false, belt: false, bags: [], goods: [], on: 'own' }); c.away ||= ['top:whites', 'top:robe']; return c; }; // away: what's been left in the closet at home. The rest is with you
// Anything you put on for the first time gets a hanger
export function keep(g, kind, id) { const c = wardrobe(g); if (kind === 'jeans' || kind === 'belt' || kind === 'board') c[kind] = true; else if (id != null && !c[kind].includes(id)) c[kind].push(id); }
// Whatever you're wearing, whichever shop it came from, is on the list
export function stock(g) { const c = wardrobe(g), L = g.leather || {}; if (g.shirt) keep(g, 'tops', g.shirt); if (g.hat) keep(g, 'hats', g.hat); if (g.jeans) keep(g, 'jeans'); if (L.belt) keep(g, 'belt'); if (g.board) keep(g, 'board'); for (const s of ['L', 'R']) if (L[s]) keep(g, 'bags', L[s]); if (g.bag != null && g.bag < 3) keep(g, 'goods', g.bag); return c; }

// Start again from what you flew in, then put on what you chose
export function dressAs(g, top, jeans = g.jeans) {
  const c = wardrobe(g), pl = g.player, capped = g.outfit.capped; for (const k of Object.keys(g.outfit)) delete g.outfit[k]; if (capped) g.outfit.capped = true; c.on = top; g.shirt = null; g.jeans = !!jeans && c.jeans && !TOPS[top].on;
  if (TOPS[top].bought) ownFaherty(g, top); if (g.jeans) pl.recolorPants(JEANS); pl.wear(TOPS[top].on || {});
}
export const trousers = (g) => dressAs(g, TOPS[wardrobe(g).on].on ? 'own' : wardrobe(g).on, !g.jeans);
export function hatOn(g, kind) { if (kind) return g.giveHat(kind); g.hasHat = false; g.hat = null; g.player.cap?.removeFromParent(); g.player.cap = null; g.bill.clear(); delete g.outfit.capped; g.player.wear({}); }
export function belt(g) { const L = (g.leather ||= {}); if (L.belt) { L.belt = false; g.player.belt?.removeFromParent(); g.player.wear({}); } else wear(g, 'belt'); }
// Both hands empty: leather in the drawer, Honor Market's finest on top
export function putDown(g) { const c = wardrobe(g), L = g.leather || {}; for (const s of ['L', 'R']) if (L[s]) { keep(g, 'bags', L[s]); letGo(g, s); } if (g.bag != null && g.bag < 3) { keep(g, 'goods', g.bag); g.bag = null; letGo(g, 'R'); } }
export const holding = (g) => !!(g.leather?.L || g.leather?.R || (g.bag != null && g.bag < 3));
export const take = (g, kind) => wear(g, kind);
export const hatName = (k) => SHOP.caps.find((o) => o.kind === k)?.short || (k[0].toUpperCase() + k.slice(1)), bagName = (k) => HOMER.items.find((o) => o.kind === k)?.short || { bino: 'Jason’s binoculars', james: 'The James purse' }[k] || k;
