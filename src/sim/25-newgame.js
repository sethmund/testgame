// the first five things, and nobody moves on until they are down
const FIRST = ["farm", "gran", "camp", "saw", "mine", "works"];
function found(S, at) {
  const k = FIRST[S.first];
  if (!at || fit(S, k, at)) return false;
  if (k === "farm") {
    const p = patch("f", at.x, at.y);
    S.land.push(p);
  } else if (k === "camp") S.land.push(patch("t", at.x, at.y));
  else S.P.push({ k, x: at.x, y: at.y, a: at.a || 0, id: ++S.pid });
  S.B[k]++;
  S.pv++;
  if (++S.first >= FIRST.length) {
    S.first = null;
  }
  return true;
}
// last: what the canyon before this one had. Nobody gets the same two sicknesses, or the same thing coming, twice running
function newGame(seed, bare, last) {
  const S = {
      rs: seed | 0,
      t: 0,
      ppl: [],
      fd: [6, 9, 24],
      tm: 36,
      or: 6,
      tl: [0.6, 0.7, 0.6],
      wood: 1,
      dug: 0,
      lake: 1,
      dry0: -99,
      ship: {},
      silt: 0,
      beds: [14, 14, 24],
      shk: [11, 12, 17],
      P: [],
      pid: 3,
      pv: 1,
      pd: 0,
      housed: [0, 0, 0],
      mod: {},
      imm: Object.fromEntries(Object.keys(SOFT).map((k) => [k, [0, 0, 0]])),
      rs0: Object.fromEntries(Object.keys(SOFT).map((k) => [k, [0, 0, 0]])),
      smk: 0,
      bathd: 0,
      mktd: 0,
      sanN: 0,
      pop: [],
      offer: {},
      lat: [],
      big: 0,
      days: 0,
      free: [0, 0, 0],
      empty: [0, 0, 0],
      walk: [4, 4, 4],
      shsh: [1, 1, 1],
      rough: [0.3, 1, 0.35],
      door: {
        in: [1, 1],
        tr: [
          [1, 1, 1],
          [1, 1, 1],
        ],
        own: {},
      },
      close: [1, 1, 1],
      wet: [1, 1, 1],
      served: [0, 0, 0],
      B: {
        mine: 1,
        far: 0,
        bath: 0,
        mkt: 0,
        hall: 0,
        cist: 0,
        hearth: 0,
        levee: 0,
        smoke: 0,
        grave: 0,
        saw: 1,
        yard: 0,
        store: 0,
        yd0: 0,
        yd1: 0,
        st0: 0,
        st2: 0,
        cabin: 0,
        barr: 0,
        stilt: 0,
        w0: 0,
        w1: 0,
        w2: 0,
        works: 1,
        farm: 1,
        camp: 1,
        gran: 1,
      },
      land: newLand(),
      epi: [],
      never: [],
      q: [],
      led: [],
      ir: 14,
      cond: 1,
      built: 0,
      dam: 1,
      clim: 1,
      sky: "fair",
      out: null,
      hist: [],
      pyr: [],
      marks: [],
      news: [],
      ask: null,
      over: null,
      asked: {},
      hunger: [0, 0, 0],
      filth: 0,
      G: [0, 1, 2].map(() => [0, 1, 2].map(() => [0, 0, 0, 0, 0])),
      pact: PAIRS.map(() => ({ on: true, open: false, last: 0, broke: 0 })),
      high: 1,
      bank: 0.2,
      cut: 0,
      con: [0, 1, 2].map(() => [0, 0, 0, 0, 0, 0]),
      why: [],
      go: [null, null, null],
      did: {},
      done: [],
      barn: 0,
      world: 1,
      terms: { mh_l: 2, ml_l: 2, ml_c: 1, hm_o: 2, hm_w: 2, mh_m: 2, hl_w: 2, lh_f: 2, ml_m: 2, lm_f: 2, lm_t: 2 },
      apart: 0,
      scar: [0, 1, 2].map(() => [0, 0, 0]),
      stand: [66, 66, 66],
      grief: [0, 0, 0],
      lost: [0, 0, 0],
      name: 1,
      sour: 0,
      far: 0,
      slag: 0,
      gone: {},
      seen: {},
      load: [0, 0, 0],
      L: {},
      soft: {},
      softT: {},
      hardT: {},
      told: {},
      tally: { born: 0, came: 0, age: 0, child: 0, hunger: 0, soft: 0, hard: 0, flood: 0 },
      yr: { born: 0, came: 0, died: 0 },
      cost: 0,
      bonus: 0,
      pol: { hands: 1, pits: 1, sick: 0, grain: 1, forge: 1, court: 0 },
    },
    r = rng(S);
  S.r = r;
  S.P.push(
    { k: "mine", x: 240, y: 118, a: 0, id: 1 },
    { k: "works", x: 398, y: 0, a: 0, id: 2 },
    { k: "gran", x: 868, y: 300, a: 0, id: 3 },
  );
  start8(S);
  const add = (z, a, im) => S.ppl.push({ a, z, f: r() < 0.5, im, i: 0 });
  [
    [0, 4],
    [1, 7],
    [2, 9],
  ].forEach(([z, n]) => {
    for (let k = 0; k < n; k++) add(z, 17 + r() * 20, true);
  });
  for (let k = 0; k < 8; k++) add(k % 3, r() * 12, false);
  S.ppl.forEach((p, k) => (p.f = k % 2 === 0));
  {
    const at = auto(S, "saw");
    if (at) S.P.push({ k: "saw", ...at, id: ++S.pid });
  }
  {
    const pick = (o, no) => {
        const l = Object.keys(o).filter((k) => !no.includes(o[k][0]));
        return l[(r() * l.length) | 0];
      },
      a = pick(GROUND, []),
      b = pick(GROUND, [GROUND[a][0]]),
      g = pick(LUCK, [GROUND[a][0], GROUND[b][0]]);
    S.tr = [a, b, g];
    S.mul = { ore: 1, wood: 1, soil: 1, wet: 1, dry: 1, cold: 1, sore: 1, due: 1, dam: 0 };
    for (const q of [GROUND[a], GROUND[b], LUCK[g]]) S.mul[q[0]] = q[1];
    if (S.mul.dam) S.dam = 2.2;
    S.B0 = { ...S.B };
    const F = Object.keys(FATE),
      k = F[(r() * F.length) | 0],
      Y = 84 + ((r() * 22) | 0);
    S.fate = {
      k,
      y: Y,
      // nothing is said until somebody has worked it out, and by then it is about twelve years off
      said: 1,
      at: [0, Y - TUNE.warn - ((r() * 3) | 0), Y - 7, Y - 3],
      on: 0,
      done: 0,
      waves: 0,
    };
    S.know = {};
    S.heard = [];
    S.pj = [0, 1, 2].map(() => ({ v: 0, on: 0, r: 1 }));
    S.prom = [];
    S.word = [null, null, null];
    S.refus = [0, 0, 0];
    S.sweet = [0, 0, 0];
    S.deeds = [];
    S.hab = {};
    S.asked = {};
    S.mend = [1, 1, 1];
    S.nm = "Foulground";
    S.bk = {};
    S.offer = [null, null, null];
    S.hurry = {};
    S.om = 0;
    S.gnat = 0.1;
    S.bite = 0;
    S.gray = 0;
    S.un = { ...THINGS };
    S.new9 = {};
    S.fg = 0;
    S.dsum = 0;
    S.loose = 0;
    S.ash = 0;
    S.bog = 0.4;
    S.fi = [1, 1, 1, 1];
  }
  const mixup = (a) =>
      a
        .map((k) => [r(), k])
        .sort((x, y) => x[0] - y[0])
        .map((x) => x[1]),
    roll = mixup(Object.keys(SOFT));
  // two of them in each canyon. Any two, but the ones from the last three canyons are less likely
  const lately = (k) => (last?.dealt || []).filter((g) => g.includes(k)).length;
  do
    S.never = Object.keys(HARD)
      .map((k) => [r() ** (1 + 2 * lately(k)), k])
      .sort((x, y) => x[0] - y[0])
      .map((x) => x[1])
      .slice(0, 5);
  while (last?.hard && last.hard.every((k) => !S.never.includes(k)));
  for (const k in SOFT) {
    const at = roll.indexOf(k);
    S.soft[k] = at < 3 ? 1.05 + r() * 0.85 : 0;
    S.L[k] = [0, 0, 0];
    S.softT[k] = [0, 0];
  }
  S.due = TICKS * (17 + r() * 11) * S.mul.due;
  S.lead = [0, 1, 2].map((z) => heir(S, z, null));
  bind5(S);
  weather(S);
  if (bare) {
    S.P = [];
    S.land = newLand();
    for (const k of FIRST) S.B[k] = 0;
    S.first = 0;
    S.pv++;
  }
  return S;
}
// the first three things that were ever built, put where they fit
function start8(S) {
  const m = S.P[0],
    w = S.P[1],
    g = S.P[2];
  S.P.length = 0;
  const R = rivAt(w.x);
  w.y = R.y - R.w / 2 - 24;
  for (const p of [m, w, g]) {
    p.a = lie(p.k, p.x, p.y);
    if (fit(S, p.k, p))
      for (let t = 0; t < 4000; t++) {
        const a = t * 2.4,
          d = Math.sqrt(t) * 2.4,
          q = { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d };
        q.a = lie(p.k, q.x, q.y);
        if (!fit(S, p.k, q)) {
          Object.assign(p, q);
          break;
        }
      }
    S.P.push(p);
  }
  for (const [k, s, x, y] of [
    ["farm", "f", 860, rivAt(860).y + rivAt(860).w / 2 + 34],
    ["camp", "t", 940, 262],
  ])
    for (let t = 0; t < 4000; t++) {
      const a = t * 2.4,
        d = Math.sqrt(t) * 2.4,
        q = { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d };
      if (!fit(S, k, q)) {
        S.land.push(patch(s, q.x, q.y));
        break;
      }
    }
}
function heir(S, z, last) {
  const n = NAMES.filter((x) => !(S.lead || []).some((l) => l && l.n === x));
  return {
    n: n[(S.r() * n.length) | 0],
    temper: last && S.r() < 0.5 ? last.temper : (S.r() * 3) | 0,
    since: S.t,
    till: S.t + TICKS * (last ? 11 + S.r() * 9 : 6 + S.r() * 12),
    gen: last ? last.gen + 1 : 1,
  };
}
const year = (S) => Math.floor(S.t / TICKS) + 1;
