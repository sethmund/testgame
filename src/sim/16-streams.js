// ---- the marsh. It comes up the valley in wet years and goes back in dry ones
const hs8 = (i, j) => {
    const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return v - Math.floor(v);
  },
  ns8 = (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j,
      a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v);
    return (hs8(i, j) * (1 - a) + hs8(i + 1, j) * a) * (1 - b) + (hs8(i, j + 1) * (1 - a) + hs8(i + 1, j + 1) * a) * b;
  };
// how low and wet a piece of ground is. It is under when this is more than one less the marsh
const bogV = (x, y) =>
    x < 960
      ? 0
      : 0.6 +
        (x - 1350) / 430 +
        (ns8(x * 0.011 + 5, y * 0.011) - 0.5) * 0.3 +
        (ns8(x * 0.03, y * 0.03 + 9) - 0.5) * 0.13 +
        0.1 * Math.exp(-Math.max(0, Math.abs(rivAt(Math.min(x, 1400)).y - y) - 30) / 70),
  bogAt = (S, x, y) => bogV(x, y) > 1 - S.bog;
const land8 = (S, x, y) => {
  const g = cell(x, y);
  return g === 3 || g === 4 ? (bogAt(S, x, y) ? 4 : 3) : g;
};
// the streams, and how near one of them is
const strD = (x, y, only) => {
  let d = 1e9;
  if (x > 780)
    CRK.forEach((c, q) => {
      if (q > 5 || (only != null && q !== only)) return;
      for (let i = 0; i + 1 < c.length; i++) d = Math.min(d, segD(x, y, c[i], c[i + 1]));
    });
  return d;
};
/* fish. They were here first. Four streams, and what is left in each */
const FISH = [
    "the upper stream on the right",
    "the lower stream on the right",
    "the upper stream on the left",
    "the lower stream on the left",
  ],
  fishOf = (S, q) => 16 * S.fi[q] * (S.sky === "drought" ? 0.35 : S.sky === "flood" ? 0.8 : 1);
// what is in the river below the city, from nothing to one: what people leave, and what the works leave
const murk = (S) => clampN((S.filth * wr9(S, "pipe", 1.5) - 0.11) / 0.36, 0, 1),
  cinder = (S) => clampN((S.slag || 0) / 0.25, 0, 1);
function streams(S, c, tk) {
  const dt = 1 / TICKS,
    to = (S.sky === "flood" ? 0.86 : S.sky === "drought" ? 0.08 : 0.4) * dn9(S, "ditch", 0.5);
  S.bog += (to - S.bog) * 0.42 * dt;
  const hands = Math.min(1, c.w[2] / 45);
  if (tk === 2 || !S.near9)
    S.near9 = [0, 1, 2, 3].map(
      (q) =>
        S.P.filter((p) => BUILD[p.k].home && p.x > 780 && strD(p.x, p.y, q) < 60).length * 0.1 +
        S.land.filter((p) => p.s !== "t" && strD(p.x, p.y, q) < 60).length * 0.07,
    );
  let v = 0;
  for (let q = 0; q < 4; q++) {
    const f = S.fi[q],
      got = fishOf(S, q) * hands * dt;
    v += got;
    S.fi[q] = clampN(
      f +
        dt *
          (0.9 * f * (1 - f) +
            0.025 -
            f * hands * (0.12 + Math.min(0.55, c.z[2] / 900) + S.near9[q] + 0.5 * S.filth * 0.4)),
      0.02,
      1,
    );
    if (f >= 0.18 && S.fi[q] < 0.18 && S.t - (S.told["fi" + q] ?? -9999) > TICKS * 15) {
      S.told["fi" + q] = S.t;
      tell(S, `There is nothing left in ${FISH[q]} but water.`, "bad", 2);
    }
  }
  S.fd[2] += v;
  ac(S, 2, "f", "Fish", v);
  S.catch = (S.catch || 0) * (1 - dt * 2) + v * 2;
  book(S, "f", 0, v);
  if (tk === 13) {
    const F = S.land.filter((p) => p.s === "f"),
      w = F.filter((p) => bogAt(S, p.x, p.y)).length,
      o = S.soak || 0;
    S.soak = F.length ? w / F.length : 0;
    if (w && w / F.length > o + 0.05) {
      tell(S, `The marsh has come up over ${w} of the farms. ${S.lead[2].n} is planting on the ridges.`, "bad", 2);
    } else if (S.bog < 0.2 && S.t - (S.told.bogd ?? -9999) > TICKS * 16 && year(S) > 4) {
      S.told.bogd = S.t;
      tell(
        S,
        "The marsh has gone back. What it left behind is black and soft, and anything would grow in it.",
        "good",
        2,
      );
    }
  }
}
