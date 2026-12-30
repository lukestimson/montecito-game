# Coast Village — implementation plan

A minimal, cartoonish low-poly walk down Coast Village Road, Montecito. Saturday, 5pm. Desktop and mobile browser.

## Decisions

| Topic | Decision | Source |
|---|---|---|
| Camera | Third-person 3D, with a first-person toggle (V key / eye button) | You |
| Names | Real names throughout | You |
| Vault | Accurate, 1284 Coast Village Circle shown | You |
| First run | Fewer tasks, polished. All others kept for iteration 2, in detail below | You |
| Style | Angular, faceted 3D. Big heads and eyes, tapered limbs, exaggerated signs and cars | Your reference image |
| Intro | Animated in-engine, about 13 s, cut to the beat of a score written for each origin. Starts with a tap, because browsers block sound until then | You |
| Sound | Quiet and comical. Every character has their own recorded voice; the device's built-in voices are gone | You |
| Character | Random for every new trip: Kenya / Korea / India / Los Angeles, man or woman, with a typical name. Or pick one: Esc (or the menu button), Select character | You |
| Leaving the page | The trip is saved in the browser (task, spot, cap, bag, jeans) and picks up where you left off. Only "Start over" clears it | You |
| Text boxes | Slightly see-through. Tap one to put it away; the task card folds down to its checkbox | You |
| Getting hit | Vehicles and strollers flatten you completely, like paper, then you pop back up. It costs a heart and a $1,000 medical bill, or whatever you have if that's less | You |
| Dogs | Walking into one flattens the dog. You kneel and say sorry, and pay a $1,000 vet bill | You |
| Copper | Brenda walks him near the player all game. Walk up and press "Pet Copper" (E, or tap). He is the one dog that can't be flattened | You |
| Riding | Land on a moving car or stroller and you ride it instead of getting flattened | You |
| Skip | Every task has a skip button (X key) that crosses it off and moves on. A stop with more than one part goes all at once: Lucky’s and the drink, finding a home and saving for it | You |
| Skipping scenes | The travel montage, the taxi ride and the road crew each have a skip button in the corner (X or Enter works on the last two). Skipping the taxi puts you on the sidewalk by Lucky’s, with the cab driving off | You |
| Jump | Space, or the orange button on phones. High enough to clear strollers and land on car roofs. You can climb anything with open air above it: planters, umbrellas, walls, archways, roofs. Push towards a ledge or a roof edge just out of reach and you pull yourself up | You |
| Road crew | Skip leaves the whole scene. They dig, wait a minute, put every slab back where it was and drive off, and the road is open for good | You |
| Celebrities | Nine of them take turns walking the street, and you can stop them for a selfie. They also turn up at the valet stand with their own cars. Every voice is made up; nobody is imitated | You |
| T-bone's scooter | When he stops to say hi you can kick him off and ride it. Leave it far enough behind and he finds it | You |
| Charlie's motorcycle | He tears up and down cutting through traffic, and every so often stops to say hello and offers you a test drive. You've got a minute to bring it back, then he comes after you on foot. Scratches cost you. Leave it lying around and he fetches it | You |
| Your own cars and bikes | Buy any detailed car at Coast Village Motors or an electric bike at Mad Dogs & Englishmen. They wait outside your newest home, or outside the shop if you have no home yet. After that each one stays exactly where you leave it. At your front door you can have one you left somewhere brought home. Dents cost you $450 | You |
| Regulars | One at a time. Nicholas and Blake are outside Lucky’s to meet every new arrival. Tino, Julie, Nicolie, and Tanto and Pavo about every four to five minutes of play; the others take the turns in between, longest unseen first | You |
| People | Nobody walks through anybody. Walk into someone and they stop, look at you and step around | You |
| Dinner | A coin toss each trip between the Honor Bar and Los Arroyos. The other one stays open to walk in and order | You |
| Honor Market | Doors always open, before and after the task | You |
| TV | Screen-mirrored phones get a smaller interface that keeps clear of faces | You |
| Vault pop-up | The Vault is a pop-up shop modeled on the real stand, selling the three real caps at real prices | You |
| Shop link | Small product card with the real link, a Shop all link and 20% off. Both links apply the code in `SHOP.code` in `src/config.js` (VAULT20, once per customer, ends January 31, 2027). With no code set, the card says "Code coming soon" and the links go to full-price pages | You |
| Hosting | Public GitHub repo `montecito-game`, played from a GitHub Pages link | You |

## Tech

- Three.js + Vite. No 3D model files: the world is generated in code, so it loads fast on phones. The one image is the campaign photo in the Vault (95 KB).
- Sound is small mp3 files made by our own scripts. A player only downloads their own traveler's intro, and each spoken line when it's needed.
- Road, building footprints and shop positions come from OpenStreetMap, in real metres (`src/data/street.json`).
- Static world merged into a few meshes; each character is one skinned mesh (one draw call).

| File | Job |
|---|---|
| `src/main.js` | Boot, game loop, camera, state |
| `src/geo.js` | Faceted geometry helpers |
| `src/street.js` | Road, buildings, trees, signs, collisions |
| `src/landmarks.js` | Lucky's, Honor Bar and Los Arroyos exteriors, modeled from photos and Street View |
| `src/honorbar.js` | Honor Bar interior |
| `src/luckysbar.js` | Lucky's Montecito interior: bar room and fireplace dining room, from photos of this location |
| `src/market.js` | Honor Market interior |
| `src/arroyosbar.js` | Los Arroyos interior, Diego and the tacos |
| `src/local.js` | Local at 1187: the brown plaza, sunken patio, stairs, host stand, from Street View and the restaurant's photos |
| `src/roundabout.js` | Olive Mill roundabout, freeway bridges, Montecito Inn |
| `src/plaza.js` | Alley, motor court, garage, Baja Vault door, 1284 entry patio and fountain |
| `src/storefronts.js` | Tre Lune, Homer, Montesano Market & Deli, Portico Gallery and neighbors, from Street View and photos |
| `src/signs.js` | Corner street signs and the wooden Coast Village Road median sign |
| `src/roadwork.js` | Freeway construction crew |
| `src/climb.js` | What you can land on, bump your head on and climb, read from the same shapes that get drawn |
| `src/stars.js` | Celebrities on the street, and the selfie |
| `src/tbone.js`, `src/scooter.js` | T-bone, and taking his scooter |
| `src/charlie.js`, `src/cbr.js`, `src/pullover.js` | Charlie: weaving through traffic, the test drive and the chase; his motorcycle and leathers; how riders pull over (T-bone uses it too) |
| `src/kid.js` | Hudson and the dropped ice cream |
| `src/copper.js` | Copper, Brenda, and petting him |
| `src/tanto.js` | Tanto and Pavo |
| `src/people.js` | Character builder and animation |
| `src/cars.js` | Vehicles |
| `src/npcs.js` | Walkers, obstacles, cameos, traffic |
| `src/visits.js` | Which regulars come by and when: everybody within about five minutes of each sitting, two or three on their way at a time |
| `src/mayor.js` | Mayor Randy, his rosette, the key to the city and the handshake |
| `src/vault.js` | Baja Vault pop-up shop |
| `src/caps.js` | The three real caps in detail, from the product photos |
| `src/img/campaign.jpg` | Campaign photo for the easel, cropped to 608 × 760 |
| `src/data/baja.json` | Traced outlines of the logos, box print and throw pattern |
| `src/interiors.js` | Drinks, sandwich |
| `src/carpark.js` | Driveways, trees and the parking lot between Cos Bar and Portico Gallery |
| `src/cadario.js` | Ca' Dario's patio, Marco, and the spaghetti dinner |
| `src/larder.js` | Food you can carry: to-go bags, groceries, and how each sits in a fridge |
| `src/homelife.js` | Fridge, record player and dresser, in all three homes |
| `src/cosy.js` | Couch, light switch, apple bowl and going to bed. `src/seat.js` is sitting down anywhere |
| `src/fry.js` | Frying an egg, and what happens if you leave it on the table |
| `src/eat.js` | Eating, seen from behind your own hands (`src/viewhands.js`) |
| `src/mirror.js` | Mirrors that work |
| `src/icons.js` | Extra pictures for the action buttons |
| `src/inventory.js` | Your things: press I or the shirt button. Also the closet screen at home |
| `src/things.js` | The list of everything you own, and putting it on, carrying it or storing it |
| `src/snaps.js` | Selfies, and the corkboard at home they're pinned to |
| `tools/play-check.js` | Helpers for trying the game from the browser console |
| `src/closet.js` | What's in the dresser: everything bought, plus two outfits that come with the house |
| `src/bino.js` | Jason's binoculars: the pair, and what you see through them |
| `src/james.js`, `src/purse.js` | James' store: one room, one man, one $18,000 purse |
| `src/tour.js` | Riding the trolley: $80, any open seat, confetti, and the turntable at each end of the street |
| `src/plane.js` | Tanto's paper airplane: real folds, the throw, and a flight that never lands |
| `tools/shop-check.js`, `tools/tour-check.js`, `tools/plane-check.js` | Quick helpers for testing stores, the trolley and the airplane in the browser |
| `src/deck.js` | The small YouTube player for records. Loads nothing until a record is put on; must stay visible and at least 200 px a side |
| `src/voices.js` | Plays each character's recorded line (`public/voices`) from where they stand |
| `src/linekey.js` | Names a line's recording from who says it and what they say |
| `src/soundscape.js` | Passing cars, surf, birds, bar music, room murmur, footsteps by surface |
| `src/audio.js` | Sound engine: volume groups, distance and left/right, loops, the intro's music clock |
| `tools/sound/` | Scripts that compose the three intro scores and every effect (`public/snd`) |
| `tools/voices/` | Cast descriptions and the recorder |
| `tools/autoplay.html` | Test page: with the dev server running, open it and run `go({ v: 1, country: 'KENYA', fem: false, step: 'enter', p: [2, 8, 0], via: null })` in the console to play every task to the end |
| `src/homesick.js` | Comments comparing Montecito with home |
| `src/intro.js` | Travel montage: the beat map, camera moves and light |
| `src/menu.js`, `src/picker.js` | The Esc menu, which stops everything while it's open, and the Select character wall: nine travelers in tiled niches |
| `tools/looks.html` | Test page for looking a traveler over from every side |
| `src/map.js`, `src/mapart.js` | The live paper map: the scrap in the corner, unfolding it in your hands, who is where; and the drawing itself (streets, logos, name ribbons) |
| `src/home.js`, `src/gate.js`, `src/shots.js`, `src/cabin.js`, `src/earth.js` | Its scenes: home city, ticket handover, jet bridge and passport desk, window seat, Earth from space |
| `src/airliner.js`, `src/hand.js`, `src/data/world.js` | The plane and its close-up wing, five-finger hands, hand-drawn coastlines and mountains |
| `tools/contact.js` | Contact sheet of the intro at any beats, for checking by eye |
| `src/coast.js`, `src/data/coast.json`, `tools/coast.py` | The coast: hills, shoreline, streets, the 101, railway, houses and plants, drawn in patches around you |
| `src/routes.js` | Finding a way along the real streets, and moving smoothly along it |
| `src/cruise.js` | Cars and cyclists out on the coast, and all the traffic on the 101 |
| `src/beach.js`, `src/far.js` | Volleyball, umbrellas, lifeguard towers and lagoon birds; mountains, islands and the harbor in the distance |
| `src/train.js` | The Surfliner, the crossings, their bells and gates, and what happens if you're in the way |
| `src/wheels.js` | Every car for sale with its price, and everything you own: driving, parking, and where it waits outside your home |
| `src/wheelman.js` | Opens up the car you're in: see-through glass, a cabin, wells for the front wheels to turn in, and you in the driver's seat with your hands on a wheel that turns |
| `src/dealer.js`, `src/lookover.js` | Coast Village Motors and Sterling; the close look before you buy |
| `src/maddogs.js`, `src/bikeshop.js`, `src/ebike.js` | Mad Dogs & Englishmen at 1080: the storefront from a 2021 photo, the shop inside with Nigel and Winston the bulldog, and the five electric bikes |
| `src/mapcoast.js` | The second sheet of the paper map, for when you leave town |
| `tools/coast-check.js`, `tools/ebike-check.js`, `tools/wheels-check.js` | Quick helpers for testing the coast, the bikes and buying things in the browser |
| `tools/seat-check.js` | Pictures of you at the wheel of every car, from any side |
| `src/tasks.js` | Task sequence |
| `src/ui.js`, `src/input.js` | HUD, controls |
| `src/save.js` | Saved trip: picks up where you left off |
| `src/count.js` | Tells the counter somebody's playing, on the live site only |
| `src/others.js` | Everybody else who's playing: drawing them, name tags, saying hi, running each other over and the money bags |
| `server/` | The counter (`count`), the room where players meet (`room`), the public address of both (`front`), the private player page (`players`) and the database layout, all on Cloudflare |
| `tools/play-crowd.js` | A crowd of pretend players for trying out the room |

## Iteration 1 (this build)

1. Tap to begin, then the montage on the beat (home, handing your paper ticket to the gate agent, the jet bridge, a day passing in four beats from the window seat, the Earth with its Moon and Sun, passport stamp) → yellow taxi around the Olive Mill roundabout and up the road → first person as you step out → the bars fade and you're playing.
2. **Enter Lucky's** through the valet line-up: green Jaguar, G wagon, red Ferrari and friends.
3. **Order a drink**: auto-sit at the bar, smiling bartender, margarita / martini / piña colada, shaker, cut to leaving.
4. **Help the kid**: pick up his dropped ice cream, pat him on the head, he smiles and runs off.
5. **Dinner**, one of two. Honor Bar: Luke is behind the bar until Andrew walks in. Los Arroyos: order Diego's Tacos on the patio side; extra spicy makes you breathe fire.
6. **Honor Market**: buy a porcelain poodle, a beige book or a mini Porsche.
7. **Baja Vault**: down the alley, across the motor court, side gate, door. Inside is the Baja Montecito pop-up: fringed umbrella, round table with the Surf & Saddle throw, white table, the real campaign photo on an easel, a wall of stacked boxes, two Moroccan straw globe lights that throw woven shadows, and the denim girl selling caps. Pick up the Wool Montecito, Dual Tone Surfing Cowboy or Jeff Shelton cap, look it over, take it or put it back. The one you take is worn for the rest of the game.
8. **See what's blocking the road**: a crew is digging it up for a new freeway while locals complain. Then free roam.
9. Off-task: pulsing deep-orange edges, glow at the objective, arrow in the same color. Completed tasks get a pen stroke.
10. Obstacles: dog-walking mom, stroller families, G wagons and Maseratis that drift onto the sidewalk, silver Cybertrucks with a Halloween skeleton in the bed. Each gets a pop-up warning.
11. Regulars: Tanto and Pavo, Brenda and Copper, Wayne and Sharol in ski gear, Andreas and Roscoe, T-bone, Charlie on his motorcycle, Tino, Janet and Brad, Julie with cookies, Vadim, Ryan and Angela, Nicolie, Nicholas and Blake, Jason and Jennifer (orange hard hat, blonde bob, and a petition to reform the Montecito County permitting laws that you can sign, as often as you like), Harrison (always jumping, always flexing; every few minutes somebody walking by says they've seen him), Sunny Rose (a very serious ballerina: walks, spins, leaps, curtsies, walks on), Mayor Randy (Randy Rowse: enormous, white mustache, key to the city, and a handshake that lifts you off the sidewalk), a dog in a Montecito cap, the celebrity-homes trolley. Also Gene Montesano's roll-up with jeans, Terry Pillow, Rob Lowe + security, Ellen and Portia, seagulls.
12. Local, exterior only: walk past the host stand and down the stairs to the patio. The dining room is behind glass.
13. Places to wander into: Homer (1129) and the 1284 entry patio with its tiled fountain.
14. Occasional thoughts and comments about Montecito versus Nairobi, Seoul or Mumbai, including place-specific ones.
15. Mute, first-person and start-over buttons, top right.
16. Sound: one score per traveler (Nairobi: benga guitar and nyatiti lyre. Seoul: gayageum, janggu drum and a modern beat. Mumbai: sitar, bansuri and tabla), scene effects, recorded voices for every line, footsteps by surface, passing traffic, the road crew, bar jazz and murmur, Vault guitar.

## Iteration 2 (every remaining task, in walking order from Lucky's)

Task positions follow the real street, east to west. Each run picks a random set but always keeps this order.

| # | Task | Where | Detail |
|---|---|---|---|
| 1 | Save the old man who has fallen | Outside Los Arroyos, 1280 | Hold to help him up. He dusts off his blazer and tips you with a Werther's. Montecito Fire rolls up a beat too late, very handsome. |
| 2 | Pick up bread at Jeannine's | Basket outside, 1253 | Grab a loaf from the basket; you carry it visibly. |
| 3 | Feed the man in the big M&M shirt | On the sidewalk past Jeannine's | Hand over the bread. He eats, thanks you, says "Mashallah," gets up and walks off with dignity. |
| 4 | Montecito Collective | 1250 | Say hi to one of three tiny poodles (tap to pet), then the poodle pees on the hats. Clerk gasps, you back out slowly. |
| 5 | Pet the massive golden retriever | Between 1250 and 1212 | Dog is car-sized. Hold to pet, tail knocks over a café table. Friendly owner chats too long. |
| 6 | Kayak the flood | Random dip in the road | "Hey, come on and join me." → Join → paddle circles mid-road until he lets you out. |
| 7 | Pressed juice at Montesano Market | 1150 | Choose a juice, the total climbs to $27, tip screen starts at 30%. |
| 8 | Terry Pillow's leather goods | Homer, 1129 (the shop is already walk-in) | Smell the bridle leather, choose a belt or a dog leash. |

**More obstacles:** drunk golf cart with heckling passengers; ladies' power-walk group; paparazzi chasing the wrong person; valet sprinting with keys; leaf blower fog; e-bike kids; lost Tesla on Autopilot.

**Your call on #4:** your note reads as the *player* peeing on the hats. I've written it as the poodle, which keeps the joke. Say the word to switch.

**Polish list:** real clips as optional intro shots, Montecito Fire truck cameo, night falling as you walk west, final photo-card ending with your hat and stats.

## Phase 3: money, homes, jobs

The goal: a game you keep coming back to. You land with a few hundred dollars, make money, spend it, lose some of it under a G wagon, and end up owning a piece of Coast Village Road.

| Part | What it adds | Status |
|---|---|---|
| 3A. Money and homes | Wallet, cash on the ground, shops that charge you, hearts and hospital bills, the real estate office, three homes to buy and go home to | Done, 25 December 2026 |
| 3B. Jobs | Car valet at Lucky's, the pumps at the Point Market and the counter at The UPS Store (done), bartender at the Honor Bar, retail at Faherty (both to come) | In progress |
| 3C. Upgrade your fit | A closet at home. More clothes to buy, change outfits, people react to what you wear | After 3B |
| 3D. Buy a car | Fifteen cars to buy and drive, parked outside your home. See 4E | Done |
| 3E. Living here | Bills, rent from a second home, furniture, things only homeowners can do | Later |

### 3A. Money and homes

- **Start:** $300 in your wallet, always on screen. Saved with the trip.
- **Cash on the ground:** a banded stack drops on the sidewalk near you every 25 to 45 seconds. Most are $10,000 to $14,000. About one in seven is a $20,000 duffel bag. Never more than three waiting at once.
- **Prices are real:** Lucky's, the Honor Bar, Los Arroyos, Honor Market, the Vault, Homer and Faherty all take the money out of your wallet. Can't afford it? They say so. A story task never gets stuck: if you're broke, it's on the house.
- **Getting flattened costs you:** cash flies out of your pockets (10%, up to $5,000). You have three hearts. Lose all three and you wake up at Cottage Urgent Care with a bill for a quarter of your cash. Hearts come back slowly, or all at once when you sleep at home. The homes you own stay yours.
- **Buy a home:** a task right after the Vault and the road crew. Sotheby's is next to Honor Market, and Jason is always there. Three scale models on the table, each with a price. You pay the down payment and the bank does the rest, so it takes a few minutes of play for the studio and a good long while for the townhouse. The studio's street door sits under a striped "The Studio" awning; a Tre Lune table is parked in front of it until it's yours, then it's gone and there's a doormat.

| Home | Where | Price (made up) | Down payment |
|---|---|---|---|
| Studio over Tre Lune | 1151 Coast Village Road | $895,000 | $89,500 |
| Village apartment | 1220 Coast Village Road | $1,450,000 | $145,000 |
| Townhouse | 1284 Coast Village Circle, by the Baja Vault | $2,950,000 | $295,000 |

- **Order of the story now:** Lucky's, a drink, the ice cream kid, dinner, Honor Market, Baja Vault, the road crew, **pick a home**, Faherty, **save up and buy it**, **go home**, free roam. You can buy the other two later.
- **Going home:** each one has its own rooms and windows that look out on the live street. Sleep to get your hearts back.

### 3B. Jobs

Walk up and ask. A shift is about two minutes, pays by how well you do, and you can work as many as you like.

| Job | Where | How it plays | Pay |
|---|---|---|---|
| Car valet | Lucky's | Drive a guest's car round to a marked space without scratching it, run back with the keys | Usually $5,000 to $10,000 a car. Celebrities pay $40,000 to $100,000. Every hit costs $1,000, or a tenth of a celebrity's tip |
| Gas station | Point Market, with Gus | Cars pull in and ask for a dollar amount. Stop the pump on the number. Go over and it spills | $300 to $4,500 a car. Celebrities leave $20,000 to $60,000 |
| Shipping counter | The UPS Store above Local, with Lorraine | People drop off boxes. Print the postage, stamp it on straight, drop it in the bin | $2,000 to $4,500 a box. The rich ones sometimes leave $30,000 to $60,000 |
| Bartender | Honor Bar, next to Luke | Read the ticket, pick the right glass, bottles and garnish, then shake on the beat | $3,000 to $12,000 with tips |
| Retail | Faherty, with Kai | Customers describe what they want. Find it on the rails before they lose patience | $3,000 to $10,000 plus commission |

Valet came first, because driving a car is also what 3D needs. **It's built:** talk to Enzo at the valet stand. The driving lives in `src/drive.js`, so a car of your own can use it later. You can drive anywhere on the map: the curbs are real (`src/curb.js`), each wheel finds its own height, and first person sits you behind the wheel (`src/cockpit.js`). Running somebody over flattens them and sends you the bill (`src/smush.js`); children, and anybody pushing one, hop over the car instead. `tools/drive-check.js` puts you in any car for a look. The pumps (`src/pumps.js`) and the UPS counter (`src/ups.js`) share their clock, card and pay in `src/shift.js`; every price and line is in `src/config.js`.

### 3C and 3D

- **Fit:** jackets, hats, shoes, sunglasses at the shops already on the street. A closet in every home to change. A "fit score" that gets you better tips and better comments.
- **Cars:** done, see Phase 4. Still to come: getting yours valeted at Lucky's.

## Phase 4: the coast

The map grows west and south from Coast Village Road: under the 101, past the Bird Refuge, along Cabrillo Boulevard and East Beach to Stearns Wharf, and back along Butterfly Beach and Miramar Beach. Low fidelity first, but real: streets, shoreline, railway, buildings and hills all come from map and height data, in real metres.

| Step | What it adds | Status |
|---|---|---|
| 4A. The land | Real hills, bluffs, beaches, the lagoon and the ocean. Every street, the 101 with its ramps and bridges, the railway | Done |
| 4B. Getting around | Walk, ride and drive all of it, up hills, over and under bridges. The paper map and saved trips cover it too | Done |
| 4C. Life | Palms, cyclists both ways on the beach path, freeway traffic, birds on the lagoon | Done |
| 4D. The train | A train on the coast line. Bells ring, lights flash and the gates come down at Olive Mill, Eucalyptus Lane, Posilipo and Milpas | Done |
| 4E. Your own wheels | A dealership selling every detailed car at real prices plus a Montecito markup, Mad Dogs & Englishmen for electric bikes, and everything you own parked outside your home | Done |
| 4F. High fidelity | Picked one at a time, from Street View: the Coral Casino, the Miramar Beach house, and so on | Later, you choose |

Channel Drive is a bike path between the cemetery and Butterfly Beach, as it is in real life, so cars reach that beach by Olive Mill Road.

How it's made: `tools/coast.py` turns OpenStreetMap and USGS heights into `src/data/coast.json`. The town itself stays exactly where it was, flat at zero; the land around it eases to its true height over 200 metres.

## Playing together

Everybody on the link is on the same street. You see each other walk, jump, drive and ride, with a name overhead and a spot on the map.

- **Saying hi:** the hand button (G on a keyboard) waves, cheers, dances or points. There's no typed chat.
- **Running each other over:** hit somebody on foot with anything on wheels and they go flat. Between 2% and 10% of the money they're carrying lands on the street in a bag with their face, name and the amount over it. After two seconds anybody can pick it up, them included. It stays for three minutes. No heart lost, no medical bill.
- **What's yours alone:** money, home, jobs, tasks, the townspeople and the traffic. Players can't block each other.
- **Rooms:** 30 to a room, three rooms. Nothing is stored. It runs on Cloudflare's free allowance, and if that runs out for the day, or the room can't be reached, everybody has the street to themselves until it's back.

To try it locally, start the room (the command is in `server/room/wrangler.jsonc`), run `node tools/play-crowd.js`, and open the game with `?skip=2&play`.

## Changing what someone says

Every spoken line has its own recording, so a new or edited line stays silent (bubble only) until it's recorded:

1. Edit the line in `src/`. New characters also need a description in `tools/voices/cast.json`.
2. `node tools/voices/lines.mjs` collects the lines.
3. `python tools/voices/record.py <work folder>` records only what's missing. It needs a Mac with Apple silicon and Qwen3-TTS (about 7 GB, once).

## Credits

Voices made with [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (Apache 2.0) from written descriptions of each character. No real person's voice is copied.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
