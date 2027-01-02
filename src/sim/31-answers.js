// whoever is less aggrieved pays the one who is more
function amends(S, i, f = 1) {
  const [a, b] = PAIRS[i],
    x = grudge(S, a, b) >= grudge(S, b, a) ? a : b,
    w = x === a ? b : a,
    pay = S.fd[w] * 0.16 * f;
  S.fd[w] -= pay;
  S.fd[x] += pay;
  if (w === 1) S.made1 = Math.max(0.2, (S.made1 ?? 1) - 0.12 * f);
  if (w === 0) {
    S.lake = Math.max(0.05, S.lake - 0.12);
  }
  ease(S, x, w, f > 1 ? 0.4 : 0.55);
  sore(S, w, x, 3, 5 * f);
  trust(S, x, 7 * f);
  trust(S, w, -4 * f);
  S.pact[i].paid = S.t;
  tell(S, `The ${LEVELS[w]} have paid the ${LEVELS[x]} something for it.`, "", x);
}
// sit two levels down. Nothing moves until both would shake on it
function strike(S, i, t) {
  if (PAIRS[i].some((z) => S.lost[z])) return false;
  const c = count(S),
    v = weigh(S, c, i, t);
  if (v[0] < 0 || v[1] < 0) return false;
  for (const k in t)
    if (!t[k] && S.cus?.[k]) {
      delete S.cus[k];
      S.kept9[k] = 0;
      const [a, b, n] = FLOW[k];
      trust(S, b, -7);
      hurt(S, b, a, 3, 7);
      tell(S, `${n} to the ${LEVELS[b]} was custom. It is not any more.`, "bad", b);
    }
  Object.assign(S.terms, t);
  const p = S.pact[i];
  p.on = true;
  p.open = false;
  p.last = S.t;
  const [a, b] = PAIRS[i];
  ease(S, a, b, 0.8);
  ease(S, b, a, 0.8);
  tell(S, `The ${LEVELS[a]} and the ${LEVELS[b]} have shaken on it.`, "", a);
  return true;
}
const mine = (i) => Object.keys(FLOW).filter((k) => pairOf(FLOW[k][0], FLOW[k][1]) === i);
function decide(S, c) {
  if (S.ask) return;
  if (S.t < TICKS * 3 || S.t - (S.lastAsk || -99) < TICKS * 1.6) {
    if (
      !(S.out && !S.out.told) &&
      !(S.out && S.out.told && !S.out.help && S.out.by[1] > c.z[1] * 0.12) &&
      !(S.out && !S.out.cure && (S.know[S.out.k] || 0) > 1) &&
      !S.broken
    )
      return;
  }
  for (const k in ASKS) {
    const A = ASKS[k];
    if (S.t - (S.asked[k] ?? -9999) < A.gap * TICKS) continue;
    if (!A.when(S, c)) continue;
    S.asked[k] = S.t;
    S.lastAsk = S.t;
    S.ask = {
      k,
      z: A.z,
      h: typeof A.h === "function" ? A.h(S) : A.h,
      p: A.p(S, c),
      a: A.a.map((x) => [typeof x[0] === "function" ? x[0](S) : x[0], typeof x[1] === "function" ? x[1](S) : x[1]]),
    };
    if (A.once) A.once(S);
    return;
  }
  if (S.t - (S.lastAsk || -99) < TICKS * 1.6 || S.out) return;
  for (const id in SCHEMES) {
    // one at a time. They have to live with the last one for a while first
    if (!S.seen[id] && S.t - (S.sch9 ?? -999) < TICKS * 5) continue;
    const q = SCHEMES[id],
      g = SCHEMES[id].w;
    if (
      S.t - (S.offer[id] ?? -9999) < (id === "peace" ? 22 : 13) * TICKS ||
      !q.when(S, c) ||
      g.every((w) => barred(S, w[0]))
    )
      continue;
    S.offer[id] = S.t;
    if (!S.seen[id]) S.sch9 = S.t;
    S.seen[id] = S.seen[id] || S.t;
    S.lastAsk = S.t;
    S.ask = {
      k: "offer",
      id,
      z: q.z,
      h: q.n,
      p: q.q,
      a: [...g.map((w) => [w[1], w[2]]), ["Not yet", "They go on living with it, and will ask again"]],
    };
    return;
  }
}
function answer(S, i) {
  if (S.ask.k === "offer") {
    const { id, z } = S.ask;
    S.ask = null;
    if (i < 2) begun(S, SCHEMES[id].w[i][0]);
    else trust(S, z, -1);
    return;
  }
  if (S.ask.k === "road") {
    const n = S.ask.n;
    S.ask = null;
    settle9(S, i, n);
    return;
  }
  if (S.ask.k === "table5") {
    rise5(S, Array.isArray(i) ? i : S.ask.d.map((q) => q.opts[0]));
    return;
  }
  const A = ASKS[S.ask.k];
  S.deeds.push({ y: year(S), z: S.ask.z, ok: 0, t: `${S.ask.h}: ${S.ask.a[i][0].toLowerCase()}.` });
  S.ask = null;
  A.a[i][2](S, count(S));
  if (S.ppl.length < 8) S.over = "empty";
}
const soil9 = (S, x, y) =>
  strD(x, y) < 3 ||
  bogAt(S, x, y) ||
  (S.bog < 0.98 && bogV(x, y) > 1 - Math.min(0.98, S.bog + 0.12) && cell(x, y) !== 4)
    ? 2
    : waterD(x, y) < WETD
      ? 0
      : 1;
if (typeof module !== "undefined")
  module.exports = {
    kept9,
    first9,
    major8,
    left8,
    soil9,
    needs,
    takes9,
    SH,
    gd,
    hm,
    age9,
    QUICK,
    fits9,
    ROADA,
    got5,
    offer5,
    perHome,
    capR,
    dig,
    roomG,
    seep,
    unlock,
    openAll,
    UN,
    keepUp,
    acNow,
    crewsOf,
    bogAt,
    bogV,
    strD,
    fishOf,
    front,
    thick,
    bind5,
    capT,
    capI,
    KY,
    KS,
    HABITS,
    dropHab,
    demand,
    sweeten,
    payUp,
    held9,
    rise5,
    dueY,
    PROJ,
    startPj,
    eff,
    pjPay,
    pleas,
    rush,
    thick,
    front,
    haul8,
    stores,
    cost,
    locked,
    ready,
    need9,
    FATE,
    SIGNS,
    lev9,
    HARD,
    GROUND,
    LUCK,
    yardMax,
    beaten,
    has2: 0,
    ASKS,
    STOP,
    smokeAt,
    EXCL,
    way,
    plots,
    fell,
    giveUp,
    fit,
    auto,
    patchAt,
    walkFrom,
    waterD,
    meadow,
    measure,
    feelsAt,
    BUILD,
    order,
    noBuild,
    cancel,
    dryRoom,
    HOME,
    willing,
    pull,
    wayCost,
    SCHEMES,
    WAY,
    barred,
    begun,
    has,
    spark,
    HARD,
    SOFT,
    rng,
    PAIRS,
    FLOW,
    CAUSES,
    weigh,
    strike,
    amends,
    mine,
    grudge,
    months,
    newGame,
    step,
    answer,
    count,
    year,
    LEVELS,
    TICKS,
  };
