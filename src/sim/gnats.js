// The marsh, what breeds in it, and how far up the valley it comes.
import { half, riv } from "./land.js";
import { grown } from "./people.js";
import { chose } from "./schemes.js";
import { clamp } from "./util.js";

/* the row they have reached. The marsh is always theirs */
export const front = (S) => 73 - 27 * clamp(S.gnat || 0, 0, 1);

/* how thick they are at a spot, 0 to 1 */
export const thick = (S, x, y) => {
  const near = clamp(1.25 - (Math.abs(x - riv(y)) - half(y)) / 11, 0.12, 1);
  return clamp((y - front(S)) / 7, 0, 1) * near;
};

/* how much one person is bitten: where they sleep, and where they spend the day */
function bitten(S, p) {
  const h = S.b.find((b) => b.id === p.home);
  let e = h ? thick(S, h.x, h.y) : p.z === 2 ? 0.3 : 0;
  // workers on the low ground stand in it from first light
  if (p.z === 2 && grown(p)) e = e * 0.5 + (S.lowWork || 0) * clamp((S.gnat || 0) * 1.3, 0, 1) * 0.8;
  // up on legs, most of them go past underneath
  if (h && h.k === "stilt") e *= 0.4;
  if (chose(S, "nets")) e *= 0.45;
  if (p.z === 1) e += Math.max(0, (S.gnat || 0) - 0.85) * 0.5;
  return Math.min(1, e);
}

/* a day of them. They breed in standing water, come up with the rain, and carry whatever they last drank */
export function gnats(S, wet) {
  const to = wet ? 0.3 + 0.8 * Math.min(1, S.pools) : 0.1 + 0.9 * Math.min(1, S.pools);
  S.gnat = (S.gnat || 0) + (to * (chose(S, "ditch") ? 0.35 : 1) - (S.gnat || 0)) * 0.07;
  if (S.rich > S.day) S.gnat += (Math.max(to, 0.75) * (chose(S, "ditch") ? 0.35 : 1) - S.gnat) * 0.03;
  let sick = 0,
    all = 0;
  S.bite = {};
  for (const p of S.ppl) {
    const e = (S.bite[p.id] = bitten(S, p));
    all += e;
    if (p.ill && p.ill.up && p.ill.k === "third") sick += e;
  }
  // the share of them carrying it. Bites on the sick add to it, and gnats do not live long
  const g = S.infGnat || 0;
  S.infGnat = clamp(g + (all > 0.3 ? 0.22 * (sick / all) * (1 - g) : 0) - 0.09 * g, 0, 1);
}
