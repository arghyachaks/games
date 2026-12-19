# 🏁 Racing Stars

A 3D car racing game for kids that runs in a web browser: no installation, no account and no internet needed once
it's downloaded. Pick a driver, buy and upgrade cars, and race through a World Tour of 5 places: a grand prix
circuit, a beach coast, the streets of Tokyo, a desert canyon and an erupting volcano.

![Volcano Island](docs/volcano.png)

## ▶️ How to play (no tech skills needed)

### 1. Download
- On this page, click the green **Code** button, then **Download ZIP**.
- Find the downloaded file (usually in **Downloads**) and unzip it:
  - **Mac:** double-click the ZIP file.
  - **Windows:** right-click the ZIP file, choose **Extract All…**, then **Extract**.

  You now have a folder called `games-main`.

> Using git? `git clone https://github.com/arghyachaks/games.git` does the same.

### 2. Start the game
Open `games-main`, then the **`racing-stars`** folder, and double-click **`index.html`**. The game opens in your web browser.

If that opens a text editor instead, open the `dist` folder and double-click **`RacingStars.html`**. If it still
won't open in a browser, right-click the file and choose **Open With → Google Chrome** (or Safari, or Edge).

The title screen shows **Version 2.0 · World Tour edition** at the bottom. If you see a different screen (for
example no **World Tour** button in the menu), you have opened an older copy: see **Troubleshooting** below.

Tips:
- **Chrome** or **Edge** gives the smoothest game. Safari works too.
- Click once anywhere to turn on the sound (browsers only allow sound after a click). **M** turns it on and off.
- If the game feels jerky, go to **Settings → Graphics → Fast**.
- You can copy the game folder to a USB stick or AirDrop it to another computer. It works offline.

### 3. Make your racer
Click **Start**, then **＋ New racer**. Type your name and pick a driver: there are 16 ready-made boys and girls,
and you can change the face, skin, hair and eyes. Then click **Let's go!**

Everyone starts from scratch: 200 coins, 3 free cars and no stars. Several people can share one computer, and
each racer keeps their own coins, cars, gear and records.

## 🎮 Controls

| Action | Keyboard | Game controller |
|---|---|---|
| Accelerate / brake / reverse | ↑ ↓ (or W S) | RT / LT |
| Steer | ← → (or A D) | Left stick |
| Nitro boost | Shift | A |
| Handbrake drift (refills nitro) | Space | X |
| Change camera | C | |
| Back on the track | R | |
| Pause | Esc | |
| Sound on / off | M | |
| How to play | H or the **?** button | |

## 🌟 What's in the game

- **World Tour:** 5 regions × 3 cups (Rookie, Pro, Legend) × 6 events = **90 events and 270 stars**. There are six
  kinds of event:
  - Race
  - Time Attack
  - Elimination: the last car is out every 25 seconds.
  - Drift Challenge
  - Coin Rush
  - Boss Race against a named boss driver

  Stars open new regions and cups.
- **5 tracks**, each with bridges, a tunnel and jumps:

  | Track | Length | Highlights |
  |---|---|---|
  | Grand Prix Circuit | 2.2 km | Grandstands and river bridges |
  | Ocean Coast | 2.7 km | Lagoon bridge and lighthouse |
  | Tokyo Streets | 2.7 km | Giant video screens, neon signs and an elevated train |
  | Desert Canyon | 3.5 km | Dunes and mesas |
  | Volcano Island | 3.0 km | Erupting volcano and lava river |

- **10 cars** modelled in Blender, from the free Zippy to the 20,000-coin Vortex LMP. You can paint them, change
  wheel colours and upgrade the engine, tyres, nitro and brakes.
- **Driver locker:** buy outfits, caps, helmets, glasses, chains and backgrounds for your driver.
- **Day, sunset or night**; **clear, rain or typhoon** weather. In rain, puddles appear on the road, and in a
  typhoon the wind pushes the cars.
- **35 trophies**, a **daily challenge** with a streak counter, and a family leaderboard with lap records.
- **Realistic sound**, all generated live: engines built from cylinder firing pulses, turbo whistle, exhaust pops,
  tyre squeal, rival cars passing by, echo in tunnels and music.

![Tokyo](docs/tokyo.png)

## 🧰 Troubleshooting

**I see an old version (no World Tour, Quick race or Driver locker).** An older copy of the game is being opened.
1. Close every browser tab that has the game open.
2. In **Downloads**, delete any old `RacingStars.html`, `games-main` or `racing-stars` folders, and old ZIP files
   (including ones with names like `games-main (1).zip`).
3. Download the ZIP again from this page, unzip it, and open `games-main` → `racing-stars` → `index.html`.
4. Check that the title screen says **Version 2.0**.

**Nothing happens when I click Start.** Open `dist/RacingStars.html` directly, in Chrome, Edge or Safari.

**No sound.** Click once on the page (browsers block sound until you click), and press **M** if the speaker
icon at the bottom left is crossed out.

## 💾 Where are the saves?

Progress is saved automatically **in the web browser on that computer**. It is never uploaded anywhere, and it is
not part of this download. So:
- A fresh download on a new computer always starts empty.
- To move racers to another computer, use **Settings → Save backup file** on the old one and **Load backup file**
  on the new one.
- To start over completely, delete the racers on the **Who's racing?** screen (tap ✕ twice).

## 🛠️ For developers

The playable game is the single file `dist/RacingStars.html`. It contains everything, including the 3D car models.

To change the code you need [Node.js](https://nodejs.org) 18 or newer:
```
npm install
npm run build        # rebuilds dist/RacingStars.html
```

| File | What it is |
|---|---|
| `src/main.js` | Screens, menus and the game loop |
| `src/race.js` | A race: grid, laps, positions, collisions, camera, event modes |
| `src/physics.js` | Car physics (top speed and 0–100 time come from each car's specs) |
| `src/ai.js` | Computer drivers |
| `src/track.js`, `src/data/tracks.js` | Track building: bridges, tunnels, jumps, puddles |
| `src/scenery.js`, `src/tokyo.js`, `src/volcano.js` | Scenery for each place |
| `src/env.js` | Sky, sun, fog, rain, typhoon and lightning |
| `src/carsound.js`, `src/audio.js` | Generated engine sounds, effects and music |
| `src/avatar.js` | Driver portraits and gear |
| `src/profiles.js` | Saved racers (browser storage) |
| `src/data/career.js` | World Tour events, upgrades, trophies and the daily challenge |
| `src/data/cars.js` | Car list: specs, prices and paints |
| `blender/build_cars.py` | Builds all car models in Blender |

To rebuild the cars in Blender (4.x or 5.x), run:
```
blender --background --python blender/build_cars.py
```
Then run `npm run build`.

All car names, brands, adverts and characters are made up for this game.
