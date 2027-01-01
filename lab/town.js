/* The sicknesses of Foulground as real models, and everything in a town that changes them.
   A modifier never names a sickness. It acts on a ROUTE, and each sickness goes by the routes it goes by. */
const { dice, CUT, ageOf, crowd, OLD } = typeof require !== "undefined" ? require("./epi.js") : {};
const A = CUT.length, P = 3, K = A * P, H = 0, MI = 1, L = 2;
const S_ = 0, E_ = 1, I_ = 2, C_ = 3, R_ = 4, V_ = 5, Z_ = 6; // Z: asleep in them
const MEETS = [0.5, 0.9, 1.7, 1.9, 1.6, 1.1, 1, 0.9, 0.6], COURTS = [0, 0, 0, 0, 1, 1.6, 1.2, 0.5, 0.1];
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
const rainy = (d) => { const k = ((d % 365) / 365) * 24; return k >= 7 && k < 14; }, first = (d) => { const k = ((d % 365) / 365) * 24; return k >= 7 && k < 9; };
const sludge = (m) => Math.min(1.4, m.filth * [1.45, 1, 0.55][m.pits] * cut(0.55, m.lined) * cut(0.7, m.pipe));
/* ------------------------------------------------ the routes. m: the town, p: the level, d: the day */
const ROUTE = {
  air: (m, p) => (0.55 + 0.45 * m.crowd[p]) * (0.88 + 0.55 * m.rough[p]) * (p === MI ? cut(0.5, m.brick) * add(1.2, m.stack) : 1) * (1 - 0.35 * m.shutters),
  touch: (m, p) => (0.7 + 0.3 * m.crowd[p]) * (0.88 + 0.55 * m.rough[p]) * (1 - 0.2 * m.served[p]) * (p === MI ? 1 - 0.35 * m.bath : 1) * (m.sky === "drought" ? 1.25 : 1),
  bed: (m, p) => (0.6 + 0.4 * m.crowd[p]) * (0.7 + 0.9 * m.rough[p]) * (1 - 0.3 * m.served[p]) * (p === MI ? 1 - 0.45 * m.bath : 1) * (m.sky === "drought" ? 1.35 : 1) * (p === MI ? add(1.2, m.stack) : 1),
  water: (m, p, d) => [0.15, 0.3 + 1.7 * sludge(m), (0.3 + 1.6 * sludge(m)) * (1 - 0.4 * m.bank) * (0.75 + 0.5 * m.rough[L]) * add(1.5, m.pipe)][p] * (p ? 1 + 2 * m.sour : 1) * (1 - 0.5 * m.served[p]) * (p ? 1 + 1.7 * m.graves : 1) * add(1.25, m.fresh) * add(1.15, m.ditch) * (m.sky === "flood" ? 1.5 : 1) * (d === undefined ? 1 : first(d) ? 1.9 : rainy(d) ? 1.1 : 0.8),
  barrel: (m, p, d) => [0.15, 1, 1][p] * (m.sky === "drought" ? 4 : m.sky === "flood" ? 0.6 : 1) * (1 - 0.5 * m.served[p]) * (1 - 0.5 * m.irons) * (d === undefined ? 1 : rainy(d) ? 0.5 : 1.3),
  fly: (m, p, d) => [0.3, 1, 0.95][p] * (0.15 + 2 * sludge(m)) * (1 - 0.3 * m.served[p]) * (1 - 0.5 * m.lids) * add(1.7, m.fresh) * (d === undefined ? 1 : rainy(d) ? 1.4 : 0.8),
  food: (m, p) => (0.8 + 0.5 * sludge(m)) * (1 + 0.25 * m.market),
  gnat: (m, p, d) => [0.02, 0.12, 0.4 + 4 * m.silt][p] * (p === L ? 0.45 + 1.1 * m.rough[L] : 1) * cut(0.2, m.ditch) * cut(0.35, m.nets) * (1 - 0.5 * m.damp) * (m.sky === "flood" ? 1.8 : m.sky === "drought" ? 0.4 : 1) * (d === undefined ? 1 : rainy(d) ? 1.5 : 0.65),
  sex: (m) => [1, 0.66, 1.25][m.court] * (1 - 0.35 * m.lantern) * (1 + 0.25 * m.market),
  // these three do not come from people at all
  rats: (m, p) => [0.4, 1, 0.9][p] * (0.3 + 1.6 * sludge(m)) * (0.4 + m.months / 15) * (1 - 0.5 * m.hoops) * (1 - 0.2 * m.served[p]) * (p === L ? 0.7 + 0.6 * m.rough[L] : 1) * (m.sky === "flood" ? 1.6 : 1),
  grain: (m, p, d) => (m.months / 9) * (m.sky === "flood" ? 3 : 1) * (1 - 0.5 * m.fire) * (d === undefined ? 1 : rainy(d) ? 1.6 : 0.6),
  soil: (m, p) => [0, 0.06, 1][p] * (m.sky === "flood" ? 1 : 0.02) * (1 - 0.45 * m.bank),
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
  kneel: { n: "The Kneeling", kin: "anthrax", R0: 0, via: {}, wild: { soil: 260 }, lat: [4, 2], inf: [10, 3], quiet: 0, cf: old(0.45, 0.4, 0.44, 0.5), wane: 8 },
  thorn: { n: "Thornface", kin: "louse-borne typhus", R0: 2.8, via: { bed: 0.85, touch: 0.15 }, linger: { bed: 21 }, lat: [11, 6], inf: [14, 4], quiet: 0.1, cf: old(0.12, 0.1, 0.35, 0.6), wane: 20 },
  lodger: { n: "The Lodger", kin: "tuberculosis", R0: 3, via: { air: 1 }, lat: [240, 2], inf: [600, 2], quiet: 0, cf: old(0.6, 0.35, 0.5, 0.6), wane: 0, nap: [0.1, 0.0025], back: 1 },
  ember: { n: "Slow Ember", kin: "typhoid", R0: 2.6, via: { water: 0.45, food: 0.55 }, linger: { water: 21 }, lat: [14, 4], inf: [28, 2], quiet: 0.3, cf: old(0.12, 0.1, 0.2, 0.3), wane: 2, carry: (a) => (a < 20 ? 0.005 : a < 45 ? 0.03 : 0.08), carrier: 0.03, learns: 0.3 },
  vow: { n: "The Long Promise", kin: "syphilis, and a little HIV", R0: 2.2, via: { sex: 1 }, lat: [25, 3], inf: [520, 2], quiet: 0.5, cf: old(0, 0, 0.35, 0.4), wane: 0 },
  quick: { n: "Quickhand", kin: "bacillary dysentery", R0: 2, via: { fly: 0.7, touch: 0.3 }, linger: { fly: 3 }, lat: [2, 2], inf: [10, 2], quiet: 0.3, cf: old(0.05, 0.008, 0.006, 0.05), wane: 1, learns: 0.7 },
  rye: { n: "Crow Rye", kin: "ergotism, a poison", R0: 0, via: {}, wild: { grain: 22 }, lat: [5, 2], inf: [30, 2], quiet: 0, cf: old(0.06, 0.04, 0.03, 0.06), wane: 0.03 },
  bell: { n: "Bellringer", kin: "influenza", R0: 1.9, via: { air: 1 }, lat: [1.5, 2], inf: [4, 3], quiet: 0.3, cf: old(0.015, 0.002, 0.004, 0.05), wane: 3 },
  dregs: { n: "Dregs", kin: "cryptosporidium", R0: 1.3, via: { barrel: 0.85, touch: 0.15 }, linger: { barrel: 20 }, lat: [7, 3], inf: [12, 2], quiet: 0.3, cf: old(0.04, 0.004, 0.003, 0.03), wane: 1.5 },
  gold: { n: "Ditch Gold", kin: "leptospirosis", R0: 0, via: {}, wild: { rats: 14 }, lat: [10, 4], inf: [14, 3], quiet: 0.4, cf: old(0.05, 0.05, 0.08, 0.16), wane: 4 },
  third: { n: "Thirdnight", kin: "malaria", R0: 3, via: { gnat: 1 }, linger: { gnat: 18 }, lat: [13, 6], inf: [150, 2], quiet: 0.3, cf: old(0.06, 0.01, 0.006, 0.02), wane: 0.8, learns: 0.6 },
  court: { n: "Sweetheart’s Itch", kin: "scabies and its friends", R0: 1.25, via: { sex: 0.7, bed: 0.3 }, linger: { bed: 3 }, lat: [20, 3], inf: [90, 2], quiet: 0.2, cf: old(0, 0, 0, 0), wane: 0.02 },
};
/* how hard it goes on whoever has it */
const harsh = (m, p, b) => (1 + 0.7 * m.hunger[p]) * (1 - 0.5 * (b.quiet > 0.5 ? 0.9 : 1) * m.beds * (0.6 + 0.4 * m.nurse)) * (b.via.air > 0.5 ? 1 + 0.5 * (m.smoke - 0.2) * (p === MI) : 1);
// what a sick bed keeps in. It does nothing for anybody who does not know they have it, and nothing for water
const held = (m, b, r) => (r === "water" || r === "gnat" || r === "fly" || r === "barrel" ? 1 - 0.3 * m.beds * (1 - b.quiet) : 1 - 0.8 * m.beds * (1 - b.quiet)) * (m.shun && MEET.includes(r) ? 0.8 : m.shun && r === "bed" ? 0.9 : 1);
const LEAK = (m) => (m.shut ? 0.004 : 0.1 * (1 + 0.25 * m.market));
function shape(N, m) {
  const mk = (w, as) => { const tot = [0, 1, 2].map((p) => { let t = 0; for (let a = 0; a < A; a++) t += w[a] * N[p * A + a]; return t || 1; }), lk = LEAK(m);
    return Array.from({ length: K }, (_, g) => Float64Array.from({ length: K }, (_, h) => { const p = (g / A) | 0, q = (h / A) | 0, a = g % A, b = h % A; return w[a] * (p === q ? 1 - lk : lk / 2) * ((1 - as) * w[b] * N[h] / tot[q] + (a === b ? as : 0)); })); };
  return { meet: mk(MEETS, 0.35), sex: mk(COURTS, 0.3) };
}
const flow = (r, p, q, m) => (FLOW[r] ? FLOW[r][p][q] : p === q ? 1 - LEAK(m) : LEAK(m) / 2);
// next-generation matrix: who each case in h gives it to in g, over all routes
function ngm(b, N, m, M, beta = 1) {
  const G = Array.from({ length: K }, () => new Float64Array(K)), np = [0, 1, 2].map((p) => { let t = 0; for (let a = 0; a < A; a++) t += N[p * A + a]; return t || 1; });
  for (const r in b.via) { const c = beta * b.via[r] * b.inf[0] * held(m, b, r);
    for (let g = 0; g < K; g++) { const p = (g / A) | 0, x = c * ROUTE[r](m, p); for (let h = 0; h < K; h++) if (N[h]) G[g][h] += POOL[r] ? x * flow(r, p, (h / A) | 0, m) * N[g] / np[p] : (x * (r === "sex" ? M.sex : M.meet)[g][h] * N[g]) / N[h]; } }
  return G;
}
function top(G) { let v = new Float64Array(K).fill(1), l = 0; for (let i = 0; i < 300; i++) { const w = G.map((R) => R.reduce((a, x, h) => a + x * v[h], 0)); l = Math.max(...w); if (l < 1e-12) return 0; v = w.map((x) => x / l); } return l; }
/* ------------------------------------------------ a town with one sickness in it */
function Canyon({ ages, lvl, bug, m = PLAIN, seed = 1, demog = OLD, road = 0 }) {
  const b = typeof bug === "string" ? SICK[bug] : bug, d = dice(seed), T = { day: 0, cases: 0, ill: 0, dead: 0, byLvl: [0, 0, 0], byAge: new Float64Array(A), m };
  let n = ages.length; const cap = Math.ceil(n * 2.5) + 50, age = new Float64Array(cap), st = new Uint8Array(cap), pa = new Uint8Array(cap), pos = new Int32Array(cap), id = new Int32Array(cap), hits = new Uint8Array(cap), sickly = new Uint8Array(cap);
  let nid = 0, N, sus, inf, car, M, beta = 0; const due = new Map(), where = new Map(), pool = {}; for (const r in b.via) if (POOL[r]) pool[r] = [0, 0, 0];
  for (let i = 0; i < n; i++) { age[i] = ages[i]; pa[i] = lvl[i]; id[i] = nid++; where.set(id[i], i); }
  const grp = (i) => pa[i] * A + ageOf(age[i]);
  const regroup = () => { N = new Float64Array(K); inf = new Float64Array(K); car = new Float64Array(K); sus = Array.from({ length: K }, () => []); for (let i = 0; i < n; i++) { const g = grp(i); N[g]++; if (st[i] === S_) { pos[i] = sus[g].length; sus[g].push(i); } else if (st[i] === I_) inf[g]++; else if (st[i] === C_) car[g]++; } M = shape(N, T.m); };
  const at = (day, i, w) => { const k = Math.max(T.day + 1, Math.round(day)); let a = due.get(k); if (!a) due.set(k, (a = [])); a.push(id[i], w); };
  const off = (i, g) => { const Q = sus[g], j = Q.pop(); if (j !== i) { Q[pos[i]] = j; pos[j] = pos[i]; } }, on = (i) => { const g = grp(i); st[i] = S_; pos[i] = sus[g].length; sus[g].push(i); };
  const gone = (i) => { const g = grp(i); if (st[i] === S_) off(i, g); else if (st[i] === I_) inf[g]--; else if (st[i] === C_) car[g]--; N[g]--; where.delete(id[i]); const j = --n; if (j !== i) { if (st[j] === S_) { sus[grp(j)][pos[j]] = i; pos[i] = pos[j]; } age[i] = age[j]; st[i] = st[j]; pa[i] = pa[j]; id[i] = id[j]; hits[i] = hits[j]; sickly[i] = sickly[j]; where.set(id[i], i); } };
  const born = (a, p) => { if (n >= cap) return; const i = n++; age[i] = a; pa[i] = p; hits[i] = 0; id[i] = nid++; where.set(id[i], i); N[grp(i)]++; on(i); };
  const catchIt = (i, g) => { off(i, g); T.cases++; T.byLvl[pa[i]]++; T.byAge[g % A]++; if (b.nap && d.r() > b.nap[0] * (1 + 1.5 * T.m.hunger[pa[i]])) st[i] = Z_; else { st[i] = E_; at(T.day + d.erlang(...b.lat), i, I_); } };
  T.step = () => { const day = ++T.day, mm = T.m, ev = due.get(day);
    if (ev) { due.delete(day); for (let k = 0; k < ev.length; k += 2) { const i = where.get(ev[k]), to = ev[k + 1]; if (i === undefined) continue; const g = grp(i);
      if (to === I_ && st[i] === E_) { st[i] = I_; inf[g]++; sickly[i] = d.r() < (1 - b.quiet) * (b.learns ? b.learns ** hits[i] : 1) ? 1 : 0; T.ill += sickly[i]; at(day + d.erlang(...b.inf), i, R_); }
      else if (to === R_ && st[i] === I_) { inf[g]--; st[i] = R_; if (sickly[i] && d.r() < Math.min(0.9, b.cf(age[i]) * harsh(mm, pa[i], b))) { T.dead++; gone(i); continue; } hits[i]++; if (b.back) { st[i] = Z_; continue; } if (b.carry && d.r() < b.carry(age[i])) { st[i] = C_; car[g]++; continue; } if (b.wane) at(day + d.erlang(b.wane * 365, 2), i, S_); }
      else if (to === S_ && st[i] === R_) on(i); } }
    const np = [0, 0, 0], ip = [0, 0, 0]; for (let g = 0; g < K; g++) { np[(g / A) | 0] += N[g]; ip[(g / A) | 0] += inf[g] + (b.carrier || 0) * car[g]; }
    for (const r in pool) { const c = held(mm, b, r); for (let p = 0; p < P; p++) { let x = 0; for (let q = 0; q < P; q++) x += flow(r, p, q, mm) * ip[q]; pool[r][p] += c * x - pool[r][p] / b.linger[r]; } }
    const hit = [];
    for (let g = 0; g < K; g++) { const s = sus[g].length; if (!s) continue; const p = (g / A) | 0; let l = 0;
      for (const r in b.via) { const w = beta * b.via[r] * ROUTE[r](mm, p, day); if (POOL[r]) l += (w * pool[r][p]) / (b.linger[r] * np[p]); else { const X = r === "sex" ? M.sex : M.meet, c = held(mm, b, r); let t = 0; for (let h = 0; h < K; h++) { const q = inf[h] * c + (r === "food" ? (b.carrier || 0) * car[h] * 2 : 0); if (q) t += (X[g][h] * q) / N[h]; } l += w * t; } }
      for (const r in b.wild || {}) l += (b.wild[r] / 1000 / 365) * ROUTE[r](mm, p, day) * (r === "soil" ? [0.1, 0.1, 0.35, 0.8, 1.3, 1.3, 1.3, 1.2, 0.7][g % A] : 1);
      const x = l > 0 ? d.binom(s, 1 - Math.exp(-l)) : 0; if (x) hit.push([g, x]); }
    for (const [g, x] of hit) for (let k = 0; k < x; k++) catchIt(sus[g][(d.r() * sus[g].length) | 0], g);
    if (road && d.r() < road / 365) T.seed(1);
    if (demog && day % 30 === 0) { for (let i = n - 1; i >= 0; i--) if (d.r() < 1 - Math.exp((-demog.die(age[i]) * 30) / 365)) gone(i); if (b.nap) for (let i = 0; i < n; i++) if (st[i] === Z_ && d.r() < (b.nap[1] / 12) * (1 + 5 * mm.hunger[pa[i]])) { st[i] = E_; at(day + 1, i, I_); } for (let i = 0; i < n; i++) age[i] += 30 / 365; const q = d.binom(n, (demog.born * 30) / 365); for (let k = 0; k < q; k++) born(0, pa[(d.r() * n) | 0]); regroup(); } };
  T.seed = (k) => { for (let j = 0; j < k; j++) { const t = sus.reduce((a, q) => a + q.length, 0); if (!t) return; let u = d.r() * t, g = 0; for (; g < K - 1; g++) { u -= sus[g].length; if (u < 0) break; } if (sus[g].length) catchIt(sus[g][(d.r() * sus[g].length) | 0], g); } };
  T.count = () => { const c = [0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) c[st[i]]++; return c; };
  T.R = (q = T.m) => beta * (b.nap ? (b.nap[0] * (1 + 1.5 * (q.hunger[1] + q.hunger[2]) / 2) + (1 - b.nap[0]) * (1 - Math.exp(-25 * b.nap[1] * (1 + 5 * (q.hunger[1] + q.hunger[2]) / 2)))) : 1) * top(ngm(b, N, q, shape(N, q)));
  // the same, for one level on its own
  T.Rin = (p, q = T.m) => { const G = ngm(b, N, q, shape(N, q)).map((R, g) => R.map((x, h) => (((g / A) | 0) === p && ((h / A) | 0) === p ? x : 0))); return beta * top(G); };
  Object.defineProperty(T, "n", { get: () => n });
  regroup(); if (b.R0) beta = b.R0 / (b.nap ? b.nap[0] + (1 - b.nap[0]) * (1 - Math.exp(-25 * b.nap[1])) : 1) / top(ngm(b, N, PLAIN, shape(N, PLAIN)));
  return T;
}
const people = (n, seed = 3, split = [0.18, 0.5, 0.32]) => { const ages = crowd(n, seed), d = dice(seed + 77); return { ages, lvl: Uint8Array.from({ length: n }, () => { const u = d.r(); return u < split[0] ? 0 : u < split[0] + split[1] ? 1 : 2; }) }; };
if (typeof module !== "undefined") module.exports = { Canyon, SICK, PLAIN, ROUTE, POOL, people, WILD };
