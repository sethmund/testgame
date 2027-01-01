// the engine inside the game against the one that was tested on its own: the same town, the same arrivals, two years
const fs = require("fs"), path = require("path"), dir = path.join(__dirname, "../src/sim"), mod = { exports: {} };
new Function("module", fs.readdirSync(dir).sort().map((f) => fs.readFileSync(path.join(dir, f), "utf8")).join("\n") + "\nmodule.exports.EPI=EPI")(mod);
const { EPI } = mod.exports, { Canyon, PLAIN, people } = require("./town.js");
const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
for (const k of ["moth", "glass", "thorn", "ember", "quick", "bell", "dregs", "third"]) {
  const g = [], l = [];
  for (let s = 1; s <= 15; s++) {
    const q = people(1500, s), T = Canyon({ ...q, bug: k, seed: s, demog: null }); T.seed(5); for (let i = 0; i < 720; i++) T.step(); l.push(T.cases / 1500);
    let u = s * 7919; const r = () => { u = (u + 0x6d2b79f5) >>> 0; let t = u; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const S = { t: 0, r, ppl: [...q.ages].map((a, i) => ({ a, z: q.lvl[i] })) }, had = new Set(); const all = S.ppl.slice();
    for (let i = 0; i < 5; i++) EPI.give(S, S.ppl[(r() * 1500) | 0], k);
    let n = 0; const before = new Map();
    for (S.t = 0; S.t < 48; S.t++) { EPI.day15(S, { ...PLAIN, load: [0, 0, 0], more: {} }, [k]); S.ppl = S.ppl.filter((p) => !p.dd); }
    for (const p of all) if (p.x?.[k]) had.add(p); g.push(had.size / 1500);
  }
  console.log(k.padEnd(7), "ever infected: on its own", (100 * med(l)).toFixed(0) + "%", "(counts repeats)", "in the game", (100 * med(g)).toFixed(0) + "%");
}
