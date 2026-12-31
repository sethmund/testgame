/* what they would ask for, if somebody asked them. It is whatever is wrong this year */
function demand(S, c, z) {
  const L = [],
    y = year(S),
    mo = months(S, c, z),
    has9 = (k) => S.prom.some((p) => p.z === z && p.k === k),
    n9 = Math.min(3, 1 + Math.floor(c.z[z] / 260)),
    B = (k, v, why, n = 1) => {
      const l = locked(S, k);
      if (v > 0 && S.un[k] && !has9(k) && (!l || /room for it/.test(l)) && !(k === "hall" && S.B.hall))
        L.push([
          v,
          {
            z,
            kind: "build",
            k,
            n,
            yrs: 4 + (n > 1 ? 1 : 0),
            t: `${n > 1 ? ["", "one", "two", "three"][n] + (S.B[k] ? " more " : " ") : S.B[k] ? "another " : "a "}${(n > 1 ? { stilt: "rows of stilt houses" } : { cabin: "row of cabins", stilt: "row of stilt houses" })[k] || (BUILD[k].well ? "well" : BUILD[k].n.toLowerCase())}`,
            why,
          },
        ]);
    };
  const sent = (g, v, n, why) => {
    const from = [0, 1, 2].filter((q) => q !== z && !S.lost[q]).sort((a, b) => held9(S, g, b) - held9(S, g, a))[0];
    n = Math.round(n);
    if (v > 0 && from != null && n > 2 && held9(S, g, from) > n * 1.4)
      L.push([v, { z, kind: "send", g, n, from, yrs: 3, t: `${n} ${g} from the ${LEVELS[from]}`, why }]);
  };
  const pol = (k, v, w, t, why) => {
    if (w > 0 && S.pol[k] !== v) L.push([w, { z, kind: "pol", k, v, t, why }]);
  };
  if (z === 0) {
    B(
      "cabin",
      S.shsh[0] > 0.4 ? 2 + S.shsh[0] : 0,
      `${Math.round(S.shk[0])} of us are sleeping under turf, and it is not a figure of speech.`,
      1,
    );
    B(
      "w0",
      S.B.cabin > 0 && S.served[0] < 0.5 ? 1.4 : 0,
      "We walk to the lake with a bucket. The lake walks back with it frozen.",
    );
    B(
      "hearth",
      S.B.hearth < need9(c.n) && S.t - (S.told.cold ?? -999) < TICKS * 5 ? 3 : 0,
      "We buried people last winter who only needed to be warm.",
    );
    B(
      "cist",
      S.B.cist < need9(c.n) && S.t / TICKS - S.dry0 < 6 ? 1.8 : 0,
      "Everybody drank our water last time it was dry. We would like some we can put a lid on.",
    );
    B("mine", c.w[0] > S.B.mine * 30 ? 1.6 : 0, "There are more of us than there is room to swing at.");
  }
  if (z === 1) {
    B(
      "barr",
      S.shsh[1] > 0.12 ? 2 + 3 * S.shsh[1] : 0,
      `${Math.round(S.shk[1])} of us are in shacks. You can hear next door blink.`,
      n9,
    );
    B("w1", S.served[1] < 0.45 ? 1.7 : 0, "There is one well, and a line for it, and a fight in the line.");
    B(
      "bath",
      S.filth > 0.35 && S.bathd < 0.5 ? 2 : 0,
      "You must have noticed the smell. We have stopped noticing, and that is what worries us.",
    );
    B(
      "far",
      S.far < c.n * 0.07 && c.n > 120 ? 1.8 : 0,
      "When people fall ill they lie down between the ones who have not, because there is nowhere else.",
    );
    B("mkt", S.mktd < 0.3 ? 1.1 : 0, "We buy bread off a wall.");
    B("hall", c.n > 180 ? 1.3 : 0, "We decide everything in the road, and carts keep coming through it.");
  }
  if (z === 2) {
    B(
      "stilt",
      S.shsh[2] > 0.5 ? 1.6 + S.shsh[2] : 0,
      `${Math.round(S.shk[2])} of us are sleeping at the height of the river.`,
      n9,
    );
    B("w2", S.served[2] < 0.35 && S.B.stilt > 0 ? 1.5 : 0, "We drink what the city has finished with.");
    B(
      "gran",
      S.spoilt && S.t - S.spoilt < TICKS * 5 ? 2.6 : 0,
      "It went black in the open while we stood and looked at it.",
    );
    B(
      "levee",
      S.B.levee < need9(c.n) && S.t / TICKS - (S.wet0 ?? -99) < 5 ? 2.7 : 0,
      "The river has been in our kitchens. We would like it to knock.",
    );
    B("farm", c.w[2] > S.B.farm * 38 ? 1.8 : 0, "There are people down here with nothing to dig.");
    B("smoke", 0.6, "We could keep fish, if there were somewhere to hang them.");
    pol(
      "pits",
      2,
      S.filth > 0.42 ? 2.2 : 0,
      "every house in the city cleaned, every day",
      "We know what it had for dinner.",
    );
  }
  if (z < 2)
    sent(
      "food",
      mo < 3 ? 3.5 - mo : 0,
      c.z[z] * 0.3,
      mo < 1
        ? "We have nothing left. I would not say it if it were not so."
        : "We are counting beans, and there are not enough of them to take long.",
    );
  sent(
    "lumber",
    S.Tz[z] < capT(S, z) * 0.25 ? 1.9 : 0,
    Math.min(capT(S, z) * 0.5, 40),
    "The yard is empty. We are burning the fence.",
  );
  if (z !== 1) {
    sent(
      "iron",
      S.Iz[z] < 3 && S.B.works ? 1.8 : 0,
      Math.min(capI(S, z) * 0.6, 16),
      "We have not seen a nail since the spring.",
    );
    pol("forge", 0, S.tl[z] < 0.55 ? 1.9 : 0, "tools made before anything else", "We are digging with handles.");
  }
  if (y >= 44 && !S.pj[z].was && !S.prom.some((p) => p.kind === "turn"))
    L.push([
      1.5 + S.r() * 1.5,
      {
        z,
        kind: "turn",
        yrs: Math.max(5, 56 - y),
        t: PROJ[z].n.toLowerCase(),
        why: "All that iron, and somebody is going to be first. We would like it to be us.",
      },
    ]);
  if (!L.length) return null;
  return L.map((q) => [
    q[0] + S.r() * 0.9 - (year(S) - (S.asked[z + (q[1].k || q[1].g || q[1].kind)] ?? -99) < 11 ? 1.6 : 0),
    q[1],
  ]).sort((a, b) => b[0] - a[0])[0][1];
}
/* every five years, all three of them in one room */
function sitDown(S, c) {
  const d = [0, 1, 2]
      .filter((z) => !S.lost[z] && c.z[z] > 8)
      .map((z) => demand(S, c, z))
      .filter(Boolean),
    sour = [];
  if (d.length < 2) return;
  PAIRS.forEach(([a, b], i) => {
    const p = S.pact[i];
    if (!p.on || S.lost[a] || S.lost[b]) return;
    const v = weigh(S, c, i, S.terms);
    if (Math.min(...v) < -0.2) {
      p.till = S.t + 2 * TICKS;
      p.open = true;
      sour.push({ i, x: v[0] < v[1] ? a : b });
    }
  });
  S.tables = (S.tables || 0) + 1;
  for (const q of d) if (q.kind === "build") q.why = said5(S, q.k, q.z, q.why);
  for (const q of d) S.asked[q.z + (q.k || q.g || q.kind)] = year(S);
  for (const q of d)
    q.opts = q.kind === "send" ? ["now", "word", "no"] : q.kind === "pol" ? ["now", "no"] : ["word", "no"];
  S.lastAsk = S.t;
  S.ask = { k: "table5", z: 1, h: "The table", p: "", d, sour, a: [["", ""]] };
}
function rise5(S, picks) {
  const { d } = S.ask;
  S.ask = null;
  d.forEach((q, j) => {
    const a = q.opts.includes(picks[j]) ? picks[j] : "no",
      z = q.z,
      W = S.word[z];
    if (a === "no") {
      S.refus[z]++;
      trust(S, z, -4 - 3 * Math.min(3, S.refus[z]));
      S.deeds.push({ y: year(S), z, ok: 0, t: `You told the ${LEVELS[z]} no: ${q.t}.` });
      return;
    }
    S.refus[z] = 0;
    if (a === "now") {
      if (q.kind === "pol") {
        S.pol[q.k] = q.v;
        trust(S, z, 7);
      } else {
        const n = Math.min(q.n, held9(S, q.g, q.from));
        put9(S, q.g, q.from, -n);
        put9(S, q.g, z, n);
        trust(S, z, 8);
        trust(S, q.from, -4);
        sore(S, q.from, z, 3, 9);
      }
      S.deeds.push({ y: year(S), z, ok: 1, t: `You gave the ${LEVELS[z]} ${q.t}.` });
    } else {
      trust(S, z, W && !W.ok ? 2 : 5);
      promise(S, q.kind === "send" ? { ...q, kind: "pay" } : q);
      S.deeds.push({ y: year(S), z, ok: 0, t: `You promised the ${LEVELS[z]} ${q.t}.` });
    }
  });
}
/* to get a yes out of somebody who is nearly there */
const offer5 = (S, z) => {
  const o = S.offer[z];
  if (o && S.t - o.t < TICKS * 3 && !(o.q && S.prom.some((p) => p.z === z && p.k && p.k === o.q.k))) return o.q;
  const q = demand(S, count(S), z);
  S.offer[z] = { q, t: S.t };
  return q;
};
function sweeten(S, z, q = S.prom.length > 5 ? null : demand(S, count(S), z)) {
  if (!q || (S.sweet[z] || 0) > S.t) return null;
  if (q.kind === "pol") {
    S.pol[q.k] = q.v;
  } else promise(S, q.kind === "send" ? { ...q, kind: "pay" } : q);
  S.sweet[z] = S.t + 12;
  S.offer[z] = null;
  S.deeds.push({ y: year(S), z, ok: 0, t: `You promised the ${LEVELS[z]} ${q.t}, to get them to shake on it.` });
  return q;
}
