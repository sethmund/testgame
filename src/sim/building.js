// Where things can go, what they cost, putting them up and pulling them down.
import { B } from "../data/buildings.js";
import { THE } from "../data/levels.js";
import { year } from "./calendar.js";
import {
  BRIDGE,
  FALL,
  H,
  L,
  MARSH,
  ROAD,
  ROCK,
  SANDS,
  W,
  WATER,
  at,
  clay,
  hi,
  lake,
  lakeV,
  stone,
  zone,
} from "./land.js";
import { settleHomes } from "./people.js";
import { live } from "./stores.js";
import { T, say } from "./trust.js";
import { and, cap } from "./util.js";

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
    if (lake(X, Y, lakeV(S.cap) + 0.03)) return "The reservoir comes up this far";
    if (t === MARSH) return "That is marsh";
    if (t === SANDS) return "Nothing holds in that sand";
    if (t === ROCK) return "That is the desert, up top";
    if (hi(X, Y) >= 8 || (stone(X, Y) && k !== "terr" && k !== "mine")) return "That is bare rock";
  }
  if (d.clay && !clay(x, y)) return "There is no clay here. It is in the red ground by the marsh";
  if (S.day > 0 && d.not === zone(x, y)) return "No room for cabins here. They build in brick";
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

/* what the water would cover if the dam went up one more course */
export const drowns = (S) => {
  const v = lakeV(S.cap + 75);
  return S.b.filter((b) => b.z === 0 && !B[b.k].no && lake(b.x, b.y, v));
};

/* brick needs clay, and clay only comes up the ramp with the timber */
const noClay = (S, d) =>
  (d.need === "clay" || d.need === "kiln") &&
  (!live(S, "clay").length
    ? "Needs a clay pit in the Lowlands first"
    : !S.terms.lm_t && "Needs clay first. The Lowlands send it up with the timber");

export const cant = (S, k, z) => {
  const d = B[k];
  if (noClay(S, d)) return noClay(S, d);
  if (k === "dam" && S.cap >= 465) return "The water is up to the walls";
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
    const lost = drowns(S);
    S.cap += 75;
    S.dams++;
    T(S, 2, -2);
    T(S, 0, -2 - 3 * lost.length);
    for (const b of lost) {
      S.b.splice(S.b.indexOf(b), 1);
      S.st[0].t += Math.floor(B[b.k].t / 2);
    }
    settleHomes(S);
    say(
      S,
      lost.length
        ? `The wall is higher. ${and(lost.map((b) => "a " + B[b.k].n.toLowerCase()))} went under in the Highlands.`.replace(
            /\. a /,
            ". A ",
          )
        : "The wall is higher. The Lowlands counted the courses.",
      lost.length ? "bad" : "",
    );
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
  // everybody agrees there should be one. Nobody agrees where
  if (k === "pit" && !free) T(S, z, -1.5);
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
