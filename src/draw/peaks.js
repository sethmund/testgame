// The high mountains the river comes out of.
import { INK } from "./pixels.js";
import { H, W, alpine, hash, lev, soft } from "../sim/land.js";
import { P } from "../ui/state.js";

/* one mountain: foot x and y, height, half width. Back ones first */
const PEAKS = (() => {
  const l = [];
  for (let row = 0; row < 13; row++)
    for (let col = -1; col < 10; col++) {
      const h = (n) => hash(row * 31 + n, col * 17 + n * 7),
        x = col * 5.6 + (row % 2) * 2.8 + (h(1) - 0.5) * 2.6,
        y = 3.4 + row * 2.7 + (h(2) - 0.5) * 1.4,
        a = alpine(x, y);
      if (y > H || lev(Math.max(0, Math.min(W - 0.1, x)), y) < 4 || a < 0.25 + h(3) * 0.3) continue;
      const tall = (5.4 + h(4) * 3.8) * (0.45 + 0.55 * a);
      l.push({ x, y, h: tall, w: tall * (0.52 + h(5) * 0.16), id: row * 40 + col });
    }
  return l.sort((a, b) => a.y - b.y);
})();

const LIT = ["#a3a2b0", "#9695a5", "#8b8a9b"];
const DIM = ["#6d6b7d", "#605e70", "#555366"];

export function peaks(x) {
  const N = 4,
    C = P / N,
    open = new Uint8Array(W * N * H * N);
  for (let j = 0; j < 46 * N; j++)
    for (let i = 0; i < W * N; i++) open[j * W * N + i] = lev((i + 0.5) / N, (j + 0.5) / N) >= 4 ? 1 : 0;
  const px = (c, i, j) => {
    if (i < 0 || j < 0 || i >= W * N || j >= H * N || !open[j * W * N + i]) return;
    x.fillStyle = c;
    x.fillRect(i * C, j * C, C, C);
  };
  for (const p of PEAKS) {
    const top = Math.round((p.y - p.h) * N),
      foot = Math.round(p.y * N),
      base = Math.round(p.w * 0.26 * N);
    for (let j = top; j <= foot + base; j++) {
      const t = Math.min(1, (j - top) / (foot - top)),
        rough = (n) => (soft(j * 0.55 + n * 9, p.id * 3.7) - 0.5) * 2,
        half = p.w * N * Math.pow(t, 0.86) + 0.5,
        a = Math.round(p.x * N - half + rough(1) * t * 2.4),
        b = Math.round(p.x * N + half + rough(2) * t * 2.4),
        ridge = p.x * N + rough(3) * 2.2 * t + Math.sin(t * 9 + p.id) * t * 1.6;
      for (let i = a; i <= b; i++) {
        const lit = i < ridge,
          n = hash(i, j),
          // it comes down to the ground in a curve, and falls to bits at the bottom
          u = Math.min(1, Math.abs(i - p.x * N) / (p.w * N)),
          under = foot + base * Math.sqrt(1 - u * u) - base * 0.45 + rough(4) * 1.5 - j;
        if (under < 0) {
          if (under > -5 && n < 0.3 + under * 0.05) px(n < 0.12 ? "#8b8a9b" : "#6d6b7d", i, j);
          continue;
        }
        const snow = t < 0.36 + 0.1 * Math.sin(i * 1.3 + p.id) + (lit ? 0.07 : -0.03) && p.h > 3.6,
          s = n < 0.16 ? 1 : n < 0.3 ? 2 : 0;
        px(
          i === a || i === b || under < 1
            ? INK
            : snow
              ? lit
                ? n < 0.12
                  ? "#dfe7ef"
                  : "#f3f6fa"
                : n < 0.2
                  ? "#a9b7cc"
                  : "#bccadb"
              : (lit ? LIT : DIM)[(i + j * 2 + p.id) % 9 === 0 ? 2 : s],
          i,
          j,
        );
      }
    }
  }
}
