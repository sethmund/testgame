const bigness = (n) => clampN(0.55 + n / 800, 0.6, 3),
  wayCost = () => [0, 0];
// a long way from the stacks is a long way to carry a beam
const haul8 = (S, at) => {
  let d = 1e9;
  for (const p of S.P) if (/^(yard|store|yd\d|st\d)$/.test(p.k)) d = Math.min(d, Math.hypot(p.x - at.x, p.y - at.y));
  return clampN(1.2 - d / 700, 0.6, 1.12);
};
const crewsOf = (c, z) => 1 + Math.floor(c.w[z] / 80);
const kept9 = (S, z) => {
  const o = S.q.find((o) => o.first && !o.paid && BUILD[o.k].z === z);
  if (!o || S.lost[z]) return null;
  const C = o.C || (o.C = cost(S, o.k));
  return C.t > capT(S, z) || C.i > capI(S, z) ? null : { o, t: C.t, i: C.i };
};
function first9(S, o, on = 1) {
  if (!o || o.paid) return;
  for (const q of S.q) if (BUILD[q.k].z === BUILD[o.k].z) delete q.first;
  if (!on) return;
  o.first = 1;
  S.q.splice(S.q.indexOf(o), 1);
  S.q.unshift(o);
}
/* a major build takes its lumber and iron a little at a time. Short means slow, not stopped. Only what is marked first goes ahead of it */
function major8(S, dt) {
  for (let z = 0; z < 3; z++) {
    const p = S.pj[z],
      [t, i] = pjPay(S),
      kp = kept9(S, z),
      // it never takes the last of it. There is always enough left to put up a house
      T = Math.max(0, S.Tz[z] - Math.max(TUNE.leave[0], kp ? kp.t : 0)),
      I = Math.max(0, S.Iz[z] - Math.max(TUNE.leave[1], kp ? kp.i : 0)),
      took = (T1, I1) => {
        S.Tz[z] -= T1;
        S.Iz[z] -= I1;
        ac(S, z, "t", "Major builds", -T1);
        ac(S, z, "i", "Major builds", -I1);
        book(S, "t", 4, T1);
        book(S, "i", 4, I1);
      };
    if (p.v >= 1) {
      const u = Math.max(1, i * 0.25) * 2 * dt,
        g = Math.min(u, S.Iz[z]),
        f = g / u;
      took(0, g);
      p.r = clampN(p.r + dt * (f * 0.12 - (1 - f) * 0.1), 0, 1);
      if (p.r < 0.6 && S.t - (S.told["rust" + z] ?? -9999) > TICKS * 8) {
        S.told["rust" + z] = S.t;
        tell(
          S,
          `${["The rail", "The pipes", "The gates"][z]} ${z ? "are" : "is"} rusting. Nobody has had the iron to mend ${z ? "them" : "it"}.`,
          "bad",
          z,
        );
      }
      continue;
    }
    if (!p.on || S.lost[z]) continue;
    p.ft ??= p.v;
    p.fi ??= p.v;
    p.gt ??= 1;
    p.gi ??= 1;
    const sh = (g) => (S.q.some((o) => !o.paid && o.wait === g && BUILD[o.k].z === z) ? 0.2 : 1),
      st = sh("lumber"),
      si = sh("iron"),
      wt = p.ft < 1 ? t * 2 * dt : 0,
      wi = p.fi < 1 ? i * 2 * dt : 0,
      gt = Math.min(wt * st, T),
      gi = Math.min(wi * si, I);
    took(gt, gi);
    const all = YEARSP * 2;
    p.ft = Math.min(1, p.ft + gt / (t * all));
    p.fi = Math.min(1, p.fi + gi / (i * all));
    if (wt) p.gt += (gt / wt - p.gt) * 0.08;
    else p.gt = 1;
    if (wi) p.gi += (gi / wi - p.gi) * 0.08;
    else p.gi = 1;
    p.v = Math.min(0.999, 0.4 * p.ft + 0.6 * p.fi);
    p.short = p.gi < 0.75 && p.gi <= p.gt ? "iron" : p.gt < 0.75 ? "lumber" : "";
    p.kp = kp && p.short ? kp.o.k : "";
    p.sh = si < 1 ? "iron" : st < 1 ? "lumber" : "";
    if (p.ft > 0.9995 && p.fi > 0.9995) {
      p.v = 1;
      p.on = 0;
      p.r = 1;
      p.short = p.kp = "";
      trust(S, z, 9);
      S.quiet = 1;
      tell(S, `${PROJ[z].n}. ${PROJ[z].done}`, "good", z);
      S.quiet = 0;
      note(
        S,
        2,
        PROJ[z].n,
        PROJ[z].done,
        z,
        "good",
        "",
        `${PROJ[z].s}. It wants a little iron every year, or it stops.`,
      );
    }
  }
}
// how long is left, at the rate it has been going
const left8 = (S, z) => {
  const p = S.pj[z];
  const g = (f, q) => (f >= 1 ? 0 : ((1 - f) * YEARSP) / Math.max(0.02, p.on ? (q ?? 1) : 1));
  return Math.max(g(p.ft ?? p.v, p.gt), g(p.fi ?? p.v, p.gi));
};
function crews(S, c, ab, dt, spare) {
  // keep standing what already stands
  let met = 0,
    wt = 0;
  for (let z = 0; z < 3; z++) {
    let kt = 0,
      ki = 0;
    for (const k of KINDS)
      if (BUILD[k].z === z) {
        kt += S.B[k] * BUILD[k].t * TUNE.keep;
        ki += S.B[k] * BUILD[k].i * TUNE.keep * TUNE.ik;
      }
    const tt = 0;
    kt *= dt;
    ki *= dt;
    const a = Math.min(1, S.Tz[z] / Math.max(1e-6, kt + tt)),
      b = Math.min(1, S.Iz[z] / Math.max(1e-6, ki));
    S.Tz[z] -= (kt + tt) * a;
    S.Iz[z] -= ki * b;
    book(S, "t", 3, kt * a);
    ac(S, z, "t", "Mending", -kt * a);
    ac(S, z, "t", "Keeping up the schemes", -tt * a);
    ac(S, z, "i", "Mending", -ki * b);
    book(S, "t", 4, tt * a);
    book(S, "i", 3, ki * b);
    const m = Math.min(a, 0.3 + 0.7 * b),
      w = kt + ki * 2 + 1e-6;
    S.mend[z] += (m - S.mend[z]) * 0.06;
    met += m * w;
    wt += w;
  }
  met /= wt;
  S.cond = clampN(S.cond + dt * (0.3 * met * (1 - S.cond) - 0.2 * (1 - met)), 0.05, 1);
  if (S.cond < 0.5 && S.r() < 0.35 * dt) {
    const l = KINDS.filter((k) => S.B[k] > 1 && k !== "grave"),
      k = l[(S.r() * l.length) | 0];
    if (k) {
      dropOne(S, k);
      tell(
        S,
        `${{ cabin: "A cabin", barr: "A barracks", stilt: "A stilt house", w0: "A well", w1: "A well", w2: "A well" }[k] || `A ${BUILD[k].n.toLowerCase()}`} fell in. Nobody has mended anything in years.`,
        "bad",
        BUILD[k].z,
      );
    }
  }
  major8(S, dt);
  for (let z = 0; z < 3; z++) {
    let n = crewsOf(c, z),
      hold = null;
    const kp = kept9(S, z);
    for (const o of S.q) {
      if (BUILD[o.k].z !== z) continue;
      o.rt = 0;
      if (S.lost[z]) {
        o.wait = "lost";
        continue;
      }
      const q = BUILD[o.k];
      if (!o.paid) {
        const C = o.C || (o.C = cost(S, o.k)),
          okT = S.Tz[z] >= C.t,
          okI = S.Iz[z] >= C.i;
        if (kp && kp.o !== o && okT && okI && ((C.t && S.Tz[z] - kp.t < C.t) || (C.i && S.Iz[z] - kp.i < C.i))) {
          o.wait = "first";
          continue;
        }
        if (!okT || !okI) {
          o.wait = !okI ? "iron" : "lumber";
          hold = hold || { t: okT ? 0 : C.t, i: okI ? 0 : C.i };
          continue;
        }
        if (hold && ((hold.t && C.t > hold.t * 0.4) || (hold.i && C.i > Math.max(1, hold.i * 0.4)))) {
          o.wait = "turn";
          continue;
        }
        if (!n) {
          o.wait = "crew";
          continue;
        }
        S.Tz[z] -= C.t;
        S.Iz[z] -= C.i;
        o.paid = 1;
        o.ct = C.t;
        o.ci = C.i;
        o.nr = haul8(S, o.at);
        book(S, "t", 2, C.t);
        book(S, "i", 2, C.i);
        ac(S, z, "t", "Building", -C.t);
        ac(S, z, "i", "Building", -C.i);
      }
      if (!n) {
        o.wait = "crew";
        continue;
      }
      o.wait = "";
      o.rt = (1 / q.y) * (o.nr || 1) * Math.min(1, Math.sqrt(c.w[z] / 11)) * ab[z];
      o.p += dt * o.rt;
      n--;
    }
  }
  for (const o of S.q.filter((x) => x.p >= 1)) {
    S.q.splice(S.q.indexOf(o), 1);
    S.B[o.k]++;
    S.bk[o.k] = (S.bk[o.k] || 0) + 1;
    S.built++;
    S.pv++;
    if (o.k === "farm" || o.k === "camp") {
      const p = patchAt(S, o.at.x, o.at.y);
      if (p && p.s === "o") p.s = "f";
      else S.land.push(patch(o.k === "farm" ? "f" : "t", o.at.x, o.at.y));
    } else S.P.push({ k: o.k, ...o.at, id: ++S.pid });
    if (BUILD[o.k].well) continue;
    const m = {
      barr: "They drew lots for the beds by the stove.",
      cabin: "You can smell bread from the ridge.",
      stilt: "Somebody has already fallen off the ladder.",
      works: "There is another fire down there now.",
      saw: "You can hear it from the Highlands. The Highlands have mentioned this.",
      farm: "It was all stones in the spring.",
      camp: "You can hear them before you can see them.",
      gran: "The cat has moved in already.",
      mine: "They came out white, and pleased with themselves.",
      yard: "Children have been told not to climb on it.",
      yd0: "They have counted it twice already.",
      yd1: "Everybody has an opinion about how it is stacked.",
      st0: "It is locked, and there are three keys.",
      st2: "Somebody has put a chair in front of it.",
      store: "It has the only good lock in the canyon.",
      far: "They came down the hill to it before the roof was on.",
      bath: "It is the only warm room in the city. Nobody will leave it.",
      mkt: "Somebody was cheated by noon.",
      hall: "They argued about where to put the door.",
      cist: "Somebody dropped a boot in it on the first day.",
      hearth: "They have started telling the same four stories.",
      levee: "The river has not said anything yet.",
      smoke: "Everybody down there smells of breakfast.",
    }[o.k];
    if (S.B[o.k] < 3 || S.B[o.k] % 5 === 0)
      tell(
        S,
        `${S.B[o.k] === 1 ? "The first" : `${S.B[o.k]}`} ${S.B[o.k] === 1 ? BUILD[o.k].n.toLowerCase() : { cabin: "rows of cabins", stilt: "yards of stilt houses", barr: "barracks", works: "works", saw: "sawmills", farm: "farms", camp: "timber camps", gran: "granaries", mine: "mines", far: "sanatoriums", bath: "bathhouses", mkt: "markets", hall: "halls", cist: "cisterns", hearth: "long hearths", levee: "river walls", smoke: "smokehouses", yard: "lumber yards", store: "iron stores", yd0: "lumber yards", yd1: "lumber yards", st0: "iron stores", st2: "iron stores" }[o.k]}${S.B[o.k] === 1 ? (/cabin|stilt/.test(o.k) ? " are up" : " is up") : ""}. ${m}`,
        "good",
        BUILD[o.k].z,
      );
  }
}
