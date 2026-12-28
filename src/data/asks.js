// What people on a level would ask you to build, if you asked them. Never more than three things.
import { B } from "./buildings.js";
import { GOALS } from "./goals.js";
import { knows, many } from "./opening.js";
import { wet, year } from "../sim/calendar.js";
import { known } from "../sim/ideas.js";
import { pop } from "../sim/people.js";
import { beds, days, live } from "../sim/stores.js";

export function asks(S, z) {
  const out = [],
    add = (k, why) => {
      if (
        out.length < 3 &&
        knows(S, k) &&
        !out.some((a) => a.k === k) &&
        !S.b.some((q) => q.k === k && q.z === z && q.work > 0)
      )
        out.push({ k, why });
    },
    n = pop(S, z),
    short = n - beds(S, z),
    hands = S.hands[z] || 0,
    ill = S.ppl.filter((p) => p.z === z && p.ill && p.ill.up).length;
  if (short > 0) {
    const why = `${many(short)} sleeping on somebody's floor.`;
    if (z === 1)
      add(short > 8 && known(S, "tall") ? "tall" : known(S, "row") && live(S, "kiln").length ? "row" : "home", why);
    else add("home", why);
  }
  if (z === 1 && !live(S, "works").length) add("works", "Nowhere to mend anything but the ground.");
  if (z === 1 && known(S, "wheel") && !S.b.some((b) => b.k === "wheel")) add("wheel", "All that push, going past.");
  if (z === 1 && S.idle > 3) add("works", `${many(Math.round(S.idle))} of us with no bench to stand at.`);
  if (z === 1 && !live(S, "kiln").length) add("kiln", "No brick without one.");
  if (z === 2 && live(S, "kiln").length && !live(S, "clay").length)
    add("clay", "The Midlands have kilns and nothing to put in them.");
  const Q = GOALS[S.ch];
  if (Q)
    for (const g of Q.g(S))
      if (!g[1] && g[3] && (B[g[3]].z == null ? z === 1 : B[g[3]].z === z))
        add(g[3], `Before it is too late: ${Q.n[0].toLowerCase() + Q.n.slice(1)}.`);
  if (z && !live(S, "pit", z).length) add("pit", "Everyone goes behind the same rock.");
  if (!live(S, "gran", z).length && !live(S, "shed", z).length) add("shed", "Food goes soft on the floor.");
  if (!wet(S) && z && days(S, z, "w") < 9) add(z === 2 ? "well" : "cist", "The barrels are nearly dry.");
  if (z === 2 && hands * 0.65 > live(S, "field").length * 4) add("field", "More hands than ground to work.");
  if (z === 0 && hands > live(S, "mine").length * 7) add("mine", "More hands than room in the mine.");
  if (z === 0 && !wet(S) && S.R < S.cap * 0.25) add("dam", "You can see the bottom.");
  if (ill > 2 && !live(S, "sick", z).length) add("sick", `${many(ill)} in bed, in the same rooms as everyone else.`);
  if (z === 2 && year(S) > 1 && !live(S, "fire").length && S.ppl.length < 45)
    add("fire", "Nobody out there knows we are here.");
  return out;
}
