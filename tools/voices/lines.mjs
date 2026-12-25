// Gathers every spoken line straight from the game's source and writes lines.json for record.py: [id, who, words to say].
// Run it after adding or changing a line:  node tools/voices/lines.mjs
import { readFileSync, writeFileSync } from 'node:fs'; import { lineKey, clean } from '../../src/linekey.js';
const src = (f) => readFileSync(new URL(`../../src/${f}.js`, import.meta.url), 'utf8'), out = new Map(), miss = [];
const grab = (f, name) => { const s = src(f), i = s.search(new RegExp(`const [^\\n]*?\\b${name} = `)), a = s.indexOf(`${name} = `, i) + name.length + 3; let d = 0, q = null, j = a; for (; j < s.length; j++) { const c = s[j]; if (q) { if (c === '\\') j++; else if (c === q) q = null; continue; } if ('\'"`'.includes(c)) q = c; else if ('[{('.includes(c)) d++; else if (']})'.includes(c) && !--d) { j++; break; } } return (0, eval)(`(${s.slice(a, j)})`); };
// How to read numbers and shouting out loud
const SAY = [['$1,250', 'twelve hundred and fifty dollars'], ['$340', 'three hundred and forty dollars'], ['$195', 'a hundred and ninety five dollars'], ['$38', 'thirty-eight dollars'], ['9,000', 'nine thousand'], ['8:40', 'eight forty'], ['20%', 'twenty percent'], ['2041. 2046', 'twenty forty-one. Twenty forty-six'], ['M-Pesa', 'Em Pesa'], ['“', ''], ['”', ''], ['’', "'"], ['chai tea', 'chai tea,']];
const say = (t) => { let s = clean(t); for (const [a, b] of SAY) s = s.split(a).join(b); s = s.replace(/\b[A-Z][A-Z']+\b/g, (w) => (w === 'MONTECITO' ? 'Montecito' : w.toLowerCase())).replace(/(^|[.?!] +)([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\bi('|\b)/g, 'I$1'); return s; };
const add = (who, t, voice = who) => out.set(lineKey(who, t), [voice, say(t)]), all = (who, l) => l.forEach((t) => add(who, t));
// Hand-listed lines have to match the source word for word
const list = (f, who, l) => { const s = src(f); for (const t of l) { if (!s.includes(t)) miss.push([f, who, t]); add(who, t); } };

for (const [k, t] of grab('roadwork', 'LINES')) add(grab('roadwork', 'NAMES')[k], t);
all('Tanto', grab('npcs', 'WARN')); for (const [k, t] of grab('npcs', 'TALK')) add(k === 'tanto' ? 'Tanto' : 'Pavo', t);
for (const w of ['miss', 'son']) add('Terry Pillow', `Hello ${w}, come on in and see my fine collection of leather goods.`);
list('npcs', 'Rob Lowe', ['This is, <i>literally</i>, the best sidewalk I have ever walked on.']); list('npcs', 'Ellen', ['Hmm, this house would be a nice addition to my collection.']);
all('Brenda', [...grab('copper', 'HELLO'), ...grab('copper', 'LIKES')]); for (const [i, t] of grab('plaza', 'GOSSIP')) add(['Candace', 'Tiffani'][i], t);
for (const m of src('storefronts').matchAll(/(?:person\(f, |sit\(\d, (?:\d, )?)'(\w+)'.*?(\['(?:[^\]\\]|\\.)*'\])\)/g)) all(m[1], (0, eval)(m[2]).filter((t) => /[a-z]/.test(t) && t.length > 9));
const caps = (await import('../../src/config.js')).SHOP; list('tasks', 'Baja girl', ['You found the Vault. Nobody finds the Vault.', 'Suits you. Tell no one where you got it.', 'Just looking. Sure. That’s what the last guy said.']); add('Baja girl', `Three caps, ${caps.off}% off for friends and family. You look like family.`); all('Baja girl', caps.caps.map((c) => c.line));
list('tasks', 'Bartender', ['Welcome to Lucky’s. What are we drinking?', 'Salt? Honey, of course salt.', 'Shaken. I don’t care what James Bond’s doing.', 'Vacation in a glass. Coming right up.', 'That’ll be $38. The view of the parking lot is free.', 'Evening. Let me guess.', 'Thought so.', 'Very casual. Nobody noticed.', 'She’s having the chicken sandwich.']);
list('tasks', 'Gene Montesano', ['I just made some fresh Tre Lune x Lucky jeans. Want some?', 'Looks better on you than the mannequin!', 'Suit yourself, kid.']);
list('tasks', 'Hudson', ['Waaaah! My ice cream!', 'It was strawberry!', 'It was fourteen dollars!']); for (const w of ['lady', 'mister']) add('Hudson', `Thank you, ${w}!`, 'Hudson happy');
list('tasks', 'Margaux', ['Hiii. Everything on this table is a necessity.', ...[...src('tasks').matchAll(/make: \(\) => .*?line: '([^']+)'/g)].map((m) => m[1])]); for (const m of src('tasks').matchAll(/price: '(\$[\d,]+)', make/g)) add('Margaux', `That’s ${m[1]}. The bag is another twelve.`);
const mine = grab('homesick', 'LINES'), task = ['Worth the 9,000 miles.', 'Good as new. This sidewalk gets washed twice a day.', 'It’s an investment.'];
for (const c in mine) for (const s of ['m', 'f']) { const who = `${c} ${s}`; all(who, Object.values(mine[c]).flat().filter((t) => t[0] !== '~')); all(who, [...grab('main', 'SORRY'), ...grab('copper', 'PET')]); list('tasks', who, task); }
if (miss.length) { console.log('NOT IN THE SOURCE ANY MORE:', miss); process.exitCode = 1; }
writeFileSync(new URL('./lines.json', import.meta.url), '[\n' + [...out].map(([k, v]) => JSON.stringify([k, ...v])).join(',\n') + '\n]\n'); const n = {}; for (const [, [w]] of out) n[w] = (n[w] || 0) + 1; console.log(out.size, 'lines', JSON.stringify(n));
