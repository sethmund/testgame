// Each level's trade. The Highlands dig ore. The Midlands have nothing in the ground at all, only people who know how to
import { WAYS } from "../data/troubles.js";
import { nightWork } from "./filth.js";
import { silt } from "./land.js";
import { live, pops } from "./stores.js";
import { chose } from "./troubles.js";
import { clamp } from "./util.js";

// turn ore into crude iron, crude iron into good iron, and good iron into tools. The Lowlands cut timber and farm.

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

/* is something turning this, or keeping it hot, right now */
export const driven = (S, b) =>
  (chose(S, "hearth") && live(S, "kiln").length > 0 && S.st[1].t > 0.3) ||
  (!!b.by && !!S.turn && S.b.some((w) => w.id === b.by && !(w.work > 0)));

/* what is left of a level's work while its people are on the crew */
const crew = (S, z) => (S.ideas.on && WAYS[S.ideas.on.k].z === z ? 0.86 : 1);

const bankd = (S) => (chose(S, "rest") ? 0.82 : 1);

/* the share of a day left after the walk there and back */
const afterWalk = (S, k) => {
  const l = live(S, k);
  return l.length ? l.reduce((a, b) => a + (b.near ?? 1), 0) / l.length : 1;
};

/* the Lowlands have two trades and one lot of hands */
const inWoods = (S) =>
  // nobody goes on cutting for a yard that is full
  S.hands[2] * [0.1, 0.32, 0.55][S.jobs.wood] * clamp((80 - S.st[2].t) / 25, 0.15, 1);

/* the Midlands go where the hold-up is: whatever is short, if there is something to make it out of */
function chain(S) {
  const st = S.st[1],
    made = { c: 0, i: 0, m: 0 },
    used = { o: 0, t: 0, c: 0, i: 0 },
    hands = S.hands[1] * crew(S, 1);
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
      const v = Math.min(6, n);
      n -= v;
      b.at = v;
      const out = v * R.rate * (driven(S, b) ? 1.8 : 1) * (b.near ?? 1) * S.m.k * bankd(S),
        can = Math.min(out, ...Object.entries(R.uses).map(([g, q]) => st[g] / q));
      if (!(can > 0)) continue;
      for (const g in R.uses) {
        st[g] -= can * R.uses[g];
        used[g] = (used[g] || 0) + can * R.uses[g];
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
    P = pops(S);
  const cut = inWoods(S) * crew(S, 2) * 0.56 * S.m.t,
    dug = Math.min(h[0], live(S, "mine").length * 6) * 0.2 * crew(S, 0) * S.m.i * afterWalk(S, "mine");
  let m = h[0];
  for (const b of live(S, "mine")) {
    b.at = Math.min(6, Math.max(0, m));
    m -= 6;
  }
  st[2].t += cut;
  // nobody digs for a heap that is already taller than they are
  const ore = dug * clamp((70 - st[0].o) / 25, 0, 1);
  st[0].o += ore;
  for (const z of [1, 2]) {
    const room = 70 + P[z];
    if (st[z].t > room) st[z].t -= (st[z].t - room) * 0.05;
  }
  st[1].t = Math.max(0, st[1].t - live(S, "kiln").length * 0.05);
  const { made, used } = chain(S);
  // tools wear out, on every level, every day
  S.toolDay = [0, 0, 0];
  for (let z = 0; z < 3; z++) {
    const need = (S.toolDay[z] = h[z] * WEARS),
      has = Math.min(need, st[z].m);
    st[z].m -= has;
    const to = need > 0.001 ? 0.2 + 0.8 * (has / need) : 1;
    S.tool[z] += (to - S.tool[z]) * (to > S.tool[z] ? 0.12 : 0.02);
  }
  return { cut, dug: ore, made, used };
}

/* what comes down from the works gets into the ground, and there is only so much a root will put up with */
const scald = (S) => clamp(((S.slag || 0) - 0.25) / 0.75, 0, 1) * 0.6;

export function farm(S, wet) {
  const st = S.st,
    fl = live(S, "field").length,
    hands = (S.hands[2] - inWoods(S)) * (chose(S, "nets") ? 0.88 : 1) * crew(S, 2),
    // night soil is only worth something if somebody is bringing it
    rot = live(S, "cart").length ? 1 + 0.2 * nightWork(S) : 1,
    burn = scald(S);
  // the best ground gets worked first, and the best ground is the ground that floods
  let grew = 0,
    left1 = hands,
    fw = 0,
    clean = 0,
    low = 0;
  for (const b of live(S, "field").sort((p, q) => silt(q.x, q.y) - silt(p.x, p.y))) {
    const n = Math.min(4, Math.max(0, left1)) * (b.near ?? 1),
      mud = silt(b.x, b.y),
      good = mud ? (chose(S, "bank") ? 1.2 : 2) : 1;
    b.at = Math.min(4, Math.max(0, left1));
    // the mud gets it every time the river comes up. Higher ground only when somebody waters it
    b.burnt = burn * (mud ? 1 : wet ? 0.25 : 0.8);
    left1 -= 4;
    fw += n * good * (1 - b.burnt);
    clean += n * good;
    if (good > 1) low += n;
  }
  S.burnt = clean ? 1 - fw / clean : 0;
  // how much of the work, and of the crop, is down where the water comes
  S.lowWork = hands > 0 ? Math.min(1, low / hands) : 0;
  S.lowCrop = clean ? Math.min(1, (low * 2) / clean) : 0;
  if (wet) {
    S.cropDay = fw * 0.7 * S.m.f * rot * clamp(S.rain + 0.15, 0.5, 1.1);
    S.crop += S.cropDay;
    if (left1 > 0) grew += left1 * 0.05;
  } else {
    const drink = S.needW2,
      use = Math.min(Math.max(0, st[2].w - drink * 9), fl * 0.09),
      f = use / Math.max(0.01, fl * 0.09);
    st[2].w -= use;
    grew += fw * (0.05 + 0.44 * f) * S.m.f * rot;
    S.irr = f;
  }
  st[2].f += grew;
  return grew;
}
