const KINDS = Object.keys(BUILD),
  sound = (S) => 0.35 + 0.65 * S.cond,
  dryRoom = (S) => (30 + S.B.gran * 210) * sound(S),
  KY = ["yd0", "yd1", "yard"],
  KS = ["st0", "store", "st2"],
  capT = (S, z) => [14, 20, 22][z] + 40 * S.B[KY[z]],
  capR = (S, z) => [34, 24 + 26 * S.B.saw, 10 + 30 * S.B.camp][z],
  capI = (S, z) => [7, 12, 7][z] + 20 * S.B[KS[z]],
  yardMax = (S) => [capT(S, 0) + capT(S, 1) + capT(S, 2), capI(S, 0) + capI(S, 1) + capI(S, 2)];
// all three of them together, for anything that only wants to know how much there is
function bind5(S) {
  S.Rw = S.Rw || [9, 10, 14];
  S.Tz = S.Tz || [9, 12, 15];
  S.Iz = S.Iz || [4, 6, 4];
  for (const [n, a, d] of [
    ["tm", "Tz", 2],
    ["ir", "Iz", 1],
  ])
    Object.defineProperty(S, n, {
      configurable: true,
      enumerable: false,
      get() {
        return this[a][0] + this[a][1] + this[a][2];
      },
      set(v) {
        const q = this[a],
          h = q[0] + q[1] + q[2];
        if (v >= h) q[d] += v - h;
        else {
          const f = h > 0 ? Math.max(0, v) / h : 0;
          for (let z = 0; z < 3; z++) q[z] *= f;
        }
      },
    });
  return S;
}
// the easy stone and the near trees go first. Every one after that is dearer
const GROW = {
  saw: 0.12,
  cabin: 0.07,
  barr: 0.07,
  stilt: 0.07,
  w0: 0.05,
  w1: 0.05,
  w2: 0.05,
  mine: 0.14,
  works: 0.12,
  farm: 0.1,
  camp: 0.06,
  gran: 0.12,
  far: 0.16,
  bath: 0.2,
  mkt: 0.2,
  hall: 0,
  cist: 0.18,
  hearth: 0.18,
  levee: 0.16,
  smoke: 0.18,
  grave: 0,
  yard: 0.1,
  store: 0.12,
  yd0: 0.1,
  yd1: 0.1,
  st0: 0.12,
  st2: 0.12,
};
const cost = (S, k) => {
  const q = BUILD[k],
    m = Math.min(
      3.4,
      1 + TUNE.grow * GROW[k] * Math.max(0, S.B[k] + S.q.filter((o) => o.k === k).length - (S.B0[k] || 0)),
    );
  // once they know what is coming, everybody turns out to carry for whatever would keep it off
  const d = (k === "barr" && has(S, "brick") ? TUNE.proper : 1) * (cued(S, k) ? TUNE.turnout : 1);
  return { t: Math.round(q.t * m * d), i: Math.round(q.i * m * d) };
};
