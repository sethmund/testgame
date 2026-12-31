// no two canyons get the same sickness, or the same disaster, even when they have the same name. Rolled once, when the game begins.
// say: what anybody would notice. It never says why, and nothing in the game says it is a rule
const WHO = {
    any: { cf: [1.35, 0.75, 0.95, 1.6], say: "It did not seem to care who anybody was." },
    small: { cf: [2.3, 1.7, 0.7, 0.9], say: "It went for the little ones. Their grandmothers nursed them and were fine." },
    strong: { cf: [0.5, 0.6, 1.3, 0.7], say: "It took the strong ones, and left their mothers to dig." },
    old: { cf: [0.9, 0.4, 0.75, 2.3], say: "There is hardly anybody left who remembers the road here." },
  },
  PACE = {
    even: { R: 1, cf: 1, say: "" },
    fast: { R: 1.3, cf: 0.72, say: "It was in every street by the end of the week." },
    slow: { R: 0.8, cf: 1.28, say: "It went from door to door as though it were reading the numbers." },
  },
  TIME = {
    any: { a: 0, at: 0, say: "" },
    rains: { a: 0.28, at: 10, say: "It got its breath back whenever it rained." },
    dry: { a: 0.28, at: 22, say: "It was worst when the dust was." },
  };
const PLAIN = { who: "any", pace: "even", time: "any", big: 1, odds: 1 },
  sortOf = (S, k) => S.sorts?.[k] || PLAIN,
  cfAge = (S, k, a) => WHO[sortOf(S, k).who].cf[a < 6 ? 0 : a < 14 ? 1 : a < 55 ? 2 : 3] * PACE[sortOf(S, k).pace].cf,
  Rnow = (S, k) => {
    const q = sortOf(S, k),
      t = TIME[q.time];
    return PACE[q.pace].R * (1 + t.a * Math.cos((((S.t % TICKS) - t.at) / TICKS) * 6.2832));
  },
  noticed = (S, k) => {
    const q = sortOf(S, k);
    return [WHO[q.who].say, PACE[q.pace].say, TIME[q.time].say].filter(Boolean).slice(0, 2).join(" ");
  };
// years: how much of it comes in each. z: which levels it is hardest on. say: what they notice while there is still time
const SHAPES = {
  flood: [
    { yrs: [1, 0.3], z: [0.45, 0.95, 1.1], say: "" },
    { yrs: [1.25], z: [0.45, 0.95, 1.1], say: "The old mark is one clean line. Whatever drew it did it once." },
    { yrs: [0.35, 1], z: [0.45, 0.95, 1.1], say: "There are two old marks on the rock. The second is higher." },
    { yrs: [0.95, 0.35], z: [1.1, 0.95, 0.6], say: "It is the lake they are looking at, not the river." },
    { yrs: [0.55, 0.45, 0.45], z: [0.5, 1, 1], say: "There are three old marks on the rock, a hand apart." },
  ],
  drought: [
    { yrs: [1, 1, 1], z: [0.75, 1.05, 1.05], say: "" },
    { yrs: [1.6, 1.4], z: [0.8, 1.05, 1.05], say: "Two of the old rings are so thin that they split when you touch them." },
    { yrs: [0.5, 0.8, 1, 0.7], z: [0.75, 1.05, 1.05], say: "The old rings get thinner one after another." },
    { yrs: [1, 1, 1], z: [1.05, 1.1, 0.8], say: "The streams up the hill have gone first. The marsh is still wet." },
  ],
  plague: [
    { yrs: [1.08, 0.35], z: [1, 1, 1], say: "" },
    { yrs: [1.2], z: [1, 1, 1], say: "Every gate down the valley has one mark on it." },
    { yrs: [0.5, 0.85], z: [1, 1, 1], say: "They say the next town rang the bells for the end of it, and then stopped ringing them." },
    { yrs: [0.7, 0.55, 0.4], z: [1, 1, 1], say: "Every gate down the valley has three marks on it." },
  ],
};
const shape = (S) => SHAPES[S.fate.k][S.fate.sh || 0];
function strains(S, seed) {
  // its own dice, so that everything else about a canyon stays as it was
  let q = (Math.imul((seed | 0) ^ 0x5bd1e995, 1597334677) >>> 0) || 1;
  const d = () => ((q = (Math.imul(q, 1664525) + 1013904223) >>> 0), ((q >>> 8) & 0xffffff) / 0x1000000),
    one = (o) => ((k) => k[(d() * k.length) | 0])(Object.keys(o));
  for (let i = 0; i < 8; i++) d();
  S.sorts = {};
  for (const k in HARD)
    S.sorts[k] = { who: one(WHO), pace: one(PACE), time: one(TIME), big: 0.75 + d() * 0.75, odds: 0.5 + d() * 1.2 };
  S.peak = Object.fromEntries(Object.keys(SOFT).map((k) => [k, Math.round((d() - 0.5) * 8)]));
  const F = S.fate;
  F.sh = (d() * SHAPES[F.k].length) | 0;
  // what matters most against it is never quite the same twice either
  F.nw = Array.from({ length: 12 }, () => 0.55 + d() * 0.9);
}
