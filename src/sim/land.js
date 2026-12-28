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

/* little enough to step over, and nobody builds in it */
export const STREAM = 14;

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

/* The river's line, row by row: where it is at each of these. North-east to south-west through the Highlands, over the
   dam, back north-west to south-east the whole length of the Midlands, over the edge, and slowly away to the south-west */
const LINE = [
  [0, 39],
  [10.8, 34.6],
  [14, 29.6],
  [17.6, 21.6],
  [21, 15],
  [23.4, 13.2],
  [26, 14.6],
  [30, 20.4],
  [34, 25.6],
  [38, 31.4],
  [41, 33.6],
  [44.5, 33.4],
  [49, 29.6],
  [54, 28],
  [59, 23.4],
  [64, 21.8],
  [69, 16.8],
  [75, 13.6],
  [87, 7],
];
const FINELY = 20;
const COURSE = (() => {
  const t = new Float32Array(H * FINELY + 40),
    n = LINE.length,
    m = LINE.map((_, i) => {
      const a = LINE[Math.max(0, i - 1)],
        b = LINE[Math.min(n - 1, i + 1)];
      return (b[1] - a[1]) / (b[0] - a[0]);
    });
  for (let k = 0, i = 0; k < t.length; k++) {
    const y = k / FINELY;
    while (i < n - 2 && y > LINE[i + 1][0]) i++;
    const [y0, x0] = LINE[i],
      [y1, x1] = LINE[i + 1],
      h = y1 - y0,
      u = Math.min(1, (y - y0) / h),
      v = u * u,
      w = v * u;
    t[k] = (2 * w - 3 * v + 1) * x0 + (w - 2 * v + u) * h * m[i] + (3 * v - 2 * w) * x1 + (w - v) * h * m[i + 1];
  }
  return t;
})();
export const riv = (y) => {
  const q = Math.max(0, Math.min(COURSE.length - 2, y * FINELY)),
    i = q | 0;
  return COURSE[i] + (COURSE[i + 1] - COURSE[i]) * (q - i);
};

/* how far along the river's own line a row is: the bends make it longer than it is tall */
const lean = (y) => Math.hypot(1, (riv(y + 0.3) - riv(y - 0.3)) / 0.6);

/* the river comes out of the foot of the mountains here. Above it there is no river */
export const SPRING = 10.8;

/* what comes down off the snow on either side and joins it. Each is a line of points, top to bottom */
export const STREAMS = [
  [
    [22.9, 8.4],
    [23.6, 10.4],
    [22.7, 12.4],
    [23.5, 14.2],
    [22.9, 16],
    [22.2, 17.4],
  ],
  [
    [39.2, 14],
    [37.2, 15.6],
    [34.6, 15.4],
    [32.2, 16.2],
    [29.4, 15.6],
    [27.4, 15],
  ],
];
const beside = (x, y) => {
  let m = 9;
  for (const l of STREAMS)
    for (let i = 1; i < l.length; i++) {
      const [ax, ay] = l[i - 1],
        [bx, by] = l[i],
        t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
      m = Math.min(m, Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t));
    }
  return m;
};

/* where one level drops to the next, measured down the slope */
const SHELF = 22;
const VALLEY = 40;

const width = (y) => {
  if (y < SPRING) return 0;
  if (y < 15) return 0.55 + (y - SPRING) * 0.12;
  if (y < 24) return 1.05;
  if (y < 41) return 1.35;
  // slow, wide water
  return 1.35 + 0.8 * smooth(41, 45, y) + Math.max(0, y - 72) * 0.3;
};

/* half the river, measured straight across the page. Where it runs sideways that is a lot more than its width */
const SPREAD = Float32Array.from(
  { length: COURSE.length },
  (_, i) => width(i / FINELY) * Math.min(3, lean(i / FINELY)),
);
export const half = (y) => SPREAD[Math.max(0, Math.min(SPREAD.length - 1, Math.round(y * FINELY)))];

/* where the river runs hard enough to push something round, and not so hard that it breaks it */
export const fast = (y) => y > DAM + 1.6 && y < FALLS - 0.9;

/* three floors cut into a dead plateau, each lower than the one before */
const slope = (x, y) => {
  const u = y - 0.16 * (x - 23) + 1.2 * Math.sin(x * 0.3) + 0.4 * Math.sin(x * 0.8);
  if (y > 32) return u;
  // they leveled the ground before they built the dam on it
  const flat = smooth(6.6, 8.8, x) * (1 - smooth(18.2, 20, x)) * (1 - smooth(27, 32, y));
  return u + (y + 0.24 - u) * flat;
};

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

/* the middle of the gorge. It takes the bends wider than the river does */
const gorge = (y) => {
  let v = 0;
  for (let q = -3; q <= 3; q++) v += riv(y + q);
  return v / 7;
};

/* 1 up in the high mountains, 0 where the rock above the canyon has turned to desert */
export const alpine = (x, y) => 1 - smooth(21, 35, slope(x, y) + (soft(x * 0.35, y * 0.35) - 0.5) * 6);

/* bare rock standing up out of the floor: x, y, half width, half height */
const CRAGS = [
  [19.4, 14.2, 1.8, 1.2],
  [25.4, 12.4, 1.4, 0.9],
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
    d = Math.abs(x - (k === 1 ? gorge(y) : riv(y))),
    rag = 1.5 * Math.sin(y * 0.28 + (x < riv(y) ? 0 : 2)) + 0.5 * Math.sin(y * 0.8 + x * 0.2),
    w = (k === 0 ? (x < riv(y) ? 13 : 12) : k === 1 ? (x < gorge(y) ? 9.9 : 8.9) : 22.5 + (u - VALLEY) * 1.6) + rag;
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

/* the ground the river comes back to. Black, wet, and worth twice as much */
export const silt = (x, y) =>
  zone(x, y) === 2 &&
  y > FALLS + 3 &&
  y < 77 &&
  damp(x, y) <= 0.5 &&
  Math.abs(x - riv(y)) < 5.4 + (y > 62 ? (y - 62) * 0.35 : 0) + (soft(x * 0.6 + 2, y * 0.6) - 0.5) * 3;

/* how high a spot in the Lowlands lies: 0 is the water's edge, 1 is as dry as it gets. A flood covers everything lower than it is deep */
export const lie = (x, y) =>
  Math.max(
    0,
    Math.min(1, ((Math.abs(x - riv(y)) - half(y) - 0.6) / 13) * 0.9 + (soft(x * 0.4 + 5, y * 0.4) - 0.5) * 0.16),
  ) *
  (1 - 0.6 * damp(x, y));

/* clay the river has laid down at the edge of the marsh: x, y, half width, half height */
const CLAYS = [
  [22.6, 68.4, 2.8, 1.7],
  [6.2, 66.6, 2.5, 1.5],
  [26.6, 73, 2.6, 1.4],
];
export const clay = (x, y) =>
  zone(x, y) === 2 &&
  CLAYS.some(([a, b, p, q]) => ((x - a) / p) ** 2 + ((y - b) / q) ** 2 + (soft(x * 1.7, y * 1.7) - 0.5) * 0.7 < 1);

/* the bridges. Each goes straight across, whichever way the river is running there: n is along the deck, r half its length */
export const SPANNED = [12.6, 31, 37.6, 51, 63.4, 71].map((y) => {
  const d = (riv(y + 0.5) - riv(y - 0.5)) / 1,
    l = Math.hypot(1, d);
  return { x: riv(y), y, nx: 1 / l, ny: -d / l, r: width(y) + 0.95 };
});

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
              : k === 0 && beside(X, Y) < 0.6
                ? STREAM
                : damp(X, Y) > 0.5
                  ? MARSH
                  : arid(X, Y) > 0.6
                    ? SANDS
                    : GRASS;
        h[i] = k === 0 ? 5 : k === 1 ? 3 : d < 5.5 ? 0 : 1;
      }
    }
  // only what had to be built: bridges, and steps cut into the cliffs. Everything between them is up to people's feet
  const steps = (x, a, b) => {
    for (let y = a; y <= b; y++)
      if (t[I(x, y)] === CLIFF || h[I(x, y)] >= 8) {
        t[I(x, y)] = ROAD;
        h[I(x, y)] = 2;
      }
  };
  for (const b of SPANNED)
    for (let u = -b.r; u <= b.r; u += 0.1)
      for (const v of [-0.5, -0.25, 0, 0.25, 0.5]) {
        const i = I(Math.floor(b.x + b.nx * u - b.ny * v), Math.floor(b.y + b.ny * u + b.nx * v));
        if (t[i] === WATER) t[i] = BRIDGE;
      }
  for (const x of [20, 21]) steps(x, 19, 29);
  for (const x of [26, 27]) steps(x, 36, 48);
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
            k: v < 0.5 ? "bones" : v < 0.8 ? "cactus" : "slab",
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
            k: v < 0.5 ? "cactus" : "scrub",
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
  return {
    t,
    h,
    trees,
    bushes,
    junk,
  };
})();

/* how far each spot is from the water's edge, going the shortest way */
const SHORE = (() => {
  const m = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let v = 99;
      for (let q = Math.max(SPRING, y - 11); q < y + 12; q += 0.5)
        v = Math.min(v, Math.hypot(Math.max(0, Math.abs(x + 0.5 - riv(q)) - half(q)), q - y - 0.5));
      m[y * W + x] = v;
    }
  return m;
})();
const shore = (x, y) => SHORE[Math.max(0, Math.min(H - 1, y | 0)) * W + Math.max(0, Math.min(W - 1, x | 0))];

/* how much of what is spilled here ends up in the river. Far enough off, the ground drinks it */
export const runs = (x, y) => Math.max(0, Math.min(1, (5.6 - shore(x, y)) / 3.2));

const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

export const at = (x, y) => (inside(x | 0, y | 0) ? L.t[(y | 0) * W + (x | 0)] : ROCK);

export const hi = (x, y) => (inside(x | 0, y | 0) ? L.h[(y | 0) * W + (x | 0)] : 9);

/* how far up the floor the water comes when the dam is this high and the reservoir is full */
export const lakeV = (cap) => 0.36 + 0.64 * Math.min(1, (cap - 60) / 360);

/* is this spot under water? v is how far up the water is: 0 empty, 1 the highest it can ever be */
export const lake = (x, y, v) => {
  const foot = DAM + 1,
    top = foot - 3 - 8.4 * v;
  if (y < top || y > foot || lev(x, y) !== 3) return false;
  const q = (y - top) / (foot - top),
    d = x - riv(y),
    wide = (1.2 + 8 * v) * Math.sin(Math.min(1, q * 1.15) * 1.9) + 0.35 * Math.sin(y * 2.3 + (d > 0 ? 2 : 0));
  // the ground by the steps is higher, and the steps have to stay dry
  return d > 0
    ? d < Math.min(0.8 + wide * 0.72, 3.4 + Math.max(0, foot - 3.4 - y) * 1.5) && x < 37.4
    : -d < 0.8 + wide * 1.05;
};

/* everywhere you could walk to from the middle of the Midlands, with the dam this high */
let walkFor = -1,
  walkTo = null;
export const canWalk = (x, y, cap) => {
  if (walkFor !== cap) {
    walkFor = cap;
    walkTo = new Uint8Array(W * H);
    const v = lakeV(cap),
      open = (i) => {
        const t = L.t[i];
        if (t === ROAD || t === BRIDGE) return true;
        return (
          t !== WATER &&
          t !== FALL &&
          t !== CLIFF &&
          t !== ROCK &&
          L.h[i] < 8 &&
          !lake((i % W) + 0.5, ((i / W) | 0) + 0.5, v)
        );
      },
      go = [37 * W + 24];
    walkTo[go[0]] = 1;
    while (go.length) {
      const i = go.pop(),
        c = i % W;
      for (const n of [c ? i - 1 : -1, c < W - 1 ? i + 1 : -1, i - W, i + W])
        if (n >= 0 && n < W * H && !walkTo[n] && open(n)) {
          walkTo[n] = 1;
          go.push(n);
        }
    }
  }
  return inside(x | 0, y | 0) && !!walkTo[(y | 0) * W + (x | 0)];
};
