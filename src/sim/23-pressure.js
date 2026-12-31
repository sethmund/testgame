// ---- everything above, a fortnight at a time
function extra(S, c, tk) {
  const dt = 1 / TICKS,
    r = S.r,
    rain = tk >= 7 && tk < 14;
  {
    const dry = dryRoom(S),
      over = Math.max(0, S.fd[2] - dry),
      v =
        over * 0.09 +
        Math.min(S.fd[2], dry) *
          TUNE.rot *
          dt *
          (S.sky === "flood" ? 1.8 : S.sky === "drought" ? 0.7 : 1) *
          (1 - 0.07 * Math.min(5, S.B.smoke));
    S.fd[2] -= v;
    book(S, "f", 3, v);
    S.gray = (S.gray || 0) * (1 - 1.3 * dt) + v;
    if (tk === 1) {
      const g = S.P.filter((p) => p.k === "gran"),
        H = S.P.filter((p) => BUILD[p.k].home);
      S.ryeN = g.length ? g.filter((p) => H.some((h) => Math.hypot(h.x - p.x, h.y - p.y) < 62)).length / g.length : 0;
    }
  }
  if (tk === 9 && S.sky === "flood") {
    const l = S.P.filter((p) => p.k === "yard" && waterD(p.x, p.y) < 48 && cell(p.x, p.y) !== 2);
    if (l.length) {
      const f = ((0.6 * l.length) / Math.max(1, S.B.yard)) * (1 - 0.7 * S.bank),
        n = Math.round(S.Rw[2] * f);
      if (n > 3) {
        S.Rw[2] -= n;
        tell(S, `${n} timber went down the river. You could walk on it.`, "bad", 2);
      }
      for (const p of l) if (S.B.yard > 1 && r() < 0.12) gone8(S, p);
    }
  }
  {
    const to =
      (S.sky === "flood" && tk >= 9 ? 1 : S.sky === "drought" ? 0.06 : rain ? 0.62 : tk < 7 ? 0.12 : 0.3) *
      dn9(S, "ditch", 0.4);
    S.gnat = (S.gnat || 0) + (to - (S.gnat || 0)) * 0.14;
    if (S.gnat > 0.8 && c.n > 80 && S.t - (S.told.gnat ?? -9999) > TICKS * 14) {
      S.told.gnat = S.t;
      tell(S, "The gnats have come right up the valley. People are eating with scarves on.", "bad", 2);
    }
  }
  if (S.loan && S.t >= S.loan.till) {
    let n = 0;
    for (const p of S.ppl)
      if (p.lent) {
        p.z = p.lent - 1;
        p.lent = 0;
        n++;
      }
    tell(S, `${n} of the ${S.loan.n} who were lent have gone home.`, "", S.loan.from);
    S.loan = null;
  }
  for (const k in S.soft) if (S.soft[k] && r() < TUNE.shift * dt) S.imm[k] = S.imm[k].map((v) => v * 0.25);
  if (c.n > 90)
    for (const z of [1, 2])
      if (S.load[z] > 0.3 && S.t - (S.told["bed" + z] ?? -9999) > TICKS * 6) {
        S.told["bed" + z] = S.t;
        S.quiet = 1;
        const t = `One in ${Math.max(2, Math.round(1 / S.load[z]))} in the ${LEVELS[z]} cannot stand up. Hardly any of them will die of it, and nothing is getting done.`;
        tell(S, t, "bad", z);
        S.quiet = 0;
        note(S, 1.5, "Half of them are in bed", t, z, "bad", "ways");
      }
  {
    const p = pleas(S, c).find((q) => q.k === "food" && !q.rest);
    if (p && S.t - (S.told.plea ?? -9999) > TICKS * 6) {
      S.told.plea = S.t;
      note(
        S,
        1.5,
        "Nearly out",
        `${p.why} in the ${LEVELS[p.to]}. The ${LEVELS[p.from]} would send some tonight, if they were asked.`,
        p.to,
        "bad",
        "deals",
      );
    }
  }
}
function great(S, c, tk) {
  const F = S.fate,
    q = FATE[F.k],
    y = year(S);
  if (F.done) return;
  if (!F.on && tk === 5 && F.said < 4 && y >= F.at[F.said]) {
    const i = F.said++,
      wrong = !i && F.lie[0] ? FATE[F.lie[0]] : q,
      t = i === 1 ? `${q.hint[1]} ${q.hint[2]}` : i === 2 ? `${q.near} ${shape(S).say}`.trim() : wrong.hint[i];
    S.heard.push({ y, t });
    note(
      S,
      2,
      ["Something somebody found", `${q.n} is coming`, "It is getting closer", "Soon"][i],
      t,
      null,
      i ? "bad" : "",
      i ? "coming" : "",
      !i
        ? ""
        : i === 1
          ? `They think there are about ${Math.max(5, Math.round((F.y - y) / 5) * 5)} years. Whoever is ready will live through it. Hardly anybody else will. ${readyIn(S, c)}`
          : readyIn(S, c) + few(S, c),
    );
    tell(S, i === 1 ? `${q.n} is coming. They have worked it out.` : t, i ? "bad" : "");
  }
  if (!F.on && y >= F.y && tk === 0) {
    F.on = 1;
    F.y = y;
    F.n0 = c.n;
    F.p = ready(S, c);
    S.due = S.t + TICKS * (F.k === "plague" ? 99 : 5);
    if (F.k === "plague") S.omen = null;
    note(S, 2, q.n, q.on, null, "bad", q.go, readyIn(S, c));
    tell(S, q.on, "bad");
  }
  if (!F.on) return;
  const i = y - F.y,
    p = (F.p = Math.max(ready(S, c), F.p * 0.98)),
    v = takes9(S, p);
  if (F.k === "flood" && tk === 10) {
    const w = shape(S).yrs[i] ?? 0.3,
      n = kill8(S, (x) => Math.min(0.97, w * v * shape(S).z[x.z] * (x.a < 6 || x.a > 55 ? 1.2 : 0.95)), "great");
    let b = 0;
    for (const h of [...S.P])
      if (
        (h.k === "stilt" ||
          h.k === "gran" ||
          h.k === "smoke" ||
          h.k === "levee" ||
          (h.k === "barr" && cell(h.x, h.y) === 3)) &&
        S.B[h.k] > 1 &&
        S.r() < 0.8 * v * w
      ) {
        gone8(S, h);
        b++;
      }
    for (const l of [...S.land]) if (l.s === "f" && S.B.farm > 1 && S.r() < 0.8 * v * w) giveUp(S, l);
    S.shk[2] *= Math.max(0.12, 1 - 0.8 * v * w);
    S.fd = S.fd.map((f, z) => f * Math.max(0.1, 1 - v * w * [0.2, 0.5, 0.95][z]));
    note(
      S,
      2,
      i ? "It came again" : q.n,
      `${n} drowned.${b ? ` ${b} buildings went down the river with the lamps still lit.` : ""}`,
      2,
      "bad",
      "build2",
    );
  }
  if (F.k === "drought" && tk === 20) {
    const e = 1 - (1 - v) ** ((shape(S).yrs[i] ?? 1) / 2.6),
      n = kill8(S, (x) => Math.min(0.95, e * (x.a < 6 || x.a > 55 ? 1.35 : 0.9) * shape(S).z[x.z]), "great");
    note(
      S,
      2,
      ["The first dry year", "The second dry year", "The third dry year"][i] || "Still dry",
      `${n} died of thirst, or of what they drank instead.`,
      1,
      "bad",
      "build0",
    );
    for (const [a, b] of [
      [1, 0],
      [2, 0],
      [2, 1],
    ])
      sore(S, a, b, 2, 14 * v);
  }
  if (F.k === "plague" && (!S.out || !S.out.great) && F.waves < shape(S).yrs.length && tk === (F.waves ? 6 : 1) && i >= F.waves) {
    S.lastK = "";
    for (const x of S.ppl) {
      x.h = 0;
      x.i = 0;
    }
    spark(S, "mega");
    if (S.out) {
      S.out.great = F.waves + 1;
      for (const x of S.ppl)
        if (!x.i && S.r() < 0.03) {
          x.i = 1;
          S.out.sick++;
        }
    }
    F.waves++;
    c.ill = count(S).ill;
  }
  if (i >= shape(S).yrs.length && tk === 0 && !S.out) {
    F.done = 1;
    const left = c.n,
      ok = left >= Math.max(150, F.n0 * 0.6);
    tell(S, q.done, ok ? "good" : "bad");
    S.win = ok ? (S.kept ? "both" : "fate") : "";
    S.over = ok ? "stood" : "husk";
  }
}
