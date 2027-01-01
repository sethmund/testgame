const { Town, BUGS, OLD, crowd, CUT } = require("./epi.js");
const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
{ let t = 0, N = 2000; for (let s = 1; s <= N; s++) { const T = Town({ ages: crowd(1000), mix: 0, seed: s + 999, bug: { ...BUGS.measles, R0: 2, inf: [8, 1], cfr: () => 0 } }); T.seed(1); while (T.live() && T.cases < 100) T.step(); if (T.cases >= 100) t++; } console.log("take-off, 2000 runs:", (t / N).toFixed(3), "theory .5"); }
const stay = (k, n, yrs, runs, o = {}) => { const y = []; let still = 0; for (let s = 1; s <= runs; s++) { const T = Town({ ages: crowd(n, s), seed: s, bug: { ...BUGS[k], ...o.bug }, demog: OLD });
  if (k === "measles") T.set((a, r) => r() < 1 - Math.exp(-a / 2.2)); T.seed(Math.max(5, Math.round(n * 0.0008)));
  const carr = () => T.count()[3]; while (T.day < yrs * 365 && (T.live() || carr())) T.step(); if (T.live() || carr()) still++; y.push(T.day / 365); }
  return `gone by year ${yrs}: ${runs - still}/${runs}, median years it lasted ${med(y).toFixed(1)}`; };
for (const [n, r] of [[2000, 30], [20000, 12], [100000, 6], [400000, 3]]) console.log("measles", n, stay("measles", n, 10, r));
console.log("typhoid 2000, carriers", stay("typhoid", 2000, 40, 20));
console.log("typhoid 2000, no carriers", stay("typhoid", 2000, 40, 20, { bug: { carry: null } }));
console.log("typhoid 500, carriers", stay("typhoid", 500, 40, 20));
// curves
const out = {}; for (const k of ["measles", "typhoid"]) { const T = Town({ ages: crowd(2000), seed: 4, bug: BUGS[k] }); T.seed(3); const L = []; const D = k === "measles" ? 90 : 540, st = k === "measles" ? 3 : 15; for (let d = 0; d <= D; d++) { if (d % st === 0) { const c = T.count(); L.push([d, c[0], c[1], c[2], c[3], c[4], T.dead]); } T.step(); } out[k] = L; console.log(k, "ill", T.cases, "dead", T.dead, "carriers", T.count()[3], "cases by age", CUT.map((a, i) => a + "+:" + T.byAge[i]).join(" ")); }
for (const k in out) console.log(k, JSON.stringify(out[k].filter((_, i) => i % 2 === 0)));
