// Each level's trade. The Highlands dig iron, the Lowlands cut timber and farm, the Midlands turn both into tools.
import { B } from "../data/buildings.js";
import { WAYS } from "../data/troubles.js";
import { nightWork } from "./filth.js";
import { silt } from "./land.js";
import { live, pops } from "./stores.js";
import { broke } from "./table.js";
import { chose } from "./troubles.js";
import { clamp } from "./util.js";

/* is a wheel turning this, right now */
export const driven = (S, b) =>
  (chose(S, "hearth") && live(S, "kiln").length > 0 && S.st[1].t > 0.3) ||
  (!!b.by && !!S.turn && S.b.some((w) => w.id === b.by && !(w.work > 0)));

/* how much of everyone's tools the Midlands can keep mended. Hands with no bench to stand at are not much use */
const mending = (S) => {
  const h = S.hands;
  // whoever is on the crew is not at a bench
  let left = h[1] * crew(S, 1),
    done = 0;
  for (const b of [...live(S, "forge"), ...live(S, "works")]) {
    const n = Math.min(left, B[b.k].jobs);
    left -= n;
    b.at = n;
    done += n * (b.k === "forge" ? (driven(S, b) ? 4.4 : 1.2) : driven(S, b) ? 2.8 : 1.5) * (b.near ?? 1);
  }
  S.idle = left;
  return clamp(((done + left * 0.45) * S.m.k) / Math.max(1, h[0] + h[1] + h[2]), 0, 1);
};

/* what is left of a level's work while its people are on the crew */
const crew = (S, z) => (S.ideas.on && WAYS[S.ideas.on.k].z === z ? 0.86 : 1);

/* the share of a day left after the walk there and back */
const afterWalk = (S, k) => {
  const l = live(S, k);
  return l.length ? l.reduce((a, b) => a + (b.near ?? 1), 0) / l.length : 1;
};

/* the Lowlands have two trades and one lot of hands */
const inWoods = (S) =>
  // nobody goes on cutting for a yard that is full
  S.hands[2] * [0.1, 0.32, 0.55][S.jobs.wood] * clamp((80 - S.st[2].t) / 25, 0.15, 1);

export function work(S) {
  const h = S.hands,
    st = S.st,
    P = pops(S);
  const cut = inWoods(S) * crew(S, 2) * 0.5 * S.m.t,
    dug = Math.min(h[0], live(S, "mine").length * 6) * 0.1 * crew(S, 0) * S.m.i * afterWalk(S, "mine");
  {
    let m = h[0];
    for (const b of live(S, "mine")) {
      b.at = Math.min(6, Math.max(0, m));
      m -= 6;
    }
  }
  st[2].t += cut;
  st[0].i += dug;
  for (const z of [1, 2]) {
    const room = 70 + P[z];
    if (st[z].t > room) st[z].t -= (st[z].t - room) * 0.05;
  }
  if (st[0].i > 40) st[0].i -= (st[0].i - 40) * 0.03;

  // the kilns
  st[1].t = Math.max(0, st[1].t - live(S, "kiln").length * 0.05);

  const can = mending(S),
    saved = live(S, "forge").length ? 0.6 : 1;
  let used = 0;
  for (let z = 0; z < 3; z++) {
    const deal = ["mh_m", "", "ml_m"][z];
    let share = z === 1 ? 1 : Math.min(1, (S.terms[deal] || 0) * 0.5);
    const iron = h[z] * 0.0038 * saved * share;
    used += iron;
    if (iron > st[1].i) {
      if (share && deal) broke(S, deal);
      share = 0;
    } else st[1].i -= iron;
    share *= deal ? S.haul[deal === "mh_m" ? "01" : "12"] : 1;
    if (share && deal) S.moved[deal] = share;
    // what tools drift toward, if this is how well they are looked after
    S.tool[z] += (0.12 + 0.88 * share * can - S.tool[z]) * 0.018;
  }
  S.ironDay = used;
  return { cut, dug };
}

export function farm(S, wet, left) {
  const st = S.st,
    fl = live(S, "field").length,
    hands = (S.hands[2] - inWoods(S)) * (chose(S, "nets") ? 0.88 : 1) * crew(S, 2),
    // night soil is only worth something if somebody is bringing it
    rot = live(S, "cart").length ? 1 + 0.2 * nightWork(S) : 1;
  // the best ground gets worked first, and the best ground is the ground that floods
  let grew = 0,
    left1 = hands,
    fw = 0,
    low = 0;
  for (const b of live(S, "field").sort((p, q) => silt(q.x, q.y) - silt(p.x, p.y))) {
    const n = Math.min(4, Math.max(0, left1)) * (b.near ?? 1),
      good = silt(b.x, b.y) ? (chose(S, "bank") ? 1.2 : 2) : 1;
    b.at = Math.min(4, Math.max(0, left1));
    left1 -= 4;
    fw += n * good;
    if (good > 1) low += n;
  }
  // how much of the work, and of the crop, is down where the water comes
  S.lowWork = hands > 0 ? Math.min(1, low / hands) : 0;
  S.lowCrop = fw ? Math.min(1, (low * 2) / fw) : 0;
  if (wet) {
    S.cropDay = fw * 0.62 * S.m.f * rot * clamp(S.rain + 0.15, 0.5, 1.1);
    S.crop += S.cropDay;
    if (left1 > 0) grew += left1 * 0.05;
  } else {
    const drink = S.needW2,
      use = Math.min(Math.max(0, st[2].w - drink * 9), fl * 0.09),
      f = use / Math.max(0.01, fl * 0.09);
    st[2].w -= use;
    grew += fw * (0.05 + 0.44 * f) * S.m.f * rot;
    S.irr = f;
  }
  st[2].f += grew;
  return grew;
}
