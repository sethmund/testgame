/* the dead. Somebody has to say where, and it does not stop mattering once it is said */
const GRAVE = 240,
  seep = (S, p) => {
    let v = 0;
    if (p.x < 335) {
      v = 0.45;
      for (let i = 0; i < 12; i++)
        for (const d of [25, 50]) if (cell(p.x + Math.cos(i * 0.52) * d, p.y + Math.sin(i * 0.52) * d) === 6) v = 1;
    } else v = clampN(1 - Math.min(waterD(p.x, p.y), strD(p.x, p.y)) / 115, 0, 1);
    if (S.P.some((q) => /^w\d$/.test(q.k) && Math.hypot(q.x - p.x, q.y - p.y) < 46)) v = Math.min(1.2, v + 0.45);
    return v;
  };
const roomG = (S) => S.P.filter((p) => p.k === "grave" && (p.dead || 0) < GRAVE);
function dig(S, at) {
  if (!at || fit(S, "grave", at)) return false;
  S.P.push({ k: "grave", x: at.x, y: at.y, a: at.a || 0, id: ++S.pid, dead: 0 });
  S.B.grave++;
  S.pv++;
  S.wantG = 0;
  const g = S.P[S.P.length - 1],
    n = Math.min(GRAVE, Math.round(S.loose || 0));
  g.dead = n;
  S.loose = Math.max(0, (S.loose || 0) - n);
  return true;
}
function dead5(S, c, tk) {
  const T = S.tally,
    n = Object.keys(T).reduce((a, k) => a + (k === "born" || k === "came" ? 0 : T[k]), 0),
    d = Math.max(0, n - (S.dn ?? n));
  S.dn = n;
  S.fg = (S.fg || 0) * 0.984;
  for (const p of S.P) if (p.k === "grave" && p.dead) p.dead *= 0.9975;
  S.dsum = (S.dsum || 0) + d;
  if (!d) {
  } else if (S.pol.dead === 1) {
    let short = 0;
    for (const z of [0, 1, 2]) {
      const q = (d * c.z[z]) / Math.max(1, c.n),
        w = Math.min(S.Rw[z], q * 0.3);
      S.Rw[z] -= w;
      ac(S, z, "w", "Pyres", -w);
      short += q - w / 0.3;
      if (year(S) - (S.burnY ?? 0) < 14) trust(S, z, -Math.min(2, (26 * q) / Math.max(20, c.z[z])));
    }
    S.ash = (S.ash || 0) + d - short;
    S.loose = (S.loose || 0) + short;
    S.fg += (short / Math.max(30, c.n)) * 1.6;
  } else {
    let left = d;
    for (const g of S.pol.dead === 0 ? roomG(S) : []) {
      const v = Math.min(left, GRAVE - (g.dead || 0));
      g.dead = (g.dead || 0) + v;
      left -= v;
      S.fg += (v / Math.max(30, c.n)) * 3.2 * seep(S, g);
      if (!left) break;
    }
    S.loose = (S.loose || 0) + left;
    S.fg += (left / Math.max(30, c.n)) * 2.4;
  }
  S.fg = Math.min(1.1, S.fg);
  if (tk === 11 && S.sky === "flood") {
    const w = S.P.filter((p) => p.k === "grave" && p.x > 760 && p.dead > 8 && waterD(p.x, p.y) < 75);
    if (w.length) {
      const v = w.reduce((a, p) => a + p.dead, 0);
      for (const p of w) p.dead = Math.round(p.dead * 0.55);
      S.fg = Math.min(1.1, S.fg + 0.45);
      note(
        S,
        2,
        "What they put by the river",
        `The bank went in the night and took the end of the burying ground with it. There were ${Math.round(v)} people in it. The ones downstream are being very quiet about their soup.`,
        2,
        "bad",
        "",
      );
      [1, 2].forEach((z) => trust(S, z, -6));
      hurt(S, 2, 1, 4, 10);
    }
  }
}
