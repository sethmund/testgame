// The high mountains. Big flat faces, light from the left, and nothing on them that is not a shape.
import { INK } from "./pixels.js";
import { W, alpine, hash, lev } from "../sim/land.js";
import { P } from "../ui/state.js";

const CELLS = 4;
/* how far back from the edge of the canyon a mountain has to stand, in cells */
const CLEAR = 5;

/* where there is room for one: up on the rock, and away from the edge of it */
const ROOM = (() => {
  const w = W * CELLS,
    h = 46 * CELLS,
    far = new Uint8Array(w * h).fill(99);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) if (lev((i + 0.5) / CELLS, (j + 0.5) / CELLS) < 4) far[j * w + i] = 0;
  for (const s of [1, -1])
    for (let q = 0; q < w * h; q++) {
      const k = s > 0 ? q : w * h - 1 - q,
        i = k % w;
      if (s > 0 ? i > 0 : i < w - 1) far[k] = Math.min(far[k], far[k - s] + 1);
      const up = k - s * w;
      if (up >= 0 && up < w * h) far[k] = Math.min(far[k], far[up] + 1);
    }
  return (x, y) => {
    const i = Math.floor(x * CELLS),
      j = Math.floor(y * CELLS);
    // off the map on either side there is only more of it
    if (j < 0) return true;
    return j < h && far[j * w + Math.max(0, Math.min(w - 1, i))] >= CLEAR;
  };
})();

/* does the whole of it stand on rock */
const fits = (x, y, h, w) => {
  for (let q = 0; q <= 8; q++) {
    const t = q / 8;
    for (const e of [-1, -0.5, 0, 0.5, 1]) if (!ROOM(x + e * w * t, y - h * (1 - t))) return false;
  }
  return ROOM(x - w * 0.7, y + 0.5) && ROOM(x, y + 0.9) && ROOM(x + w * 0.7, y + 0.5);
};

/* the biggest ones first, wherever they fit, then smaller ones in the gaps. x and y are the middle of the foot */
const PEAKS = (() => {
  const l = [];
  let id = 0;
  for (const [tall, apart] of [
    [9.6, 6.2],
    [7.2, 4.6],
    [5, 3.3],
    [3.2, 2.3],
  ])
    for (let n = 0; n < 900; n++) {
      const x = hash(n, tall * 10) * (W + 4) - 2,
        y = 2.4 + hash(n + 77, tall * 10) * 38,
        h = tall * (0.86 + hash(n, 5) * 0.28),
        w = h * (0.56 + hash(n, 9) * 0.1);
      if (alpine(Math.max(0, Math.min(W, x)), y) < 0.42 || !fits(x, y, h, w)) continue;
      if (l.some((p) => Math.hypot((p.x - x) * 0.8, (p.y - y) * 1.35) < (apart + p.apart) / 2)) continue;
      l.push({ x, y, h, w, apart, id: id++ });
    }
  return l.sort((a, b) => a.y - b.y);
})();

const FACE = {
  lit: "#a7a5b4",
  mid: "#8f8c9e",
  dim: "#6c697d",
  low: "#565366",
  snow: "#f4f7fb",
  shade: "#b9c6da",
};

/* a line that bends at a few places and is straight in between */
const bent = (id, k, n, amp) => {
  const at = Array.from({ length: n + 1 }, (_, i) => (i ? (hash(id * 7 + i, k) - 0.5) * 2 * amp : 0));
  return (t) => {
    const v = Math.min(0.9999, Math.max(0, t)) * n,
      i = Math.floor(v);
    return at[i] + (at[i + 1] - at[i]) * (v - i);
  };
};

export function peaks(x) {
  const C = P / CELLS;
  for (const p of PEAKS) {
    const n = Math.round(p.h * CELLS),
      foot = Math.round(p.y * CELLS),
      mid = Math.round(p.x * CELLS),
      half = p.w * CELLS,
      L1 = bent(p.id, 1, 4, half * 0.09),
      R1 = bent(p.id, 2, 4, half * 0.09),
      ridge = bent(p.id, 3, 3, half * 0.24),
      cut = bent(p.id, 4, 2, half * 0.1),
      line = 0.3 + hash(p.id, 6) * 0.1;
    // it ends in a low curve, not a straight cut
    const sag = Math.max(1, Math.round(half * 0.13));
    for (let j = 0; j <= n + sag; j++) {
      const t = Math.min(1, j / n),
        in1 = j > n ? Math.sqrt(Math.max(0, 1 - ((j - n) / (sag + 0.5)) ** 2)) : 1,
        a = Math.round(mid - (half * t + 0.6) * in1 + L1(t) * t),
        b = Math.round(mid + (half * t + 0.6) * in1 + R1(t) * t),
        r = mid + ridge(t),
        // one more fold on each side, so that it is not only two flat halves
        f1 = mid - half * t * 0.5 + cut(t),
        f2 = mid + half * t * 0.52 - cut(t);
      for (let i = a; i <= b; i++) {
        const left = i < r,
          // the snow comes down further in the folds
          deep =
            line + 0.09 * Math.abs((((i - mid) / 5 + p.id * 0.37) % 2) - (i - mid < 0 ? -1 : 1)) - (left ? 0 : 0.05),
          white = t < deep && p.h > 3.4;
        x.fillStyle =
          i === a || i === b || j === n + sag
            ? INK
            : white
              ? left
                ? FACE.snow
                : FACE.shade
              : left
                ? i < f1
                  ? FACE.mid
                  : FACE.lit
                : i > f2
                  ? FACE.low
                  : FACE.dim;
        x.fillRect(i * C, (foot - n + j) * C, C, C);
      }
    }
  }
}
