// two rectangles, however they are turned
const over8 = (p, P, q, Q, gap) => {
  const d = Math.hypot(p.x - q.x, p.y - q.y);
  if (d > Math.hypot(...P) + Math.hypot(...Q) + gap) return false;
  const A = corner(p, [P[0] + gap, P[1] + gap]),
    B = corner(q, Q);
  for (const a of [p.a || 0, (p.a || 0) + 1.5708, q.a || 0, (q.a || 0) + 1.5708]) {
    const c = Math.cos(a),
      s = Math.sin(a),
      f = (R) => R.map(([x, y]) => x * c + y * s),
      l = f(A),
      m = f(B);
    if (Math.max(...l) <= Math.min(...m) || Math.max(...m) <= Math.min(...l)) return false;
  }
  return true;
};
const patchHit = (p, f, q) => {
  const c = Math.cos(q.a || 0),
    s = Math.sin(q.a || 0),
    dx = p.x - q.x,
    dy = p.y - q.y,
    u = Math.max(0, Math.abs(dx * c + dy * s) - f[0]),
    v = Math.max(0, Math.abs(-dx * s + dy * c) - f[1]);
  return u * u + v * v < (RP - 3) ** 2;
};
const jobsOf = (S, z) =>
  z === 0
    ? S.P.filter((p) => p.k === "mine")
    : z === 1
      ? S.P.filter((p) => p.k === "works" || p.k === "saw")
      : S.land.filter((p) => p.s !== "o");
// share of the day spent walking, there and back, from here to the nearest work
const walkFrom = (S, z, x, y) => {
  let d = 1e9;
  for (const j of jobsOf(S, z)) d = Math.min(d, Math.hypot(j.x - x, j.y - y));
  return Math.min(60, 2 + d * ONFOOT);
};
const pend = (S) => S.q.filter((o) => o.at);
// tied to one kind of ground: what digs, burns, grows or cuts. Everything else goes wherever anybody likes
const EXCL = 48,
  SMOKE = 118,
  BATHR = 110,
  MKTR = 140,
  NEARS = 72,
  BREATHE = { barr: 1, cabin: 1, stilt: 1, far: 1, bath: 1, mkt: 1, hall: 1, gran: 1, smoke: 1 };
const TIED = {
  levee: 1,
  cist: 1,
  hearth: 1,
  mine: 1,
  far: 1,
  bath: 1,
  mkt: 1,
  hall: 1,
  works: 1,
  saw: 1,
  farm: 1,
  camp: 1,
};
/* why it cannot stand there, or nothing if it can. Only the work is tied to its own ground */
function fit(S, k, at) {
  const { x, y } = at,
    z = BUILD[k]?.z ?? 2,
    L6 = ["Highlands", "mound", "Lowlands"],
    g = land8(S, x, y),
    wetOk = k === "stilt" || has(S, "ditch");
  if (k === "farm" || k === "camp" || k === "clear") {
    if (g === 4 && !has(S, "ditch")) return "That is marsh. Nothing will root in it.";
    if (g !== 3 && g !== 4) return g === 6 ? "That is under water." : "That has to be down on the Lowlands.";
    for (let i = 0; i < 8; i++) {
      const h = land8(S, x + Math.cos(i * 0.785) * RP * 0.72, y + Math.sin(i * 0.785) * RP * 0.72);
      if (h !== 3 && h !== 4) return h === 6 ? "Too close to the water." : "There is not enough flat ground.";
    }
    if (strD(x, y) < RP * 0.8) return "The stream runs through there.";
    const on = patchAt(S, x, y),
      close =
        S.land.find((p) => p !== on && Math.hypot(p.x - x, p.y - y) < RP * 1.86) ||
        pend(S).find((o) => (o.k === "farm" || o.k === "camp") && Math.hypot(o.at.x - x, o.at.y - y) < RP * 1.86);
    if (k === "farm") {
      if (on && on.s === "o")
        return pend(S).some((o) => Math.hypot(o.at.x - on.x, o.at.y - on.y) < RP)
          ? "They are already building there."
          : "";
      if (on) return "That ground is taken.";
      if (!meadow(x, y) && cell(x, y) !== 4) return "There are trees on it. Clear them first.";
    } else {
      if (on) return "That ground is taken.";
      if (meadow(x, y) || cell(x, y) === 4) return "There are no trees there to cut.";
    }
    if (close) return "Too close to the next one.";
    for (const p of S.P) if (patchHit({ x, y }, FOOT[p.k], p)) return "Something already stands there.";
    return "";
  }
  const f = FOOT[k];
  if ((k === "works" || k === "saw") && (g === 2 || g === 6 || g === 0) && waterD(x, y) > 36)
    return "It has to be beside the river, for the wheel.";
  if (k === "levee" && (g === 3 || g === 6 || g === 0) && Math.abs(rivAt(x).y - y) - rivAt(x).w / 2 > 26)
    return "It has to be along the river, or it is only a wall.";
  let bad = "";
  for (const u of [-0.9, 0, 0.9])
    for (const v of [-0.9, 0.9]) {
      const c = Math.cos(at.a || 0),
        s = Math.sin(at.a || 0),
        X9 = x + u * f[0] * c - v * f[1] * s,
        Y9 = y + u * f[0] * s + v * f[1] * c,
        h = land8(S, X9, Y9);
      if (h > 2 && h < 5 && strD(X9, Y9) < 4) {
        bad = "That is in the stream.";
        continue;
      }
      if (h === z + 1 || (!TIED[k] && h > 0 && h < 4) || (h === 4 && wetOk) || (k === "mine" && h === 5)) continue;
      bad =
        h === 6
          ? "That is under water."
          : h === 4
            ? "That is marsh. Only stilts will stand in it."
            : h === 5
              ? "That is solid rock."
              : h === 0
                ? "It is too steep there."
                : `The ${LEVELS[z]} build on their own ground.`;
    }
  if (bad) return bad;
  if ((k === "works" || k === "saw") && waterD(x, y) > 36) return "It has to be beside the river, for the wheel.";
  if (k === "mine") {
    let n = 0;
    for (let i = 0; i < 12; i++) if (cell(x + Math.cos(i * 0.524) * 30, y + Math.sin(i * 0.524) * 30) === 5) n++;
    if (!n) return "There is no rock there to dig into.";
  }
  if (k === "far" && S.P.some((p) => BUILD[p.k].home && Math.hypot(p.x - x, p.y - y) < NEARS))
    return "Too close to where people live";
  if (BUILD[k]?.home && S.P.some((p) => p.k === "far" && Math.hypot(p.x - x, p.y - y) < NEARS))
    return "Too close to the sanatorium";
  if (BREATHE[k]) {
    if (
      S.P.some((p) => p.k === "works" && Math.hypot(p.x - x, p.y - y) < EXCL) ||
      pend(S).some((o) => o.k === "works" && Math.hypot(o.at.x - x, o.at.y - y) < EXCL)
    )
      return "Too close to a works. Nobody can breathe there.";
  }
  if (
    k === "works" &&
    (S.P.some((p) => BREATHE[p.k] && Math.hypot(p.x - x, p.y - y) < EXCL) ||
      pend(S).some((o) => BREATHE[o.k] && Math.hypot(o.at.x - x, o.at.y - y) < EXCL))
  )
    return "Too close to where people live. It needs clear ground all round it.";
  for (const p of S.P) if (over8(at, f, p, FOOT[p.k], 1)) return "Something already stands there.";
  for (const o of pend(S)) if (FOOT[o.k] && over8(at, f, o.at, FOOT[o.k], 1)) return "They are already building there.";
  if (g === 3 || g === 4)
    for (const p of S.land)
      if (p.s !== "o" && patchHit(p, f, at))
        return p.s === "f" ? "Somebody is growing something there." : "They are cutting lumber there.";
  return "";
}
// how much of the smoke comes this way
const smokeAt = (S, x, y) => {
  let v = 0;
  for (const p of S.P) if (p.k === "works") v += Math.max(0, 1 - Math.hypot(p.x - x, p.y - y) / SMOKE);
  return Math.min(1, v);
};
const patchAt = (S, x, y) => {
  let b = null,
    d = RP;
  for (const p of S.land) {
    const q = Math.hypot(p.x - x, p.y - y);
    if (q < d) {
      d = q;
      b = p;
    }
  }
  return b;
};
const lie = (k, x, y) =>
  /far|bath|mkt|hall|gran|yard|store|yd|st\d/.test(k)
    ? Math.PI / 2
    : k === "mine"
      ? (() => {
          let sx = 0,
            sy = 0;
          for (let i = 0; i < 24; i++) {
            const a = i * 0.2618,
              c = Math.cos(a),
              s = Math.sin(a);
            if (cell(x + c * 30, y + s * 30) === 5) {
              sx += c;
              sy += s;
            }
          }
          return Math.atan2(-sy, -sx);
        })()
      : x > 330
        ? rivAt(x).a + (y < rivAt(x).y ? Math.PI : 0)
        : Math.atan2(y - 270, x - 165) + Math.PI / 2;
// turned whichever way it will go in, the usual way first
const lie9 = (S, k, x, y) => {
  const a = lie(k, x, y);
  if (k === "mine" || k === "farm" || k === "camp" || k === "clear") return a;
  for (const d of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.57]) if (!fit(S, k, { x, y, a: a + d })) return a + d;
  return a;
};
/* somewhere sensible, for when nobody has said. The nearest to work that there is room for */
function auto(S, k, from, tries = 260) {
  const z = BUILD[k]?.z ?? 2,
    J = jobsOf(S, z),
    r = S.r;
  let b = null,
    bv = 1e9;
  for (let t = 0; t < tries && (t < 90 || !b || t < 160); t++) {
    let x, y;
    if (from && t < 120) {
      const a = r() * 6.283,
        d = 8 + t * 1.1;
      x = from.x + Math.cos(a) * d;
      y = from.y + Math.sin(a) * d;
    } else if (k === "works" || k === "levee" || k === "saw") {
      x = k !== "levee" ? 366 + r() * 370 : 740 + r() * 560;
      const R = rivAt(x);
      y = R.y + (r() < 0.5 ? -1 : 1) * (R.w / 2 + (k === "levee" ? 7 + r() * 9 : 14 + r() * 14));
    } else if (J.length && t % 3) {
      const j = J[(r() * J.length) | 0],
        a = r() * 6.283,
        d = 14 + r() * (40 + t);
      x = j.x + Math.cos(a) * d;
      y = j.y + Math.sin(a) * d;
    } else {
      x = z === 0 ? 10 + r() * 320 : z === 1 ? 350 + r() * 400 : 740 + r() * 600;
      y = 20 + r() * 680;
    }
    const at = { x, y, a: z ? lie(k, x, y) : lie9(S, k, x, y) };
    if (
      fit(S, k, at) ||
      (cell(x, y) !== z + 1 && k !== "works" && k !== "saw" && cell(x, y) !== 4) ||
      (cell(x, y) === 4 && z !== 2)
    )
      continue;
    const w = waterD(x, y),
      v =
        k === "farm"
          ? w + Math.hypot(x - 800, y - 370) * 0.08
          : k === "camp"
            ? 60 - Math.min(60, w) + Math.hypot(x - 860, y - 370) * 0.1
            : k === "clear"
              ? w + Math.hypot(x - 860, y - 370) * 0.06
              : k === "far"
                ? -Math.min(150, ...S.P.filter((p) => BUILD[p.k].home).map((p) => Math.hypot(p.x - x, p.y - y))) +
                  Math.hypot(x - MOUND[0], y - MOUND[1]) * 0.1
                : k === "hall"
                  ? Math.hypot(x - 470, y - rivAt(470).y)
                  : k === "bath" || k === "mkt"
                    ? -S.P.filter(
                        (p) =>
                          p.k === "barr" &&
                          !(k === "bath" ? p.ba : p.mk) &&
                          Math.hypot(p.x - x, p.y - y) < (k === "bath" ? BATHR : MKTR),
                      ).length *
                        9 +
                      smokeAt(S, x, y)
                    : k === "levee"
                      ? Math.min(...S.land.filter((p) => p.s === "f").map((p) => Math.hypot(p.x - x, p.y - y)), 400)
                      : k === "works"
                        ? Math.abs(x - 400) * 0.1
                        : k === "saw"
                          ? Math.abs(x - 560) * 0.1
                          : BUILD[k].well
                            ? -S.P.filter((p) => p.k === HOME[z] && p.cv < 1 && Math.hypot(p.x - x, p.y - y) < REACH)
                                .length
                            : k === "gran"
                              ? Math.min(
                                  400,
                                  ...S.land.filter((p) => p.s === "f").map((p) => Math.hypot(p.x - x, p.y - y)),
                                )
                              : k === "yard"
                                ? Math.min(
                                    400,
                                    ...S.land
                                      .filter((p) => p.s === "t" || p.s === "x")
                                      .map((p) => Math.hypot(p.x - x, p.y - y)),
                                  ) + (w < 50 ? 90 : 0)
                                : k === "mine"
                                  ? 0
                                  : walkFrom(S, z, x, y) + (z === 1 ? smokeAt(S, x, y) * 5 : 0);
    if (v < bv) {
      bv = v;
      b = at;
    }
  }
  return b;
}
