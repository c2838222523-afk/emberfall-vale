# Emberfall Vale
[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/c2838222523-afk/emberfall-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/c2838222523-afk/emberfall-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open world adventure in the browser: one hand-shaped vale with a
village, a lighthouse, a stone bridge, a windmill, a castle, a lake with a
dock, a farm, standing stones and a snowy peak — joined by a road network you
can follow or leave. Walk, sprint, ride horses and sail boats through a
day/night cycle with rain and fog, following a five-quest story chain.

## The journey

1. **A Letter for the Keeper** — carry Mayor Bramble's letter west over the
   Old Stone Bridge to Gullcry Lighthouse.
2. **Moonherbs for the Lamp** — gather glowing moonherbs in Whisperwood.
3. **Light the Beacon** — bring the moonherb oil back and light the lamp at dusk.
4. **Stardust of the Vale** — collect 8 of 12 fallen stardust shards, wherever
   your route takes you.
5. **The Ember Peak Festival** — pass Castle Emberfall and plant the festival
   banner on the summit.

Along the way: treasure chests, fishing spots, villagers to talk to, a golden
quest route plotted over the roads, your own blue navigation pin, a corner
minimap and a full-screen map with explored fog.

## Controls

| Input | Action |
|---|---|
| WASD / Arrow keys | Move |
| Shift | Sprint (stamina) / gallop / full sail |
| Space | Interact: talk, pick, open, fish, light, plant |
| E | Mount or leave a boat or horse |
| M | Full-screen map |
| Mouse click | Drop a navigation pin |
| Mouse wheel | Zoom camera |
| N | Toggle sound |
| Q | Show/hide the golden quest route (navigate by map and landmarks) |

## Run it

The game is plain static files with no build step and no network requests.
Serve the `game/` folder with any static server and open it in a desktop browser:

```sh
cd game && python3 -m http.server 8080
# then open the local address it prints
```

`main.ts` at the repository root hands the entry in: it copies `game/` and
`screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes
`dossier.json` with the vendored make.fun library.

## Structure

`game/src/` splits the game into one job per file: `config` (world data),
`terrain` (procedural geography and roads), `state`, `player`, `vehicles`,
`npcs`, `quests`, `landmarks`, `characters`, `render`, `minimap`, `hud`,
`screens`, `audio` (all sound synthesised), `input`, `shots` and `main`.
Art is drawn with Canvas vector shapes; there are no external assets.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
