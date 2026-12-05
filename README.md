# mf-space-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/hxf0618/mf-space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/hxf0618/mf-space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starfall Survey is an original 2D space exploration game: pilot the survey ship Kestrel across the Solara system, slow down and hold close to scan six worlds, a derelict station and a singing anomaly, and map 120 survey data before the ten-minute mission clock runs out. Fuel burns on every thrust, so every route is a decision — the far worlds pay best, and the fuel caches their surveys reveal are what gets you there. Fly too close to the star and the hull cooks; drift into the ion storm or the asteroid belt and it comes home dented.

## How to play

- **W / ↑** — thrust (burns fuel, and the ship keeps drifting)
- **A D / ← →** — steer
- **S / ↓ or SPACE** — retro brake
- **E** — hold to scan (only works slow and close to an unscanned world)
- **CLICK** — drop a nav beacon; the ship flies itself there
- **P** — pause, **M** — mute, **R** — restart, **ENTER / CLICK** — launch
- Dock at Beacon Home (or tap a revealed fuel cache) to refuel; scan a world to log its find, earn credits and data, and sometimes reveal a cache

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 (or serve `game/` with any static server — the game is plain files under `game/`, no build step, no network requests, all sound synthesized with WebAudio).

## Layout

- `game/index.html` — the page, a full-window canvas
- `game/src/config.js` — every tuning number and the star system itself
- `game/src/random.js` — the seeded random stream behind the system
- `game/src/ship.js` — one survey ship: thrust, drift, fuel, hull
- `game/src/system.js` — the star system: orbits, belt, storm, starfield
- `game/src/scan.js` — scanning, discoveries, the survey log, refuelling
- `game/src/mission.js` — the clock, the data quota, win/lose
- `game/src/world.js` — the world: ship, system, scan and mission, stepped together
- `game/src/render.js` — everything drawn, including the HUD, log, minimap and screens
- `game/src/input.js` — keyboard and pointer input
- `game/src/audio.js` — synthesized WebAudio sound: engine hum, scan pings, discovery chimes
- `game/src/shots.js` — the deterministic `?shot=title|orbit|survey|complete` scenes
- `game/src/main.js` — the fixed-step loop and screen state
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — four real renders of the game: title, mid-flight, scanning Threnody, survey complete

---

<sub>Entered on [make.fun](https://make.fun/?ref=rgp2h1ss&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
