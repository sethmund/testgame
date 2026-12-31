const ROAD = [
  [
    "A family came in through the Lowlands. They had seen the smoke.",
    "Five more on the path. They keep asking if the river is always like that.",
    "A man has brought eleven sheep and the wrong sort of coat.",
  ],
  [
    "A woman on the path asked whether this was the last river. Nobody knew what to tell her.",
    "Three of them came in this week. They were nine when they left.",
    "Somebody has walked here from a town that people used to walk to.",
  ],
  [
    "They say you are the third river they tried.",
    "They had a key with them, for a house. They have hung it up.",
    "A boy came in by himself. He thinks he is eight.",
  ],
];
// everybody comes in at the bottom, where the walls are low. Most of them do not stay there
const ROADA = ["The Highlands", "The Midlands", "The Lowlands", "Some to each", "Send them back"],
  ROAD9 = [
    "They have brought a door with them.",
    "It has not rained where they were for four years.",
    "The oldest says there was a town. The rest of them look at the ground.",
    "They were twice as many at the last river.",
    "One of them can mend shoes. They would like you to know that first.",
    "They have named the baby after the place they left, so that there is still one.",
    "They have not asked for anything. They have sat down where you can see them.",
    "Somebody told them there was a river here. They do not know who.",
    "They all have the same coat. Nobody will say where the coats are from.",
    "There is a dog in charge of them, as far as anybody can tell.",
  ];
/* how each level is fixed for more people */
const fits9 = (S, c, z) => ({
  bed: Math.max(0, Math.floor(S.free[z] || 0)),
  work: Math.max(
    0,
    Math.round(
      z === 0 ? S.B.mine * 25 - c.w[0] : z === 1 ? wanted(S, c) + S.B.saw * 3 : S.B.farm * 33 + S.B.camp * 2.5 - c.w[2],
    ),
  ),
  mo: months(S, c, z),
});
function settle9(S, i, n) {
  const c = count(S),
    put = (z, m) => {
      if (m < 1) return;
      arrive(S, m, 0.4, z);
      const f = fits9(S, c, z),
        left = Math.max(0, m - f.bed) / m;
      trust(S, z, -Math.min(9, (26 * m) / Math.max(24, c.z[z])) * (0.35 + 0.65 * left));
      for (const b of [0, 1, 2]) if (b !== z) sore(S, z, b, 0, Math.min(8, (24 * m * left) / Math.max(30, c.z[z])));
    };
  if (i === 4) {
    S.name = Math.max(0.05, S.name - Math.min(0.3, 0.12 + n / 400));
    S.sent9 = (S.sent9 || 0) + n;
    tell(S, `${n} people went back up the path. One of them waved.`, "bad", 2);
    return;
  }
  if (i === 3) {
    const m = Math.floor(n / 3);
    put(0, m);
    put(1, n - 2 * m);
    put(2, m);
    S.name = Math.min(1, S.name + 0.05);
    tell(S, `${n} people, in three places. Some of them had been neighbors.`, "", 2);
    return;
  }
  put(i, n);
  S.name = Math.min(1, S.name + 0.05);
  tell(S, `${n} people have gone to live in the ${LEVELS[i]}.`, "", i);
}
function arrive(S, n, kids, to) {
  const r = S.r;
  for (let k = 0; k < n; k++) {
    const kid = r() < kids;
    S.ppl.push({
      a: kid ? r() * 12 : 17 + r() * 17,
      z: to ?? 2,
      f: r() < 0.5,
      im: kid ? r() < 0.3 : r() < 0.78,
      i: 0,
      road: to == null ? 1 : 0,
    });
  }
  S.tally.came += n;
  S.yr.came += n;
  sore(S, 2, 1, 0, Math.min(5, (30 * n) / Math.max(40, S.ppl.length)));
}
// the paths between levels are open, unless there is something about that you would rather they did not share
const way = (S, a, b) =>
  [
    [a, b],
    [b, a],
  ].every(([x, y]) => x === 2 || S.door.tr[x][y]);
const count1 = (S, z) => {
  let n = 0;
  for (const p of S.ppl) if (p.z === z) n++;
  return n;
};
const pyramid = (S) => {
  const b = Array.from({ length: 14 }, () => [0, 0, 0]);
  for (const p of S.ppl) b[Math.min(13, (p.a / 5) | 0)][p.z]++;
  return b;
};
const hutWell = (S) => Math.min(1, (S.B.w2 * 160) / Math.max(1, S.shk[2]));
