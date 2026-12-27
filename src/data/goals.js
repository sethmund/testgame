// What each stretch of years asks for.
import { NM } from "./levels.js";
import { pop } from "../sim/people.js";
import { beds, days, live } from "../sim/stores.js";
import { at3 } from "../sim/util.js";

const minD = (S, g, zs = [0, 1, 2]) => Math.min(...zs.map((z) => days(S, z, g)));

export const GOALS = [
  {
    n: "Before it stops raining",
    ci: 0,
    why: "The rain stops in a few weeks and does not come back for a while. What is in the reservoir, the barrels and the stores is what there is.",
    g: (S) => [
      ["The reservoir at 75 or more", S.R >= 75, `${S.R | 0} now`],
      [
        "15 days of food on every level",
        minD(S, "f") >= 15,
        at3((z) => Math.min(99, days(S, z, "f") | 0)).join(", ") + " days",
      ],
      [
        "A bed for everyone",
        at3((z) => beds(S, z) >= pop(S, z)).every(Boolean),
        at3((z) => (pop(S, z) > beds(S, z) ? `${NM[z]} short ${pop(S, z) - beds(S, z)}` : ""))
          .filter(Boolean)
          .join(", ") || "Everyone has one",
        "home",
      ],
    ],
  },
  {
    n: "The first real flood",
    ci: 4,
    why: "The river came up to the third step last year. The old marks on the rock are over your head.",
    g: (S) => [
      [
        "Brick houses in the Midlands",
        !!(live(S, "row").length || live(S, "tall").length),
        "They are running out of ground for cabins",
        "row",
      ],
      [
        "A raised granary in the Midlands",
        !!live(S, "gran", 1).length,
        "They have nowhere to keep a season of food",
        "gran",
      ],
      [
        "Somewhere to go",
        !!live(S, "hall").length || live(S, "stilt").length > 1,
        "A high hall, or two stilt houses",
        "hall",
      ],
    ],
  },
  {
    n: "A town that smells",
    ci: 9,
    why: "Every dry season leaves more behind than the last one. The rain does not make it go away. It makes it go somewhere.",
    g: (S) => [
      [
        "You can cross the Midlands without holding your nose",
        S.muck[1] < 0.35,
        S.muck[1] > 0.6 ? "You can smell it from the bridge" : S.muck[1] > 0.35 ? "Not yet" : "You can",
      ],
      [
        "Drains, or a night cart",
        !!(live(S, "drain").length || live(S, "cart").length),
        "Down the river, or onto the fields",
        "drain",
      ],
      ["A sick house", !!live(S, "sick").length, "On any level", "sick"],
    ],
  },
  {
    n: "Longer than last time",
    ci: 14,
    why: "The dry is a week longer every year or so. Nobody can say why. Nobody can say it is not.",
    g: (S) => [
      ["A reservoir that holds 210", S.cap >= 210, `${S.cap} now`, "dam"],
      ["Three cisterns", live(S, "cist").length >= 3, `${live(S, "cist").length} of 3`, "cist"],
      [
        "Every level at the table",
        !S.away.some(Boolean) && Math.min(...S.tr) > 35,
        "And none of them close to leaving",
      ],
    ],
  },
  {
    n: "The year the rain is late",
    ci: 20,
    why: "The old marks show it. Once in a long while the rain does not come when it should. There are no marks for how long.",
    g: (S) => [
      ["190 in the reservoir", S.R >= 190, `${S.R | 0} now`],
      [
        "35 days of food on every level",
        minD(S, "f") >= 35,
        at3((z) => Math.min(99, days(S, z, "f") | 0)).join(", ") + " days",
      ],
      ["Nobody living in the filth", Math.max(...S.muck) < 0.4, "Clean streets on every level"],
    ],
  },
];
