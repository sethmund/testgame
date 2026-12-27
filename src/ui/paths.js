// How people get from one place to another, and the roads that makes.
import { B } from "../data/buildings.js";
import { BRIDGE, CLIFF, FALL, H, L, MARSH, ROAD, ROCK, W, WATER, lake, lakeV } from "../sim/land.js";
import { ui } from "./state.js";

// Walking on ground wears it. Worn ground is easier to walk on. That is the whole of it: nobody plans a road.

const TILES = W * H;
const toll = new Float32Array(TILES);
const reach = new Float32Array(TILES);
const cameBy = new Int32Array(TILES);
const closed = new Uint8Array(TILES);
let laidFor = "";

/* what each tileOf costs to cross. 0 is no way through */
function ground() {
  const S = ui.S,
    key = `${S.b.length}|${S.id}|${S.cap}|${Math.floor(performance.now() / 4000)}`;
  if (key === laidFor) return;
  laidFor = key;
  const v = lakeV(S.cap);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        t = L.t[i],
        way = t === ROAD || t === BRIDGE;
      toll[i] =
        !way && (t === WATER || t === FALL || t === CLIFF || t === ROCK || L.h[i] >= 8 || lake(x + 0.5, y + 0.5, v))
          ? 0
          : (t === MARSH ? 3 : 1) * (1 - 0.65 * Math.min(1, S.wear[i] / 150));
    }
  for (const b of S.b) {
    const r = B[b.k].s,
      field = b.k === "field" || b.k === "terr";
    for (let y = Math.floor(b.y - r * 0.8); y <= b.y + r * 0.2; y++)
      for (let x = Math.floor(b.x - r * 0.7); x <= b.x + r * 0.7; x++)
        if (x >= 0 && y >= 0 && x < W && y < H && toll[y * W + x]) toll[y * W + x] = field ? 3.5 : 9;
  }
}

const MOVES = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.42],
  [1, -1, 1.42],
  [-1, 1, 1.42],
  [-1, -1, 1.42],
];

const tileOf = (p) => (p.y | 0) * W + (p.x | 0);

/* the cheapest way there, as points to walk to. Null if there is none */
export function way(a, b) {
  ground();
  const s = tileOf(a),
    e = tileOf(b);
  if (s === e) return [b];
  reach.fill(1e9);
  closed.fill(0);
  reach[s] = 0;
  const heap = [[0, s]],
    ex = e % W,
    ey = (e / W) | 0;
  let seen = 0;
  while (heap.length) {
    const top = heap[0],
      last = heap.pop();
    if (heap.length) {
      let i = 0;
      for (;;) {
        let c = i * 2 + 1;
        if (c >= heap.length) break;
        if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
        if (heap[c][0] >= last[0]) break;
        heap[i] = heap[c];
        i = c;
      }
      heap[i] = last;
    }
    const i = top[1];
    if (closed[i]) continue;
    closed[i] = 1;
    if (i === e) break;
    if (++seen > 3600) return null;
    const x = i % W,
      y = (i / W) | 0;
    for (const [dx, dy, l] of MOVES) {
      const X = x + dx,
        Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const j = Y * W + X;
      if (closed[j] || (!toll[j] && j !== e)) continue;
      if (dx && dy && (!toll[y * W + X] || !toll[Y * W + x])) continue;
      const d = reach[i] + l * (toll[j] || 1);
      if (d < reach[j]) {
        reach[j] = d;
        cameBy[j] = i;
        const f = d + Math.hypot(X - ex, Y - ey) * 0.35;
        let c = heap.length;
        heap.push(0);
        while (c) {
          const p = (c - 1) >> 1;
          if (heap[p][0] <= f) break;
          heap[c] = heap[p];
          c = p;
        }
        heap[c] = [f, j];
      }
    }
  }
  if (reach[e] > 1e8) return null;
  const out = [b];
  for (let i = cameBy[e]; i !== s; i = cameBy[i]) {
    const t = L.t[i],
      tight = t === ROAD || t === BRIDGE ? 0.12 : 0.55;
    out.push({
      x: (i % W) + 0.5 + (Math.random() - 0.5) * tight,
      y: ((i / W) | 0) + 0.6 + (Math.random() - 0.5) * tight,
    });
  }
  return out.reverse();
}

export function tread(x, y, v) {
  const i = (y | 0) * W + (x | 0);
  if (i >= 0 && i < TILES) ui.S.wear[i] = Math.min(255, ui.S.wear[i] + v);
}

/* grass comes back wherever people stop going */
export function regrow() {
  const w = ui.S.wear;
  for (let i = 0; i < TILES; i++) if (w[i]) w[i] = w[i] < 1 ? 0 : Math.round(w[i] * 0.988 * 10) / 10;
}

/* the ways people were already going before you came */
export function oldWays() {
  const S = ui.S,
    doors = (z, ...ks) => S.b.filter((b) => b.z === z && ks.includes(b.k)).map((b) => ({ x: b.x, y: b.y + 1.1 })),
    tramp = (a, b, v) => {
      laidFor = "";
      const p = a && b && way(a, b);
      if (p) for (const q of p) tread(q.x, q.y, v);
    };
  S.wear = new Array(TILES).fill(0);
  const homes = [0, 1, 2].map((z) => doors(z, "home", "row", "tall")),
    works = [doors(0, "mine", "terr"), doors(1, "saw", "kiln", "pit"), doors(2, "field", "well", "clay", "gran")],
    gate = { x: 33.9, y: 78 },
    store = doors(2, "gran")[0],
    kiln = doors(1, "kiln")[0];
  tramp(gate, store, 190);
  tramp({ x: 33.9, y: 85 }, gate, 190);
  tramp(store, kiln, 170);
  tramp(kiln, doors(1, "saw")[0], 150);
  tramp(doors(1, "saw")[0], doors(0, "home")[0], 140);
  tramp(doors(2, "clay")[0], store, 110);
  for (let z = 0; z < 3; z++)
    for (const h of homes[z]) {
      for (const w of works[z]) if (Math.hypot(h.x - w.x, h.y - w.y) < 17) tramp(h, w, 62);
      if (homes[z][0] !== h) tramp(h, homes[z][0], 60);
    }
}

/* how worn the ground is here, smoothed between tiles */
export function worn(x, y) {
  const w = ui.S.wear,
    X = x - 0.5,
    Y = y - 0.5,
    i = Math.floor(X),
    j = Math.floor(Y),
    a = X - i,
    b = Y - j,
    g = (p, q) => (p < 0 || q < 0 || p >= W || q >= H ? 0 : w[q * W + p]);
  return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b;
}
