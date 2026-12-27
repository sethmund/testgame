// The canyon: where the river, cliffs, levels, roads and reservoir are.
import { rng } from "./util.js";

export const W = 46;

export const H = 86;

export const GRASS = 0;

const WOODS = 1;

export const MARSH = 2;

export const WATER = 3;

const FORD = 4;

export const BANK = 5;

const SOIL = 6;

export const ROAD = 7;

const TRAIL = 8;

export const BRIDGE = 9;

export const CLIFF = 10;

export const FALL = 11;

export const ROCK = 12;

export const SANDS = 13;

export const riv = (y) => 37.5 - 0.33 * y + 1.6 * Math.sin(y * 0.16) + 0.6 * Math.sin(y * 0.41 + 1);

export const half = (y) => (y < 30 ? 1.05 : y < 51 ? 1.4 : y < 72 ? 1.9 : 1.9 + (y - 72) * 0.3);

/* the land falls from the north-east corner to the south-west: three floors cut into a dead plateau */
const slope = (x, y) => y - 0.5 * (x - 23) + 1.2 * Math.sin(x * 0.3) + 0.4 * Math.sin(x * 0.8);

export const zone = (x, y) => {
  const u = slope(x, y);
  return u < 27 ? 0 : u < 51 ? 1 : 2;
};

const zn = (o) => zone(o.x, o.y);

const RIVY = [16, 40, 63];

const smooth = (a, b, v) => {
  v = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return v * v * (3 - 2 * v);
};

export const hash = (x, y) => {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

export const soft = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    a = smooth(0, 1, x - i),
    b = smooth(0, 1, y - j);
  return (
    (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b
  );
};

const CRAGS = [
  [15.5, 31.5, 2.3, 1.5],
  [21, 36.4, 1.5, 1],
  [29.6, 46.2, 2, 1.2],
  [33.4, 45, 1.6, 1.1],
  [17.4, 44.6, 1.6, 1],
  [11.6, 37, 1.7, 1.2],
  [42.6, 21, 1.6, 1.2],
  [23, 11.6, 1.6, 1],
  [33, 37.2, 1.4, 0.9],
];

export const lev = (x, y) => {
  const u = slope(x, y),
    k = u < 27 ? 0 : u < 51 ? 1 : 2,
    d = Math.abs(x - riv(y)),
    rag = 1.5 * Math.sin(y * 0.28 + (x < riv(y) ? 0 : 2)) + 0.5 * Math.sin(y * 0.8 + x * 0.2),
    w = (k === 0 ? 20 : k === 1 ? 21.5 : 22.5 + (u - 51) * 3) + rag;
  if (d > w || (k === 0 && y < 6 + 0.9 * Math.sin(x * 0.4) + 0.3 * Math.sin(x * 1.1))) return 4;
  for (const [a, b, p, q] of CRAGS)
    if (((x - a) / p) ** 2 + ((y - b) / q) ** 2 + 0.35 * Math.sin(x * 2.7 + y * 2) < 1) return 3.4 - k;
  return 3 - k;
};

const drop = (d) => (d < 0.6 ? 1.1 : d < 1.2 ? 2.8 : 3.4);

/* how far down a rock face a spot is: 0 when it is open ground */
export const face = (x, y) => {
  const h = lev(x, y);
  if (h >= 4) return 0;
  for (let q = 0.125; q <= 3.4; q += 0.25) {
    const t = lev(x, y - q);
    if (t > h + 0.1 && q <= drop(t - h)) return q / drop(t - h);
  }
  return 0;
};

export const damp = (x, y) =>
  smooth(69.5, 80, y + (soft(x * 0.45, y * 0.45) - 0.5) * 8) *
  (1 - smooth(11, 21, Math.abs(x - riv(y)) + (soft(x * 0.5 + 3, y * 0.5) - 0.5) * 6));

export const arid = (x, y) =>
  zone(x, y) < 2
    ? 0
    : smooth(24, 42, Math.abs(x - riv(y)) - Math.max(0, 66 - y) * 0.25 + (soft(x * 0.4 + 9, y * 0.4) - 0.5) * 8);

export const L = (() => {
  const t = new Uint8Array(W * H),
    h = new Uint8Array(W * H),
    trees = [],
    bushes = [],
    junk = [],
    q = rng(41),
    I = (x, y) => y * W + x;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const X = x + 0.5,
        Y = y + 0.5,
        i = I(x, y),
        d = Math.abs(X - riv(Y)),
        k = zone(X, Y),
        v = lev(X, Y),
        f = face(X, Y);
      if (f && d < half(Y)) {
        t[i] = FALL;
        h[i] = 9;
      } else if (v >= 4) {
        t[i] = ROCK;
        h[i] = 9;
      } else if (f) {
        t[i] = CLIFF;
        h[i] = 9;
      } else if (v % 1) {
        t[i] = CLIFF;
        h[i] = 8;
      } else {
        t[i] =
          d < half(Y)
            ? WATER
            : d < half(Y) + 0.9 && Y < 74
              ? BANK
              : damp(X, Y) > 0.5
                ? MARSH
                : arid(X, Y) > 0.6
                  ? SANDS
                  : GRASS;
        h[i] = k === 0 ? 5 : k === 1 ? 3 : d < 5.5 ? 0 : 1;
      }
    }
  const road = (x, y) => {
    const i = I(x, y);
    if (t[i] === WATER || t[i] === FALL) t[i] = BRIDGE;
    else {
      t[i] = ROAD;
      if (h[i] === 9) h[i] = 2;
    }
  };
  for (let y = 63; y < H; y++) {
    road(33, y);
    road(34, y);
  }
  for (let x = 13; x < 35; x++) {
    road(x, 63);
    road(x, 64);
  }
  for (let y = 41; y < 63; y++) road(13, y);
  for (let x = 13; x < 39; x++) road(x, 41);
  for (let y = 13; y < 42; y++) road(38, y);
  for (let x = 24; x < 39; x++) road(x, 13);
  for (let x = 0; x < W; x++) if (t[I(x, 71)] === WATER) t[I(x, 71)] = BRIDGE;
  const nearRoad = (i) => [0, 1, -1, W, 2 * W].some((o) => t[i + o] === ROAD);
  for (let y = 2; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = I(x, y),
        X = x + 0.25 + q() * 0.5,
        Y = y + 0.4 + q() * 0.5,
        k = zone(X, Y),
        a = q(),
        v = q();
      if (nearRoad(i)) continue;
      if (t[i] === ROCK) {
        if (a < 0.02 && y > 3)
          junk.push({
            k: v < 0.3 ? "bones" : v < 0.6 ? "tyre" : v < 0.8 ? "cactus" : "slab",
            x: X,
            y: Y,
          });
        continue;
      }
      if (h[i] === 8) {
        if (a < 0.55 && k === 1)
          trees.push({
            id: trees.length,
            x: X,
            y: Y,
            v: 2,
          });
        continue;
      }
      if (t[i] === SANDS) {
        if (a < 0.035)
          junk.push({
            k: v < 0.4 ? "cactus" : v < 0.7 ? "scrub" : "tyre",
            x: X,
            y: Y,
          });
        continue;
      }
      if (t[i] !== GRASS) continue;
      const dry = arid(X, Y),
        wet = damp(X, Y);
      if (k === 1 ? a < 0.42 : k === 0 ? a < 0.05 : a < 0.035 * (1 - dry))
        trees.push({
          id: trees.length,
          x: X,
          y: Y,
          v: k === 0 ? 2 : k === 1 ? (v < 0.7 ? 2 : 0) : 1,
        });
      else if (k === 0 && a < 0.13)
        bushes.push({
          x: X,
          y: Y,
          r: v < 0.5,
        });
      else if (k < 2 && a > (k ? 0.9 : 0.86))
        junk.push({
          k: "rock" + ((v * 3) | 0),
          x: X,
          y: Y,
        });
      else if (k === 2 && wet > 0.12 && a < 0.12 + wet * 0.5)
        junk.push({
          k: "reeds",
          x: X,
          y: Y,
        });
    }
  for (const [k, x, y] of [
    ["truck", 37.6, 80],
    ["car", 30.6, 82.4],
    ["car2", 37.4, 73],
    ["truck", 5.5, 20],
    ["car", 10.5, 9.5],
    ["sign", 35.6, 84],
  ])
    junk.push({
      k,
      x,
      y,
    });
  return {
    t,
    h,
    trees,
    bushes,
    junk,
  };
})();

const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

export const at = (x, y) => (inside(x | 0, y | 0) ? L.t[(y | 0) * W + (x | 0)] : ROCK);

export const hi = (x, y) => (inside(x | 0, y | 0) ? L.h[(y | 0) * W + (x | 0)] : 9);

export const lake = (x, y, v) => {
  const top = 29.6 - 3 - 9.5 * v;
  if (y < top || y > 29.6 || lev(x, y) !== 3) return false;
  const q = (y - top) / (29.6 - top);
  return (
    Math.abs(x - riv(y) + 0.6) <
    0.8 + (1.4 + 4.4 * v) * Math.sin(Math.min(1, q * 1.15) * 1.9) + 0.35 * Math.sin(y * 2.3 + (x > riv(y) ? 2 : 0))
  );
};
