// Where it goes. A pit is only a hole: it holds a while, then somebody has to empty it, and nobody wants to be them.
import { B } from "../data/buildings.js";
import { THE } from "../data/levels.js";
import { lake, lakeV, riv, runs } from "./land.js";
import { grown, pop } from "./people.js";
import { chose, going } from "./schemes.js";
import { beds, live } from "./stores.js";
import { T, belief, say } from "./trust.js";
import { clamp } from "./util.js";
import { driven } from "./work.js";

/* one pit takes twelve people, and twelve people fill it in about eight weeks */
const HOLDS = 12;
const FULL = 660;
/* how far anybody will walk to one in the dark */
const REACHES = 12;

/* who empties the pits: 0 nobody, 1 whoever came last, 2 everyone in turn */
const nightmen = (S) => S.ppl.filter((p) => p.from === 3 && grown(p) && !p.held && !(p.ill && p.ill.up));

export const nightWork = (S) =>
  S.jobs.night === 2
    ? 1
    : S.jobs.night === 1
      ? clamp(nightmen(S).length / Math.max(1, live(S, "pit").length), 0, 1)
      : 0;

const fieldHands = (S) => Math.min(S.hands[2] || 0, live(S, "field").length * 4);

/* what the fires leave behind. Nobody ever caught anything from it. It does for the crops instead */
const LEAVES = { smelt: 1, forge: 0.6, works: 0.35 };
function slag(S, wet) {
  S.ash = S.ash || {};
  for (const k in S.ash) if ((S.ash[k].v *= 0.9) < 0.0006) delete S.ash[k];
  let kept = live(S, "heap").length * 3,
    out = 0;
  for (const b of S.b.filter((b) => LEAVES[b.k] && !(b.work > 0)).sort((p, q) => LEAVES[q.k] - LEAVES[p.k])) {
    const busy = (b.at || 0) / 6,
      v =
        LEAVES[b.k] *
        (0.15 + 0.85 * busy) *
        (0.5 + 0.5 * runs(b.x, b.y)) *
        (going(S, "night") ? 2 : 1) *
        (driven(S, b) ? 0.5 : 1);
    // a heap keeps nearly all of what the worst three make
    const left = kept-- > 0 ? 0.12 : 1;
    out += v * left;
    const e = S.ash["a" + b.id] || (S.ash["a" + b.id] = { x: b.x, y: b.y, v: 0, why: `the ${B[b.k].n.toLowerCase()}` });
    e.v += v * left * 0.05;
  }
  // a low river carries it down thicker, and leaves it wherever it slows
  S.slag = clamp((S.slag || 0) + out * (wet ? 0.0056 : 0.0078) - (S.slag || 0) * (wet ? 0.0225 : 0.013), 0, 1);
}

export function filth(S, clean, wet, seasonDay) {
  const P = [0, 1, 2].map((z) => pop(S, z)),
    keep = S.terms.ml_c && !S.fail.ml_c,
    fresh = going(S, "fresh"),
    rotted = chose(S, "rot"),
    drains = going(S, "pipe"),
    lined = chose(S, "lined"),
    work = nightWork(S),
    wells = live(S, "well");
  let river = 0;
  // unless there is a pit at the end of it
  const fields = live(S, "field"),
    far = fields.filter((f) => !live(S, "pit").some((b) => Math.hypot(b.x - f.x, b.y - f.y) < 5.5)).length,
    inField = fieldHands(S) * 0.7 * (fields.length ? far / fields.length : 0);
  // where each part of it goes in, so that somebody could follow it back
  S.src = S.src || {};
  for (const k in S.src) if ((S.src[k].v *= 0.88) < 0.0008) delete S.src[k];
  const into = (id, x, y, v, why) => {
    if (v <= 0.00002) return;
    river += v;
    const e = S.src[id] || (S.src[id] = { x, y, v: 0, why });
    e.v += v;
  };
  // every house makes its own. A pit takes it from the doors nearest to it, twelve people and no more
  const homes = S.b.filter((b) => B[b.k].beds && !(b.work > 0)),
    lives = {};
  for (const p of S.ppl) lives[p.home] = (lives[p.home] || 0) + 1;
  for (const h of homes) h.loose = lives[h.id] || 0;

  S.pitDays = S.pitDays || { all: 0, full: 0, by: [0, 0, 0] };
  S.pitDays.by[S.jobs.night]++;

  for (let z = 0; z < 3; z++) {
    const pits = live(S, "pit", z),
      // nobody walks back from the field for this
      out = z === 2 ? inField : 0,
      home = Math.max(0, P[z] - out),
      open = pits.filter((b) => (b.fill || 0) < 1),
      here = homes.filter((h) => h.z === z),
      stay = P[z] ? home / P[z] : 1;
    let caught = 0;
    for (const h of here) h.loose *= stay;
    for (const b of open) {
      let room = HOLDS;
      for (const h of here
        .filter((h) => h.loose > 0.01 && Math.hypot(h.x - b.x, h.y - b.y) < REACHES)
        .sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))) {
        const v = Math.min(room, h.loose);
        h.loose -= v;
        room -= v;
      }
      caught += HOLDS - room;
      b.fill = (b.fill || 0) + (HOLDS - room) / FULL;
    }
    let spill = 0;
    for (const b of pits) {
      const f = runs(b.x, b.y);
      if (work) {
        const v = Math.min(b.fill || 0, 0.035 * work);
        b.fill -= v;
        // out of the hole is not gone. It is somewhere else
        if (fresh || rotted) S.soil = Math.min(1, S.soil + v * (fresh ? 0.05 : 0.004));
        if (z === 1 && !keep)
          into(
            "p" + b.id,
            b.x,
            b.y,
            v * 0.45 * f * (lined ? 0.3 : fresh || rotted ? 0.5 : 1),
            "what they tip out of a pit in the Midlands",
          );
        else if (z === 2) into("p" + b.id, b.x, b.y, v * 0.16 * f, "what they tip out of a pit in the Lowlands");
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
        if (z) into("p" + b.id, b.x, b.y, v * (z === 1 ? 0.65 : 0.33) * f, `a full pit in ${THE[z]}`);
      }
      // and the ground is not a wall
      if (z === 2 && b.fill > 0.35)
        for (const w of wells)
          if (Math.hypot(w.x - b.x, w.y - b.y) < 6)
            into("p" + b.id, b.x, b.y, b.fill * 0.004, "a pit dug too near a well");
    }
    // works leave ash, scale and scraps, and in a gorge there is nowhere to put any of it down
    const trade =
        z === 1
          ? 0.8 * ["works", "forge", "smelt"].reduce((a, k) => a + live(S, k, 1).length, 0) +
            Math.max(0, home - 9) * 0.4
          : 0,
      loose = home - caught + caught * 0.12 + trade;
    S.muck[z] = clamp(
      S.muck[z] +
        loose *
          (z === 1 ? (drains ? 0.25 : lined ? 0.42 : 1) : 1) *
          0.00095 *
          [0.6, 1.25, 0.6][z] *
          (beds(S, z) < P[z] ? 1.25 : 1) +
        spill * 0.35 -
        clean[z] * 0.006 -
        (belief(S, z) === 2 ? 0.002 : 0) -
        (z === 0 ? 0.002 : 0),
      0,
      1,
    );
    // what is lying outside each door, for anybody who looks
    for (const h of here) {
      const some = (h.loose + (lives[h.id] || 0) * 0.12) / Math.max(1, lives[h.id] || 1);
      h.dirt = clamp((h.dirt || 0) + (S.muck[z] * (0.35 + some) - (h.dirt || 0)) * 0.12, 0, 1);
      // and in the rain it goes where the ground takes it
      if (wet && lives[h.id])
        into(
          "h" + h.id,
          h.x,
          h.y,
          (h.loose * 0.0011 + lives[h.id] * 0.0002) * (keep && z === 1 ? 0.3 : 1) * runs(h.x, h.y) * (0.4 + S.muck[z]),
          `what is lying outside the doors in ${THE[z]}`,
        );
    }
  }

  // the fields. It is on the hands, and then it is on the food, and the food goes to every level
  S.soil = clamp(S.soil + inField * 0.0016 * (fresh ? 3 : rotted ? 1.2 : 1) - (wet ? 0.009 : 0.005), 0, 1);

  // nobody thanks you for this
  if (S.jobs.night === 2) {
    T(S, 0, -0.045);
    T(S, 1, -0.012);
    T(S, 2, -0.012);
  }

  // the ones who came last become the town, and they remember what they were put to
  if (S.jobs.night === 1)
    for (let z = 0; z < 3; z++) T(S, z, (-0.13 * nightmen(S).filter((p) => p.z === z).length) / Math.max(1, P[z]));

  // the first days of rain clear the streets, and what was in them goes down to whoever lives below
  const near = (z) => {
    const l = homes.filter((h) => h.z === z && runs(h.x, h.y) > 0.05);
    return l.sort((p, q) => (q.dirt || 0) - (p.dirt || 0));
  };
  if (wet && seasonDay < 6) {
    const wash = S.muck[1] * 0.3,
      l = near(1).slice(0, 6);
    if (!keep) {
      S.muck[1] -= wash;
      for (const h of l) into("h" + h.id, h.x, h.y, (wash * 1.1) / l.length, "the Midlands' streets");
    }
    S.muck[2] *= 0.93;
    for (const h of near(2).slice(0, 4)) into("h" + h.id, h.x, h.y, S.muck[2] * 0.02, "the Lowlands' own yards");
  }
  // out of the drains and into the river, rain or not
  if (drains) into("d", riv(35) - 2, 35, (wet ? 0.01 : 0.0045) * Math.min(1.6, P[1] / 20), "the Midlands' drains");
  S.foul[2] = clamp(
    S.foul[2] +
      river * 0.8 * (lined ? 0.7 : 1) +
      (S.flood > S.day ? 0.035 * (0.4 + S.muck[2]) : 0) -
      (wet ? 0.022 : 0.012) * (chose(S, "ditch") ? 0.6 : 1),
    0,
    1,
  );
  S.foul[1] = clamp(S.foul[1] + S.muck[1] * (0.01 + (near(1).length ? 0.012 : 0)) - (wet ? 0.025 : 0.012), 0, 1);
  slag(S, wet);
  // up there it is the reservoir, and only what stands over the edge of it gets in
  const v = lakeV(S.cap),
    over = (b) => [0, 1, 2, 3].some((q) => lake(b.x - q, b.y, v) || lake(b.x + q, b.y, v) || lake(b.x, b.y + q, v)),
    up = S.b.filter((b) => b.z === 0 && (B[b.k].beds || b.k === "pit"));
  S.foul[0] = clamp(up.length ? (S.muck[0] * 0.3 * up.filter(over).length) / up.length : 0, 0, 1);
}
