// Putting a hard thing to the three levels: who, the arguments, the promises, and what comes of it.
import { HARD } from "../data/hard.js";
import { THE } from "../data/levels.js";
import { SK } from "../data/sicknesses.js";
import { spend } from "./book.js";
import { raze, room } from "./building.js";
import { now, wet, year } from "./calendar.js";
import { drown } from "./flood.js";
import { heal } from "./illness.js";
import { lie, riv } from "./land.js";
import { die, pop, settleHomes, soul } from "./people.js";
import { T, reg, say } from "./trust.js";
import { at3, cap, clamp, rnd } from "./util.js";

const HOMEY = ["home", "row", "tall", "stilt", "shack"];

/* the sickness this one is about, if it is about a sickness */
export const about = (S, k) => S.sk.find((d) => d.k === k);

/* when somebody has to say something. Never two at once */
export function reckon(S) {
  if (S.hard) return;
  if (S.work == null && year(S) === 6 && S.ci === 10 && now(S).d > 5) {
    S.hard = { k: "work", t: S.day, pick: null, args: [], pro: {}, hush: 0 };
    return;
  }
  for (const d of S.sk) {
    if (!SK[d.k].hard || d.cured || d.state !== "out" || (d.next || 0) > S.day) continue;
    // people have to have watched it for a while. The blood needs somebody who got better
    if ((d.took < 2 && d.had < 11) || (/moth|ember/.test(d.k) && !lived(S, d).length)) continue;
    S.hard = { k: d.k, t: S.day, pick: null, args: [], pro: {}, hush: 0 };
    return;
  }
}

const lived = (S, d) => S.ppl.filter((p) => (d.lived || []).includes(p.id) && !p.held);

/* people a level will not own up to. It takes a good deal of mistrust */
const hides = (S, z) => S.tr[z] < 38;

const kidsOf = (S, p) => S.ppl.filter((q) => q.age < 12 && (q.ma === p.id || q.pa === p.id));

/* who or what could be put to the table */
export function choices(S, H = S.hard) {
  const h = HARD[H.k],
    d = about(S, H.k);
  if (h.who === "person") {
    const l = lived(S, d),
      out = l.filter((p) => !hides(S, p.z)),
      // somebody will sometimes say it before anybody asks. Only where people think it would mean something
      brave = l.filter((p) => S.tr[p.z] > 63 && p.age > 17 && (p.id * 7) % 3 === 0);
    return [...new Set([...brave, ...out.sort((a, b) => b.age - a.age)])].slice(0, 4).map((p) => ({
      id: p.id,
      z: p.z,
      p,
      offer: brave.includes(p),
    }));
  }
  if (h.who === "level")
    return [0, 1, 2]
      .map((z) => ({
        id: z,
        z,
        ill: S.ppl.filter((p) => p.z === z && p.ill && p.ill.k === H.k && p.ill.up).length,
        took: S.dead.filter((q) => q.k === H.k && q.z === z).length,
        homes: S.b.filter((b) => b.z === z && HOMEY.includes(b.k)).length,
      }))
      .filter((c) => c.homes && c.ill + c.took);
  if (h.who === "plan") return Object.keys(h.plans).map((id) => ({ id, ...h.plans[id] }));
  return [];
}

/* everything the arguments might mention, taken from what really happened */
export function facts0(S, H = S.hard) {
  const h = HARD[H.k],
    d = about(S, H.k),
    dz = at3((z) => S.dead.filter((q) => q.k === H.k && q.z === z).length),
    c = choices(S, H).find((c) => c.id === H.pick) || {},
    p = c.p,
    l = d ? lived(S, d) : [],
    going = d ? leavers(S, d) : [],
    gone = at3((z) => going.filter((q) => q.z === z).length),
    worst = dz.indexOf(Math.max(...dz));
  return {
    ...c,
    h: h.who === "plan" && c.id ? { ...h, ...h.plans[c.id] } : h,
    z: c.z ?? -1,
    worst,
    buried: Math.max(1, dz[worst]),
    took: dz[worst],
    lived: l.length,
    he: p && p.sex === "f" ? "She" : "He",
    him: p && p.sex === "f" ? "her" : "him",
    his: p && p.sex === "f" ? "hers" : "his",
    word: p ? (p.age < 18 ? (p.sex === "f" ? "girl" : "boy") : p.sex === "f" ? "woman" : "man") : "",
    kids: p ? kidsOf(S, p).length : 0,
    paid: S.paid ?? -1,
    live: c.z != null ? pop(S, c.z) : 0,
    gone,
    goers: going.length,
    children: going.filter((q) => q.age < 12).length,
    most: gone.indexOf(Math.max(...gone)),
    least: gone.indexOf(Math.min(...gone)),
    food: Math.round((S.st[0].f + S.st[1].f + S.st[2].f) * 0.9),
    hungry: S.hz.some((v) => v > 0.1),
    water: S.R | 0,
    wet: wet(S),
    drowned: S.lost.drowned,
    burst: S.burst || 0,
    sheltered: S.sheltered || 0,
  };
}

const zOf = (C, a) =>
  typeof a.z === "number"
    ? a.z
    : a.z === "own"
      ? C.z
      : a.z === "away"
        ? ([0, 1, 2].find((z) => z !== C.z && z !== C.worst) ?? 0)
        : C[a.z];

/* up to three on each side, the ones that are truest first */
export function pleaded(S, H = S.hard) {
  const C = facts0(S, H),
    all = (C.h.args || [])
      .map((a, i) => ({ ...a, i, z: zOf(C, a), special: !!a.w }))
      .filter((a) => (!a.w || a.w(C)) && a.z >= 0 && pop(S, a.z)),
    side = (s) =>
      all
        .filter((a) => a.s === s)
        .sort((a, b) => b.special - a.special)
        .slice(0, 3)
        .map((a) => ({ i: a.i, s, z: a.z, q: a.q(C), e: a.e(C) }));
  return [side(1), side(-1)];
}

/* where each level stands: above nothing is for it */
export function swayed(S, H = S.hard) {
  const C = facts0(S, H),
    d = about(S, H.k),
    b = typeof C.h.base === "function" ? C.h.base(C) : C.h.base,
    [f, a] = pleaded(S, H);
  return at3((z) => {
    let v = b[z] + (S.tr[z] - 50) / 13;
    if (d) {
      const sick = S.ppl.filter((p) => p.z === z && p.ill && p.ill.k === H.k).length,
        took = S.dead.filter((q) => q.k === H.k && q.z === z).length;
      v += Math.min(3, took * 0.6) + Math.min(2, sick * 0.4);
    } else v += Math.min(2, (S.lost.homes || 0) * 0.15) * (z === 2 ? 1 : 0.4);
    for (const x of [...f, ...a]) if (H.args.includes(x.i)) v += x.e[z];
    for (const p of C.h.pro || []) {
      const o = H.pro[p.k] || 0;
      if (o) v += p.e(C)[o][z];
    }
    return clamp(Math.round(v), -10, 10);
  });
}

/* a tap on an argument: two at most, and the oldest gives way */
export function standBy(S, i) {
  const l = S.hard.args;
  if (l.includes(i)) l.splice(l.indexOf(i), 1);
  else {
    l.push(i);
    if (l.length > 2) l.shift();
  }
}

export const agreed = (S, H = S.hard) => {
  const l = swayed(S, H);
  // a level that is not talking does not get a say, and does not get counted either
  return l.filter((v, z) => v > 0 && pop(S, z) && !S.away[z]).length > 1;
};

/* what is owed, and how long for */
const owe = (S) => (S.owed = S.owed || { water: 0, food: null, fed: [], back: null });
const PROMISED = {
  fed: (S, C, o) => owe(S).fed.push({ by: o === 1 ? [C.z] : [0, 1, 2], v: 0.09 }),
  water: (S) => (owe(S).water = S.day + 420),
  share: (S) => (owe(S).food = { till: S.day + 150, v: 0.16 }),
  build: (S, C) => {
    let n = 0;
    for (const z of [0, 1, 2]) if (z !== C.z && C.z >= 0) n += move(S, z, C.z, "t", 14);
    return n > 14;
  },
  tools: (S) => move(S, 1, 2, "m", 10) > 6,
  pack: (S, C, o) => {
    for (const z of [0, 1, 2]) {
      S.st[z].f = Math.max(0, S.st[z].f - 5 * o);
      S.st[z].m = Math.max(0, S.st[z].m - o);
    }
  },
  back: (S) => (owe(S).back = { t: S.day + 100, n: 0 }),
  even: (S) => {
    const all = S.st.reduce((a, s) => a + s.f, 0),
      P = Math.max(1, S.ppl.length);
    for (let z = 0; z < 3; z++) S.st[z].f = (all * pop(S, z)) / P;
  },
  seed: (S) => (S.st[2].f += 6),
  course: (S) => move(S, 1, 0, "t", 10) + move(S, 2, 0, "t", 14) > 12,
  last: (S) => {
    const all = S.st[1].w + S.st[2].w;
    S.st[1].w = S.st[2].w = all / 2;
  },
};
function move(S, a, b, g, n) {
  const v = Math.min(n, Math.max(0, S.st[a][g] - 1));
  S.st[a][g] -= v;
  S.st[b][g] += v;
  return v;
}

/* the children go too, if there is nobody else */
function leavers(S, d) {
  const l = S.ppl.filter((p) => (d.lived || []).includes(p.id) || (p.carry && SK[d.k].carry));
  return [...new Set([...l, ...l.flatMap((p) => kidsOf(S, p))])];
}

/* what doing it does, the moment it is done */
const DOES = {
  moth: (S, C) => die(S, C.p, null, "given"),
  thorn: (S, C) => {
    for (const b of [...S.b])
      if (b.z === C.z && HOMEY.includes(b.k)) {
        if (b.k === "shack") S.b.splice(S.b.indexOf(b), 1);
        else {
          b.wreck = { home: 6, row: 5, tall: 14, stilt: 12 }[b.k];
          b.work = b.all = 6;
        }
      }
    for (const p of S.ppl) if (p.z === C.z) p.home = 0;
    settleHomes(S);
  },
  lodger: (S) => {
    for (let z = 0; z < 3; z++) S.st[z].f *= 0.1;
  },
  ember: (S, C, d) => {
    const l = leavers(S, d);
    S.sentOff = (S.sentOff || 0) + l.length;
    for (const p of l) {
      S.ppl.splice(S.ppl.indexOf(p), 1);
      const s = S.ppl.find((q) => q.id === p.sp);
      if (s) s.sp = 0;
    }
    if (S.owed && S.owed.back && !S.owed.back.n) S.owed.back.n = Math.round(l.length * 0.7);
    settleHomes(S);
  },
  glass: (S) => {
    const v = S.R;
    S.R = 0;
    S.foul = [S.foul[0], S.foul[1] * 0.2, 0];
    if (v > 40) drown(S, 0.2, 0);
  },
  kneel: (S) => {
    S.salted = 1;
    S.pools = 0;
  },
};

/* do it. Forced is without two of them */
export function decide(S, forced) {
  const H = S.hard;
  if (!H) return false;
  const h = HARD[H.k];
  if (h.who && H.pick == null) return false;
  const ok = agreed(S);
  if (!ok && !forced) return false;
  const C = facts0(S),
    l = swayed(S),
    d = about(S, H.k);
  const kept = [];
  for (const p of C.h.pro || []) {
    const o = H.pro[p.k] || 0;
    if (!o) continue;
    const good = PROMISED[p.k] ? PROMISED[p.k](S, C, o) : 1;
    kept.push(p.k);
    (S.prom = S.prom || []).push({
      k: p.k,
      n: p.n,
      z: C.z >= 0 ? C.z : p.k === "share" || p.k === "water" || p.k === "tools" ? 2 : -1,
      y: year(S),
      bad: good === false ? 1 : 0,
    });
  }
  for (const i of H.args) {
    const a = [...pleaded(S)[0], ...pleaded(S)[1]].find((a) => a.i === i);
    if (a) T(S, a.z, 1.5);
  }
  l.forEach((v, z) => {
    if (v > 0) T(S, z, 3);
    else if (ok) T(S, z, -5);
    else {
      T(S, z, -15);
      sulk(S, z);
    }
  });
  if (C.z >= 0) S.paid = C.z;
  if (S.prom) for (const p of S.prom) if (p.k === "next" && p.y < year(S) && p.z === C.z && p.z >= 0) p.bad = 1;
  (S.hard0 = S.hard0 || []).push({ k: H.k, id: H.pick, y: year(S), act: C.h.act(C), forced: !ok, l, kept });
  if (H.k === "work") startWork(S, H.pick);
  else {
    DOES[H.k](S, C, d);
    d.cured = S.day;
    d.state = "over";
    for (const p of [...S.ppl]) if (p.ill && p.ill.k === H.k) heal(S, p, d);
    say(S, C.h.did(C), "good");
  }
  S.hard = null;
  S.after = { k: H.k, text: H.k === "work" ? "" : C.h.did(C), forced: !ok, l };
  return true;
}

/* a level that was overruled stops sending things, unless it is custom by now */
function sulk(S, z) {
  let n = 0;
  for (const k in S.terms) {
    const from = { h: 0, m: 1, l: 2 }[k[0]];
    if (from === z && !S.custom[k]) {
      delete S.terms[k];
      n++;
    }
  }
  for (let o = 0; o < 3; o++) if (o !== z) reg(S, z, o, -0.8);
  if (n) say(S, `${cap(THE[z])} have stopped sending anything to anybody.`, "bad", z);
}

/* not now. It can be asked again, once more have died */
export function wait0(S, slow) {
  const H = S.hard;
  if (!H) return;
  const l = HARD[H.k].who && H.pick == null ? [0, 0, 0] : swayed(S);
  l.forEach((v, z) => T(S, z, v > 0 ? -2.5 : v < 0 ? 1.5 : 0));
  if (H.k === "work") {
    S.work = { k: null, p: 0 };
    (S.hard0 = S.hard0 || []).push({ k: "work", y: year(S), act: "Nothing was done about the mark", l });
  } else {
    about(S, H.k).next = S.day + 24;
    if (slow) {
      S.slowed = S.day + 40;
      say(S, "Everybody stays in, as much as anybody can. Half the work gets done.", "");
    }
  }
  S.hard = null;
}

/* ------- the great work ------- */

export const TAKES = {
  wall: { t: 105, y: 52, i: 14, m: 8 },
  cut: { t: 45, y: 10, i: 22, m: 26 },
  town: { t: 135, y: 10, i: 10, m: 8 },
};
const LONG = 175;

function startWork(S, k) {
  S.work = { k, p: 0, on: 1, got: { t: 0, y: 0, i: 0, m: 0 }, y: year(S) };
  if (k === "cut") {
    // it has to go through something
    const l = S.b
      .filter((b) => b.z === 1 && b.x > riv(b.y) && b.k !== "wheel" && b.k !== "gate")
      .sort((a, b) => b.x - riv(b.y) - (a.x - riv(a.y)))
      .slice(0, Math.max(3, Math.round(S.b.filter((b) => b.z === 1).length * 0.25)));
    for (const b of l) raze(S, b.id);
  }
}

/* a day of it. Everything all three can spare, and as long as it takes */
export function labor(S) {
  const W = S.work;
  if (!W || !W.k || !W.on) return;
  const need = TAKES[W.k];
  let part = 0,
    all = 0;
  for (const g in need) {
    const day = need[g] / LONG,
      l = [0, 1, 2].sort((a, b) => S.st[b][g] - S.st[a][g]);
    let left = Math.min(day * 1.8, need[g] - W.got[g]);
    for (const z of l) {
      const v = Math.min(left, Math.max(0, S.st[z][g] - (g === "t" ? 6 : 1.5)));
      S.st[z][g] -= v;
      spend(S, z, g, v);
      W.got[g] += v;
      left -= v;
      if (left <= 0) break;
    }
    part += W.got[g] / need[g];
    all++;
  }
  const was = W.p;
  W.h = (W.h || 0) + clamp((S.hands[0] + S.hands[1] + S.hands[2]) / 26, 0.4, 1.4);
  W.p = Math.min(1, Math.min(part / all, W.h / (LONG * 0.92)));
  if (W.k === "town") uphill(S);
  if (W.p >= 1) {
    W.on = 0;
    for (let z = 0; z < 3; z++) T(S, z, 6);
    say(
      S,
      {
        wall: "The high wall is finished.",
        cut: "They let the water into the cut.",
        town: "The last of the Lowlands have moved up the hill.",
      }[W.k],
      "good",
    );
  } else if (was < 0.5 && W.p >= 0.5)
    say(S, `${{ wall: "The wall", cut: "The cut", town: "The new town" }[W.k]} is half done.`, "good");
}

/* one house at a time, as far as they have got */
function uphill(S) {
  const l = S.b.filter((b) => b.z === 2 && ["home", "stilt", "shed", "gran"].includes(b.k)),
    n = Math.floor(l.length * S.work.p + 0.01),
    done = l.filter((b) => b.hill).length;
  if (done >= n || (S.day | 0) % 3) return;
  const b = l.filter((b) => !b.hill).sort((a, b) => lie(a.x, a.y) - lie(b.x, b.y))[0];
  if (!b) return;
  if (lie(b.x, b.y) < 0.72) {
    const at = room(S, b.k, 2)
      .filter(([x, y]) => lie(x, y) > 0.78 && y < 72)
      .sort((p, q) => Math.hypot(p[0] - b.x, p[1] - b.y) - Math.hypot(q[0] - b.x, q[1] - b.y))[0];
    if (at) [b.x, b.y] = at;
  }
  b.hill = 1;
}

/* ------- what was promised ------- */

export function owing(S) {
  const O = S.owed;
  // the day itself. Nobody lights a fire
  const day = (S.prom || []).find((p) => p.k === "day");
  if (day && S.day > (S.fast || 0) + 90) {
    S.fast = S.day;
    S.holiday = Math.max(S.holiday || 0, S.day + 2);
    say(S, "Nobody worked today. They sat where they could see the graves.", "quiet");
  }
  if (!O) return;
  const broke0 = (k) => {
    const p = (S.prom || []).find((p) => p.k === k && !p.bad);
    if (!p) return;
    p.bad = 1;
    if (p.z >= 0) T(S, p.z, -7);
    say(S, `They were promised something, and it has stopped coming: ${p.n.toLowerCase()}.`, "bad", p.z);
  };
  for (const f of O.fed) {
    let ok = 1;
    for (const z of f.by) {
      const v = f.v / f.by.length;
      if (S.st[z].f < v) ok = 0;
      S.st[z].f = Math.max(0, S.st[z].f - v);
      spend(S, z, "f", v);
    }
    f.miss = ok ? 0 : (f.miss || 0) + 1;
    if (f.miss === 8) broke0("fed");
  }
  if (O.food && O.food.till > S.day)
    for (const z of [0, 1]) {
      if (S.st[z].f < 2) {
        O.food.miss = (O.food.miss || 0) + 1;
        if (O.food.miss === 16) broke0("share");
        continue;
      }
      S.st[z].f -= O.food.v;
      S.st[2].f += O.food.v;
    }
  if (O.back && S.day > O.back.t && O.back.n) {
    const n = O.back.n;
    for (let i = 0; i < n; i++) soul(S, i % 3, 16 + ((rnd(S) * 26) | 0), {});
    O.back.n = 0;
    settleHomes(S);
    say(S, `${n} of the ones who were sent away have come home. They do not say much about it.`, "good");
  }
}

export const busyWork = (S) => (S.work && S.work.on ? 0.88 : 1);
