// Who falls ill, from what, and how it ends.
import { FL } from "../data/deals.js";
import { SK } from "../data/sicknesses.js";
import { now, wet, year } from "./calendar.js";
import { infect, onset, over } from "./epi.js";
import { barred } from "./paths.js";
import { die, grown, mudOn, pop } from "./people.js";
import { chose } from "./schemes.js";
import { beds, days, live } from "./stores.js";
import { pk } from "./table.js";
import { belief, say, witness } from "./trust.js";
import { past } from "./upkeep.js";
import { at3, clamp, often, pick, rnd, shuffle } from "./util.js";

/* one in four will not say they are ill, because of where they would be sent */
const owns = (p) => p.id % 4 > 0;

export function deal(S) {
  const mix = (l) => shuffle(S, l),
    all = Object.keys(SK),
    w = mix(all.filter((k) => !SK[k].hard && SK[k].s === "w")),
    d = mix(all.filter((k) => !SK[k].hard && SK[k].s === "d")),
    // two of one season and one of the other, so nobody gets a quiet half of the year for ever
    mild = mix(rnd(S) < 0.5 ? [w[0], w[1], d[0]] : [w[0], d[0], d[1]]),
    hard = mix(all.filter((k) => SK[k].hard)).slice(0, 2);
  return [...mild, ...hard].map((k, i) => ({
    k,
    pow: 0.8 + rnd(S) * 0.5,
    cfr: SK[k].cfr * (0.88 + rnd(S) * 0.28),
    wake: i < 3 ? [1, 1, 2][i] : i === 3 ? 5 : S.great + 1,
    had: 0,
    took: 0,
    n: 0,
    state: "wait",
  }));
}

function risk(S, d, p, c) {
  const z = p.z,
    w = c.w,
    // somebody is always sitting with them, or getting into the bed they left
    near = (c.up && c.up[p.home] ? 0.66 : 1) * (c.home[p.home] || 0),
    inz = c.z[z],
    all = c.all,
    crowd = c.crowd[z];
  let r = 0;
  // Lowland food goes to every level, and so does whatever is on it
  const eats = z === 2 || S.moved[z ? "lm_f" : "lh_f"] ? S.soil : 0;
  switch (d.k) {
    case "glass":
      r = 0.004 + 0.05 * S.foul[z];
      break;
    case "quick":
      r = w
        ? 0.012 * S.muck[z] + (S.flood > S.day && z === 2 ? 0.014 : 0) + 0.003 * inz * S.muck[z]
        : 0.004 * S.muck[z];
      r = r + 0.006 * eats;
      break;
    case "rye":
      r = S.st[z].f > 6 ? (w ? 0.0055 : 0.0012) * (c.gran[z] ? 0.45 : 1) : 0;
      break;
    case "kneel":
      r = z === 2 && grown(p) ? 0.012 + 0.03 * (S.lowWork || 0) : 0.0015;
      break;
    case "bell":
      r = (((w ? 0.011 : 0.004) * inz * (0.6 + crowd)) / Math.sqrt(8 + c.n[z])) * 2.2 + near * 0.02 + 0.0007 * crowd;
      break;
    case "dregs":
      r = !w && z ? 0.012 * clamp(1.15 - days(S, z, "w") / 14, 0.12, 1) : 0;
      break;
    case "thorn":
      r = 0.0006 + (near * 0.02 + inz * 0.004) * (belief(S, z) === 0 ? 0.55 : 1);
      break;
    case "gold":
      r = !w && S.st[z].f > 8 ? 0.0055 * clamp(1.3 - days(S, z, "w") / 26, 0.15, 1) * (0.5 + S.muck[z]) : 0;
      break;
    case "third":
      r =
        (S.bite[p.id] || 0) * S.gnat * (0.005 + (c.nog ? 0 : 0.11 * S.infGnat)) +
        (w ? 0 : 0.0009 * c.cist[z] * (chose(S, "nets") ? 0.45 : 1));
      break;
    case "lodger":
      r =
        0.0009 * (0.4 + crowd) * (S.hz[z] > 0.3 || S.th[z] > 0.3 ? 3 : 1) * (p.weak ? 2.4 : 1) +
        near * 0.006 +
        inz * 0.0012;
      break;
    case "ember":
      r = 0.0022 * c.carr[z] + inz * 0.0016 + 0.0005 + 0.0022 * eats;
      if (belief(S, z) === 0) r *= 0.7;
      break;
    case "moth":
      r = near * 0.05 + inz * 0.012 + (all - inz) * 0.003 + 0.0002;
      break;
  }
  // the ones everybody walks past
  if (/bell|moth|thorn|lodger|quick/.test(d.k)) r *= 1 + 0.9 * (c.busy[p.home] || 0);
  // the ones who empty the pits
  if (S.jobs.night === 1 && p.from === 3 && grown(p) && /glass|quick|ember|dregs/.test(d.k)) r = r * 2.5 + 0.002;
  return r;
}

/* which part of the risk it was, once it has happened, and who it came from */
function blame(S, d, p, c, z0) {
  const k = d.k,
    none = { ...c, home: {}, z: [0, 0, 0], all: 0, carr: [0, 0, 0], nog: 1 },
    base = risk(S, d, p, none),
    // open water people keep on purpose
    tank = c.w ? 0 : 0.0009 * c.cist[p.z] * (chose(S, "nets") ? 0.45 : 1),
    zs = (v) => c.z.map((_, i) => (i === p.z ? v : 0)),
    ill = S.ppl.filter((q) => q !== p && q.ill && q.ill.up && q.ill.k === k),
    more = (o) => Math.max(0, risk(S, d, p, { ...none, ...o }) - base),
    own = z0[p.z],
    parts = [
      [
        base,
        k === "glass"
          ? "river"
          : k === "third"
            ? rnd(S) * base < tank
              ? "tank"
              : "marsh"
            : k === "ember" || k === "quick"
              ? "food"
              : "ground",
        [],
      ],
      [more({ home: c.home }), "home", ill.filter((q) => q.home === p.home)],
      [more({ z: zs(own), all: k === "moth" ? own : 0 }), "level", ill.filter((q) => q.z === p.z)],
      [
        more({ z: zs(c.z[p.z] - own), all: k === "moth" ? c.all - own + (c.z[p.z] - own) : 0 }),
        "between",
        ill.filter((q) => q.z !== p.z),
      ],
      [more({ carr: c.carr }), "carrier", S.ppl.filter((q) => q !== p && q.carry && q.z === p.z)],
      [more({ nog: 0 }), "gnat", ill],
    ];
  let u = rnd(S) * parts.reduce((a, b) => a + b[0], 0);
  for (const [v, how, from] of parts) {
    if ((u -= v) > 0) continue;
    const q = from.length ? from[(rnd(S) * from.length) | 0] : null;
    return [how, q ? (q.ill && q.ill.k === k ? (q.ill.c ?? -1) : (q.was ?? -1)) : -1];
  }
  return ["ground", -1];
}

/* how crowded a level is, for anything that goes on the breath */
const crush = (S, z) => {
  const b = beds(S, z),
    thick = live(S, "row", z).length * 2 + live(S, "tall", z).length * 24 + live(S, "shack", z).length * 5;
  return (
    clamp(pop(S, z) / Math.max(1, b) - 0.55, 0, 1.6) +
    (b ? (thick / Math.max(12, b)) * 0.5 : 0) +
    (S.ref > S.day && z === 0 ? 1.2 : 0) +
    (S.work && S.work.k === "town" && S.work.p >= 1 && z < 2 ? 0.25 : 0)
  );
};

/* one sickness that comes for everybody. It has only so much in it, and it goes through that fast */
function hardDay(S, d, c, z0) {
  const s = SK[d.k];
  if (d.cured || d.state === "wait") return;
  if (d.state === "rest") {
    if (S.day > d.back) wakeUp(S, d, 0.55);
    return;
  }
  const ill = S.ppl.filter((p) => p.ill && p.ill.k === d.k),
    up = ill.filter((p) => p.ill.up);
  if (!ill.length) {
    if ((d.quiet = (d.quiet || 0) + 1) > 18) {
      d.state = "rest";
      d.back = S.day + 190 + rnd(S) * 90;
    }
    return;
  }
  d.quiet = 0;
  const left = Math.max(0, 1 - d.n / d.cap),
    held = up.reduce((a, p) => a + (c.house[p.z] && owns(p) ? 0.55 : 1), 0),
    v = ((held * 3.3) / s.days) * left * (S.slowed > S.day ? 0.5 : 1) * d.pow;
  for (let n = often(S, v); n > 0; n--) {
    const l = S.ppl.filter((p) => !p.ill && !p.held && !(p.im[d.k] > S.day)),
      w = l.map((p) => {
        const shut = [0, 1, 2].every((o) => !z0[o] || (o !== p.z && barred(S, o, p.z)));
        return (risk(S, d, p, c) + 0.0008) * (p.weak ? 1.7 : 1) * (p.z ? 1 : 0.75) * (shut ? 0.15 : 1);
      });
    let u = rnd(S) * w.reduce((a, b) => a + b, 0);
    const i = w.findIndex((x) => (u -= x) <= 0);
    if (i < 0) return;
    const [how, by] = blame(S, d, l[i], c, z0);
    d.n++;
    infect(S, l[i], d.k, how, by, -s.lag + Math.round((rnd(S) - 0.5) * s.lag * 0.7));
  }
}

/* two or three people have it before anybody knows there is anything to have */
export function wakeUp(S, d, share = 1) {
  const z = { glass: 2, kneel: 2, thorn: 1, lodger: 1, moth: 2, ember: 2 }[d.k];
  d.state = "out";
  d.n = 0;
  d.since = S.day;
  d.quiet = 0;
  d.cap = Math.round(clamp(S.ppl.length * 0.46, 9, 40) * share);
  for (let i = 0; i < 2; i++) {
    const l = S.ppl.filter((p) => !p.ill && !p.held && (p.z === z || i) && p.age > 7 && !(p.im[d.k] > S.day)),
      p = pick(S, l);
    if (!p) continue;
    d.n++;
    infect(S, p, d.k, d.k === "moth" ? "road" : "ground", -1, -2 - i * 2);
  }
}

export function illness(S, care, sickn, P) {
  const w = wet(S),
    y = year(S),
    base = {
      w,
      d: now(S).d,
      n: P,
      crowd: at3((z) => crush(S, z)),
      gran: at3((z) => live(S, "gran", z).length),
      cist: at3((z) => live(S, "cist", z).length),
      up: Object.fromEntries(live(S, "stilt").map((b) => [b.id, 1])),
      busy: Object.fromEntries(S.b.filter((b) => b.busy).map((b) => [b.id, b.busy])),
      house: at3((z) => live(S, "sick", z).length),
    },
    house = base.house,
    ramp = [0.75, 0.85, 0.9, 0.95, 1, 1, 1.05, 1.05, 1.1, 1.1, 1.15, 1.15][Math.min(11, y - 1)],
    // sickness walks. What two levels carry to each other is most of what they share
    mix = (a, b) =>
      barred(S, a, b)
        ? 0.012
        : 0.05 +
          0.085 *
            Object.keys(S.moved).filter(
              (k) => FL[k][2] !== "w" && pk(...FL[k].slice(0, 2).sort()) === pk(...[a, b].sort()),
            ).length;
  for (const d of S.sk) {
    const s = SK[d.k];
    if (s.hard && d.state === "wait" && y >= d.wake && now(S).d > 9 && !S.hard && !mudOn(S)) wakeUp(S, d);
    if (y < d.wake || (!s.hard && S.day < 26)) continue;
    const c = { ...base, home: {}, z: [0, 0, 0], all: 0, carr: [0, 0, 0] };
    for (const p of S.ppl) {
      if (p.carry) c.carr[p.z] += Math.min(1, 13 / Math.max(1, P[p.z]));
      if (p.ill && p.ill.k === d.k && p.ill.up) {
        c.home[p.home] = (c.home[p.home] || 0) + 1;
        c.z[p.z] += house[p.z] && owns(p) ? 0.6 : 1;
      }
    }
    // you meet about as many people a day in a big place as in a small one. It is the share of them who are ill that counts
    for (let z = 0; z < 3; z++) c.z[z] *= Math.min(1, 13 / Math.max(1, P[z]));
    c.all = c.z[0] + c.z[1] + c.z[2];
    const z0 = [...c.z];
    for (let z = 0; z < 3; z++)
      for (let o = 0; o < 3; o++) if (o !== z) c.z[z] += z0[o] * mix(z, o) * (!z && o === 2 && S.ref > S.day ? 5 : 1);
    if (s.hard) {
      hardDay(S, d, c, z0);
      continue;
    }
    const f = d.pow * ramp * past(S, d.k);
    for (const p of S.ppl) {
      if (p.ill || p.held || p.im[d.k] > S.day) continue;
      const r = risk(S, d, p, c) * f * (p.weak ? 1.3 : 1) * (p.z === 0 ? 0.8 : 1);
      if (r > 0 && rnd(S) < r) {
        const lag = -2 - ((rnd(S) * 3) | 0),
          [how, by] = blame(S, d, p, c, z0);
        infect(S, p, d.k, how, by, lag);
      }
    }
  }
  for (const p of [...S.ppl]) {
    if (p.weak > 0) p.weak--;
    if (!p.ill) continue;
    const I = p.ill,
      d = S.sk.find((d) => d.k === I.k),
      s = SK[I.k];
    I.t++;
    if (I.t < 0) continue;
    if (!I.up) {
      I.up = 1;
      onset(S, I);
      d.had++;
      d.byz = d.byz || [0, 0, 0];
      d.byz[p.z]++;
      if (!d.first) d.first = { n: p.n, z: p.z, y };
      if (!d.told || S.day > d.told + (s.hard ? 6 : 14)) {
        d.told = S.day;
        say(S, `${p.n} ${s.sign}.`, s.hard ? "bad" : "", p.z);
      }
      witness(S, p, d, 0.5);
    }
    const c = clamp(care[p.z] / Math.max(0.3, sickn[p.z] * 0.3), 0, 1.6),
      // the mild ones only take whoever was halfway gone already
      frail =
        (p.age < 3 || p.age > 60 ? 5 : p.age < 8 || p.age > 50 ? 1.8 : 0.2) *
        (S.hz[p.z] > 0.3 ? 2.2 : 1) *
        (p.weak > 0 ? 2.5 : 1),
      m =
        ((d.cfr * (s.hard ? 1.35 : 1.5)) / s.days) *
        (s.hard
          ? (p.age > 54 ? 1.5 : p.age < 6 ? 1.4 : 1) * (S.hz[p.z] > 0.3 ? 1.25 : 1) * (p.weak > 0 ? 1.3 : 1)
          : frail) *
        (1 - 0.2 * c) *
        (house[p.z] && owns(p) ? 0.65 : 1) *
        (S.th[p.z] > 0.3 ? 1.3 : 1);
    if (rnd(S) < m) {
      over(S, I, 1);
      die(S, p, d);
      continue;
    }
    if (I.t >= s.days) heal(S, p, d);
  }
}

/* over it. Not always strong again for a while */
export function heal(S, p, d) {
  const s = SK[d.k],
    I = p.ill;
  over(S, I, 0);
  p.ill = null;
  p.im[d.k] = s.hard ? 1e9 : S.day + 90 + rnd(S) * 90;
  if (s.hard) (d.lived = d.lived || []).push(p.id);
  if (s.weak || s.hard) p.weak = s.hard ? 70 : 45;
  if (s.carry && rnd(S) < 0.25) {
    p.carry = 1;
    p.was = I.c;
  }
}
