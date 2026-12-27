// The first year, a piece at a time. Nothing is explained. Somebody needs something, and that is when you get it.
import { now, wet } from "../sim/calendar.js";
import { pop } from "../sim/people.js";
import { come } from "../sim/road.js";
import { beds, live } from "../sim/stores.js";

const many = (n) =>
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

/* when: is it time. z: who speaks. opens: what appears on screen. builds: what they now know to ask for. go: the button */
const BEATS = [
  {
    id: "roof",
    when: (S) => S.day > 0.4,
    z: 1,
    say: (S) => `${many(pop(S, 1))} of us and ${many(beds(S, 1)).toLowerCase()} beds, and it is raining in.`,
    opens: ["build"],
    builds: ["home", "row"],
    go: ["build", 1, "Find them room"],
  },
  {
    id: "store",
    when: (S) => S.day > 12 || (S.day > 5 && beds(S, 1) >= pop(S, 1)),
    z: 1,
    say: () => "Food comes up the ramp and goes soft before we can eat it. We have nowhere dry to put it.",
    builds: ["gran"],
    go: ["build", 1, "Build them somewhere"],
  },
  {
    id: "pit",
    when: (S) => live(S, "pit", 1).some((b) => b.fill > 0.92) || S.day > 27,
    z: 1,
    say: () => "The pit is full. I am only saying so. Nobody has ever said whose job it is.",
    opens: ["work"],
    builds: ["pit"],
    go: ["work", 1, "Decide whose job it is"],
  },
  {
    id: "wall",
    when: (S) => S.day > 31,
    z: 0,
    say: (S) =>
      `It stops raining in ${Math.max(1, Math.ceil(now(S).left))} days. What is behind the wall by then is all there is.`,
    opens: ["levels", "people"],
    builds: ["mine", "terr", "hall", "saw", "clay", "kiln", "field", "well", "forge"],
    go: ["goal", 0, "What is left to do"],
  },
  {
    id: "gate",
    when: (S) => !wet(S) && (S.waiting || now(S).d > 9),
    z: 2,
    run: (S) => {
      if (!S.waiting) come(S, 3, false);
    },
    say: () => "There are people at the gate. They followed the road until they saw something green.",
    opens: ["road"],
    builds: ["fire"],
    go: ["gate", 2, "Go and look"],
  },
];

export const isOpen = (S, what) => !S.open || S.ci > 1 || !!S.open[what];

export const knows = (S, k) => !S.open || S.ci > 0 || !!(S.know && S.know.includes(k));

/* the first tables are small. Whatever is not on them carries on the way it always has */
export const onTable = (S, a, b) => !S.open || (S.ci === 1 ? a === 0 && b === 2 : S.ci === 2 ? a === 0 : true);

export const inPlay = (S, k, g) => {
  if (!S.open || S.ci > 3) return true;
  if (S.ci === 1) return k === "hl_w" || k === "lh_f";
  return "fwitm".includes(g) || (S.ci === 3 && g === "c");
};

export function beat(S) {
  if (!S.open || S.ci > 1 || S.over) return false;
  const b = BEATS.find((b) => !S.heard.includes(b.id) && b.when(S));
  if (!b) return false;
  S.heard.push(b.id);
  if (b.run) b.run(S);
  for (const o of b.opens || []) S.open[o] = 1;
  S.know = [...(S.know || []), ...(b.builds || [])];
  S.voice = { z: b.z, text: b.say(S), go: b.go, t: S.day };
  return true;
}
