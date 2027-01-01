/* Every sickness, on every person, a day at a time. Susceptible, exposed, ill, carrying, immune, and back again.
   Nothing that happens in the canyon names a sickness in here. It acts on a route, and each sickness goes by the routes it goes by.
   The same models on their own, with their checks, are in lab/ */
const EPI = (() => {
const CUT = [0, 1, 5, 10, 15, 20, 30, 45, 60], A = CUT.length, P = 3, K = A * P, H = 0, MI = 1, L = 2, DAYS = 15;
const E_ = 1, I_ = 2, C_ = 3, R_ = 4, Z_ = 6;
const MEETS = [0.5, 0.9, 1.7, 1.9, 1.6, 1.1, 1, 0.9, 0.6], COURTS = [0, 0, 0, 0, 1, 1.6, 1.2, 0.5, 0.1];
const ageOf = (a) => { let g = A - 1; while (a < CUT[g]) g--; return g; };
/* ------------------------------------------------ an ordinary town, which every R0 below is quoted for */
const PLAIN = {
  rough: [0.4, 0.3, 0.5], // share without a proper house
  crowd: [0.9, 1.1, 0.9], served: [0.2, 0.2, 0.2], hunger: [0, 0, 0],
  filth: 0.4, sour: 0.05, silt: 0.03, months: 9, graves: 0, smoke: 0.2,
  pits: 1, // 0 buried nearby, 1 carted, 2 carted far
  bath: 0, market: 0, beds: 0, shun: 0, court: 0, shut: 0, nurse: 0, // beds: share of the sick who get one
  sky: "fair", // fair, flood, drought
  lined: 0, pipe: 0, ditch: 0, nets: 0, stack: 0, brick: 0, fresh: 0, rot: 0, bank: 0, // schemes, 0 to 1 (a slow one goes on to 1.4)
  lids: 0, fire: 0, shutters: 0, irons: 0, hoops: 0, damp: 0, lantern: 0, // habits
};
const cut = (f, g) => Math.max(0.1, 1 - (1 - f) * g), add = (f, g) => 1 + (f - 1) * g;
const rainy = (d) => { const k = ((d % 360) / 360) * 24; return k >= 7 && k < 14; }, first = (d) => { const k = ((d % 360) / 360) * 24; return k >= 7 && k < 9; };
// in the game the filth already knows about the pits and what was done to them
const sludge = (m) => m.done ? Math.min(1.4, m.filth) : Math.min(1.4, m.filth * [1.45, 1, 0.55][m.pits] * cut(0.55, m.lined) * cut(0.7, m.pipe));
/* ------------------------------------------------ the routes. m: the town, p: the level, d: the day */
const ROUTE = {
  air: (m, p) => (0.55 + 0.45 * m.crowd[p]) * (0.88 + 0.55 * m.rough[p]) * (p === MI ? cut(0.5, m.brick) * add(1.2, m.stack) : 1) * (1 - 0.35 * m.shutters),
  touch: (m, p) => (0.7 + 0.3 * m.crowd[p]) * (0.88 + 0.55 * m.rough[p]) * (1 - 0.2 * m.served[p]) * (p === MI ? 1 - 0.35 * m.bath : 1) * (m.sky === "drought" ? 1.25 : 1),
  bed: (m, p) => (0.6 + 0.4 * m.crowd[p]) * (0.7 + 0.9 * m.rough[p]) * (1 - 0.3 * m.served[p]) * (p === MI ? 1 - 0.45 * m.bath : 1) * (m.sky === "drought" ? 1.35 : 1) * (p === MI ? add(1.2, m.stack) : 1),
  water: (m, p, d) => [0.15, 0.3 + 1.7 * sludge(m), (0.3 + 1.6 * sludge(m)) * (1 - 0.4 * m.bank) * (0.75 + 0.5 * m.rough[L]) * add(1.5, m.pipe)][p] * (p ? 1 + 2 * m.sour : 1) * (1 - 0.5 * m.served[p]) * (p ? 1 + 1.7 * m.graves : 1) * add(1.25, m.fresh) * add(1.15, m.ditch) * (m.sky === "flood" ? 1.5 : 1) * (d === undefined ? 1 : first(d) ? 1.9 : rainy(d) ? 1.1 : 0.8),
  barrel: (m, p, d) => [0.15, 1, 1][p] * (m.sky === "drought" ? 4 : m.sky === "flood" ? 0.6 : 1) * (1 - 0.5 * m.served[p]) * (1 - 0.5 * m.irons) * (d === undefined ? 1 : rainy(d) ? 0.5 : 1.3),
  fly: (m, p, d) => [0.3, 1, 0.95][p] * (0.15 + 2 * sludge(m)) * (1 - 0.3 * m.served[p]) * (1 - 0.5 * m.lids) * add(1.7, m.fresh) * (d === undefined ? 1 : rainy(d) ? 1.4 : 0.8),
  food: (m, p) => (0.8 + 0.5 * sludge(m)) * (1 + 0.25 * m.market),
  gnat: (m, p, d) => [0.02, 0.12, (0.4 + 4 * m.silt) * (m.marsh ?? 1)][p] * (p === L ? 0.45 + 1.1 * m.rough[L] : 1) * cut(0.2, m.ditch) * cut(0.35, m.nets) * (1 - 0.5 * m.damp) * (m.sky === "flood" ? 1.8 : m.sky === "drought" ? 0.4 : 1) * (d === undefined ? 1 : rainy(d) ? 1.5 : 0.65),
  sex: (m) => [1, 0.66, 1.25][m.court] * (1 - 0.35 * m.lantern) * (1 + 0.25 * m.market),
  // these three do not come from people at all
  rats: (m, p) => [0.4, 1, 0.9][p] * (0.3 + 1.6 * sludge(m)) * (0.4 + m.months / 15) * (1 - 0.5 * m.hoops) * (1 - 0.2 * m.served[p]) * (p === L ? 0.7 + 0.6 * m.rough[L] : 1) * (m.sky === "flood" ? 1.6 : 1),
  grain: (m, p, d) => (m.months / 9) * (m.sky === "flood" ? 3 : 1) * (1 - 0.5 * m.fire) * (d === undefined ? 1 : rainy(d) ? 1.6 : 0.6),
  soil: (m, p) => [0, 0.06, 1][p] * (m.dug ?? (m.sky === "flood" ? 1 : 0.02)) * (1 - 0.45 * m.bank),
};
const POOL = { water: 1, barrel: 1, fly: 1, bed: 1, gnat: 1 }, MEET = ["air", "touch", "food"], WILD = ["rats", "grain", "soil"];
// what leaves the city in the river arrives in the Lowlands
const FLOW = { water: [[0.3, 0, 0], [0.5, 1, 0], [0.2, 0.6, 1]], barrel: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] };
/* ------------------------------------------------ the fourteen
   kin: what it is modeled on. via: share of R0 by route. lat, inf: [days, shape]. quiet: share who never look ill, and never die of it. cf(age): deaths among those who do. learns: each time, this much less likely to fall ill again.
   wane: years of immunity (0 for life). nap: [share who fall ill soon, yearly chance of waking later]. wild: cases a year per 1,000, from no person */
const old = (k, c, g, e) => (a) => (a < 5 ? k : a < 15 ? c : a < 55 ? g : e);
const SICK = {
  moth: { n: "Pale Moth", kin: "smallpox", R0: 5.5, via: { air: 0.75, bed: 0.25 }, linger: { bed: 14 }, lat: [12, 9], inf: [9, 5], quiet: 0, cf: old(0.42, 0.25, 0.26, 0.45), wane: 0 },
  glass: { n: "Glasswater", kin: "cholera", R0: 2.4, via: { water: 0.8, food: 0.2 }, linger: { water: 14 }, lat: [2, 2], inf: [6, 2], quiet: 0.6, cf: old(0.55, 0.4, 0.4, 0.6), wane: 3, learns: 0.5 },
  kneel: { n: "The Kneeling", kin: "anthrax", R0: 0, via: {}, wild: { soil: 900 }, lat: [4, 2], inf: [10, 3], quiet: 0, cf: old(0.45, 0.4, 0.44, 0.5), wane: 8 },
  thorn: { n: "Thornface", kin: "louse-borne typhus", R0: 2.8, via: { bed: 0.85, touch: 0.15 }, linger: { bed: 21 }, lat: [11, 6], inf: [14, 4], quiet: 0.1, cf: old(0.12, 0.1, 0.35, 0.6), wane: 20 },
  lodger: { n: "The Lodger", kin: "tuberculosis", R0: 4.5, via: { air: 1 }, lat: [240, 2], inf: [600, 2], quiet: 0, cf: old(0.6, 0.35, 0.5, 0.6), wane: 0, nap: [0.15, 0.006], back: 1 },
  ember: { n: "Slow Ember", kin: "typhoid", R0: 2.6, via: { water: 0.45, food: 0.55 }, linger: { water: 21 }, lat: [14, 4], inf: [28, 2], quiet: 0.3, cf: old(0.12, 0.1, 0.2, 0.3), wane: 2, carry: (a) => (a < 20 ? 0.005 : a < 45 ? 0.03 : 0.08), carrier: 0.03, learns: 0.3 },
  vow: { n: "The Long Promise", kin: "syphilis, and a little HIV", R0: 2.2, via: { sex: 1 }, lat: [25, 3], inf: [520, 2], quiet: 0.5, cf: old(0, 0, 0.35, 0.4), wane: 0 },
  quick: { n: "Quickhand", kin: "bacillary dysentery", R0: 2, via: { fly: 0.7, touch: 0.3 }, linger: { fly: 3 }, lat: [2, 2], inf: [10, 2], quiet: 0.3, cf: old(0.05, 0.008, 0.006, 0.05), wane: 1, learns: 0.7 },
  rye: { n: "Crow Rye", kin: "ergotism, a poison", R0: 0, via: {}, wild: { grain: 22 }, lat: [5, 2], inf: [30, 2], quiet: 0, cf: old(0.06, 0.04, 0.03, 0.06), wane: 0.03 },
  bell: { n: "Bellringer", kin: "influenza", R0: 1.9, via: { air: 1 }, lat: [1.5, 2], inf: [4, 3], quiet: 0.3, cf: old(0.015, 0.002, 0.004, 0.05), wane: 3 },
  dregs: { n: "Dregs", kin: "cryptosporidium", R0: 1.3, via: { barrel: 0.85, touch: 0.15 }, linger: { barrel: 20 }, lat: [7, 3], inf: [12, 2], quiet: 0.3, cf: old(0.04, 0.004, 0.003, 0.03), wane: 1.5 },
  gold: { n: "Ditch Gold", kin: "leptospirosis", R0: 0, via: {}, wild: { rats: 14 }, lat: [10, 4], inf: [14, 3], quiet: 0.4, cf: old(0.05, 0.05, 0.08, 0.16), wane: 4 },
  third: { n: "Thirdnight", kin: "malaria", R0: 3, via: { gnat: 1 }, linger: { gnat: 18 }, lat: [13, 6], inf: [150, 2], quiet: 0.3, cf: old(0.06, 0.01, 0.006, 0.02), wane: 0.8, learns: 0.6 },
  mega: { n: "The great sickness", kin: "plague, more or less", R0: 8, via: { air: 0.6, bed: 0.25, water: 0.15 }, linger: { bed: 10, water: 10 }, lat: [4, 3], inf: [9, 3], quiet: 0, cf: () => 0.5, wane: 0 },
  court: { n: "Sweetheart’s Itch", kin: "scabies and its friends", R0: 1.25, via: { sex: 0.7, bed: 0.3 }, linger: { bed: 3 }, lat: [20, 3], inf: [90, 2], quiet: 0.2, cf: old(0, 0, 0, 0), wane: 0.02 },
};
/* how hard it goes on whoever has it */
const harsh = (m, p, b) => (1 + 0.7 * m.hunger[p]) * (1 - 0.5 * (b.quiet > 0.5 ? 0.9 : 1) * m.beds * (0.6 + 0.4 * m.nurse)) * (b.via.air > 0.5 ? 1 + 0.5 * (m.smoke - 0.2) * (p === MI) : 1);
// what a sick bed keeps in. It does nothing for anybody who does not know they have it, and nothing for water
const held = (m, b, r) => (r === "water" || r === "gnat" || r === "fly" || r === "barrel" ? 1 - 0.2 * m.beds * (1 - b.quiet) : 1 - 0.55 * m.beds * (1 - b.quiet)) * (m.shun && MEET.includes(r) ? 0.8 : m.shun && r === "bed" ? 0.9 : 1);
const LEAK = (m, p, q) => m.leak ? 2 * m.leak(p, q) : (m.shut ? 0.004 : 0.1 * (1 + 0.25 * m.market));
function shape(N, m) {
  const mk = (w, as) => { const tot = [0, 1, 2].map((p) => { let t = 0; for (let a = 0; a < A; a++) t += w[a] * N[p * A + a]; return t || 1; }), lk = (p, q) => LEAK(m, p, q);
    return Array.from({ length: K }, (_, g) => Float64Array.from({ length: K }, (_, h) => { const p = (g / A) | 0, q = (h / A) | 0, a = g % A, b = h % A; return w[a] * (p === q ? 0.9 : lk(p, q) / 2) * ((1 - as) * w[b] * N[h] / tot[q] + (a === b ? as : 0)); })); };
  return { meet: mk(MEETS, 0.35), sex: mk(COURTS, 0.3) };
}
const flow = (r, p, q, m) => (FLOW[r] ? FLOW[r][p][q] : p === q ? 0.9 : LEAK(m, p, q) / 2);
// next-generation matrix: who each case in h gives it to in g, over all routes
function ngm(b, N, m, M, beta = 1) {
  const G = Array.from({ length: K }, () => new Float64Array(K)), np = [0, 1, 2].map((p) => { let t = 0; for (let a = 0; a < A; a++) t += N[p * A + a]; return t || 1; });
  for (const r in b.via) { const c = beta * b.via[r] * b.inf[0] * held(m, b, r);
    for (let g = 0; g < K; g++) { const p = (g / A) | 0, x = c * ROUTE[r](m, p); for (let h = 0; h < K; h++) if (N[h]) G[g][h] += POOL[r] ? x * flow(r, p, (h / A) | 0, m) * N[g] / np[p] : (x * (r === "sex" ? M.sex : M.meet)[g][h] * N[g]) / N[h]; } }
  return G;
}
function top(G) { let v = new Float64Array(K).fill(1), l = 0; for (let i = 0; i < 300; i++) { const w = G.map((R) => R.reduce((a, x, h) => a + x * v[h], 0)); l = Math.max(...w); if (l < 1e-12) return 0; v = w.map((x) => x / l); } return l; }

// worked out once: how catching each has to be for R0 to come out as it says above, in an ordinary town
const BETA = {}, ORD = [0.18, 0.5, 0.32].flatMap((w) => [0.033, 0.11, 0.123, 0.11, 0.1, 0.18, 0.2, 0.1, 0.044].map((v) => v * w * 1500));
const beta = (k) => { if (BETA[k] !== undefined) return BETA[k]; const b = SICK[k]; if (!b.R0) return (BETA[k] = 0); const N = Float64Array.from(ORD); return (BETA[k] = b.R0 / (b.nap ? b.nap[0] + (1 - b.nap[0]) * (1 - Math.exp(-25 * b.nap[1])) : 1) / top(ngm(b, N, PLAIN, shape(N, PLAIN)))); };
const erl = (r, mean, k) => { let x = 0; for (let i = 0; i < k; i++) x -= Math.log(1 - r()); return (x * mean) / k; };
const binom = (r, n, p) => { if (n <= 0 || p <= 0) return 0; if (p >= 1) return n; if (p > 0.5) return n - binom(r, n, 1 - p); let k = -1, c = 0; const q = Math.log(1 - p); for (;;) { k += 1 + Math.floor(Math.log(1 - r()) / q); if (k >= n) return c; c++; } };
const now = (S) => S.t * DAYS;
/* somebody's record of one sickness: [state, the day it changes, times had, whether anybody can tell] */
const put = (S, p, k, st, day) => { const x = (p.x ??= {}), e = (x[k] ??= [0, 0, 0, 0]); e[0] = st; e[1] = day; if (k === "moth") p.im = true; return e; };
const fallIll = (S, p, k, day) => { const b = SICK[k], e = put(S, p, k, I_, day + Math.max(1, Math.round(erl(S.r, ...b.inf)))); e[3] = S.r() < (1 - b.quiet) * (b.learns ? b.learns ** e[2] : 1) ? 1 : 0; if (HARD[k] && e[3]) p.i = 1; return e; };
// from the first day that has not happened yet
const give = (S, p, k) => fallIll(S, p, k, S.day9 ?? now(S));
const has9 = (p, k) => p.x?.[k]?.[0] || 0;
const rid = (S, k) => { for (const p of S.ppl) { if (p.x?.[k]) p.x[k] = [R_, 1e9, 1, 0]; p.i = 0; } if (S.pool9) delete S.pool9[k]; };
// it changes, or they do. Most of what they had against it is gone
const shift = (S, k) => { for (const p of S.ppl) if (has9(p, k) === R_ && S.r() < 0.75) p.x[k][0] = 0; };
function day15(S, m, list) {
  const r = S.r, t0 = S.day9 ?? now(S), N = new Float64Array(K), W = { ill: {}, fresh: {}, dead: {}, live: {}, share: {} }, open = (p, k) => opened(p, k);
  for (const p of S.ppl) { p.g9 = p.z * A + ageOf(p.a); N[p.g9]++; }
  const M = shape(N, m), np = [0, 1, 2].map((p) => { let t = 0; for (let a = 0; a < A; a++) t += N[p * A + a]; return t; });
  for (const k of list) {
    const b = SICK[k], B = beta(k) * (m.more?.[k] ?? 1), sus = Array.from({ length: K }, () => []), inf = new Float64Array(K), car = new Float64Array(K), ev = Array.from({ length: DAYS }, () => []), pools = Object.keys(b.via).filter((q) => POOL[q]);
    const pool = ((S.pool9 ??= {})[k] ??= Object.fromEntries(pools.map((q) => [q, [0, 0, 0]])));
    let live = 0; const sick = [0, 0, 0], sum = [0, 0, 0], fresh = [0, 0, 0], dead = [0, 0, 0];
    const later = (p, e) => { const d = e[1] - t0; if (d < DAYS) ev[Math.max(0, d)].push(p); };
    for (const p of S.ppl) { if (p.dd) continue; const e = p.x?.[k], s = e ? e[0] : 0; if (!s) { sus[p.g9].push(p); continue; }
      if (s === Z_) { if (r() < (b.nap[1] / 24) * (1 + 5 * m.hunger[p.z]) * (opened(p, k) ? 2 : 1)) { e[0] = E_; e[1] = t0; } else continue; }
      if (s === I_) { inf[p.g9]++; if (e[3]) sick[p.z]++; } else if (s === C_) { car[p.g9]++; continue; }
      if (e[0] !== R_) live++; later(p, e); }
    const quiet = () => !live && !car.some(Boolean) && !pools.some((q) => pool[q].some((v) => v > 0.02));
    for (let d = 0; d < DAYS; d++) { const day = t0 + d;
      for (const p of ev[d]) { if (p.dd) continue; const e = p.x[k], g = p.g9;
        if (e[0] === E_) { fallIll(S, p, k, day); inf[g]++; if (e[3]) { sick[p.z]++; fresh[p.z]++; } later(p, e); if (e[1] - t0 === d) e[1]++; }
        else if (e[0] === I_) { inf[g]--; live--; if (e[3]) sick[p.z]--;
          if (e[3] && r() < Math.min(0.95, m.kill && k === "mega" ? m.kill(p) : b.cf(p.a) * harsh(m, p.z, b) * (1 + 0.5 * m.load[p.z]) * (opened(p, k) ? TUNE.wakecf : 1))) { p.dd = k; dead[p.z]++; continue; }
          e[2]++; e[0] = R_; e[1] = 1e9; if (HARD[k]) { p.h = 1; if (OPENS[k]) p.wk = k; }
          if (b.back) { e[0] = Z_; continue; } if (b.carry && r() < b.carry(p.a)) { e[0] = C_; p.c = 1; car[g]++; continue; }
          if (b.wane) { e[1] = day + Math.max(1, Math.round(erl(r, b.wane * 360, 2))); later(p, e); } }
        else if (e[0] === R_) { e[0] = 0; sus[g].push(p); } }
      for (let p = 0; p < P; p++) sum[p] += sick[p];
      if (!b.wild && quiet()) continue;
      const ip = [0, 0, 0]; for (let g = 0; g < K; g++) ip[(g / A) | 0] += inf[g] + (b.carrier || 0) * car[g];
      for (const q of pools) { const c = held(m, b, q); for (let p = 0; p < P; p++) { let x = 0; for (let o = 0; o < P; o++) x += flow(q, p, o, m) * ip[o]; pool[q][p] += c * x - pool[q][p] / b.linger[q]; } }
      for (let g = 0; g < K; g++) { const s = sus[g].length; if (!s) continue; const p = (g / A) | 0; let l = 0;
        for (const q in b.via) { const w = B * b.via[q] * ROUTE[q](m, p, day); if (POOL[q]) l += (w * pool[q][p]) / (b.linger[q] * np[p]); else { const X = q === "sex" ? M.sex : M.meet, c = held(m, b, q); let t = 0; for (let h = 0; h < K; h++) { const u = inf[h] * c + (q === "food" ? (b.carrier || 0) * car[h] * 2 : 0); if (u > 0) t += (X[g][h] * u) / N[h]; } l += w * t; } }
        for (const q in b.wild || {}) l += (b.wild[q] / 1000 / 360) * (m.more?.[k] ?? 1) * ROUTE[q](m, p, day) * (q === "soil" ? [0.1, 0.1, 0.35, 0.8, 1.3, 1.3, 1.3, 1.2, 0.7][g % A] : 1);
        if (!(l > 0)) continue;
        // whoever something else opened the door to is likelier to be the one
        const n = binom(r, s, 1 - Math.exp(-l * TUNE.wake)); for (let j = 0; j < n && sus[g].length; j++) { const i = (r() * sus[g].length) | 0, v = sus[g][i], o = opened(v, k); if (!o && r() > 1 / TUNE.wake) continue;
          sus[g][i] = sus[g][sus[g].length - 1]; sus[g].pop(); if (o) (W.woke ??= {})[v.wk + k] = (W.woke[v.wk + k] || 0) + 1;
          if (b.nap && r() > b.nap[0] * (1 + 1.5 * m.hunger[p])) { put(S, v, k, Z_, 0); continue; }
          const e = put(S, v, k, E_, day + Math.max(1, Math.round(erl(r, ...b.lat)))); live++; later(v, e); } } }
    W.ill[k] = sick; W.fresh[k] = fresh; W.dead[k] = dead; W.live[k] = live; W.share[k] = sum.map((v, p) => v / DAYS / Math.max(8, np[p]));
  }
  S.day9 = t0 + DAYS;
  for (const p of S.ppl) { p.i = 0; if (p.x) for (const k of list) if (HARD[k] && p.x[k] && p.x[k][0] === I_ && p.x[k][3]) p.i = 1; }
  return W;
}
return { SICK, ROUTE, PLAIN, day15, give, rid, shift, has9, beta, strong: (S, k) => 1 - dn9(S, k, 0), bad: (S, k) => wr9(S, k, 2) - 1 };
})();
