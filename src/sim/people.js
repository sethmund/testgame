// People: births, weddings, homes, deaths.
import { B } from "../data/buildings.js";
import { THE } from "../data/levels.js";
import { FIRST } from "../data/names.js";
import { SK } from "../data/sicknesses.js";
import { buried, count, houseOf } from "./book.js";
import { putNear, squat } from "./building.js";
import { year } from "./calendar.js";
import { over } from "./epi.js";
import { beds, days, sleeps } from "./stores.js";
import { T, belief, reg, say, see, witness } from "./trust.js";
import { pick, rnd } from "./util.js";

export const ppl = (S, z) => S.ppl.filter((p) => p.z === z);

export const grown = (p) => p.age >= 12;

/* is there mud up to the knee */
export const mudOn = (S) => (S.mud || 0) > S.day;

const name = (p) => p.n;

/* how many each level has put in the ground, old age aside */
export const buriedZ = (S) => [0, 1, 2].map((z) => S.dead.filter((d) => d.z === z && d.k !== "age").length);

export const pop = (S, z) => {
  let n = 0;
  for (const p of S.ppl) if (p.z === z) n++;
  return n;
};

export function soul(S, z, age, o = {}) {
  const sex = o.sex || (rnd(S) < 0.5 ? "f" : "m"),
    used = new Set(S.ppl.map((p) => p.n)),
    l = FIRST[sex].filter((n) => !used.has(n)),
    n = l.length
      ? pick(S, l)
      : `${pick(S, FIRST[sex])} ${pick(S, ["the younger", "of the hill", "from below", "the tall", "the quiet"])}`,
    p = {
      id: S.id++,
      n,
      sex,
      age,
      z,
      from: o.from != null ? o.from : z,
      ma: o.ma || 0,
      pa: o.pa || 0,
      sp: 0,
      home: 0,
      look: (rnd(S) * 12) | 0,
      ill: null,
      im: {},
      weak: 0,
      born: o.born || 0,
    };
  S.ppl.push(p);
  return p;
}

export function settleHomes(S) {
  for (let z = 0; z < 3; z++) {
    const hs = S.b.filter((b) => b.z === z && !(b.work > 0) && B[b.k].beds),
      n = {};
    for (const h of hs) n[h.id] = 0;
    const l = ppl(S, z);
    for (const p of l)
      if (
        n[p.home] != null &&
        n[p.home] <
          sleeps(
            S,
            hs.find((h) => h.id === p.home),
          )
      )
        n[p.home]++;
      else p.home = 0;
    for (const p of l)
      if (!p.home) {
        const kin = l.find(
            (q) =>
              q.home &&
              (q.id === p.sp || q.id === p.ma || q.id === p.pa) &&
              n[q.home] <
                sleeps(
                  S,
                  hs.find((h) => h.id === q.home),
                ),
          ),
          h = kin
            ? hs.find((h) => h.id === kin.home)
            : hs.slice().sort((a, b) => n[a.id] / sleeps(S, a) - n[b.id] / sleeps(S, b))[0];
        if (h) {
          p.home = h.id;
          n[h.id]++;
        }
      }
  }
}

function gone(S, p) {
  S.ppl.splice(S.ppl.indexOf(p), 1);
  const s = S.ppl.find((q) => q.id === p.sp);
  if (s) s.sp = 0;
}

export function die(S, p, d, why) {
  if (!S.b.some((b) => b.k === "graves")) putNear(S, "graves", 22, 55);
  // something else got there first
  if (!d && p.ill) over(S, p.ill, 2);
  gone(S, p);
  buried(S, p, d ? d.k : why);
  S.dead.push({
    id: p.id,
    n: p.n,
    age: p.age,
    z: p.z,
    k: d ? d.k : why,
    y: year(S),
    look: p.look,
  });
  if (d) {
    d.took++;
    witness(S, p, d, 2);
    S.said.push({
      n: p.n,
      z: p.z,
      b: belief(S, p.z),
      k: d.k,
    });
  }
  // the ones it took when somebody could have stopped it are remembered longest
  if (why !== "age") T(S, p.z, (d && SK[d.k].hard ? -36 : p.age < 2 ? -9 : -21) / Math.max(8, pop(S, p.z) + 1));
  if (why !== "flood" && why !== "given")
    say(
      S,
      `${p.n}, ${p.age}, ${d ? "died" : { hunger: "died hungry", thirst: "died of thirst", sand: "did not come back", mine: "was under it", given: "gave it all", birth: "did not live a year" }[why] || "died in the night"}.`,
      "bad",
      p.z,
    );
}

/* how likely a married woman is to have a child on any one day. There is not much to do in a shack */
const BEARS = { shack: 0.0125, none: 0.008, home: 0.0052, tall: 0.0066, row: 0.0052, stilt: 0.0052 };
/* and how many of them it does not take to */
const COLD = { shack: 0.0062, none: 0.006, tall: 0.0024, home: 0.0014, row: 0.0007, stilt: 0.0009 };

/* somebody and whoever goes where they go */
const household = (S, p) =>
  S.ppl
    .filter((q) => q === p || q.id === p.sp || (q.age < 12 && (q.ma === p.id || q.pa === p.id)))
    .filter((q) => !q.lent && !q.held)
    .slice(0, 5);

function births(S) {
  for (const p of [...S.ppl]) {
    if (p.sex !== "f" || !p.sp || p.age < 17 || p.age > 41 || p.ill || S.hz[p.z] > 0.2 || p.lent) continue;
    const h = houseOf(S, p),
      room = pop(S, p.z) < beds(S, p.z) + 3 ? 1 : 0.6;
    if (rnd(S) > BEARS[h] * (p.z === 0 ? 0.6 : 1) * (h === "shack" ? 1 : room)) continue;
    const c = soul(S, p.z, 0, { ma: p.id, pa: p.sp, born: S.day, from: p.z }),
      b = S.b.find((b) => b.id === p.home) || { x: 20, y: 60 };
    c.x = b.x;
    c.y = b.y + 1;
    c.home = p.home;
    S.born++;
    count(S, "born", p.z);
    settleHomes(S);
    say(S, `${p.n} has a ${c.sex === "f" ? "daughter" : "son"}, ${c.n}.`, rnd(S) < 0.3 ? "good" : "quiet", p.z);
  }
  for (const p of [...S.ppl])
    if (p.age < 2 && rnd(S) < COLD[houseOf(S, p)] * (1 + S.hz[p.z]) * (p.age ? 0.4 : 1)) die(S, p, null, "birth");
}

function weddings(S) {
  if (rnd(S) > 0.04 + 0.003 * S.ppl.length) return;
  const free = S.ppl.filter((p) => !p.sp && p.age >= 16 && p.age < 45 && !p.lent),
    a = pick(S, free);
  if (!a) return;
  const l = free.filter(
      (q) =>
        q !== a &&
        q.sex !== a.sex &&
        Math.abs(q.age - a.age) < 14 &&
        !(q.ma && q.ma === a.ma) &&
        q.id !== a.ma &&
        q.id !== a.pa &&
        a.id !== q.ma &&
        a.id !== q.pa,
    ),
    n = l.filter((q) => q.z === a.z),
    b = n.length && rnd(S) < 0.7 ? pick(S, n) : l.length ? pick(S, l) : null;
  if (!b) return;
  a.sp = b.id;
  b.sp = a.id;
  if (a.z === b.z) return;
  const za = a.z,
    zb = b.z,
    to = beds(S, za) - pop(S, za) > beds(S, zb) - pop(S, zb) ? za : zb;
  reg(S, za, zb, 0.5);
  reg(S, zb, za, 0.5);
  if (!za || !zb) see(S, 5);
  a.z = b.z = to;
  S.cross = (S.cross || 0) + 1;
  settleHomes(S);
  say(S, `${a.n} and ${b.n} married, across the levels.`, "good", to);
}

/* people go where there is a bed, or where there is work */
function moving(S) {
  const go = (p, z) => {
    const g = household(S, p);
    for (const q of g) q.z = z;
    count(S, "moved", null, g.length);
    settleHomes(S);
    return g.length;
  };
  if (S.terms.lm_h && (S.day | 0) % 6 === 0 && pop(S, 1) > beds(S, 1) && beds(S, 2) > pop(S, 2)) {
    const p = pick(
      S,
      ppl(S, 1).filter((p) => !p.ill && !p.lent),
    );
    if (p) go(p, 2);
  }
  const jobs = S.b.reduce((a, b) => a + (b.z === 1 && !(b.work > 0) ? B[b.k].jobs || 0 : 0), 0),
    has = ppl(S, 1).filter(grown).length,
    // nobody leaves a field with nobody else to work it
    spare2 = pop(S, 2) > 16 && pop(S, 2) * 1.7 > pop(S, 1) && days(S, 2, "f") > 24,
    from = spare2 ? 2 : pop(S, 0) > 11 ? 0 : -1;
  if (from < 0 || jobs <= has || days(S, 1, "f") < 14 || S.shutR[from ? 1 : 0]) return;
  if (rnd(S) > 0.07 + 0.015 * (jobs - has)) return;
  const p = pick(
    S,
    ppl(S, from).filter((p) => p.age > 15 && p.age < 40 && !p.ill && !p.held && !p.lent),
  );
  if (!p) return;
  const n = go(p, 1);
  say(S, `${p.n} ${n > 1 ? "and the family have" : "has"} gone to the Midlands to find work.`, "quiet", 1);
}

export function folk(S) {
  if (S.day - (S.yr0 || 0) >= 84) {
    S.yr0 = S.day;
    for (const p of [...S.ppl]) {
      p.age++;
      if (p.age > 58 && rnd(S) < (p.age - 56) * 0.02) die(S, p, null, "age");
    }
  }
  births(S);
  weddings(S);
  moving(S);
  homeAgain(S);
  if ((S.day | 0) % 3 === 0) squat(S);
  for (let z = 0; z < 3; z++) {
    if (S.hz[z] > 0.6)
      for (const p of ppl(S, z))
        if (rnd(S) < 0.006 * S.hz[z] * (p.age < 6 || p.age > 54 ? 1.7 : 0.7)) die(S, p, null, "hunger");
    // it takes a good while with nothing at all. First it only makes them slow, and angry
    if (S.th[z] > 0.7)
      for (const p of ppl(S, z))
        if (rnd(S) < 0.007 * S.th[z] * (p.age < 6 || p.age > 54 ? 2.2 : 0.5)) die(S, p, null, "thirst");
  }
}

/* the ones who went to help, when their time is up. Some of them have stopped thinking of it as helping */
function homeAgain(S) {
  const l = S.ppl.filter((p) => p.lent && S.day >= p.lent.t);
  if (!l.length) return;
  const z = l[0].lent.z,
    at = l[0].z;
  let stay = 0;
  for (const p of l) {
    if (rnd(S) < 0.13) {
      p.lent = null;
      stay++;
      continue;
    }
    p.z = p.lent.z;
    p.lent = null;
  }
  settleHomes(S);
  if (stay) reg(S, z, at, -0.5 * stay);
  say(
    S,
    stay === l.length
      ? `The hands ${THE[z]} lent have stayed in ${THE[at]}.`
      : `The hands ${THE[z]} lent have gone home${stay ? `. ${stay} of them did not` : ""}.`,
    stay ? "bad" : "",
    z,
  );
}

const someone = (S, z) => ppl(S, z).filter((p) => grown(p) && !p.ill);
