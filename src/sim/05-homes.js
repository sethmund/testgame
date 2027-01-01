// where everything is to everything else. Only worked out again when something changes
function measure(S) {
  if (S.pd === S.pv) return;
  S.pd = S.pv;
  for (const z of [0, 1, 2]) {
    const H = S.P.filter((p) => p.k === HOME[z]);
    for (const h of H) {
      h.w = walkFrom(S, z, h.x, h.y);
      h.wd = waterD(h.x, h.y);
      h.cv = 0;
      h.ba = 0;
      h.mk = 0;
      h.sm = z === 1 ? smokeAt(S, h.x, h.y) : 0;
      h.sn = S.P.some((p) => p.k === "far" && Math.hypot(p.x - h.x, p.y - h.y) < NEARS) ? 1 : 0;
    }
    if (z === 1)
      for (const [k, R, N, f] of [
        ["bath", BATHR, 8, "ba"],
        ["mkt", MKTR, 14, "mk"],
      ])
        for (const w of S.P.filter((p) => p.k === k)) {
          const n = H.filter((h) => !h[f] && Math.hypot(h.x - w.x, h.y - w.y) < R)
            .sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y))
            .slice(0, N);
          n.forEach((h) => (h[f] = 1));
          w.use = n.length;
        }
    for (const w of S.P.filter((p) => p.k === "w" + z)) {
      const n = H.filter((h) => Math.hypot(h.x - w.x, h.y - w.y) < REACH).sort((a, b) => a.cv - b.cv || b.w - a.w);
      n.slice(0, SPAN).forEach((h) => (h.cv = 1));
      w.use = Math.min(SPAN, n.length);
    }
  }
}
const perHome = (S, z) => BUILD[HOME[z]].home * (z === 1 ? up9(S, "stack", 1.75) * up9(S, "brick", 1.4) : 1);
// people take the nearest bed they can stand, and if there is none they put something up next to where they work
function settle(S, z, n) {
  measure(S);
  const cap = perHome(S, z) * sound(S),
    H = S.P.filter((p) => p.k === HOME[z]).sort((a, b) => feelsAt(a) - feelsAt(b));
  let left = n,
    room = 0,
    walk = 0,
    served = 0,
    near = 0,
    damp = 0,
    L = 0,
    sm = 0,
    ba = 0,
    mk = 0,
    sn = 0;
  // the nearer the work, the fuller the house. People will double up for a short walk
  for (const h of H) {
    const f = feelsAt(h),
      w = willing(f),
      full = cap * w;
    room += cap * w;
    h.n = Math.min(left, full);
    left -= h.n;
    L += h.n;
    walk += h.n * h.w;
    served += h.n * h.cv;
    near += h.w < 10 ? h.n : 0;
    damp += h.n * DAMP(h);
    sm += h.n * h.sm;
    ba += h.n * h.ba;
    mk += h.n * h.mk;
    sn += h.n * h.sn;
  }
  S.free[z] = Math.max(0, room - n);
  S.empty[z] = Math.max(0, H.length * cap - L);
  const gap = left - S.shk[z];
  if (gap > 0) {
    const v = Math.min(gap, 0.6 + n * 0.012);
    S.shk[z] += v;
    if (z === 1) {
      ac(S, 1, "t", "Shacks", -v * 0.02);
      S.Tz[1] = Math.max(0, S.Tz[1] - v * 0.02);
      book(S, "t", 2, v * 0.02);
    }
  } else S.shk[z] += gap * 0.08;
  if (z === 2) {
    const f = S.land.filter((p) => p.s === "f" || p.s === "t"),
      a = f.reduce((q, p) => q + thick(S, p.x, p.y), 0) / Math.max(1, f.length);
    S.bite =
      ((H.reduce((q, h) => q + (h.n || 0) * thick(S, h.x, h.y), 0) * 0.4 + S.shk[2] * a) / Math.max(1, L + S.shk[2])) *
      dn9(S, "nets", 0.45);
  }
  S.beds[z] = room + S.shk[z] * (z === 1 ? 0.72 + 0.24 * clampN((240 - n) / 160, 0, 1) : 0.97);
  const m = Math.max(1, L + S.shk[z]);
  S.housed[z] = L;
  S.walk[z] = (walk + S.shk[z] * 4) / m;
  S.shsh[z] = S.shk[z] / m;
  S.rough[z] = S.shsh[z] * ROUGH[z];
  S.close[z] = (near + S.shk[z]) / m;
  S.wet[z] = (S.shk[z] * 1.45 + damp) / m;
  S.served[z] = served / m;
  if (z === 1) {
    const W = S.P.filter((p) => p.k === "works"),
      by = (k, R) =>
        W.filter((w) => S.P.some((p) => p.k === k && Math.hypot(p.x - w.x, p.y - w.y) < R)).length /
        Math.max(1, W.length);
    S.smk =
      Math.min(1, (sm + S.shk[1] * 0.85) / m) *
      Math.min(1, W.length / 5) *
      (S.mod.tall ? 0.4 : 1) *
      (S.mod.short ? 0.8 : 1);
    S.bathd = (ba + S.shk[1] * 0.6 * by("bath", BATHR)) / m;
    S.mktd = (mk + S.shk[1] * 0.6 * by("mkt", MKTR)) / m;
    S.sanN = sn / m;
  }
}
// in a small place somebody takes you in. In a big one nobody knows your name
const alone = (n) => clampN((n - 150) / 500, 0, 1);
const gone8 = (S, p) => {
  S.P.splice(S.P.indexOf(p), 1);
  S.B[p.k]--;
  S.pv++;
};
const lose = (S, z, f) => {
    for (const p of S.P.filter((q) => q.k === HOME[z])) if (S.r() < f) gone8(S, p);
  },
  dropOne = (S, k) => {
    if (k === "farm" || k === "camp") {
      const l = S.land.filter((q) => q.s === (k === "farm" ? "f" : "t")),
        p = l[(S.r() * l.length) | 0];
      if (p) giveUp(S, p);
      return;
    }
    const l = S.P.filter((p) => p.k === k),
      p = l[(S.r() * l.length) | 0];
    if (p) gone8(S, p);
  };
