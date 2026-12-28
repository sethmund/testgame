// What people on a level would ask you to build, if you asked them. Never more than three things.
import { B } from "./buildings.js";
import { GOALS } from "./goals.js";
import { knows, many } from "./opening.js";
import { wet, year } from "../sim/calendar.js";
import { pop } from "../sim/people.js";
import { beds, days, live } from "../sim/stores.js";
import { chose, known } from "../sim/troubles.js";
import { TRADES } from "../sim/work.js";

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
  if (z === 1 && !live(S, "smelt").length) add("smelt", "Nothing but ore, and you cannot dig with ore.");
  if (z === 1 && !live(S, "forge").length) add("forge", "What comes out of the smelter snaps.");
  if (z === 1 && !live(S, "works").length) add("works", "Good iron, and nowhere to make anything out of it.");
  if (z === 1 && known(S, "wheel") && !S.b.some((b) => b.k === "wheel")) add("wheel", "All that push, going past.");
  if (z === 1 && S.idle > 2.5) {
    // whichever step everything is piling up in front of
    const k = S.st[1].o > 12 && S.st[1].c < 5 ? "smelt" : S.st[1].c > 5 && S.st[1].i < 10 ? "forge" : "works";
    if (live(S, k).every((b) => b.at > 5)) add(k, `${many(Math.round(S.idle))} of us with no bench to stand at.`);
  }
  if (z === 1 && !live(S, "kiln").length)
    add("kiln", chose(S, "hearth") ? "Nothing gets hot without one." : "No brick without one.");
  if (z === 2 && !live(S, "clay").length) add("clay", "The Midlands want clay, and it is all down here.");
  const Q = GOALS[S.ch];
  if (Q)
    for (const g of Q.g(S))
      if (!g[1] && g[3] && (B[g[3]].z == null ? z === 1 : B[g[3]].z === z))
        add(g[3], `Before it is too late: ${Q.n[0].toLowerCase() + Q.n.slice(1)}.`);
  if (z && !live(S, "pit", z).length) add("pit", "Everyone goes behind the same rock.");
  if (!live(S, "gran", z).length && !live(S, "shed", z).length) add("shed", "Food goes soft on the floor.");
  if (!wet(S) && z && days(S, z, "w") < 9) add("cist", "The barrels are nearly dry.");
  if (z === 2 && hands * 0.75 > live(S, "field").length * 4) add("field", "More hands than ground to work.");
  if (z === 0 && hands > live(S, "mine").length * 7) add("mine", "More hands than room in the mine.");
  if (known(S, "gran") && !live(S, "gran", z).length) add("gran", "Ours is still on the floor with the rats.");
  if (known(S, "cist") && z && live(S, "cist", z).length < 3) add("cist", "Somewhere to keep our own.");
  if (known(S, "heap") && live(S, "heap").length * 3 < TRADES.reduce((a, k) => a + live(S, k).length, 0))
    add("heap", "It is still going in the river.");
  if (z === 1 && !live(S, "drain").length) add("drain", "You said there would be drains.");
  if (z === 1 && !live(S, "wash").length) add("wash", "You said there would be a washhouse.");
  if (z === 2 && !live(S, "cart").length) add("cart", "The cart is no good in pieces.");
  if (z === 0 && !wet(S) && S.R < S.cap * 0.25) add("dam", "You can see the bottom.");
  if (ill > 2 && !live(S, "sick", z).length) add("sick", `${many(ill)} in bed, in the same rooms as everyone else.`);
  if (z === 2 && year(S) > 1 && !live(S, "fire").length && S.ppl.length < 45)
    add("fire", "Nobody out there knows we are here.");
  return out;
}
