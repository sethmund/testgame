/* One disease engine for every sickness. Each person is in one state: S, E, I, C (carrier), R or V, and the dead are counted.
   Days, not half months. Nothing in here knows what game it is in. */
const S_ = 0, E_ = 1, I_ = 2, C_ = 3, R_ = 4, V_ = 5;
const CUT = [0, 1, 5, 10, 15, 20, 30, 45, 60]; // lower edge of each age group
const A = CUT.length;
const ageOf = (a) => { let g = A - 1; while (a < CUT[g]) g--; return g; };
// how many people of any age somebody of this age meets, relative to a grown adult. Synthetic: to be swapped for survey data
const MEETS = [0.5, 0.9, 1.7, 1.9, 1.6, 1.1, 1, 0.9, 0.6];
function dice(seed) {
  let s = seed >>> 0 || 1;
  const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185307 * r());
  // whole days from an Erlang distribution: shape 1 is the textbook exponential, higher is closer to everybody taking the same time
  const erlang = (mean, k) => { let x = 0; for (let i = 0; i < k; i++) x -= Math.log(1 - r()); return (x * mean) / k; };
  const binom = (n, p) => {
    if (n <= 0 || p <= 0) return 0;
    if (p >= 1) return n;
    if (p > 0.5) return n - binom(n, 1 - p);
    if (n * p > 40) return Math.max(0, Math.min(n, Math.round(n * p + gauss() * Math.sqrt(n * p * (1 - p)))));
    // jump straight from one success to the next
    let k = -1, c = 0; const q = Math.log(1 - p);
    for (;;) { k += 1 + Math.floor(Math.log(1 - r()) / q); if (k >= n) return c; c++; }
  };
  return { r, erlang, binom };
}
/* pathogen: R0, lat:[days,shape], inf:[days,shape], wane: years or 0, cfr(age), carry(age), carrier: infectiousness of a carrier against an acute case,
   water: share of R0 that goes through water, linger: days it lasts there, season:{a,day} */
function Town({ ages, patch, P = 1, leak = 0.1, seed = 1, assort = 0.35, mix = 1, bug, demog }) {
  const d = dice(seed), K = A * P, T = { day: 0, W: new Float64Array(P), cases: 0, dead: 0, log: [], byAge: new Float64Array(A), deadAge: new Float64Array(A) };
  let n = ages.length;
  const cap = Math.ceil(n * (demog ? 1.6 : 1)) + 16, age = new Float64Array(cap), st = new Uint8Array(cap), pa = new Uint8Array(cap), pos = new Int32Array(cap), id = new Int32Array(cap);
  let nid = 0;
  const due = new Map(), where = new Map();
  for (let i = 0; i < n; i++) { age[i] = ages[i]; pa[i] = patch ? patch[i] : 0; id[i] = nid++; where.set(id[i], i); }
  let N, sus, inf, M, beta = 0;
  const grp = (i) => pa[i] * A + (mix ? ageOf(age[i]) : 0);
  function regroup() {
    N = new Float64Array(K); inf = new Float64Array(K); sus = Array.from({ length: K }, () => []);
    for (let i = 0; i < n; i++) { const g = grp(i); N[g]++; if (st[i] === S_) { pos[i] = sus[g].length; sus[g].push(i); } else if (st[i] === I_) inf[g]++; else if (st[i] === C_) inf[g] += bug.carrier; }
    // who meets whom. Some of it is with their own age, the rest is with anybody, in proportion to how much they get about
    const tot = Array.from({ length: P }, (_, p) => { let t = 0; for (let a = 0; a < A; a++) t += (mix ? MEETS[a] : 1) * N[p * A + a]; return t || 1; });
    M = Array.from({ length: K }, (_, g) => Float64Array.from({ length: K }, (_, h) => {
      const p = (g / A) | 0, q = (h / A) | 0, a = g % A, b = h % A, ma = mix ? MEETS[a] : 1, mb = mix ? MEETS[b] : 1, w = P === 1 ? 1 : p === q ? 1 - leak : leak / (P - 1);
      return ma * w * ((1 - (mix ? assort : 0)) * mb * N[h] / tot[q] + (mix && a === b ? assort : 0));
    }));
  }
  // the next-generation matrix's largest eigenvalue, which is what R0 is
  function rho(x) {
    let v = new Float64Array(K).fill(1), l = 0;
    for (let it = 0; it < 200; it++) {
      const w = new Float64Array(K);
      for (let g = 0; g < K; g++) { let t = 0; for (let h = 0; h < K; h++) if (N[h]) t += (M[g][h] * v[h] * (x ? x[g] : N[g])) / N[h]; w[g] = t; }
      l = Math.max(...w); if (!l) return 0; for (let g = 0; g < K; g++) v[g] = w[g] / l;
    }
    return l;
  }
  function tune() { beta = (bug.R0 * (1 - (bug.water || 0))) / (bug.inf[0] * rho()); }
  const at = (day, i, what) => { const k = Math.max(T.day + 1, Math.round(day)); let a = due.get(k); if (!a) due.set(k, (a = [])); a.push(id[i], what); };
  const unsus = (i, g) => { const L = sus[g], j = L.pop(); if (j !== i) { L[pos[i]] = j; pos[j] = pos[i]; } };
  const resus = (i) => { const g = grp(i); st[i] = S_; pos[i] = sus[g].length; sus[g].push(i); };
  function expose(i, g) { unsus(i, g); st[i] = E_; T.cases++; T.byAge[ageOf(age[i])]++; at(T.day + d.erlang(...bug.lat), i, I_); }
  function gone(i) { // swap the last one into the hole
    const g = grp(i); if (st[i] === S_) unsus(i, g); else if (st[i] === I_) inf[g]--; else if (st[i] === C_) inf[g] -= bug.carrier; N[g]--; where.delete(id[i]);
    const j = --n; if (j !== i) { if (st[j] === S_) { sus[grp(j)][pos[j]] = i; pos[i] = pos[j]; } age[i] = age[j]; st[i] = st[j]; pa[i] = pa[j]; id[i] = id[j]; where.set(id[i], i); }
  }
  function add(a, p, s) { if (n >= cap) return; const i = n++; age[i] = a; pa[i] = p; st[i] = s; id[i] = nid++; where.set(id[i], i); const g = grp(i); N[g]++; if (s === S_) { pos[i] = sus[g].length; sus[g].push(i); } }
  T.step = () => {
    const day = ++T.day;
    const ev = due.get(day);
    if (ev) { due.delete(day); for (let k = 0; k < ev.length; k += 2) {
      const i = where.get(ev[k]), to = ev[k + 1]; if (i === undefined) continue;
      const g = grp(i);
      if (to === I_ && st[i] === E_) { st[i] = I_; inf[g]++; at(day + d.erlang(...bug.inf), i, R_); }
      else if (to === R_ && st[i] === I_) { inf[g]--; st[i] = R_; const a = age[i];
        if (d.r() < bug.cfr(a)) { T.dead++; T.deadAge[ageOf(a)]++; gone(i); continue; }
        if (bug.carry && d.r() < bug.carry(a)) { st[i] = C_; inf[g] += bug.carrier; continue; }
        if (bug.wane) at(day + d.erlang(bug.wane * 365, 2), i, S_); }
      else if (to === S_ && st[i] === R_) resus(i);
    } }
    const sea = bug.season ? 1 + bug.season.a * Math.cos(((day - bug.season.day) / 365) * 6.2831853) : 1;
    let fresh = 0; const hit = [];
    if (bug.water) for (let p = 0; p < P; p++) { let sh = 0; for (let a = 0; a < A; a++) sh += inf[p * A + a]; T.W[p] += sh - T.W[p] / bug.linger; }
    for (let g = 0; g < K; g++) { const m = sus[g].length; if (!m) continue; let l = 0; for (let h = 0; h < K; h++) if (inf[h] > 0) l += (M[g][h] * inf[h]) / N[h]; l *= beta;
      if (bug.water) { const p = (g / A) | 0; let t = 0; for (let a = 0; a < A; a++) t += N[p * A + a]; l += (bug.R0 * bug.water * T.W[p]) / (bug.inf[0] * bug.linger * t); }
      if (l > 0) { const x = d.binom(m, 1 - Math.exp(-l * sea)); if (x) hit.push([g, x]); } }
    for (const [g, x] of hit) for (let k = 0; k < x; k++) { expose(sus[g][(d.r() * sus[g].length) | 0], g); fresh++; }
    if (demog && day % 30 === 0) {
      for (let i = n - 1; i >= 0; i--) if (d.r() < 1 - Math.exp(-demog.die(age[i]) * 30 / 365)) gone(i);
      for (let i = 0; i < n; i++) age[i] += 30 / 365;
      const b = d.binom(Math.round(n), demog.born * 30 / 365); for (let k = 0; k < b; k++) add(0, pa[(d.r() * n) | 0], S_);
      regroup();
    }
    T.fresh = fresh; return fresh;
  };
  T.seed = (k = 1) => { for (let j = 0; j < k; j++) { const G = []; sus.forEach((L, g) => L.length && G.push(g)); let u = d.r() * G.reduce((a, g) => a + sus[g].length, 0), g = G[0]; for (const q of G) { u -= sus[q].length; g = q; if (u < 0) break; } expose(sus[g][(d.r() * sus[g].length) | 0], g); } };
  T.set = (f) => { for (let i = 0; i < n; i++) st[i] = f(age[i], d.r) ? V_ : S_; regroup(); };
  T.count = () => { const c = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) c[st[i]]++; return c; };
  T.live = () => { const c = T.count(); return c[E_] + c[I_]; };
  T.Rt = () => { const x = Float64Array.from({ length: K }, (_, g) => sus[g].length); return beta * bug.inf[0] * rho(x); };
  Object.defineProperty(T, "n", { get: () => n });
  T.R0 = () => beta * bug.inf[0] * rho();
  regroup(); tune();
  return T;
}
const BUGS = {
  measles: { R0: 15, lat: [8, 8], inf: [8, 8], wane: 0, cfr: (a) => (a < 1 ? 0.06 : a < 5 ? 0.04 : a < 20 ? 0.01 : 0.02) },
  typhoid: { R0: 2.8, lat: [14, 4], inf: [28, 2], wane: 2, cfr: () => 0.1, carry: (a) => (a < 20 ? 0.005 : a < 45 ? 0.03 : 0.08), carrier: 0.1, water: 0.5, linger: 21 },
};
// before anybody could do much about it: a quarter of the children gone by five, and few over sixty
const OLD = { die: (a) => (a < 1 ? 0.17 : a < 5 ? 0.025 : a < 15 ? 0.005 : a < 45 ? 0.01 : 0.01 * Math.exp((a - 45) * 0.075)), born: 0.036 };
function crowd(n, seed = 3, dm = OLD) { const d = dice(seed), L = [1]; let c = 1; for (let a = 1; a < 95; a++) L.push((c *= Math.exp(-dm.die(a - 1)))); const t = L.reduce((x, y) => x + y); return Float64Array.from({ length: n }, () => { let u = d.r() * t, a = 0; while ((u -= L[a]) > 0 && a < 94) a++; return a + d.r(); }); }
if (typeof module !== "undefined") module.exports = { Town, BUGS, OLD, crowd, dice, CUT, ageOf };
