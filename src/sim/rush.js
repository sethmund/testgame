// Going to a neighbor in the middle of the night. They will help. It will cost.
import { G, THE } from "../data/levels.js";
import { barred } from "./paths.js";
import { grown, ppl } from "./people.js";
import { days, needF, needW } from "./stores.js";
import { T, reg, say } from "./trust.js";
import { cap } from "./util.js";
import { WEARS } from "./work.js";

/* roughly what a thing is worth, against a day's food */
export const WORTH = { f: 1, t: 1, w: 1.2, o: 0.8, i: 3, m: 3.4 };
const FROM = { f: [2, 1, 0], w: [0, 2, 1], t: [2, 1], o: [0], i: [1, 0, 2], m: [1, 0, 2] };
const REST = 14;

const lot = (S, z, g) =>
  g === "f" ? needF(S, z) * 12 : g === "w" ? needW(S, z) * 10 : { t: 14, o: 14, i: 5, m: 5 }[g];

const has = (S, z, g) => (g === "w" && !z ? S.R : S.st[z][g]);

/* what they can part with before they are the ones in trouble */
const spareOf = (S, z, g) =>
  Math.max(
    0,
    has(S, z, g) -
      (g === "f"
        ? needF(S, z) * 9
        : g === "w"
          ? needW(S, z) * 9
          : g === "m"
            ? ppl(S, z).filter(grown).length * WEARS * 8
            : g === "o"
              ? 0
              : 2),
  );

export const waitFor = (S, z) => Math.max(0, Math.ceil(((S.rushed && S.rushed[z]) || -99) + REST - S.day));

/* everything a level could ask for tonight, who from, and what they would want for it */
export function pleas(S, z) {
  const out = [];
  for (const g of z === 1 ? ["f", "w", "t", "o", "i", "m"] : z ? ["f", "w", "i", "m"] : ["f", "t", "i", "m"]) {
    const from = FROM[g].filter((q) => q !== z).sort((a, b) => spareOf(S, b, g) - spareOf(S, a, g))[0];
    if (from == null) continue;
    const n = Math.min(lot(S, z, g), spareOf(S, from, g));
    if (n < lot(S, z, g) * 0.4 || n < 1) continue;
    // twice what it is worth, in whatever they have most of
    const owe = n * WORTH[g] * 2,
      pay = ["m", "i", "o", "t", "f"]
        .filter((q) => q !== g && !(q === "o" && from !== 1))
        .map((q) => [q, spareOf(S, z, q), Math.ceil(owe / WORTH[q])])
        .filter((a) => a[1] >= a[2])
        .sort((a, b) => b[1] / b[2] - a[1] / a[2])[0];
    out.push({
      g,
      from,
      n: Math.round(n),
      pay: pay ? pay[0] : null,
      much: pay ? pay[2] : 0,
      shut: g !== "w" && !!barred(S, from, z),
      away: !!S.away[from],
    });
  }
  return out;
}

/* i: which of them. word: on a promise instead of paying */
export function rush(S, z, g, word) {
  const p = pleas(S, z).find((q) => q.g === g);
  if (!p || p.shut || p.away || waitFor(S, z) || (!word && !p.pay)) return false;
  if (g === "w" && !p.from) S.R -= p.n;
  else S.st[p.from][g] -= p.n;
  S.st[z][g] += p.n;
  if (!word) {
    S.st[z][p.pay] -= p.much;
    S.st[p.from][p.pay] += p.much;
    T(S, p.from, -1.5);
  } else {
    T(S, p.from, -9);
    reg(S, p.from, z, -1.2);
  }
  (S.rushed = S.rushed || {})[z] = S.day;
  say(
    S,
    `${cap(THE[p.from])} sent ${p.n} ${G[g]} to ${THE[z]} overnight${word ? ". They will not forget being asked" : `, for ${p.much} ${G[p.pay]}`}.`,
    word ? "bad" : "good",
    p.from,
  );
  return true;
}

const urgent = (S, z) =>
  days(S, z, "f") < 8 ? "f" : days(S, z, "w") < 6 ? "w" : S.st[z].m < 0.3 ? "m" : z === 1 && S.st[1].t < 2 ? "t" : "";
