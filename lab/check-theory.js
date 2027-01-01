const { Town, BUGS, OLD, crowd, CUT } = require("./epi.js");
const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const over = (T, max = 4000) => { while (T.live() && T.day < max) T.step(); return T; };
const fs = (R) => { let z = 0.9; for (let i = 0; i < 500; i++) z = 1 - Math.exp(-R * z); return z; };
console.log("A final size, everybody mixing evenly (theory / engine)");
for (const R0 of [1.5, 2, 3, 6]) { const r = []; for (let s = 1; s <= 12; s++) { const T = Town({ ages: crowd(20000), mix: 0, seed: s, bug: { ...BUGS.measles, R0, cfr: () => 0 } }); T.seed(30); r.push(over(T).cases / 20000); } console.log("  R0", R0, fs(R0).toFixed(3), mean(r).toFixed(3)); }
console.log("B secondary cases from one case, never-exposed town, ages mixing");
for (const k of ["measles", "typhoid"]) { const ag = crowd(20000); const b = { ...BUGS[k], lat: [9999, 50], carry: null }; let tot = 0, runs = 60; const T0 = Town({ ages: ag, bug: BUGS[k] });
  // typical case is weighted by the eigenvector; use growth of generations instead: Rt at the start
  console.log("  ", k, "asked", BUGS[k].R0, "contact part by eigenvalue", T0.R0().toFixed(2), "water part", (BUGS[k].R0 * (BUGS[k].water || 0)).toFixed(2)); }
console.log("C epidemic take-off chance from one case, R0 2 (theory 1-1/R0^k between .5 and 1)");
{ let t = 0; for (let s = 1; s <= 300; s++) { const T = Town({ ages: crowd(3000), mix: 0, seed: s, bug: { ...BUGS.measles, R0: 2, inf: [8, 1], cfr: () => 0 } }); T.seed(1); if (over(T).cases > 300) t++; } console.log("   exponential: theory .50, engine", (t / 300).toFixed(2)); }
console.log("D measles in 2,000: nobody immune"); { const c = [], dd = [], l = []; let T; for (let s = 1; s <= 20; s++) { T = Town({ ages: crowd(2000), seed: s, bug: BUGS.measles }); T.seed(3); over(T); c.push(T.cases / 2000); dd.push(T.dead); l.push(T.day); } console.log("   ill", mean(c).toFixed(2), "dead", med(dd), "days", med(l)); }
console.log("   vaccinated share -> median cases of 2,000, share of runs over 20 cases (threshold 1-1/15 = .933)");
for (const v of [0.7, 0.8, 0.9, 0.95]) { const c = []; for (let s = 1; s <= 60; s++) { const T = Town({ ages: crowd(2000), seed: s, bug: BUGS.measles }); T.set((a, r) => r() < v); T.seed(3); c.push(over(T).cases); } console.log("  ", v, med(c), (c.filter((x) => x > 20).length / 60).toFixed(2)); }
console.log("E demography on its own"); { const T = Town({ ages: crowd(5000), seed: 1, bug: BUGS.measles, demog: OLD }); for (let i = 0; i < 365 * 20; i++) T.step(); console.log("   5000 ->", T.n); }
