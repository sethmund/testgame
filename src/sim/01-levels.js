// 120 years, half a month at a time. People age twice as fast as we do: every age here is a stage of life, not a birthday.
const LEVELS = ["Highlands", "Midlands", "Lowlands"],
  TICKS = 24,
  YEARS = 120,
  FAST = 2,
  FERT = 1.3;
const NAMES =
  "Oda Bram Hesk Marn Tole Ysa Corin Wick Della Ferrow Joss Anneke Pell Rusk Sable Tam Ulla Vane Edda Garrick Lorn Mirren Nils Orla Quill Reeve Sorrel Thane Una Wren".split(
    " ",
  );
const TEMPER = ["open-handed", "careful", "hard"];
function rng(S) {
  return () => {
    let a = (S.rs = (S.rs + 0x6d2b79f5) | 0);
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// what each level has that the others do not. Nothing comes from outside
const PAIRS = [
    [0, 1],
    [1, 2],
    [0, 2],
  ],
  CAUSES = ["Crowding", "Food", "Land", "Greed", "Sickness"],
  AMT = ["none", "some", "enough", "plenty"],
  SHARE = [0, 0.5, 0.9, 1.2],
  GAIN = [0, 1, 1.75, 2.2],
  PRICE = [0, 1, 2.1, 3.4];
const FLOW = {
  hm_o: [0, 1, "Ore"],
  hm_w: [0, 1, "Water when it is dry"],
  mh_m: [1, 0, "Tools and iron"],
  hl_w: [0, 2, "Water when it is dry"],
  lh_f: [2, 0, "Food"],
  ml_m: [1, 2, "Tools and iron"],
  ml_c: [1, 2, "Banks and drains"],
  lm_f: [2, 1, "Food"],
  lm_t: [2, 1, "Timber"],
  mh_l: [1, 0, "Lumber"],
  ml_l: [1, 2, "Lumber"],
};
const CUST9 = {
  hm_o: "Ore goes down to the Midlands. It is custom.",
  hm_w: "Water goes down to the Midlands in a dry year. It is custom.",
  mh_m: "The Midlands make the Highlands’ tools. It is custom.",
  hl_w: "The sluice opens for the Lowlands by the calendar. The Highlands no longer think of it as a favor.",
  lh_f: "The first cart always goes up the hill. It is custom.",
  ml_m: "The Midlands make the Lowlands’ tools. It is custom.",
  ml_c: "The Midlands dig the Lowlands’ drains. It is custom, and children say it to each other.",
  lm_f: "The Midlands are fed. It is custom.",
  lm_t: "Timber goes up to the saws. It is custom.",
  mh_l: "Boards go back up the hill. It is custom.",
  ml_l: "The Lowlands get their own trees back, flat. It is custom.",
};
const pairOf = (a, b) => PAIRS.findIndex((p) => p.includes(a) && p.includes(b)),
  clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const sore = (S, a, b, k, v) => {
    const g = S.G[a][b];
    g[k] = clampN(g[k] + v * S.mul.sore, 0, 60);
  },
  grudge = (S, a, b) => Math.min(100, S.scar[a][b] + S.G[a][b].reduce((x, y) => x + y, 0));
const ease = (S, a, b, f) => {
  S.G[a][b] = S.G[a][b].map((v) => v * f);
};
const months = (S, c, z) => (S.fd[z] / Math.max(1, c.z[z] * 0.9)) * 12;
