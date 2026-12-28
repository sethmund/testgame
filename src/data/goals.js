// What each stretch of years asks for.
import { NM } from "./levels.js";
import { pop } from "../sim/people.js";
import { beds, days, live } from "../sim/stores.js";
import { openT } from "../sim/troubles.js";
import { at3 } from "../sim/util.js";

const minD = (S, g, zs = [0, 1, 2]) => Math.min(...zs.map((z) => days(S, z, g)));

export const GOALS = [
  {
    n: "Before it stops raining",
    ci: 0,
    why: "The rain stops in a few weeks and does not come back for a while. What is in the reservoir, the barrels and the stores is what there is.",
    g: (S) => [
      ["The reservoir at 45 or more", S.R >= 45, `${S.R | 0} now`],
      [
        "12 days of food on every level",
        minD(S, "f") >= 12,
        at3((z) => Math.min(99, days(S, z, "f") | 0)).join(", ") + " days",
      ],
      [
        "A bed for everyone",
        at3((z) => beds(S, z) >= pop(S, z)).every(Boolean),
        at3((z) => (pop(S, z) > beds(S, z) ? `${NM[z]} short ${pop(S, z) - beds(S, z)}` : ""))
          .filter(Boolean)
          .join(", ") || "Everyone has one",
      ],
    ],
  },
  {
    n: "The first real flood",
    ci: 6,
    why: "There are old marks scratched on the rock where the river has been. The top one is over your head.",
    g: (S) => [
      [
        "A bed for everyone in the Midlands",
        beds(S, 1) >= pop(S, 1),
        pop(S, 1) > beds(S, 1) ? `${pop(S, 1) - beds(S, 1)} short` : "Everyone has one",
        "home",
      ],
      ["40 days of food in the Lowlands", days(S, 2, "f") >= 40, `${Math.min(99, days(S, 2, "f") | 0)} now`],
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
    ci: 11,
    why: "Every dry season leaves more behind than the last one. The rain does not make it go away. It makes it go somewhere.",
    g: (S) => [
      [
        "You can cross the Midlands without holding your nose",
        S.muck[1] < 0.35,
        S.muck[1] > 0.6 ? "You can smell it from the bridge" : S.muck[1] > 0.35 ? "Not yet" : "You can",
      ],
      [
        "The streets settled, one way or another",
        !!S.ideas.who.streets,
        "Decide what is done about them, and see it built",
      ],
      ["Something done about whatever is going round", !!S.ideas.who.sick, "Any way you like"],
    ],
  },
  {
    n: "Longer than last time",
    ci: 15,
    why: "The dry is a week longer every year or so. Nobody can say why. Nobody can say it is not.",
    g: (S) => [
      [
        "Room for the water",
        S.cap >= 180 || live(S, "cist").length > 4,
        `A reservoir that holds 180, or five cisterns. Now ${S.cap}, and ${live(S, "cist").length}`,
      ],
      ["No more than three troubles waiting", openT(S).length < 4, `${openT(S).length} now`],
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
      [
        "Water for a long dry",
        S.R >= 170 || minD(S, "w", [1, 2]) >= 45,
        `170 in the reservoir, or 45 days in the barrels. Now ${S.R | 0}, and ${Math.min(99, minD(S, "w", [1, 2]) | 0)} days`,
      ],
      [
        "35 days of food on every level",
        minD(S, "f") >= 35,
        at3((z) => Math.min(99, days(S, z, "f") | 0)).join(", ") + " days",
      ],
      ["Nobody living in the filth", Math.max(...S.muck) < 0.4, "Clean streets on every level"],
    ],
  },
];
