const trust = (S, z, v) => {
  S.stand[z] = clampN(S.stand[z] + v, 0, 100);
};
// some things take a generation to forget
const hurt = (S, a, b, k, v) => {
  sore(S, a, b, k, v);
  S.scar[a][b] = Math.min(34, S.scar[a][b] + v * 0.55);
};
//ENDILL
// What each level wants to do about its own trouble. Two ways to go about every one: the first is quick and does harm, the second is slow and does not.
// d: years. harm: who is on the wrong end of it, and what they will call it
const has = (S, k) => S.did[k] === 1;
// The quick way is one bump, all of it on the day, and it stays as it is, good and bad. The slow way is a little more every year, and ends up further on
const QUICK = { fset: 1, earth: 1, burnt: 1, night: 1, stack: 1, pipe: 1, bank: 1, fresh: 1, ditch: 1, feast: 1 },
  age9 = (S, k) => (has(S, k) ? Math.max(0, S.t - (S.at9?.[k] ?? S.t)) / 24 : 0) * (QUICK[k] ? 1 : S.B.hall ? 1.25 : 1);
const gd = (S, k) => (!has(S, k) ? 0 : QUICK[k] ? 1 : Math.min(2, TUNE.grow * (1 + age9(S, k)))),
  hm = (S, k) => (has(S, k) && QUICK[k] ? 0.7 : 0);
const up9 = (S, k, m) => 1 + (m - 1) * gd(S, k),
  dn9 = (S, k, m) => Math.max(0.12, 1 - (1 - m) * gd(S, k)),
  wr9 = (S, k, m) => 1 + (m - 1) * hm(S, k);
const SCHEMES = {
  mine: {
    z: 0,
    n: "Getting at the ore",
    q: "There is more of it further in. Further in is not somewhere anybody wants to stand for long.",
    need: "4 mines",
    when: (S) => year(S) >= 22 && S.B.mine >= 4,
    w: [
      [
        "fset",
        "Fire the rock",
        "Nearly twice the ore. The roof comes down now and then",
        1,
        [],
      ],
      ["prop", "Timber the shafts", "More ore every year, and the roof stays where it is", 9, []],
    ],
  },
  dam: {
    z: 0,
    n: "A higher wall",
    q: "The marks on the rock say the next dry will be longer than the last one.",
    need: "Get through a drought",
    when: (S) => year(S) >= 25 && S.dry0 > 0 && S.t / TICKS - S.dry0 > 1,
    w: [
      [
        "earth",
        "Heap earth on it",
        "More water behind it. It leaks, and it can burst, and everybody below it knows that",
        2,
        [[2, 3]],
      ],
      ["core", "Give it a clay heart", "A little more water behind it every year, and it stays there", 12, []],
    ],
  },
  slope: {
    z: 0,
    n: "Something to eat up here",
    q: "They are tired of waiting for a cart to come up the hill before they can have supper.",
    need: "4 cabins",
    when: (S) => year(S) >= 35 && S.B.cabin >= 4,
    w: [
      [
        "burnt",
        "Burn the slope for goats",
        "The Highlands feed half of themselves. The pines go, and the hill moves when it rains",
        1,
        [],
      ],
      [
        "terrace",
        "Cut terraces",
        "The Highlands feed a little more of themselves every year",
        11,
        [],
      ],
    ],
  },
  fur: {
    z: 1,
    n: "Slow hands",
    q: "Every tool in the canyon starts as a rock and goes through three lots of hands. They cannot keep up.",
    need: "5 works",
    when: (S) => year(S) >= 28 && S.B.works >= 5,
    w: [
      [
        "night",
        "Never let the fires go out",
        "The works turn out half as much again. A third more timber too, and a great deal more filth",
        1,
        [[2, 4]],
      ],
      [
        "race",
        "Cut a race for the wheels",
        "The works turn out a little more every year, and the river does the lifting",
        9,
        [],
      ],
    ],
  },
  shack: {
    z: 1,
    n: "Nowhere to put them",
    q: "They are sleeping in the works, under the stairs, and in one case on them.",
    need: "5 barracks",
    when: (S) => year(S) >= 32 && S.B.barr >= 5,
    w: [
      ["stack", "Put another floor on", "Every barracks holds three quarters more. So does a fire", 1, []],
      [
        "brick",
        "Build it properly",
        "Every barracks holds a few more every year, with a window in each. New ones cost half as much more",
        10,
        [],
      ],
    ],
  },
  muck: {
    z: 1,
    n: "Up to the ankles",
    q: "Nobody wants to say where it comes from. It comes from everybody.",
    need: "Bury 15 in one sickness",
    when: (S) => year(S) >= 25 && S.marks.some((m) => m.dead >= 15),
    w: [
      ["pipe", "Open drains to the river", "It leaves the city. The Lowlands drink the river", 1, [[2, 4]]],
      ["lined", "Line the pits", "There is a little less of it every year, everywhere", 9, []],
    ],
  },
  flood: {
    z: 2,
    n: "The river came in",
    q: "It was in the houses by morning. The best ground they have is the ground it comes back to.",
    need: "Get through a flood",
    when: (S) => year(S) >= 25 && S.wet0 > 0 && S.t / TICKS - S.wet0 > 1,
    w: [
      [
        "bank",
        "Pile it up until it stops",
        "Floods do far less. If one ever comes over the top it does far more",
        1,
        [],
      ],
      ["legs", "Heap up a mound to run to", "Fewer drown every time. The crop still gets wet", 9, []],
    ],
  },
  soil: {
    z: 2,
    n: "Tired ground",
    q: "Everything grows a bit shorter than it did last year. Except behind the pit.",
    need: "6 farms",
    when: (S) => year(S) >= 30 && S.B.farm >= 6,
    w: [
      [
        "fresh",
        "Straight out of the pits",
        "A third more from every field. It gets on the food, and the food goes to everybody",
        1,
        [
          [0, 4],
          [1, 4],
        ],
      ],
      ["rot", "Leave it a year first", "A little more from every field, every year", 6, []],
    ],
  },
  marsh: {
    z: 2,
    n: "They sing, then they bite",
    q: "They come up out of the marsh with the rain. Nobody in the Lowlands has slept properly in weeks.",
    need: "4 stilt houses",
    when: (S) => year(S) >= 32 && S.B.stilt >= 4,
    w: [
      [
        "ditch",
        "Drain the marsh",
        "Fewer gnats and more fields. The marsh was cleaning the river, as it turns out",
        2,
        [],
      ],
      ["nets", "Reed nets", "Fewer bites every year, for everybody who mends their net", 7, []],
    ],
  },
  peace: {
    z: 1,
    all: 1,
    n: "Three tables",
    q: "It has been a long time since anybody from one level ate with anybody from another.",
    need: "3 deals standing for 10 years",
    when: (S) => year(S) >= 30 && (S.calm || 0) >= 10,
    w: [
      [
        "feast",
        "One long night",
        "Most of the old arguments, gone by morning. Then come the ones about who sat where",
        0.5,
        [],
      ],
      [
        "barn",
        "One barn between them",
        "Every harvest puts a share in it. Whoever is hungry eats from it, and old wrongs fade twice as fast",
        13,
        [],
      ],
    ],
  },
};
const WAYT = {};
for (const id in SCHEMES) for (const w of SCHEMES[id].w) WAYT[w[0]] = w[2];
const WAY = {};
for (const id in SCHEMES)
  SCHEMES[id].w.forEach(
    (w, i) => (WAY[w[0]] = { id, i, n: w[1], d: w[3], harm: w[4], z: SCHEMES[id].z, all: SCHEMES[id].all }),
  );
