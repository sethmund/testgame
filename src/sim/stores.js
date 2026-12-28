// Food, water, beds, and how fast they go.
import { B } from "../data/buildings.js";
import { FL } from "../data/deals.js";
import { pop } from "./people.js";
import { belief } from "./trust.js";
import { at3, clamp } from "./util.js";

export const live = (S, k, z) => S.b.filter((b) => b.k === k && !(b.work > 0) && (z == null || b.z === z));

export const needF = (S, z) => {
  let n = 0;
  for (const p of S.ppl) if (p.z === z) n += p.age < 12 ? 0.032 : 0.046;
  return n;
};

export const pops = (S) => at3((z) => pop(S, z));

export const needW = (S, z) => pop(S, z) * 0.037 * (belief(S, z) === 0 ? 1.15 : 1);

export const days = (S, z, g) =>
  g === "f"
    ? S.st[z].f / Math.max(0.05, needF(S, z))
    : g === "w"
      ? (z ? S.st[z].w : S.R) / Math.max(0.05, needW(S, z))
      : S.st[z][g];

export const capW = (S, z) => 14 + pop(S, z) * 0.6 + live(S, "cist", z).length * 22;

export const capF = (S, z) => [12, 14, 80][z] + live(S, "shed", z).length * 30 + live(S, "gran", z).length * 90;

/* what the streams still bring down when it is not raining, less what the sun takes */
export const SEEP = 0.7;
/* and what runs past the wall whatever anybody agreed. Nobody lives well on it, but they live */
export const TRICKLE = 0.4;

/* how many it sleeps */
export const sleeps = (S, b) => B[b.k].beds || 0;

/* proper ones. A shack keeps the rain off, and nobody calls it a bed */
export const beds = (S, z) =>
  S.b.reduce((a, b) => a + (b.z === z && b.k !== "shack" && !(b.work > 0) ? sleeps(S, b) : 0), 0);

/* what the Highlands keep behind the wall whatever was agreed. The less they know, the more they keep */
export const heldBack = (S) =>
  S.cap *
  clamp(0.47 - S.aware / 190, 0.04, 0.47) *
  (S.custom.hl_w || S.custom.hm_w ? 0.7 : 1) *
  // whoever built the wall holds the water
  (S.work && S.work.k === "wall" && S.work.p > 0.4 ? 1.35 : 1) *
  (S.owed && S.owed.water > S.day ? 0.45 : 1);

export const step = (S, k, u) => {
  const [a, b, g] = FL[k];
  return (
    u *
    (g === "f"
      ? Math.max(0.12, needF(S, b) * 0.68)
      : g === "w"
        ? needW(S, b) * 0.5
        : g === "o"
          ? 0.22 + pops(S).reduce((a, v) => a + v, 0) * 0.0075
          : g === "m"
            ? pop(S, b) * 0.0062
            : g === "i"
              ? 0.05 + pop(S, b) * 0.0022
              : g === "y"
                ? 0.075
                : g === "t"
                  ? (0.42 + pop(S, b) * (b === 1 ? 0.009 : 0.004)) * (S.st[2].t > 45 ? 1.6 : 1)
                  : 0) *
    // a load only gets there as well as the track lets it
    (g === "w" ? 1 : (S.haul[a < b ? `${a}${b}` : `${b}${a}`] ?? 1))
  );
};

export const spare = (S) => at3((z) => Math.max(0, beds(S, z) - pop(S, z)));
