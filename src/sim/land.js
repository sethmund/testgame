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

export const riv = (y) => 37.5 - 0.33 * y + 1.6 * Math.sin(y * 0.16) + 0.6 * Math.sin(y * 0.41 + 1);

/* the river comes out of the foot of the mountains here. Above it there is no river */
export const SPRING = 10.8;

/* where one level drops to the next, measured down the slope */
const SHELF = 22;
const VALLEY = 40;

export const half = (y) =>
  y < SPRING
    ? 0
    : y < 15
      ? 0.55 + (y - SPRING) * 0.12
      : y < 26
        ? 1.05
        : y < 41
          ? 1.4
          : y < 72
            ? 1.9
            : 1.9 + (y - 72) * 0.3;

/* the land falls from the north-east corner to the south-west: three floors cut into a dead plateau */
const slope = (x, y) => y - 0.5 * (x - 23) + 1.2 * Math.sin(x * 0.3) + 0.4 * Math.sin(x * 0.8);

export const zone = (x, y) => {
  const u = slope(x, y);
  return u < SHELF ? 0 : u < VALLEY ? 1 : 2;
};

/* the river row where each level begins: the dam stands on the first, the falls are at the second */
const starts = (k) => {
  let y = SPRING;
  while (zone(riv(y), y) < k) y += 0.1;
  return y;
};
export const DAM = starts(1);
export const FALLS = starts(2);

/* 1 up in the high mountains, 0 where the rock above the canyon has turned to desert */
export const alpine = (x, y) => 1 - smooth(21, 35, slope(x, y) + (soft(x * 0.35, y * 0.35) - 0.5) * 6);

/* bare rock standing up out of the floor: x, y, half width, half height */
const CRAGS = [
  [21.4, 15.8, 1.8, 1.2],
  [27.4, 12.6, 1.4, 0.9],
  [41.4, 19.6, 1.5, 1.1],
  [8.6, 33.6, 1.5, 1],
  [42.4, 36.4, 1.6, 1.1],
  [38.6, 49.6, 1.8, 1.1],
  [5.4, 45.2, 1.6, 1],
  [36.8, 57.4, 1.5, 1],
];

export const lev = (x, y) => {
  const u = slope(x, y),
    k = u < SHELF ? 0 : u < VALLEY ? 1 : 2,
    d = Math.abs(x - riv(y)),
    rag = 1.5 * Math.sin(y * 0.28 + (x < riv(y) ? 0 : 2)) + 0.5 * Math.sin(y * 0.8 + x * 0.2),
    w = (k === 0 ? (x < riv(y) ? 15 : 9) : k === 1 ? 21.5 : 22.5 + (u - VALLEY) * 1.6) + rag;
  if (d > w || (k === 0 && y < 7.4 + 0.9 * Math.sin(x * 0.4) + 0.3 * Math.sin(x * 1.1))) return 4;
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
    : smooth(27, 46, Math.abs(x - riv(y)) - Math.max(0, 66 - y) * 0.25 + (soft(x * 0.4 + 9, y * 0.4) - 0.5) * 8);

/* bare rock, where nothing can be dug in. Only the Highlands have it */
export const stone = (x, y) =>
  zone(x, y) === 0 && soft(x * 0.3 + 11, y * 0.3 + 4) + (soft(x * 1.3, y * 1.3) - 0.5) * 0.2 > 0.56;

/* clay the river has laid down at the edge of the marsh: x, y, half width, half height */
const CLAYS = [
  [22.6, 68.4, 2.8, 1.7],
  [6.2, 66.6, 2.5, 1.5],
  [26.6, 73, 2.6, 1.4],
];
export const clay = (x, y) =>
  zone(x, y) === 2 &&
  CLAYS.some(([a, b, p, q]) => ((x - a) / p) ** 2 + ((y - b) / q) ** 2 + (soft(x * 1.7, y * 1.7) - 0.5) * 0.7 < 1);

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
  // only what had to be built: bridges, and steps cut into the cliffs. Everything between them is up to people's feet
  const bridge = (y) => {
      for (let x = 0; x < W; x++) if (t[I(x, y)] === WATER) t[I(x, y)] = BRIDGE;
    },
    steps = (x, a, b) => {
      for (let y = a; y <= b; y++)
        if (t[I(x, y)] === CLIFF || h[I(x, y)] >= 8) {
          t[I(x, y)] = ROAD;
          h[I(x, y)] = 2;
        }
    };
  for (const y of [13, 34, 52, 63, 64]) bridge(y);
  for (const x of [33, 34]) steps(x, 24, 33);
  for (const x of [17, 18]) steps(x, 34, 45);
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
        if (alpine(X, Y) < 0.2 && a < 0.02 && y > 3)
          junk.push({
            k: v < 0.3 ? "bones" : v < 0.6 ? "tyre" : v < 0.8 ? "cactus" : "slab",
            x: X,
            y: Y,
          });
        continue;
      }
      if (h[i] === 8) {
        if (a < (k === 1 ? 0.1 : 0.4) && k > 0)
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
        wet = damp(X, Y),
        // the woods are in the Lowlands, in stands away from the river. The Midlands cut theirs down long ago
        wood = smooth(0.42, 0.66, soft(X * 0.17 + 5, Y * 0.17)) * smooth(5, 9, Math.abs(X - riv(Y)));
      if (k === 1 ? a < 0.01 : k === 0 ? a < 0.045 : a < (0.03 + 0.5 * wood) * (1 - dry) * (1 - wet))
        trees.push({
          id: trees.length,
          x: X,
          y: Y,
          v: k < 2 ? 2 : v < 0.35 ? 0 : 1,
        });
      else if (k === 0 && a < 0.13)
        bushes.push({
          x: X,
          y: Y,
          r: v < 0.5,
        });
      else if (k === 1 && a < 0.05)
        junk.push({
          k: "stump",
          x: X,
          y: Y,
        });
      else if (k < 2 && a > (k ? 0.97 : 0.86))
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
    ["truck", 2.6, 41],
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

/* how far up the floor the water comes when the dam is this high and the reservoir is full */
export const lakeV = (cap) => 0.38 + 0.62 * Math.min(1, (cap - 90) / 375);

/* is this spot under water? v is how far up the water is: 0 empty, 1 the highest it can ever be */
export const lake = (x, y, v) => {
  const foot = DAM + 1,
    top = foot - 3 - 8.4 * v;
  if (y < top || y > foot || lev(x, y) !== 3) return false;
  const q = (y - top) / (foot - top),
    d = x - riv(y),
    wide = (1.2 + 8 * v) * Math.sin(Math.min(1, q * 1.15) * 1.9) + 0.35 * Math.sin(y * 2.3 + (d > 0 ? 2 : 0));
  return d > 0 ? d < 0.8 + wide * 0.72 && x < 37.4 : -d < 0.8 + wide * 1.05;
};
