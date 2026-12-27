# Hearth & Humour

A canyon under a desert, three levels that need each other, and a river that carries whatever is put in it.
You own nothing. You broker what crosses between them, twice a year, when the rain starts and when it stops.

Play it: open `index.html`. It is one file with nothing to install.

## Changing it

Edit `src/`, then:

    node build.js        # joins src/ into index.html
    node test/bots.js    # scripted players: how often each kind of play survives
    python3 test/tap.py  # plays whole games by tapping (needs playwright and Chrome)

`index.html` is built. Do not edit it by hand.

| Folder | What is in it |
|---|---|
| `src/data` | Buildings, sicknesses, deals, forks, goals. Most changes start and end here. |
| `src/sim` | The rules. No drawing and no page, so the scripted players can run it. |
| `src/draw` | Pixel art, the land, one frame of the map. |
| `src/ui` | Panels, the bargaining table, input, saving. |

`src/sim/day.js` is one day in order, and the best place to start reading.
`src/data/opening.js` is the first year: who speaks, when, and which buttons appear.
`src/ui/paths.js` is how people find their way, and the roads that wears into the ground.
`src/data/asks.js` decides which one to three buildings a level asks for.
`src/sim/land.js` is the shape of the canyon: the spring, the levels, the clay banks.
Every top-level name in `src/` has to be unique. The build stops if one is not.
