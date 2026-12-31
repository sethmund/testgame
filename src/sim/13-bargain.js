// what a level makes of a treaty: what it would get, less what it would give, less what it remembers
function weigh(S, c, i, t) {
  const y = S.t / TICKS,
    mo = [0, 1, 2].map((z) => months(S, c, z)),
    dry = y - S.dry0 < 7,
    out = PAIRS[i].map((a) => {
      const b = PAIRS[i].find((q) => q !== a);
      let v =
        [2.2, 0.9, -0.6][S.lead[a].temper] -
        grudge(S, a, b) / 21 +
        ((S.sweet?.[a] || 0) > S.t ? 1.3 : 0) +
        (S.word?.[a] && y - S.word[a].y < 12 ? (S.word[a].ok ? 0.35 : -0.6) : 0) +
        (S.B.hall ? 0.45 : 0) +
        (S.pact[i].on ? 0 : Math.min(3, ((S.t - S.pact[i].broke) / TICKS) * 0.45));
      for (const k in FLOW) {
        const [x, w, n] = FLOW[k],
          q = t[k];
        if (!((x === a && w === b) || (x === b && w === a))) continue;
        const g = n[0];
        if (w === a)
          v +=
            GAIN[q] *
            (g === "F"
              ? mo[a] < 4
                ? 4
                : 2.9
              : g === "W"
                ? dry
                  ? 1.9
                  : 0.9
                : g === "O"
                  ? 1.5
                  : g === "B"
                    ? (y - (S.wet0 ?? -99) < 9 ? 2.5 : 1.6) + Math.min(1, S.load[2] * 3)
                    : g === "L"
                      ? S.Tz[a] < 7 && c.n > 60
                        ? 2.6
                        : 1.7
                      : g === "T" && n !== "Timber"
                        ? 1.6
                        : S.Rw[1] < 8 && c.n > 60
                          ? 2.4
                          : 1.5);
        else
          v -=
            PRICE[q] *
            (S.cus?.[k] ? 0.55 : 1) *
            (g === "F"
              ? mo[2] < 5
                ? 2.2
                : mo[2] > 9
                  ? 0.55
                  : 1.1
              : g === "W"
                ? S.sky === "drought"
                  ? 1.7
                  : 0.7
                : g === "O"
                  ? 0.9
                  : g === "B"
                    ? 0.8
                    : n !== "Timber"
                      ? 0.8
                      : a === 0
                        ? S.high < 0.4
                          ? 2
                          : 0.8
                        : S.wood < 0.4
                          ? 2
                          : 0.85);
      }
      return v;
    });
  return out;
}
