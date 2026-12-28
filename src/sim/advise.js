// Working out a bargain: what each side ends the season with, and terms both of them would take.
import { FL } from "../data/deals.js";
import { inPlay } from "../data/opening.js";
import { now, year } from "./calendar.js";
import { pop } from "./people.js";
import { chose } from "./schemes.js";
import { SEEP, TRICKLE, beds, days, heldBack, live, needF, needW, step } from "./stores.js";
import { both, dry, legal, pk } from "./table.js";

/* what is worth counting between each two */
const LOADS = { "01": "wfoim", "02": "wfty", 12: "fwtyim" };

const between = (S, a, b) =>
  Object.keys(FL).filter((k) => pk(...FL[k].slice(0, 2).sort()) === pk(a, b) && legal(S, k) && inPlay(S, k, FL[k][2]));

/* what a level will have of something when the season ends, if this is what is agreed. Food does not count the harvest */
function endsWith(S, z, g, t) {
  const n = now(S);
  let v = g === "w" && !z ? S.R : S.st[z][g],
    d = 0;
  for (const k in FL) {
    const [a, b, q] = FL[k];
    if (q !== g || !t[k] || !legal(S, k)) continue;
    if (b === z) d += step(S, k, t[k]);
    else if (a === z) d -= step(S, k, t[k]);
  }
  if (g === "f") {
    d -= needF(S, z);
    if (z === 2) d += S.rate ? S.rate.grew : 0.9;
    if (!z) d += live(S, "terr").length * (n.wet ? 0.11 : 0.05);
  }
  if (g === "w") d -= z ? needW(S, z) * (1 - TRICKLE) : needW(S, z) - SEEP;
  const R = S.rate || {},
    made = (R.made || {})[g] || 0,
    used = (R.used || {})[g] || 0;
  if (g === "o") d += z ? -(z === 1 ? used : 0) : R.dug || 0;
  if (g === "i" && z === 1) d += made - used;
  if (g === "m") d += (z === 1 ? made : 0) - ((S.toolDay || [])[z] || 0);
  if (g === "t") d += z === 2 ? (S.rate ? S.rate.cut : 0.8) : z === 1 ? -used : 0;
  if (g === "y") d += z === 2 && S.rate ? S.rate.clay : 0;
  const end = v + d * n.left,
    out = d < 0 && v > 0.9 && v + d * n.left < 0 ? Math.floor(v / -d) : null;
  return { now: v, end: Math.max(0, end), out };
}

export const ledger = (S, z, t, pair) =>
  [...LOADS[pair]].filter((g) => !(g === "w" && now(S).wet)).map((g) => [g, endsWith(S, z, g, t)]);

/* how good a set of terms is for these two, and for nobody else */
function worth(S, a, b, t) {
  const [x, y] = both(S, a, b, t);
  if (!x.ok || !y.ok) return -1e9;
  let v = Math.min(x.v, y.v) * 0.7 + (x.v + y.v) * 0.25;
  const left = now(S).left;
  for (const z of [a, b])
    for (const g of ["f", "w"]) {
      const d = dry(S, z, g, t);
      if (d != null) v -= 3 * (1 - d / left) + 0.8;
    }
  if (!now(S).wet && (t.hm_w || t.hl_w)) {
    // no use agreeing to more water than there is
    const out = needW(S, 0) - SEEP + (t.hm_w ? step(S, "hm_w", t.hm_w) : 0) + (t.hl_w ? step(S, "hl_w", t.hl_w) : 0),
      d = Math.max(0, S.R - heldBack(S)) / Math.max(0.05, out);
    if (d < left) v -= 2 * (1 - d / left);
  }
  // the chain stops wherever it runs out
  if (!a && b === 1 && endsWith(S, 1, "o", t).end < 5) v -= 1.2;
  if (a === 1 && endsWith(S, 1, "t", t).end < 8) v -= 1.4;
  for (const z of [a, b]) {
    if (endsWith(S, z, "m", t).end < 1) v -= 1.2;
    if (z !== 1 && a + b !== 2 && endsWith(S, z, "i", t).end < 2) v -= 0.4;
  }
  // clay is only worth carrying to somebody who has a use for it
  if (t.lm_y) v += S.st[1].y < 10 ? 0.7 : -0.5 * t.lm_y;
  if (t.lh_y) v += S.st[0].y < 12 && !chose(S, "earth") ? 0.4 : -0.5 * t.lh_y;
  if (days(S, 2, "f") < 30) v -= 0.25 * ((t.lm_f || 0) + (t.lh_f || 0));
  for (const k in S.custom) if (FL[k] && !t[k] && legal(S, k)) v -= 2;
  // the things nobody notices until they are missing
  if (t.ml_c) v += 1.6;
  if (t.hl_r) v += 1.4 + (year(S) > 5 ? 0.8 : 0);
  for (const k of ["lh_c", "lm_c", "hm_c", "hl_c"]) if (t[k]) v += 0.5;
  if (t.lm_h && pop(S, 1) > beds(S, 1)) v += 1;
  if (t.hl_k) v += (S.lastFlood || 0) > 0.6 ? 0.8 : -0.8;
  for (const [k, z] of [
    ["mh_m", 0],
    ["ml_m", 2],
  ])
    if (t[k]) v += Math.min(2, t[k]) * (S.tool[z] < 0.6 ? 1.4 : 0.8);
  return v;
}

/* the best terms for the two of them, or null if there are none they would both take. It starts from a few places and
   improves one or two things at a time until nothing helps */
export function suits(S, a, b) {
  const ks = between(S, a, b),
    top = (k) => FL[k][5] || 3,
    // with no agreement yet, the nearest thing to one
    score = (t) => {
      const v = worth(S, a, b, t);
      if (v > -1e8) return v;
      const [x, y] = both(S, a, b, t);
      return -100 + Math.min(0, x.v) + Math.min(0, y.v) - (x.ok ? 0 : 1) - (y.ok ? 0 : 1);
    };
  let best = null,
    bv = -50;
  for (const from of [null, 0, 1, 2]) {
    const t = { ...S.sit.terms };
    if (from != null) for (const k of ks) t[k] = Math.min(top(k), from);
    let v = score(t);
    for (let go = 1, n = 0; go && n < 12; n++) {
      go = 0;
      let to = null;
      const tryIt = (o) => {
        const w = score({ ...t, ...o });
        if (w > v + 1e-6) {
          v = w;
          to = o;
        }
      };
      ks.forEach((k, i) => {
        for (let u = 0; u <= top(k); u++) {
          if (u !== t[k]) tryIt({ [k]: u });
          for (const q of ks.slice(i + 1))
            for (const e of [-1, 1])
              if (u !== t[k] && t[q] + e >= 0 && t[q] + e <= top(q)) tryIt({ [k]: u, [q]: t[q] + e });
        }
      });
      if (to) {
        Object.assign(t, to);
        go = 1;
      }
    }
    if (v > bv) {
      bv = v;
      best = Object.fromEntries(ks.map((k) => [k, t[k] || 0]));
    }
  }
  return best;
}

/* would they both still shake, with this one thing changed */
export const takes = (S, a, b, t, k, u) => both(S, a, b, { ...t, [k]: u }).every((v) => v.ok);
