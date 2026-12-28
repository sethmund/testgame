// What it costs to keep what you have. The bigger the canyon, the more of it falls down every day.
import { HABITS } from "../data/sicknesses.js";
import { spend } from "./book.js";
import { chose } from "./schemes.js";
import { live, pops } from "./stores.js";
import { clamp } from "./util.js";
import { TRADES } from "./work.js";

/* what each level needs every day to stand still: timber, clay, iron */
function wants(S) {
  const n = (k, z) => live(S, k, z).length,
    out = [
      { t: 0, y: 0, i: 0 },
      { t: 0, y: 0, i: 0 },
      { t: 0, y: 0, i: 0 },
    ];
  for (let z = 0; z < 3; z++) out[z].t += 0.006 * (n("home", z) + n("tall", z) * 2 + n("shed", z) + n("gran", z) * 2);
  if (chose(S, "prop")) out[0].t += 0.035 * n("mine");
  if (chose(S, "core")) out[0].y += 0.018 * S.dams;
  if (S.dams) out[0].i += 0.007 * S.dams;
  const fires = TRADES.reduce((a, k) => a + n(k), 0);
  out[1].y += 0.009 * fires + 0.003 * n("row");
  out[1].i += 0.012 * n("wheel");
  if (chose(S, "lined")) out[1].y += 0.012;
  out[2].t += 0.022 * n("stilt");
  if (chose(S, "bank")) out[2].t += 0.02;
  return out;
}

/* pays for it. A level that cannot works slower, and what it did not mend leaks */
export function keepUp(S) {
  const w = wants(S);
  S.short0 = S.short0 || [0, 0, 0];
  for (let z = 0; z < 3; z++) {
    let need = 0,
      got = 0;
    for (const g in w[z]) {
      const v = w[z][g],
        has = Math.min(v, S.st[z][g]);
      S.st[z][g] -= has;
      spend(S, z, g, has);
      need += v * (g === "t" ? 1 : 2);
      got += has * (g === "t" ? 1 : 2);
    }
    const to = need > 0.01 ? 1 - got / need : 0;
    S.short0[z] = clamp(S.short0[z] + (to - S.short0[z]) * 0.03, 0, 1);
  }
}

/* what people do because somebody's grandmother did. Every level pays for its own share */
export function habits(S) {
  S.kept0 = {};
  for (const k in S.habit) {
    const h = HABITS[k];
    if (!S.habit[k] || !h) continue;
    let ok = 0;
    const P = pops(S),
      all = Math.max(1, P[0] + P[1] + P[2]);
    for (let z = 0; z < 3; z++) {
      const v = (h.v * P[z]) / 10,
        has = Math.min(v, S.st[z][h.g]);
      S.st[z][h.g] -= has;
      spend(S, z, h.g, has);
      ok += (P[z] / all) * (v > 0 ? has / v : 1);
    }
    S.kept0[k] = ok;
  }
}

/* how much of a sickness gets past the habit for it */
export const past = (S, k) => 1 - 0.78 * ((S.kept0 && S.kept0[k]) || 0);
