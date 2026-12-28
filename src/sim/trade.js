// People who walk from canyon to canyon and swap things. No money. They want whatever you have too much of.
import { G, THE } from "../data/levels.js";
import { isOpen } from "../data/opening.js";
import { infect } from "./epi.js";
import { grown, ppl } from "./people.js";
import { carried } from "./road.js";
import { WORTH } from "./rush.js";
import { needF } from "./stores.js";
import { T, say } from "./trust.js";
import { pick, rnd } from "./util.js";
import { WEARS } from "./work.js";

const STAY = 16;

/* what each level has to sell, and how long it would keep them going */
const SELLS = [
  ["t", 2],
  ["f", 2],
  ["m", 1],
  ["o", 0],
  ["i", 1],
  ["y", 2],
];

const plenty = (S, g, z) => {
  const v = S.st[z][g];
  return g === "f"
    ? v / Math.max(0.1, needF(S, 2) + needF(S, 1) + needF(S, 0)) / 30
    : g === "t"
      ? v / 35
      : g === "m"
        ? v / 14
        : g === "o"
          ? v / 40
          : g === "y"
            ? v / 26
            : v / 20;
};

/* what the whole canyon is shortest of, and who is shortest of it */
const short = (S) =>
  [
    ["f", Math.min(...[0, 1, 2].map((z) => S.st[z].f / Math.max(0.1, needF(S, z)) / 25))],
    ["m", Math.min(...[0, 1, 2].map((z) => S.st[z].m / Math.max(0.05, ppl(S, z).filter(grown).length * WEARS) / 30))],
    ["i", (S.st[0].i + S.st[1].i + S.st[2].i) / 16],
    ["t", (S.st[0].t + S.st[1].t) / 40],
    ["y", (S.st[0].y + S.st[1].y + S.st[2].y) / 16],
  ]
    .sort((a, b) => a[1] - b[1])
    .map((a) => a[0]);

const LOT = { f: 18, m: 6, i: 7, t: 20, y: 12 };

/* three offers, worked out when they arrive from what you have and what you have not */
function offers(S) {
  const sell = SELLS.map(([g, z]) => [g, z, plenty(S, g, z)]).sort((a, b) => b[2] - a[2]),
    buy = short(S),
    out = [];
  for (const b of buy)
    for (const [g, z] of sell) {
      if (g === b || out.length > 2 || out.some((o) => o.b === b) || out.filter((o) => o.a === g).length > 1) continue;
      out.push({ a: g, z, b, m: LOT[b], n: Math.max(2, Math.round((LOT[b] * WORTH[b] * 1.35) / WORTH[g])), done: 0 });
    }
  return out;
}

/* what they ask goes up each time you say yes */
export const swapOf = (S, i) => {
  const o = S.trader.offers[i];
  return { ...o, n: Math.round(o.n * (1 + 0.2 * o.done) * S.trader.dear), left: 3 - o.done };
};

export const nextTrader = (S) => Math.max(1, Math.ceil((S.nextTrade || 0) - S.day));

export function traders(S) {
  if (S.trader) {
    if (S.day > S.trader.t + STAY) sendOff(S);
    return;
  }
  if (!S.nextTrade) S.nextTrade = S.day + (isOpen(S, "road") && S.day > 60 ? 10 : 30);
  if (S.day < S.nextTrade || !isOpen(S, "road")) return;
  S.nextTrade = S.day + STAY + 30 + rnd(S) * 20;
  S.trader = { t: S.day, dear: 0.9 + rnd(S) * 0.25, look: (rnd(S) * 12) | 0, sick: rnd(S), offers: offers(S) };
  say(S, "A trader is at the gate.", "good", 2);
}

/* thank you, no. The next one will not be any sooner for it */
export function sendOff(S, asked) {
  if (!S.trader) return;
  S.trader = null;
  say(S, asked ? "You waved the trader on." : "The trader has packed up and gone.", "quiet", 2);
}

export const stays = (S) => Math.max(1, Math.ceil(S.trader.t + STAY - S.day));

export function swap(S, i, z) {
  if (!S.trader || !S.trader.offers[i]) return false;
  const w = swapOf(S, i);
  if (w.left < 1 || S.st[w.z][w.a] < w.n) return false;
  S.st[w.z][w.a] -= w.n;
  S.st[z][w.b] += w.m;
  S.trader.offers[i].done++;
  // it was theirs to sell. They notice where it went
  if (z !== w.z) {
    T(S, w.z, -1);
    T(S, z, 2);
  }
  say(S, `${w.n} ${G[w.a]} went out of the gate, and ${w.m} ${G[w.b]} went to ${THE[z]}.`, "good", z);
  // they have slept in a lot of other people's houses
  const d = carried(S);
  if (d && S.trader.sick < 0.3) {
    S.trader.sick = 1;
    const l = S.ppl.filter((p) => p.z === 2 && !p.ill && p.age > 14);
    if (l.length) {
      infect(S, pick(S, l), d.k, "road", -1, -3);
    }
  }
  return true;
}
