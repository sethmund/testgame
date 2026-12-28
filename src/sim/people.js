// People: births, weddings, homes, deaths.
import { B } from "../data/buildings.js";
import { FIRST } from "../data/names.js";
import { putNear, squat } from "./building.js";
import { year } from "./calendar.js";
import { over } from "./epi.js";
import { beds, days, sleeps } from "./stores.js";
import { T, belief, reg, say, see, witness } from "./trust.js";
import { pick, rnd } from "./util.js";

export const ppl = (S, z) => S.ppl.filter((p) => p.z === z);

export const grown = (p) => p.age >= 12;

const name = (p) => p.n;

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
  if (why !== "age") T(S, p.z, -21 / Math.max(8, pop(S, p.z) + 1));
  if (why !== "flood")
    say(
      S,
      `${p.n}, ${p.age}, ${d ? "died" : why === "hunger" ? "died hungry" : why === "thirst" ? "died of thirst" : why === "sand" ? "did not come back" : "died in the night"}.`,
      "bad",
      p.z,
    );
}

export function folk(S) {
  if (S.day - (S.yr0 || 0) >= 84) {
    S.yr0 = S.day;
    for (const p of [...S.ppl]) {
      p.age++;
      if (p.age > 58 && rnd(S) < (p.age - 56) * 0.02) die(S, p, null, "age");
    }
  }
  for (const p of [...S.ppl])
    if (
      p.sex === "f" &&
      p.sp &&
      p.age >= 17 &&
      p.age < 42 &&
      !p.ill &&
      S.hz[p.z] < 0.2 &&
      rnd(S) < (pop(S, p.z) < beds(S, p.z) + 2 ? 0.0105 : 0.004)
    ) {
      const c = soul(S, p.z, 0, {
        ma: p.id,
        pa: p.sp,
        born: S.day,
        from: p.z,
      });
      const h = S.b.find((b) => b.id === p.home) || {
        x: 20,
        y: 60,
      };
      c.x = h.x;
      c.y = h.y + 1;
      c.home = p.home;
      S.born++;
      settleHomes(S);
      say(S, `${p.n} has a ${c.sex === "f" ? "daughter" : "son"}, ${c.n}.`, rnd(S) < 0.4 ? "good" : "quiet", p.z);
    }
  if (rnd(S) < 0.05 + 0.004 * S.ppl.length) {
    const a = pick(
      S,
      S.ppl.filter((p) => !p.sp && p.age >= 16 && p.age < 45),
    );
    if (a) {
      const l = S.ppl.filter(
          (q) =>
            q !== a &&
            q.sex !== a.sex &&
            !q.sp &&
            q.age >= 16 &&
            q.age < 45 &&
            Math.abs(q.age - a.age) < 14 &&
            !(q.ma && q.ma === a.ma) &&
            q.id !== a.ma &&
            q.id !== a.pa &&
            a.id !== q.ma &&
            a.id !== q.pa,
        ),
        n = l.filter((q) => q.z === a.z),
        b = n.length && rnd(S) < 0.7 ? pick(S, n) : l.length ? pick(S, l) : null;
      if (b && !(S.stair && a.z !== b.z && (!a.z || !b.z))) {
        a.sp = b.id;
        b.sp = a.id;
        if (a.z !== b.z) {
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
      }
    }
  }
  if (S.terms.lm_h && (S.day | 0) % 6 === 0 && pop(S, 1) > beds(S, 1) && beds(S, 2) > pop(S, 2)) {
    const p = pick(
      S,
      ppl(S, 1).filter((p) => !p.ill),
    );
    if (p) {
      const g = S.ppl
        .filter((q) => q === p || q.id === p.sp || (q.age < 12 && (q.ma === p.id || q.pa === p.id)))
        .slice(0, 4);
      for (const q of g) q.z = 2;
      settleHomes(S);
    }
  }
  // the work is in the Midlands, and people go where the work is
  if (!S.stair || !S.shutR[1]) {
    const jobs = S.b.reduce((a, b) => a + (b.z === 1 && !(b.work > 0) ? B[b.k].jobs || 0 : 0), 0),
      has = ppl(S, 1).filter(grown).length,
      // nobody leaves a field with nobody else to work it
      spare2 = pop(S, 2) > 15 && pop(S, 2) * 2.2 > pop(S, 1) && S.hz[2] < 0.05,
      from = spare2 ? 2 : pop(S, 0) > 11 ? 0 : -1;
    if (
      from >= 0 &&
      jobs > has &&
      days(S, 1, "f") > 14 &&
      !S.shutR[from ? 1 : 0] &&
      rnd(S) < 0.09 + 0.02 * (jobs - has)
    ) {
      const p = pick(
        S,
        ppl(S, from).filter((p) => p.age > 15 && p.age < 40 && !p.ill && !p.held),
      );
      if (p) {
        const g = S.ppl
          .filter((q) => q === p || q.id === p.sp || (q.age < 12 && (q.ma === p.id || q.pa === p.id)))
          .slice(0, 4);
        for (const q of g) q.z = 1;
        settleHomes(S);
        say(S, `${p.n} ${g.length > 1 ? "and the family have" : "has"} gone to the Midlands to find work.`, "quiet", 1);
      }
    }
  }
  if ((S.day | 0) % 3 === 0) squat(S);
  for (let z = 0; z < 3; z++) {
    if (S.hz[z] > 0.6)
      for (const p of ppl(S, z))
        if (rnd(S) < 0.007 * S.hz[z] * (p.age < 6 || p.age > 54 ? 1.7 : 0.8)) die(S, p, null, "hunger");
    if (S.th[z] > 0.4)
      for (const p of ppl(S, z))
        if (rnd(S) < 0.02 * S.th[z] * (p.age < 6 || p.age > 54 ? 1.7 : 0.8)) die(S, p, null, "thirst");
  }
}

export const someone = (S, z) => ppl(S, z).filter((p) => grown(p) && !p.ill);
