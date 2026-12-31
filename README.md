# Foulground

**[Play it in your browser](https://sethmund.github.io/testgame/)**, phone or computer, nothing to install.

<img src="docs/canyon.png" width="720" alt="The canyon in ink: the whole of it from the dam to the marsh, the works along the river in the Midlands, and the woods and streams of the Lowlands">

Three levels of a canyon that need each other, one river, and whatever is in it.
The Highlands have ore and water and nothing to eat. The Midlands have the works. The Lowlands have the food, the timber and the marsh.
You place what gets built, settle what crosses between them, and have 120 years. Every canyon has five sicknesses out of fourteen, and one great flood, drought or sickness on its way.

The page is `index.html` on the `main` branch, served by GitHub Pages. It fetches a newer version by itself if there is one.
It loads three.js and two typefaces from the web, so it needs a connection the first time.

The older versions are all still playable, each at its own address: **[older versions](https://sethmund.github.io/testgame/old/)**.
They are finished pages in `old/`, kept as they were, and `build.js` does not touch them.

## Changing it

Edit `src/`, then:

    node build.js               # joins src/ into index.html and engine.js
    python3 -m http.server      # then open localhost:8000. Opening the file directly does not work
    node test/bots.js expert 40 # scripted players: how often each kind of play survives
    python3 test/play.py        # four whole games through the page (needs playwright and Chrome)

`index.html`, `engine.js` and `version.txt` are built. Do not edit them by hand.

| Folder | What is in it |
|---|---|
| `src/sim` | The rules. No drawing and no page, so the scripted players can run it. |
| `src/ui` | Menus, the bargaining table, placing things, the book, saving. |
| `src/map` | The ink map, in three.js. It reads the state of the game and draws it. |
| `map` | The shape of the ground, and three pictures of it, one for each height of the dam. |

The files in `src/sim` and `src/ui` are joined in the order of their numbers into one script, so every top-level name has to be unique. The build stops if one is not.

## Where to look

| To change | Go to |
|---|---|
| Costs and overall balance | `TUNE` and `BUILD` in `src/sim/04-buildings.js` |
| Sicknesses | `src/sim/02-sicknesses.js`, and how they come and spread in `29-outbreaks.js` and `27-step.js` |
| Schemes, quick and slow | `src/sim/03-schemes.js` |
| The great flood, drought and sickness, and what being ready means | `src/sim/14-disasters.js` |
| Major builds | `src/sim/15-major.js`, and how they are paid for in `major8` in `11-crews.js` |
| What gets built first | `kept9`, `first9` and `crews` in `src/sim/11-crews.js` |
| Treaties, promises and the table | `src/sim/13-bargain.js`, `20-promises.js`, `21-table.js` |
| Events and their answers | `src/sim/30-events.js` |
| Newcomers | `src/sim/28-newcomers.js` |
| What unlocks when, and why | `src/sim/18-unlocks.js` |
| The words in the glossary | `src/ui/15-how.js` |

`src/sim/27-step.js` is one step of time, in order, and the best place to start reading. There are 24 to a year.

The aims for balance: a beginner wins about one game in three, and an expert about nine in ten.
