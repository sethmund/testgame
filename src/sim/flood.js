// Storms, floods, and everything the river does to whoever is standing in it.
import { B } from "../data/buildings.js";
import { lostTo, washed } from "./book.js";
import { CAL } from "./calendar.js";
import { lie } from "./land.js";
import { die, pop, ppl, settleHomes } from "./people.js";
import { chose } from "./schemes.js";
import { beds, capF, live, needF } from "./stores.js";
import { T, reg, say, see } from "./trust.js";
import { clamp, rnd } from "./util.js";

/* every year the river comes up. How far is another matter. Once, somewhere in years seven to nine, it takes everything */
export function storms(S) {
  const c = CAL[S.ci],
    y = c.y,
    n = y < 3 ? 1 : 2,
    l = Array.from({ length: n }, (_, i) => ({
      d: c.s + Math.round(c.n * (y === 1 ? 0.9 : 0.35 + (0.5 * (i + rnd(S) * 0.8)) / n)),
      v: y === 1 ? 20 : 15 + y * 3.4 + rnd(S) * rnd(S) * (20 + y * 3),
    }));
  if (y === S.great) {
    l[n - 1].v = 150;
    l[n - 1].great = 1;
  }
  S.storms = l;
  S.rain = 0.85 + rnd(S) * 0.35 - 0.022 * y;
}

/* what the great work is worth when the water comes, half finished or not */
const workDone = (S, k) => (S.work && S.work.k === k ? Math.min(1, S.work.p) : 0);

/* how deep a storm would stand in the Lowlands if it came today. 1 is everything */
export function depthOf(S, s) {
  const left = s.v - Math.max(0, S.cap - S.R) * 0.75;
  if (left < 4) return 0;
  const e = s.great ? clamp(left / 90, 0.8, 1.25) : clamp(left / 70, 0.12, 0.92);
  return e * (1 - 0.62 * workDone(S, "cut"));
}

export const coming = (S) => (S.storms || []).find((s) => s.d > S.day && s.d - S.day < 8);

/* the chance that the wall goes, this time */
export const burstOf = (S, e, great) => {
  const k = chose(S, "earth") ? 0 : chose(S, "core") ? 1 : -1;
  if (k < 0 || e <= 0) return 0;
  const dry = k && S.short0 && S.short0[0] > 0.4 ? 1.3 : 1;
  return (
    [
      [0.04, 0.15, 0.6],
      [0, 0.02, 0.1],
    ][k][great ? 2 : e > 0.5 ? 1 : 0] *
    dry *
    (S.prep.sluice ? 0.15 : 1)
  );
};

/* there is always a week of black sky first. What can be done with it */
export const READY = {
  cut: {
    n: "Cut the crops now",
    can: (S) => !S.prep.cut && S.crop > 2,
    does: (S) => {
      const e = depthOf(S, coming(S) || { v: 0 }) + 0.08;
      let n = 0;
      for (const b of live(S, "field"))
        if (lie(b.x, b.y) < e) {
          n += (b.c || 0) * 0.5;
          b.c = 0;
        }
      S.st[2].f += n;
      say(S, `They cut what they could reach, green or not. ${Math.round(n)} food.`, "", 2);
    },
  },
  sluice: {
    n: "Open the sluice now",
    can: (S) => !S.prep.sluice && S.R > S.cap * 0.4 && !S.away[0],
    does: (S) => {
      S.R *= 0.45;
      T(S, 0, -3);
      T(S, 2, 1);
      drown(S, 0.16, 0);
      say(S, "They let half of it go before the storm could. It went where water goes.", "", 0);
    },
  },
  lift: {
    n: "Lift the wheels out",
    can: (S) => !S.lifted && live(S, "wheel").length > 0,
    does: (S) => {
      S.lifted = 1;
      say(S, "The wheels are up on the bank. Nobody is making anything.", "", 1);
    },
  },
};
export function ready(S, k) {
  if (!coming(S) || !READY[k].can(S)) return false;
  READY[k].does(S);
  S.prep[k] = 1;
  return true;
}

export function flood(S, s) {
  const e = depthOf(S, s),
    burst = rnd(S) < burstOf(S, e, s.great);
  S.R = Math.min(S.cap, S.R + s.v * 0.75);
  if (s.great) S.greatDone = S.day;
  if (burst) {
    S.R *= 0.2;
    S.cap = Math.max(60, S.cap - 60);
    S.dams = Math.max(0, S.dams - 1);
    S.burst = (S.burst || 0) + 1;
    say(S, "The wall has gone. You could hear it on every level.", "bad", 0);
    T(S, 0, -6);
    drown(S, Math.min(1.35, e + 0.4), s.great);
  } else if (!e) say(S, "A storm. The reservoir swallowed it.", "good", 0);
  else drown(S, e, s.great);
  S.prep = {};
}

export function drown(S, e, great) {
  S.lastFlood = Math.max(e, S.flood > S.day ? S.lastFlood : 0);
  S.floods = (S.floods || 0) + 1;
  S.flood = S.day + 6 + e * 9;
  // how long before the ground is ground again
  S.under = S.day + 4 + e * 14 + (great ? 22 : 0);
  S.mud = S.day + 7 + e * 12 + (great ? 12 : 0);
  S.wetpit = S.day + 14 + e * 22;
  S.richD = e;
  // the bank holds, or it does not
  const over = chose(S, "bank") && great,
    held = chose(S, "bank") ? (great ? 1.25 : e > 0.5 ? 0.6 : 0.3) : 1,
    wall = 1 - 0.88 * workDone(S, "wall"),
    moved = workDone(S, "town"),
    hits = (b) => lie(b.x, b.y) < e && !(b.hill && moved > 0);
  if (over) say(S, "The bank held until it did not. Then it all came at once.", "bad", 2);
  let crop = 0;
  for (const b of live(S, "field"))
    if (lie(b.x, b.y) < e) {
      const v = (b.c || 0) * Math.min(1, held);
      b.c -= v;
      crop += v;
    }
  S.crop -= crop;
  washed(S, 2, "f", crop);
  const lost =
    S.st[2].f *
    Math.min(0.75, e * (great ? 0.75 : 0.42) * held * wall) *
    (live(S, "gran", 2).length ? (great ? 0.75 : 0.4) : 1) *
    (1 - 0.7 * moved);
  S.st[2].f -= lost;
  washed(S, 2, "f", lost);
  S.lost.flood += lost + crop;
  if (great) {
    for (const g of ["t", "y", "m", "i"]) {
      const v = S.st[2][g] * 0.65 * wall * (1 - 0.7 * moved);
      S.st[2][g] -= v;
      washed(S, 2, g, v);
    }
    for (const z of [0, 1]) T(S, z, -4);
  }
  // cabins come apart. Whatever is on legs does not
  let wrecks = 0;
  for (const b of S.b)
    if (
      b.z === 2 &&
      !(b.work > 0) &&
      ["home", "shed", "pit", "sick", "gran"].includes(b.k) &&
      hits(b) &&
      (b.k !== "gran" || great) &&
      rnd(S) < (e - lie(b.x, b.y) + 0.12) * (great ? 1.3 : 0.75) * held * wall
    ) {
      b.wreck = Math.ceil((B[b.k].t || 0) * 0.6);
      b.work = b.all = 7;
      wrecks++;
    }
  S.lost.homes = (S.lost.homes || 0) + wrecks;
  // a wheel that is left in takes twice the push, or goes with it
  if (!S.lifted)
    for (const b of live(S, "wheel"))
      if (rnd(S) < e * 0.3) {
        b.wreck = 5;
        b.work = b.all = 6;
        say(S, "The river took one of the wheels.", "bad", 1);
      }
  S.foul[2] = clamp(S.foul[2] + 0.2 * e + S.muck[2] * 0.3, 0, 1);
  T(S, 2, -(great ? 13 : 6) * e * wall);
  // up the hill, if somebody has agreed to open a door
  const open = (S.terms.hl_r || S.haven > S.day) && !S.shutR[1] && !S.away[0];
  let dead = 0;
  // there are only so many kitchen floors up there. The youngest and the oldest go first
  const l2 = ppl(S, 2)
      .sort((a, b) => Math.abs(b.age - 28) - Math.abs(a.age - 28))
      .map((p) => p.id),
    safe = new Set(open ? l2.slice(0, Math.round(floors(S) * (great ? 0.6 : 1))) : []);
  if (open) {
    S.ref = S.day + 7 + e * 10 + (great ? 12 : 0);
    S.refN = safe.size;
    see(S, 16);
    reg(S, 2, 0, 1.2);
    S.sheltered = (S.sheltered || 0) + 1;
    say(
      S,
      safe.size < l2.length
        ? `${safe.size} of the Lowlands have gone up to the Highlands. There was no floor left for the other ${l2.length - safe.size}.`
        : "The Lowlands have gone up to the Highlands, all of them, and are asleep in other people's kitchens.",
      "",
      2,
    );
  }
  {
    const risk = great ? 0.55 : 0.075;
    for (const p of ppl(S, 2)) {
      if (safe.has(p.id)) continue;
      const h = S.b.find((b) => b.id === p.home),
        at = !h ? 0.1 : h.k === "stilt" || (h.hill && moved > 0) ? 9 : lie(h.x, h.y);
      // up the bank they get wet. Down on the mud, they do not get a chance
      if (at < e && rnd(S) < risk * (e - at + 0.1) * held * wall * (p.age < 7 || p.age > 55 ? 1.8 : 1)) {
        die(S, p, null, "flood");
        dead++;
        S.lost.drowned++;
      }
    }
    if (great && !open) {
      reg(S, 2, 0, -1.6);
      S.leftOut = 1;
    }
  }
  settleHomes(S);
  const l = [
    dead ? `${dead === 1 ? "One person is" : dead + " people are"} gone` : "",
    wrecks ? `${wrecks} ${wrecks === 1 ? "roof" : "roofs"} down` : "",
    lost + crop > 3 ? `${Math.round(lost + crop)} food washed out` : "",
  ].filter(Boolean);
  say(
    S,
    `${e > 0.95 ? "There are no Lowlands. There is only the river." : e > 0.5 ? "The river is in the Lowlands, and still coming." : "The river is in the Lowlands."}${l.length ? ` ${l.join(", ")}.` : ""}`,
    "bad",
    2,
  );
  if (e > 0.5) S.shaken = S.day + 130;
}

/* how many the Highlands could lie down somewhere */
export const floors = (S) => Math.round(5 + pop(S, 0) * 1.4 + Math.max(0, beds(S, 0) - pop(S, 0)));

/* the day it goes back down: pools, gnats, and the best ground there has ever been */
export function ebb(S) {
  S.flood = 0;
  S.lifted = 0;
  S.pools = Math.min(1.4, S.pools + 0.35 + (S.lastFlood || 0) * 0.7);
  S.rich = S.day + 55;
  if (S.ref) {
    S.ref = 0;
    say(S, "The Lowlands have gone home, to see what there is of it.", "", 2);
  }
}

/* they eat, while they are up there. Some of it is their own */
export function guests(S) {
  if (!(S.ref > S.day)) return;
  const v = Math.min(S.st[0].f, S.refN * 0.022);
  S.st[0].f -= v;
  S.st[2].f += v;
}

/* whatever is broken takes timber before it takes work */
export function mend(S) {
  for (const b of S.b) {
    if (!(b.wreck > 0)) continue;
    const n = Math.min(b.wreck, Math.max(0, S.st[b.z].t - 2), 1.5);
    S.st[b.z].t -= n;
    b.wreck -= n;
    if (b.wreck < 0.01) b.wreck = 0;
  }
}

/* food does not keep. In the rain it keeps worse */
export function spoil(S, wet) {
  S.rotZ = [0, 0, 0];
  for (let z = 0; z < 3; z++) {
    const st = S.st[z],
      c = capF(S, z),
      over = Math.max(0, st.f - c) * 0.035,
      rot =
        st.f *
        (live(S, "gran", z).length ? 0.0009 : live(S, "shed", z).length ? 0.0028 : 0.0042) *
        (wet ? 1.7 : 1) *
        (z === 0 ? 0.8 : 1);
    S.rotZ[z] = rot + over;
    st.f = Math.max(0, st.f - rot - over);
    S.lost.grain += rot + over;
    lostTo(S, z, "f", rot + over);
  }
}

/* somebody going up the hill tonight, on whatever terms they can get */
export const shelterPrice = (S) => ({ f: Math.max(4, Math.round(needF(S, 2) * 6)), t: 14 });
