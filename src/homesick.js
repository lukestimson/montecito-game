// The traveler's running commentary on Montecito versus home. Some lines are said out loud, some are just thought (silent bubble).
// To add one: drop a string in the right list. Start it with ~ to make it a thought.
//   walk: anywhere outside. luckys / honor / market / alley / road / home (1284's patio) / homer / gallery / trelune / deli: when near or inside that place.
//   ride / flat / dog / copper / hat: right after riding something, getting flattened, apologising to a dog, petting Copper, getting the cap.
import { idOf } from './config.js';
import { bubble, chatNear, ui } from './ui.js';

const LINES = {
  KENYA: {
    walk: ['I’m not in Nairobi anymore.', '~Six dollars for one avocado. My grandmother has a whole tree. My grandmother is a millionaire.', 'They call this traffic? This is Thika Road at three in the morning.', '~At home the monkeys steal your lunch. Here the menu does it.', 'I’ve never seen a town like this. Where are the matatus? Where is the music?', '~That dog has a stroller, a sweater and a better barber than me.', 'Excuse me, does anyone here take M-Pesa?', '~Everyone is dressed for a marathon. Nobody is moving.', 'Whole street, and not one person has tried to sell me a phone charger.', '~They’re not gonna believe this back home.', 'I said good morning to eleven people. Three of them checked their purses.', '~Mum will only have one question. “Have you eaten?”'],
    luckys: ['At home, nyama choma comes by the kilo. Here it comes with a red carpet.', '~There’s a man just to open the door. The door isn’t even heavy.'],
    honor: ['~It’s chicken. In bread. With a waiting list.'], market: ['$340 for a china dog. In Nairobi a real one follows you home for free.'], alley: ['~An alley this clean? Somebody is hiding something. Probably hats.'], road: ['Road works! Finally, something that feels like home.'],
    home: ['~This fountain has more tile than our whole school.'], homer: ['~A leather bag for four thousand dollars. At home, that’s the whole cow. And her sister.'], gallery: ['“Not for sale (it is for sale).” That’s how my uncle sells land.'], trelune: ['~Three moons on the sign. At home we do fine with the one.'], deli: ['A New York deli, in California, next to a palm tree. And they say I’M lost.'],
    copper: ['~His haircut cost more than my flight. Worth it. Look at him.'],
    ride: ['Still more legroom than a matatu.'], flat: ['Years of crossing Moi Avenue, and THIS is the street that gets me.'], dog: ['~I just apologised to a dog. In full sentences.'], hat: ['~One hat. I have nine cousins. This will be a problem.'],
  },
  KOREA: {
    walk: ['I’m not in Seoul anymore.', '~Not one convenience store. How does anyone survive past midnight?', 'I asked where the subway is. They offered me a green juice.', '~The buildings have two floors. Where do they keep all the people?', 'Everything closes at nine? Nine is when dinner starts!', '~Nobody is in a hurry. It’s making me very nervous.', 'I tried to get chicken delivered to this exact tree. At the Han River they’d find me in eleven minutes.', '~They smile at strangers here. What do they want?', 'I’ve never seen a town like this. My map took forty seconds to load.', '~They’re not gonna believe this back home.', 'Eighteen dollars for kimchi, and the waiter called it “a journey”.', '~Everyone here is wearing sunscreen. Finally, my people.'],
    luckys: ['They charge for side dishes? At home they’re free and they never stop coming.', '~The steak arrives already cooked. So what am I supposed to do with my hands?'],
    honor: ['~This sandwich costs more than my haircut. My haircut came with a head massage.'], market: ['$195 for a book about beige. My whole apartment is beige. I got that for free.'], alley: ['~A dark basement with no karaoke in it. What a waste.'], road: ['Back home they’d finish this freeway by Tuesday.'],
    home: ['~A fountain in the front yard. My front yard is an elevator.'], homer: ['~The shopkeeper said “take your time”. I’ve been scared to touch anything for ten minutes.'], gallery: ['~One painting is one year of rent. The painting is also of a house I can’t rent.'], trelune: ['Two hours for lunch? My lunch break is a triangle of rice and an elevator ride.'], deli: ['~The sandwich is taller than the bread. Is there an instruction video?'],
    copper: ['~Finally. Somebody on this street who’s happy to see me.'],
    ride: ['Line 2 at rush hour, but with a view.'], flat: ['~On the subway, at least they flatten you politely.'], dog: ['~I bowed. To a poodle. Ninety degrees.'], hat: ['In Hongdae there’d be a two-hour line for this hat.'],
  },
  INDIA: {
    walk: ['I’m not in Mumbai anymore.', '~Nine dollars for a “chai tea”. That’s “tea tea”. For nine dollars.', 'Nobody is honking. How does anyone know where anyone is?', '~This whole street has fewer people than my cousin’s wedding. His small one.', 'Turmeric in milk, and they think they invented it. My grandmother wants royalties.', '~Four cars stopped to let me cross. I don’t trust it.', 'I tried to bargain. The lady added ten percent.', '~Where is the crowd? Did something happen? Should I be running?', 'I’ve never seen a town like this. I can hear my own shoes.', '~They’re not gonna believe this back home.', 'Forty dollars to lie on the floor and breathe. At home we call that Sunday.', '~It’s five o’clock and nobody has offered me tea. Are they upset with me?'],
    luckys: ['~A man in a waistcoat wants to park my car. I came by Uber. He’s still waiting.', 'I asked for it spicy. They brought black pepper, and an apology.'],
    honor: ['~At home a vada pav costs less than this napkin.'], market: ['“Fixed price,” she says. We’ll see about that.'], alley: ['~An empty alley. In Mumbai this would already be three shops and a tea stall.'], road: ['They dug up a perfect road to build another road. NOW it feels like Mumbai.'],
    home: ['~A fountain nobody is bathing in, washing in, or selling next to. Suspicious.'], homer: ['~This bag costs more than my scooter. My scooter carries five people.'], gallery: ['I offered half. She said it’s art. I said fine, sixty percent.'], trelune: ['~They grind the pepper for you. One man, one job, one pepper.'], deli: ['He asked what I want on it. Eleven questions. For a SANDWICH.'],
    copper: ['~Everyone here has a wealth manager. Copper has Brenda. I’d take Brenda.'],
    ride: ['Still more personal space than the 8:40 to Churchgate.'], flat: ['A lifetime of Mumbai traffic without a scratch. And then, Montecito.'], dog: ['~Cows, I go around. Dogs here, I apologise to.'], hat: ['~Those hats have a bigger room than I did in Andheri.'],
  },
  LA: {
    walk: ['I’m not in LA anymore.', '~I parked in forty seconds. For free. I don’t feel safe.', 'Eighteen dollars for a smoothie? Finally, somewhere affordable.', '~Nobody has asked what I’m working on. What AM I working on?', 'Does anyone here know my trainer? Everyone knows my trainer.', '~The celebrities here buy their own groceries. With their own hands.', 'Is that the real ocean? With no filter on it?', '~I should journal about this. I should hire someone to journal about this.', 'I’ve never seen a town like this. The valet said hi FIRST.', '~They’re not gonna believe this back home.', 'I made eye contact with a stranger, and nobody pitched anybody.', '~Everyone here is retired. How did they get out?'],
    luckys: ['A red carpet, and nobody’s even premiering anything.', '~Steak AND the fries. Somewhere, my nutritionist just felt a chill.'],
    honor: ['~They all ordered it with the bun. The BUN.'], market: ['$340 for a china dog? My juice cleanse was more than that.'], alley: ['~A dark alley, no sign, no line. This has to be the best club in town.'], road: ['Freeway construction! Okay, NOW I feel at home.'],
    home: ['~My building has a fountain too. The landlord calls it a leak.'], homer: ['~Four thousand dollars for a bag. That’s a month of parking.'], gallery: ['“Not for sale (it is for sale).” That’s how I feel about my screenplay.'], trelune: ['~Pasta. In public. In daylight.'], deli: ['A sandwich with bread on both sides. Bold.'],
    copper: ['~That dog has better hair than me. I need the name of his guy.'],
    ride: ['Still faster than the 405.'], flat: ['Ten years of crossing Sunset, and THIS is the street that gets me.'], dog: ['~I just apologized to a poodle. My therapist is going to be so proud.'], hat: ['~This hat is about to get so many likes.'],
  },
  BLAKE: {
    walk: ['Yeah. I walk here now.', '~Three people looked at me. One of them was a mannequin.', 'I’m not lost. I’m being seen.', '~I almost smiled back there. Nobody saw. We’re good.', 'These pants have their own zip code.', '~There’s a breeze in the left leg. It’s been there since Tuesday.', 'Nobody here is looking at my jawline. They’re being polite about it.', '~Is my face doing the face? It’s doing the face.', 'The sun here is so golden. It’s basically my lighting guy.', '~They’re not gonna believe this back home. I’m not gonna tell them.', 'I’ve never seen a town like this. Everybody waves. I nod. Once.', '~I should’ve brought a smaller pair of pants. No. No, I shouldn’t have.'],
    luckys: ['Red carpet. Yeah, that makes sense.', '~I’ll have the steak. I’ll look at it for a while first.'],
    honor: ['~If I sit down, the pants need their own chair.'], market: ['They sell a china dog here. It’s got a good jawline.'], alley: ['~An alley. Finally, some decent shadows.'], road: ['They’re digging up the runway. I mean the street.'],
    home: ['~A fountain. You can see your reflection in it. I’ll be here a while.'], homer: ['~I could carry that bag. The bag would be lucky.'], gallery: ['I’d hang in here.'], trelune: ['~Pasta is a commitment. So are the pants.'], deli: ['The sandwich is taller than it is wide. Respect.'],
    copper: ['~That dog didn’t smile either. He gets it.'],
    ride: ['I’m not stuck up here. I’m posing.'], flat: ['Still the best jawline on this street. It’s just wider now.'], dog: ['~I knelt down in these. It took a minute for all of it to arrive.'], hat: ['~Hat’s good. Hair’s better. We’ll work it out.'],
  },
};

export function createHomesick(g) {
  const all = LINES[idOf(g.T)], left = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, [...v]])), P = g.street.places, dig = g.roadwork.spot(0, 0), sp = g.street.stores.spots, shops = [['homer', sp.homer, 6], ['trelune', sp.treLune, 10], ['deli', sp.deli, 9], ['gallery', sp.gallery, 11]], soon = ['walk']; let wait = 5, was = {};
  const near = (p, r) => p && Math.hypot(g.player.pos.x - p.x, g.player.pos.z - p.z) < r;
  const zone = () => { if (g.world) return g.world.place; const p = g.player.pos; if (near(g.street.plaza.home.spot, 7)) return 'home'; for (const [k, q, d] of shops) if (Math.hypot(p.x - q[0], p.z - q[1]) < d) return k; if (g.street.plaza.tight(p.x, p.z)) return 'alley'; if (near(P.luckysDoor, 11)) return 'luckys'; if (near(P.marketDoor, 6)) return 'market'; if (near(P.honorDoor, 10)) return 'honor'; return g.roadwork.state.on && near(dig, 26) ? 'road' : null; };
  const say = (t) => { const think = t[0] === '~'; if (think) t = t.slice(1); if (g.fp) ui.say(think ? null : g.first, t, 1500 + t.length * 62); else bubble(g.player.group, t, { who: think ? '' : g.first, think, y: 2.12, t: 2.4 + t.length * 0.045, wait: true }); };
  return { left, say, zone,
    // For the saved trip: how many lines are left in each list, so nothing repeats after a break
    count: () => Object.fromEntries(Object.entries(left).map(([k, v]) => [k, v.length])), recall(n = {}) { for (const k in left) if (n[k] < left[k].length) left[k] = left[k].slice(left[k].length - n[k]); },
    update(dt) {
    const now = { ride: !!g.ride, flat: !!g.flat, dog: !!g.sorry, copper: !!g.petting && !g.petting.run, hat: !!g.hasHat }; for (const k of ['ride', 'flat', 'dog', 'copper']) if (was[k] && !now[k] && left[k].length) { soon.push(k); wait = Math.min(wait, 1.4); } if (now.hat && !was.hat) soon.push('hat'); was = now;
    if (!g.control || g.flat || g.sorry || g.ride || g.air) return; wait -= dt; if (wait > 0) return;
    if (chatNear(g.player.pos, 9)) { wait = 1.5; return; } // let other people finish first
    let k = soon.shift(); if (!left[k]?.length) k = zone(); if (!left[k]?.length) k = g.world ? null : 'walk'; if (!k) { wait = 4; return; }
    if (!left[k].length) left[k] = all[k].slice(1); say(left[k].shift()); wait = 17 + Math.random() * 11;
  } };
}
