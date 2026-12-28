# Foulground

**[Play it in your browser](https://sethmund.github.io/testgame/)**, phone or computer, nothing to install.

<img src="docs/canyon.png" width="300" alt="The canyon in the rains: the dam at the top, the river bending past the mills, farms below">

A canyon under a desert, three levels that need each other, and a river that carries whatever is put in it.
You own nothing. You broker what crosses between them, twice a year, when the rain starts and when it stops.

The number under the title says which version you are looking at. The page fetches a newer one by itself if there is one.

The page is `index.html` on the `main` branch, served by GitHub Pages. To play a copy you have changed, build it and open that file.

## Changing it

Edit `src/`, then:

    node build.js        # joins src/ into index.html
    node test/bots.js    # scripted players: how often each kind of play survives
    python3 test/tap.py  # plays whole games by tapping (needs playwright and Chrome)

`index.html` is built. Do not edit it by hand.

| Folder | What is in it |
|---|---|
| `src/data` | Buildings, schemes, sicknesses, hard decisions, deals. Most changes start and end here. |
| `src/sim` | The rules. No drawing and no page, so the scripted players can run it. |
| `src/draw` | Pixel art, the land, one frame of the map. |
| `src/ui` | Panels, the bargaining table, input, saving. |

`src/sim/day.js` is one day in order, and the best place to start reading.
`src/data/opening.js` is the first year: who speaks, when, and which buttons appear.
`src/data/schemes.js` is what each level wants to get done: three schemes apiece, each with a quick way that does harm and a slow way that does not. `src/sim/schemes.js` runs the three crews. `src/sim/upkeep.js` is what it all costs to keep standing.
`src/data/hard.js` is the decisions nobody wants: the six hard sicknesses, the great work, who argues what, and what can be promised for it. `src/sim/hard.js` puts it to the three levels and does whatever was decided.
`src/sim/flood.js` is storms, how deep they stand (`depthOf`), and what can be done in the week before one. A spot in the Lowlands floods when the water is deeper than the ground is high (`lie` in `land.js`). The great flood comes in year 7, 8 or 9.
`src/sim/last.js` is the last table, in year 12, and the four ways it can end.
`src/sim/book.js` keeps the census and the stores, a page a year. `src/ui/record.js` shows them.
`src/sim/land.js` holds the river's line as a short table (`LINE`), and the whole canyon is cut around it.
`src/sim/paths.js` is who walks where, the tracks that wears in, and what a good or bad track does to work, trade and sickness.
`src/sim/building.js` says where things fit, and which works each water wheel turns. Wheels only run in the Midlands. Anything can be pulled down again: `raze` and `lower` are in there too.
`src/sim/gnats.js` is the marsh: what breeds there and how far up the valley it comes.
`src/sim/epi.js` logs every infection with its true source. `src/ui/report.js` turns that into the numbers at the end.
`src/sim/filth.js` decides what leaks: only things near the water reach it (`runs` in `land.js`). Every house and pit makes its own. It keeps a list of every place filth gets into the river (`S.src`), and another for what the fires leave behind (`S.ash`), which nobody catches but which burns the crops. The map and the tap text read from it.
`src/sim/alarm.js` looks ahead: what will run out, when, and why. The warnings and the food table read from it.
`src/sim/advise.js` works out what each side ends a season with, and the terms both would take.
`src/sim/work.js` is what each level does all day. `CHAIN` is the whole of the metal trade: ore to crude iron to good iron to tools, with what each step uses and how fast it goes.
`src/sim/trade.js` is the trader at the gate. `src/sim/rush.js` is one level asking another for help in the middle of a season: goods, hands, or a floor to sleep on when it floods.
`src/data/facts.js` is what every building is worth in numbers. If you change a rule, change the number there too.
`src/data/asks.js` decides which one to three buildings a level asks for.
`src/sim/land.js` is the shape of the canyon: the streams, the levels, the bridges (`SPANNED`), the clay banks.
Every top-level name in `src/` has to be unique. The build stops if one is not.
