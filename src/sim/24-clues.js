// what each time teaches them, and what they make of it
const CLUES = {
  moth: [
    "Everybody who nursed it fell ill, except one old woman who had the scars already.",
    "Nobody has ever had it twice. The ones who bring it in off the road do not know that they have.",
  ],
  glass: [
    "It was worst below the outfalls, and it came the same week as the rain.",
    "The houses that drink from the lake had nobody in bed. The houses that drink from the river had nobody standing.",
  ],
  kneel: [
    "It was the ones who had been digging. The cattle went down before they did.",
    "Nobody has caught it from a person. They catch it from a field, and it is always the same field.",
  ],
  thorn: [
    "The children had it a week after they were given a dead man’s coat.",
    "It goes from bed to bed, and it goes fastest where there are four to a bed.",
  ],
  lodger: [
    "They had been thin for a year before anybody called it an illness.",
    "It wakes up in the hungry ones. Fed, and given a window, some of them get fat again.",
  ],
  ember: [
    "Two houses fell ill that had nothing in common but a cook.",
    "The cook was never ill. She has worked in four houses, and it has followed her to all of them.",
  ],
  vow: [
    "It is always the grown ones, and it is nearly always two in the same house.",
    "A widow had it, and she has not been near anybody ill. She has been near a carter, who has been near everybody.",
  ],
};
function learn(S, O) {
  const was = S.know[O.k] || 0;
  if (was >= 3) return;
  const n = Math.min(3, was + 1 + ((O.apart ?? 0) > 0.5 && S.r() < 0.4 ? 1 : 0));
  S.know[O.k] = n;
  for (let i = was; i < n; i++) {
    const t = i < 2 ? (i ? CLUES[O.k][i] : `${CLUES[O.k][i]} ${noticed(S, O.k)}`) : `They have a name for it now. They call it ${HARD[O.k].n}. ${HARD[O.k].how}`;
    S.heard.push({ y: year(S), t, k: O.k });
    note(
      S,
      2,
      i < 2 ? ["Something they noticed", "It is not chance"][i] : HARD[O.k].n,
      t,
      null,
      i === 2 ? "good" : "",
      "",
      i === 1
        ? "If it comes again, somebody may have an idea what to do."
        : i === 2
          ? "If it comes again, they are sure what would end it."
          : "",
    );
  }
}
const beaten = (S) =>
  Object.keys(HARD)
    .filter((k) => !S.never.includes(k))
    .every((k) => S.gone[k]);
const boom = (n) => clampN((n - 350) / 900, 0, 1.6);
