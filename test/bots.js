import { CAN as C } from "../src/sim/index.js";
const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1),
  med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
function place(S, k, z) {
  const d = C.B[k];
  if (k === "dam") return C.build(S, k, 28, 18);
  if (z === 1 || d.z === 1) {
    let l = C.room(S, k, 1);
    // no ground left: a cabin comes down for something that sleeps more
    if (!l.length && (k === "row" || k === "tall")) {
      const h = S.b.find((b) => b.k === "home" && b.z === 1);
      if (h) C.raze(S, h.id);
      l = C.room(S, k, 1);
    }
    return l.length && C.build(S, k, ...l[(Math.random() * l.length) | 0]);
  }
  if (d.z != null) z = d.z;
  let best = null,
    bs = 1e9;
  for (let i = 0; i < 300; i++) {
    const y = [7, 20, 40][z] + Math.random() * [24, 24, 34][z],
      x = C.riv(y) + (Math.random() - 0.5) * (z === 2 ? 40 : 34);
    if (C.zone(x, y) !== z || C.bad(S, k, x, y)) continue;
    const s = Math.random() + (k === "field" && Math.random() < 0.6 && !C.silt(x, y) ? 1 : 0);
    if (s < bs) {
      bs = s;
      best = [x, y];
    }
    if (i > 120 && best) break;
  }
  return best && C.build(S, k, ...best);
}
const kd = (a, b) =>
  Object.keys(C.FL).filter((k) => {
    const f = C.FL[k];
    return (f[0] === a && f[1] === b) || (f[0] === b && f[1] === a);
  });
function sit(S, st) {
  if (st === "careful" || st === "advised") for (let z = 0; z < 3; z++) if (S.away[z]) C.plead(S, z);
  for (const [a, b] of C.pairs(S)) {
    if (!S.sit) break;
    const t = S.sit.terms,
      ks = kd(a, b).filter((k) => C.legal(S, k));
    if (st === "idle") continue;
    if (st === "newbie") {
      for (const z of [a, b])
        for (const g of ["f", "w"])
          if (C.dry(S, z, g, t) != null && Math.random() < 0.7) {
            const k = ks.find((k) => C.FL[k][1] === z && C.FL[k][2] === g);
            if (k) t[k] = Math.min(3, (t[k] || 0) + 1);
          }
      if (!C.shake(S, a, b)) {
        for (let n = 0; n < 14; n++) {
          const [x, y] = C.both(S, a, b, t);
          if (x.ok && y.ok) break;
          const v = !x.ok ? x : y,
            z = !x.ok ? a : b;
          if (v.best && Math.random() < 0.65) t[v.best] = Math.min(C.FL[v.best][5] || 3, (t[v.best] || 0) + 1);
          else if (v.worst) t[v.worst] = Math.max(0, (t[v.worst] || 0) - 1);
        }
        C.shake(S, a, b);
      }
      continue;
    }
    // takes whatever the table suggests
    if (st === "advised") {
      const w = C.suits(S, a, b);
      if (w) Object.assign(t, w);
      C.shake(S, a, b);
      continue;
    }
    if (st === "random") {
      for (let i = 0; i < 12; i++) {
        for (const k of ks) t[k] = (Math.random() * ((C.FL[k][5] || 3) + 1)) | 0;
        if (C.shake(S, a, b)) break;
      }
      continue;
    }
    if (st === "greedy") {
      for (const k of ks) t[k] = 0;
      for (const k of ks)
        for (let u = 1; u <= (C.FL[k][5] || 3); u++) {
          const o = t[k];
          t[k] = u;
          const [x, y] = C.both(S, a, b, t);
          if (!x.ok || !y.ok) t[k] = o;
        }
      C.shake(S, a, b);
      continue;
    }
    // careful: score what each level really needs, search acceptable terms
    const bud =
      (S.R - C.held(S)) /
      (([1, 2].reduce((a, z) => a + C.needW(S, z), 0) + C.needW(S, 0) + 0.2) * Math.max(8, C.now(S).left));
    const val = () => {
      let v = 0;
      for (const k of ks) {
        const u = t[k] || 0,
          f = C.FL[k],
          g = f[2],
          w = C.wet(S);
        if (!u) {
          if (g === "w") v -= f[1] === 2 ? 5 : 6;
          if (g === "f") v -= C.days(S, f[1], "f") < 30 ? 6 : 2;
          if (g === "i") v -= S.st[f[1]].i < 3 ? 2.5 : 0.5;
          if (g === "t") v -= S.st[f[1]].t < 14 ? 2.5 : 0.5;
          if (g === "c") v -= 2.2;
          if (g === "m") v -= S.tool[f[1]] < 0.6 ? 4 : 2;
          if (g === "r") v -= C.year(S) > 5 ? 3.5 : 2;
          if (g === "k") v -= S.lastFlood > 0.6 ? 1.2 : 0;
          if (g === "y") v -= f[1] === 1 ? (S.st[1].y < 8 ? 1.6 : 0) : S.st[0].y < 12 && !C.chose(S, "earth") ? 0.8 : 0;
          if (g === "h") v -= C.pop(S, 1) > C.beds(S, 1) ? 1.5 : 0;
        } else {
          const nd =
            g === "w"
              ? bud > 0.95
                ? 2
                : 1
              : g === "f"
                ? C.days(S, f[1], "f") < 25
                  ? 3
                  : 2
                : g === "o"
                  ? S.st[1].o < 12 ? 3 : 2
                : g === "i" || g === "m"
                  ? S.st[f[1]][g] < 4 ? 2 : 1
                  : g === "t"
                    ? S.st[f[1]].t < 26 && f[1] === 1
                      ? 3
                      : S.st[f[1]].t < 20 ? 2 : 1
                    : 1;
          v -= Math.abs(u - nd) * 0.8 + (g === "k" && !(S.lastFlood > 0.6) ? 1.5 : 0);
        }
      }
      return v;
    };
    let bst = null,
      bv = -1e9;
    for (let r = 0; r < 260; r++) {
      for (const k of ks) t[k] = (Math.random() * ((C.FL[k][5] || 3) + 1)) | 0;
      const [x, y] = C.both(S, a, b, t);
      if (!x.ok || !y.ok) continue;
      const v = val();
      if (v > bv) {
        bv = v;
        bst = { ...t };
      }
    }
    if (bst) {
      Object.assign(t, bst);
      C.shake(S, a, b);
    }
  }
  if (S.sit) C.rise(S);
}
function play(seed, st) {
  // "careful0", "careful1", "careful2" play carefully but settle the night work one way for good
  const fixed = /^careful(\d)$/.exec(st);
  if (fixed) st = "careful";
  const S = C.start(seed),
    smart = st === "careful" || st === "advised";
  let stat = { hun: [0, 0, 0], th: [0, 0, 0], n: 0, forks: 0, absent: 0, flood: [] },
    tl = [];
  let ci = -1,
    lf = 0;
  while (!S.over) {
    if (S.sit) sit(S, st);
    if (S.over) break;
    if (S.sit) C.rise(S);
    C.tick(S, 1);
    if (play.look) play.look(S);
    const d = S.day | 0;
    stat.n++;
    for (let z = 0; z < 3; z++) {
      stat.hun[z] += S.hz[z] > 0.15;
      stat.th[z] += S.th[z] > 0.15;
    }
    if (S.ci !== ci) {
      ci = S.ci;
      stat.absent += S.away.filter(Boolean).length;
      tl.push(
        [
          C.wet(S) ? "W" : "D",
          S.ppl.length,
          S.R | 0,
          S.tr.map((v) => v | 0).join("/"),
          [0, 1, 2].map((z) => C.days(S, z, "f") | 0).join("/"),
          S.aware | 0,
          S.dead.length,
        ].join(" "),
      );
    }
    if (st === "idle") continue;
    S.after = null;
    S.sch.fresh = [];
    if (S.sch.pitch) C.later(S);
    if (S.hard && d > S.hard.t + (smart ? 1 : 3)) {
      const H = S.hard,
        h = C.HARD[H.k];
      if (process.env.HARD === "0") C.wait0(S);
      else {
        let best = null;
        const picks = h.who ? C.choices(S).map((c) => c.id) : [null];
        if (process.env.WORK && H.k === "work") picks.splice(0, 9, ...(process.env.WORK === "none" ? [] : [process.env.WORK]));
        for (const pick of picks) {
          H.pick = pick;
          for (let n = 0; n < (smart ? 60 : 4); n++) {
            H.args = [];
            const [f, a] = C.pleaded(S),
              l = smart ? f : [...f, ...a];
            for (let i = 0; i < 2 && l.length; i++) H.args.push(l.splice((Math.random() * l.length) | 0, 1)[0].i);
            H.pro = {};
            const C0 = C.facts0(S);
            for (const p of C0.h.pro || []) if (Math.random() < 0.5) H.pro[p.k] = 1 + ((Math.random() * (p.o ? p.o.length - 1 : 1)) | 0);
            const v = C.swayed(S),
              sc = v.reduce((a, b) => a + Math.max(-6, Math.min(5, b)), 0) + (C.agreed(S) ? 20 : 0) - Object.keys(H.pro).length;
            if (!best || sc > best.sc) best = { sc, pick, args: [...H.args], pro: { ...H.pro }, ok: C.agreed(S) };
          }
        }
        if (best) Object.assign(H, { pick: best.pick, args: best.args, pro: best.pro });
        stat.hard = stat.hard || [];
        stat.hard.push([H.k, best ? best.ok : "none", best && best.pick]);
        if (!best || !C.decide(S, 0)) {
          if (best && (smart ? S.sk.some((x) => x.k === H.k && x.took > 5) : Math.random() < 0.3)) C.decide(S, 1);
          else C.wait0(S, smart);
        }
      }
    }
    if (S.last0) {
      // tries every set of terms and takes the one the most of them would put a name to
      let best = null;
      for (let m = 0; m < 64; m++) {
        S.last0.on = Object.fromEntries(C.TERMS.map((t, i) => [t.k, (m >> i) & 1]));
        const n = [0, 1, 2].filter((z) => C.stand(S, z) >= 0).length,
          sc = n * 10 + C.TERMS.filter((t) => S.last0.on[t.k]).length + (st === "newbie" ? Math.random() * 30 : 0);
        if (!best || sc > best[0]) best = [sc, { ...S.last0.on }];
      }
      S.last0.on = best[1];
      stat.end = C.signOff(S);
      break;
    }
    if (C.coming(S) && C.wet(S)) {
      const e = C.depthOf(S, C.coming(S));
      if (smart) {
        if (e > 0.12) C.ready(S, "cut");
        if (e > 0.35) C.ready(S, "lift");
        if (e > 0.4 && !S.terms.hl_r) C.shelter(S, C.doorway(S).g ? 0 : 1);
      } else if (st === "newbie") {
        if (Math.random() < 0.2) C.ready(S, "cut");
        if (Math.random() < 0.15) C.shelter(S, Math.random() < 0.5);
      }
    }
    if (d % 12 === 0) for (const x of S.sk) if (!C.SK[x.k].hard && x.had > (smart ? 3 : 9)) S.habit[x.k] = process.env.HABIT === "0" ? 0 : 1;
    if (S.waiting && d > S.waiting.t + 1) {
      const sp = C.spare(S),
        z = [2, 1, 0].sort((a, b) => (sp[b] > 2 ? 9 : sp[b]) - C.pop(S, b) * 0.2 - (sp[a] > 2 ? 9 : sp[a]) + C.pop(S, a) * 0.2)[0];
      C.admit(S, sp[z] >= S.waiting.n - (smart ? 0 : 2) ? z : -1);
    }
    if (smart && !S.party && d > 50 && d > (S.lastParty || 0) + 70 && S.st[2].f > 25)
      C.party(S, S.st[2].i < 2 ? "scrap" : "people");
    if (S.trader && (smart || Math.random() < 0.1)) {
      S.trader.offers.forEach((o, i) => {
        const w = C.swapOf(S, i);
        if (S.st[w.z][w.a] > w.n * 2 && w.left > 0) C.swap(S, i, [0, 1, 2].sort((a, b) => S.st[a][w.b] - S.st[b][w.b])[0]);
      });
    }
    // reads the warnings, and does the obvious thing about them
    if (st === "advised")
      for (const al of C.alarms(S))
        if (al.hot > 1 && /food|water/.test(al.id)) C.rush(S, al.z, al.id[0], 0);
    if (st === "advised")
      for (const al of C.alarms(S))
        if (al.hot > 1 && /food|water/.test(al.id) && S.recalled !== S.ci && !S.sit) {
          C.recall(S);
          sit(S, st);
        }
    if (smart) C.walk(S);
    if (S.fed === undefined || d > S.fed + 60) if (C.DO.feast.can(S) && S.st[2].f > 45) C.DO.feast.go(S);
    if (smart && Math.max(...S.muck) > 0.5 && C.DO.muck.can(S) && !C.wet(S)) C.DO.muck.go(S);
    if (d % 4 === 0)
      for (let z = 0; z < 3; z++) {
        if (S.b.some((b) => b.z === z && b.work > 0)) continue;
        const c = (k) => S.b.filter((b) => b.k === k && (C.B[k].z != null || b.z === z)).length,
          all = (k) => S.b.filter((b) => b.k === k).length,
          P = C.pop(S, z),
          L = [];
        if (C.beds(S, z) < P + (z === 2 ? 3 : 1))
          L.push(
            z === 1 && C.known(S, "tall")
              ? "tall"
              : z === 1 && C.known(S, "row")
                ? "row"
                : z === 2 && C.known(S, "stilt")
                  ? "stilt"
                  : "home",
          );
        if (c("pit") * 12 < P) L.push("pit");
        if (z === 0) {
          if (C.grown && P > c("mine") * 8 + 4) L.push("mine");
          if (S.cap < 60 + 60 * Math.floor(C.year(S) / 2.2)) L.push("dam");
          if (c("terr") < 2) L.push("terr");
        }
        if (z === 1) {
          if (!c("smelt")) L.push("smelt");
          if (!c("forge")) L.push("forge");
          if (!c("works")) L.push("works");
          if (C.known(S, "wheel") && c("wheel") * 2 < c("works") + c("forge") + c("smelt") && c("wheel") < 3) L.push("wheel");
          if (c("heap") * 3 < c("works") + c("forge") + c("smelt")) L.push("heap");
          if (S.idle > 2.5) L.push(...C.asks(S, 1).map((a) => a.k).filter((k) => ["smelt", "forge", "works"].includes(k)));
        }
        if (z === 2) {
          if (c("field") * 4 < P * 0.62) L.push("field");
          if (!c("shed") && !c("gran")) L.push("shed");
          if (!c("gran")) L.push("gran");
          if (!c("fire")) L.push("fire");
          if (!c("clay") && d > 60) L.push("clay");
          if (c("gran") < Math.floor(P / 9)) L.push("gran");
        }
        if (!c("sick")) L.push("sick");
        if (c("cist") < (z ? 2 + Math.floor(C.year(S) / 3) : 0)) L.push("cist");
        if (c("shed") + c("gran") < 1) L.push("shed");
        if (c("gran") < 1) L.push("gran");
        const M = smart ? L : L.sort(() => Math.random() - 0.5);
        for (const k of M) {
          if (!C.cant(S, k, z)) {
            if (place(S, k, z)) break;
            continue;
          }
          if (smart && C.cant(S, k, z) !== "Not yet" && !/first/.test(C.cant(S, k, z))) break;
        }
      }
    if (st === "newbie" && Math.random() < 0.05) C.walk(S);
    // each crew: take what there is material for, and take a side
    if (d % 3 === 0 && (smart || Math.random() < 0.2))
      for (const id of C.openT(S)) {
        const say = process.env["S_" + id] ?? process.env.WAY,
          f = S.pickW || (S.pickW = {});
        f[id] = f[id] ?? (say ? +say : Math.random() < 0.5 ? 1 : 0);
        C.settle(S, C.SCHEMES[id].ways[f[id]].k);
      }
    S.jobs.care = 2;
    const f = Math.min(C.days(S, 1, "f"), C.days(S, 2, "f"));
    if (smart) {
      S.jobs.wood = f < 12 ? 0 : S.st[2].t < 22 && f > 25 ? 2 : S.st[2].t > 70 ? 0 : 1;
      S.jobs.night = fixed
        ? +fixed[1]
        : S.b.some((b) => b.k === "pit" && b.fill > 0.6)
          ? 2
          : S.b.every((b) => b.k !== "pit" || b.fill < 0.2)
            ? 0
            : S.jobs.night;
    } else if (st === "newbie") {
      // notices when it smells
      if (d % 10 === 0) S.jobs.night = S.muck[1] > 0.45 ? 1 + (Math.random() < 0.5) : S.jobs.night;
      if (d % 10 === 0 && S.st[2].t < 6) S.jobs.wood = 2;
    }
    S.jobs.clean = smart ? (Math.max(...S.muck) > 0.35 ? 2 : 1) : 1;
  }
  return { S, stat, tl };
}
if (process.argv[1] === import.meta.filename) {
  const N = +process.argv[3] || 60;
  for (const st of (process.argv[2] || "idle,random,greedy,careful").split(",")) {
    const R = [];
    for (let i = 0; i < N; i++) R.push(play(i * 7919 + 13, st));
    const c = (k) => R.filter((r) => r.S.over === k).length,
      by = {},
      yd = Array(12).fill(0);
    R.forEach((r) =>
      r.S.dead.forEach((d) => {
        const k = C.SK[d.k] ? (C.SK[d.k].hard ? "HARD" : "soft") : d.k;
        by[k] = (by[k] || 0) + 1;
        if (C.SK[d.k]) yd[Math.min(11, d.y - 1)]++;
      }),
    );
    console.log(
      st.padEnd(8),
      "stood",
      c("stood"),
      "table",
      c("table"),
      "empty",
      c("empty"),
      "/",
      N,
      "| yr",
      med(R.map((r) => C.year(r.S))),
      "pop",
      med(R.map((r) => r.S.ppl.length)),
      "dead",
      med(R.map((r) => r.S.dead.length)),
      "aware",
      mean(R.map((r) => r.S.aware)).toFixed(0),
      "cap",
      mean(R.map((r) => r.S.cap)).toFixed(0),
      "customs",
      mean(R.map((r) => Object.keys(r.S.custom).length)).toFixed(1),
      "ends",
      JSON.stringify(R.reduce((a, r) => (r.stat.end && (a[r.stat.end] = (a[r.stat.end] || 0) + 1), a), {})),
      "hungry%",
      [0, 1, 2].map((z) => (100 * mean(R.map((r) => r.stat.hun[z] / r.stat.n))).toFixed(0)).join("/"),
      "thirsty%",
      [0, 1, 2].map((z) => (100 * mean(R.map((r) => r.stat.th[z] / r.stat.n))).toFixed(0)).join("/"),
      "ill/yr",
      yd.map((x) => (x / N).toFixed(1)).join(" "),
      JSON.stringify(by),
    );
    if (process.argv[4]) for (const r of R.slice(0, 2)) console.log("  ", r.S.over, r.tl.join(" | "));
  }
}
export { play, place };
