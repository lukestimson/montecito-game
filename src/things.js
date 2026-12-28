// Everything that's yours, as a list: what it is, where it goes on you, and whether it's with you or in the closet at home. The inventory screen draws this list and moves things around with it.
// An id says what kind of thing it is: top:linen, hat:cowboy, jeans, belt, bag:mini, good:0, board, food:pasta
import * as THREE from 'three';
import { mesh, MAT } from './geo.js';
import { makePerson } from './people.js';
import { hungShirt, CLOTHS } from './clothes.js';
import { TOPS, stock, dressAs, trousers, hatOn, belt, hatName, bagName } from './closet.js';
import { makeFineCap } from './caps.js';
import { MAKE, own as wear } from './homer.js';
import { letGo } from './carry.js';
import { makeBoard, carryBoard } from './board.js';
import { hitsBuilding } from './street.js';
import { FOODS, carryTogo, groceries } from './larder.js';
import { GOODS, holdGood } from './tasks.js';

const cap = (s) => s[0].toUpperCase() + s.slice(1), JEANS = '#3a5f94', split = (id) => { const [k, v] = id.split(':'); return [k, v]; };
// Slots on you. L and R are your hands
export const SLOTS = { hat: 'Hat', top: 'Top', legs: 'Pants', waist: 'Belt', R: 'Right hand', L: 'Left hand', arm: 'Under arm' };
const PLACE = { top: 'top', hat: 'hat', jeans: 'legs', belt: 'waist', bag: 'hand', good: 'hand', board: 'arm' };
export const fits = (id, slot) => { const p = PLACE[split(id)[0]]; return p === slot || (p === 'hand' && (slot === 'R' || (slot === 'L' && !id.startsWith('good')))); };
export const isWear = (id) => ['top', 'hat', 'jeans', 'belt'].includes(split(id)[0]);
export function name(id) { const [k, v] = split(id); return k === 'top' ? TOPS[v].label : k === 'hat' ? hatName(v) : k === 'jeans' ? 'Gene’s jeans' : k === 'belt' ? 'Leather belt' : k === 'bag' ? bagName(v) : k === 'good' ? GOODS[v].label : k === 'board' ? 'Surfboard' : cap(FOODS[v].dish.replace(/^the /, '')); }

// What's on you right now, by slot
export function worn(g) {
  const c = stock(g), L = g.leather || {}, o = { top: 'top:' + c.on, hat: g.hat ? 'hat:' + g.hat : null, legs: g.jeans ? 'jeans' : null, waist: L.belt ? 'belt' : null, L: L.L ? 'bag:' + L.L : null, R: L.R ? 'bag:' + L.R : g.bag != null ? 'good:' + g.bag : null, arm: g.board ? 'board' : null }; return o;
}
export const boardHome = (g) => !!g.closet?.board && (g.board || g.closet.away.includes('board')); // leaning on your wall: left there, or carried home
// home: only the closet, otherwise only what's with you
export function list(g, home = false) {
  const c = stock(g), all = ['top:own', ...Object.keys(TOPS).filter((k) => c.tops.includes(k)).map((k) => 'top:' + k), ...(g.money.homes.length ? ['top:whites', 'top:robe'] : []), ...(c.jeans ? ['jeans'] : []), ...(c.belt ? ['belt'] : []), ...c.hats.map((k) => 'hat:' + k), ...c.bags.map((k) => 'bag:' + k), ...c.goods.map((k) => 'good:' + k), ...(c.board ? ['board'] : [])], on = Object.values(worn(g));
  c.away = c.away.filter((id) => !on.includes(id)); const L = all.filter((id) => c.away.includes(id) === home); if (home) return L; if (g.bag === 3) L.push('good:3'); for (const k of new Set(g.togo || [])) L.push('food:' + k); return L;
}
export const count = (g, id) => { const [k, v] = split(id); return k === 'food' ? g.togo.filter((q) => q === v).length : 1; };

const empty = (g, s) => { if (g.leather?.[s]) letGo(g, s); else if (s === 'R' && g.bag != null) { g.bag = null; letGo(g, 'R'); } };
// Put it on, or in your hand. Returns why not, if it can't be done
export function equip(g, id, slot) {
  const [k, v] = split(id), W = worn(g), c = stock(g); if (Object.values(W).includes(id) && (!slot || W[slot] === id)) return; if (k === 'food') return 'Leftovers stay in their bag until you’re hungry.'; c.away = c.away.filter((q) => q !== id);
  if (k === 'top') dressAs(g, v); else if (k === 'hat') hatOn(g, v); else if (k === 'jeans') { if (!g.jeans) trousers(g); } else if (k === 'belt') { if (!g.leather?.belt) belt(g); }
  else if (k === 'board') { carryBoard(g, hitsBuilding); g.board = true; }
  else {
    const full = g.bag === 3; let s = k === 'good' ? 'R' : slot === 'L' || slot === 'R' ? slot : W.R && !W.L ? 'L' : 'R'; if (full && s === 'R') { if (k === 'good') return 'That hand is full of groceries. They go in a fridge.'; s = 'L'; }
    if (k === 'bag') for (const q of ['L', 'R']) if (g.leather?.[q] === v) letGo(g, q); empty(g, s); if (k === 'good') holdGood(g, +v); else wear(g, v, s);
  }
}
export function unequip(g, id) {
  const [k, v] = split(id); if (k === 'top') { if (v === 'own') return 'You need to wear something. It’s Montecito.'; dressAs(g, 'own'); } else if (k === 'hat') hatOn(g, null); else if (k === 'jeans') { if (g.jeans) trousers(g); } else if (k === 'belt') { if (g.leather?.belt) belt(g); }
  else if (k === 'board') { g.player.board?.mesh.removeFromParent(); g.player.board = null; g.board = false; } else if (id === 'good:3') return 'Groceries go in a fridge.'; else if (k === 'good') empty(g, 'R'); else if (k === 'bag') for (const s of ['L', 'R']) if (g.leather?.[s] === v) letGo(g, s);
}
export function store(g, id) {
  const [k, v] = split(id); if (k === 'food' || id === 'good:3') return 'Food goes in the fridge.'; if (id === 'top:own') return worn(g).top === id ? 'You’re wearing that.' : 'You landed in that. Hang on to it.';
  if (Object.values(worn(g)).includes(id)) { const no = unequip(g, id); if (no) return no; } const c = stock(g); if (!c.away.includes(id)) c.away.push(id);
}
export function bring(g, id) { const c = stock(g); c.away = c.away.filter((q) => q !== id); }

// ---------- What each one looks like ----------
// Returns { o, view }: the model, and for things only a body can show, which slice of the body to keep
export function model(g, id) {
  const [k, v] = split(id), o = new THREE.Group(); let turn = [0.12, -0.42], clip = null, box = null;
  if (k === 'top' && CLOTHS[v]) { o.add(mesh(hungShirt(v))); turn = [0, -0.18]; }
  else if (k === 'top' || k === 'jeans') {
    const p = makePerson({ ...g.look, h: 1, ...(k === 'jeans' ? { bottom: 'pants', kurta: false, coat: false, bottomColor: JEANS } : TOPS[v].on || {}) }), long = v === 'robe'; if (k === 'jeans') p.pose('cheer', true); else p.update(0.5, 0); o.add(p.group); clip = k === 'jeans' ? [0.02, 0.93] : [long ? 0.42 : 0.6, 1.375]; box = [k === 'jeans' ? 0.26 : 0.36, clip]; turn = [0, k === 'jeans' ? -0.5 : -0.22];
  } else if (k === 'hat') { o.add(makeFineCap(v)); turn = [0.16, -0.62]; }
  else if (k === 'belt' || k === 'bag') o.add(MAKE[k === 'belt' ? 'belt' : v](MAT).g); else if (k === 'good') o.add(+v === 3 ? groceries() : GOODS[v].make()); else if (k === 'board') { o.add(makeBoard()); turn = [0, -0.5, -0.62]; }
  else o.add(mesh(FOODS[v].make())); return { o, turn, clip, box };
}
export { carryTogo };
