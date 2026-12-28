// Newcomers, the gate, and parties sent over the rim.
import { THE } from "../data/levels.js";
import { count } from "./book.js";
import { wet, year } from "./calendar.js";
import { infect } from "./epi.js";
import { die, grown, settleHomes, soul } from "./people.js";
import { days, live, spare } from "./stores.js";
import { T, belief, say } from "./trust.js";
import { and, clamp, pick, rnd } from "./util.js";

/* what somebody off the road might have brought with them */
export const carried = (S) => S.sk.find((d) => /bell|quick/.test(d.k) && year(S) >= d.wake);

export function pull(S) {
  const why = [],
    add = (t, v) => {
      if (Math.abs(v) > 0.03) why.push([t, v]);
      return v;
    },
    f = spare(S).reduce((a, b) => a + b),
    g = S.bel.filter((_, z) => belief(S, z) === 1).length;
  let v = add("There is water in this canyon", 0.5);
  if (live(S, "fire").length) v += add("A fire they can see from the road", 1.7);
  v += add(f > 1 ? `${f} empty beds` : "No empty beds", f > 1 ? Math.min(0.6, f * 0.09) : -1.5);
  const fd = Math.min(days(S, 0, "f"), days(S, 1, "f"), days(S, 2, "f"));
  v += add(
    fd > 25 ? "Nobody here is hungry" : fd < 7 ? "They hear you are hungry" : "",
    fd > 25 ? 0.35 : fd < 7 ? -0.9 : 0,
  );
  if (!wet(S)) v += add("It is dry out there, and you have a reservoir", 0.5);
  const dead = S.dead.filter((x) => x.k !== "age" && x.y >= year(S)).length;
  if (dead) v += add("They hear people die here", -Math.min(1.3, dead * 0.12));
  if (g) v += add(`Gatekeepers in ${g} of the three levels`, -0.35 * g);
  if (S.jobs.night === 1) v += add("They hear what newcomers are put to doing here", -1);
  // somebody else's bad year is a lot of empty rooms
  if ((S.shaken || 0) > S.day) v += add("They hear there are empty houses", 0.9);
  return {
    rate: S.day < 62 ? 0 : clamp(v, 0, 5),
    why: why.sort((a, b) => b[1] - a[1]),
  };
}

export function come(S, n, sick) {
  const d = carried(S);
  S.waiting = {
    n,
    sick: sick != null ? sick : !!d && rnd(S) < 0.3,
    t: S.day | 0,
    look: Array.from(
      {
        length: n,
      },
      () => (rnd(S) * 12) | 0,
    ),
    sign: rnd(S),
  };
  say(
    S,
    `${["", "One person", "Two people", "Three people", "Four people", "Five people", "Six people"][n]} at the gate.`,
  );
}

export function road(S) {
  if (S.party && S.day >= S.party.t) back(S);
  const p = pull(S);
  S.draw = clamp(S.draw + (p.rate * 170) / (90 + S.ppl.length * 3.2), 0, 100);
  if (S.draw >= 100 && !S.waiting) {
    S.draw = 0;
    come(S, 3 + Math.min(3, (spare(S).reduce((a, b) => a + b) / 4) | 0));
  }
  // nobody to stop them
  if (S.waiting && S.day > S.waiting.t + 1 && !S.b.some((b) => b.k === "gate")) admit(S, 2);
  if (S.waiting && S.day > S.waiting.t + 24) {
    say(S, "The people at the gate walked back into the sand.");
    S.waiting = null;
  }
}

export function admit(S, z) {
  const w = S.waiting;
  if (!w) return;
  S.waiting = null;
  if (z < 0) {
    S.turned = (S.turned || 0) + w.n;
    for (let i = 0; i < 3; i++) T(S, i, belief(S, i) === 1 ? 2 : -1.2);
    say(S, "You sent them back into the sand.", "quiet");
    return;
  }
  let a = null;
  for (let i = 0; i < w.n; i++) {
    const p = soul(S, z, i > 1 ? (3 + rnd(S) * 11) | 0 : (19 + rnd(S) * 18) | 0, {
      sex: i < 2 ? (i ? "f" : "m") : null,
      from: 3,
    });
    p.look = w.look[i];
    p.x = 33.8;
    p.y = 84;
    if (!i) a = p;
    if (i === 1) {
      p.sp = a.id;
      a.sp = p.id;
    }
    if (i > 1) p.pa = a.id;
  }
  S.came += w.n;
  count(S, "came", z, w.n);
  S.lastCame = S.day;
  if (belief(S, z) === 1) T(S, z, -4);
  if (w.sick) {
    const d = carried(S);
    if (d) infect(S, S.ppl[S.ppl.length - 1], d.k, "road", -1, -3);
  }
  settleHomes(S);
  say(S, `${w.n} newcomers have settled in ${THE[z]}.`, "good");
}

export function party(S, k) {
  if (S.party || S.st[2].f < 8) return false;
  const l = S.ppl
    .filter(
      (p) =>
        p.z &&
        grown(p) &&
        !p.ill &&
        p.age > 15 &&
        p.age < 46 &&
        !S.ppl.some((q) => q.age < 5 && (q.ma === p.id || q.pa === p.id)),
    )
    .sort(() => rnd(S) - 0.5)
    .slice(0, 3);
  if (l.length < 3) return false;
  for (const p of l) p.held = 1;
  S.st[2].f -= 6;
  S.party = {
    k,
    t: (S.day | 0) + 18,
    ids: l.map((p) => p.id),
  };
  say(S, `${and(l.map((p) => p.n))} went up over the rim.`);
  return true;
}

function back(S) {
  const P = S.party,
    l = S.ppl.filter((p) => P.ids.includes(p.id));
  S.party = null;
  S.lastParty = S.day;
  for (const p of l) p.held = 0;
  if (!l.length) return;
  if (rnd(S) < 0.11) die(S, pick(S, l), null, "sand");
  if (P.k === "scrap") {
    const n = 8 + ((rnd(S) * 7) | 0);
    S.st[2].i += n;
    say(S, `The party is back, dragging ${n} iron behind them. The Lowlands are keeping it.`, "good");
  } else {
    if (!S.waiting) come(S, 2 + ((rnd(S) * 2) | 0));
    say(S, "The party is back, and they are not alone.", "good");
  }
}
