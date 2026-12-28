// Who falls ill, from what, and how it ends.
import { FL } from "../data/deals.js";
import { SK } from "../data/sicknesses.js";
import { now, wet, year } from "./calendar.js";
import { infect, onset, over } from "./epi.js";
import { barred } from "./paths.js";
import { die, grown } from "./people.js";
import { beds, days, live } from "./stores.js";
import { pk } from "./table.js";
import { chose } from "./troubles.js";
import { belief, say, witness } from "./trust.js";
import { at3, clamp, rnd } from "./util.js";

/* one in four will not say they are ill, because of where they would be sent */
const owns = (p) => p.id % 4 > 0;

export function deal(S) {
  // something always comes up out of the low ground: gnats, or what the flood digs up
  const ks = Object.keys(SK).sort(() => rnd(S) - 0.5),
    w = ks.filter((k) => SK[k].s === "w").slice(0, 2),
    d = ks.filter((k) => SK[k].s === "d").slice(0, 2),
    a = ks.filter((k) => !SK[k].s).slice(0, 1);
  if (!w.includes("kneel") && !d.includes("third")) d[1] = "third";
  return [...w, ...d, ...a]
    .sort(() => rnd(S) - 0.5)
    .map((k, i) => ({
      k,
      pow: 0.8 + rnd(S) * 0.5,
      cfr: SK[k].cfr * (0.85 + rnd(S) * 0.4),
      wake: [2, 2, 3, 4, 5][i] + (rnd(S) < 0.4 ? 1 : 0),
      had: 0,
      took: 0,
      seed: SK[k].road ? 0 : 1,
    }));
}

function risk(S, d, p, c) {
  const s = SK[d.k],
    z = p.z,
    w = c.w,
    // somebody is always sitting with them, or getting into the bed they left
    near =
      (c.up && c.up[p.home] ? 0.66 : 1) *
      (c.home[p.home] || 0) *
      (chose(S, "nurse") ? 1.45 : 1) *
      (z === 1 && chose(S, "shifts") ? 1.4 : 1),
    inz = c.z[z],
    all = c.all,
    crowd = c.crowd[z];
  let r = 0;
  // Lowland food goes to every level, and so does whatever is on it
  const eats = z === 2 || S.moved[z ? "lm_f" : "lh_f"] ? S.soil : 0;
  switch (d.k) {
    case "glass":
      r = w ? 0.05 * S.foul[z] * (c.d < 18 ? 1.6 : 0.6) : 0.006 * S.foul[z];
      break;
    case "quick":
      r = w
        ? 0.012 * S.muck[z] + (S.flood > S.day && z === 2 ? 0.014 : 0) + 0.003 * inz * S.muck[z]
        : 0.004 * S.muck[z];
      r = (r + 0.005 * eats) * (chose(S, "smoke") ? 0.75 : 1);
      break;
    case "rye":
      r = w && !c.gran[z] && S.st[z].f > 6 ? 0.0055 : w ? 0.0008 : 0;
      break;
    case "kneel":
      r = z === 2 && grown(p) && S.pools > 0.3 && w ? 0.0035 + 0.009 * (S.lowWork || 0) : 0;
      break;
    case "bell":
      r =
        (((w ? 0.011 : 0.004) * inz * (0.6 + crowd)) / Math.sqrt(8 + c.n[z])) * 2.2 +
        near * 0.02 +
        (w ? 0.0006 * crowd : 0);
      break;
    case "dregs":
      r = !w && z ? 0.016 * clamp(1.15 - days(S, z, "w") / 14, 0, 1) : 0;
      break;
    case "thorn":
      r =
        (!w && z ? 0.003 * clamp(1.2 - days(S, z, "w") / 16, 0, 1) : 0) +
        (near * 0.02 + inz * 0.004) *
          (w ? 0.35 : 1.2) *
          (belief(S, z) === 0 ? 0.55 : 1) *
          (c.wash && z === 1 ? 0.3 : 1);
      break;
    case "gold":
      r = !w && S.st[z].f > 8 ? 0.0065 * clamp(1.3 - days(S, z, "w") / 26, 0.15, 1) * (0.5 + S.muck[z]) : 0;
      break;
    case "third":
      r =
        (S.bite[p.id] || 0) * S.gnat * (0.005 + (c.nog ? 0 : 0.11 * S.infGnat)) +
        (w ? 0 : 0.0011 * (c.cist[z] + (z === 2 ? c.pond : 0)));
      r *= chose(S, "nets") ? 0.45 : chose(S, "smudge") && z === 2 ? 0.35 : 1;
      break;
    case "lodger":
      r =
        0.0007 * (0.4 + crowd) * (w ? 1 : 1.4) * (S.hz[z] > 0.3 || S.th[z] > 0.3 ? 3 : 1) * (p.weak ? 2.4 : 1) +
        near * 0.006;
      break;
    case "ember":
      r = 0.0022 * c.carr[z] + inz * 0.0016 + (z && !w && days(S, z, "w") < 12 ? 0.002 : 0) + 0.00025 + 0.0016 * eats;
      if (belief(S, z) === 0) r *= 0.7;
      break;
    case "moth":
      r = near * 0.05 + inz * 0.012 + (all - inz) * 0.003;
      break;
  }
  // smoke in every room
  if (z === 2 && chose(S, "smudge") && /bell|moth|lodger/.test(d.k)) r *= 1.4;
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
    // open water people keep on purpose: cisterns and settling ponds
    tank = c.w
      ? 0
      : 0.0011 *
        (c.cist[p.z] + (p.z === 2 ? c.pond : 0)) *
        (chose(S, "nets") ? 0.45 : chose(S, "smudge") && p.z === 2 ? 0.35 : 1),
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

export function illness(S, care, sickn, P) {
  const w = wet(S),
    y = year(S),
    base = {
      w,
      d: now(S).d,
      n: P,
      crowd: at3((z) => {
        const row = live(S, "row", z).length * 10 + live(S, "tall", z).length * 23 + live(S, "shack", z).length * 6,
          b = beds(S, z);
        return (
          clamp(P[z] / Math.max(1, b) - 0.55, 0, 1.6) + (b ? (row / b) * 0.5 : 0) + (S.ref > S.day && z === 0 ? 1.2 : 0)
        );
      }),
      gran: at3((z) => live(S, "gran", z).length),
      cist: at3((z) => live(S, "cist", z).length),
      up: Object.fromEntries(live(S, "stilt").map((b) => [b.id, 1])),
      pond: live(S, "pond").length,
      wash: live(S, "wash").length,
      busy: Object.fromEntries(S.b.filter((b) => b.busy).map((b) => [b.id, b.busy])),
    },
    house = at3((z) => live(S, "sick", z).length),
    ramp = [0.22, 0.32, 0.42, 0.52, 0.6, 0.68, 0.76, 0.84, 0.92, 1, 1.08, 1.15][Math.min(11, y - 1)],
    // sickness walks. What two levels carry to each other is most of what they share
    mix = (a, b) =>
      barred(S, a, b)
        ? 0.015
        : 0.05 +
          0.085 *
            Object.keys(S.moved).filter(
              (k) => FL[k][2] !== "w" && pk(...FL[k].slice(0, 2).sort()) === pk(...[a, b].sort()),
            ).length;
  for (const d of S.sk) {
    if (y < d.wake) continue;
    const s = SK[d.k],
      c = {
        ...base,
        home: {},
        z: [0, 0, 0],
        all: 0,
        carr: [0, 0, 0],
      };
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
      for (let o = 0; o < 3; o++)
        if (o !== z) c.z[z] += z0[o] * mix(z, o) * (z === 0 && S.ref > S.day ? 4 : z === 0 && S.stair ? 0.3 : 1);
    if (s.road && !d.in) continue;
    for (const p of S.ppl) {
      if (p.ill || p.held || p.im[d.k] > S.day) continue;
      const r = risk(S, d, p, c) * d.pow * s.inf * ramp * (p.weak ? 1.3 : 1) * (p.z === 0 ? 0.8 : 1);
      if (r > 0 && rnd(S) < r) {
        const lag = -2 - ((rnd(S) * 3) | 0),
          [how, by] = blame(S, d, p, c, z0);
        infect(S, p, d.k, how, by, lag);
      }
    }
    if (s.road && d.in && !c.all && !S.ppl.some((p) => p.ill && p.ill.k === d.k)) d.in = 0;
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
      if (!d.first)
        d.first = {
          n: p.n,
          z: p.z,
          y,
        };
      if (!d.told || S.day > d.told + 9) {
        d.told = S.day;
        say(S, `${p.n} ${s.sign}.`, "bad", p.z);
      }
      witness(S, p, d, 0.5);
    }
    const c = clamp(care[p.z] / Math.max(0.3, sickn[p.z] * 0.3), 0, 1.6),
      m =
        ((d.cfr * 1.5) / s.days) *
        (p.age > 54 ? 1.8 : p.age < 6 ? 1.6 : 1) *
        (1 - 0.24 * c) *
        (house[p.z] && owns(p) ? 0.65 : 1) *
        (S.m.care || 1) *
        (S.hz[p.z] > 0.3 ? 1.4 : 1) *
        (S.th[p.z] > 0.3 ? 1.5 : 1) *
        (p.weak ? 1.35 : 1) *
        (p.from === 0 && !Object.keys(p.im).length ? 1.6 : 1);
    if (rnd(S) < m) {
      over(S, I, 1);
      die(S, p, d);
      continue;
    }
    if (I.t >= s.days) {
      over(S, I, 0);
      p.ill = null;
      p.im[d.k] = s.once || s.carry ? 1e9 : S.day + 100 + rnd(S) * 100;
      if (s.weak) p.weak = 120;
      if (s.carry && rnd(S) < 0.16) {
        p.carry = 1;
        p.was = I.c;
      }
    }
  }
}
