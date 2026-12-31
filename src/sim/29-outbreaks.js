// what living in a ring of huts by slow water does, whatever the city does about its pits
const BOMA = {
  third: (S, q) => (q.rain ? 1.5 : 0.6) * (1 + S.silt * 3) * dn9(S, "ditch", 0.3) * dn9(S, "nets", 0.5),
  quick: (S, q) => (q.rain ? 1.15 : 0.6) * (1 - 0.55 * hutWell(S)),
  dregs: (S) => (S.sky === "drought" ? 1.7 : 0.45) * (1 - 0.7 * hutWell(S)),
};
const PEAK = { court: 0, quick: 11, rye: 19, bell: 22, dregs: 4, gold: 16, third: 13 };
const VECTOR = { third: 1 },
  WATERY = { quick: 1, dregs: 1 };
// which of them is likeliest, given how people are living
// it is not one of the others. It has been to every town on the road
Object.defineProperty(HARD, "mega", {
  enumerable: false,
  value: {
    n: "The great sickness",
    l: "It is in everybody",
    D: 1,
    cf: 0.5,
    quick: 1,
    how: "On the breath, in the water, and in the bedding, all at once.",
    omen: "",
    R: () => [6, 7.5, 6.5],
    air: 1,
  },
});
// most of them it ever has down at once, how easily it goes round, how soon they can have it again, how much it keeps to its season, how hard it is on them
const SH = {
  quick: { cap: 0.3, r: 1, w: 1.5, amp: 0.9, h: 1.1 },
  rye: { cap: 0.52, r: 0.75, w: 0.3, amp: 1, h: 1.3 },
  bell: { cap: 0.46, r: 1.25, w: 0.42, amp: 1.05, h: 0.8 },
  dregs: { cap: 0.17, r: 0.95, w: 2.6, amp: 0.45, h: 1 },
  gold: { cap: 0.09, r: 0.62, w: 3, amp: 0.12, h: 2.8 },
  third: { cap: 0.36, r: 1, w: 0.8, amp: 1, h: 1 },
  court: { cap: 0.5, r: 1, w: 1, amp: 0, h: 0.25 },
};
/* the one nobody will talk about. It does not care about wells, or beds, or the time of year. Only grown people have it, and it goes wherever they go courting */
function court9(S, c, dt) {
  const l = S.L.court,
    pre = [...l],
    open = S.pact.filter((p) => p.on).length / 3,
    q = S.pol.court || 0;
  for (let z = 0; z < 3; z++) {
    const young = c.w[z] / Math.max(1, c.z[z]),
      k =
        S.soft.court *
        (0.42 +
          0.35 * young +
          (z === 1 ? 0.18 * S.mktd : 0) +
          0.12 * Math.min(1, S.yr.came / Math.max(20, c.n * 0.08))) *
        [1, 0.5, 1.2][q] *
        habOf(S, "court"),
      oth = (pre[0] + pre[1] + pre[2] - pre[z]) / 2;
    l[z] = clampN(
      pre[z] +
        dt *
          (1.9 * k * pre[z] * (1 - pre[z] / SH.court.cap) -
            pre[z] * [0.8, 1.5, 0.7][q] +
            0.22 * open * oth * (1 - pre[z]) * [1, 0.5, 1][q] +
            0.002 * (c.n > 90 ? 1 : 0)),
      0,
      SH.court.cap,
    );
    S.load[z] += l[z] * SH.court.h;
    S.softT.court[0] += l[z] * c.w[z] * dt;
    if (l[z] > 0.1 && c.z[z] > 40 && S.t - (S.told.court ?? -999) > TICKS * 9 && S.r() < 0.1) {
      S.told.court = S.t;
      tell(
        S,
        `There are fewer babies in the ${LEVELS[z]} than there are weddings. Some of them are ${SOFT.court[1]}.`,
        "bad",
        z,
      );
    }
  }
}
function comes(S, q) {
  const c = count(S),
    w = {
      moth: c.sus / Math.max(1, c.n) > 0.3 && c.n > 70 ? 0.9 + S.name * 0.5 : 0,
      glass: S.filth * 1.6,
      kneel: S.sky === "flood" && q ? 1.6 : 0,
      thorn: (q.crowd[1] - 0.4) * (S.sky === "drought" ? 1.7 : 0.7),
      lodger: c.n > 200 ? (q.crowd[1] - 0.5) * 0.8 + S.hunger[1] * 2 : 0,
      ember: c.n > 200 ? 0.45 + S.filth * 0.4 : 0,
      vow: c.n > 160 ? 0.55 + 0.4 * S.mktd : 0,
    };
  let sum = 0;
  for (const k in w) {
    if (S.gone[k] || S.never.includes(k)) w[k] = 0;
    w[k] *= sortOf(S, k).odds;
    if (S.lastK === k) w[k] *= 0.2;
    w[k] = Math.max(0, w[k]);
    sum += w[k];
  }
  let u = S.r() * sum;
  if (!sum) return null;
  for (const k in w) {
    u -= w[k];
    if (u <= 0 && w[k]) return k;
  }
  return null;
}
function spark(S, k) {
  const zs = k === "kneel" ? 2 : k === "moth" ? (S.r() < 0.5 ? 1 : 2) : S.r() < 0.55 ? 1 : 2,
    s = S.ppl.filter(
      (p) =>
        (k !== "vow" || (p.a > 18 && p.a < 50)) &&
        !p.i &&
        !(S.stay && p.m && S.stay.k === k) && !(k === "moth" && p.im) && (zs == null || p.z === zs),
    );
  if (!s.length) return;
  S.lastK = k;
  let z0 = 1;
  const n = Math.max(3, Math.round(S.ppl.length * 0.006));
  for (let q = 0; q < n; q++) {
    const p = s[(S.r() * s.length) | 0];
    p.i = 1;
    if (!q) z0 = p.z;
  }
  S.out = {
    k,
    t0: S.t,
    y: S.t / TICKS + 1,
    sick: n,
    dead: 0,
    n: S.ppl.length,
    w: [],
    road: k === "moth" && S.world > 0,
    z: z0,
    by: [0, 0, 0],
  };
}
// in a small place it runs out of people and is gone. In a big one there is always somebody it has not met: a baby, or a family off the road
const STAYS = ["moth", "glass", "thorn", "lodger", "ember", "vow"];
function lingers(S, O, n) {
  if (O.great || S.gone[O.k] || !STAYS.includes(O.k) || n < TUNE.ccs * sortOf(S, O.k).big || O.sick < n * 0.02) return false;
  if (S.stay && S.stay.k !== O.k) return false;
  const was = S.stay;
  S.stay = was || { k: O.k, t0: S.t, dead: 0 };
  for (const p of S.ppl) if (p.h) p.m = 1;
  if (!was)
    note(
      S,
      2,
      "It has not gone",
      "They burned the beds and rang the bell for it. By the end of the month there were three more.",
      1,
      "bad",
      "",
    );
  return true;
}
function smoulder(S, c, care, dt) {
  const s = S.stay;
  if (S.gone[s.k] || c.n < TUNE.ccs * sortOf(S, s.k).big * 0.7) {
    for (const p of S.ppl) p.m = 0;
    S.stay = null;
    if (!S.gone[s.k]) tell(S, "Nobody has had it in months. Nobody wants to be the one to say so.", "");
    return;
  }
  if (S.out && S.out.k === s.k) return;
  const H = HARD[s.k],
    T = (S.hardT[s.k] = S.hardT[s.k] || { n: 0, sick: 0, dead: 0 }),
    dz = [0, 0, 0];
  S.ppl = S.ppl.filter((p) => {
    // having had it does not keep them safe for ever
    if (p.m && S.r() < TUNE.wane * dt) p.m = 0;
    if (p.m || p.i || (s.k === "moth" && p.im) || (s.k === "vow" && (p.a < 18 || p.a > 60))) return true;
    if (S.r() >= TUNE.stay * dt * (1 - Math.max(0, care)) * (1 + 0.6 * (S.slip || 0))) return true;
    T.sick++;
    p.m = 1;
    if (S.r() < Math.min(0.8, H.cf * S.pow[s.k] * TUNE.deadly[S.era] * cfAge(S, s.k, p.a) * TUNE.toll)) {
      T.dead++;
      s.dead++;
      s.yr = (s.yr || 0) + 1;
      S.tally.hard++;
      S.yr.died++;
      dz[p.z]++;
      return false;
    }
    return true;
  });
  for (let z = 0; z < 3; z++) if (dz[z]) S.grief[z] = Math.min(60, S.grief[z] + (95 * dz[z]) / Math.max(12, c.z[z]));
  if (S.t % TICKS === 11) {
    if (s.yr) tell(S, `${HARD[s.k].l}, still. ${s.yr} this year.`, "bad");
    s.yr = 0;
  }
}
// a hard choice every few years. Each falls on a group, never a name
const sick9 = (S) => {
  if (!S.out && !S.gone.moth && !S.never.includes("moth") && S.r() < 0.26) {
    S.omen = "moth";
    S.due = S.t + 5;
  }
};
const left = (S) => {
  S.world = S.last9 ? 0 : Math.max(0.12, S.world - 0.13);
  if (S.last9) S.empty = S.t;
};
const total = (S) => S.fd[0] + S.fd[1] + S.fd[2];
