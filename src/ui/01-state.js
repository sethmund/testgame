const $ = (q) => document.querySelector(q),
  KEY = "foulground-map-9",
  COL = ["var(--high)", "var(--mid)", "var(--low)"],
  SPEEDS = [1, 2, 4, 12];
const POL = {
  hands: [
    "The young",
    "Where do they go when they are old enough to work?",
    [
      ["To the fields", "More food, and the works wait"],
      ["Either", "As they please"],
      ["To the works", "The city calls for more hands than it has"],
    ],
  ],
  pits: [
    "The chores",
    "Pits, jars, bedding, floors. Who does them?",
    [
      ["Nobody has time", "More hands for everything else, for now"],
      ["When it gets bad", "Which is after it has got bad"],
      ["Every house, every day", "Fewer hands and more timber, and a third of the filth"],
    ],
  ],
  sick: [
    "The sick",
    "What happens when people fall ill?",
    [
      ["Nothing changes", "They stay at home, and so does everybody they live with"],
      ["Sent to the sanatorium", "Only as good as the beds. Fewer of them die, and fewer catch it"],
      [
        "Put out of the house",
        "They end up in a shack in the Midlands. Less of it in the other two, more of it there, and nobody trusts you for it",
      ],
    ],
  ],
  court: [
    "Courting",
    "There is something going round that nobody will talk about. What do you say about it?",
    [
      ["Nothing", "Neither will anybody else"],
      [
        "Ask everybody who",
        "Whoever has it says who they have been courting, and somebody goes round quietly. A good deal less of it, and the odd broken window",
      ],
      ["Shame them", "It will not stop them courting. It will stop them telling you"],
    ],
  ],
  grain: [
    "The store",
    "How much is put by at harvest?",
    [
      ["Eat it", "Three seasons’ worth and no more"],
      ["Some", "A little over a year"],
      ["All we can", "Everybody eats a little less, always"],
    ],
  ],
  dead: [
    "The dead",
    "What is done with them?",
    [
      ["Buried", "In the burying ground, as long as there is room"],
      ["Burned", "A little timber for each of them"],
    ],
  ],
  forge: [
    "The works",
    "What do the fires make first?",
    [
      ["Tools", "For the fields and the mine. Little is left to build with"],
      ["Some of each", "A third of it goes to the yard"],
      ["Iron to build with", "More than half goes to the yard, and the levels wait for tools"],
    ],
  ],
};
let S,
  play = false,
  sp = 2,
  slow = false,
  last = 0,
  bank = 0,
  open = "";
const save = () => {
  try {
    const { r, ...o } = S;
    localStorage.setItem(
      KEY,
      JSON.stringify({
        ...o,
        ppl: S.ppl.map((p) => [
          Math.round(p.a * 100) / 100,
          p.z,
          +p.f,
          +p.im,
          p.i,
          +!!p.h,
          +!!p.c,
          +!!p.back,
          +!!p.road,
          p.lent || 0,
          p.x || 0,
          p.wk || 0,
        ]),
      }),
    );
  } catch {}
};
const load = () => {
  try {
    const o = JSON.parse(localStorage.getItem(KEY));
    if (!o || o.over) return null;
    o.ppl = o.ppl.map(([a, z, f, im, i, h, c, back, road, lent, x, wk]) => ({
      a,
      z,
      f: !!f,
      im: !!im,
      i,
      h,
      c,
      back,
      road,
      ...(lent ? { lent } : {}),
      ...(x ? { x } : {}),
      ...(wk ? { wk } : {}),
    }));
    o.r = rng(o);
    bind5(o);
    o.bog ??= 0.4;
    // the rock has been cut back since. Any mine standing out in the open goes back to the face of it
    if (!o.ledge) {
      o.ledge = 1;
      for (const p of o.P.filter((p) => p.k === "mine")) {
        const all = o.P;
        o.P = all.filter((q) => q !== p);
        const ok = (x, y) => !fit(o, "mine", { x, y, a: lie("mine", x, y) });
        if (!ok(p.x, p.y))
          go: for (let d = 4; d < 120; d += 4)
            for (let i = 0; i < 20; i++) {
              const x = p.x + Math.cos(i * 0.314) * d,
                y = p.y + Math.sin(i * 0.314) * d;
              if (!ok(x, y)) continue;
              p.x = x;
              p.y = y;
              break go;
            }
        p.a = lie("mine", p.x, p.y);
        o.P = all;
      }
    }
    if (!o.at9) {
      o.at9 = {};
      for (const d of o.done || []) o.at9[d.k] = (d.y - 1) * 24;
      o.go = [null, null, null];
    }
    o.new9 ??= {};
    o.shown ??= { deals: 1, ways: 1, sch: 1 };
    o.fg ??= 0;
    o.loose ??= 0;
    o.B.grave ??= 0;
    o.dsum ??= 5;
    if (!o.un) {
      o.un = { ...THINGS };
      openAll(o);
    }
    o.fi ??= [1, 1, 1, 1];
    return o;
  } catch {
    return null;
  }
};
