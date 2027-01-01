/* pictures for the cards, drawn as they are needed. The same town gets the same picture, and what is in it comes from what happened there */
const INK = (() => {
  const K = "#1b2432",
    C = "#f1f2ec";
  let s = 7,
    o = "",
    id = 0;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647,
    J = (a) => (R() - 0.5) * a,
    f = (n) => (+n).toFixed(1);
  // a line by a hand that shakes a little. z closes it
  const P = (p, w = 1.2, fill = "none", z = 0, j = 1.1) => {
    const q = [];
    for (let i = 0; i < p.length - (z ? 0 : 1); i++) {
      const a = p[i],
        b = p[(i + 1) % p.length],
        n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 11));
      for (let k = 0; k < n; k++)
        q.push([a[0] + ((b[0] - a[0]) * k) / n + J(j), a[1] + ((b[1] - a[1]) * k) / n + J(j)]);
    }
    if (!z) q.push(p[p.length - 1]);
    o += `<path d="M${q.map((v) => `${f(v[0])} ${f(v[1])}`).join("L")}${z ? "Z" : ""}" fill="${fill}" stroke="${K}" stroke-width="${f(w)}"/>`;
  };
  // shading: gap between strokes, and the way they lean
  const H = (p, gap, ang, w = 0.7) => {
    const c = `ink${id++}`,
      x = p.map((v) => v[0]),
      y = p.map((v) => v[1]),
      x0 = Math.min(...x),
      x1 = Math.max(...x),
      y0 = Math.min(...y),
      y1 = Math.max(...y),
      m = [(x0 + x1) / 2, (y0 + y1) / 2],
      r = Math.hypot(x1 - x0, y1 - y0) / 2,
      ca = Math.cos(ang),
      sa = Math.sin(ang);
    o += `<clipPath id="${c}"><path d="M${p.map((v) => v.join(" ")).join("L")}Z"/></clipPath><g clip-path="url(#${c})">`;
    for (let t = -r; t < r; t += gap * (0.7 + R() * 0.6)) {
      const a = -r + R() * 5,
        b = r * (R() < 0.25 ? R() : 1);
      P(
        [
          [m[0] - sa * t + ca * a, m[1] + ca * t + sa * a],
          [m[0] - sa * t + ca * b, m[1] + ca * t + sa * b],
        ],
        w * (0.7 + R() * 0.6),
        "none",
        0,
        0.7,
      );
    }
    o += "</g>";
  };
  const S1 = (d, w, c = K) => (o += `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`),
    F = (d, c = K, w = 0) => (o += `<path d="${d}" fill="${c}" stroke="${K}" stroke-width="${w}"/>`),
    O = (x, y, r, c = K, w = 0) =>
      (o += `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${c}" stroke="${K}" stroke-width="${w}"/>`),
    box = (x, y, w, h) => [
      [x, y],
      [x, y - h],
      [x + w, y - h],
      [x + w, y],
    ],
    grass = (n, x0, x1, y0, y1, h = 4) => {
      for (let i = 0; i < n; i++) {
        const x = x0 + R() * (x1 - x0),
          y = y0 + R() * (y1 - y0);
        S1(`M${f(x)} ${f(y)}q${f(J(4))} ${f(-h)} ${f(J(8))} ${f(-h * (1 + R()))}`, 0.8);
      }
    },
    clouds = (n) => {
      for (let i = 0; i < n; i++) S1(`M${f(i * 52 + J(16))} ${f(20 + J(18))}q18 -9 36 0t30 -2`, 1);
    };
  // people: nobody has a face
  const folk = (x, y, k, d) => {
    o += `<g transform="translate(${f(x)} ${f(y)}) scale(${k})">`;
    d();
    o += "</g>";
  };
  const DRAW = {
    // the graves from last time, with the grass up to their necks, and somebody taking the sick beds down behind them
    quiet(g) {
      clouds(7);
      P([[0, 92], [70, 74], [140, 86], [220, 66], [290, 78], [340, 70]], 1.4);
      H([[220, 66], [290, 78], [340, 70], [340, 112], [240, 108]], 4, 1.1, 0.7);
      P([[0, 122], [120, 117], [230, 121], [340, 115], [340, 232], [0, 232]], 1.5, C, 1);
      const b = box(128, 148, 176, 50),
        r = [[118, 101], [140, 72], [292, 70], [314, 101]];
      P(b, 1.7, C, 1);
      H(box(250, 148, 54, 50), 3, 1.3, 0.8);
      P(r, 1.8, C, 1);
      H(r, 3, 1.25, 0.9);
      // where the roof has gone
      F("M176 100L184 73L222 72L226 100Z", C, 1.6);
      for (const x of [186, 197, 208, 218]) S1(`M${x} 100L${x + 2} 73`, 1.8);
      S1("M178 87H224", 1.2);
      for (const x of [142, 166, 226, 270]) P(box(x, 128, 13, 16), 1.4, x === 166 ? K : C, 1, 0.5);
      P(box(196, 148, 17, 30), 1.4, K, 1, 0.5);
      // the ladder, and the man on it
      S1("M160 151L181 88M168 152L189 89", 1.8);
      for (let i = 1; i < 9; i++) S1(`M${f(160 + i * 2.35)} ${f(151 - i * 7)}l8 1`, 1.2);
      folk(180, 112, 0.62, () => {
        S1("M-3 0L-6 16M4 0L4 15", 5);
        F("M-8 4Q-10 -22 1 -26Q12 -24 9 4Z");
        O(3, -32, 6.4);
        S1("M5 -20L20 -28L30 -34", 4);
        S1("M22 -44L44 -24", 4.5, K);
      });
      // planks, stacked
      for (let i = 0; i < 5; i++) P(box(98 + J(4), 150 - i * 4, 44, 4), 1.1, C, 1, 0.6);
      // graves
      const n = g.graves,
        at = [];
      for (let i = 0; i < n; i++) at.push([18 + ((i * 47 + 13 * (i >> 2)) % 300) + J(12), 170 + (i % 4) * 14 + J(4)]);
      at.sort((a, b2) => a[1] - b2[1]);
      for (const [x, y] of at) {
        const k = 0.7 + (y - 165) / 90,
          l = J(16);
        o += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(l)}) scale(${f(k)})">`;
        F("M-9 0V-17Q-9 -26 0 -26Q9 -26 9 -17V0Z", C, 1.7);
        S1("M3 -3V-22M6 -3V-19", 0.8);
        S1("M-5 -16h6M-5 -12h5", 0.9);
        o += "</g>";
        grass(9, x - 14 * k, x + 14 * k, y + 1, y + 4, 9 * k);
      }
      // two children who have never been told what it is for
      folk(292, 206, 1, () => {
        F("M-12 14V-12Q-12 -22 0 -22Q12 -22 12 -12V14Z", C, 1.8);
        H(box(3, 14, 9, 32), 2.6, 1.3, 0.8);
        F("M-7 -20Q-7 -40 1 -42Q9 -40 9 -20Z");
        O(1, -48, 6.4);
        S1("M-3 -21L-6 -6M5 -21L6 -5", 4);
        S1("M6 -36L18 -44", 3);
      });
      S1("M310 162Q322 120 300 52", 0.8);
      F("M300 52L288 36L297 20L311 35Z", C, 1.6);
      S1("M297 20L300 52M288 36L311 35", 0.8);
      S1("M300 52q8 8 2 15t3 14", 1);
      for (const [x, y] of [[301, 61], [304, 72]]) S1(`M${x - 3} ${y - 2}l7 4M${x + 4} ${y - 2}l-7 4`, 1.1);
      grass(46, 4, 336, 160, 231, 5);
    },
    // it is still in one house. Everybody else has shopping to do
    still(g) {
      H([[0, 0], [340, 0], [340, 34], [180, 44], [0, 36]], 3.4, -0.06, 0.8);
      P([[0, 150], [340, 147], [340, 232], [0, 232]], 1.5, C, 1);
      const home = (x, w, h, sick) => {
        P(box(x, 150, w, h), 1.8, C, 1);
        const r = [[x - 7, 150 - h + 3], [x + w * 0.48, 150 - h - 34], [x + w + 7, 150 - h + 3]];
        P(r, 1.9, C, 1);
        H(r, sick ? 2.2 : 3.2, 0.95, 1);
        if (sick) H(box(x, 150, w, h), 2.8, 1.4, 0.8);
      };
      home(6, 82, 66, 0);
      home(250, 84, 62, 0);
      home(112, 116, 78, 1);
      for (const [x, y] of [[20, 118], [266, 120]]) {
        P(box(x, y, 20, 20), 1.6, C, 1, 0.5);
        S1(`M${x + 10} ${y}v-20M${x} ${y - 10}h20`, 1);
        F(`M${x - 2} ${y}h24l-2 7h-20Z`, C, 1.3);
        for (let i = 0; i < 4; i++) O(x + 2 + i * 5.5, y - 2, 2.6);
      }
      P(box(56, 150, 19, 38), 1.6, K, 1, 0.5);
      P(box(304, 150, 18, 36), 1.6, K, 1, 0.5);
      // the window
      P(box(126, 134, 54, 38), 2.2, C, 1, 0.5);
      F("M130 134V122Q132 117 142 117L176 122V134Z");
      O(137, 114, 5.2);
      F("M160 133Q158 112 166 110Q174 112 173 133Z");
      O(166, 104, 5);
      S1("M162 116L148 117", 2.6);
      // the door, and the chalk on it
      P(box(192, 150, 24, 48), 1.8, K, 1, 0.5);
      for (let i = 0; i < Math.min(12, g.marks); i++) {
        const x = 196 + (i % 5) * 3.4,
          y = 110 + Math.floor(i / 5) * 11;
        S1(`M${f(x + J(0.8))} ${y}l${f(J(1.2))} 7`, 1.2, C);
      }
      // the street
      for (let i = 0; i < 34; i++) S1(`M${f(R() * 330)} ${f(158 + R() * 72)}q6 -2 ${f(8 + R() * 12)} 0`, 0.8);
      H([[24, 212], [320, 210], [320, 219], [24, 221]], 2.8, 0, 0.6);
      // two who are looking the other way
      folk(66, 214, 1.05, () => {
        F("M-14 0L-7 -34Q-4 -42 3 -42Q10 -41 11 -33L17 0Q2 5 -14 0Z");
        O(1, -50, 7);
        F("M-9 -53Q-9 -61 0 -61Q8 -60 9 -52L3 -55L-3 -47Z", C, 1.4);
        S1("M8 -34L18 -22L26 -21", 4);
        F("M18 -21H35L32 -9H21Z", C, 1.6);
        S1("M20 -21Q27 -36 33 -21", 1.4);
        S1("M21 -16h12M22 -12h10", 0.8);
      });
      folk(114, 216, 1.1, () => {
        S1("M-4 -18L-9 0M4 -18L10 0", 5.5);
        F("M-9 -14Q-11 -40 1 -43Q13 -41 11 -14Z");
        O(3, -50, 6.6);
        F("M-9 -52L-4 -54Q-4 -62 4 -61Q11 -60 10 -53L16 -51Z", C, 1.4);
        S1("M-6 -34L-17 -25L-16 -18", 4);
      });
      // and one with a hand up to the side of her face
      folk(256, 212, 1.08, () => {
        F("M-15 0L-8 -34Q-6 -42 2 -42Q9 -41 10 -33L15 0Q0 5 -15 0Z");
        O(2, -50, 7);
        S1("M-6 -34L-15 -42L-8 -52", 4.2);
        S1("M8 -32L15 -20", 4);
        folk(26, 0, 0.62, () => {
          F("M-13 0L-7 -30Q0 -38 7 -30L13 0Z");
          O(0, -42, 8);
          S1("M-7 -28L-16 -34", 5);
        });
      });
    },
  };
  return (k, g, seed = 7) => {
    s = (Math.abs(seed | 0) % 90000) * 16807 + 11;
    o = "";
    DRAW[k](g);
    return `<svg class="ink" viewBox="0 0 340 232" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><rect width="340" height="232" fill="${C}"/>${o}</svg>`;
  };
})();
// which questions have a picture, and what of this town goes in it
const PICS = {
  forget: () => {
    const m = S.marks[S.marks.length - 1];
    return INK(
      S.stay ? "still" : "quiet",
      { graves: clampN(Math.round((m ? m.dead : 30) / 9), 4, 15), marks: S.stay ? 1 + S.stay.dead : 0 },
      S.t + 7,
    );
  },
};
