// The canyon's own records: who was here, what was made, and where it went. One page a year.
import { B } from "../data/buildings.js";
import { year } from "./calendar.js";

const three = () => [{}, {}, {}];
const page = (S) => {
  const y = year(S);
  return (S.book[y] = S.book[y] || {
    y,
    from: S.day | 0,
    made: three(),
    used: three(),
    lost: three(),
    flood: three(),
    sent: {},
    born: [0, 0, 0],
    baby: [0, 0, 0],
    came: [0, 0, 0],
    moved: 0,
    lent: 0,
    died: {},
    diedZ: [0, 0, 0],
    stood: null,
  });
};

const note = (what) => (S, z, g, n) => {
  if (!(n > 0)) return;
  const o = page(S)[what][z];
  o[g] = (o[g] || 0) + n;
};
export const yields = note("made");
export const spend = note("used");
export const lostTo = note("lost");
export const washed = note("flood");

export const ships = (S, a, b, g, n) => {
  if (!(n > 0)) return;
  const o = page(S).sent,
    k = `${a}${b}${g}`;
  o[k] = (o[k] || 0) + n;
};

export const count = (S, what, z, n = 1) => {
  const p = page(S);
  if (z == null) p[what] += n;
  else p[what][z] += n;
};

export const buried = (S, p, why) => {
  const o = page(S);
  o.died[why] = (o.died[why] || 0) + 1;
  o.diedZ[p.z]++;
  if (p.age < 2) o.baby[p.z]++;
};

/* where somebody sleeps, for the census */
export const houseOf = (S, p) => {
  const h = S.b.find((b) => b.id === p.home);
  return h && !(h.work > 0) && B[h.k].beds ? h.k : "none";
};

export const AGES = [
  ["Under 2", 0, 1],
  ["2 to 11", 2, 11],
  ["12 to 29", 12, 29],
  ["30 to 54", 30, 54],
  ["55 and over", 55, 200],
];

/* how things stood. Written over every day, so the last day of the year is what is left */
export function census(S) {
  const p = page(S),
    pop = [0, 0, 0],
    age = AGES.map(() => 0),
    ageZ = [0, 1, 2].map(() => AGES.map(() => 0)),
    home = {};
  for (const q of S.ppl) {
    pop[q.z]++;
    const a = AGES.findIndex((r) => q.age <= r[2]),
      h = houseOf(S, q);
    age[a]++;
    ageZ[q.z][a]++;
    home[h] = (home[h] || 0) + 1;
  }
  p.stood = {
    d: S.day | 0,
    pop,
    age,
    ageZ,
    home,
    st: S.st.map((s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, Math.round(v)]))),
    R: S.R | 0,
    tr: S.tr.map((v) => v | 0),
  };
}

export const pages = (S) => Object.values(S.book || {}).filter((p) => p.stood);
