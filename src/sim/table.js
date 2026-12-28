// The bargaining table: what each level wants, what it hurts to give, deals and customs.
import { CUST, FL, PAIR, cst, up } from "../data/deals.js";
import { G, THE } from "../data/levels.js";
import { alarms } from "./alarm.js";
import { now, wet, year } from "./calendar.js";
import { pop } from "./people.js";
import { chose, harmed } from "./schemes.js";
import { TRICKLE, beds, days, live, needF, needW, step } from "./stores.js";
import { T, reg, say } from "./trust.js";
import { at3, cap } from "./util.js";

/* how badly a level wants a thing, and how much it hurts to give one up. The Highlands guess from a long way off */
export function want(S, z, g, k) {
  const w = wet(S),
    d = days(S, z, g);
  if (g === "f") return z === 2 ? 0.3 : d < 10 ? 3 : d < 22 ? 2.4 : d < 45 ? 1.6 : 0.8;
  // in the rain it is only a promise, but it is worth something to have it said
  if (g === "w") return w ? 1.3 : d < 8 ? 3.2 : d < 20 ? 2.6 : 1.9;
  if (g === "o") return S.st[1].o < 5 ? 2.2 : S.st[1].o < 16 ? 1.5 : 0.6;
  if (g === "i") return S.st[z].i < 2 ? 1.6 : S.st[z].i < 9 ? 1 : 0.35;
  if (g === "t") return z === 2 ? 0 : S.st[z].t < 10 ? 1.8 : S.st[z].t < 28 ? 1.2 : 0.5;
  if (g === "m") return S.tool[z] < 0.6 || S.st[z].m < 0.5 ? 2.2 : S.st[z].m < 3 ? 1.5 : S.st[z].m < 9 ? 1 : 0.4;
  if (g === "k") return w ? 1.2 + Math.min(1.6, (S.lastFlood || 0) * 1.6) : 0;
  if (g === "r") return w && S.floods ? 1.2 + Math.min(1.8, (S.lastFlood || 0) * 1.8) + (year(S) > 5 ? 0.6 : 0) : 0;
  if (g === "y") return S.st[z].y < 4 ? 1.5 : S.st[z].y < 12 ? 0.9 : 0.3;
  if (g === "c")
    return k === "ml_c"
      ? 0.9 + S.foul[2] * 2.2 + (chose(S, "pipe") || chose(S, "night") ? 0.6 : 0)
      : k === "lh_c" || k === "lm_c"
        ? 0.6 + S.soil * 1.6
        : 0.9;
  if (g === "h") return beds(S, 1) < pop(S, 1) ? 2.2 : 0.3;
  return 0;
}

export function hurt(S, z, g) {
  const d = days(S, z, g);
  if (g === "f") return d < 14 ? 2.6 : d < 30 ? 1.5 : d < 60 ? 0.8 : 0.45;
  if (g === "w") {
    if (wet(S)) return 0.55 * (2.2 - S.aware / 60);
    const n = now(S),
      left = S.R / (Math.max(0.3, needW(S, 0) + 0.15) * Math.max(6, n.left)),
      far = 2.35 - S.aware / 48;
    return (S.R / S.cap < 0.3 ? 1.9 : left < 2.5 ? 1.35 : 0.8) * far;
  }
  if (g === "o") return (S.st[0].o < 4 ? 1.3 : S.st[0].o < 14 ? 0.7 : 0.35) * (1.5 - S.aware / 100);
  if (g === "i") return S.st[1].i < 3 ? 1.5 : S.st[1].i < 9 ? 0.8 : 0.35;
  if (g === "t") return S.st[2].t < 14 ? 1.5 : S.st[2].t < 40 ? 0.8 : 0.25;
  if (g === "m") return S.st[1].m < 2 ? 1.4 : S.st[1].m < 8 ? 0.7 : 0.35;
  if (g === "k") return 0.9 * (1.7 - S.aware / 90);
  if (g === "r") return 1.9 * (1.7 - S.aware / 80);
  if (g === "y") return S.st[2].y < 4 ? 1.2 : S.st[2].y < 14 ? 0.6 : 0.3;
  if (g === "c") return z === 1 ? 0.9 + S.muck[1] * 1.3 + (chose(S, "night") ? 0.5 : 0) : 1.1;
  if (g === "h") return beds(S, 2) - pop(S, 2) > 3 ? 0.5 : 1.8;
  return 1;
}

export const legal = (S, k) => {
  const f = FL[k];
  return (
    !(f[4] === "d" && wet(S)) &&
    !(f[4] === "w" && !wet(S)) &&
    !(f[2] === "r" && !S.floods) &&
    !((k === "lh_c" || k === "lm_c") && !chose(S, "fresh")) &&
    !((k === "hl_c" || k === "hm_c") && !chose(S, "watch")) &&
    !(k === "ml_c" && S.custom.dump)
  );
};

/* one side's view of a bargain: how good it looks, what they would like more of, what sticks in their throat */
export function view(S, z, o, t) {
  let v = S.reg[z][o] * 0.22 + (S.tr[z] - 50) / 55,
    get = 0,
    give = 0,
    best = null,
    worst = null;
  for (const k in FL) {
    const [a, b, g] = FL[k];
    if (!((a === z && b === o) || (a === o && b === z)) || !legal(S, k)) continue;
    const u = t[k] || 0;
    if (b === z) {
      const w = want(S, z, g);
      get += up[u] * w;
      // nobody shakes hands on going thirsty
      if (g === "w" && !u && w && !wet(S) && S.R > S.cap * 0.25 && days(S, z, "w") < now(S).left) v -= 2.6;
      if (w > 0.7 && u < (FL[k][5] || 3) && (!best || w * (up[u + 1] - up[u] || 1) > best[0]))
        best = [w * (up[u + 1] - up[u] || 1), k];
    } else {
      const h = S.custom[k] ? 0 : hurt(S, z, g);
      give += cst[u] * h;
      if (u && (!worst || cst[u] * h > worst[0])) worst = [cst[u] * h, k];
    }
  }
  v += get - give;
  // they are living with something the other side is doing. They would like it stopped, or they would like something for it
  if (harmed(S, z, o, t)) v -= 0.4;
  return {
    v,
    ok: v >= -0.05 && !(give > 0 && get === 0 && v < 0.6),
    get,
    give,
    best: best && best[1],
    worst: worst && worst[1],
  };
}

export const pairs = (S) => PAIR.filter(([a, b]) => !S.away[a] && !S.away[b] && pop(S, a) && pop(S, b));

/* customs go on running even for a level that has walked away. That is what they are for */
export function plead(S, z) {
  if (!S.away[z] || !pop(S, z) || S.pled === S.ci) return false;
  S.pled = S.ci;
  for (let i = 0; i < 3; i++)
    if (i !== z) {
      T(S, i, -5);
      reg(S, i, z, -0.4);
    }
  S.tr[z] = Math.max(S.tr[z] + 8, 31);
  S.away[z] = 0;
  const w = wet(S),
    t = {
      ...S.last[w ? "w" : "d"],
      ...Object.fromEntries(Object.entries(S.custom).filter(([k]) => FL[k])),
    },
    sit =
      S.sit ||
      (S.sit = {
        t: S.day,
        terms: {},
        done: {},
      });
  for (const k in FL)
    if ((FL[k][0] === z || FL[k][1] === z) && legal(S, k) && !S.away[FL[k][0]] && !S.away[FL[k][1]])
      sit.terms[k] = t[k] || 0;
  for (const [a, b] of PAIR) if (a !== z && b !== z) sit.done[pk(a, b)] = 1;
  say(
    S,
    `You went to ${THE[z]} yourself and sat on their floor until somebody spoke. They will come to the table.`,
    "good",
  );
  return true;
}

export function openSit(S) {
  const w = wet(S);
  S.away = at3((z) => (!pop(S, z) || S.tr[z] < (S.away[z] ? 31 : 25) ? 1 : 0));
  const out = S.away.filter(Boolean).length;
  for (let z = 0; z < 3; z++)
    if (S.away[z])
      say(S, pop(S, z) ? `${cap(THE[z])} did not come to the table.` : `Nobody is left in ${THE[z]}.`, "bad");
  if (out > 1) {
    S.over = "table";
    return;
  }
  const t = {
    ...S.last[w ? "w" : "d"],
  };
  for (const k in FL) if (!legal(S, k) || S.away[FL[k][0]] || S.away[FL[k][1]]) delete t[k];
  for (const k in S.custom) if (FL[k] && legal(S, k)) t[k] = Math.max(t[k] || 0, S.custom[k]);
  S.terms = {};
  for (const k in S.custom) if (FL[k] && legal(S, k)) S.terms[k] = S.custom[k];
  // what was promised while it was raining is on the table now it is not
  if (!w) for (const k of ["hm_w", "hl_w"]) if (S.vow && S.vow[k] && legal(S, k)) t[k] = Math.max(t[k] || 0, S.vow[k]);
  S.sit = {
    t: S.day,
    terms: t,
    done: {},
  };
}

export const pk = (a, b) => `${a}${b}`;

export const both = (S, a, b, t) => [view(S, a, b, t), view(S, b, a, t)];

export function shake(S, a, b) {
  if (!S.sit) return false;
  const t = S.sit.terms,
    [x, y] = both(S, a, b, t);
  if (!x.ok || !y.ok) return false;
  for (const k in FL)
    if (pk(...FL[k].slice(0, 2).sort()) === pk(a, b)) {
      if (S.custom[k] && !t[k]) ((S.custom[k] = 0), delete S.custom[k], (S.kept[k] = 0));
      if (t[k] && legal(S, k)) S.terms[k] = t[k];
      else delete S.terms[k];
    }
  S.sit.done[pk(a, b)] = 1;
  // saying it is one thing
  if (!a && !wet(S) && S.vow) {
    const k = b === 1 ? "hm_w" : "hl_w";
    if ((S.vow[k] || 0) > (S.terms[k] || 0)) {
      T(S, b, -4);
      reg(S, b, 0, -1.4);
      say(S, `${cap(THE[b])} were promised more water than that, and they have not forgotten.`, "bad", b);
    }
    delete S.vow[k];
  }
  const n = Object.keys(S.terms).filter((k) => FL[k].slice(0, 2).sort().join("") === pk(a, b)).length;
  if (n) {
    reg(S, a, b, 0.25);
    reg(S, b, a, 0.25);
  }
  if (pairs(S).every(([a, b]) => S.sit.done[pk(a, b)])) rise(S);
  return true;
}

export function skip(S, a, b) {
  if (!S.sit) return;
  S.sit.done[pk(a, b)] = 2;
  if (pairs(S).every(([a, b]) => S.sit.done[pk(a, b)])) rise(S);
}

/* nobody sat down over this one. Last time's terms run on */
export function carryOn(S, a, b) {
  if (!S.sit) return;
  for (const k in FL)
    if (pk(...FL[k].slice(0, 2).sort()) === pk(a, b) && S.sit.terms[k] && legal(S, k)) S.terms[k] = S.sit.terms[k];
  S.sit.done[pk(a, b)] = 1;
  if (pairs(S).every(([a, b]) => S.sit.done[pk(a, b)])) rise(S);
}

/* days until a level runs out of something, if these are the terms. Null if they will not */
export function dry(S, z, g, t) {
  const n = now(S),
    wt = n.wet;
  if (g === "w" && (wt || !z)) return null;
  let inn = 0;
  for (const k in FL) {
    const [a, b, q] = FL[k];
    if (q !== g || !t[k]) continue;
    if (b === z) inn += step(S, k, t[k]);
    else if (a === z) inn -= step(S, k, t[k]);
  }
  if (g === "f") {
    if (z === 2) inn += S.rate ? S.rate.grew : 0.9;
    if (z === 0) inn += live(S, "terr").length * (wt ? 0.09 : 0.05);
  } else inn += needW(S, z) * TRICKLE;
  const need = (g === "f" ? needF(S, z) : needW(S, z)) - inn;
  if (need <= 0.01) return null;
  const d = S.st[z][g] / need;
  return d < n.left ? Math.floor(d) : null;
}

/* once a season, call them all back to a deal that is not working */
export function recall(S) {
  if (S.sit || S.recalled === S.ci) return false;
  S.recalled = S.ci;
  // nobody minds being called back because somebody is about to starve. They mind it for less
  const bad = alarms(S).some((q) => q.hot > 1 && /^(food|water)/.test(q.id));
  for (let z = 0; z < 3; z++) T(S, z, bad ? 0.5 : -2);
  const t = {
    ...S.terms,
  };
  S.sit = {
    t: S.day,
    terms: t,
    done: {},
    again: 1,
  };
  return true;
}

export function goOn(S) {
  S.free = 1;
  S.over = null;
  S.last0 = null;
  S.wasLast = 1;
  openSit(S);
}

/* the table rises: whatever was not agreed does not happen */
export function rise(S) {
  if (!S.sit) return;
  const w = wet(S) ? "w" : "d";
  for (const [a, b] of pairs(S))
    if (S.sit.done[pk(a, b)] !== 1) {
      reg(S, a, b, -0.6);
      reg(S, b, a, -0.6);
    }
  S.last[w] = {
    ...S.terms,
  };
  if (wet(S)) S.vow = { hm_w: S.terms.hm_w || 0, hl_w: S.terms.hl_w || 0 };
  S.sit = null;
  S.fail = {};
  S.lastCard = S.day;
}

export function endSeason(S) {
  const w = wet(S) ? "w" : "d",
    m0 = S.m0 || {
      dead: 0,
      born: 0,
      came: 0,
      tr: [58, 56, 54],
    };
  S.rep = {
    wet: wet(S),
    y: year(S),
    dead: S.dead.slice(m0.dead).filter((d) => d.k !== "age").length,
    born: S.born - m0.born,
    came: S.came - m0.came,
    was: m0.tr,
    tr: [...S.tr],
    muck: [...S.muck],
    flood: S.lastFlood || 0,
    newc: [],
  };
  S.m0 = {
    dead: S.dead.length,
    born: S.born,
    came: S.came,
    tr: [...S.tr],
  };
  for (const k in FL) {
    const f = FL[k];
    if (f[4] && f[4] !== w) continue;
    if (S.terms[k] && !S.fail[k]) {
      S.kept[k] = (S.kept[k] || 0) + (f[4] ? 1 : 0.5);
      reg(S, f[1], f[0], 0.45);
      reg(S, f[0], f[1], 0.15);
      if (S.kept[k] >= 3 && !S.custom[k]) {
        S.custom[k] = S.terms[k];
        T(S, f[1], 5);
        reg(S, f[1], f[0], 1);
        S.hist.push({
          d: S.day | 0,
          y: year(S),
          k,
        });
        S.rep.newc.push(k);
        say(S, CUST[k] || `${f[3]}: custom now. Nobody remembers it was a deal.`, "good");
      }
    } else if (S.kept[k]) S.kept[k] = Math.max(0, S.kept[k] - 1);
  }
  if (w === "w" && !S.terms.ml_c && !S.custom.ml_c && !S.custom.dump && S.muck[1] > 0.1) {
    S.nohold = (S.nohold || 0) + 1;
    if (S.nohold >= 4) {
      S.custom.dump = 1;
      S.hist.push({
        d: S.day | 0,
        y: year(S),
        k: "dump",
      });
      say(S, "The river takes the Midlands' waste. It is custom now, and nobody will hear otherwise.", "bad");
    }
  } else if (S.terms.ml_c) S.nohold = 0;
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) S.reg[a][b] *= 0.97;
  S.aware = Math.max(5, S.aware * 0.84);
}

export function broke(S, k) {
  S.short = S.short || {};
  S.short[k] = (S.short[k] || 0) + 1;
  if (S.short[k] === 3 && !S.fail[k]) {
    S.fail[k] = 1;
    const [a, b] = FL[k];
    reg(S, b, a, -1.3);
    T(S, b, -3);
    S.short[k] = 0;
    if (FL[k][2] === "w" && S.R > 6) {
      if (S.shutAt !== S.ci) {
        S.shutAt = S.ci;
        say(S, `The Highlands have shut the sluice. There is still ${S.R | 0} behind it.`, "bad");
      }
    } else if (FL[k][2] === "m") say(S, `The Midlands have no tools to send ${THE[b]}.`, "bad", b);
    else say(S, `${cap(THE[a])} have stopped sending ${G[FL[k][2]]} to ${THE[b]}. There is none to send.`, "bad");
  }
}
