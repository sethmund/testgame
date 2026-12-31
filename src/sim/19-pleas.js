// ---- and how far up the valley what lives in it comes
const front = (S) => 1415 - 460 * (S.bog ?? 0.4) - 400 * clampN(S.gnat || 0, 0, 1),
  thick = (S, x, y) => clampN((x - front(S)) / 110, 0, 1) * clampN(1.25 - waterD(x, y) / 260, 0.25, 1);
// ---- asking a neighbor in the middle of the night. They will help. It will cost
const REST = 3;
const GK = { food: "f", lumber: "t", timber: "w", iron: "i", ore: "o" },
  VAL = { food: 0.4, lumber: 1.2, timber: 0.8, iron: 2.4, ore: 0.8 },
  held9 = (S, g, z) =>
    g === "food" ? S.fd[z] : g === "lumber" ? S.Tz[z] : g === "timber" ? S.Rw[z] : g === "iron" ? S.Iz[z] : S.om || 0,
  put9 = (S, g, z, v) => {
    if (g === "food") S.fd[z] = Math.max(0, S.fd[z] + v);
    else if (g === "timber") S.Rw[z] = Math.min(capR(S, z) + 6, Math.max(0, S.Rw[z] + v));
    else if (g === "lumber") S.Tz[z] = Math.min(capT(S, z) + 6, Math.max(0, S.Tz[z] + v));
    else if (g === "iron") S.Iz[z] = Math.min(capI(S, z) + 4, Math.max(0, S.Iz[z] + v));
  };
function pleas(S, c = count(S)) {
  const out = [],
    mo = [0, 1, 2].map((z) => months(S, c, z)),
    f = Math.max(1, bigness(c.n)),
    stuck = (z, g) => S.q.some((o) => BUILD[o.k].z === z && o.wait === g);
  const add = (k, to, from, n, why, worth) => {
    n = Math.round(n);
    if (n < 2 || S.lost[to] || S.lost[from]) return;
    const w = worth ?? n * VAL[k] * 1.7,
      pay = ["iron", "lumber", "food"]
        .filter((g) => g !== k)
        .map((g) => [g, Math.max(1, Math.ceil(w / VAL[g])), held9(S, g, to) - (g === "food" ? c.z[to] * 0.25 : 1)])
        .sort((a, b) => b[2] / b[1] - a[2] / a[1])[0];
    out.push({
      k,
      to,
      from,
      n,
      why,
      g: pay[0],
      much: pay[1],
      poor: pay[2] < pay[1],
      rest: Math.max(0, Math.ceil(((S.hurry[to] ?? -9999) + REST * TICKS - S.t) / TICKS)),
    });
  };
  for (const z of [0, 1])
    if (mo[z] < 2)
      add(
        "food",
        z,
        2,
        Math.min(c.z[z] * 0.24, S.fd[2] * 0.4),
        `${mo[z] < 1 ? "Less than a month" : "About a month"} of food left`,
      );
  for (const z of [1, 0, 2]) {
    const cold = z === 1 ? (S.tb ?? 1) < 0.75 : z === 0 ? (S.tbH ?? 1) < 0.75 : false,
      most = (A) => [0, 1, 2].filter((q) => q !== z).sort((a, b) => A[b] - A[a])[0];
    if (cold && S.Rw[z] < capR(S, z) * 0.4) {
      const from = most(S.Rw);
      add(
        "timber",
        z,
        from,
        Math.min(24 * f, S.Rw[from] * 0.55, capR(S, z) - S.Rw[z]),
        "There is nothing left to burn, and it is cold",
      );
    }
    if (S.Tz[z] < capT(S, z) * 0.4 && stuck(z, "lumber")) {
      const from = most(S.Tz);
      add(
        "lumber",
        z,
        from,
        Math.min(24 * f, S.Tz[from] * 0.55, capT(S, z) - S.Tz[z]),
        "They cannot finish what they started for want of lumber",
      );
    }
    if (stuck(z, "iron") && S.Iz[z] < capI(S, z) * 0.5) {
      const from = [0, 1, 2].filter((q) => q !== z).sort((a, b) => S.Iz[b] - S.Iz[a])[0];
      add(
        "iron",
        z,
        from,
        Math.min(10 * f, S.Iz[from] * 0.55, capI(S, z) - S.Iz[z]),
        "They cannot finish what they started for want of iron",
      );
    }
  }
  if ((S.ob ?? 1) < 0.75) add("ore", 1, 0, Math.min(16 * f, S.om || 0), "The works have nothing to melt");
  const J = [S.B.mine * 25, S.B.works * 18, S.B.farm * 33],
    w = [0, 1, 2]
      .filter((z) => c.w[z] > 8 && c.w[z] * (1 - S.load[z]) < J[z] * 0.72)
      .sort((a, b) => c.w[a] / J[a] - c.w[b] / J[b])[0];
  if (w != null && !S.loan) {
    const from = [0, 1, 2].filter((z) => z !== w).sort((a, b) => c.w[b] - c.w[a])[0],
      n = Math.min(c.w[from] * 0.18, J[w] - c.w[w]);
    add("hands", w, from, n, "There is work standing with nobody at it", n * 0.5);
  }
  return out;
}
function rush(S, k, to, word) {
  const p = pleas(S).find((q) => q.k === k && q.to === to);
  if (!p || p.rest || (!word && p.poor)) return false;
  if (!word) {
    put9(S, p.g, to, -p.much);
    put9(S, p.g, p.from, p.much);
    trust(S, p.from, -1);
  } else {
    trust(S, p.from, -3);
    promise(S, {
      z: p.from,
      kind: "pay",
      g: p.g,
      n: Math.ceil(p.much * 1.25),
      from: to,
      yrs: 4,
      t: `${Math.ceil(p.much * 1.25)} ${p.g} from the ${LEVELS[to]}, for the ${{ food: "food", lumber: "lumber", timber: "timber", iron: "iron", ore: "ore", hands: "people" }[k]} they lent`,
    });
  }
  if (k === "ore") {
    S.om -= p.n;
    S.or += p.n;
  } else if (k === "hands") {
    let n = 0;
    for (const q of S.ppl)
      if (n < p.n && q.z === p.from && q.a > 15 && q.a < 50 && !q.i) {
        q.lent = p.from + 1;
        q.z = to;
        n++;
      }
    S.loan = { from: p.from, to, n, till: S.t + TICKS };
    p.n = n;
  } else {
    put9(S, k, p.from, -p.n);
    put9(S, k, to, p.n);
  }
  S.hurry[to] = S.t;
  const what = {
    food: `food for ${p.n}`,
    lumber: `${p.n} lumber`,
    timber: `${p.n} timber`,
    iron: `${p.n} iron`,
    ore: `${p.n} loads of ore`,
    hands: `${p.n} people`,
  }[k];
  tell(
    S,
    `The ${LEVELS[p.from]} sent ${what} to the ${LEVELS[to]} overnight${k === "hands" ? ", for a year" : ""}. ${word ? "They have written down what they are owed." : "They were paid before they set off."}`,
    word ? "" : "good",
    p.from,
  );
  return true;
}
