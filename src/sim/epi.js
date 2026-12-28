// The line list: every infection, how it was caught, who from, and how it ended. Only read at the end.
import { SK } from "../data/sicknesses.js";
import { houseOf } from "./book.js";
import { year } from "./calendar.js";
import { pops } from "./stores.js";
import { clamp } from "./util.js";

const book = (S) => S.epi || (S.epi = { from: Math.max(0, S.day | 0), pop: [], env: [], cases: [] });

/* p catches k. how: river, ground, home, level, between, carrier, gnat, road, visit. by: whose case it came from */
export function infect(S, p, k, how, by = -1, t = -2) {
  const E = book(S);
  p.ill = { k, t, up: 0, c: E.cases.length };
  E.cases.push({
    p: p.id,
    n: p.n,
    k,
    z: p.z,
    age: p.age,
    y: year(S),
    e: S.day | 0,
    on: -1,
    end: -1,
    died: 0,
    how,
    by,
    h: houseOf(S, p),
    lent: p.lent ? 1 : 0,
    ref: S.ref > S.day && p.z !== 1 ? 1 : 0,
  });
}

const row = (S, I) => (S.epi && I.c != null ? S.epi.cases[I.c] : null);

export const onset = (S, I) => {
  const c = row(S, I);
  if (c) c.on = S.day | 0;
};

export const over = (S, I, died) => {
  const c = row(S, I);
  if (!c) return;
  c.end = S.day | 0;
  c.died = +died;
};

/* one line a day: who was here, and what they were living in */
export function diary(S) {
  const E = book(S),
    q = (v) => Math.round((v || 0) * 100);
  E.pop.push(pops(S));
  E.env.push([q(S.foul[2]), q(S.gnat), q(S.infGnat), q(S.soil), q(S.R / S.cap)]);
}

const mean = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);

/* everything worth knowing about one sickness in this canyon */
export function report(S, d) {
  const E = book(S),
    s = SK[d.k],
    all = E.cases.map((c, i) => ({ ...c, i })).filter((c) => c.k === d.k),
    seen = all.filter((c) => c.on >= 0),
    kids = {},
    now = S.day | 0,
    days = E.pop.length;
  for (const c of seen) if (c.by >= 0) kids[c.by] = (kids[c.by] || 0) + 1;
  const outn = seen.map((c) => kids[c.i] || 0),
    R = mean(outn),
    va = mean(outn.map((v) => (v - R) ** 2)),
    // seasons differ in length, so time at risk is counted in days
    pt = [0, 1, 2].map((z) => E.pop.reduce((a, l) => a + l[z], 0)),
    ill = new Array(days).fill(0),
    by = [0, 1, 2].map((z) => seen.filter((c) => c.z === z).length);
  for (const c of seen)
    for (let t = c.on; t < (c.end < 0 ? now : c.end); t++) if (t - E.from >= 0 && t - E.from < days) ill[t - E.from]++;
  const prev = ill.map((v, t) => v / Math.max(1, E.pop[t][0] + E.pop[t][1] + E.pop[t][2])),
    top = prev.length ? Math.max(...prev) : 0,
    how = {},
    dead = seen.filter((c) => c.died === 1).length,
    shut = seen.filter((c) => c.end >= 0),
    first = seen.length ? seen.reduce((a, c) => (c.on < a.on ? c : a)) : null,
    links = seen.filter((c) => c.by >= 0 && E.cases[c.by].on >= 0),
    most = seen.slice().sort((a, b) => (kids[b.i] || 0) - (kids[a.i] || 0))[0];
  for (const c of seen) how[c.how] = (how[c.how] || 0) + 1;
  // the longest unbroken line of who gave it to whom
  const deep = {},
    depth = (i) => deep[i] || (deep[i] = E.cases[i].by >= 0 ? depth(E.cases[i].by) + 1 : 1);
  return {
    k: d.k,
    n: s.n,
    seen,
    by,
    dead,
    shut: shut.length,
    people: new Set(seen.map((c) => c.p)).size,
    // per thousand person-days
    rate: by.map((v, z) => (pt[z] ? (v / pt[z]) * 1000 : 0)),
    cfr: shut.length ? dead / shut.length : 0,
    base: 1 - (1 - (d.cfr * (s.hard ? 1.35 : 1.5)) / s.days) ** s.days,
    pow: d.pow,
    hard: !!s.hard,
    cured: d.cured || 0,
    cap: d.cap || 0,
    lived: (d.lived || []).length,
    drawn: d.pow,
    wake: d.wake,
    ill,
    sickDays: ill.reduce((a, b) => a + b, 0),
    top,
    topDay: prev.indexOf(top) + E.from,
    topN: Math.max(0, ...ill),
    how,
    R,
    disp: seen.length > 11 && va > R && R > 0 ? (R * R) / (va - R) : null,
    linked: links.length,
    gap: links.length ? mean(links.map((c) => c.on - E.cases[c.by].on)) : 0,
    chain: seen.length ? Math.max(...seen.map((c) => depth(c.i))) : 0,
    first,
    most: most && kids[most.i] > 1 ? { n: most.n, z: most.z, on: most.on, v: kids[most.i] } : null,
    ages: [
      [0, 11],
      [12, 54],
      [55, 200],
    ].map(([a, b]) => {
      const l = seen.filter((c) => c.age >= a && c.age <= b);
      return [l.length, l.filter((c) => c.died === 1).length];
    }),
    carry: S.ppl.filter((p) => p.carry && s.carry).length,
    immune: S.ppl.length ? S.ppl.filter((p) => p.im[d.k] > S.day).length / S.ppl.length : 0,
  };
}

export const lineList = (S) =>
  [
    "case,person_id,name,sickness,level,housing,lent_out,during_shelter,age,exposed_day,onset_day,end_day,outcome,route,infector_case",
    ...book(S).cases.map((c, i) =>
      [
        i,
        c.p,
        `"${c.n}"`,
        `"${SK[c.k].n}"`,
        ["Highlands", "Midlands", "Lowlands"][c.z],
        c.h || "",
        c.lent || 0,
        c.ref || 0,
        c.age,
        c.e,
        c.on < 0 ? "" : c.on,
        c.end < 0 ? "" : c.end,
        c.died === 1 ? "died" : c.died ? "died of something else" : c.end < 0 ? "ongoing" : "recovered",
        c.how,
        c.by < 0 ? "" : c.by,
      ].join(","),
    ),
  ].join("\n");

export const dailyList = (S) =>
  [
    "day,pop_highlands,pop_midlands,pop_lowlands,river_foul,gnats,gnats_infected,soiled_food,reservoir",
    ...book(S).pop.map((p, i) => [S.epi.from + i, ...p, ...S.epi.env[i].map((v) => clamp(v, 0, 999) / 100)].join(",")),
  ].join("\n");
