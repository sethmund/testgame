// what each thing in a town does to each sickness: change in R (or in cases a year, for the ones no person gives you)
const { Canyon, SICK, PLAIN, ROUTE, people } = require("./town.js");
const near = { ...PLAIN }, M = [
  ["Everybody in a proper house", { rough: [0, 0, 0] }], ["Nobody in a proper house", { rough: [1, 1, 1] }], ["Half as many again to a room", { crowd: [1.35, 1.65, 1.35] }],
  ["Wells for everybody", { served: [1, 1, 1] }], ["Bath house", { bath: 1 }], ["Market", { market: 1 }], ["Sick beds for all", { beds: 1 }], ["Shun the sick", { shun: 1 }], ["Roads shut", { shut: 1 }],
  ["Pits buried nearby", { pits: 0 }], ["Pits carted far", { pits: 2 }], ["Filth doubled", { filth: 0.8 }], ["Line the pits", { lined: 1 }], ["Drains to the river", { pipe: 1 }], ["Straight out of the pits", { fresh: 1 }], ["Graves by the water", { graves: 0.5 }],
  ["Ditch the marsh", { ditch: 1 }], ["Nets", { nets: 1 }], ["Bank on the river", { bank: 1 }], ["Another floor on", { stack: 1 }], ["Build it properly", { brick: 1 }],
  ["Flood year", { sky: "flood" }], ["Drought year", { sky: "drought" }], ["Hungry year", { hunger: [0.4, 0.4, 0.4] }], ["Full barns", { months: 16 }],
  ["Lids on the pits", { lids: 1 }], ["Fire under the grain", { fire: 1 }], ["Shutters open", { shutters: 1 }], ["Hot irons in the barrel", { irons: 1 }], ["Hoops on the bins", { hoops: 1 }], ["Something damp on the fire", { damp: 1 }], ["Lantern by every gate", { lantern: 1 }], ["No courting", { court: 1 }],
];
const pop = people(1500), T = {}, out = []; for (const k in SICK) T[k] = Canyon({ ...pop, bug: k });
const wildIn = (k, m, p) => ROUTE[Object.keys(SICK[k].wild)[0]](m, p), sleep = (k, m) => (SICK[k].nap ? T[k].R(m) / T[k].R(PLAIN) / (T[k].R({ ...m, hunger: [0, 0, 0] }) / T[k].R(PLAIN)) : 1);
// measured in whichever level it changes most
for (const [n, c] of M) { const m = { ...PLAIN, ...c }; out.push([n, ...Object.keys(SICK).map((k) => { let best = 0; for (const p of [0, 1, 2]) { const b = SICK[k].R0 ? T[k].Rin(p) : wildIn(k, PLAIN, p); if (!b || (SICK[k].R0 && b < 0.25 * T[k].R())) continue; const v = ((SICK[k].R0 ? T[k].Rin(p, m) * sleep(k, m) : wildIn(k, m, p)) / b - 1) * 100; if (Math.abs(v) > Math.abs(best)) best = v; } return Math.round(best); })]); }
module.exports = { out, keys: Object.keys(SICK) };
if (require.main === module) { console.log("".padEnd(30), Object.keys(SICK).map((k) => k.slice(0, 6).padStart(6)).join("")); for (const r of out) console.log(r[0].padEnd(30), r.slice(1).map((v) => (v ? (v > 0 ? "+" : "") + v : ".").toString().padStart(6)).join("")); }
