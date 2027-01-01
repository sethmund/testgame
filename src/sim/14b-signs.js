/* three things anybody can see from the gate: the lake, the marks on the rock, and the lamps up the valley. All three are there in every canyon, and all three come and go with ordinary years. One of them, slowly, stops going back */
const SIGNS = ["drought", "flood", "plague"],
  VIEW9 = {
    drought: {
      n: "The lake",
      q: "“I could not touch the bottom there last year. I was shorter.”",
      up: [
        "",
        "There is mud round the edge of the lake.",
        "There is the top of a wall in the lake.",
        "The wall in the lake has a door in it.",
        "You can walk in at the door. Somebody lived here.",
      ],
      down: ["The lake is full again.", "The wall has gone back under the lake.", "The door has gone back under. You can still see the wall."],
    },
    flood: {
      n: "The rock by the river",
      q: "“My gran said whoever cut the top one was showing off.”",
      up: [
        "",
        "The river has been up to the first mark on the rock.",
        "The river has been up to the second mark. Nobody alive cut that one.",
        "The river has been up to the third mark, and there is not a fourth.",
        "You cannot see the marks any more. There is a boat in a tree.",
      ],
      down: ["The river is back where it belongs.", "The second mark is dry again.", "The third mark is dry again."],
    },
    plague: {
      n: "Up the valley",
      q: "“You can count six towns from the gate. Five, if you are Harl.”",
      up: [
        "",
        "One of the lamps up the valley has gone out.",
        "Two of the towns up the valley are dark.",
        "Three of the towns up the valley are dark. Nobody goes up to ask.",
        "There is one lamp left up the valley, and it is the near one.",
      ],
      down: ["Every lamp up the valley is lit again.", "Somebody has lit one of the lamps again.", "One of the dark towns has a light in it."],
    },
  };
// the one that is coming climbs for about forty years. Now and then another climbs as well, and then thinks better of it
function newSigns(S) {
  const F = S.fate,
    y = year(S),
    g = { v: {}, on: {}, h: {}, say: null };
  for (const k of SIGNS) {
    g.v[k] = 0;
    g.h[k] = Array(Math.max(0, y - 1)).fill(0);
    if (k === F.k) g.on[k] = { a: F.y - 36 - S.r() * 10, top: 4, z: F.y - 3 };
    else if (S.r() < 0.5) {
      const a = 42 + S.r() * 14;
      g.on[k] = { a, top: 1.5 + S.r(), z: a + 10 + S.r() * 6, end: Math.min(F.y - 13, a + 18 + S.r() * 8) };
    }
  }
  return g;
}
const floor9 = (S, k, y) => {
  const q = S.sg.on[k];
  if (!q || y < q.a || (q.end && y >= q.end)) return 0;
  return y < q.z ? q.top * ((y - q.a) / (q.z - q.a)) ** 1.15 : q.end ? (q.top * (q.end - y)) / Math.max(1, q.end - q.z) : q.top;
};
const lev9 = (S, k) => (S.sg ? (S.fate.k === k && S.fate.on && !S.fate.done ? 4 : S.sg.h[k][S.sg.h[k].length - 1] || 0) : 0);
function signs(S) {
  S.sg = S.sg || newSigns(S);
  const g = S.sg,
    y = year(S);
  let best = null;
  for (const k of SIGNS) {
    const was = lev9(S, k),
      hit =
        k === "drought"
          ? S.sky === "drought" && 1.2 + S.r() * 0.8
          : k === "flood"
            ? S.sky === "flood" && 1.1 + S.r()
            : S.r() < [0.09, 0.17, 0.22][S.era || 0] && 0.9 + S.r() * 1.1,
      back = { drought: 0.75, flood: 1.1, plague: 0.5 }[k],
      f = floor9(S, k, y);
    g.v[k] = Math.max(f, g.v[k] - back);
    // an ordinary bad year never gets as far as the last of it
    if (hit) g.v[k] = Math.max(f, Math.min(3.4, g.v[k] + hit));
    const n = k === S.fate.k && y >= S.fate.y - 3 ? 4 : Math.min(3, Math.round(g.v[k]));
    g.h[k].push(n);
    const up = n > was;
    if (n !== was && (up ? n > 1 || !g.seen?.[k] : n === 0 || n < was - 1 || was > 2)) {
      if (!best || n > best.n) best = { k, n, t: S.t, x: up ? VIEW9[k].up[n] : VIEW9[k].down[Math.min(n, 2)] };
      if (up) (g.seen = g.seen || {})[k] = 1;
    }
  }
  if (best) {
    g.say = best;
    tell(S, best.x, "");
  }
}
// how long they think they have. Nobody has a number
const when9 = (S) => {
  const y = S.fate.y - year(S);
  return y > 8 ? "Before the youngest are grown, they think." : y > 3 ? "Before the roofs want doing again." : "Any day now.";
};
