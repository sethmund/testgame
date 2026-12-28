// The few things you can simply do.
import { infect } from "./epi.js";
import { grown, ppl } from "./people.js";
import { pairs, pk, rise, shake } from "./table.js";
import { T, reg, say, see } from "./trust.js";
import { clamp, pick, rnd } from "./util.js";

/* bring somebody down from the Highlands to see it */
export function walk(S) {
  if (S.walked === S.ci || S.away[0]) return false;
  const l = ppl(S, 0).filter((p) => grown(p) && !p.ill && p.age < 60);
  if (l.length < 2) return false;
  const p = pick(S, l),
    bad = clamp(
      S.foul[2] +
        S.muck[1] * 0.6 +
        S.hz[1] +
        S.hz[2] +
        S.th[1] +
        S.th[2] +
        (S.sickn[1] + S.sickn[2]) * 0.08 +
        (S.flood > S.day ? 0.6 : 0),
      0,
      1.4,
    ),
    v = 5 + bad * 22;
  S.walked = S.ci;
  see(S, v);
  const q = S.ppl.filter((q) => q.z && q.ill && q.ill.up);
  let c = "";
  if (q.length && rnd(S) < 0.08 + q.length * 0.015) {
    const from = pick(S, q).ill;
    infect(S, p, from.k, "visit", from.c ?? -1, -4);
  }
  say(
    S,
    bad > 0.5
      ? `${p.n} came down from the Highlands to look, and did not say much on the way back up.`
      : `${p.n} came down from the Highlands to look, and said it did not seem so bad.`,
    bad > 0.5 ? "good" : "",
  );
  return true;
}

/* nobody waits at a table for ever */
export function sitting(S) {
  if (S.sit) {
    if (S.day > S.sit.t + 14) {
      for (const [a, b] of pairs(S)) if (S.sit && !S.sit.done[pk(a, b)]) shake(S, a, b);
      if (S.sit) {
        say(S, "The table broke up with some of it unsettled.", "bad");
        rise(S);
      }
    }
  }
}

export const DO = {
  feast: {
    n: "Share a table",
    d: "8 food from the Lowlands. All three levels come, and trust you 3 more.",
    can: (S) => S.st[2].f > 14 && !(S.fed > S.day - 45),
    go: (S) => {
      S.st[2].f -= 8;
      S.fed = S.day;
      for (let a = 0; a < 3; a++) {
        T(S, a, 3);
        for (let b = 0; b < 3; b++) if (a !== b) reg(S, a, b, 0.4);
      }
      see(S, 5);
      say(S, "All three levels sat at one table. Somebody from the Highlands asked what the smell was.");
    },
  },
  muck: {
    n: "Everyone digs",
    d: "Two days of nothing else. Clears half the filth.",
    can: (S) => !(S.dug > S.day - 30),
    go: (S) => {
      S.dug = S.day;
      S.holiday = S.day + 2;
      S.muck = S.muck.map((v) => v * 0.5);
      for (let z = 0; z < 3; z++) T(S, z, z ? -1 : -2.5);
      say(S, "Everyone out with a shovel, Highlands too. They will not forget that.");
    },
  },
};
