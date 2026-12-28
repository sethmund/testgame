// Who walks where, what that does to the ground, and what the ground does back.
import { B } from "../data/buildings.js";
import { FL, PAIR } from "../data/deals.js";
import { THE } from "../data/levels.js";
import { wet } from "./calendar.js";
import { BRIDGE, CLIFF, FALL, H, L, MARSH, ROAD, ROCK, W, WATER, lake, lakeV } from "./land.js";
import { pk } from "./table.js";
import { say } from "./trust.js";
import { clamp } from "./util.js";

// Walking on ground wears it. Worn ground is easier to walk on, so people keep to it. Nobody plans a road.
// Then it matters: long walks cost work, a good track carries more, and whoever lives beside it meets everybody.

const TILES = W * H;
const toll = new Float32Array(TILES);
const reach = new Float32Array(TILES);
const cameBy = new Int32Array(TILES);
const closed = new Uint8Array(TILES);

/* the two flights of steps: Highlands to Midlands, Midlands to Lowlands */
export const STEPS = (() => {
  const out = [[], []];
  for (let i = 0; i < TILES; i++) if (L.t[i] === ROAD) out[i < 32 * W ? 0 : 1].push(i);
  return out.map((l) => ({
    tiles: l,
    x: l.reduce((a, i) => a + (i % W) + 0.5, 0) / l.length,
    y0: Math.min(...l.map((i) => (i / W) | 0)),
    y1: Math.max(...l.map((i) => (i / W) | 0)) + 1,
  }));
})();

/* open ground, before anybody built on it. Worked out again only when the water rises */
let bareFor = -1;
const bare = new Uint8Array(TILES);
function survey(cap) {
  if (bareFor === cap) return;
  bareFor = cap;
  const v = lakeV(cap);
  for (let i = 0; i < TILES; i++) {
    const t = L.t[i],
      ok = t === ROAD || t === BRIDGE;
    bare[i] =
      !ok &&
      (t === WATER ||
        t === FALL ||
        t === CLIFF ||
        t === ROCK ||
        L.h[i] >= 8 ||
        lake((i % W) + 0.5, ((i / W) | 0) + 0.5, v))
        ? 0
        : t === MARSH
          ? 3
          : 1;
  }
}

/* what each tile costs to cross. 0 is no way through */
function ground(S) {
  survey(S.cap);
  for (let i = 0; i < TILES; i++) toll[i] = bare[i] * (1 - 0.65 * Math.min(1, S.wear[i] / 150));
  STEPS.forEach((s, n) => {
    if (S.shutR[n]) for (const i of s.tiles) toll[i] = 0;
  });
  for (const b of S.b) {
    const r = B[b.k].s,
      field = b.k === "field" || b.k === "terr";
    for (let y = Math.floor(b.y - r * 0.8); y <= b.y + r * 0.2; y++)
      for (let x = Math.floor(b.x - r * 0.7); x <= b.x + r * 0.7; x++)
        if (x >= 0 && y >= 0 && x < W && y < H && toll[y * W + x])
          toll[y * W + x] = field ? 3 : b.k === "shack" ? 2 : 3.6;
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

/* the cheapest way there, as tiles. Null if there is none. Call ground first */
function trail(a, b) {
  const s = tileOf(a),
    e = tileOf(b);
  if (s === e) return [e];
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
  const out = [e];
  for (let i = e; i !== s;) out.push((i = cameBy[i]));
  return out.reverse();
}

/* the same, as points for somebody to walk to */
export function way(S, a, b) {
  ground(S);
  const l = trail(a, b);
  if (!l) return null;
  return [
    ...l.slice(1, -1).map((i) => {
      const t = L.t[i],
        tight = t === ROAD || t === BRIDGE ? 0.5 : 0.55;
      return {
        x: (i % W) + 0.5 + (Math.random() - 0.5) * tight,
        y: ((i / W) | 0) + 0.6 + (Math.random() - 0.5) * tight,
      };
    }),
    b,
  ];
}

/* out of the front if there is ground there, and otherwise out of whichever side there is. Call ground first */
const door = (b) => {
  let best = null,
    far = 99;
  for (let j = -2; j <= 3; j++)
    for (let i = -3; i <= 3; i++) {
      const x = Math.floor(b.x) + i,
        y = Math.floor(b.y + 1.1) + j,
        d = Math.hypot(i, j * (j < 0 ? 1.2 : 1));
      if (d < far && x >= 0 && y >= 0 && x < W && y < H && toll[y * W + x]) {
        best = { x: x + 0.5, y: y + 0.5 };
        far = d;
      }
    }
  return best || { x: b.x, y: Math.min(H - 1, b.y + 1.1) };
};
const HOMES = ["shack", "home", "row", "tall", "stilt"];
const WORKS = ["mine", "terr", "smelt", "forge", "works", "wheel", "saw", "kiln", "heap", "field", "clay", "engine"];
/* where carts load and unload */
const yard = (S, z) => {
  const l = S.b.filter((b) => b.z === z && !(b.work > 0));
  return l.find((b) => b.k === "gran") || l.find((b) => b.k === "shed") || l.find((b) => HOMES.includes(b.k)) || null;
};

const kept = new WeakMap();

/* every errand people run, and how many run it */
function errands(S) {
  const on = Object.keys(S.moved || {})
      .filter((k) => FL[k][2] !== "w")
      .map((k) => pk(...FL[k].slice(0, 2).sort())),
    sig = `${S.b.map((b) => b.id + (b.work > 0 ? "w" : "")).join()}|${S.cap}|${S.shutR}|${[...new Set(on)].sort()}|${Math.floor(S.day / 25)}`,
    was = kept.get(S);
  if (was && was.sig === sig) return was;
  ground(S);
  const out = { sig, list: [], pair: {}, flow: new Float32Array(TILES) },
    up = S.b.filter((b) => !(b.work > 0)),
    homes = up.filter((b) => HOMES.includes(b.k)),
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    nearest = (b, l) => l.slice().sort((p, q) => dist(p, b) - dist(q, b))[0],
    trace = (a, b) => {
      const p = a && b && trail(door(a), door(b));
      if (!p) return null;
      let far = 0;
      for (const i of p) far += toll[i] || 1;
      return { p, far };
    },
    add = (a, b, v, tag) => {
      const t = trace(a, b);
      if (!t) return null;
      const e = { ...t, v, tag };
      out.list.push(e);
      return e;
    };
  for (const b of up) {
    if (WORKS.includes(b.k)) {
      // whoever has the shortest walk, and not only whoever is closest: there might be a river in the way
      const e = homes
        .filter((h) => h.z === b.z)
        .sort((p, q) => dist(p, b) - dist(q, b))
        .slice(0, 4)
        .map((h) => trace(h, b))
        .filter(Boolean)
        .sort((p, q) => p.far - q.far)[0];
      if (e) out.list.push(Object.assign(e, { v: b.k === "mine" ? 3 : 2 }));
      // half an hour there and half an hour back is an hour nobody worked
      b.near = e ? clamp(1.12 - e.far / 48, 0.4, 1) : 0.4;
    } else if (["pit", "well", "cist", "wash", "sick", "hall"].includes(b.k))
      add(
        nearest(
          b,
          homes.filter((h) => h.z === b.z),
        ),
        b,
        1.2,
      );
  }
  for (const [a, b] of PAIR) {
    const n = on.filter((k) => k === pk(a, b)).length,
      e = add(yard(S, a), yard(S, b), 0.4 + n * 0.8, pk(a, b));
    out.pair[pk(a, b)] = e;
  }
  const g = S.b.find((b) => b.k === "gate");
  if (g) {
    add(g, yard(S, 2), 0.8);
    const e = trail(door(g), { x: 33.9, y: H - 1 });
    if (e) out.list.push({ p: e, v: 0.9, far: 9 });
  }
  for (const e of out.list) for (const i of e.p) out.flow[i] += e.v;
  // who lives where everybody walks past
  for (const h of homes) {
    let m = 0;
    for (let y = -1; y < 3; y++)
      for (let x = -2; x < 3; x++) m = Math.max(m, out.flow[clamp(((h.y | 0) + y) * W + (h.x | 0) + x, 0, TILES - 1)]);
    h.busy = clamp((m - 3) / 8, 0, 1);
  }
  kept.set(S, out);
  return out;
}

/* a day of feet */
export function traffic(S) {
  const E = errands(S),
    w = S.wear;
  for (const e of E.list) for (const i of e.p) w[i] = Math.min(255, w[i] + e.v);
  // grass comes back wherever people stop going
  for (let i = 0; i < TILES; i++) if (w[i]) w[i] = w[i] < 0.6 ? 0 : Math.round(w[i] * 0.985 * 10) / 10;
  // how much of a load gets through, on each pair of levels
  for (const [a, b] of PAIR) {
    const e = E.pair[pk(a, b)];
    if (!e) {
      S.haul[pk(a, b)] = 0;
      continue;
    }
    // a tile of open ground is three times the work of a tile of good track
    let q = 0;
    for (const i of e.p) q += 1 - 0.7 * Math.min(1, w[i] / 180);
    S.haul[pk(a, b)] = clamp((1.16 - q / 62) * (wet(S) ? 0.9 : 1), 0.35, 1.1);
  }
}

/* the ways people were already going before you came */
export function oldWays(S) {
  S.wear = new Array(TILES).fill(0);
  for (let n = 0; n < 3; n++) {
    kept.delete(S);
    const E = errands(S);
    for (const e of E.list) for (const i of e.p) S.wear[i] = Math.min(120, S.wear[i] + e.v * 7);
  }
  kept.delete(S);
  traffic(S);
}

/* close a flight of steps, or open it again. Nothing on foot crosses it either way */
export function closeSteps(S, n) {
  if (S.shutR[n]) S.letBe = S.day + 25;
  S.shutR[n] = S.shutR[n] ? 0 : 1;
  const [a, b] = n ? [1, 2] : [0, 1];
  say(
    S,
    S.shutR[n]
      ? `The steps between ${THE[a]} and ${THE[b]} are closed.`
      : `The steps between ${THE[a]} and ${THE[b]} are open again.`,
    S.shutR[n] ? "bad" : "good",
  );
}

export const barred = (S, a, b) => (S.shutR[0] && Math.min(a, b) === 0) || (S.shutR[1] && Math.max(a, b) === 2);

/* how worn the ground is here, smoothed between tiles */
export function worn(S, x, y) {
  const w = S.wear,
    X = x - 0.5,
    Y = y - 0.5,
    i = Math.floor(X),
    j = Math.floor(Y),
    a = X - i,
    b = Y - j,
    g = (p, q) => (p < 0 || q < 0 || p >= W || q >= H ? 0 : w[q * W + p]);
  return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b;
}
