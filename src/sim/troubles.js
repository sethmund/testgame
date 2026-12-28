// Troubles and what gets done about them. There is one crew in the canyon, so one thing at a time.
import { NM, THE } from "../data/levels.js";
import { isOpen } from "../data/opening.js";
import { TROUBLES, WAYS } from "../data/troubles.js";
import { CAL, year } from "./calendar.js";
import { grown, pop, ppl } from "./people.js";
import { days, live } from "./stores.js";
import { T, say } from "./trust.js";
import { clamp } from "./util.js";
import { TRADES } from "./work.js";

/* what everybody already knew how to build, and what turns up once there is time for it */
const OLD = ["home", "shed", "field", "pit", "mine", "smelt", "forge", "works", "gate"];
const LATER = ["terr", "hall", "fire"];

export const chose = (S, k) => S.ideas.done.includes(k);

export const known = (S, k) =>
  OLD.includes(k) || (LATER.includes(k) && S.ci > 1) || S.ideas.done.some((w) => (WAYS[w].gives || []).includes(k));

/* the troubles nobody has done anything about, oldest first */
export const openT = (S) =>
  Object.keys(S.ideas.open)
    .filter((id) => !S.ideas.who[id] && !(S.ideas.on && WAYS[S.ideas.on.k].id === id))
    .sort((a, b) => S.ideas.open[a] - S.ideas.open[b]);

export const cantDo = (S, k) => {
  const w = WAYS[k],
    s = S.st[w.z];
  return S.ideas.on
    ? "The crew is busy with something else"
    : S.away[w.z]
      ? `${NM[w.z]} are not talking to you`
      : s.t < w.t
        ? `Takes ${w.t} timber. The ${NM[w.z]} have ${s.t | 0}`
        : s.i < (w.i || 0)
          ? `Takes ${w.i} iron. The ${NM[w.z]} have ${s.i | 0}`
          : "";
};

export function settle(S, k) {
  if (cantDo(S, k) || !openT(S).includes(WAYS[k].id)) return false;
  const w = WAYS[k];
  S.st[w.z].t -= w.t;
  S.st[w.z].i -= w.i || 0;
  S.ideas.on = { k, left: w.d, all: w.d };
  if (S.ideas.pitch === w.id) S.ideas.pitch = null;
  // they mind the moment it is decided, not the day it is finished
  if (w.tr) w.tr.forEach((v, z) => v && T(S, z, v));
  return true;
}

/* does it matter which season it lands in: what will have changed by the time it is done */
export const readyBy = (S, d) => {
  let c = S.ci,
    end = S.day + d;
  while (CAL[c].s + CAL[c].n < end) c++;
  return c === S.ci
    ? ""
    : CAL[c].wet
      ? CAL[S.ci].wet
        ? "After the dry"
        : "After the rain starts"
      : CAL[S.ci].wet
        ? "After the rain stops"
        : "Next dry";
};

export function thinking(S) {
  const I = S.ideas,
    o = I.on;
  if (o) {
    const z = WAYS[o.k].z;
    o.left -=
      clamp(0.62 + S.tr[z] * 0.007, 0.65, 1.2) * (S.hz[z] > 0.2 || S.th[z] > 0.2 ? 0.5 : 1) * (1 + 0.2 * S.ahead);
    if (o.left <= 0) {
      const w = WAYS[o.k],
        p = ppl(S, w.by).filter(grown)[0];
      I.on = null;
      I.done.push(o.k);
      I.who[w.id] = { k: o.k, n: p ? p.n : "Somebody", y: year(S) };
      I.fresh.push(o.k);
      // whatever they think of the way it was done, something was done
      T(S, w.z, 4);
      T(S, w.by, 3);
      if (o.k === "nurse") S.m.care *= 0.67;
      if (o.k === "ditch") {
        S.nomarsh = S.foulup = 1;
        S.pools = 0;
        S.m.f *= 1.12;
      }
      say(S, `${w.n}: it is done.`, "good", w.z);
    }
  }
  // left alone, they get to be your fault
  for (const id of openT(S)) if (S.day > I.open[id] + 75) T(S, TROUBLES[id].z, -0.014);
  if (!isOpen(S, "ideas") || I.pitch || S.day < I.next) return;
  const id = Object.keys(TROUBLES).find(
    (id) => I.open[id] == null && (TROUBLES[id].z === 1 || isOpen(S, "levels")) && TROUBLES[id].when(S),
  );
  if (!id) return;
  I.open[id] = S.day;
  I.pitch = id;
  I.next = S.day + 16;
}

/* what the ways cost, every day, for good */
export function upkeep(S) {
  const burn = (z, v) => (S.st[z].t = Math.max(0, S.st[z].t - v));
  if (chose(S, "hearth")) burn(1, 0.055 * TRADES.reduce((a, k) => a + live(S, k).length, 0));
  if (chose(S, "smoke")) for (let z = 0; z < 3; z++) burn(z, 0.03 * live(S, "shed", z).length);
  if (chose(S, "smudge")) burn(2, 0.02 * live(S, "home", 2).length);
  if (chose(S, "watch"))
    for (const n of [0, 1]) {
      const bad = [n, n + 1].map(
          (z) => S.ppl.filter((p) => p.z === z && p.ill && p.ill.up).length / Math.max(8, pop(S, z)),
        ),
        m = Math.max(...bad),
        // nobody keeps a gate shut on an empty stomach
        short = [n, n + 1].some((z) => days(S, z, "f") < 7);
      if (!S.shutR[n] && m > 0.17 && !short && !(S.letBe > S.day)) {
        S.shutR[n] = 2;
        say(S, `Too many in bed. The steps between ${THE[n]} and ${THE[n + 1]} are shut.`, "bad");
      } else if (S.shutR[n] === 2 && (m < 0.08 || short)) S.shutR[n] = 0;
    }
}

/* everyone has heard the introduction. The trouble itself does not go anywhere */
export const later = (S) => (S.ideas.pitch = null);
