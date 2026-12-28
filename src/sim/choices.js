// Forks, goals, and the few things you can simply do.
import { REQ } from "../data/forks.js";
import { GOALS } from "../data/goals.js";
import { isOpen } from "../data/opening.js";
import { putNear } from "./building.js";
import { now, year } from "./calendar.js";
import { infect } from "./epi.js";
import { grown, ppl, someone } from "./people.js";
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

export const can = (S, o) => !(o[2].r && S.st[o[2].r[0]][o[2].r[1]] < -o[2].r[2]);

export function answer(S, i) {
  const R = S.req;
  if (!R) return;
  const o = REQ[R.k].o[i],
    e = o[2];
  if (!can(S, o)) return;
  if (e.r) S.st[e.r[0]][e.r[1]] += e.r[2];
  if (e.m) for (const k in e.m) S.m[k] *= e.m[k];
  if (e.t) e.t.forEach((v, z) => T(S, z, v));
  if (e.x) e.x(S);
  if (e.at) putNear(S, ...e.at);
  S.hist.push({
    d: S.day | 0,
    y: year(S),
    r: R.k,
    i,
  });
  S.req = null;
  S.lastCard = S.day;
}

export function cards(S) {
  if (S.nomarsh) S.pools *= 0.9;
  if (S.req) {
    if (S.day > S.req.t + 45) answer(S, REQ[S.req.k].o.length - 1);
    return;
  }
  if (S.sit) {
    if (S.day > S.sit.t + 14) {
      for (const [a, b] of pairs(S)) if (S.sit && !S.sit.done[pk(a, b)]) shake(S, a, b);
      if (S.sit) {
        say(S, "The table broke up with some of it unsettled.", "bad");
        rise(S);
      }
    }
    return;
  }
  const n = now(S);
  if (n.d < 12 || n.left < 8 || S.day < (S.lastFork || 0) + 70) return;
  const k = S.deck.find(
    (k) => !S.seen[k] && year(S) >= REQ[k].y && (!REQ[k].w || REQ[k].w(S)) && someone(S, REQ[k].z).length,
  );
  if (!k) return;
  S.seen[k] = 1;
  S.lastFork = S.day;
  S.req = {
    k,
    z: REQ[k].z,
    id: pick(S, someone(S, REQ[k].z)).id,
    t: S.day,
  };
}

export function chapter(S) {
  const c = GOALS[S.ch];
  // nobody has finished a thing they have not been told about
  if (!c || !isOpen(S, "levels")) return;
  const g = c.g(S).every((x) => x[1]),
    late = S.ci > c.ci || (S.ci === c.ci && now(S).left <= 1);
  if (!g && !late) return;
  for (let z = 0; z < 3; z++) T(S, z, g ? 5 : -3.5);
  if (g) S.ahead = Math.min(1, S.ahead + 0.5);
  (S.done = S.done || []).push(g ? 1 : 0);
  S.ch++;
  S.turnc = {
    ok: g,
    was: c.n,
  };
  say(S, g ? `${c.n}: done.` : `${c.n}: not in time.`, g ? "good" : "bad");
}

export const DO = {
  feast: {
    n: "Share a table",
    d: "8 food from the Lowlands. All three levels come.",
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
