// the books: what came in, and what it went on
const emptyAc = () => [0, 1, 2].map(() => ({ t: {}, i: {}, f: {}, o: {}, w: {} })),
  stock9 = (S, z) => ({ w: S.Rw[z], t: S.Tz[z], i: S.Iz[z], f: S.fd[z], o: z === 0 ? S.om || 0 : z === 1 ? S.or : 0 });
const ac = (S, z, g, l, v) => {
  if (!v || !S.ac) return;
  const q = S.ac[z][g];
  q[l] = (q[l] || 0) + v;
};
const REST9 = "Gifts, fires and the rest",
  acNow = (S, z, g) => {
    const q = { ...S.ac[z][g] },
      d = stock9(S, z)[g] - S.acO[z][g] - Object.values(q).reduce((a, b) => a + b, 0);
    if (Math.abs(d) >= 0.5) q[g === "o" ? "More than there is room for" : REST9] = d;
    return q;
  };
function acRoll(S) {
  const y = Math.floor(S.t / TICKS);
  if (!S.ac || S.acY == null) {
    S.ac = emptyAc();
    S.ac1 = null;
    S.acY = y;
    S.acO = [0, 1, 2].map((z) => stock9(S, z));
    return;
  }
  if (y === S.acY) return;
  S.ac1 = [0, 1, 2].map((z) => ({
    w: acNow(S, z, "w"),
    t: acNow(S, z, "t"),
    i: acNow(S, z, "i"),
    f: acNow(S, z, "f"),
    o: acNow(S, z, "o"),
  }));
  S.ac = emptyAc();
  S.acY = y;
  S.acO = [0, 1, 2].map((z) => stock9(S, z));
}
// what it takes to keep standing what stands here, in a year
const keepUp = (S, z) => {
  const by = KINDS.filter((k) => BUILD[k].z === z && S.B[k] && BUILD[k].t + BUILD[k].i > 0)
    .map((k) => [k, S.B[k] * BUILD[k].t * TUNE.keep, S.B[k] * BUILD[k].i * TUNE.keep * TUNE.ik])
    .sort((a, b) => b[1] + b[2] * 3 - a[1] - a[2] * 3);
  return { by, t: by.reduce((a, q) => a + q[1], 0), i: by.reduce((a, q) => a + q[2], 0) };
};
const book = (S, g, j, v) => {
  const y = Math.floor(S.t / TICKS);
  while (S.led.length <= y) S.led.push({ t: [0, 0, 0, 0, 0], i: [0, 0, 0, 0, 0], f: [0, 0, 0, 0] });
  S.led[y][g][j] += v;
};
