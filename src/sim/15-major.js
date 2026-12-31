/* one big thing for each level, paid for a piece at a time, and never quite paid off */
const PROJ = [
  {
    n: "Iron stoves, and a rail to the mine",
    s: "Fewer freeze, less is burned, and more ore comes down",
    done: "They can hear it coming down the rail from the city. Somebody has already ridden in it.",
  },
  {
    n: "Pipes from the lake",
    s: "Water nobody has to carry, or share with the river",
    done: "It came out brown, then white, then clear. They stood round it as if it might stop.",
  },
  {
    n: "Sluice gates and iron plows",
    s: "They say which fields go under, and the ground gives more",
    done: "They let the river into one field on purpose, to see if it would do as it was told.",
  },
];
const YEARSP = 9,
  eff = (S, z) => (S.pj && S.pj[z].v >= 1 ? S.pj[z].r : 0),
  pjPay = (S) => {
    const f = bigness(S.ppl.length) * TUNE.pj;
    return [Math.max(1, Math.round(f * 0.6)), Math.max(2, Math.round(f))];
  };
function startPj(S, z) {
  const p = S.pj[z];
  if (S.lost[z] || p.on || p.v >= 1) return false;
  p.on = 1;
  if (!p.was) {
    p.was = 1;
    trust(S, z, 7);
    for (const b of [0, 1, 2])
      if (b !== z) {
        hurt(S, b, z, 3, 9);
        trust(S, b, -5);
      }
    tell(S, `The ${LEVELS[z]} have started. ${PROJ[z].n}.`, "", z);
  }
  return true;
}
