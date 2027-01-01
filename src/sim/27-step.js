function weather(S) {
  const y = year(S),
    r = S.r,
    u = r(),
    era = y <= 40 ? 0 : y <= 80 ? 1 : 2,
    g = (a, b) => a + (b - a) * r();
  const [dry, wet] = [
      [0.03 * S.mul.dry, 0.05 * S.mul.wet],
      [0.19 * S.mul.dry, 0.17 * S.mul.wet],
      [0.34 * S.mul.dry, 0.25 * S.mul.wet],
    ][era],
    base = [1.06, 1, 0.98 - ((y - 80) / 40) * TUNE.last][era];
  S.era = era;
  S.sky = u < dry ? "drought" : u < dry + wet ? "flood" : "fair";
  const held = Math.min(0.55, (S.dam - 1) * 0.16);
  const F9 = S.fate && S.fate.on && !S.fate.done ? S.fate : null;
  if (F9) S.sky = F9.k === "flood" ? "flood" : F9.k === "drought" ? "drought" : "fair";
  const sluice = S.pact[2].on ? [0, 0.4, 0.8, 1][S.terms.hl_w] * keeps(S, 0, 2) : 0;
  if (S.sky === "drought") S.dry0 = S.t / TICKS;
  if (S.sky === "flood") S.wet0 = S.t / TICKS;
  S.lake = clampN(S.lake + (S.sky === "drought" ? -0.55 : S.t < (S.lakeless || 0) ? 0.05 : 0.5), 0.05, 1);
  S.clim =
    S.sky === "drought"
      ? g(0.42, 0.62) + (0.12 + held * 0.7) * sluice * S.lake
      : S.sky === "flood"
        ? g(0.55, 0.8) + held * 0.25 + S.bank * 0.2 + 0.1 * gd(S, "bank")
        : base * g(0.93, 1.08);
  if (S.sky === "drought") S.clim += Math.min(0.2, 0.05 * S.B.cist);
  S.clim = Math.max(S.clim, Math.min(0.72, 0.4 + 0.05 * S.B.smoke));
  if (F9) S.clim *= { flood: 0.8, drought: 0.45 + 0.5 * F9.p, plague: 1 }[F9.k];
  S.clim *= 1 + S.silt;
  S.silt = S.sky === "flood" ? 0.2 : S.silt > 0.12 ? 0.1 : 0;
}
// how much of what was agreed actually turns up
const keeps = (S, a, b) => {
  const g = grudge(S, a, b);
  return (g > 55 ? 0.55 : g > 38 ? 0.8 : 1) * (S.lead[a].temper === 2 && !S.lead[a].caught ? 0.72 : 1);
};
const count = (S) => {
  const c = { n: S.ppl.length, z: [0, 0, 0], w: [0, 0, 0], kid: [0, 0, 0], old: 0, sus: 0, ill: 0, st: [0, 0, 0, 0] };
  for (const p of S.ppl) {
    c.z[p.z]++;
    const s = p.a < 2 ? 0 : p.a < 14 ? 1 : p.a < 55 ? 2 : 3;
    c.st[s]++;
    if (s === 2) c.w[p.z]++;
    else if (s < 2) c.kid[p.z]++;
    if (!p.im) c.sus++;
    if (p.i) c.ill++;
  }
  return c;
};
// how many pairs of hands the works could use beyond those they have
const wanted = (S, c) =>
  Math.max(
    0,
    Math.round(
      (0.35 + 0.65 * Math.min(1, S.made1 ?? 1)) * (4 + S.B.works * 9 + c.n * [0.13, 0.2, 0.29][S.pol.hands]) - c.w[1],
    ),
  );
const illN8 = (S) => (S.ill3 || [0, 0, 0]).reduce((a, b) => a + b, 0);
function step(S) {
  if (!S.imm) for (const n of ["imm", "rs0"]) S[n] = Object.fromEntries(Object.keys(SOFT).map((k) => [k, [0, 0, 0]]));
  if (S.over || S.ask) return S;
  const r = S.r,
    P = S.pol,
    tk = S.t % TICKS,
    c = count(S),
    dt = 1 / TICKS,
    openP = PAIRS.map(([a, b]) => way(S, a, b)),
    hush = !openP.some(Boolean),
    y = year(S);
  for (const l of S.lat.filter((q) => q.t <= S.t)) {
    S.lat.splice(S.lat.indexOf(l), 1);
    LATER[l.k](S, c);
  }
  if (tk === 0) {
    for (const n of [100, 300, 600, 1000, 1500, 2200])
      if (c.n >= n && S.big < n) {
        S.big = n;
        note(S, n === 100 ? 1 : 2, `${n === 1000 ? "A thousand" : n} people`, BIGS[n], 1, "good", "");
      }
    if (y === 41)
      note(
        S,
        2,
        "The years are turning",
        "The old marks on the rock have stopped being any use. Dry years and wet years both come oftener now, and they go further.",
        0,
        "bad",
        "sch",
      );
    if (y === 81)
      note(
        S,
        2,
        "It is not going back",
        "Nobody alive remembers an ordinary year. More than half of them now are one thing or the other.",
        0,
        "bad",
        "sch",
      );
  }
  if (tk === 0) {
    S.kept9 = S.kept9 || {};
    S.cus = S.cus || {};
    for (const k in FLOW) {
      const p = S.pact[pairOf(FLOW[k][0], FLOW[k][1])];
      if (!p.on || !S.terms[k]) {
        if (!S.cus[k]) S.kept9[k] = 0;
      } else if ((S.kept9[k] = (S.kept9[k] || 0) + 1) === 15) {
        S.cus[k] = 1;
        tell(S, CUST9[k], "good", FLOW[k][0]);
      }
    }
  }
  if (tk === 0) {
    weather(S);
    S.yr = { born: 0, came: 0, died: 0 };
    if (S.sky === "drought") tell(S, "The rains did not come.", "bad");
  }
  great(S, c, tk);
  if (S.over) return S;
  acRoll(S);
  streams(S, c, tk);
  dead5(S, c, tk);
  if (tk % 6 === 1) unlock(S, c);
  extra(S, c, tk);
  keep5(S, c, tk);
  if (S.ask) return S;
  if (tk === 4) {
    S.wn = S.wn || {};
    for (const id in SCHEMES)
      for (const w of SCHEMES[id].w) {
        const k = w[0];
        if (!has(S, k)) continue;
        const a = age9(S, k),
          n = S.wn[k] || 0;
        if (QUICK[k]) {
          for (const [b, q] of w[4]) sore(S, b, WAY[k].z, q, 1.5 * hm(S, k));
          if (k === "earth") S.dam = Math.max(1, S.dam - 0.018);
          if ((a > 9 && n < 1) || (a > 21 && n < 2)) {
            S.wn[k] = n + 1;
            tell(S, WORSE[k][n], "bad", WAY[k].z);
          }
        } else {
          if (k === "core") S.dam += a < 25 ? 0.055 : 0;
          if (a > 15 && n < 1) {
            S.wn[k] = 1;
            tell(S, BETTER[k], "good", WAY[k].z);
            trust(S, WAY[k].z, 4);
          }
        }
      }
  }
  const ab = c.z.map((n, z) =>
      clampN(
        1 -
          0 -
          S.load[z] * TUNE.sl -
          (S.out ? (S.ill3 || [0, 0, 0])[z] / Math.max(8, n) : 0) -
          Math.max(0, S.walk[z] - 7) * 0.013 -
          TUNE.poor[z] * S.shsh[z] * alone(c.n),
        0.25,
        1,
      ),
    ),
    _ab = (S.ab9 = ab),
    toil = [1.07, 1, 0.94][P.pits];
  // the river comes over at the height of the rains
  if (tk === 9 && S.sky === "flood") {
    let d = 0;
    S.over2 = has(S, "bank") && r() < [0.05, 0.12, 0.17][S.era] * hm(S, "bank");
    S.burst = has(S, "earth") && r() < [0.04, 0.1, 0.16][S.era] * hm(S, "earth");
    const k =
      0.085 *
      (S.over2 ? 2.6 : dn9(S, "bank", 0.3) * dn9(S, "legs", 0.25)) *
      (S.burst ? 3 : 1) *
      (1 - Math.min(0.7, (S.dam - 1) * 0.2)) *
      (1 - 0.65 * S.bank) *
      S.wet[2] *
      (1 - Math.min(0.65, 0.16 * S.B.levee)) *
      (1 - 0.5 * eff(S, 2));
    {
      const b4 = S.B.stilt;
      for (const p of S.P.filter((q) => q.k === "stilt"))
        if (r() < (p.wd < 50 ? 0.05 : p.wd < 100 ? 0.015 : 0) * (1 - 0.65 * S.bank)) gone8(S, p);
      {
        let n = 0;
        for (const p of S.P.filter(
          (q) =>
            (q.k === "barr" || q.k === "cabin" || q.k === "gran") &&
            cell(q.x, q.y) === 3 &&
            (q.k !== "gran" || S.B.gran > 1),
        )) {
          const w = waterD(p.x, p.y);
          if (r() < (w < 50 ? 0.16 : w < 100 ? 0.06 : 0) * (p.k === "gran" ? 0.4 : 1) * (1 - 0.65 * S.bank)) {
            gone8(S, p);
            n++;
          }
        }
        if (n) tell(S, `${n > 1 ? `${n} buildings` : "A building"} on the low ground went down the river.`, "bad", 2);
      }
      if (S.B.stilt < b4)
        tell(
          S,
          `${b4 - S.B.stilt > 1 ? `${b4 - S.B.stilt} yards` : "A yard"} of stilt houses went down the river.`,
          "bad",
          2,
        );
    }
    S.ppl = S.ppl.filter((p) => {
      if (p.z === 2 && r() < k * (p.a < 6 || p.a > 55 ? 1.6 : 0.7)) {
        d++;
        return false;
      }
      return true;
    });
    S.tally.flood += d;
    S.yr.died += d;
    tell(
      S,
      `The river came over the Lowlands. ${d ? `${d} drowned.` : "Nobody drowned."} The silt will be good next year.`,
      "bad",
      2,
    );
    {
      let n = 0;
      for (const p of [...S.land])
        if (
          p.s === "f" &&
          p.wet &&
          S.B.farm > 1 &&
          r() <
            0.11 * (1 - Math.min(0.65, 0.16 * S.B.levee)) * (1 - 0.65 * S.bank) * (!S.over2 ? dn9(S, "bank", 0.35) : 1)
        ) {
          n++;
          giveUp(S, p);
        }
      if (n) {
        tell(S, `${n > 1 ? `${n} farms` : "A farm"} went with it.`, "bad", 2);
      }
    }
    if (S.over2) {
      S.did.bank = 0;
      tell(S, "It came over the top of the bank all at once.", "bad", 2);
      trust(S, 2, -10);
    }
    if (S.burst) {
      S.did.earth = 0;
      S.raised = 0;
      S.dam = Math.max(1, S.dam - 1.2);
      hurt(S, 2, 0, 3, 26);
      trust(S, 2, -12);
      tell(S, "The wall went. You could hear it from the city.", "bad", 0);
    }
    if (has(S, "burnt")) {
      let m = 0;
      S.ppl = S.ppl.filter((p) => {
        if (p.z === 0 && r() < 0.025 * hm(S, "burnt")) {
          m++;
          return false;
        }
        return true;
      });
      if (m) {
        S.tally.mine = (S.tally.mine || 0) + m;
        tell(S, `The slope came down in the rain, with ${m} people on it.`, "bad", 0);
        trust(S, 0, -6);
      }
    }
  }
  // harvest. It is the Lowlands' until they part with it
  const H2 = 1,
    T = S.terms,
    on = S.pact.map((p, i) => p.on && openP[i]),
    send = (k, need) => {
      const [a, b] = FLOW[k],
        i = pairOf(a, b);
      return (on[i] ? SHARE[T[k]] * keeps(S, a, b) : S.cus?.[k] ? 0.5 : openP[i] ? TUNE.trickle : 0.05) * need;
    };
  if (tk === 14) {
    const F6 = S.land.reduce(
        (a, p) =>
          a +
          (p.s === "f"
            ? (bogAt(S, p.x, p.y) ? 0.35 : 1) *
              (cell(p.x, p.y) === 4 ? 1.3 : 1) *
              (p.wet ? 1 : S.sky === "drought" ? 0.12 + 0.3 * eff(S, 2) : 0.42 + 0.2 * eff(S, 2))
            : 0),
        0,
      ),
      hands =
        Math.max(c.w[2] * 0.4, c.w[2] - S.B.camp * 2.5 - plots(S, "x") * 4) *
        [1.04, 1, 0.92][P.hands] *
        toil *
        ab[2] *
        0.95,
      acre = Math.max(20, F6 * 33) * sound(S) * (1 + 0.5 * S.bank);
    let h =
      acre *
        (1 - Math.exp(-hands / acre)) *
        TUNE.crop *
        S.mul.soil *
        (1 + 0.18 * eff(S, 2)) *
        S.clim *
        (0.74 + 0.33 * S.tl[2]) *
        (1 - S.bonus) *
        (1 - S.sour) *
        (1 - S.slag) *
        up9(S, "fresh", 1.35) *
        up9(S, "rot", 1.24) +
      S.B.smoke * 9 +
      TUNE.wild * (0.4 + 0.6 * S.wood) * Math.min(1, c.w[2] / 9);
    if (has(S, "barn")) {
      const v = h * 0.08 * Math.min(1, gd(S, "barn"));
      h -= v;
      S.barn = Math.min(S.barn + v, c.n * 0.5);
    }
    S.made = h;
    S.head = (S.head ?? 1.2) + (h / Math.max(1, c.n) - (S.head ?? 1.2)) * 0.4;
    S.fd[2] += h;
    ac(S, 2, "f", "Harvest", h);
    S.bonus = 0;
    book(S, "f", 0, h);
    const keep = c.n * [0.8, 1.25, 2.1][P.grain] + 20,
      dry6 = dryRoom(S);
    if (S.fd[2] > keep) {
      book(S, "f", 2, S.fd[2] - keep);
      ac(S, 2, "f", "Eaten at the harvest", keep - S.fd[2]);
      S.fd[2] = keep;
    }
    if (S.fd[2] > dry6 + c.n * 0.12) {
      S.spoilt = S.t;
      if (S.t - (S.told.rot ?? -999) > TICKS * 4) {
        S.told.rot = S.t;
        tell(
          S,
          "There is more grain than dry floor. The rest is standing outside, and it went black from the bottom.",
          "bad",
          2,
        );
      }
    }
    if (h < c.n * 0.68 && S.sky === "fair") tell(S, "A thin harvest.", "bad", 2);
  }
  const eat = c.z.map((n, z) => (n - c.kid[z] * 0.35) * dt),
    own = eat[2] * TICKS * [0.08, 0.2, 0.38][S.lead[2].temper],
    got = [0, 0, 0],
    short = [0, 0, 0];
  [
    [1, "lm_f"],
    [0, "lh_f"],
  ].forEach(([z, k]) => {
    const ask = send(k, eat[z] * 1.06),
      able = Math.max(0, S.fd[2] - own),
      v = Math.min(ask, able),
      b9 = S.fd[z];
    S.fd[2] -= v;
    ac(S, 2, "f", `To the ${LEVELS[z]}`, -v);
    S.fd[z] = Math.min(
      S.fd[z] +
        v +
        eat[z] * (z === 1 ? 0.12 : 0.22) +
        Math.min(eat[z] * 0.45, 26 * dt) +
        (z === 0 ? eat[0] * 0.5 * Math.min(1.4, gd(S, "burnt") + gd(S, "terrace")) : 0),
      4 + eat[z] * TICKS * 0.7,
    );
    {
      const u = Math.max(0, S.fd[z] - b9),
        w = Math.min(v, u);
      ac(S, z, "f", "From the Lowlands", w);
      ac(S, z, "f", z ? "Pigeons, pigs and window boxes" : "Goats, and what they snare", u - w);
    }
    const i = pairOf(2, z),
      due = on[i] ? SHARE[T[k]] * eat[z] : 0;
    short[z] = due > 0 ? Math.max(0, 1 - v / due) : 0;
  });
  {
    const v = eat[2] * S.shsh[2] * (S.sky === "drought" ? 0.14 : S.sky === "flood" ? 0.24 : 0.36);
    S.fd[2] += v;
    ac(S, 2, "f", "Gardens by the huts", v);
    book(S, "f", 0, v);
  }
  S.slag = Math.min(0.36, Math.max(0, S.B.works - 2) * TUNE.slag + (S.mod.tall ? 0.05 : 0));
  if (S.barn > 0)
    for (let z = 0; z < 3; z++)
      if (S.fd[z] < eat[z] * 2) {
        const v = Math.min(S.barn, eat[z] * 1.5);
        S.barn -= v;
        S.fd[z] += v;
      }
  for (let z = 0; z < 3; z++) {
    const want2 = eat[z] * (P.grain === 2 ? 0.94 : 1),
      v = Math.min(S.fd[z], want2);
    S.fd[z] -= v;
    ac(S, z, "f", "Eaten", -v);
    got[z] = want2 ? v / want2 : 1;
    book(S, "f", 1, v);
    const h = Math.max(0, 1 - got[z] - 0.04) * (z === 1 ? 1 - 0.5 * S.mktd : 1);
    S.hunger[z] += (h - S.hunger[z]) * 0.3;
  }
  // lumber, ore, and what the works make out of them
  const burnH = S.housed[0] * 0.05 * dt * (1 - 0.4 * eff(S, 0)) * (S.mul.cold > 1 ? 1.5 : 1) + S.B.hearth * 1.2 * dt,
    burn =
      c.z[1] * 0.045 * dt * (1 + [-0.06, 0, 0.12][P.pits] + 0.33 * hm(S, "night") - 0.12 * gd(S, "brick")) +
      S.B.bath * 1.5 * dt,
    felling = plots(S, "x"),
    T9 = S.Tz,
    R9 = S.Rw,
    roomR = (z) => Math.max(0, capR(S, z) - R9[z]),
    roomL = (z) => Math.max(0, capT(S, z) - T9[z]),
    wetS = S.sky === "drought" ? (on[0] ? 0.6 + 0.4 * SHARE[T.hm_w] : 0.5) : 1,
    sawCap =
      S.B.saw *
      TUNE.saw *
      sound(S) *
      wetS *
      (0.35 + 0.65 * ab[1]) *
      Math.min(1, c.w[1] / Math.max(6, S.B.saw * 6)) *
      dt,
    wantR = burn * 1.25 + sawCap * 1.15 + roomR(1) * dt * 0.8;
  // the Highlands cut their own, slowly, for the stoves, and it grows back slower
  const hiT = Math.min(c.w[0] * 0.5 * dt, burnH * 1.3 + roomR(0) * dt * TUNE.refill) * Math.min(1, S.high * 2.4);
  R9[0] += hiT;
  ac(S, 0, "w", "Cut from the pines", hiT);
  const cutT = Math.min(
    (S.B.camp * CAMP * S.mul.wood * ab[2] * sound(S) + 3.5 * S.wood) * dt +
      felling * CAMP * CLEAR * S.mul.wood * ab[2] * dt,
    roomR(2) + Math.min(wantR, roomR(1) + burn),
  );
  R9[2] += cutT;
  ac(S, 2, "w", "Cut", cutT);
  {
    const w = Math.min(send("lm_t", wantR), Math.max(0, R9[2] - 2), roomR(1) + burn);
    R9[2] -= w;
    R9[1] += w;
    ac(S, 2, "w", "To the Midlands", -w);
    ac(S, 1, "w", "From the Lowlands", w);
    S.gotT = (S.gotT || 0) * 0.95 + w * 0.05 * TICKS;
  }
  {
    const q = Math.min(sawCap, Math.max(0, R9[1] - burn * 3), roomL(1));
    R9[1] -= q;
    T9[1] += q;
    ac(S, 1, "w", "Sawn", -q);
    ac(S, 1, "t", "Sawn", q);
    S.sawn = (S.sawn ?? 1) + ((sawCap ? q / sawCap : 0) - (S.sawn ?? 1)) * 0.06;
    let split = 0;
    for (const z of [0, 1, 2])
      if (T9[z] < 9) {
        const v = Math.min(TUNE.split * Math.min(1, c.w[z] / 22) * dt, R9[z]);
        R9[z] -= v;
        T9[z] += v;
        split += v;
        ac(S, z, "w", "Split by hand", -v);
        ac(S, z, "t", "Split by hand", v);
      }
    book(S, "t", 0, q + split);
  }
  {
    const hold = S.q.reduce(
      (m, o) =>
        !o.paid && BUILD[o.k].z === 1 ? Math.max(m, Math.min((o.C || cost(S, o.k)).t, o.first ? 999 : 14)) : m,
      3,
    );
    for (const [z, k, i] of [
      [0, "mh_l", 0],
      [2, "ml_l", 1],
    ]) {
      const v = Math.min(
        (on[i] ? SHARE[T[k]] * keeps(S, 1, z) : openP[i] ? 0.12 : 0) *
          Math.min(roomL(z) * 3.2, Math.max(0, T9[1] - hold) * 14) *
          dt,
        T9[1],
      );
      T9[1] -= v;
      T9[z] += v;
      ac(S, 1, "t", `To the ${LEVELS[z]}`, -v);
      ac(S, z, "t", "From the Midlands", v);
      if (T9[z] < 4 && S.q.some((o) => BUILD[o.k].z === z && o.wait === "lumber") && c.n > 90) sore(S, z, 1, 3, 5 * dt);
    }
  }
  S.tbH = Math.min(1, R9[0] / Math.max(0.01, burnH));
  {
    const v = Math.min(R9[0], burnH);
    R9[0] -= v;
    ac(S, 0, "w", "Stoves", -v);
  }
  for (const p of S.land)
    if (p.s === "x") {
      p.v -= dt / FELL;
      if (p.v <= 0) {
        p.v = 0;
        p.s = "o";
        S.pv++;
        tell(S, "Another piece of the woods is down. You can see the river from further off.", "", 2);
      }
    }
  S.wood = clampN(
    1 - S.land.reduce((a, p) => a + (p.m ? 0 : p.s === "x" ? 1 - p.v : p.s === "t" ? 0 : 1), 0) / WOODS,
    0,
    1,
  );
  S.high = clampN(S.high + 0.036 * S.high * (1 - S.high) * dt - (hiT * 1.25 + c.z[0] * 0.02 * dt) / 3200, 0.02, 1);
  // the works: so many fires, so many hands to each, and only so much iron comes out
  const sh = (k, i, w) => (on[i] ? SHARE[T[k]] : 0) * w,
    wantI = [
      sh("mh_m", 0, c.z[0] * 0.05),
      c.z[1] * 0.02,
      sh("ml_m", 1, c.z[2] * 0.033),
      sh("ml_c", 1, c.z[2] * 0.02),
    ].reduce((a, b) => a + b, 0),
    out6 = S.B.works * 8 * sound(S) * Math.min(1, (c.w[1] * 0.6) / (S.B.works * 18)),
    ys = S.Iz[1] < capI(S, 1) ? [0.14, 0.32, 0.58][P.forge] : 0,
    oreN = out6 * 0.85 * dt;
  const rich = 0.4 + 0.6 * Math.exp(-S.dug / 2600),
    dig =
      Math.min(c.w[0], S.B.mine * 25) *
      sound(S) *
      ab[0] *
      up9(S, "fset", 1.8) *
      up9(S, "prop", 1.5) *
      1.25 *
      S.mul.ore *
      (1 + 0.2 * eff(S, 0)) *
      rich *
      (0.6 + 0.5 * S.tl[0]) *
      dt,
    haul = Math.min(
      dig * keeps(S, 0, 1) + (S.om || 0) * 0.2,
      on[0] ? SHARE[T.hm_o] * oreN * 1.25 * keeps(S, 0, 1) * H2 : 0,
    );
  S.dug += haul;
  ac(S, 0, "o", "Dug", dig);
  ac(S, 0, "o", "Sent down", -haul);
  ac(S, 1, "o", "From the Highlands", haul);
  S.om = clampN((S.om || 0) + dig - haul, 0, 60);
  S.or = Math.min(S.or + haul, 6 + oreN * TICKS * 0.6);
  const tb = Math.min(1, S.Rw[1] / Math.max(0.01, burn)),
    ob = Math.min(1, S.or / Math.max(0.01, oreN));
  ac(S, 1, "w", "Stoves and furnaces", -Math.min(S.Rw[1], burn));
  S.Rw[1] = Math.max(0, S.Rw[1] - burn);
  ac(S, 1, "o", "Melted", -Math.min(S.or, oreN));
  S.or = Math.max(0, S.or - oreN);
  const wet2 = S.sky === "drought" ? (on[0] ? 0.55 + 0.45 * SHARE[T.hm_w] : 0.45) : 1,
    forge = up9(S, "night", 1.5) * up9(S, "race", 1.35),
    made =
      Math.min(1.1 * forge, forge * (0.42 + 0.58 * ob) * (0.35 + 0.65 * tb) * wet2 * toil * (0.35 + 0.65 * ab[1])) *
      (S.mod.short ? 0.9 : 1) *
      (S.mod.kids ? 1.12 : 1) *
      (S.mod.rest > S.t ? 0.5 : 1);
  S.made1 = (S.made1 ?? 1) + (made - (S.made1 ?? 1)) * 0.05;
  S.held =
    tb < 0.75 && tb <= ob ? "timber" : ob < 0.75 ? "ore" : ab[1] < 0.75 ? "the sick" : wet2 < 0.8 ? "water" : "nothing";
  S.tb = tb;
  S.ob = ob;
  // there is only so much the works can do, however much was promised
  const turned = out6 * S.made1,
    strain = Math.min(1, (turned * (1 - ys)) / Math.max(0.01, wantI * 0.9)),
    iron6 = Math.max(0, Math.min(turned * ys * dt, capI(S, 1) - S.Iz[1]));
  S.Iz[1] += iron6;
  ac(S, 1, "i", "Made by the works", iron6);
  {
    const v = ((TUNE.scr * Math.min(c.n, 400)) / 100) * dt;
    for (let z = 0; z < 3; z++)
      if (S.Iz[z] < 4) {
        S.Iz[z] += v;
        ac(S, z, "i", "Bent nails, straightened", v);
      }
  }
  const hold9 = S.q.reduce(
    (m, o) => (!o.paid && BUILD[o.k].z === 1 ? Math.max(m, Math.min((o.C || cost(S, o.k)).i, o.first ? 999 : 12)) : m),
    2,
  );
  for (const [z, k, i] of [
    [0, "mh_m", 0],
    [2, "ml_m", 1],
  ]) {
    const v = Math.min(
      (on[i] ? SHARE[T[k]] * keeps(S, 1, z) : openP[i] ? 0.12 : 0) *
        Math.min(Math.max(0, capI(S, z) - S.Iz[z]) * 2.2, Math.max(0, S.Iz[1] - hold9) * 6) *
        dt,
      S.Iz[1],
    );
    S.Iz[1] -= v;
    S.Iz[z] += v;
    ac(S, 1, "i", `To the ${LEVELS[z]}`, -v);
    ac(S, z, "i", "From the Midlands", v);
    if (S.pj[1].on && on[i] && S.Iz[z] < 3 && c.n > 90) {
      sore(S, z, 1, 3, 3 * dt);
      if (S.t - (S.told["pig" + z] ?? -9999) > TICKS * 8) {
        S.told["pig" + z] = S.t;
        tell(S, `The ${LEVELS[z]} say the iron they were promised is going into the pipes.`, "bad", z);
      }
    }
  }
  S.out6 = turned;
  book(S, "i", 0, Math.min(turned * (1 - ys), wantI) * dt + iron6);
  book(S, "i", 1, Math.min(turned * (1 - ys), wantI) * dt);
  crews(S, c, ab, dt, burn * TICKS * 0.25);
  S.strain = strain;
  S.bank +=
    (Math.min(1, (on[1] ? SHARE[T.ml_c] * keeps(S, 1, 2) * H2 : 0) * Math.min(1, S.made1 + 0.15) * strain * 1.15) -
      S.bank) *
    0.014;
  [
    [0, "mh_m", 0],
    [2, "ml_m", 1],
  ].forEach(([z, k, i]) => {
    const v = (on[i] ? SHARE[T[k]] * keeps(S, 1, z) * H2 : 0) * S.made1 * strain;
    S.tl[z] += (Math.min(1.1, v) - S.tl[z]) * 0.012;
  });
  S.tl[1] = S.made1;
  // and what each of them holds against the others
  const yr = dt,
    mo = [0, 1, 2].map((z) => months(S, c, z)),
    bedless = clampN(c.z[1] / Math.max(6, S.beds[1]) - 1.08, 0, 1),
    big = Math.min(1, c.n / 130);
  for (const z of [0, 1]) {
    sore(S, z, 2, 1, (on[z ? 1 : 2] ? 9 * short[z] : 3) * yr * big + S.hunger[z] * (S.hunger[2] < 0.05 ? 17 : 5) * yr);
    if (mo[2] > 5 && mo[2] > mo[z] * 3 && mo[z] < 2.5) sore(S, z, 2, 3, 5 * yr * big);
  }
  if (S.hunger[2] > 0.08) {
    sore(S, 2, 1, 1, 24 * S.hunger[2] * yr);
    sore(S, 2, 0, 1, 8 * S.hunger[2] * yr);
  }
  sore(S, 2, 1, 0, 0);
  sore(S, 1, 2, 0, 9 * bedless * yr);
  sore(S, 1, 0, 0, 5 * bedless * yr);
  if (S.wood < 0.45) sore(S, 2, 1, 2, 20 * (0.45 - S.wood) * yr);
  if (tb < 0.8 && big > 0.5) sore(S, 1, 2, 2, 9 * (0.8 - tb) * yr);
  if (ob < 0.7 && big > 0.5) sore(S, 1, 0, 2, 9 * (0.7 - ob) * yr);
  if (S.tl[2] < 0.6) sore(S, 2, 1, 3, 7 * (0.6 - S.tl[2]) * yr * big);
  if (S.tl[0] < 0.6) sore(S, 0, 1, 3, 7 * (0.6 - S.tl[0]) * yr * big);
  if (S.sky === "drought" && tk > 6) {
    for (const [z, k, i] of [
      [1, "hm_w", 0],
      [2, "hl_w", 2],
    ])
      sore(S, z, 0, 2, (on[i] ? 16 * Math.max(0, 0.9 - SHARE[T[k]] * keeps(S, 0, z)) : 20) * yr * big);
  }
  sore(S, 2, 1, 4, 5.5 * Math.max(0, S.filth - 0.3) * yr);
  PAIRS.forEach(([a, b], i) => {
    if (!openP[i])
      for (const [x, w] of [
        [a, b],
        [b, a],
      ])
        if (w !== 2 && !S.door.tr[w][x]) sore(S, x, w, x === 1 ? 1 : 3, 11 * yr);
  });
  {
    const f = Math.exp(-dt * 0.55 * S.mktd);
    for (const z of [0, 2]) {
      ease(S, 1, z, f);
      ease(S, z, 1, f);
    }
  }
  if (S.far > 0 && illN8(S) > 3)
    for (const z of [0, 2]) {
      ease(S, z, 1, 1 - 0.25 * dt);
      sore(S, 1, z, 4, 3 * yr);
    }
  const old2 = Math.exp(
      (-dt / TUNE.forget) * (has(S, "feast") ? 1.7 - 0.55 * hm(S, "feast") : 1) * up9(S, "barn", 1.4),
    ),
    old3 = Math.exp((-dt / 22) * up9(S, "barn", 2.1));
  if (has(S, "fset") && tk === 3 && r() < 0.24 * hm(S, "fset")) {
    let n = 0;
    S.ppl = S.ppl.filter((p) => {
      if (p.z === 0 && p.a > 14 && p.a < 50 && r() < 0.07) {
        n++;
        return false;
      }
      return true;
    });
    if (n) {
      S.tally.mine = (S.tally.mine || 0) + n;
      trust(S, 0, -5);
      tell(S, `The roof came down in the mine. ${n} were under it.`, "bad", 0);
    }
  }
  if (has(S, "stack") && tk === 2 && r() < 0.038 * hm(S, "stack")) {
    let n = 0;
    lose(S, 1, 0.3);
    S.shk[1] *= 0.7;
    S.ppl = S.ppl.filter((p) => {
      if (p.z === 1 && r() < 0.035) {
        n++;
        return false;
      }
      return true;
    });
    S.tally.fire = (S.tally.fire || 0) + n;
    trust(S, 1, -9);
    tell(S, `It went up from the third floor. ${n} did not get down.`, "bad", 1);
  }
  for (const a of [0, 1, 2]) for (const b of [0, 1, 2]) S.scar[a][b] *= old3;
  for (const a of [0, 1, 2]) for (const b of [0, 1, 2]) if (a !== b) S.G[a][b] = S.G[a][b].map((v) => v * old2);
  // a hard hand on the scales, until somebody counts the sacks
  for (let z = 0; z < 3; z++) {
    const l = S.lead[z];
    if (l.temper === 2 && !l.caught && S.t - l.since > TICKS * 2 && r() < 0.011) {
      l.caught = 1;
      for (const b of [0, 1, 2]) if (b !== z && S.pact[pairOf(z, b)].on) hurt(S, b, z, 3, 12);
      tell(S, `${l.n} has been keeping back a quarter of what the ${LEVELS[z]} promised. Somebody counted.`, "bad", z);
    }
  }
  PAIRS.forEach(([a, b], i) => {
    const p = S.pact[i];
    if (p.on)
      for (const [x, w] of [
        [a, b],
        [b, a],
      ])
        if (grudge(S, x, w) > TUNE.snap && !(w === 2 && mo[x] < 7) && S.t - p.last > TICKS * 1.5 && r() < 0.05) {
          p.on = false;
          p.open = true;
          p.broke = S.t;
          S.breaks = (S.breaks || 0) + 1;
          hurt(S, w, x, 3, 12);
          trust(S, x, -6);
          trust(S, w, -6);
          const g = S.G[x][w],
            k = g.indexOf(Math.max(...g));
          tell(
            S,
            `The ${LEVELS[x]} have stopped dealing with the ${LEVELS[w]}. ${["They say there are too many of them.", "They say it is about the food.", "They say it is about the land.", "They say they were cheated.", "They say they bring the sickness."][k]}`,
            "bad",
            x,
          );
          S.broken = { i, x, w, k };
          ease(S, x, w, 0.82);
          break;
        }
  });
  PAIRS.forEach(([a, b], i) => {
    const p = S.pact[i];
    if (
      !p.on &&
      !S.lost[a] &&
      !S.lost[b] &&
      S.t - p.broke > TICKS * 8 &&
      Math.max(grudge(S, a, b), grudge(S, b, a)) < 40 &&
      r() < 0.02
    ) {
      p.on = true;
      p.open = true;
      p.last = S.t;
      for (const k of mine(i)) S.terms[k] = 1;
      tell(
        S,
        `Somebody in the ${LEVELS[a]} has started trading with the ${LEVELS[b]} again. Nobody announced it.`,
        "",
        a,
      );
    }
  });
  S.apart = S.pact.some((p) => p.on) ? 0 : S.apart + 1;
  // how foul the city is: the more of them and the fewer beds, the worse, unless somebody is made to carry it away
  const crowd = c.z.map((n, z) => n / Math.max(6, S.beds[z])),
    foul = Math.min(
      1.6,
      (c.z[1] / 900) ** 0.6 *
        Math.min(1.6, crowd[1]) *
        [1.35, 0.85, 0.42][P.pits] *
        dn9(S, "lined", 0.55) *
        dn9(S, "pipe", 0.7) *
        (1 - 0.25 * S.served[1]) *
        (0.85 + 0.2 * S.close[1] + 0.5 * S.shsh[1]) *
        (1 - 0.6 * S.bathd) +
        0.1 +
        Math.min(0.2, S.B.works * 0.011) +
        0.14 * hm(S, "night"),
    );
  S.filth += (foul - S.filth) * 0.04;
  S.sour = clampN(
    S.sour +
      (Math.max(0, S.filth - 0.38) * 0.055 * (1 - 0.45 * S.bank) * wr9(S, "pipe", 1.7) * wr9(S, "ditch", 1.4) -
        S.sour / 24) *
        dt,
    0,
    0.4,
  );
  // the six that never quite leave. They live on how people live
  const Q = { rain: tk >= 7 && tk < 14, mo, crowd },
    slop = [1.45, 0.9, 0.42][P.pits];
  S.load = [0, 0, 0];
  for (const k in SOFT) {
    if (k === "court") {
      if (S.soft.court) court9(S, c, dt);
      continue;
    }
    const f = SOFT[k][3],
      l = S.L[k],
      pre = [...l],
      sea = 1 + SH[k].amp * Math.cos(((tk - PEAK[k]) / TICKS) * 6.2832);
    for (let z = 0; z < 3; z++) {
      const t =
        sea *
        habOf(S, k) *
        (k === "third" && z === 2 ? 0.3 + 1.7 * S.bite * TUNE.gn : 1) *
        (S.soft[k] *
          f(S, z, Q) *
          slop *
          (k === "third" ? dn9(S, "ditch", 0.2) * dn9(S, "nets", 0.35) : 1) *
          (z === 2 && VECTOR[k]
            ? 0.45 + TUNE.vec * S.shsh[2]
            : z === 2 && WATERY[k]
              ? 0.55 + TUNE.wat * S.shsh[2]
              : 1) *
          (WATERY[k] ? 1 - 0.5 * S.served[z] : k === "gold" ? 1 - 0.2 * S.served[z] : 1) *
          (k === "bell" && z === 1 ? dn9(S, "brick", 0.5) : 1) *
          (z === 1 && WATERY[k] ? (1 - 0.6 * S.bathd) * (1 - 0.45 * eff(S, 1)) : 1) *
          (k === "quick" && S.mod.graves > S.t && z > 0 ? 1.4 : 1) *
          (z > 0 && WATERY[k] ? 1 + 1.7 * (S.fg || 0) : 1) *
          (z === 1 ? wr9(S, "stack", 1.2) : 1) *
          (k === "quick" || k === "gold" ? [1, dn9(S, "pipe", 0.55), wr9(S, "pipe", 1.5)][z] : 1) *
          (k === "quick" ? wr9(S, "fresh", 1.7) : 1) *
          (z === 2 ? 1 - 0.45 * S.bank : 1) *
          Math.min(1.5, (c.z[z] / 420) ** 0.5) *
          (1 + (TUNE.big * Math.max(0, c.n - 1400)) / 1400) *
          0.105 +
          (z === 2 && BOMA[k]
            ? S.soft[k] * S.shsh[2] * BOMA[k](S, Q) * Math.min(1.3, (S.shk[2] / 260) ** 0.4) * TUNE.boma
            : 0));
      const e = t / 0.015,
        R0 = Math.min(14, TUNE.sr * e * SH[k].r) * (0.85 + 0.3 * r()),
        M = S.imm[k],
        was = pre[z],
        rest = pre[0] + pre[1] + pre[2] - was,
        got = Math.max(0, 1 - M[z] - was) * (1 - Math.exp(-R0 * (was + 0.0006 + 0.03 * rest)));
      M[z] = Math.max(0, Math.min(1, M[z] * (1 - Math.min(0.2, TUNE.sw * SH[k].w * (0.35 + 0.65 * e))) + was));
      l[z] = clampN(got, 0, SH[k].cap * (0.8 + 0.4 * S.r()));
      S.rs0[k][z] += R0;
      S.load[z] += l[z] * SH[k].h;
      S.softT[k][0] += l[z] * c.z[z];
      if (l[z] > 0.055 && c.z[z] > 40 && S.t - (S.told[k] ?? -999) > TICKS * 9 && r() < 0.2) {
        S.told[k] = S.t;
        tell(
          S,
          `One in ${Math.max(3, Math.round(1 / l[z]))} in the ${LEVELS[z]} ${l[z] > 0.2 ? "are" : "is"} ${SOFT[k][1]}.`,
          "bad",
          z,
        );
      }
    }
  }
  S.load = S.load.map((v, z) =>
    Math.min(0.7, v * (0.8 + 0.85 * S.rough[z] + (z === 1 ? 0.2 * S.close[1] + 0.75 * S.smk : 0)) * 1),
  );
  for (let z = 0; z < 3; z++) if (S.load[z] > 0.2 && z !== 1) sore(S, z, 1, 4, 9 * (S.load[z] - 0.2) * yr);
  // somewhere to put the sick, built slowly and long before it is wanted
  S.far = S.B.far * 40 * sound(S) * (S.stay ? 1 - TUNE.beds : 1);
  // and the six that come for everybody
  const O = S.out,
    HK = O && HARD[O.k];
  let ill = [0, 0, 0],
    illN = c.ill;
  if (illN) for (const p of S.ppl) if (p.i) ill[p.z]++;
  S.ill3 = ill;
  const apart2 = P.sick === 1 && illN ? Math.min(1, S.far / Math.max(1, illN * 0.45)) : 0;
  if (O && P.sick === 1 && illN) {
    O.apN = (O.apN || 0) + illN;
    O.apS = (O.apS || 0) + apart2 * illN;
    O.apart = O.apS / O.apN;
  }
  let force = [0, 0, 0],
    fresh = 0,
    dead = 0,
    dz = [0, 0, 0];
  if (O) {
    const spoil = O.k === "glass" || O.k === "ember" ? wr9(S, "fresh", 1.25) * wr9(S, "ditch", 1.15) : 1,
      mix = HK.air ? 0.085 : 0.11,
      leak = (a, b) => (!HK.air || openP[pairOf(a, b)] ? mix : 0.0004),
      cut = HK.air ? 1 - (P.sick === 1 ? 0.12 : 0) - 0.46 * apart2 : 1 - 0.36 * apart2,
      R = HK.R(S, Q),
      tired = O.k === "lodger" || O.k === "vow" ? Math.max(0.15, 1 - (S.t - O.t0) / TICKS / 14) : 1;
    force = [0, 1, 2].map(
      (z) =>
        1 -
        Math.exp(
          ((-R[z] * (1 + TUNE.boom * boom(c.n)) * (TUNE.hr[O.k] || 1.4)) / HK.D) *
            spoil *
            (z === 1 && O.k === "glass" ? 1 - 0.4 * eff(S, 1) : 1) *
            (O.k === "glass" ? 1 - 0.35 * S.served[z] : O.k === "ember" ? 1 - 0.2 * S.served[z] : 1) *
            (z === 2 && (O.k === "glass" || O.k === "ember") ? 0.6 + 0.9 * S.shsh[2] : 1) *
            (0.88 + 0.55 * S.rough[z]) *
            cut *
            (P.sick === 2 ? (z === 1 ? 1.22 : 0.76) : 1) *
            tired *
            (1 + TUNE.slip * (S.slip || 0)) *
            ((0.86 * ill[z]) / Math.max(8, c.z[z]) +
              [0, 1, 2].reduce(
                (a, b) =>
                  a +
                  (b === z
                    ? 0
                    : (leak(z, b) * (z === 1 || b === 1 ? 1 + 0.25 * S.mktd : 1) * ill[b]) / Math.max(8, c.z[b])),
                0,
              ) +
              (z === 1 ? (0.4 * apart2 * (ill[0] + ill[2]) * (0.08 + 0.6 * S.sanN)) / Math.max(8, c.z[1]) : 0)) *
            (z === 1 && HK.air ? 1 + 0.08 * S.bathd : 1),
        ),
    );
    if (O.k === "kneel" && S.t - O.t0 < 8)
      force[2] += 0.16 * (1 - 0.45 * S.bank) * (1 - Math.min(0.6, (S.dam - 1) * 0.18));
  }
  const era2 = TUNE.deadly[S.era];
  // people who are not frightened have fewer children
  if (P.sick === 2) {
    S.shun = S.shun || year(S);
    if (O && O.told)
      for (const z of [0, 1, 2]) {
        trust(S, z, -0.16);
        if (z !== 1) sore(S, 1, z, 4, 9 * dt);
      }
  }
  const care = P.sick === 1 ? 0.35 * Math.min(1, S.far / Math.max(20, c.n * 0.09)) : P.sick === 2 ? -0.1 : 0,
    settled =
      1 -
      0.022 *
        ["prop", "core", "terrace", "race", "brick", "lined", "legs", "rot", "nets", "barn"].filter(
          (k) => has(S, k) && gd(S, k) > 0.6,
        ).length;
  const lean = Math.min(1, (S.fd[0] + S.fd[1] + S.fd[2]) / Math.max(1, c.n * 0.3)),
    birth =
      0.225 *
      FERT *
      FAST *
      dt *
      (0.5 + 0.5 * lean) *
      clampN(((S.head ?? 1.2) - TUNE.lo) / 0.4, 0.12, 1) *
      (1 - 0.35 * Math.min(1, S.load[2] + S.load[1])),
    dry9 = S.L.court.map((v, z) => 1 - 1.15 * v),
    out = [],
    leave = 0.05 * FAST * dt;
  for (const p of S.ppl) {
    const a = p.a,
      h = S.hunger[p.z];
    let q = a < 2 ? 0.085 : a < 6 ? 0.026 : a < 14 ? 0.006 : a < 50 ? 0.0085 : a < 60 ? 0.026 : a < 70 ? 0.062 : 0.15,
      why = a > 55 ? "age" : a < 14 ? "child" : "age";
    const ld = S.load[p.z],
      qs =
        (a < 6 ? 0.17 * ld : a < 14 ? 0.03 * ld : a < 55 ? 0.022 * ld : 0.2 * ld) *
        TUNE.sd *
        (1 - care) *
        (S.mod.kids && p.z === 1 && a > 5 && a < 14 ? 3 : 1);
    q = Math.min(0.9, q * (p.z === 0 ? (a < 6 ? 1.35 : 1.1) : 1) + qs);
    let k = 1 - (1 - q) ** (FAST * dt);
    const hk = h * h * (a < 6 || a > 55 ? 1.5 : 0.55) * dt * 2;
    if (r() < k) {
      S.yr.died++;
      if (r() < qs / q) {
        S.tally.soft++;
        let u = r() * ld;
        for (const n in S.L) {
          u -= S.L[n][p.z] * SH[n].h;
          if (u <= 0) {
            S.softT[n][1]++;
            break;
          }
        }
      } else S.tally[why]++;
      continue;
    }
    if (hk && r() < hk) {
      S.tally.hunger++;
      S.yr.died++;
      S.hungry = (S.hungry || 0) + 1;
      continue;
    }
    if (p.i) {
      if (HK.D === 1 || r() < 1 / HK.D) {
        p.i = 0;
        p.h = 1;
        if (O.k === "moth") p.im = true;
        if (O.k === "ember" && r() < 0.2) p.c = 1;
        const cf = O.great
          ? Math.min(0.97, takes9(S, S.fate.p) * (O.great > 1 ? 0.35 : 1.08) * (a < 6 || a > 55 ? 1.12 : 0.97))
          : Math.min(
              0.85,
              HK.cf *
                S.pow[O.k] *
                era2 *
                (a < 6 ? 1.35 : a < 14 ? 0.75 : a < 55 ? 0.95 : 1.6) *
                (opened(p, O.k) ? TUNE.wakecf : 1) *
                (1 + 0.7 * h + 0.9 * ld) *
                (1 - [0.64, 0.61, 0.55][S.era] * apart2) *
                (O.nurse && p.z === 1 ? 0.62 : 1),
            );
        if (r() < cf) {
          S.tally.hard++;
          S.yr.died++;
          dead++;
          dz[p.z]++;
          continue;
        }
      }
    } else if (
      O &&
      !p.h &&
      !(O.k === "moth" && p.im) &&
      !(S.stay && p.m && O.k === S.stay.k) &&
      !(O.k === "vow" && (a < 18 || a > 60)) &&
      r() < force[p.z] * (O.k === "kneel" && a < 14 ? 0.35 : 1) * (opened(p, O.k) ? TUNE.wake : 1)
    ) {
      p.next = 1;
      if (opened(p, O.k)) (O.wk ??= {})[p.wk] = (O.wk[p.wk] || 0) + 1;
      fresh++;
    }
    if (
      p.f &&
      a > 16 &&
      a < 43 &&
      r() <
        birth *
          dry9[p.z] *
          (1 - Math.min(0.85, h * 1.9)) *
          ([0.62, 1, 0.86][p.z] + TUNE.cot[p.z] * S.shsh[p.z]) *
          settled *
          (crowd[p.z] > 1.5 ? 0.85 : 1)
    ) {
      out.push({ a: 0, z: p.z, f: r() < 0.5, im: false, i: 0 });
      S.tally.born++;
      S.yr.born++;
    }
    if (p.z === 2 && a > 14 && a < 32 && c.w[2] > c.n * [0.27, 0.225, 0.185][P.hands] && r() < leave * 1.6) p.z = 1;
    else if (p.z === 1 && a > 14 && a < 40 && c.w[2] < c.n * [0.25, 0.205, 0.165][P.hands] && r() < leave * 2.4)
      p.z = 2;
    else if (p.z === 1 && a > 14 && a < 30 && c.z[0] < 14 + S.dam * 22 + c.z[1] * 0.09 && r() < leave * 0.3) p.z = 0;
    p.a += FAST * dt;
    out.push(p);
  }
  S.ppl = out;
  for (const p of S.ppl)
    if (p.next) {
      p.next = 0;
      p.i = 1;
    }
  if (O) {
    O.sick += fresh;
    for (const p of S.ppl) if (p.i) O.by[p.z]++;
    O.dead += dead;
    O.w.push(illN);
    for (let z = 0; z < 3; z++) if (dz[z]) S.grief[z] = Math.min(60, S.grief[z] + (95 * dz[z]) / Math.max(12, c.z[z]));
    if (!fresh && !illN) {
      S.out = null;
      {
        let q = 0;
        for (const z of [0, 1])
          for (const b of [0, 1, 2])
            if (b !== z && !S.door.tr[z][b] && (S.quar || S.door.own[`${z}${b}`])) {
              S.door.tr[z][b] = 1;
              S.door.own[`${z}${b}`] = 0;
              q = 1;
            }
        S.quar = 0;
        if (q) S.reopen = 1;
      }
      S.since = S.t;
      if (!O.great) S.slip = 0;
      const stays = lingers(S, O, c.n);
      for (const p of S.ppl) {
        if (p.h && OPENS[O.k]) p.wk = O.k;
        p.h = 0;
      }
      for (const w in O.wk || {})
        if (O.wk[w] > 7 && !(S.opened ??= {})[w + O.k]) {
          S.opened[w + O.k] = 1;
          tell(S, OPENS[w][O.k], "bad");
          S.heard.push({ y: year(S), t: OPENS[w][O.k], k: O.k });
        }
      const T = (S.hardT[O.k] = S.hardT[O.k] || { n: 0, sick: 0, dead: 0 });
      T.n++;
      T.sick += O.sick;
      T.dead += O.dead;
      if (O.sick >= Math.max(6, c.n * 0.02)) {
        S.marks.push({
          k: O.k,
          y: O.y,
          sick: O.sick,
          dead: O.dead,
          share: O.dead / O.n,
          ill: O.sick / O.n,
          apart: O.apart ?? 0,
        });
        if (!O.great) learn(S, O);
        tell(
          S,
          `${stays ? "It has not gone. There are always a few more." : "It has gone."} ${O.sick} had it and ${O.dead} died.${P.sick !== 1 || (O.apart ?? 1) < 0.4 ? " There was nowhere to put them." : ""}`,
          "bad",
        );
        S.name *= 1 - Math.min(0.7, (O.dead / O.n) * 2.6);
        const hit = O.by.map((v, z) => v / Math.max(8, c.z[z]));
        for (let z = 0; z < 3; z++) if (z !== O.z && hit[z] > 0.05) hurt(S, z, O.z, 4, Math.min(26, 8 + hit[z] * 60));
        if (O.road) for (const z of [0, 2]) sore(S, z, 1, 0, 5);
      }
    }
  }
  if (S.stay) smoulder(S, c, care, dt);
  if (S.guests && S.t > S.guests && !S.out) {
    S.guests = 0;
    for (const p of S.ppl)
      if (p.back) {
        p.z = p.z === 0 ? 1 : 0;
        p.back = 0;
      }
  }
  if (S.reopen) {
    S.reopen = 0;
    tell(S, "The paths are open again.", "");
  }
  // no room in the city, so they go and stand on somebody else's
  if (bedless > 0.05 && c.z[1] > 40) {
    let n = 0;
    for (const p of S.ppl)
      if (p.z === 1 && p.a > 14 && p.a < 45 && r() < 0.02 * bedless) {
        p.z = r() < 0.85 ? 2 : 0;
        n++;
        if (p.z === 2) S.spill = (S.spill || 0) + 1;
      }
    if (n) {
      sore(S, 2, 1, 0, (110 * n) / Math.max(40, c.z[2]));
      sore(S, 0, 1, 0, ((0.15 * n) / Math.max(8, c.z[0])) * 30);
    }
    if (tk === 20 && S.spill > Math.max(4, c.z[2] * 0.02)) {
      tell(S, `${S.spill} from the city have settled on Lowland ground. Nobody asked the Lowlands.`, "bad", 2);
    }
    if (tk === 20) S.spill = 0;
  }
  if (S.hunger[1] > 0.25) {
    let n = 0,
      g = 0;
    S.ppl = S.ppl.filter((p) => {
      if (p.z === 1 && p.a > 10 && p.a < 55 && r() < (S.hunger[1] - 0.15) * 0.06) {
        if (r() < 0.62) {
          p.z = 2;
          n++;
          return true;
        }
        g++;
        return false;
      }
      return true;
    });
    if (n) {
      sore(S, 2, 1, 0, Math.min(6, (80 * n) / Math.max(40, c.z[2])));
      S.fled = (S.fled || 0) + n + g;
    }
  }
  if (tk === 21 && S.fled > 6) {
    tell(S, `${S.fled} left the city to look for something to eat.`, "bad", 1);
    S.fled = 0;
  }
  // work pulls people in
  const W = (S.want = wanted(S, c)),
    hungry = Math.max(...S.hunger),
    room = S.free[1] + S.free[2];
  // they come from somewhere. It got there first
  if (hungry < 0.12 && mo[2] > 2 && S.world > 0) {
    const full = S.name * clampN(((S.head ?? 1.2) - TUNE.lo) / 0.3, 0, 1) * (0.3 + 0.7 * S.world);
    if (r() < Math.min(0.62, 0.05 + W * 0.011) * full) {
      const n = 3 + ((r() * 3) | 0);
      S.path = Math.min((S.path || 0) + n, 30 + c.n * 0.5);
      if (tk % 8 === 0 && S.t - (S.told.road ?? -999) > TICKS * 5) {
        S.told.road = S.t;
        const q = ROAD[S.era];
        S.said = ((S.said ?? -1) + 1) % q.length;
        tell(S, q[S.said], "", 2);
      }
    }
  }
  if (tk === 6 || tk === 18) {
    const F = [0, 1, 2].map((z) => fits9(S, c, z).work),
      to = F.indexOf(Math.max(...F)),
      cap = Math.max(1, c.w[to] + F[to]);
    if (F[to] > cap * 0.55 && !S.lost[to]) {
      let m = Math.ceil(Math.min(F[to] * 0.12, 2 + c.n * 0.012));
      for (const p of S.ppl)
        if (m > 0 && p.z !== to && F[p.z] < 5 && p.a > 15 && p.a < 40 && !p.i && r() < 0.3) {
          p.z = to;
          m--;
        }
    }
  }
  if (
    !S.ask &&
    !(S.out && S.out.told) &&
    tk % 4 === 1 &&
    (S.path || 0) >= Math.max(10, c.n * 0.06) &&
    (S.rush9 || S.t - (S.road0 ?? 0) > TICKS * (y < 6 ? 2 : y < 25 ? 4 : 6))
  ) {
    S.ask = {
      k: "road",
      z: 2,
      n: Math.round(Math.min(S.path, Math.max(26, c.n * 0.45))),
      big: S.rush9 ? 1 : 0,
      say: (S.t * 7 + S.path) % ROAD9.length,
      h: S.rush9 ? "There are a great many people on the path" : "There are people on the path",
      p: "",
      a: ROADA.map((q) => [q, ""]),
    };
    S.path = 0;
    S.rush9 = 0;
    S.road0 = S.t;
  }
  for (const p of S.ppl)
    if (p.road && !p.i && r() < 0.16) {
      p.road = 0;
      if (c.z[0] < S.B.mine * 50 + 8 && r() < 0.22) p.z = 0;
      else if (W > 0 || r() < 0.4) p.z = 1;
    }
  S.name = clampN(S.name + ((1 - S.name) / 9 - 1.1 * Math.max(0, hungry - 0.1) * S.name) * dt, 0.03, 1);
  if (tk === 22 && S.name < 0.4 && !S.yr.came && S.t - (S.told.name ?? -999) > TICKS * 6) {
    S.told.name = S.t;
    tell(S, "Nobody has come down the path this year. People talk.", "bad");
  }
  if (tk === 18 && S.fd[0] + S.fd[1] + S.fd[2] < c.n * 0.66 && c.n > 60 && S.t - (S.told.barn ?? -999) > TICKS * 3) {
    S.told.barn = S.t;
    tell(S, `What is in the barns will not last to the next harvest.`, "bad", 2);
  }
  if (S.empty && S.t === S.empty + TICKS * 3)
    tell(S, "Nobody has come down the path in three years. They have stopped lighting the lamp at the top.", "bad", 2);
  // it comes when it comes, but it does say so first
  if (!O && !S.omen && S.t > S.due - TICKS * 1.6) {
    S.omen = comes(S, Q);
    if (S.omen) {
      tell(S, HARD[S.omen].omen, "bad");
      note(S, 2, "Something is not right", HARD[S.omen].omen, 1, "bad", S.far < c.n * 0.07 ? "build1" : "ways");
    } else S.due += TICKS;
  }
  if (!S.out && S.omen && S.t > S.due && (S.omen !== "kneel" || tk > 9)) {
    spark(S, S.omen);
    S.omen = null;
    S.due =
      S.t + TICKS * ([13, 10, 7][S.era] + r() * [7, 7, 5][S.era]) * S.mul.due * (1 - 0.4 * Math.min(1.2, boom(c.n)));
  }
  // whether each of them still listens to you
  for (let z = 0; z < 3; z++) {
    const gr = [0, 1, 2].reduce((a, b) => a + (b === z ? 0 : grudge(S, z, b)), 0) / 2,
      C = [
        TUNE.hunger * S.hunger[z],
        62 * S.load[z],
        S.grief[z],
        (z === 1 ? 12 * bedless : 0) +
          (y > 12 ? 34 * S.rough[z] * Math.min(1, (y - 12) / 20) : 0) +
          Math.max(0, S.walk[z] - 17) * 0.9 +
          (z === 1 ? 9 * S.smk - 4 * S.mktd : 0),
        gr * TUNE.grudge,
        TUNE.tired * (S.B.hall ? 0.6 : 1) * Math.max(0, y - 45) + (hush ? 8 : 0),
      ],
      to = 85 - C.reduce((a, b) => a + b, 0);
    C.forEach((v, k) => (S.con[z][k] += (v - S.con[z][k]) * dt * 0.4));
    S.grief[z] *= Math.exp(-dt / 5);
    trust(S, z, (to - S.stand[z]) * dt * (to < S.stand[z] ? 0.5 : 0.3));
    const was = S.lost[z];
    if (!was && S.stand[z] < 16 && y > 5) {
      S.lost[z] = 1;
      {
        const o = S.con[z].map((v, k) => [v, k]).sort((a, b) => b[0] - a[0]);
        S.why.push({
          y,
          z,
          k: o
            .filter((q, n) => !n || q[0] > o[0][0] * 0.45)
            .slice(0, 2)
            .map((q) => q[1]),
        });
      }
      tell(S, `The ${LEVELS[z]} have stopped listening to you.`, "bad", z);
      PAIRS.forEach((p, i) => {
        if (p.includes(z) && S.pact[i].on) {
          S.pact[i].on = false;
          S.pact[i].open = true;
          S.pact[i].broke = S.t;
          S.cut++;
        }
      });
    } else if (was && S.stand[z] > 30) {
      S.lost[z] = 0;
      tell(S, `The ${LEVELS[z]} will hear you out again.`, "", z);
    }
  }
  S.out2 = S.lost[0] + S.lost[1] + S.lost[2] > 1 ? (S.out2 || 0) + 1 : 0;
  // building goes on by itself, as fast as there is lumber and somebody to do it
  if (tk === 3 && c.z[1] > 90 && S.shsh[1] > 0.2 && r() < 0.13 * S.shsh[1]) {
    const f = 0.3 + r() * 0.4;
    let n = 0;
    S.shk[1] *= 1 - f;
    S.ppl = S.ppl.filter((p) => {
      if (p.z === 1 && r() < 0.05 * f * S.shsh[1]) {
        n++;
        return false;
      }
      return true;
    });
    S.tally.fire = (S.tally.fire || 0) + n;
    S.yr.died += n;
    trust(S, 1, -7);
    tell(S, `A fire went through the shacks. ${n ? `${n} did not get out.` : "Everybody got out."}`, "bad", 1);
  }
  for (let z = 0; z < 3; z++) settle(S, z, count1(S, z));
  // the ones nearest the mine are nearest the wind
  if (tk === 21) {
    let n = 0;
    const m = Math.max(1, S.housed[0] + S.shk[0]),
      k =
        ((S.shk[0] * 0.034 + S.housed[0] * 0.003) / m) *
        [0.7, 1, 1.4][S.era] *
        S.mul.cold *
        (1 + 1.3 * (1 - (S.tbH ?? 1))) *
        (1 - 0.6 * eff(S, 0)) *
        (1 - 0.75 * Math.min(1, (S.B.hearth * 110) / Math.max(1, c.z[0])));
    S.ppl = S.ppl.filter((p) => {
      if (p.z === 0 && r() < k * (p.a < 6 || p.a > 55 ? 2 : 0.6)) {
        n++;
        return false;
      }
      return true;
    });
    S.tally.cold = (S.tally.cold || 0) + n;
    S.yr.died += n;
    if (n > 2 && S.t - (S.told.cold ?? -999) > TICKS * 4) {
      S.told.cold = S.t;
      tell(S, `${n} froze in the turf houses by the mine.`, "bad", 0);
    }
  }
  if (c.z[0] > 12) S.dam += 0.00035 * Math.sqrt(c.z[0]) * (S.dam < 4 ? 1 : 0.2);
  for (let z = 0; z < 3; z++)
    if (S.t >= S.lead[z].till) {
      const o = S.lead[z],
        n = (S.lead[z] = heir(S, z, o));
      PAIRS.forEach((p, i) => {
        if (p.includes(z)) S.pact[i].open = true;
      });
      trust(S, z, 7);
      if (S.lost[z]) S.stand[z] = Math.max(S.stand[z], 33);
      for (const b of [0, 1, 2]) if (b !== z) ease(S, z, b, 0.72);
      S.fresh = z;
      tell(
        S,
        `${o.n} is dead. ${n.n} speaks for the ${LEVELS[z]} now, and is ${TEMPER[n.temper]}. What was agreed can be opened again.`,
        "",
        z,
      );
    }
  if (S.hungry && tk % 6 === 5) {
    if (S.hungry > 2) tell(S, `${S.hungry} died hungry.`, "bad", S.hunger[1] > S.hunger[2] ? 1 : 2);
    S.hungry = 0;
  }
  S.t++;
  const c2 = count(S);
  S.hist.push([
    c2.z[0],
    c2.z[1],
    c2.z[2],
    c2.ill,
    +hungry.toFixed(2),
    ...PAIRS.map(([a, b], i) => (S.pact[i].on ? Math.round(Math.max(grudge(S, a, b), grudge(S, b, a))) : 100)),
  ]);
  if (O) {
    const y6 = S.epiY || (S.epiY = {});
    y6[O.k] = (y6[O.k] || 0) + fresh;
  }
  if (S.t % TICKS === 0) {
    S.epi.push([
      Object.keys(SOFT).map((k) => +(S.L[k].reduce((a, v, z) => a + v * c2.z[z], 0) / Math.max(1, c2.n)).toFixed(4)),
      S.epiY || {},
      c2.n,
    ]);
    S.epiY = {};
    S.pyr.push(pyramid(S));
  }
  if (c2.n < 8 || c2.w[1] + c2.w[2] < 3) {
    S.over = "empty";
    tell(S, "Nobody is left to light the fires.", "bad");
  } else if (S.out2 > TICKS * TUNE.grace) {
    S.over = "outed";
    tell(S, "They have stopped asking you.", "bad");
  } else if (S.apart > TICKS * 8) {
    S.over = "split";
    tell(S, "Eight years without a treaty that held. It is three places now.", "bad");
  } else if (!S.over && !S.kept && !S.fate.on && !S.out && beaten(S)) {
    S.kept = year(S);
    for (const z of [0, 1, 2]) trust(S, z, 12);
    note(
      S,
      2,
      "They know what it was",
      `Both of the things that kept coming back have a name, and neither is coming back.`,
      null,
      "good",
      S.fate.said > 1 ? "coming" : "",
      S.fate.said > 1
        ? `${FATE[S.fate.k].n} is still coming.`
        : "People still find things by the road that nobody can explain.",
    );
  } else if (!S.over) decide(S, c2);
  return S;
}
