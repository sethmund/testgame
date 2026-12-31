/* what people do because it stopped, once, after somebody did it. g: what it uses up. v: for a hundred people, in a year. Some of them work, and nobody can say which */
const HABITS = {
  quick: ["Lids on the pits, and ash down them", "The flies stop, anyway", "lumber", 1.1],
  rye: ["A fire under the grain", "It smells like bread. People stop seeing things", "timber", 1.3],
  bell: [
    "Shutters open, and bigger fires",
    "It is like sleeping outside, except that you are paying for it",
    "timber",
    1.5,
  ],
  dregs: ["Boil the barrel out with hot irons", "The last of the water does not taste of the barrel", "iron", 0.4],
  gold: ["Iron hoops on the grain bins", "Nothing gets in that was not poured in", "iron", 0.45],
  third: ["Something damp on the fire at night", "Everybody coughs. Everybody sleeps", "timber", 1.3],
  court: [
    "A lantern by every gate after dark",
    "Nobody gets away with anything, and that includes the cats",
    "timber",
    1.1,
  ],
  river: ["Bread for the river, every month", "It has not asked for more, so it must be enough", "food", 2.4],
  door: ["A nail in every door", "You cannot be too careful", "iron", 0.4],
  feet: [
    "Everybody sleeps with their feet to the lake",
    "It took a week to turn the beds round, and some of them had to be cut",
    "lumber",
    0.9,
  ],
};
const habOf = (S, k) => (S.hab[k] ? 1 - 0.5 * S.hab[k].ok : 1);
function dropHab(S, k, why) {
  delete S.hab[k];
  for (const z of [0, 1, 2]) trust(S, z, -4);
  tell(S, `${HABITS[k][0]}. ${why}`, "bad", 1);
}
function keep5(S, c, tk) {
  const dt = 1 / TICKS;
  for (const k in S.hab) {
    const h = S.hab[k],
      [, , g, v] = HABITS[k];
    let need = 0,
      got = 0;
    for (const z of [0, 1, 2]) {
      const w = (v * TUNE.hab * c.z[z] * dt) / 100,
        a = Math.min(w, Math.max(0, held9(S, g, z) - (g === "food" ? c.z[z] * 0.08 : 0)));
      put9(S, g, z, -a);
      ac(S, z, GK[g], "Habits", -a);
      if (g !== "food") book(S, g === "iron" ? "i" : "t", 4, a);
      else book(S, "f", 2, a);
      need += w;
      got += a;
    }
    h.ok += ((need ? got / need : 1) - h.ok) * 0.08;
    if (h.ok < 0.35) dropHab(S, k, `There was not the ${g} for it. They have stopped, and they are frightened.`);
  }
  for (const p of [...S.prom]) {
    if (met5(S, p)) kept(S, p);
    else if (S.t >= p.due) broke5(S, p);
    else if (p.due - S.t === TICKS)
      note(
        S,
        1.5,
        "One year left",
        `You said the ${LEVELS[p.z]} would have ${p.t} by year ${dueY(S, p)}.`,
        p.z,
        "",
        p.kind === "build" ? "build" + p.z : p.kind === "turn" ? "build" + p.z : "word",
      );
  }
  PAIRS.forEach(([a, b], i) => {
    const p = S.pact[i];
    if (!p.till || S.t < p.till) return;
    const T0 = p.till - 2 * TICKS;
    p.till = 0;
    if (!p.on || p.last > T0) return;
    const v = weigh(S, c, i, S.terms);
    if (Math.min(...v) >= 0) return;
    const x = v[0] < v[1] ? a : b,
      w = x === a ? b : a,
      g = S.G[x][w],
      k = g.indexOf(Math.max(...g));
    p.on = false;
    p.open = true;
    p.broke = S.t;
    S.breaks = (S.breaks || 0) + 1;
    hurt(S, w, x, 3, 8);
    trust(S, x, -4);
    trust(S, w, -4);
    tell(S, `The ${LEVELS[x]} let the deal with the ${LEVELS[w]} run out. They had said they would.`, "bad", x);
    S.broken = { i, x, w, k };
  });
  if (tk === 2 && year(S) >= 10 && year(S) % 5 === 0 && S.tabY !== year(S) && !S.ask && !(S.out && S.out.told)) {
    S.tabY = year(S);
    sitDown(S, c);
  }
}
