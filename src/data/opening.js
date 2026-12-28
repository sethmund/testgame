// The first year, a piece at a time. Nothing is explained. Somebody needs something, and that is when you get it.
import { now, wet } from "../sim/calendar.js";
import { pop } from "../sim/people.js";
import { come } from "../sim/road.js";
import { known } from "../sim/schemes.js";
import { beds } from "../sim/stores.js";

export const many = (n) =>
  [
    "No",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
  ][n] || String(n);

/* the walk down the canyon before anything starts: who lives where, and what you are for */
export const WALK = [
  [0, "Highlands", "They have the water and the ore. They have not come down those steps in years."],
  [1, "Midlands", "They make and mend everything. They live on what the other two send them."],
  [2, "Lowlands", "They grow the food and cut the timber. They drink what the others leave in the river."],
  [1, "And you", "Nobody goes between them any more. They have asked you to."],
];

/* when: is it time. z: who speaks. opens: what appears on screen. builds: what they now know to ask for. go: the button, and what it goes straight to building */
const BEATS = [
  {
    id: "roof",
    when: (S) => S.day > 0.4,
    z: 1,
    say: (S) => `${many(pop(S, 1))} of us and ${many(beds(S, 1)).toLowerCase()} beds, and it is raining in.`,
    opens: ["build"],
    builds: ["home"],
    go: ["build", 1, "Find them room", "home"],
  },
  {
    id: "store",
    when: (S) => S.day > 8,
    z: 2,
    say: () => "Last year's grain is in a heap under a blanket. The blanket is wet.",
    builds: ["shed"],
    go: ["build", 2, "Put a roof over it", "shed"],
  },
  {
    id: "mine",
    when: (S) => S.day > 14,
    z: 0,
    say: () => "There is iron in this hill. I keep tripping on it. No use to us as it is. It is a rock.",
    builds: ["mine"],
    go: ["build", 0, "Let them dig", "mine"],
  },
  {
    id: "smelt",
    when: (S) => S.day > 20,
    z: 1,
    say: () => "They send us rocks. You can get iron out of a rock, if you get it hot enough and swear at it.",
    builds: ["smelt"],
    go: ["build", 1, "Find room for a smelter", "smelt"],
  },
  {
    id: "forge",
    when: (S) => S.day > 27,
    z: 1,
    say: () => "This would snap if you looked at it. It wants beating first. Give me an anvil and a roof.",
    builds: ["forge"],
    go: ["build", 1, "Find room for a forge", "forge"],
  },
  {
    id: "works",
    when: (S) => S.day > 34,
    z: 1,
    say: () => "Good iron. Now somebody has to make it into something. All three levels are down to their last spade.",
    builds: ["works"],
    go: ["build", 1, "And room for a workshop", "works"],
  },
  {
    id: "pit",
    when: (S) => S.day > 41,
    z: 1,
    say: () => "Everyone goes behind the same rock. It is getting hard to find somewhere to stand.",
    opens: ["work"],
    builds: ["pit"],
    go: ["build", 1, "Give them somewhere", "pit"],
  },
  {
    // they say it themselves: see thinking in sim/schemes.js
    id: "idea",
    when: (S) => S.day > 46,
    opens: ["ideas"],
    builds: ["field"],
  },
  {
    id: "wall",
    when: (S) => S.day > 52,
    z: 0,
    say: (S) =>
      `It stops raining in ${Math.max(1, Math.ceil(now(S).left))} days. What is behind the wall by then is all there is.`,
    opens: ["levels", "people"],
    go: ["lv0", 0, "See what they have"],
  },
  {
    id: "gate",
    when: (S) => !wet(S) && (S.waiting || now(S).d > 8),
    z: 2,
    run: (S) => {
      if (!S.waiting) come(S, 3, false);
    },
    say: () => "There are people at the gate. They walked until they saw something green.",
    opens: ["road"],
    go: ["gate", 2, "Go and look"],
  },
];

export const isOpen = (S, what) => !S.open || S.ci > 1 || !!S.open[what];

export const knows = (S, k) =>
  known(S, k) &&
  (!S.open ||
    S.ci > 0 ||
    !!(S.know && S.know.includes(k)) ||
    !["home", "shed", "mine", "pit", "smelt", "forge", "works", "field", "clay"].includes(k));

/* the first tables are small. Whatever is not on them carries on the way it always has */
export const onTable = (S, a, b) => !S.open || (S.ci === 1 ? a === 0 && b === 2 : S.ci === 2 ? a === 0 : true);

export const inPlay = (S, k, g) => {
  if (!S.open || S.ci > 3) return true;
  if (S.ci === 1) return k === "hl_w" || k === "lh_f";
  return "fwitmoyr".includes(g) || (S.ci === 3 && g === "c");
};

export function beat(S) {
  if (!S.open || S.ci > 1 || S.over) return false;
  const b = BEATS.find((b) => !S.heard.includes(b.id) && b.when(S));
  if (!b) return false;
  S.heard.push(b.id);
  if (b.run) b.run(S);
  for (const o of b.opens || []) S.open[o] = 1;
  S.know = [...(S.know || []), ...(b.builds || [])];
  if (b.say) S.voice = { z: b.z, text: b.say(S), go: b.go, t: S.day };
  return true;
}
