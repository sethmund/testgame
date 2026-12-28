// People who walk from canyon to canyon and swap things. No money. They want whatever you have too much of.
import { THE } from "../data/levels.js";
import { isOpen } from "../data/opening.js";
import { SK } from "../data/sicknesses.js";
import { year } from "./calendar.js";
import { infect } from "./epi.js";
import { T, say } from "./trust.js";
import { pick, rnd } from "./util.js";

const STAY = 18;

/* give, how much, get, how much. Everything they buy comes out of the Lowlands: that is where the gate is */
const SWAPS = [
  ["t", 14, "i", 5],
  ["t", 14, "f", 14],
  ["f", 18, "i", 5],
];

/* what they ask goes up each time you say yes */
export const swapOf = (S, i) => {
  const [a, n, b, m] = SWAPS[i],
    done = S.trader ? S.trader.done[i] : 0;
  return { a, n: Math.round(n * (1 + 0.25 * done) * S.trader.dear), b, m, left: 3 - done };
};

export const nextTrader = (S) => Math.max(1, Math.ceil((S.nextTrade || 0) - S.day));

export function traders(S) {
  if (S.trader) {
    if (S.day > S.trader.t + STAY) {
      S.trader = null;
      say(S, "The trader has packed up and gone.", "", 2);
    }
    return;
  }
  if (!S.nextTrade) S.nextTrade = S.day + (isOpen(S, "road") && S.day > 60 ? 10 : 30);
  if (S.day < S.nextTrade || !isOpen(S, "road")) return;
  S.nextTrade = S.day + STAY + 26 + rnd(S) * 16;
  S.trader = { t: S.day, done: [0, 0, 0], dear: 0.9 + rnd(S) * 0.25, look: (rnd(S) * 12) | 0, sick: rnd(S) };
  say(S, "A trader is at the gate, with iron and dried food. They want timber.", "good", 2);
}

export const stays = (S) => Math.max(1, Math.ceil(S.trader.t + STAY - S.day));

export function swap(S, i, z) {
  if (!S.trader) return false;
  const w = swapOf(S, i);
  if (w.left < 1 || S.st[2][w.a] < w.n) return false;
  S.st[2][w.a] -= w.n;
  S.st[z][w.b] += w.m;
  S.trader.done[i]++;
  // it was the Lowlands' to sell. They notice where it went
  if (z !== 2) {
    T(S, 2, -1);
    T(S, z, 2);
  }
  say(
    S,
    `${w.n} ${w.a === "t" ? "timber" : "food"} went out of the gate, and ${w.m} ${w.b === "i" ? "iron" : "food"} went to ${THE[z]}.`,
    "good",
    z,
  );
  // they have slept in a lot of other people's houses
  const d = S.sk.find((d) => SK[d.k].road && year(S) >= d.wake);
  if (d && S.trader.sick < 0.3) {
    S.trader.sick = 1;
    const l = S.ppl.filter((p) => p.z === 2 && !p.ill && p.age > 14);
    if (l.length) {
      d.in = 1;
      infect(S, pick(S, l), d.k, "road", -1, -3);
    }
  }
  return true;
}
