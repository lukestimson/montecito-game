// Switches worth changing in one place.
export const CONFIG = {
  showAddress: true, // paints "1284" on the wall at the Baja Vault
};

// The real caps for sale in the Baja Vault. Prices are from bajamontecito.co (24 December 2026).
export const SHOP = {
  url: 'https://bajamontecito.co',
  off: 20, // percent off, friends and family
  code: 'VAULT20', // your Shopify discount code. The game shows it, and every link applies it at checkout. Ends January 31, 2027: set it to '' when it does
  all: '/collections/all', // where "Shop all" goes
  caps: [
    { kind: 'wool', short: 'Wool Montecito', name: 'The Wool Montecito Cap', price: 88, handle: 'montecito-wool-cap', line: 'Wool. For those brutal sixty-degree winters.' },
    { kind: 'cowboy', short: 'Surfing Cowboy', name: 'The Dual Tone Surfing Cowboy Cap', price: 68, handle: 'the-dual-tone-surfing-cowboy-cap', line: 'A cowboy with a surfboard. So, everyone’s dad here.' },
    { kind: 'shelton', short: 'Jeff Shelton', name: 'The Jeff Shelton Passion Tile Cap', price: 68, handle: 'jeff-shelton-passion-tile-cap', line: 'Jeff Shelton drew that tile. Yes, that Jeff Shelton.' },
  ],
};

// What Homer sells you in his shop. Best sellers, prices and links are from homermaker.com (25 December 2026).
export const HOMER = {
  url: 'https://www.homermaker.com',
  all: '/collections/all',
  note: 'Homer, 1129 Coast Village Road',
  hello: 'Three things everybody leaves with. Go on, pick one up.',
  sold: 'Good. Now go scuff it up. It only gets better.',
  bye: 'No rush. Leather is patient.',
  items: [
    { kind: 'belt', short: 'Garrison Belt', name: 'Garrison Leather Belt', price: 265, handle: 'garrison-belt-1-1-2-inch-width', line: 'The Garrison belt. It’ll hold up your pants and your reputation.' },
    { kind: 'mini', short: 'Terry Tote Mini', name: 'Terry Tote Mini', price: 950, handle: 'terry-tote-mini', line: 'The Terry Tote Mini. Fits a phone, your keys, and one very small secret.' },
    { kind: 'kelley', short: 'Kelley Tote', name: 'Kelley Tote', price: 1100, handle: 'kelley-tote', line: 'The Kelley Tote. That’s suede. Don’t breathe on it. Okay, breathe on it.' },
  ],
};

// Faherty Montecito. The shirt and the flannel are real, with prices from their site, 25 December 2026.
// The board isn't sold online: a local shaper makes the ones in the shop, so its price here is our own guess.
export const FAHERTY = {
  url: 'https://fahertybrand.com',
  all: '/collections/mens-shirts',
  note: 'Faherty, 1155 Coast Village Road',
  hello: 'Hey, welcome to Faherty. Everything in here feels like a Sunday.',
  sold: 'Oh, that’s so you.',
  wave: 'Beach is that way. Good luck out there.',
  bye: 'Come back whenever. We’re on beach time.',
  tour: ['That mural goes all the way up the stairs. It took a while. So do the stairs.', 'Those are all real waves. The surfers are only mostly real.', 'A local guy shapes those. He says they’re for everybody. He’s being nice.'], // by the stairs, the photos, the board rack
  items: [
    { kind: 'linen', short: 'Linen Shirt', name: 'Short-Sleeve Palma Linen Shirt', price: 168, handle: 'ss-mesa-shirt-blue-basketweave', line: 'That’s the Palma. It’s linen. It wrinkles so you don’t have to.' },
    { kind: 'flannel', short: 'Flannel', name: 'Timberline Lightweight Flannel', price: 148, handle: 'timberline-brushed-twill-shirt-alpine-moss-plaid', line: 'The Timberline flannel. For when it drops to sixty-one.' },
    { kind: 'board', short: 'Surfboard', name: 'Local Shaper’s Twin Fin', price: 950, note: 'Shaped in town, sold in the shop only. Price is our guess.', page: 'https://stores.fahertybrand.com/ca/santa-barbara/mtc86/', line: 'He’ll want to know how it rides. Lie to him.' },
  ],
};

// Money. start: what you land with. every: seconds between bundles of cash turning up on the sidewalk. heal: seconds to get a heart back.
// medical: the bill each time you're flattened. vet: the bill each time you flatten a dog. scratch: each time you put a mark on Charlie's bike. clinic: where you wake up if you run out of hearts, and which way you face
export const MONEY = { train: 2500, body: 450, start: 300, every: [25, 45], heal: 75, medical: 1000, vet: 1000, scratch: 200, clinic: [71, -17.6, 0] };

// Famous faces. They stroll by now and then, and they turn up at the valet, where they tip like it's a sport. Everything they say here is made up, and the voices are nobody's.
// car: [type in cars.js, color, what it's called]. valet: handing over the car. enzo: what Enzo says once they've paid. gas: how many dollars, and how they ask for it at the pumps. street: walking by. pic: after a selfie
export const STARS = [
  { who: 'Kanye West', car: ['cybertruck', '#1b1c1f', 'blacked-out Cybertruck'], valet: 'This car is a sculpture. Park it like a sculpture.', gas: [50, 'Put fifty in. It’s electric. It’s about the gesture.'], enzo: 'That was Kanye West. He said the parking had texture.', street: ['This sidewalk needs to be wider. And beige.', 'I’m redesigning walking.'], pic: 'KANYE APPROVED THE LIGHTING', look: { skin: '#7a4d34', hair: 'fade', hairColor: '#17120f', beard: '#1d1613', glasses: '#0c0c0e', topColor: '#8d8574', bottomColor: '#5d5749', shoeColor: '#3f3a31', sole: '#c9bfa8', h: 0.99, w: 1.1 } },
  { who: 'Katy Perry', car: ['pagoda', '#f29bb7', 'pink convertible'], valet: 'It purrs. Don’t roar back.', gas: [70, 'Seventy! And can you make it sparkle?'], enzo: 'That was Katy Perry. I only cried a little.', street: ['Do I smell cupcakes? I always smell cupcakes.', 'I came for one smoothie. That was Tuesday.'], pic: 'KATY BROUGHT HER OWN SPARKLE', look: { fem: true, skin: '#f3cfb4', hair: 'long', hairColor: '#17141c', topColor: '#f2c14e', sleeves: 'short', bottom: 'skirt', bottomColor: '#d43f7a', shoeColor: '#f4f4f0', earrings: '#e9463c', lips: '#c4304c', smile: true } },
  { who: 'Justin Bieber', car: ['f8', '#9fd0e6', 'baby-blue Ferrari'], valet: 'Careful with it, bro. It’s my chill car.', gas: [40, 'Forty, bro. Surprise me. But forty.'], enzo: 'That was Justin Bieber. He called you bro. Frame it.', street: ['Yo, is there a drive-through for tacos here?', 'I’m not lost, bro. I’m wandering.'], pic: 'HE DID THE PEACE SIGN. OF COURSE.', look: { skin: '#eebd9a', hair: 'short', hairColor: '#8a6238', topColor: '#e9d27c', bottom: 'shorts', bottomColor: '#3f6d8c', shoeColor: '#f4f4f0', hat: ['#e8789a', '#e8789a'], h: 1.0, w: 1.06 } },
  { who: 'Adam Levine', car: ['targa', '#7d858c', 'grey Porsche'], valet: 'If my song comes on, leave it on.', gas: [65, 'Sixty-five. Do it in rhythm.'], enzo: 'That was Adam Levine. I hummed at him. He left anyway.', street: ['I’m not humming. That’s just how I breathe.', 'Great acoustics on this sidewalk.'], pic: 'HE HELD THE NOTE THE WHOLE TIME', look: { skin: '#e2a878', hair: 'quiff', hairColor: '#2b211e', beard: '#3a2c25', topColor: '#f6f4ee', sleeves: 'short', bottomColor: '#26282b', shoeColor: '#17171a', glasses: '#26211f', h: 1.05 } },
  { who: 'Scooter Braun', car: ['gwagon', '#17181b', 'black G-Wagon'], valet: 'If it rings, tell them I’m at dinner. It will ring.', gas: [80, 'Eighty. Hold on, I’m on a call. Eighty.'], enzo: 'That was Scooter Braun. He tipped from three phones.', street: ['Hold on, I’ve got a call. I’ve got nine calls.', 'I love a walk. It’s a meeting, but outside.'], pic: 'HE TOOK A CALL MID-SELFIE', look: { skin: '#e8b48c', hair: 'short', hairColor: '#4a3426', beard: '#5a4030', topColor: '#27466b', bottomColor: '#cbb791', shoeColor: '#f4f4f0', sole: '#d9d9d2', smile: true, h: 1.03 } },
  { who: 'Sydney Sweeney', car: ['cabrio', '#f28dba', 'pink Porsche'], valet: 'Careful, I know cars. I’ll hear a scratch.', gas: [55, 'Fifty-five. I’ll listen for the click.'], enzo: 'That was Sydney Sweeney. She knows more about that car than I do.', street: ['Is that smoothie fourteen dollars? I’m getting two.', 'Somebody’s got a loose belt. Two blocks up. Hear it?'], pic: 'SYDNEY FOUND YOUR GOOD SIDE', look: { fem: true, skin: '#f5d0b5', hair: 'long', hairColor: '#ecd08c', topColor: '#f7b6cf', sleeves: 'short', bottom: 'wide', bottomColor: '#f8f4ea', shoeColor: '#f4f4f0', lips: '#d2647c', smile: true } },
  { who: 'Oprah Winfrey', car: ['rolls', '#5b3f7d', 'purple Rolls-Royce'], valet: 'You get a key! That’s it. One key.', gas: [100, 'You get a hundred! The car gets a hundred!'], enzo: 'That was Oprah. You get a tip. Just you, actually.', street: ['You get a wave! And you get a wave!', 'I know this street. I could give a tour.'], pic: 'YOU GET A SELFIE! JUST THE ONE.', look: { fem: true, skin: '#8a5a40', hair: 'afro', hairColor: '#2a1d18', topColor: '#6f4aa0', bottom: 'wide', bottomColor: '#f4f1ea', shoeColor: '#c9a86c', glasses: '#3a2a22', earrings: '#f2c14e', smile: true, lips: '#a8323f', w: 1.12 } },
  { who: 'Jeff Bridges', car: ['range', '#6d6250', 'old Range Rover'], valet: 'Park it anywhere, man. It’s all one big driveway.', gas: [30, 'Thirty bucks, man. Or whatever feels right. Thirty.'], enzo: 'That was Jeff Bridges. He tipped you and thanked the car.', street: ['Beautiful evening, man. They’re all beautiful. It’s suspicious.', 'I had a rug that would look great on this sidewalk.'], pic: 'VERY GOOD SELFIE, MAN', look: { skin: '#e2a078', hair: 'flowy', hairColor: '#cfc8ba', beard: '#d9d3c6', topColor: '#8c7f66', bottomColor: '#5f6f86', shoeColor: '#7a4526', glasses: '#26211f', h: 1.05, w: 1.1 } },
  { who: 'Gwyneth Paltrow', car: ['audi', '#f4f3ef', 'white Audi'], valet: 'It runs on electricity and good intentions.', gas: [20, 'It’s electric. Twenty dollars of ambience, please.'], enzo: 'That was Gwyneth Paltrow. The tip is gluten-free.', street: ['I’m only eating light today. The actual light.', 'This air is raw. You can tell.'], pic: 'THE SELFIE WAS CRUELTY-FREE', look: { fem: true, skin: '#f3cfb4', hair: 'long', hairColor: '#e3c88e', topColor: '#f4efe4', bottomColor: '#e2d8c4', shoeColor: '#cbb791', h: 1.05, w: 0.95 } },
];

// Riding the tour trolley. price: every time you hop on
export const TOUR = {
  price: 80,
  hello: 'Welcome aboard! Sit anywhere you like! Keep your arms inside, and your opinions about the hedges to yourself!',
  again: 'You’re back! It’s a brand new tour! It is not!',
  party: ['Confetti! Yes! That’s the spirit! The neighbors love it!', 'More! Throw more! Somebody famous has to sweep that up!', 'Wooo! That’s how we do it on Coast Village Road!'],
  facts: ['Fun fact! That hedge has its own agent!', 'Everybody look left! Now right! Now act like you didn’t see anybody!', 'We are now passing a very expensive tree!'],
  bye: 'Thanks for riding! Tell your friends! Tell the famous ones!',
};
// Tanto and the paper airplane: [who, what]
export const PLANE = { made: ['tanto', 'Well, look at that. You made me an airplane.'], again: ['tanto', 'Another one? Now we’ve got ourselves an air force.'], ready: ['tanto', 'Stand back, kid. Watch this.'], gone: ['tanto', 'That’s not coming down. Ever.'], where: ['pavo', 'Tanto, where is it going?'] };

// The emptiest store on the street. James is made up, and so is his purse
export const JAMES = {
  note: 'James, 1221 Coast Village Road',
  hello: 'Welcome. This is the collection.',
  show: 'It’s a purse. It took nine years.',
  sold: 'That was the store. Thank you.',
  bye: 'No rush. It’s not going anywhere. There’s just the one.',
  short: 'It’s eighteen thousand. I can hold it for you. I’m already holding it.',
  again: ['You have the collection. I’m just enjoying the space.', 'The fall line is the same purse.', 'People ask what else I have. I have the quiet.'],
  items: [{ kind: 'james', short: 'The purse', name: 'The Purse', price: 18000 }],
};

// Parking cars at Lucky's. time: seconds before the last car. wage: for turning up. A tip is `tip` plus up to `fast` for hurrying and `straight` for lining it up, less `dent` for every scrape. Celebrities pay `star`, from and to.
// Enzo and the guests are made up. Each guest turns up in one of their own cars: [type in cars.js, color, what it's called]
export const VALET = {
  time: 120, wage: 2500, tip: 5000, fast: 3000, straight: 2000, dent: 1000, least: 500, star: [40000, 100000],
  hello: 'You can drive, yeah? Great. That’s the whole interview.',
  again: 'Back for more? Good. Nobody else showed up.',
  rules: 'Park it in the orange space. Bring me the keys. Don’t find out how fast it goes.',
  clean: ['Not a scratch. Who are you?', 'Beautiful. I almost cried.', 'Perfect. Now act like it was hard.'],
  dented: ['That was there before. We agree it was there before.', 'I didn’t see that. The owner is going to see that.'],
  slow: 'There you are. I was about to file a report.',
  good: 'That’s the shift. You’re a natural. Don’t let it go to your head.',
  rough: 'That’s the shift. I’m told the insurance is very good.',
  quit: 'Leaving early? Fine. The cars will remember.',
  dents: ['THAT’LL BUFF OUT', 'IT’S A LEASE. PROBABLY.', 'NOBODY SAW THAT', 'MONTECITO KISS'],
  guests: [
    { who: 'Mitzi', cars: [['rolls', '#e9e2d0', 'Rolls-Royce'], ['audi', '#7a1f2b', 'burgundy sedan']], lines: ['Don’t adjust the seat. It knows me.', 'If it smells like gardenias, that’s me.'], look: { fem: true, skin: '#f0c9ab', hair: 'bob', hairColor: '#e6e2da', topColor: '#d43f7a', bottom: 'wide', bottomColor: '#fbf6ea', shoeColor: '#c9a86c', earrings: '#f2c14e', glasses: '#26211f', lips: '#c4304c', h: 0.95 } },
    { who: 'Trent', cars: [['cybertruck', '#c3c9cd', 'Cybertruck'], ['lambo', '#e8862a', 'Lamborghini']], lines: ['It drives itself. Mostly into things.', 'If it talks to you, don’t answer. It learns.'], look: { skin: '#e8b48c', hair: 'short', hairColor: '#6b4a30', topColor: '#7f8a95', under: '#20242c', vest: '#2b3542', bottomColor: '#3a3f4a', shoeColor: '#f4f4f0', sole: '#d9d9d2', h: 1.02 } },
    { who: 'Dr. Lowell', cars: [['f8', '#d3202a', 'Ferrari'], ['maserati', '#27466b', 'Maserati']], lines: ['I do noses all day. I’ll notice a scratch.', 'Zero to sixty in three seconds. The speed limit is twenty-five.'], look: { skin: '#c98f66', hair: 'swoop', hairColor: '#2a211d', topColor: '#fbf8f0', bottomColor: '#cbb791', belt: '#7a4526', shoeColor: '#7a4526', smile: true, h: 1.05 } },
    { who: 'Bev', cars: [['gwagon', '#f1efe9', 'G-Wagon'], ['range', '#3f5a4a', 'Range Rover']], lines: ['The goldfish crackers come with the seats.', 'There’s a surfboard, a cello and a trampoline in there. Good luck.'], look: { fem: true, skin: '#e8b48c', hair: 'long', hairColor: '#c99a56', topColor: '#8fa878', bottomColor: '#20242c', shoeColor: '#f4f4f0', sole: '#d9d9d2', glasses: '#26211f', h: 1.0 } },
  ],
};

// The realtor next to Honor Market. Jason sells the homes, always. Paige and Warren are made up, and so is every price.
export const OFFICE = {
  name: 'Sotheby’s',
  hello: 'Heyyy, welcome to Sotheby’s! Flip-flops are fine. Look at me.',
  save: 'Ten percent down and she’s yours. No rush, my friend. There’s always another wave.',
  sold: 'Yeeew! You’re a local now! First rule: complain about the parking.',
  bye: 'Door’s always open. I like the breeze.',
  desk: [
    ['Warren', 'It’s not small. It’s intimate.'], ['Paige', 'I do the paperwork. He does the vibes.'], ['Warren', 'No, the ocean view is implied.'],
    ['Jason', 'I drew the waves on that map myself.'], ['Warren', 'Yes, that’s the price. No, that’s not the phone number.'], ['Paige', 'There are shoes in his desk. They’ve never been worn.'],
  ],
};

// The homes you can buy. You pay `down`, ten percent, and the bank does the rest.
export const HOMES = [
  { id: 'studio', short: 'Studio', name: 'The Studio over Tre Lune', address: '1151 Coast Village Road', price: 895000, down: 89500, note: 'One room, three arched windows, a balcony for one', line: 'The studio over Tre Lune. You’ll never cook again. You’ll smell it, but you won’t cook.' },
  { id: 'flat', short: 'Apartment', name: 'The Village Apartment', address: '1220 Coast Village Road', price: 1450000, down: 145000, note: 'Up the twin stairs. Big glass, marble island, wall for a surfboard', line: 'The village apartment. That whole wall is for your surfboard. I call that the primary suite.' },
  { id: 'townhouse', short: 'Townhouse', name: 'The Townhouse', address: '1284 Coast Village Circle', price: 2950000, down: 295000, note: 'Fireplace, beams, a courtyard with its own fountain', line: 'The townhouse at 1284. Great bones. I used to build houses, so I knocked on every wall.' },
];

// Who can land in Montecito. A new trip starts as one of them at random, or as whoever you pick under Esc > Select character.
// loop: takes the long way round the planet. miles: how far, by their own count. place: how the globe names it, if not by country. bio: one line for the pick screen.
export const TRAVELERS = [
  { country: 'KENYA', city: 'Nairobi', code: 'NBO', lon: 36.8, lat: -1.3, hello: 'Sasa', names: { m: 'Kevin Otieno', f: 'Wanjiku Kamau' }, bio: { m: 'Learned to cross the road in Nairobi. Fears nothing.', f: 'Nine cousins, one suitcase, no patience.' }, flag: ['#1a1a1a', '#b3282d', '#2f7a43'] },
  { country: 'KOREA', city: 'Seoul', code: 'ICN', lon: 127, lat: 37.5, hello: 'Annyeong', names: { m: 'Min-jun Kim', f: 'Ji-woo Park' }, bio: { m: 'Has never been late. Has never relaxed.', f: 'Packed four sunscreens and a backup.' }, flag: ['#f5f5f2', '#c8343c', '#2a4d8f'] },
  { country: 'INDIA', city: 'Mumbai', code: 'BOM', lon: 72.9, lat: 19.1, hello: 'Namaste', names: { m: 'Arjun Sharma', f: 'Priya Patel' }, bio: { m: 'Would bargain with a parking meter.', f: 'Rates every cup of tea out of ten.' }, flag: ['#f0913a', '#faf6ea', '#2f8a4a'] },
  { country: 'LA', place: 'Los Angeles', city: 'Los Angeles', code: 'LAX', lon: -118.4, lat: 33.9, loop: true, miles: '25,000', hello: 'Heyyy', names: { m: 'Chad Remington', f: 'Crystal Monroe' }, bio: { m: 'The chin arrives first. Chad is right behind it.', f: 'Named after the crystals. Charged by the moon.' }, flag: ['#2f8a4a', '#f2c14e', '#c8343c'] },
];
// Blake flies in from Los Angeles too, with his own look, lines and voice. There's only one of him.
TRAVELERS.push({ ...TRAVELERS.find((T) => T.country === 'LA'), id: 'BLAKE', hello: 'Yo', names: { m: 'Blake' }, bio: { m: 'Packed light. It’s all in the pants.' } });
export const idOf = (T) => T.id || T.country;

// Pumping gas at the Point Market. time: seconds before the last car. wage: for turning up. A tip is `tip` plus up to `exact` for stopping on the number and `fast` for hurrying, less `spill`. Celebrities pay `star`, from and to.
// Gus and the customers are made up. asks: [how many dollars, how they say it]
export const PUMPS = {
  time: 120, wage: 1500, tip: 1500, exact: 2000, fast: 1000, spill: 500, least: 300, star: [20000, 60000],
  hello: 'You ever pump gas? No? Nobody here has. You’re hired.',
  again: 'Back for more fumes? Good. Grab a nozzle.',
  rules: 'They say a number. You stop on the number. That’s the whole job.',
  dot: ['On the dot. I’ve only seen that twice.', 'Right on the nose. Show-off.'],
  fine: ['Close enough. They round up out here.', 'Good. They won’t notice. They never look.'],
  over: ['That’s a lot of gas on a very nice shoe.', 'We’ll call that a courtesy splash.'],
  short: 'They asked for more than that. I didn’t see anything.',
  famous: ['I know that face. I’ve sold that face gum.', 'Was that who I think it was? Don’t tell me.'],
  good: 'That’s the shift. You smell like money. Mostly gasoline.',
  quit: 'Heading out? The pumps will miss you.',
  guests: [
    { who: 'Mitzi', car: ['rolls', '#e9e2d0', 'Rolls-Royce'], asks: [[60, 'Sixty dollars of the pink kind, darling.'], [45, 'Forty-five. I’m only driving to the mailbox.']] },
    { who: 'Trent', car: ['lambo', '#e8862a', 'Lamborghini'], asks: [[85, 'Eighty-five. And don’t breathe on the paint.'], [35, 'Thirty-five. That gets me to the gym. Almost.']] },
    { who: 'Dr. Lowell', car: ['f8', '#d3202a', 'Ferrari'], asks: [[75, 'Seventy-five. Steady hands, please. I’d know.'], [90, 'Ninety. It gets four miles to the gallon. Downhill.']] },
    { who: 'Bev', car: ['gwagon', '#f1efe9', 'G-Wagon'], asks: [[100, 'A hundred. Take your time. It’s quiet out here.'], [55, 'Fifty-five. If a juice box falls out, keep it.']] },
  ],
};
for (const q of PUMPS.guests) q.look = VALET.guests.find((o) => o.who === q.who).look;

// The UPS Store above Local. Everybody drops their boxes with you: print the postage, stamp it on, into the bin. big: what the rich ones leave when they feel like it. items: what's in it, where it's going, the line, and how it's wrapped
export const SHIPPING = {
  time: 120, wage: 1500, tip: 2000, level: 1500, fast: 1000, least: 1000, big: [30000, 60000],
  welcome: 'Welcome to The UPS Store. If it fits in a box, it’s our problem.',
  hello: 'You want to work? Great. I’ve been alone with the bubble wrap since noon.',
  again: 'There you are. The boxes have been asking about you.',
  rules: 'Print the postage. Stamp it on the box. Into the bin. Never ask what’s in it.',
  straight: ['Dead straight. I might frame that one.', 'Look at that stamp. That’s a career.'],
  fine: ['Good enough. It’s going to Ohio.', 'It’ll get there. They usually do.'],
  crooked: ['That stamp’s been drinking.', 'Crooked. The mailman’s going to talk.'],
  rich: ['Was that a tip or a down payment?', 'Don’t count it here. Smile and wave.'],
  good: 'That’s the last truck. You’re a natural. It’s a little scary.',
  quit: 'Leaving already? I’ll be here. With the tape.',
  guests: [
    { who: 'Mitzi', rich: true, items: [['One scone', 'Paris', 'One scone. Overnight. To Paris.', 'small'], ['Hats', 'Palm Beach', 'Eleven hats, darling. Keep them upright.', 'hat']] },
    { who: 'Trent', rich: true, items: [['Kettlebell', 'Aspen', 'It’s a kettlebell. Lift with your knees, bro.', 'small'], ['Protein powder', 'Austin', 'Protein powder. For my other house.', 'plain']] },
    { who: 'Dr. Lowell', rich: true, items: [['Putter', 'Scotland', 'My putter. It’s seeing a specialist.', 'long'], ['Plastic nose', 'Beverly Hills', 'It’s a nose. Plastic. Mostly.', 'small']] },
    { who: 'Bev', rich: true, items: [['Blender', 'Returns', 'I’m returning this blender. It knows what it did.', 'plain'], ['Slime', 'Far away', 'It’s slime. The kids made it. Send it far away.', 'slime']] },
    { who: 'Howard', items: [['Lamp', 'Returns', 'I’m returning this lamp. And I’ll be back with the other lamp.', 'plain'], ['Sweater', 'Cleveland', 'It’s a sweater for my brother. He’ll send it back.', 'plain']] },
    { who: 'Juniper', items: [['Candles', 'Brooklyn', 'Forty candles. They smell like a nicer Tuesday.', 'plain'], ['More candles', 'Portland', 'More candles. I can’t stop. Please don’t tell anyone.', 'small']] },
    { who: 'Nadine', items: [['Lemons', 'Fresno', 'Lemons for my sister. She has lemons.', 'plain'], ['Birdhouse', 'Vermont', 'It’s a birdhouse. There may be a bird in it.', 'bird']] },
  ],
};
{
  const L = { Howard: { skin: '#e8b48c', hair: 'bald', hairColor: '#d8d3ca', topColor: '#7a8f6a', under: '#f4f1ea', bottomColor: '#b9a27a', belt: '#5a3a28', shoeColor: '#f4f4f0', sole: '#d9d9d2', belly: 0.05, h: 0.98 }, Juniper: { fem: true, skin: '#d9a077', hair: 'braid', hairColor: '#8a4a2c', topColor: '#d9a441', sleeves: 'short', bottom: 'wide', bottomColor: '#6f7f5a', shoeColor: '#a5683f', earrings: '#d9b45a', smile: true, h: 0.98 }, Nadine: { fem: true, skin: '#8a5a40', hair: 'bun', hairColor: '#cfc8bd', topColor: '#3f7f8c', bottom: 'skirt', bottomColor: '#f0e6cf', shoeColor: '#7a4526', earrings: '#f2c14e', smile: true, h: 0.94 } };
  for (const q of SHIPPING.guests) q.look = L[q.who] || VALET.guests.find((o) => o.who === q.who).look;
}

// Ca' Dario's tables out front. Marco has worked every one of them since before the hedges
export const CADARIO = {
  waiter: 'Marco', dish: 'Spaghetti & meatballs', price: 42,
  hello: 'Buonasera! Best table on the road. What can I bring you?',
  asks: ['Spaghetti and meatballs', 'What’s good here?', 'Just a small salad'],
  order: ['Of course. Nobody comes here for the salad.', 'The spaghetti and meatballs. I have worked here thirty years. I never learned the rest of the menu.', 'A small salad. Very good. I will bring you the spaghetti and meatballs.'],
  serve: 'Ecco! Mind the meatballs, they have a mind of their own. Parmigiano? Say when.',
  early: 'That is it? My grandmother is watching, you know.', right: 'Perfetto. A person of culture.', late: 'This is no longer pasta. This is a cheese.',
  roll: 'Leave it, leave it! The seagulls had a reservation.',
  all: 'All of it! I must call my mother. She will be so proud.', box: 'A little box for the fridge. Tomorrow, it is even better.',
  bill: 'Forty-two dollars. The sunset is included.',
};

// The records at home. Each one plays from the artist's own YouTube upload, in a small player on screen while it spins. label, sleeve: the colors on the shelf
export const RECORDS = [
  { id: 'YlUKcNNmywk', song: 'Californication', by: 'Red Hot Chili Peppers', label: '#e8622e', sleeve: ['#2f7fa8', '#f0792f'] },
  { id: '8DyziWtkfBw', song: 'Can’t Stop', by: 'Red Hot Chili Peppers', label: '#c8322a', sleeve: ['#f4ead8', '#c8322a'] },
  { id: 'ApXoWvfEYVU', song: 'Sunflower', by: 'Post Malone & Swae Lee', label: '#f2c33d', sleeve: ['#f2c33d', '#3a2a1a'] },
  { id: 'N8NcQzMQN_U', song: 'Feliz Navidad', by: 'José Feliciano', label: '#2f7a43', sleeve: ['#2f7a43', '#d8322f'] },
  { id: 'XqZsoesa55w', song: 'Baby Shark', by: 'Pinkfong', label: '#f28ab0', sleeve: ['#3fa8c8', '#f2d03d'] },
];
