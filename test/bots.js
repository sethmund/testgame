// Scripted players: how often each kind of play survives. node test/bots.js beginner 40
// (or expert, scramble, boma, greedy, nocity, noprep, shacks, neglect, noready, all), then how many games, then which to start from
const G = require("./sim.js");
const wait = (S, k) => S.q.filter((o) => o.k === k).length,
  ri = (S, n) => ((S.b9 = (S.b9 * 1103515245 + 12345) & 0x7fffffff), (S.b9 >> 8) % n),
  rf = (S) => ri(S, 10000) / 10000;
const rf0 = (S) => ((S.t / 24) | 0) % 3 === 0;
const near = (S, z, d) => {
  const j = z === 1 ? S.P.find((p) => p.k === "works") : S.land[0],
    k = G.HOME[z];
  for (let t = 0; t < 60; t++) {
    const a = rf(S) * 6.283,
      x = j.x + Math.cos(a) * d,
      y = j.y + Math.sin(a) * d,
      at = { x, y, a: 0 };
    if (!G.fit(S, k, at)) return at;
  }
  return G.auto(S, k);
};
const deal = (S, c, greedy) => {
  for (let i = 0; i < 3; i++) {
    const p = S.pact[i],
      y = (S.t - p.last) / 24;
    if (p.on && !p.open && y < 6) continue;
    if (S.t % 12) continue;
    const ks = Object.keys(S.terms).filter((k) => {
      const [a, b] = G.FLOW[k];
      return G.PAIRS[i].includes(a) && G.PAIRS[i].includes(b);
    });
    let best = null,
      bv = -1;
    const W = {
      hm_o: 3,
      lm_f: 2.5,
      lh_f: 2,
      ml_m: 1.5,
      mh_m: 1.2,
      ml_c: 1.4,
      lm_t: 2,
      mh_l: 1.7,
      ml_l: 1.8,
      hm_w: 0.5,
      hl_w: 0.8,
    };
    const n = 4 ** ks.length;
    for (let m = 0; m < n; m++) {
      const t = {};
      let q = m,
        v = 0;
      for (const k of ks) {
        t[k] = q % 4;
        q >>= 2;
        v += Math.min(t[k], 2.2) * W[k];
      }
      if (v <= bv) continue;
      const w = G.weigh(S, c, i, t);
      if (w[0] >= 0 && w[1] >= 0) {
        best = t;
        bv = v;
      }
    }
    if (best) G.strike(S, i, best);
    else if (G.amends && S.t - (p.paid ?? -999) > 72) G.amends(S, i);
  }
};
const flags = (S, c) => ({
  farm: c.w[2] > S.B.farm * 36,
  ground: c.w[2] > S.B.farm * 36 && rf0(S),
  works: (S.strain ?? 1) < 0.9,
  mine: (S.ob ?? 1) < 0.85,
  gran: S.spoilt && S.t - S.spoilt < 48,
  far: c.n > 60 && S.far < c.n * 0.09,
  bath: S.filth > 0.4 && c.z[1] > 120 && S.bathd < 0.5,
  mkt: c.z[1] > 120 && S.mktd < 0.4,
  hall: c.n > 200 && !S.B.hall,
  camp: S.q.some((o) => o.wait === "lumber") && S.Rw[1] < 14 && S.B.camp < 2 + c.n / 60,
  barr: S.shk[1] > c.z[1] * 0.3 + 8,
});
const P = {
  // reads the red lines, does something about most of them, guesses at the rest
  beginner(S, c) {
    const f = flags(S, c),
      P = S.pol;
    if (S.t % 24 === 0) {
      if (
        (S.sawn ?? 1) > 0.85 &&
        (S.Tz[1] < 14 || S.q.some((o) => o.wait === "lumber")) &&
        !wait(S, "saw") &&
        rf(S) < 0.5
      )
        G.order(S, "saw");
      for (const k of ["farm", "works", "mine", "gran", "camp", "far", "bath", "mkt", "hall"])
        if (f[k] && wait(S, k) < 1 && rf(S) < (k === "far" ? 0.25 : /bath|mkt|hall/.test(k) ? 0.2 : 0.6)) G.order(S, k);
      if (f.ground && rf(S) < 0.4 && G.plots(S, "x") < 2) {
        const at = G.auto(S, "clear");
        if (at) G.fell(S, at);
      }
      if (f.barr && !wait(S, "barr") && rf(S) < 0.3) G.order(S, "barr", near(S, 1, 40 + ri(S, 5) * 35));
      if (rf(S) < 0.06) G.order(S, "stilt", near(S, 2, 40 + ri(S, 3) * 40));
      if (rf(S) < 0.05) G.order(S, "w" + ri(S, 3));
      if (rf(S) < 0.1) {
        const id = Object.keys(G.SCHEMES)[ri(S, 10)];
        if (G.SCHEMES[id].when(S, c)) G.begun(S, G.SCHEMES[id].w[ri(S, 2)][0]);
      }
    }
    if (S.t === 24 * 8) {
      P.pits = 1 + ri(S, 2);
      P.grain = 1 + ri(S, 2);
    }
    if (S.un._sick && !P.sick && S.t % 24 === 5 && rf(S) < 0.3) P.sick = 2;
    if (P.sick === 2 && S.far > 0) P.sick = 1;
    if (S.pact.some((p) => !p.on || p.open) && rf(S) < 0.12) deal(S, c);
  },
  expert(S, c, o = {}) {
    const f = flags(S, c),
      P = S.pol,
      cap = o.cap || 8;
    P.pits = c.n > 90 ? 2 : 1;
    P.grain = c.n > 120 ? 2 : 1;
    P.sick = S.far > 0 ? 1 : S.un._sick ? 2 : 0;
    if (S.un._court) P.court = 1;
    P.forge = S.q.some((o) => o.wait === "iron") ? 2 : 1;
    P.hands = S.B.farm >= cap ? 1 : 0;
    deal(S, c);
    if (S.t % 6) return;
    if (c.w[2] > S.B.farm * 27 && wait(S, "farm") < 1 && S.B.farm < cap) {
      const at = G.auto(S, "farm");
      if (at && G.waterD(at.x, at.y) < 44) {
        if (G.order(S, "farm", at) && S.q.length > 1 && !S.q[0].paid) S.q.unshift(S.q.pop());
      } else if (!G.plots(S, "x")) {
        const w = G.auto(S, "clear");
        if (w) G.fell(S, w);
      }
    }
    if ((S.strain ?? 1) < 0.95 && wait(S, "works") < 1 && (S.made1 ?? 1) > 0.6 && S.B.works < c.n / 70 + 1)
      G.order(S, "works");
    if (f.mine && wait(S, "mine") < 1) G.order(S, "mine");
    if (G.dryRoom(S) + wait(S, "gran") * 190 < c.n * 1.0 && wait(S, "gran") < 1) G.order(S, "gran");
    if (!o.nofar && G.year(S) > 9 && S.far + wait(S, "far") * 40 < c.n * 0.09) G.order(S, "far");
    if (
      (S.sawn ?? 1) > 0.8 &&
      (S.Tz[1] < 20 || S.q.some((q) => q.wait === "lumber")) &&
      !wait(S, "saw") &&
      S.B.saw < 1 + c.n / 140
    )
      G.order(S, "saw");
    if (!o.nocity)
      for (const k of (process.env.CITY || "hall,bath,mkt").split(","))
        if (f[k] && !wait(S, k) && S.q.length < 4) G.order(S, k);
    if (S.Rw[2] < 20 && S.B.camp + wait(S, "camp") < 1 + c.n / 90) G.order(S, "camp");
    for (const z of [1, 2, 0]) {
      const h = G.HOME[z];
      if ((z === 2 && o.boma) || (z === 0 && o.boma)) continue;
      if (z === 1 && o.nohomes) continue;
      if (wait(S, h) < 2 && S.shk[z] - wait(S, h) * G.BUILD[h].home > c.z[z] * (z === 1 ? 0.18 : 0.35) + 8)
        G.order(S, h);
      if (S.P.some((p) => p.k === h && !p.cv && p.w > 12) && !wait(S, "w" + z) && S.B["w" + z] * 4 < S.B[h] + 2)
        G.order(S, "w" + z);
    }
    if (!o.noscheme && ((S.fd[0] + S.fd[1] + S.fd[2]) / (c.n * 0.9)) * 12 > 6)
      for (const id of ["peace", "flood", "muck", "soil", "mine", "fur", "dam", "shack", "marsh", "slope"]) {
        const q = G.SCHEMES[id];
        if (!q.when(S, c)) continue;
        const k = q.w[1][0];
        if (!G.has(S, k)) G.begun(S, k);
      }
  },
  /* same buildings as the expert, in no order at all */
  scramble(S, c) {
    const real = G.order,
      bag = [
        "farm",
        "farm",
        "camp",
        "camp",
        "camp",
        "barr",
        "barr",
        "barr",
        "cabin",
        "stilt",
        "stilt",
        "gran",
        "gran",
        "mine",
        "works",
        "works",
        "w1",
        "w2",
        "w0",
        "far",
        "bath",
        "mkt",
        "hall",
      ].concat(G.BUILD.cist ? ["yard", "store", "cist", "hearth", "levee", "smoke"] : []);
    if (S.t % 3 === 0 && S.q.length < 3) {
      const k = bag[ri(S, bag.length)];
      real(S, k);
    }
    G.order = () => null;
    try {
      P.expert(S, c);
    } finally {
      G.order = real;
    }
  },
  boma(S, c) {
    P.expert(S, c, { boma: 1 });
  },
  greedy(S, c) {
    P.expert(S, c, { cap: 30 });
  },
  nocity(S, c) {
    P.expert(S, c, { nocity: 1 });
  },
  noprep(S, c) {
    P.expert(S, c, { nofar: 1 });
  },
  shacks(S, c) {
    P.expert(S, c, { nohomes: 1 });
  },
  neglect() {},
  noready(S, c) {
    P.expert(S, c);
  },
};
const A = {
  dead1: 0,
  dead2: 0,
  ironw: 3,
  smoke: 0,
  graves: 1,
  kids: 1,
  bell: 1,
  prophet: 1,
  plenty: 0,
  down: 0,
  broken: 1,
  marks: 0,
  cure: 1,
  help: 0,
  carts: 0,
  winter: 0,
  seam: 1,
  raid: 2,
  gate: 0,
  hungry: 2,
  woods: 0,
  sluice: 0,
  elders: 1,
  crowd: 0,
};
const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
function run(n, seed, obs) {
  const S = G.newGame(seed);
  S.b9 = seed + 7;
  while (!S.over) {
    const c = G.count(S);
    if (S.wantG) {
      let g = null,
        bv = 9;
      for (let i = 0; i < (n === "beginner" ? 1 : 8); i++) {
        const a = G.auto(S, "grave");
        if (a) {
          const v = G.seep(S, a);
          if (v < bv) {
            bv = v;
            g = a;
          }
        }
      }
      if (g) G.dig(S, g);
    }
    if (S.t % 3 === 0) {
      P[n](S, c);
      if (n !== "neglect" && (n !== "beginner" ? S.t % 6 === 0 : S.t % 12 === 0 && rf(S) < 0.6)) {
        house(S, c, n !== "beginner");
        word(S, c, n !== "beginner");
      }
      if (
        S.t % 12 === 0 &&
        n !== "neglect" &&
        n !== "noready" &&
        n !== "scramble" &&
        (n !== "beginner" || rf(S) < 0.22)
      )
        prep(S, c);
    }
    if (S.ask) {
      const k = S.ask.k;
      let a = n === "beginner" ? ri(S, S.ask.a.length) : (A[k] ?? 0);
      if (n !== "beginner" && k === "gate") a = c.n < 700 ? 0 : 2;
      if (k === "offer") {
        const w = G.SCHEMES[S.ask.id].w.map((q) => !G.barred(S, q[0]));
        a = n === "beginner" ? (rf(S) < 0.35 ? 2 : w[a] ? a : 2) : w[1] ? 1 : 2;
      }
      S.pop.length = 0;
      if (k === "road") {
        if (n === "beginner") a = ri(S, 8) === 0 ? 4 : ri(S, 4);
        else {
          const F = [0, 1, 2].map((z) => G.fits9(S, c, z)),
            v = F.map(
              (f, z) =>
                Math.min(f.work, S.ask.n) +
                0.7 * Math.min(f.bed, S.ask.n) -
                (G.months(S, c, z) < 2 ? 15 : 0) -
                (S.stand[z] < 40 ? 25 : 0),
            );
          a = v.indexOf(Math.max(...v));
        }
      }
      if (k === "table5") a = picks(S, c, n !== "beginner");
      if (k === "habit") a = n === "beginner" ? ri(S, 2) : Object.keys(S.hab).length < 2 ? 0 : 1;
      if (k === "cure") a = n === "beginner" ? (rf(S) < 0.5 ? 0 : 1) : S.know[S.out.k] > 2 ? 0 : 1;
      G.answer(S, Array.isArray(a) ? a : Math.min(a, S.ask ? S.ask.a.length - 1 : 0));
      if (n === "beginner" && S.table != null) deal(S, c);
    } else G.step(S);
    if (obs) obs(S);
  }
  return S;
}
/* somewhere to put things, and what the iron is for */
const house = (S, c, good) => {
  const lk = ["works", "barr", "far", "mine", "gran", "mkt", "hall", "hearth", "levee", "cist", "smoke"].map((k) =>
    G.locked(S, k),
  );
  for (const z of [1, 2, 0]) {
    const T = G.capT(S, z),
      I = G.capI(S, z),
      y = G.KY[z],
      s = G.KS[z],
      mine9 = [
        "works",
        "barr",
        "far",
        "mkt",
        "hall",
        "bath",
        "mine",
        "cabin",
        "hearth",
        "cist",
        "gran",
        "levee",
        "smoke",
        "stilt",
        "farm",
      ]
        .filter(
          (k) => G.BUILD[k].z === z && ((k !== "levee" && k !== "smoke" && k !== "hearth" && k !== "cist") || good),
        )
        .map((k) => G.locked(S, k));
    if (
      !wait(S, y) &&
      (mine9.some((t) => /lumber yard/.test(t)) || (S.Tz[z] > T * 0.85 && S.B[y] < (z === 0 ? 1 : 1 + c.n / 500)))
    )
      G.order(S, y);
    if (
      !wait(S, s) &&
      S.B.works &&
      (mine9.some((t) => /iron store/.test(t)) || (S.Iz[z] > I * 0.85 && S.B[s] < (z === 1 ? 1 + c.n / 400 : 1)))
    )
      G.order(S, s);
  }
  for (const k of ["store", "yard", "yd1", "yd0", "st0", "st2"]) {
    const i = S.q.findIndex((o) => o.k === k && !o.paid);
    if (i > 0 && good) S.q.unshift(S.q.splice(i, 1)[0]);
  }
  if (good && G.year(S) >= 50 && S.pj.every((p) => !p.on)) {
    const z = { flood: 2, blight: 2, drought: 1, plague: 1, winter: 0 }[guess(S)] ?? 1,
      o = guess(S) ? [z, 1, 2, 0] : [1, 2, 0];
    const k = o.find((z) => S.pj[z].v < 1);
    if (k != null) G.startPj(S, k);
  }
  for (const p of G.pleas(S, c))
    if (
      !p.rest &&
      (good ? p.k === "food" || p.k === "timber" || p.k === "lumber" || p.k === "iron" || p.k === "ore" : rf(S) < 0.15)
    ) {
      G.rush(S, p.k, p.to, p.poor);
      break;
    }
};
/* the table, and what was promised at it */
const picks = (S, c, good) =>
  S.ask.d.map((q) => {
    if (!good) {
      const r = rf(S);
      return r < 0.45 ? q.opts[0] : r < 0.7 ? q.opts[Math.min(1, q.opts.length - 1)] : "no";
    }
    if (q.kind === "send") return G.held9(S, q.g, q.from) > q.n * (q.g === "food" ? 3 : 2) ? "now" : "word";
    if (q.kind === "pol") return "now";
    return S.prom.length < 5 ? "word" : "no";
  });
const word = (S, c, good) => {
  for (const p of [...S.prom]) {
    if (p.kind === "pay" && G.held9(S, p.g, p.from) >= p.n * (good ? 1 : 1.3)) G.payUp(S, p.id);
    else if (p.kind === "build") {
      if (G.got5(S, p) + wait(S, p.k) < p.n && wait(S, p.k) < 2 && (good || rf(S) < 0.35)) {
        G.order(S, p.k);
        if (good) {
          const i = S.q.findIndex((o) => o.k === p.k && !o.paid);
          if (i > 0) S.q.unshift(S.q.splice(i, 1)[0]);
        }
      }
    } else if (p.kind === "turn" && G.year(S) >= 50 && (good || rf(S) < 0.3)) G.startPj(S, p.z);
  }
};
/* what a careful player makes of the three signs: which has not gone all the way back for eight years. Nothing, if none of them stand out */
const guess = (S) => {
  if (S.fate.on) return S.fate.k;
  if (!S.sg) return "";
  const low = (k) => [...S.sg.h[k].slice(-8)].sort((a, b) => a - b)[2] || 0,
    L = [...G.SIGNS].sort((a, b) => low(b) - low(a));
  return low(L[0]) > low(L[1]) ? L[0] : "";
};
/* what somebody new makes of them: nothing, until one of them looks really bad. Then they panic about that one, and it might be the wrong one */
const alarm = (S) => {
  if (S.fate.on) return S.fate.k;
  const b = S.sg && [...G.SIGNS].sort((a, b) => G.lev9(S, b) - G.lev9(S, a))[0];
  if (b && G.lev9(S, b) > 2) S.scare = b;
  return S.scare || "";
};
/* getting ready for whatever is coming, once it has been said plainly enough, or for what it looks like */
const prep = (S, c, sure) => {
  const F = S.fate;
  if (!F || F.done) return;
  const fk = sure ? guess(S) : alarm(S);
  if (!fk) return;
  let L = G.needs(S, c, fk)
    .filter((q) => q.v < 0.98)
    .sort((a, b) => b.w * (1 - b.v) - a.w * (1 - a.v));
  if (!sure) L = L.slice(0, 1 + ri(S, 2));
  for (const q of L) {
    let k = q.go;
    if (k === "ways") {
      S.pol.pits = 2;
      if (sure) k = "bath";
      else continue;
    }
    if (/^big/.test(k)) {
      if (G.year(S) >= 50 && (sure || rf(S) < 0.3)) G.startPj(S, +k[3]);
      continue;
    }
    if (k === "sch") {
      for (const [a] of fk === "flood" ? [["legs"], ["core"]] : [["core"]])
        if (!G.has(S, a) && sure) G.begun(S, a);
        else if (!sure && rf(S) < 0.3) G.begun(S, a);
      continue;
    }
    if (k === "far" && S.far > 0) S.pol.sick = 1;
    if (k === "build2") {
      if (fk === "drought" && sure) {
        const at = G.auto(S, "farm");
        if (at && G.waterD(at.x, at.y) < 44 && !wait(S, "farm")) G.order(S, "farm", at);
      }
      continue;
    }
    if (k === "w1") {
      const z = [0, 1, 2].sort((a, b) => c.z[b] * (1 - S.served[b]) - c.z[a] * (1 - S.served[a]))[0];
      k = "w" + z;
    }
    if (k === "barr") {
      const z = [0, 1, 2].sort((a, b) => S.shk[b] - S.shk[a])[0];
      k = G.HOME[z];
    }
    if (!G.BUILD[k]) continue;
    for (const [b, m] of k === "hearth"
      ? [["cabin", 2]]
      : k === "smoke"
        ? [
            ["camp", 2],
            ["gran", 2],
          ]
        : k === "cist"
          ? [
              ["mine", 2],
              ["cabin", 1],
            ]
          : k === "levee"
            ? [["farm", 3]]
            : k === "far"
              ? [
                  ["works", 2],
                  ["w1", 1],
                ]
              : [])
      if (S.B[b] < m && !wait(S, b)) G.order(S, b);
    // nobody builds walls two at a time with the water at the top mark
    if (wait(S, k) < ((S.sg ? Math.max(...G.SIGNS.map((q) => G.lev9(S, q))) : 0) > 2 ? (sure ? 6 : 2) : sure ? 2 : 1)) {
      G.order(S, k);
      if (sure && q.w > 0.13) {
        const i = S.q.findIndex((o) => o.k === k && !o.paid);
        if (i > 0) S.q.unshift(S.q.splice(i, 1)[0]);
      }
    }
  }
  if (fk === "drought") S.pol.grain = 2;
};
module.exports = { run, P, G, med, flags };
if (require.main === module) {
  const [, , who, N = 16, from = 1] = process.argv;
  for (const n of who === "all" ? Object.keys(P) : who.split(",")) {
    const R = [];
    for (let s = 0; s < +N; s++) R.push(run(n, (+from + s) * 131));
    const w = R.filter((S) => S.over === "stood").length,
      at = (y) =>
        med(
          R.map((S) => {
            const h = S.hist[y * 24 - 1];
            return h ? h[0] + h[1] + h[2] : -1;
          }),
        ),
      D = (S) => Object.values(S.tally).reduce((a, b) => a + b, 0) - S.tally.born - S.tally.came || 1;
    {
      const F = {},
        W = {};
      for (const S of R) {
        const f = (F[S.fate.k] ??= [0, 0, 0]);
        f[2]++;
        if (S.over === "stood") f[S.win === "both" ? 1 : 0]++;
        W[S.over + (S.win || "")] = (W[S.over + (S.win || "")] || 0) + 1;
      }
      console.log(
        "   ends",
        JSON.stringify(W),
        "by fate [survived,cured,games]",
        JSON.stringify(F),
        "ready",
        med(R.map((S) => S.fate.p || 0)).toFixed(2),
        "gone",
        (R.reduce((a, S) => a + Object.keys(S.gone).length, 0) / R.length).toFixed(1),
      );
    }
    console.log(
      n.padEnd(9),
      `${w}/${N} ${Math.round((100 * w) / N)}%`,
      "pop",
      [10, 20, 30, 45, 60, 80, 100, 119].map(at).join(" "),
      "fell",
      R.filter((S) => S.over !== "stood")
        .map((S) => Math.round(S.t / 24))
        .sort((a, b) => a - b)
        .join(","),
      "|h/s/H%",
      ["hunger", "soft", "hard"].map((k) => Math.round(100 * med(R.map((S) => S.tally[k] / D(S))))).join("/"),
      "why",
      [0, 1, 2, 3, 4, 5].map((k) => R.reduce((a, S) => a + S.why.filter((w) => w.k[0] === k).length, 0)).join("/"),
      "wood",
      med(R.map((S) => S.wood)).toFixed(2),
      "farm",
      med(R.map((S) => S.B.farm)),
      "camp",
      med(R.map((S) => S.B.camp)),
      "cond",
      med(R.map((S) => S.cond)).toFixed(2),
      "hut",
      med(R.map((S) => S.shsh[2])).toFixed(2),
      "shk",
      med(R.map((S) => S.shsh[1])).toFixed(2),
    );
  }
}
