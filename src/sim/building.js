// Where things can go, what they cost, putting them up and pulling them down.
import { B } from "../data/buildings.js";
import { THE } from "../data/levels.js";
import { year } from "./calendar.js";
import { BRIDGE, FALL, H, L, MARSH, ROAD, ROCK, SANDS, W, WATER, at, hi, lake, zone } from "./land.js";
import { settleHomes } from "./people.js";
import { live } from "./stores.js";
import { T, say } from "./trust.js";
import { cap } from "./util.js";

export function bad(S, k, x, y) {
  const d = B[k],
    r = d.s,
    t0 = at(x, y);
  if (x < 1.5 || y < 2.5 || x > W - 1.5 || y > H - 1) return "Off the edge";
  if (d.z != null && zone(x, y) !== d.z) return `Only in ${THE[d.z]}`;
  for (const [a, b] of [
    [0, 0],
    [-r * 0.75, 0],
    [r * 0.75, 0],
    [0, -r * 0.6],
    [0, r * 0.4],
  ]) {
    const X = x + a,
      Y = y + b,
      t = at(X, Y);
    if (t === BRIDGE || t === ROAD) return "Leave the road clear";
    if (t === WATER || t === FALL) return "That is the river";
    if (lake(X, Y, 1.05)) return "The reservoir comes up this far";
    if (t === MARSH) return "That is marsh";
    if (t === SANDS) return "Nothing holds in that sand";
    if (t === ROCK) return "That is the desert, up top";
    if (hi(X, Y) >= 8) return "That is rock";
  }
  if (d.water) {
    let ok = 0;
    for (let i = -3; i <= 3; i++) if (at(x + i, y) === WATER) ok = 1;
    if (!ok) return "It has to be beside the river";
  }
  for (const b of S.b)
    if (B[b.k].s && Math.abs(b.x - x) < (B[b.k].s + r) * 0.86 && Math.abs(b.y - y) < (B[b.k].s + r) * 0.7)
      return "Something is there";
  return "";
}

export const lvOf = (k, x, y) => (B[k].z != null ? B[k].z : zone(x, y));

export const cant = (S, k, z) => {
  const d = B[k];
  return year(S) < d.y - (S.ahead || 0)
    ? "Not yet"
    : d.need && !live(S, d.need).length
      ? `Needs a ${B[d.need].n.toLowerCase()} first`
      : S.st[z].t < d.t
        ? `${cap(THE[z])} have ${S.st[z].t | 0} timber, and it takes ${d.t}`
        : S.st[z].i < (d.i || 0)
          ? `${cap(THE[z])} have ${S.st[z].i | 0} iron, and it takes ${d.i}`
          : "";
};

export function build(S, k, x, y, free) {
  const d = B[k],
    z = lvOf(k, x, y);
  if (!free) {
    if (cant(S, k, z) || (k !== "dam" && bad(S, k, x, y))) return null;
    S.st[z].t -= d.t;
    S.st[z].i -= d.i || 0;
  }
  if (k === "dam") {
    S.cap += 75;
    S.dams++;
    T(S, 2, -2);
    say(S, "The wall is higher. The Lowlands counted the courses.");
    return {
      k,
    };
  }
  const b = {
    id: S.id++,
    k,
    x,
    y,
    z,
    work: free ? 0 : 7,
    all: 7,
  };
  S.b.push(b);
  for (const t of L.trees) if (!S.cut.includes(t.id) && Math.hypot(t.x - x, t.y - y) < d.s + 1) S.cut.push(t.id);
  return b;
}

export const raze = (S, id) => {
  const b = S.b.find((b) => b.id === id);
  if (!b || B[b.k].no) return false;
  S.b.splice(S.b.indexOf(b), 1);
  S.st[b.z].t += Math.floor(B[b.k].t / 3);
  settleHomes(S);
  return true;
};

export const putNear = (S, k, x, y) => {
  for (let q = 0; q < 9; q += 0.5)
    for (let a = 0; a < 14; a++) {
      const X = x + Math.cos(a * 0.45) * q,
        Y = y + Math.sin(a * 0.45) * q;
      if (!bad(S, k, X, Y)) {
        build(S, k, X, Y, 1);
        return;
      }
    }
};
