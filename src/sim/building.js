// Where things can go, what they cost, putting them up and pulling them down.
import { B } from "../data/buildings.js";
import { THE } from "../data/levels.js";
import {
  BRIDGE,
  DAM,
  FALL,
  FALLS,
  H,
  L,
  MARSH,
  ROAD,
  ROCK,
  SANDS,
  W,
  WATER,
  at,
  canWalk,
  clay,
  fast,
  half,
  hi,
  lake,
  lakeV,
  riv,
  stone,
  zone,
} from "./land.js";
import { pop, settleHomes } from "./people.js";
import { beds, live, sleeps } from "./stores.js";
import { chose, known } from "./troubles.js";
import { T, say } from "./trust.js";
import { and, cap, rnd } from "./util.js";
import { TRADES } from "./work.js";

/* a wheel stands on the bank, wherever along it you point */
export const bankAt = (x, y) => riv(y) + (x < riv(y) ? -1 : 1) * (half(y) + 0.15);

const REACH = 5.2;

/* which works each wheel is turning: the two nearest, oldest wheel first */
function gearing(S) {
  for (const b of S.b) if (b.by) b.by = 0;
  for (const w of live(S, "wheel"))
    S.b
      .filter((b) => (B[b.k].turned || TRADES.includes(b.k)) && !b.by && Math.hypot(b.x - w.x, b.y - w.y) < REACH)
      .sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y))
      .slice(0, 2)
      .forEach((b) => (b.by = w.id));
}

const wheelBad = (S, x, y) => {
  if (y < DAM + 0.5) return "Too steep, too many rocks. It would be matchwood by morning";
  if (y > FALLS) return "Too lazy. The river hardly bothers to move down here";
  if (!fast(y)) return "Too close to the falls";
  if (Math.abs(x - riv(y)) > half(y) + 2.4) return "It has to stand in the river";
  for (let q = -1; q <= 1; q++) if (at(riv(y), y + q) === BRIDGE) return "Leave the bridge clear";
  const X = bankAt(x, y);
  for (const b of S.b)
    if (
      b.k === "wheel"
        ? Math.hypot(b.x - X, b.y - y) < 4
        : Math.abs(b.x - X) < B[b.k].s * 0.8 && Math.abs(b.y - y) < B[b.k].s * 0.8
    )
      return b.k === "wheel" ? "The other wheel has already taken the push out of it" : "Something is there";
  return "";
};

export function bad(S, k, x, y) {
  const d = B[k],
    r = d.s;
  if (k === "wheel") return wheelBad(S, x, y);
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
    if (t === BRIDGE || t === ROAD) return "Leave the way clear";
    if (t === WATER || t === FALL) return "That is the river";
    if (lake(X, Y, lakeV(S.cap) + 0.03)) return "The reservoir comes up this far";
    if (t === MARSH) return "That is marsh";
    if (t === SANDS) return "Nothing holds in that sand";
    if (t === ROCK) return "That is the desert, up top";
    if (hi(X, Y) >= 8 || (stone(X, Y) && k !== "terr" && k !== "mine")) return "That is bare rock";
  }
  if (!canWalk(x, y, S.cap)) return "There is no way to get to it";
  if (d.clay && !clay(x, y)) return "There is no clay here. It is in the red ground by the marsh";
  if (
    d.turned &&
    !chose(S, "hearth") &&
    !S.b.some(
      (w) =>
        w.k === "wheel" && Math.hypot(w.x - x, w.y - y) < REACH - 0.2 && S.b.filter((b) => b.by === w.id).length < 2,
    )
  )
    return "No wheel near enough with any push to spare";
  for (const b of S.b)
    if (
      B[b.k].s &&
      b.k !== "shack" &&
      Math.abs(b.x - x) < (B[b.k].s + r) * 0.86 &&
      Math.abs(b.y - y) < (B[b.k].s + r) * 0.7
    )
      return "Something is there";
  return "";
}

export const lvOf = (k, x, y) => (B[k].z != null ? B[k].z : zone(x, y));

/* what the water would cover if the dam went up one more course */
export const drowns = (S) => {
  const v = lakeV(S.cap + 60);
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
  if (k === "dam" && S.cap >= 420) return "The water is up to the walls";
  return !known(S, k)
    ? "Not yet"
    : d.turned && !chose(S, "hearth") && !S.b.some((b) => b.k === "wheel")
      ? "Needs a water wheel first"
      : d.need && !live(S, d.need).length
        ? `Needs a ${B[d.need].n.toLowerCase()} first`
        : S.st[z].t < d.t
          ? `${cap(THE[z])} have ${S.st[z].t | 0} timber, and it takes ${d.t}`
          : S.st[z].i < (d.i || 0)
            ? `${cap(THE[z])} have ${S.st[z].i | 0} iron, and it takes ${d.i}`
            : "";
};

/* nobody waits to be given a bed for ever. They find some boards and a gap */
export function squat(S) {
  const over = pop(S, 1) - S.b.reduce((a, b) => a + (b.z === 1 && !(b.work > 0) ? sleeps(S, b) : 0), 0),
    l = S.b.filter((b) => b.k === "shack");
  if (over > 0) {
    const at = room(S, "shack", 1).filter(
      ([x, y]) => !l.some((b) => Math.abs(b.x - x) < 1.45 && Math.abs(b.y - y) < 1.25),
    );
    if (!at.length) return;
    // as near to the work as they can get
    const w = S.b.filter((b) => b.z === 1 && (B[b.k].jobs || B[b.k].beds)),
      far = ([x, y]) => Math.min(9, ...w.map((b) => Math.hypot(b.x - x, b.y - y))),
      best = at.map((p) => [far(p) + rnd(S) * 1.6, p]).sort((a, b) => a[0] - b[0])[0][1];
    build(S, "shack", best[0], best[1], 1);
    if (!l.length)
      say(
        S,
        "Somebody has put up a shack in the Midlands. Nobody gave them leave to. Nobody has a bed for them either.",
        "bad",
        1,
      );
  } else if (l.length && beds(S, 1) >= pop(S, 1) + 2) {
    raze(S, l[0].id);
  }
}

/* every spot it could go, as [x, y]. Kept until something is built, comes down or goes under */
let roomFor = "",
  roomIs = [];
export function room(S, k, z) {
  const key = `${k}${z}${S.cap}|${S.b.map((b) => b.id + "." + (b.by || 0)).join()}`;
  if (key === roomFor) return roomIs;
  roomFor = key;
  roomIs = [];
  for (let y = 3; y < H - 1; y += 0.5)
    if (k === "wheel") for (const e of [-1, 1]) wheelBad(S, riv(y) + e, y) || roomIs.push([bankAt(riv(y) + e, y), y]);
    else for (let x = 2; x < W - 1; x += 0.5) if (zone(x, y) === z && !bad(S, k, x, y)) roomIs.push([x, y]);
  return roomIs;
}

export function build(S, k, x, y, free) {
  if (k === "wheel") x = bankAt(x, y);
  const d = B[k],
    z = lvOf(k, x, y);
  if (!free) {
    if (cant(S, k, z) || (k !== "dam" && bad(S, k, x, y))) return null;
    S.st[z].t -= d.t;
    S.st[z].i -= d.i || 0;
  }
  if (k === "dam") {
    const lost = drowns(S);
    S.cap += 60;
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
  // a shack is not worth asking about. It comes down, and they put it up again somewhere worse
  if (k !== "shack")
    S.b = S.b.filter(
      (q) =>
        q.k !== "shack" || Math.abs(q.x - x) > (B.shack.s + d.s) * 0.86 || Math.abs(q.y - y) > (B.shack.s + d.s) * 0.7,
    );
  S.b.push(b);
  settleHomes(S);
  gearing(S);
  // everybody agrees there should be one. Nobody agrees where
  if (k === "pit" && !free) T(S, z, -1.5);
  // whatever was standing there is timber now
  for (const t of L.trees)
    if (!S.cut.includes(t.id) && Math.hypot(t.x - x, t.y - y) < d.s + 1) {
      S.cut.push(t.id);
      if (!free) S.st[z].t += 2;
    }
  return b;
}

/* what goes with it, when it is not only timber */
const LOSES = {
  graves: (S) => {
    for (let z = 0; z < 3; z++) T(S, z, S.dead.length ? -9 : 0);
    if (S.dead.length) say(S, "You had the graves dug over. Nobody has said a word to you since.", "bad");
  },
  engine: (S, b) => {
    const [k, v] = [
      ["i", 2],
      ["k", 1.5],
      ["f", 1.25],
    ][b.z];
    S.m[k] /= v;
    T(S, b.z, -7);
  },
  pump: (S) => {
    S.spring = 0;
    T(S, 2, -9);
    T(S, 0, 3);
  },
  lord: (S) => {
    S.tribute = 0;
    S.st[2].f *= 0.6;
    T(S, 2, -3);
    say(S, "The riders took down their post and helped themselves on the way out.", "bad");
  },
  wall: (S) => T(S, 2, -3),
  gate: (S) => {
    T(S, 2, -3);
    say(S, "The gate is down. Whoever comes in now, comes in.", "bad");
  },
};

/* anything can come down. Whoever lived there squeezes in somewhere else, or sleeps outside */
export const raze = (S, id) => {
  const b = S.b.find((b) => b.id === id);
  if (!b) return false;
  const full = S.ppl.filter((p) => p.home === id).length;
  S.b.splice(S.b.indexOf(b), 1);
  S.st[b.z].t += b.work > 0 ? B[b.k].t || 0 : Math.floor((B[b.k].t || 0) / 2);
  if (b.work > 0) S.st[b.z].i += B[b.k].i || 0;
  if (LOSES[b.k]) LOSES[b.k](S, b);
  settleHomes(S);
  if (full && b.k !== "shack") {
    const out = pop(S, b.z) > beds(S, b.z);
    T(S, b.z, out ? -4 : -1);
    if (out) say(S, `${cap(THE[b.z])} have more people than beds now.`, "bad");
  }
  gearing(S);
  return true;
};

/* one course off the wall */
export const lower = (S) => {
  if (S.cap < 120) return false;
  S.cap -= 60;
  S.dams--;
  S.R = Math.min(S.R, S.cap);
  S.st[0].t += B.dam.t / 2;
  T(S, 0, -4);
  T(S, 2, 3);
  say(S, "A course came off the wall. The Lowlands counted that too.");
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
