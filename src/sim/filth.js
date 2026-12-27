// Where it goes. A pit is only a hole: it holds a while, then somebody has to empty it, and nobody wants to be them.
import { grown, pop } from "./people.js";
import { beds, live } from "./stores.js";
import { T, belief, say } from "./trust.js";
import { clamp } from "./util.js";

/* one pit takes twelve people, and twelve people fill it in about eight weeks */
const HOLDS = 12;
const FULL = 660;

/* who empties the pits: 0 nobody, 1 whoever came last, 2 everyone in turn */
const nightmen = (S) => S.ppl.filter((p) => p.from === 3 && grown(p) && !p.held && !(p.ill && p.ill.up));

export const nightWork = (S) =>
  S.jobs.night === 2
    ? 1
    : S.jobs.night === 1
      ? clamp(nightmen(S).length / Math.max(1, live(S, "pit").length), 0, 1)
      : 0;

const fieldHands = (S) => Math.min(S.hands[2] || 0, live(S, "field").length * 4);

export function filth(S, clean, wet, seasonDay) {
  const P = [0, 1, 2].map((z) => pop(S, z)),
    keep = S.terms.ml_c && !S.fail.ml_c,
    carted = live(S, "cart").length > 0,
    work = nightWork(S),
    wells = live(S, "well");
  let river = 0;

  S.pitDays = S.pitDays || { all: 0, full: 0, by: [0, 0, 0] };
  S.pitDays.by[S.jobs.night]++;

  for (let z = 0; z < 3; z++) {
    const pits = live(S, "pit", z),
      // nobody walks back from the field for this
      out = z === 2 && !S.terms.lm_p ? fieldHands(S) * 0.7 : 0,
      home = Math.max(0, P[z] - out),
      open = pits.filter((b) => (b.fill || 0) < 1),
      caught = Math.min(home, open.length * HOLDS);
    for (const b of open) b.fill = (b.fill || 0) + caught / open.length / FULL;
    let spill = 0;
    for (const b of pits) {
      if (work) {
        const v = Math.min(b.fill || 0, 0.035 * work);
        b.fill -= v;
        // out of the hole is not gone. It is somewhere else
        if (carted) S.soil = Math.min(1, S.soil + v * 0.05);
        else if (z === 1 && !keep) river += v * 0.35;
        else if (z === 2) river += v * 0.12;
      }
      S.pitDays.all++;
      if (b.fill >= 1) {
        S.pitDays.full++;
        if (!b.told) {
          b.told = 1;
          say(
            S,
            [
              "A pit in the Highlands is full.",
              "A pit in the Midlands is full. They are using the alley.",
              "A pit in the Lowlands is full. They are using the ditch.",
            ][z],
            (S.toldPit = (S.toldPit || 0) + 1) > 5 ? "quiet" : "bad",
          );
        }
      } else if (b.fill < 0.6) b.told = 0;
      // the first rain lifts whatever is in it
      if (wet && seasonDay < 5 && b.fill > 0.5) {
        const v = b.fill * 0.09;
        b.fill -= v;
        spill += v;
      }
      // and the ground is not a wall
      if (z === 2 && b.fill > 0.35)
        for (const w of wells) if (Math.hypot(w.x - b.x, w.y - b.y) < 6) river += b.fill * 0.004;
    }
    const loose = home - caught + caught * 0.12;
    S.muck[z] = clamp(
      S.muck[z] +
        loose * 0.00125 * [0.6, 1.25, 0.6][z] * S.m.muck * (beds(S, z) < P[z] ? 1.25 : 1) +
        spill * 0.35 -
        clean[z] * 0.006 -
        (belief(S, z) === 2 ? 0.002 : 0) -
        (z === 1 && live(S, "drain").length ? 0.008 : 0) -
        (z === 0 ? 0.002 : 0),
      0,
      1,
    );
    river += spill * (z === 1 ? 0.5 : 0.25);
  }

  // the fields. It is on the hands, and then it is on the food, and the food goes to every level
  const inField = S.terms.lm_p ? 0 : fieldHands(S) * 0.7;
  S.soil = clamp(S.soil + inField * 0.0016 * S.m.soil - (wet ? 0.009 : 0.005), 0, 1);

  // nobody thanks you for this
  if (S.jobs.night === 2) {
    T(S, 0, -0.045);
    T(S, 1, -0.012);
    T(S, 2, -0.012);
  }

  // the ones who came last become the town, and they remember what they were put to
  if (S.jobs.night === 1)
    for (let z = 0; z < 3; z++) T(S, z, (-0.13 * nightmen(S).filter((p) => p.z === z).length) / Math.max(1, P[z]));

  // the river takes the rest, and the river goes to the Lowlands
  if (wet && seasonDay < 6) {
    const wash = S.muck[1] * 0.3;
    if (!keep) {
      S.muck[1] -= wash;
      river += wash * 1.15;
    }
    S.muck[2] *= 0.93;
    river += S.muck[2] * 0.05;
  }
  if (wet && live(S, "drain").length) river += (keep ? 0.004 : 0.016) * Math.min(1, P[1] / 20);
  if (wet && !keep) river += P[1] * 0.00035;
  S.foul[2] = clamp(
    S.foul[2] +
      river * (live(S, "pond").length ? 0.45 : 1) +
      (S.flood > S.day ? 0.035 * (0.4 + S.muck[2]) : 0) -
      (wet ? 0.022 : 0.012) -
      live(S, "pond").length * 0.02 -
      (S.spring ? 0.04 : 0),
    0,
    1,
  );
  S.foul[1] = clamp(S.foul[1] + S.muck[1] * 0.022 - (wet ? 0.025 : 0.012), 0, 1);
  S.foul[0] = clamp(S.muck[0] * 0.15, 0, 1);
}
