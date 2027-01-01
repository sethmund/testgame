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
// how long it has been done that way. The quick way starts well and wears out, and what is wrong with it grows. The slow way starts small and grows
const QUICK = { fset: 1, earth: 1, burnt: 1, night: 1, stack: 1, pipe: 1, bank: 1, fresh: 1, ditch: 1, feast: 1 },
  age9 = (S, k) => (has(S, k) ? Math.max(0, S.t - (S.at9?.[k] ?? S.t)) / 24 : 0) * (QUICK[k] ? 1 : S.B.hall ? 1.35 : 1);
const gd = (S, k) =>
    !has(S, k) ? 0 : QUICK[k] ? 1 - 0.55 * Math.min(1, age9(S, k) / 30) : 0.25 + 1.15 * Math.min(1, age9(S, k) / 25),
  hm = (S, k) => (has(S, k) && QUICK[k] ? 0.4 + 1.25 * Math.min(1, age9(S, k) / 30) : 0);
const up9 = (S, k, m) => 1 + (m - 1) * gd(S, k),
  dn9 = (S, k, m) => Math.max(0.12, 1 - (1 - m) * gd(S, k)),
  wr9 = (S, k, m) => 1 + (m - 1) * hm(S, k);
const SCHEMES = {
  mine: {
    z: 0,
    n: "Getting at the ore",
    q: "There is more of it further in. Further in is not somewhere anybody wants to stand for long.",
    when: (S, c) => c.z[0] > 14 && year(S) > 5,
    w: [
      [
        "fset",
        "Fire the rock",
        "Nearly twice the ore. The roof comes down now and then, on whoever is under it",
        1,
        [],
      ],
      ["prop", "Timber the shafts", "In time, half as much ore again and more, and the roof stays where it is", 9, []],
    ],
  },
  dam: {
    z: 0,
    n: "A higher wall",
    q: "The marks on the rock say the next dry will be longer than the last one.",
    when: (S, c) => c.z[0] > 14 && year(S) > 12,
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
    when: (S, c) => c.z[0] > 30 && year(S) > 18,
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
        "In time the Highlands feed more than half of themselves, and the hill stays where it is",
        11,
        [],
      ],
    ],
  },
  fur: {
    z: 1,
    n: "Slow hands",
    q: "Every tool in the canyon starts as a rock and goes through three lots of hands. They cannot keep up.",
    when: (S, c) => c.z[1] > 60 && year(S) > 7,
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
        "In time the works turn out half as much again, and the river does the lifting",
        9,
        [],
      ],
    ],
  },
  shack: {
    z: 1,
    n: "Nowhere to put them",
    q: "They are sleeping in the works, under the stairs, and in one case on them.",
    when: (S, c) => S.B.barr > 1 && c.z[1] > 110,
    w: [
      ["stack", "Put another floor on", "Every barracks holds three quarters more. So does a fire", 1, []],
      [
        "brick",
        "Build it properly",
        "In time every barracks holds half as many again, with a window in each, and burns less. New ones cost half as much more",
        10,
        [],
      ],
    ],
  },
  muck: {
    z: 1,
    n: "Up to the ankles",
    q: "Nobody wants to say where it comes from. It comes from everybody.",
    when: (S, c) => S.filth > 0.3 && c.z[1] > 80,
    w: [
      ["pipe", "Open drains to the river", "It leaves the city. The Lowlands drink the river", 1, [[2, 4]]],
      ["lined", "Line the pits", "In time more than half of it is gone, everywhere", 9, []],
    ],
  },
  flood: {
    z: 2,
    n: "The river came in",
    q: "It was in the houses by morning. The best ground they have is the ground it comes back to.",
    when: (S) => S.wet0 > 0 && year(S) > 5,
    w: [
      [
        "bank",
        "Pile it up until it stops",
        "Floods do far less. If one ever comes over the top it does far more",
        1,
        [],
      ],
      ["legs", "Heap up a mound to run to", "In time hardly anybody drowns. The crop still gets wet", 9, []],
    ],
  },
  soil: {
    z: 2,
    n: "Tired ground",
    q: "Everything grows a bit shorter than it did last year. Except behind the pit.",
    when: (S, c) => c.z[2] > 60 && year(S) > 10,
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
      ["rot", "Leave it a year first", "In time a third more from every field, and it is only dirt by then", 6, []],
    ],
  },
  marsh: {
    z: 2,
    n: "They sing, then they bite",
    q: "They come up out of the marsh with the rain. Nobody in the Lowlands has slept properly in weeks.",
    when: (S, c) => S.L.third[2] > 0.025 && year(S) > 12,
    w: [
      [
        "ditch",
        "Drain the marsh",
        "Fewer gnats and more fields. The marsh was cleaning the river, as it turns out",
        2,
        [],
      ],
      ["nets", "Reed nets", "A third of the bites, for everybody who mends their net", 7, []],
    ],
  },
  peace: {
    z: 1,
    all: 1,
    n: "Three tables",
    q: "It has been a long time since anybody from one level ate with anybody from another.",
    when: (S, c) => year(S) > 9 && c.n > 100,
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
