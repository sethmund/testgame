// Going to a neighbor in the middle of the night. They will help. It will cost.
import { G, THE } from "../data/levels.js";
import { count } from "./book.js";
import { shelterPrice } from "./flood.js";
import { barred } from "./paths.js";
import { grown, pop, ppl, settleHomes } from "./people.js";
import { needF, needW } from "./stores.js";
import { T, reg, say } from "./trust.js";
import { cap } from "./util.js";
import { WEARS } from "./work.js";

/* roughly what a thing is worth, against a day's food */
export const WORTH = { f: 1, t: 1, w: 1.2, y: 1.6, o: 0.8, i: 3, m: 3.4 };
const FROM = { f: [2, 1, 0], w: [0, 2, 1], t: [2, 1], y: [2, 1], o: [0], i: [1, 0, 2], m: [1, 0, 2] };
const REST = 14;

const lot = (S, z, g) =>
  g === "f" ? needF(S, z) * 12 : g === "w" ? needW(S, z) * 10 : { t: 14, y: 8, o: 14, i: 5, m: 5 }[g];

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
  for (const g of z === 1
    ? ["f", "w", "t", "y", "o", "i", "m"]
    : z
      ? ["f", "w", "i", "m"]
      : ["f", "t", "y", "i", "m"]) {
    const from = FROM[g].filter((q) => q !== z).sort((a, b) => spareOf(S, b, g) - spareOf(S, a, g))[0];
    if (from == null) continue;
    const n = Math.min(lot(S, z, g), spareOf(S, from, g));
    if (n < lot(S, z, g) * 0.4 || n < 1) continue;
    // twice what it is worth, in whatever they have most of
    const owe = n * WORTH[g] * 2,
      pay = ["m", "i", "o", "t", "y", "f"]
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

/* ------- hands ------- */

const SEND = 4;
const STAYS = 24;

/* who could lend hands to a level, and what they would want for it */
export function lenders(S, z) {
  return [0, 1, 2]
    .filter((q) => q !== z && pop(S, q))
    .map((q) => {
      const l = able(S, q),
        owe = 14,
        pay = ["m", "i", "t", "y", "f"]
          .map((g) => [g, spareOf(S, z, g), Math.ceil(owe / WORTH[g])])
          .filter((a) => a[1] >= a[2])
          .sort((a, b) => b[1] / b[2] - a[1] / a[2])[0];
      return {
        from: q,
        n: SEND,
        pay: pay ? pay[0] : null,
        much: pay ? pay[2] : 0,
        no: barred(S, q, z)
          ? "The steps are shut."
          : S.away[q]
            ? "They are not talking to you."
            : S.ppl.some((p) => p.lent)
              ? "Some hands are out on loan already."
              : l.length < SEND * 2.4
                ? "They have nobody to spare."
                : "",
      };
    });
}

const able = (S, z) =>
  ppl(S, z).filter((p) => p.age > 15 && p.age < 50 && !p.ill && !p.held && !p.lent && !(p.weak > 0));

/* four people with a bundle each, for a few weeks. Whoever asked feeds them */
export function borrow(S, z, from, word) {
  const o = lenders(S, z).find((o) => o.from === from);
  if (!o || o.no || (!word && !o.pay)) return false;
  if (!word) {
    S.st[z][o.pay] -= o.much;
    S.st[from][o.pay] += o.much;
    T(S, from, -1);
  } else {
    T(S, from, -8);
    reg(S, from, z, -0.8);
  }
  const l = able(S, from)
    .sort((a, b) => (a.sp ? 1 : 0) - (b.sp ? 1 : 0) || a.id - b.id)
    .slice(0, SEND);
  for (const p of l) {
    p.lent = { z: from, t: S.day + STAYS };
    p.z = z;
    p.home = 0;
  }
  count(S, "lent", null, l.length);
  settleHomes(S);
  say(S, `${cap(THE[from])} have sent ${l.length} people to ${THE[z]} for a few weeks.`, word ? "bad" : "good", from);
  return true;
}

/* ------- a door to knock on ------- */

/* asking on the night, instead of at the table. It is dearer on the night */
export function shelter(S, word) {
  const p = shelterPrice(S),
    pay = ["f", "t"].find((g) => S.st[2][g] >= p[g]);
  if (S.haven > S.day || S.away[0] || S.shutR[1] || (!word && !pay)) return false;
  if (word) {
    T(S, 0, -8);
    reg(S, 0, 2, -0.6);
  } else {
    S.st[2][pay] -= p[pay];
    S.st[0][pay] += p[pay];
    T(S, 0, -1.5);
  }
  S.haven = S.day + 14;
  say(
    S,
    `The Highlands will open their doors when it comes${word ? ". They were not asked so much as told" : ""}.`,
    "",
    0,
  );
  return true;
}

export const doorway = (S) => {
  const p = shelterPrice(S),
    g = ["f", "t"].find((g) => S.st[2][g] >= p[g]);
  return { g, n: g ? p[g] : 0, set: !!(S.terms.hl_r || S.haven > S.day), no: !!(S.away[0] || S.shutR[1]) };
};
