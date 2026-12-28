// What is about to go wrong, how long there is, and why. Worked out from the stores as they stand today.
import { FL } from "../data/deals.js";
import { isOpen } from "../data/opening.js";
import { now } from "./calendar.js";
import { burstOf, coming, depthOf } from "./flood.js";
import { lie } from "./land.js";
import { barred } from "./paths.js";
import { pop } from "./people.js";
import { doorway } from "./rush.js";
import { SEEP, TRICKLE, beds, capF, days, heldBack, live, needF, needW, step } from "./stores.js";
import { clamp } from "./util.js";
import { TRADES } from "./work.js";

const r1 = (v) => (v < 9.5 ? Math.round(v * 10) / 10 : Math.round(v));
const plural = (n, a, b) => `${n} ${n === 1 ? a : b || a + "s"}`;

/* one level's food for a day: what they eat, what comes, what goes */
export function foodDay(S, z) {
  let sent = 0,
    got = 0;
  for (const k in FL)
    if (FL[k][2] === "f" && S.moved[k]) {
      if (FL[k][0] === z) sent += S.moved[k];
      else if (FL[k][1] === z) got += S.moved[k];
    }
  const eat = needF(S, z),
    grew = (S.grewZ || [0, 0, 0])[z],
    rot = (S.rotZ || [0, 0, 0])[z];
  return { eat, sent, got, grew, rot, net: got + grew - eat - sent - rot };
}

/* what is standing in the fields now */
export const standing = (S) => live(S, "field").reduce((a, b) => a + (b.c || 0), 0);

/* days of food at the rate it is going now, or 999 */
export const foodLeft = (S, z) => {
  const f = foodDay(S, z);
  return f.net >= -0.01 ? 999 : S.st[z].f / -f.net;
};

const waterLeft = (S, z) => {
  const n = now(S);
  if (n.wet) return 999;
  const keep = heldBack(S),
    out = ["hm_w", "hl_w"].reduce((a, k) => a + (S.terms[k] ? step(S, k, S.terms[k]) : 0), 0),
    own = needW(S, 0) - SEEP;
  if (!z) return S.R / Math.max(0.05, own + (S.R > keep ? out : 0));
  const k = z === 1 ? "hm_w" : "hl_w",
    inn = S.terms[k] ? step(S, k, S.terms[k]) : 0,
    lasts = inn ? Math.max(0, S.R - keep) / Math.max(0.05, own + out) : 0,
    use = Math.max(0.05, needW(S, z) * (1 - TRICKLE)),
    a = use - inn;
  // what they have, while the sluice is open, and then what is left without it
  if (a <= 0) return lasts > n.left ? 999 : lasts + Math.max(0, S.st[z].w - a * lasts) / use;
  const d = S.st[z].w / a;
  return d < lasts ? d : lasts + Math.max(0, S.st[z].w - a * lasts) / use;
};

function hungryWhy(S, z) {
  const f = foodDay(S, z),
    n = now(S),
    why = [];
  if (z === 2) {
    const fl = live(S, "field"),
      idle = fl.filter((b) => (b.at || 0) < 1).length;
    why.push(`The fields give ${r1(f.grew * 10)} food every ten days, and they eat ${r1(f.eat * 10)}.`);
    if (S.under > S.day) why.push("Some of them are still under water.");
    else if (n.wet) why.push("Nobody works fast in the rain.");
    if (f.sent > f.eat * 0.25) why.push(`They send ${r1(f.sent * 10)} of it up the steps.`);
    if (idle)
      why.push(
        `${idle} of their ${plural(fl.length, "field")} ${idle > 1 ? "have" : "has"} nobody working in ${idle > 1 ? "them" : "it"}.`,
      );
    if (S.jobs.wood && S.st[2].t > 30)
      why.push(
        `${S.jobs.wood === 2 ? "Half" : "A third"} of them are cutting timber, and there is ${S.st[2].t | 0} in the yard.`,
      );
    if (!n.wet && fl.length && (S.irr ?? 1) < 0.35)
      why.push("There is no water to spare for the fields, so they give almost nothing.");
  } else {
    const k = z ? "lm_f" : "lh_f";
    why.push(
      `They eat ${r1(f.eat * 10)} food every ten days, and ${f.got > 0.01 ? `${r1(f.got * 10)} comes up from the Lowlands` : "nothing is coming up from the Lowlands"}.`,
    );
    if (S.terms[k] && f.got < 0.01)
      why.push(
        barred(S, 2, z)
          ? "It was agreed, but the steps are shut."
          : days(S, 2, "f") < 14
            ? "It was agreed, but the Lowlands have none to spare."
            : "It was agreed, but it is not getting up the steps.",
      );
    if (!S.terms[k]) why.push("Nobody agreed to send them any.");
  }
  if (S.eff[z] < 0.72 && z === 2)
    why.push(
      S.tool[z] < 0.6
        ? "Their tools are worn out, and everything takes longer."
        : "They are working slowly. Hunger, thirst and low trust all do that.",
    );
  return why;
}

/* everything worth saying out loud, worst first. hot: 2 is days away, 1 is coming */
export function alarms(S) {
  if (!isOpen(S, "levels") || S.over) return [];
  const n = now(S),
    out = [],
    add = (id, z, hot, t, s, why, go) => out.push({ id: id + z, z, hot, t, s, why, go });
  for (let z = 0; z < 3; z++) {
    const P = pop(S, z);
    if (!P) continue;
    const f = foodLeft(S, z);
    if (S.hz[z] > 0.15)
      add(
        "food",
        z,
        3,
        "They are going hungry",
        "no food left",
        hungryWhy(S, z),
        z === 2 ? ["rush", "work", "recall", "field"] : [barred(S, 2, z) ? "open" : "rush", "recall"],
      );
    else if (f < (z === 2 ? 28 : 24))
      add(
        "food",
        z,
        f < 14 ? 2 : 1,
        "They will run out of food",
        `food for ${plural(Math.max(1, Math.round(f)), "day")}`,
        hungryWhy(S, z),
        z === 2 ? ["rush", "work", "recall", "field"] : [barred(S, 2, z) ? "open" : "rush", "recall"],
      );
    const w = waterLeft(S, z);
    if (S.th[z] > 0.15 || w < Math.min(n.left - 2, 20)) {
      const dry = S.th[z] > 0.15,
        k = z === 1 ? "hm_w" : "hl_w",
        why = [`No rain for ${plural(Math.ceil(n.left), "day")}.`];
      if (z) {
        why.push(
          S.terms[k]
            ? S.moved[k] > 0.01
              ? `The Highlands are sending ${r1(S.moved[k] * 10)} every ten days. They need ${r1(needW(S, z) * 10)}.`
              : "The Highlands agreed to send water and have stopped."
            : "Nobody agreed to send them any water.",
        );
        if (S.last.w && S.last.w.hl_k)
          why.push("The reservoir was kept a quarter empty all through the rain, for the floods.");
        why.push(`There is ${S.R | 0} in the reservoir. The Highlands will not go below ${heldBack(S) | 0}.`);
      } else why.push(`There is ${S.R | 0} left in the reservoir, and everybody is drinking from it.`);
      add(
        "water",
        z,
        dry ? 3 : w < 10 ? 2 : 1,
        dry ? "There is nothing to drink" : "They will run out of water",
        dry ? "no water left" : `water for ${plural(Math.max(1, Math.round(w)), "day")}`,
        why,
        ["rush", "recall", z ? "cist" : ""],
      );
    }
    if (S.tr[z] < 31 && !S.away[z]) {
      const why = [];
      if (S.hz[z] > 0.1) why.push("They are hungry.");
      if (S.th[z] > 0.1) why.push("They are thirsty.");
      if (P > beds(S, z)) why.push(`${plural(P - beds(S, z), "person", "people")} have no bed.`);
      if (S.tool[z] < 0.45) why.push("Their tools are mostly handles.");
      if (S.muck[z] > 0.45) why.push("The streets are filthy.");
      if (z === 2 && S.foul[2] > 0.35) why.push("They are drinking what the Midlands throw in the river.");
      if (!why.length) why.push("They remember the choices that went against them, and the people they buried.");
      why.push(`Under 25 they stay away. They are at ${S.tr[z] | 0}. If two levels stay away, it is over.`);
      add(
        "trust",
        z,
        S.tr[z] < 27 ? 2 : 1,
        "They are close to walking out",
        `${plural(Math.ceil(n.left), "day")} to the next table`,
        why,
        ["feast"],
      );
    }
    const full = S.b.filter((b) => b.k === "pit" && b.z === z && b.fill >= 1).length;
    if (full)
      add(
        "pit",
        z,
        1,
        full > 1 ? "Their pits are full" : "A pit is full",
        "it goes in the street",
        [
          "Every day it stays full, what should be in it is on the ground instead.",
          S.jobs.night ? "Somebody is emptying them, but not fast enough." : "Nobody has the job of emptying them.",
        ],
        ["work", "pit"],
      );
    const c = capF(S, z);
    if (S.st[z].f > c * 1.15)
      add(
        "full",
        z,
        1,
        "Food is going to waste",
        "nowhere to keep it",
        [`They have room for ${Math.round(c)} and there is ${Math.round(S.st[z].f)}. What does not fit goes bad.`],
        ["gran", "shed"],
      );
  }
  // you can hear a storm on the rim before the river comes up
  const s = coming(S);
  if (s && n.wet) {
    const e = depthOf(S, s);
    if (e > 0) {
      const low = S.ppl.filter((p) => p.z === 2 && sleepsLow(S, p, e)).length,
        fl = live(S, "field"),
        wetF = fl.filter((b) => lie(b.x, b.y) < e).length,
        p = burstOf(S, e, s.great),
        d = doorway(S);
      out.push({
        id: "flood2",
        z: 2,
        hot: 4,
        t: s.great ? "All of it is coming" : e > 0.5 ? "The river is coming up, a long way" : "The river is coming up",
        s: plural(Math.ceil(s.d - S.day), "day"),
        why: [
          s.great
            ? "It has been black over the rim for three days, and the birds have gone. This is the one with the mark."
            : `It is black over the rim. It would cover about ${Math.round(clamp(e, 0.1, 1) * 100)}% of the Lowlands.`,
          low
            ? `${plural(low, "person", "people")} would be asleep under it${d.set ? ", but the Highlands will take them in" : ""}.`
            : "Nobody sleeps low enough to drown.",
          wetF
            ? `${wetF} of ${plural(fl.length, "field")} would go under, with ${Math.round(standing(S))} food standing in them all.`
            : "The fields are high enough.",
          p > 0.005 ? `The wall might not hold: about ${Math.max(1, Math.round(p * 100))} in 100.` : "",
          live(S, "wheel").length ? "It will push twice as hard on the wheels, and it might keep one." : "",
        ].filter(Boolean),
        go: [],
        storm: 1,
      });
    }
  }
  // tools: who is short, and which link in the chain it is
  const worst = [0, 1, 2].filter((z) => pop(S, z)).sort((a, b) => S.st[a].m - S.st[b].m || S.tool[a] - S.tool[b])[0],
    left = worst == null ? 99 : S.st[worst].m / Math.max(0.01, (S.toolDay || [])[worst] || 0.05);
  if (left < 12 && S.tool[worst] < 0.97) {
    const M = S.st[1],
      why = [
        `Without tools they get about ${Math.round((1 - (0.55 + 0.45 * S.tool[worst])) * 100)}% less done, and it gets worse.`,
      ],
      go = ["recall"];
    if (worst !== 1 && M.m > 4) why.push(`The Midlands have ${M.m | 0} on the shelf.`);
    else {
      const no = TRADES.find((k) => !live(S, k).length);
      if (no) {
        why.push(`The Midlands have no ${{ smelt: "smelter", forge: "forge", works: "workshop" }[no]}.`);
        go.unshift(no);
      } else if (M.t < 1) why.push("The Midlands have no timber, and nothing gets hot without it.");
      else if (M.o < 2 && M.c < 1 && M.i < 1) {
        why.push(
          S.st[0].o > 6
            ? `There is no ore in the Midlands. The Highlands have ${S.st[0].o | 0}.`
            : "There is no ore. The Highlands are not digging enough of it.",
        );
        if (S.st[0].o <= 6) go.unshift("mine");
      } else why.push("There are not enough hands or benches in the Midlands to keep up.");
    }
    add(
      "tool",
      worst,
      S.tool[worst] < 0.7 ? 2 : 1,
      "They are running out of tools",
      left < 1 ? "none left" : `${plural(Math.ceil(left), "day")} left`,
      why,
      ["rush", S.trader ? "trade" : "", ...go],
    );
  }
  if ((S.burnt || 0) > 0.08)
    add(
      "slag",
      2,
      S.burnt > 0.25 ? 2 : 1,
      "The crops are yellowing",
      `${Math.round(S.burnt * 100)}% lost to it`,
      [
        "What the fires in the Midlands leave behind comes down the river and into the ground.",
        "The black mud gets the worst of it. Fields up the slope hardly notice, unless they are watered from the river.",
        `${plural(
          TRADES.reduce((a, k) => a + live(S, k).length, 0),
          "fire",
        )} burning up there.`,
      ],
      ["ideas", "heap", "field"],
    );
  // something they rely on is not being looked after
  for (let z = 0; z < 3; z++)
    if (S.short0[z] > 0.45)
      add(
        "mend",
        z,
        1,
        "Things are falling to bits",
        "nothing to mend them with",
        [
          `They are ${Math.round(S.short0[z] * 22)}% slower at everything for it.`,
          [
            "Mine props, the sluice gate and the wall",
            "Furnace linings, brick and wheels",
            "Roofs, and legs under houses",
          ][z] + ` want ${["timber, iron and clay", "clay and iron", "timber"][z]}, and more of it the more you build.`,
        ],
        ["recall", S.trader ? "trade" : ""],
      );
  if (S.st[2].t > 62)
    add(
      "wood",
      2,
      1,
      "Timber is rotting in the yard",
      `${S.st[2].t | 0} of it`,
      [
        "They cut more than anybody is using.",
        "Traders at the gate give iron and food for it.",
        "The other two levels would take more, if it was on the table.",
      ],
      [S.trader ? "trade" : "", "recall", "work"],
    );
  return out.sort((a, b) => b.hot - a.hot);
}

/* do they sleep where the river would get to */
const sleepsLow = (S, p, e) => {
  const h = S.b.find((b) => b.id === p.home);
  return !h || (h.k !== "stilt" && !(h.hill && S.work && S.work.k === "town") && lie(h.x, h.y) < e);
};
