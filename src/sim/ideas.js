// Trying things. Each level can work on one idea at a time.
import { IDEAS } from "../data/ideas.js";
import { NM } from "../data/levels.js";
import { year } from "./calendar.js";
import { grown, ppl } from "./people.js";
import { T, belief, say } from "./trust.js";
import { clamp } from "./util.js";

/* what everybody already knew how to build */
const OLD = ["home", "shed", "field", "pit", "mine"];

export const knowsIdea = (S, id) => S.ideas.done.includes(id);

export const known = (S, k) => OLD.includes(k) || S.ideas.done.some((id) => (IDEAS[id].gives || []).includes(k));

/* what this level has seen enough to wonder about */
export const wondering = (S, z) =>
  Object.keys(IDEAS).filter((id) => {
    const d = IDEAS[id];
    return (
      d.z === z &&
      !knowsIdea(S, id) &&
      !(S.ideas.on[z] && S.ideas.on[z].id === id) &&
      (d.after || []).every((a) => knowsIdea(S, a)) &&
      (!d.when || d.when(S))
    );
  });

/* people who half believe it already get there sooner */
export const ideaDays = (S, id) => {
  const d = IDEAS[id];
  return Math.round(d.d * (d.bel != null && belief(S, d.z) === d.bel ? 0.6 : 1));
};

export const cantTry = (S, id) => {
  const d = IDEAS[id],
    s = S.st[d.z];
  return S.ideas.on[d.z]
    ? "They are busy with something else"
    : s.t < (d.t || 0)
      ? `Takes ${d.t} timber, and they have ${s.t | 0}`
      : s.i < (d.i || 0)
        ? `Takes ${d.i} iron, and they have ${s.i | 0}`
        : "";
};

export function tryIdea(S, id) {
  if (cantTry(S, id)) return false;
  const d = IDEAS[id],
    n = ideaDays(S, id);
  S.st[d.z].t -= d.t || 0;
  S.st[d.z].i -= d.i || 0;
  S.ideas.on[d.z] = { id, left: n, all: n };
  return true;
}

export function thinking(S) {
  for (let z = 0; z < 3; z++) {
    const o = S.ideas.on[z];
    if (!o) {
      S.ideas.idle[z]++;
      continue;
    }
    S.ideas.idle[z] = 0;
    o.left -=
      clamp(0.55 + S.tr[z] * 0.008, 0.6, 1.2) * (S.hz[z] > 0.2 || S.th[z] > 0.2 ? 0.4 : 1) * (1 + 0.25 * S.ahead);
    if (o.left > 0) continue;
    const d = IDEAS[o.id];
    S.ideas.on[z] = null;
    S.ideas.done.push(o.id);
    if (d.m) for (const k in d.m) S.m[k] *= d.m[k];
    T(S, z, 2);
    const p = ppl(S, z).filter(grown)[0];
    S.ideas.who[o.id] = { n: p ? p.n : "Somebody", y: year(S) };
    say(S, `${NM[z]}: ${d.n.toLowerCase()}. It works.`, "good");
  }
}
