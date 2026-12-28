// Trust, grudges, beliefs and the story log.
import { NM } from "../data/levels.js";
import { SK } from "../data/sicknesses.js";
import { wet, year } from "./calendar.js";
import { beds, days } from "./stores.js";
import { clamp, rnd } from "./util.js";

export const belief = (S, z) => {
  const b = S.bel[z];
  return b[0] >= b[1] && b[0] >= b[2] ? 0 : b[1] >= b[2] ? 1 : 2;
};

/* whose news it is: the level somebody names first, unless they say */
const whose = (text) => {
  const l = NM.map((n, z) => [text.indexOf(n), z])
    .filter((a) => a[0] >= 0)
    .sort((a, b) => a[0] - b[0]);
  return l.length && l.length < 3 ? l[0][1] : -1;
};

export function say(S, text, kind = "", z = whose(text)) {
  S.log.unshift({
    d: S.day | 0,
    ci: S.ci,
    text,
    kind,
    z,
  });
  if (S.log.length > 160) S.log.pop();
  if (kind !== "quiet") {
    S.news.push({
      text,
      kind,
      z,
      t: S.day,
    });
    if (S.news.length > 4) S.news.shift();
  }
}

export const T = (S, z, v) => {
  S.tr[z] = clamp(S.tr[z] + v, 0, 100);
};

export const reg = (S, a, b, v) => {
  S.reg[a][b] = clamp(S.reg[a][b] + v, -5, 5);
};

export const see = (S, v) => {
  S.aware = Math.min(100, S.aware + v * (1.15 - S.aware / 100));
};

/* people decide what it was from whatever they saw. They are wrong about half the time */
export function witness(S, p, d, v) {
  const right = SK[d.k].bel,
    b = rnd(S) < 0.55 ? right : S.lastCame > S.day - 50 && rnd(S) < 0.6 ? 1 : (rnd(S) * 3) | 0,
    B0 = S.bel[p.z];
  B0[b] += 0.035 * v;
  const s = B0[0] + B0[1] + B0[2];
  for (let i = 0; i < 3; i++) B0[i] /= s;
}

export function moods(S, P, sickn) {
  for (let z = 0; z < 3; z++) {
    let g = (51 - S.tr[z]) * 0.0068;
    if (S.hz[z] > 0.1) g -= 0.5 * S.hz[z];
    if (S.th[z] > 0.1) g -= 0.65 * S.th[z];
    g -= Math.min(0.15, (sickn[z] / Math.max(6, P[z])) * 0.55);
    if (beds(S, z) < P[z]) g -= Math.min(0.12, (P[z] - beds(S, z)) * 0.018);
    if (z && S.th[z] > 0.12 && S.shutAt === S.ci) {
      g -= 0.55;
      reg(S, z, 0, -0.07);
      reg(S, 0, z, -0.03);
    }
    if (z && S.muck[z] > 0.4) g -= (S.muck[z] - 0.4) * 0.14;
    if (z === 2 && S.foul[2] > 0.3) g -= (S.foul[2] - 0.3) * 0.11;
    if (S.tool[z] < 0.4) g -= 0.03;
    if (z === 0) {
      if (S.R < S.cap * 0.2 && !wet(S)) g -= 0.12;
      if (S.moved && (S.moved.hl_w || S.moved.hm_w) && !S.custom.hl_w) g -= 0.012;
    }
    if (z && !wet(S) && days(S, z, "w") < 8) g -= 0.06;
    T(
      S,
      z,
      g < 0 ? g * ([0.4, 0.44, 0.48, 0.52, 0.56, 0.6, 0.64, 0.68, 0.72, 0.76, 0.8][(year(S) - 1) | 0] || 0.84) : g,
    );
  }
}
