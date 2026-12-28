// The nine schemes. Every level has its own crew, and a crew does one thing at a time.
import { NM, THE } from "../data/levels.js";
import { isOpen } from "../data/opening.js";
import { SCHEMES, WAYS } from "../data/schemes.js";
import { spend } from "./book.js";
import { rise60 } from "./building.js";
import { CAL, year } from "./calendar.js";
import { die, grown, mudOn, pop, ppl } from "./people.js";
import { days, live } from "./stores.js";
import { T, say } from "./trust.js";
import { clamp, pick, rnd } from "./util.js";

/* what everybody already knew how to build, and what turns up once there is time for it */
const OLD = ["home", "shed", "field", "pit", "mine", "smelt", "forge", "works", "gate", "clay"];

export const chose = (S, k) => S.sch.way[WAYS[k].id] === k;

/* a level that is on the wrong end of something can get it stopped at the table, for as long as the deal lasts */
const HALTS = { pipe: ["ml_c"], night: ["ml_c"], fresh: ["lh_c", "lm_c"], watch: ["hm_c", "hl_c"] };
export const going = (S, k) => chose(S, k) && !(HALTS[k] || []).some((t) => S.terms[t] && !S.fail[t]);

/* is o doing something that z has to live with, on these terms */
export const harmed = (S, z, o, t) =>
  Object.values(S.sch.way).some(
    (k) => WAYS[k].z === o && (WAYS[k].harms || []).includes(z) && !(HALTS[k] || []).some((q) => t[q]),
  );

export const known = (S, k) =>
  OLD.includes(k) ||
  ((k === "gran" || k === "cist") && S.ci > 0) ||
  (k === "heap" && (S.slag > 0.3 || S.b.some((b) => b.k === "heap"))) ||
  ((k === "terr" || k === "fire") && S.ci > 1) ||
  Object.values(S.sch.way).some((w) => (WAYS[w].gives || []).includes(k));

/* what a level has brought up and nobody has done anything about, oldest first */
export const openT = (S) =>
  Object.keys(S.sch.open)
    .filter((id) => !S.sch.way[id] && !S.sch.on.some((o) => o && WAYS[o.k].id === id))
    .sort((a, b) => S.sch.open[a] - S.sch.open[b]);

/* changing over to the slow way later costs half as much again */
export const priceOf = (S, k) => {
  const w = WAYS[k],
    x = S.sch.way[w.id] ? 1.5 : 1;
  return { t: Math.round((w.t || 0) * x), i: Math.round((w.i || 0) * x), y: Math.round((w.y || 0) * x) };
};

const NAME = { t: "timber", i: "iron", y: "clay" };

export const cantDo = (S, k) => {
  const w = WAYS[k],
    s = S.st[w.z],
    c = priceOf(S, k),
    o = S.sch.on[w.z];
  if (S.sch.way[w.id] === k) return "It is done";
  if (S.sch.way[w.id] && w.quick) return "They are past that";
  if (o) return `Their crew is busy: ${WAYS[o.k].n.toLowerCase()}`;
  if (S.away[w.z]) return `The ${NM[w.z]} are not talking to you`;
  for (const g of ["t", "i", "y"]) if (s[g] < c[g]) return `Takes ${c[g]} ${NAME[g]}. The ${NM[w.z]} have ${s[g] | 0}`;
  return "";
};

export function settle(S, k) {
  const w = WAYS[k];
  if (!w || cantDo(S, k) || (S.sch.open[w.id] == null && !S.sch.way[w.id])) return false;
  const c = priceOf(S, k);
  for (const g of ["t", "i", "y"]) {
    S.st[w.z][g] -= c[g];
    spend(S, w.z, g, c[g]);
  }
  S.sch.on[w.z] = { k, left: w.d, all: w.d };
  if (S.sch.pitch === w.id) S.sch.pitch = null;
  // they mind the moment it is decided, not the day it is finished
  if (w.tr) w.tr.forEach((v, z) => v && T(S, z, v));
  return true;
}

/* does it matter which season it lands in: what will have changed by the time it is done */
export const readyBy = (S, d) => {
  let c = S.ci,
    end = S.day + d;
  while (CAL[c].s + CAL[c].n < end) c++;
  return c === S.ci
    ? ""
    : CAL[c].wet
      ? CAL[S.ci].wet
        ? "After the dry"
        : "After the rain starts"
      : CAL[S.ci].wet
        ? "After the rain stops"
        : "Next dry";
};

export function thinking(S) {
  const I = S.sch;
  for (let z = 0; z < 3; z++) {
    const o = I.on[z];
    if (!o) continue;
    o.left -= clamp(0.62 + S.tr[z] * 0.007, 0.65, 1.2) * (S.hz[z] > 0.2 || S.th[z] > 0.2 ? 0.5 : 1);
    if (o.left > 0) continue;
    const w = WAYS[o.k];
    I.on[z] = null;
    I.way[w.id] = o.k;
    I.when[w.id] = year(S);
    I.fresh.push(o.k);
    T(S, z, 4);
    if (w.id === "dam") rise60(S);
    say(S, `${w.n}: it is done.`, "good", z);
  }
  if (!isOpen(S, "ideas") || I.pitch || S.hard || mudOn(S) || S.day < I.next) return;
  const id = Object.keys(SCHEMES).find(
    (id) => I.open[id] == null && (SCHEMES[id].z === 1 || isOpen(S, "levels")) && SCHEMES[id].when(S),
  );
  if (!id) return;
  I.open[id] = S.day;
  I.pitch = id;
  I.next = S.day + 18;
}

/* the steps shut by themselves when too many are in bed */
export function guard(S) {
  for (const n of [0, 1]) {
    const m = Math.max(
        ...[n, n + 1].map((z) => S.ppl.filter((p) => p.z === z && p.ill && p.ill.up).length / Math.max(8, pop(S, z))),
      ),
      // nobody keeps a gate shut on an empty stomach
      short = [n, n + 1].some((z) => days(S, z, "f") < 7),
      on = going(S, "watch");
    if (on && !S.shutR[n] && m > 0.17 && !short && !(S.letBe > S.day)) {
      S.shutR[n] = 2;
      say(S, `Too many in bed. The steps between ${THE[n]} and ${THE[n + 1]} are shut.`, "bad");
    } else if (S.shutR[n] === 2 && (!on || m < 0.08 || short)) S.shutR[n] = 0;
  }
}

/* the roof of a mine that was opened with fire */
export function cavein(S) {
  const l = live(S, "mine").filter((b) => (b.at || 0) > 1);
  if (!chose(S, "fset") || !l.length || rnd(S) > 1 / 125) return;
  const b = pick(S, l),
    who = ppl(S, 0).filter((p) => grown(p) && p.age < 56 && !(p.ill && p.ill.up) && !p.held);
  say(S, "The roof came down in the mine. They dug until morning.", "bad", 0);
  for (let n = 1 + (rnd(S) < 0.25 ? 1 : 0); n > 0 && who.length; n--)
    die(S, who.splice((rnd(S) * who.length) | 0, 1)[0], null, "mine");
  b.work = b.all = 9;
}

/* everyone has heard the introduction. The thing itself does not go anywhere */
export const later = (S) => (S.sch.pitch = null);
