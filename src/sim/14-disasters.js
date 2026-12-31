/* the ground, as it was found. Two things wrong with it and one thing right */
const GROUND = {
  thin: ["ore", 0.62, "The seam is thin", "There is ore. There is not much of it, and it does not run far."],
  scrub: ["wood", 0.66, "Poor timber", "The trees are bent, and mostly bark."],
  sour: ["soil", 0.84, "Sour ground", "Nothing down there comes up twice in the same place."],
  marks: ["wet", 1.9, "Water marks", "There are lines on the rock well above anybody’s head."],
  dust: ["dry", 1.8, "Short rains", "The creeks stop before they get anywhere."],
  wind: ["cold", 2.4, "A hard wind", "It comes over the pass at night and it does not stop for walls."],
  quarrel: ["sore", 1.35, "An old quarrel", "They were not speaking when they got here. Nobody will say why."],
  road: ["due", 0.78, "A busy road", "People come down it all year. So does whatever they have."],
};
const LUCK = {
  deep: ["ore", 1.35, "A deep seam", "You can see the ore from the path."],
  tall: ["wood", 1.4, "Tall timber", "Some of the trees take four people to reach round."],
  black: ["soil", 1.15, "Black ground", "You could eat it. Somebody has."],
  wall: ["dam", 1, "Somebody else’s wall", "There was a dam here once. Most of it is still standing."],
  kin: ["sore", 0.7, "They are related", "Everybody is somebody’s cousin. It has not been a problem yet."],
  shy: ["due", 1.3, "A long way from anywhere", "Nobody has come down that road by accident."],
};
/* what is on its way. It says so, a little, for a long time first */
const FATE = {
  flood: {
    n: "The great flood",
    d: 2,
    near: "The spring floods have started coming a week earlier, and going a week later. Somebody has moved the line on the rock.",
    go: "build2",
    kind: "levee",
    hint: [
      "There is a boat in the top of a tree on the far bank. It is an old tree.",
      "The lake rose a hand in the night, and it had not rained.",
      "A child has found a second line on the rock, twice as high as the first. They have worked out how often it comes, and it is owed.",
      "The birds have left the marsh, all of them, on the same morning.",
    ],
    on: "It did not come over the bank. There was no bank.",
    done: "It has gone back to where it was. It has taken a good deal with it.",
  },
  drought: {
    n: "The great drought",
    d: 3,
    near: "The lake has a new beach. It is a wide one.",
    go: "build0",
    kind: "cist",
    hint: [
      "There is a wall under the lake. Somebody built it when there was no lake.",
      "A spring in the Highlands has stopped. It has a name, and nobody can remember it stopping.",
      "They cut down the oldest tree and counted. Every so often there are four rings you could hardly slide a hair between. It is nearly time for four more.",
      "The frogs have gone quiet, and the mud has started to lift at the edges.",
    ],
    on: "The rains did not come, and this time the river did not either.",
    done: "It rained for nine days. People stood in it.",
  },
  plague: {
    n: "The great sickness",
    d: 2,
    go: "build1",
    kind: "far",
    near: "The next town but one has shut its gates. The next town but two has nobody left to shut them.",
    hint: [
      "There is a long low hill by the road, with nothing growing on it. It is not a hill.",
      "Three towns up the road have stopped lighting their lamps.",
      "A woman off the road drew them a map of it. It comes down the valley town by town, it takes a generation over it, and it has never missed one. The only place that lived had clean water, a bed for everybody, and somewhere to put the sick.",
      "Nobody has come down the path for a month. There was a dog.",
    ],
    on: "It is in all three levels, and it was in all three on the same day.",
    done: "There is nobody new in the beds.",
  },
};
const need9 = (n) => Math.ceil(2 + n / 150),
  stores = (S, n) => (12 * (S.fd[0] + S.fd[1] + S.fd[2])) / Math.max(1, n * 0.9);
// how near they are to being ready for it, from nothing to one
const homeAway = (S) => {
  const H = S.P.filter((p) => BUILD[p.k].home && p.x > 760);
  return H.length ? H.filter((p) => waterD(p.x, p.y) > 70).length / H.length : 1;
};
/* what it would take. Everything here can be built, or decided, or got into the habit of */
function needs(S, c = count(S), fk = S.fate.k) {
  const m = (v) => clampN(v, 0, 1),
    P9 = (v) => `${Math.round(m(v) * 100)}%`,
    n9 = need9(c.n),
    L = [],
    add = (w, n, have, want, v, go) => L.push({ w, n, have, want, v: m(v), go }),
    pj = S.pj;
  const big9 = (z, w, n) =>
      add(w, n, pj[z].v >= 1 ? P9(pj[z].r) : pj[z].v ? "part built" : "not started", 1, eff(S, z), "big" + z),
    some = (k, w, n, want) => add(w, n, S.B[k], want, S.B[k] / want, k),
    dam = (w) => add(w, "A higher dam", "", 1, (S.dam - 1) / 2.4, "sch");
  if (fk === "flood") {
    some("levee", 0.26, "River walls", n9);
    dam(0.12);
    add(0.12, "A bank, or a mound", "", 1, gd(S, "bank") + gd(S, "legs"), "sch");
    add(0.1, "Lowlanders out of huts", "", 0.85, (1 - S.shsh[2]) / 0.85, "stilt");
    add(0.08, "Lowland homes back from the water", "", 1, homeAway(S), "build2");
    big9(2, 0.16, "The sluice gates");
    some("hearth", 0.08, "Somewhere warm to run to", Math.max(1, Math.ceil((c.z[2] * 0.6) / 110)));
    big9(0, 0.08, "The rail, to get them up the hill");
  }
  if (fk === "drought") {
    const f = S.land.filter((p) => p.s === "f"),
      wet = f.length ? f.filter((p) => p.wet).length / f.length : 0;
    some("cist", 0.28, "Cisterns", n9);
    dam(0.13);
    add(0.18, "Food in store", "", 10, stores(S, c.n) / 10, "gran");
    add(0.09, "Farms beside water", "", 0.9, wet / 0.9, "build2");
    add(
      0.06,
      "Water agreed for everybody",
      "",
      1,
      S.pact[0].on && S.pact[2].on ? (Math.min(2, S.terms.hm_w) + Math.min(2, S.terms.hl_w)) / 4 : 0,
      "deals",
    );
    big9(1, 0.18, "Pipes from the lake");
    some("smoke", 0.08, "Smoked food", Math.ceil(1 + c.n / 300));
  }
  if (fk === "plague") {
    const of = (A) => (A[0] * c.z[0] + A[1] * c.z[1] + A[2] * c.z[2]) / Math.max(1, c.n),
      bed = Math.ceil(c.n * 0.14);
    add(0.24, "Beds in the sanatorium", S.far, bed, S.pol.sick === 1 ? S.far / bed : 0, "far");
    add(0.15, "People in proper homes", "", 0.9, (1 - of(S.shsh)) / 0.9, "barr");
    add(0.15, "People with a well close by", "", 0.75, of(S.served) / 0.75, "w1");
    add(0.15, "How clean the city is", "", 1, 1 - (S.filth - 0.26) / 0.5, S.pol.pits < 2 ? "ways" : "bath");
    add(
      0.09,
      "What they have learned from being ill",
      "",
      1,
      Object.values(S.know).reduce((a, v) => a + v, 0) / 6,
      "kn",
    );
    big9(1, 0.14, "Pipes from the lake");
    big9(0, 0.08, "Iron stoves, to boil the water and the bedding");
  }
  // the same things help, but not by the same amount in every canyon
  if (fk === S.fate.k && S.fate.nw) {
    const a = L.reduce((q, x) => q + x.w, 0);
    L.forEach((x, i) => (x.w *= S.fate.nw[i]));
    const b = L.reduce((q, x) => q + x.w, 0);
    for (const x of L) x.w *= a / b;
  }
  return L;
}
// how near they are to being ready for it, from nothing to one
const ready = (S, c = count(S)) =>
  needs(S, c).reduce((a, q) => a + q.w * q.v, 0) * (1 - TUNE.rust * (S.slip || 0)) * (S.stay ? 1 - TUNE.worn : 1);
// what share of them it takes. There is not much between being ready and not
const takes9 = (S, p) => {
  const [lo, hi] = { flood: [0.45, 0.9], drought: [0.5, 0.92], plague: [0.55, 0.94] }[S.fate.k];
  return 0.04 + 0.92 * clampN((hi - p) / (hi - lo), 0, 1);
};
const READY = [
    "They are not ready for it.",
    "They have made a start.",
    "They are half ready.",
    "They are nearly ready.",
    "They are as ready as anybody could be.",
  ],
  readyIn = (S, c) => READY[[0.35, 0.6, 0.8, 0.92].filter((v) => ready(S, c) >= v).length];
const few = (S, c) =>
  c.n < 240 ? ` There are ${c.n} of them. Fewer than 150 would not be a town when it is over.` : "";
const kill8 = (S, f, why) => {
  let n = 0;
  S.ppl = S.ppl.filter((p) => {
    if (S.r() < f(p)) {
      n++;
      return false;
    }
    return true;
  });
  S.tally[why] = (S.tally[why] || 0) + n;
  S.yr.died += n;
  return n;
};
