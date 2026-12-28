// Each level's trade. The Highlands dig ore. The Midlands have nothing in the ground at all, only people who know how to
import { spend, yields } from "./book.js";
import { year } from "./calendar.js";
import { nightWork } from "./filth.js";
import { lie, silt } from "./land.js";
import { mudOn } from "./people.js";
import { chose, going } from "./schemes.js";
import { live, pops } from "./stores.js";
import { clamp } from "./util.js";

// turn ore into crude iron, crude iron into good iron, and good iron into tools. The Lowlands cut timber, dig clay and farm.

/* one person at each bench for one day: how much comes off it, and what goes in for each one that does */
export const CHAIN = {
  smelt: { out: "c", rate: 0.16, uses: { o: 1.6, t: 0.5 } },
  forge: { out: "i", rate: 0.14, uses: { c: 1, t: 0.25 } },
  works: { out: "m", rate: 0.17, uses: { i: 0.45, t: 0.3 } },
};
export const TRADES = Object.keys(CHAIN);
/* what they would like to have on the shelf before they stop making more */
const STOCK = { c: 8, i: 24, m: 22 };
/* tools one pair of hands gets through in a day */
export const WEARS = 0.0155;
/* people to a clay pit */
const DIGGERS = 3;

/* is something turning this right now */
export const driven = (S, b) => !!b.by && !!S.turn && S.b.some((w) => w.id === b.by && !(w.work > 0));

/* what is left of a level's work while its people are on the crew */
const crew = (S, z) => (S.sch.on[z] ? 0.86 : 1);

/* the share of a day left after the walk there and back */
const afterWalk = (S, k) => {
  const l = live(S, k);
  return l.length ? l.reduce((a, b) => a + (b.near ?? 1), 0) / l.length : 1;
};

/* the Lowlands have three trades and one lot of hands */
const inWoods = (S) =>
  // nobody goes on cutting for a yard that is full
  S.hands[2] * [0.1, 0.3, 0.52][S.jobs.wood] * clamp((80 - S.st[2].t) / 25, 0.15, 1);

/* clay: only what the pits have room for, only until there is a pile of it, and not while the river is in them */
const inClay = (S) =>
  S.wetpit > S.day
    ? 0
    : Math.min(live(S, "clay").length * DIGGERS, S.hands[2] * 0.22) * clamp((34 - S.st[2].y) / 12, 0, 1);

/* the Midlands go where the hold-up is: whatever is short, if there is something to make it out of */
function chain(S) {
  const st = S.st[1],
    made = { c: 0, i: 0, m: 0 },
    used = { o: 0, t: 0, c: 0, i: 0 },
    hands = Math.max(0, S.hands[1] * crew(S, 1) - (chose(S, "lined") ? 2 : 0)),
    night = going(S, "night"),
    flat = mudOn(S) && !S.lifted ? 2 : 1;
  let left = hands;
  const want = TRADES.map((k) => {
    const R = CHAIN[k],
      l = live(S, k),
      seats = l.length * 6,
      feed = Math.min(...Object.entries(R.uses).map(([g, n]) => st[g] / n)) / R.rate / 2,
      need = clamp(1.15 - st[R.out] / STOCK[R.out], 0.04, 1);
    return { k, l, cap: Math.min(seats, feed), need };
  });
  for (const w of want) w.n = 0;
  for (let round = 0; round < 4 && left > 0.05; round++) {
    const on = want.filter((w) => w.cap - w.n > 0.05),
      sum = on.reduce((a, w) => a + w.need, 0);
    if (!sum) break;
    const give = left;
    for (const w of on) {
      const v = Math.min(w.cap - w.n, (give * w.need) / sum);
      w.n += v;
      left -= v;
    }
  }
  // the last step takes what it needs first. Timber is no use in a smelter if nobody can finish anything
  for (const w of want.reverse()) {
    const R = CHAIN[w.k];
    let n = w.n;
    // whatever has a wheel on it gets people first
    for (const b of w.l.sort((p, q) => driven(S, q) - driven(S, p))) {
      const v = Math.min(6, n),
        turned = driven(S, b),
        eats = { ...R.uses, t: R.uses.t * (night ? 2 : 1) * (turned ? 0.7 : 1) };
      n -= v;
      b.at = v;
      const out = v * R.rate * (turned ? 1.5 * flat : 1) * (night ? 1.8 : 1) * (b.near ?? 1),
        can = Math.min(out, ...Object.entries(eats).map(([g, q]) => st[g] / q));
      if (!(can > 0)) continue;
      for (const g in eats) {
        st[g] -= can * eats[g];
        used[g] = (used[g] || 0) + can * eats[g];
      }
      st[R.out] += can;
      made[R.out] += can;
    }
  }
  S.idle = left;
  return { made, used };
}

export function work(S) {
  const h = S.hands,
    st = S.st,
    P = pops(S),
    cut = inWoods(S) * crew(S, 2) * 0.7 * (S.rich > S.day ? 1.3 : 1),
    dug =
      Math.min(h[0], live(S, "mine").length * 6) *
      0.2 *
      crew(S, 0) *
      (chose(S, "fset") ? 1.7 : chose(S, "prop") ? 1.25 : 1) *
      afterWalk(S, "mine");
  let m = h[0];
  for (const b of live(S, "mine")) {
    b.at = Math.min(6, Math.max(0, m));
    m -= 6;
  }
  st[2].t += cut;
  yields(S, 2, "t", cut);
  const spade = inClay(S),
    clay = spade * 0.13;
  let c = spade;
  for (const b of live(S, "clay")) {
    b.at = Math.min(DIGGERS, Math.max(0, c));
    c -= DIGGERS;
  }
  st[2].y += clay;
  yields(S, 2, "y", clay);
  // nobody digs for a heap that is already taller than they are
  const ore = dug * clamp((70 - st[0].o) / 25, 0, 1);
  st[0].o += ore;
  yields(S, 0, "o", ore);
  for (const z of [1, 2]) {
    const room = 70 + P[z];
    if (st[z].t > room) st[z].t -= (st[z].t - room) * 0.05;
  }
  const { made, used: ate } = chain(S);
  for (const g in made) if (g !== "c") yields(S, 1, g, made[g]);
  for (const g in ate) if (g !== "c") spend(S, 1, g, ate[g]);
  // tools wear out, on every level, every day. Mud is hard on them
  S.toolDay = [0, 0, 0];
  for (let z = 0; z < 3; z++) {
    const need = (S.toolDay[z] = h[z] * WEARS * (z && mudOn(S) ? 1.8 : 1)),
      has = Math.min(need, st[z].m);
    st[z].m -= has;
    spend(S, z, "m", has);
    const to = need > 0.001 ? 0.2 + 0.8 * (has / need) : 1;
    S.tool[z] += (to - S.tool[z]) * (to > S.tool[z] ? 0.12 : 0.02);
  }
  return { cut, dug: ore, clay, made, used: ate };
}

/* what comes down from the works gets into the ground, and there is only so much a root will put up with */
const scald = (S) => clamp(((S.slag || 0) - 0.25) / 0.75, 0, 1) * 0.6;

/* how good a spot is to grow on. The black mud is worth twice as much, unless somebody has done something to it */
const goodness = (S, x, y) =>
  silt(x, y) ? (S.salted ? 0.3 : S.work && S.work.k === "town" && S.work.p >= 1 ? 1.35 : 2) : 1;

/* what the pits put back into the ground */
const dunged = (S) => {
  const some = (S.jobs.night ? 0.6 + 0.4 * nightWork(S) : 0.5) * (going(S, "pipe") ? 0.5 : 1);
  return 1 + (going(S, "fresh") ? 0.35 : chose(S, "rot") ? 0.15 : 0) * some;
};

/* the same ground, year after year */
const tired = (S) => clamp(1.2 - 0.05 * year(S), 0.55, 1);

/* one day out of this many is spent bringing in what is ready */
const RIPE = 1 / 24;

/* crops all year. Rain slows the work, sun dries the ground, and there is always something standing out there to lose */
export function farm(S, wet) {
  const st = S.st,
    fl = live(S, "field"),
    hands = Math.max(0, S.hands[2] - inWoods(S) - inClay(S)) * (chose(S, "nets") ? 0.88 : 1) * crew(S, 2),
    drink = S.needW2,
    use = wet ? 0 : Math.min(Math.max(0, st[2].w - drink * 9), fl.length * 0.09),
    f = wet ? 1 : use / Math.max(0.01, fl.length * 0.09),
    rate =
      (wet ? 0.46 * clamp(S.rain + 0.15, 0.6, 1.05) : 0.25 + 0.22 * f) *
      dunged(S) *
      tired(S) *
      (chose(S, "ditch") ? 1.12 : 1),
    burn = scald(S);
  st[2].w -= use;
  if (!wet) S.irr = f;
  // the best ground gets worked first, and the best ground is the ground that floods
  let left1 = hands,
    grew = 0,
    fw = 0,
    clean = 0,
    low = 0;
  S.crop = 0;
  for (const b of fl.sort((p, q) => goodness(S, q.x, q.y) - goodness(S, p.x, p.y))) {
    const n = Math.min(4, Math.max(0, left1)) * (b.near ?? 1),
      mud = silt(b.x, b.y),
      good = goodness(S, b.x, b.y) * (S.rich > S.day && lie(b.x, b.y) < (S.richD || 0) ? 1.35 : 1);
    b.at = Math.min(4, Math.max(0, left1));
    // the mud gets it every time the river comes up. Higher ground only when somebody waters it
    b.burnt = burn * (mud ? 1 : wet ? 0.25 : 0.8);
    left1 -= 4;
    fw += n * good * (1 - b.burnt);
    clean += n * good;
    if (mud) low += n;
    b.c = (b.c || 0) + (S.under > S.day && lie(b.x, b.y) < S.lastFlood ? 0 : n * good * (1 - b.burnt) * rate);
    const in1 = b.c * RIPE;
    b.c -= in1;
    grew += in1;
    S.crop += b.c;
  }
  // whoever has no field picks what there is
  if (left1 > 0) grew += left1 * 0.05;
  S.burnt = clean ? 1 - fw / clean : 0;
  // how much of the work is down where the water comes
  S.lowWork = hands > 0 ? Math.min(1, low / hands) : 0;
  S.cropDay = fw * rate;
  st[2].f += grew;
  yields(S, 2, "f", grew);
  return grew;
}
