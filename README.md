# Coast Village

A low-poly walk down Coast Village Road, Montecito. Saturday, 5pm.

**Play:** https://lukestimson.github.io/montecito-game/

| | Desktop | Phone |
|---|---|---|
| Walk | WASD or arrows | Joystick |
| Sprint | Hold Shift | – |
| Turbo, in a car or on the scooter | Hold Shift | Hold the bolt button |
| Look | Mouse or trackpad (click once to start) | Drag |
| Menu, Select character | Esc | The button with three lines |
| Jump | Space | Orange button |
| First person | V | Eye button |

**Jobs:** park cars for Enzo at Lucky's, pump gas for Gus at the Point Market, or ship boxes with Lorraine at The UPS Store above Local. Walk up and ask; a shift is about two minutes.

**Wheels:** buy a car at Coast Village Motors, at the west end of the road, or an electric bike at Mad Dogs & Englishmen. Then drive under the 101 to the Bird Refuge, East Beach, Stearns Wharf, Butterfly Beach or Miramar Beach, and mind the train.

Your trip is saved in the browser, so you can leave and come back. Start over in the menu lands you as a new traveler.

The live site counts plays: when a visit started, how long it lasted, phone or computer, and the furthest task reached. It also keeps the internet address a visit came from and roughly where that is, on a page only the owner can open. The code is in `src/count.js` and `server/`.

Players see each other. While you play, your character, outfit, vehicle and position are passed on to the others in your room, and nothing about it is stored. There's no typed chat.

## Run it locally

```bash
npm install
npm run dev
```

Built with Three.js and Vite. A cartoon parody, not affiliated with any business or person shown.
Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
