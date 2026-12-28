// The last table. Nothing agreed here runs out, so everybody brings all twelve years to it.
import { NM, THE } from "../data/levels.js";
import { buriedZ } from "./people.js";
import { chose } from "./schemes.js";
import { T, say } from "./trust.js";
import { at3, clamp } from "./util.js";

const cu = (S, ...l) => l.some((k) => S.custom[k]);

/* k, what it is about, the way it is, the way it could be, and what each level makes of changing it, with the reason that weighs most */
export const TERMS = [
  {
    k: "sluice",
    n: "Who opens the sluice",
    o: ["The Highlands", "All three"],
    e: (S) => {
      const c = cu(S, "hl_w", "hm_w"),
        wall = S.work && S.work.k === "wall";
      return [
        [c ? -3 : wall ? -6 : -5, c ? "It has been opening by itself for years" : "It is our wall"],
        [2, S.lost.thirst > 20 ? "We remember being thirsty" : "Better than asking"],
        [3, S.lost.thirst > 20 ? "We remember being thirsty" : "Better than asking"],
      ];
    },
  },
  {
    k: "doors",
    n: "When it floods",
    o: ["Look after your own", "Every door is open"],
    e: (S) => [
      [S.sheltered ? -1 : -4, S.sheltered ? "They have been in our kitchens already" : "All of them? In here?"],
      [-1, "And who comes down to help us with the mud?"],
      [
        S.leftOut ? 2 : 4,
        S.leftOut ? "We knocked, that year. Nobody came to the door" : "We would sleep better the rest of the year",
      ],
    ],
  },
  {
    k: "grain",
    n: "The food",
    o: ["Whoever grew it", "One store for everyone"],
    e: (S) => [
      [3, "Nothing grows up here"],
      [3, "Nothing grows here either"],
      [cu(S, "lm_f", "lh_f") ? -4 : -6, cu(S, "lm_f", "lh_f") ? "It mostly goes up the hill already" : "We grew it"],
    ],
  },
  {
    k: "river",
    n: "The river",
    o: ["Takes what it is given", "Nothing goes in it"],
    e: (S) => {
      const c = cu(S, "ml_c") || chose(S, "lined");
      return [
        [0, "It never bothered us"],
        [c ? -2 : S.custom.dump ? -6 : -4, c ? "We hardly put anything in it now" : "And where do we put it?"],
        [3, "We drink it"],
      ];
    },
  },
  {
    k: "tools",
    n: "Ore, timber and tools",
    o: ["Bargained for", "Shared by the head"],
    e: (S) => [
      [cu(S, "hm_o") ? -1 : -2, cu(S, "hm_o") ? "It all goes down there anyway" : "We dug that"],
      [cu(S, "mh_m", "ml_m") ? -3 : -5, "It is the only thing we have to bargain with"],
      [cu(S, "lm_t", "lh_t") ? -1 : -3, "We cut that"],
    ],
  },
  {
    k: "steps",
    n: "The steps",
    o: ["Shut when anybody says", "Open, for good"],
    e: (S) => [
      [
        (S.cross || 0) > 3 ? -1 : -4,
        (S.cross || 0) > 3 ? "Half of us have family down there" : "Things come up those steps",
      ],
      [2, "Everybody has to come through here"],
      [
        chose(S, "watch") ? 1 : -1,
        chose(S, "watch") ? "They were shut on us" : "Everybody walks straight through the beans",
      ],
    ],
  },
];

/* what a level brings in with it, before anybody has said a word */
export function carries(S, z) {
  const l = [],
    dead = buriedZ(S),
    most = dead.indexOf(Math.max(...dead)),
    add = (v, t) => v && l.push([v, t]);
  add(Math.round((S.tr[z] - 48) / 7), S.tr[z] > 54 ? "They trust you" : "They do not trust you");
  if (S.away[z]) add(-4, "They have not been talking to you");
  if (z === most && dead[z] > dead[(z + 1) % 3] + 5) add(-2, "They buried the most");
  // the same promise made twice is still one promise. One made to everybody is worth less to each of them
  const told = {};
  for (const p of S.prom || []) {
    if (!(p.z === z || p.z < 0)) continue;
    told[p.k] = told[p.k] || { n: p.n, v: p.z < 0 ? 0 : 2, bad: 0 };
    if (p.z === z) told[p.k].v = 2;
    if (p.bad) told[p.k].bad = 1;
  }
  for (const k in told)
    add(
      told[k].bad ? -3 : told[k].v,
      `${told[k].bad ? "Broken" : "Kept"}: ${told[k].n.charAt(0).toLowerCase() + told[k].n.slice(1)}`,
    );
  for (const h of S.hard0 || []) if (h.forced && h.l[z] <= 0) add(-3, `They were overruled in year ${h.y}`);
  if (z === 2 && S.sheltered) add(1, "The Highlands took them in when it flooded");
  if (z === 2 && S.leftOut) add(-2, "Nobody took them in when the great flood came");
  const n = Object.keys(S.custom).filter((k) => k !== "dump").length;
  if (n > 3) add(1, `${n} things are custom now`);
  return l;
}

export const stand = (S, z) =>
  clamp(
    carries(S, z).reduce((a, x) => a + x[0], 0) +
      TERMS.reduce((a, t) => a + (S.last0.on[t.k] ? t.e(S)[z][0] : 0), 0) +
      // everybody would rather have something than nothing
      (Object.values(S.last0.on).some(Boolean) ? 1 : 0),
    -14,
    14,
  );

/* who would run it, if it came to that: whoever holds the thing the others cannot do without */
const strongest = (S) => {
  const w = at3((z) => S.ppl.filter((p) => p.z === z).length / Math.max(1, S.ppl.length));
  w[0] += 0.12 + S.cap / 900 + (S.work && S.work.k === "wall" ? 0.25 : 0);
  w[1] += clamp(S.st[1].m / 60, 0, 0.25);
  w[2] += clamp(S.st[2].f / 500, 0, 0.35);
  return at3((z) => (S.tr[z] < 20 ? 0 : w[z]))
    .map((v, z) => [v, z])
    .sort((a, b) => b[0] - a[0])[0][1];
};

export const openLast = (S) => (S.last0 = { on: {} });

/* it is said, and it cannot be taken back */
export function signOff(S) {
  const on = TERMS.filter((t) => S.last0.on[t.k]).map((t) => t.k),
    in1 = at3((z) => stand(S, z) >= 0),
    n = in1.filter(Boolean).length;
  let end;
  if (n === 3) end = on.length > 3 ? "one" : "three";
  else if (n === 2 || (n === 1 && Math.max(...S.tr) > 45)) end = "rule";
  else end = "empties";
  S.last0.who =
    end === "rule" ? (n === 2 && in1.every((v, z) => v || S.tr[z] < 99) ? strongest(S) : in1.indexOf(true)) : -1;
  S.last0.done = on;
  S.last0.in1 = in1;
  S.last0.end = end;
  S.over = "stood";
  for (let z = 0; z < 3; z++) T(S, z, in1[z] ? 4 : -8);
  say(S, "Everybody got up from the last table.", "");
  return end;
}

export const ENDS = {
  one: [
    "One town",
    () =>
      "They stopped saying which level they were from. It took about a generation, and nobody noticed when it happened.",
  ],
  three: [
    "Three neighbors",
    (S) =>
      `They kept their own doors and their own stores, and ${S.last0.done.length ? `${S.last0.done.length === 1 ? "one thing" : "a few things"} in common` : "an understanding"}. They argue every spring. They always turn up.`,
  ],
  rule: [
    "One level rules",
    (S) =>
      `It was ${THE[S.last0.who]}, in the end. Nobody voted on it. They had what the other two could not do without.`,
  ],
  empties: [
    "It empties",
    () =>
      "Nobody was thrown out. One family went, and then the family next door, and then there was nobody to ask why.",
  ],
};

export const whoSigns = (S) =>
  at3((z) => stand(S, z) >= 0)
    .map((v, z) => (v ? NM[z] : ""))
    .filter(Boolean);
