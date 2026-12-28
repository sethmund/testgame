// The river: how deep, how low, how dirty, and which way it is going.
import { sx, sy } from "./camera.js";
import { INK, rgb, spr } from "./pixels.js";
import { now } from "../sim/calendar.js";
import {
  BRIDGE,
  DAM,
  FALLS,
  H,
  L,
  SPANNED,
  SPRING,
  STREAMS,
  W,
  face,
  half,
  hash,
  hi,
  lake,
  lakeV,
  lie,
  riv,
  soft,
  zone,
} from "../sim/land.js";
import { clamp } from "../sim/util.js";
import { g, ui } from "../ui/state.js";

export const WATERS = ["#a5dfe0", "#6bbdca", "#4a9fb8", "#37859f", "#2b6f8c", "#235d79"].map(rgb);
const BED = [
  ["#8d8a88", "#a19e9a", "#777470"],
  ["#85796a", "#978a79", "#6f6457"],
  ["#a88c62", "#ba9f75", "#8f7550"],
].map((l) => l.map(rgb));
const EDGES = ["#b5b6b3", "#a59c8a", "#d9c188"].map(rgb);
const MUD = [106, 92, 42];
const CELL = 8;
const MOUTH = 81;
/* the banks are not parallel */
const bank = (y, s) => (soft(y * 0.62, s * 9 + 20) - 0.5) * 0.75 + (soft(y * 2.3, s * 5 + 40) - 0.5) * 0.26;
let waterImg = null,
  waterKey = "";

/* how foul the water is across one row. It starts at a bank and spreads until it is everybody's */
let leakDay = -1,
  leakS = null,
  leakL = [];
function leaks() {
  const S = ui.S;
  if (leakS === S && leakDay === (S.day | 0)) return leakL;
  leakS = S;
  leakDay = S.day | 0;
  const l = Object.values(S.src || {}),
    sum = l.reduce((a, e) => a + e.v, 0),
    worst = Math.min(1, Math.max(S.foul[2], S.foul[1] * 0.8)) * 1.15;
  leakL =
    worst < 0.04 || !sum
      ? []
      : l
          .filter((e) => e.v / sum > 0.004)
          .map((e) => ({ y: inAt(e), side: e.x < riv(e.y) ? -1 : 1, v: (e.v / sum) * worst }));
  return leakL;
}
function dirtRow(y) {
  if (y < DAM) return null;
  const l = leaks().filter((e) => y >= e.y);
  if (!l.length) return null;
  const c = riv(y),
    w = half(y) * 2,
    q = l.map((e) => {
      const d = y - e.y,
        mix = Math.min(1, d / 16);
      return [e.side, 0.16 + mix * 0.95, mix, e.v * Math.min(1, d * 1.6 + 0.2)];
    });
  return (x) => {
    let out = 0;
    for (const [side, far, mix, v] of q) {
      // 0 at the bank it came in by, 1 at the other
      const u = Math.max(0, Math.min(1, ((c - x) * side) / w + 0.5)),
        here = 1.25 - u / far;
      out += v * ((here <= 0 ? 0 : here > 1 ? 1 : here) * (1 - mix) * 3.6 + mix);
    }
    return out > 1 ? 1 : out;
  };
}
/* what the works leave in it. No smell to speak of. It comes down black */
export const slagAt = (y) => {
  const S = ui.S,
    l = Object.values(S.ash || {});
  if (y < DAM || !(S.slag > 0.05) || !l.length) return 0;
  let a = 0,
    all = 0;
  for (const e of l) {
    all += e.v;
    if (inAt(e) <= y) a += e.v * Math.min(1, (y - inAt(e)) / 2.5);
  }
  return all ? (a / all) * S.slag : 0;
};
export const dirtAt = (x, y) => {
  const f = dirtRow(y);
  return f ? f(x) : 0;
};

/* where a leak reaches the river */
const inAt = (e) => Math.max(DAM + 0.5, e.y + Math.min(3, Math.abs(e.x - riv(e.y)) * 0.18));

/* the biggest thing that has gone in above here */
export const upstream = (y) =>
  Object.values(ui.S.src || {})
    .filter((e) => inAt(e) <= y)
    .sort((a, b) => b.v - a.v)[0];

/* how much of its bed the river fills, here */
const fills = (y, run) => (y < DAM ? (now(ui.S).wet ? 1 : 0.55) : run);

/* what never changes under the river: 0 is not river or a rock face, otherwise the level it is on, plus one */
let under = null,
  rillK = "";
function bed() {
  under = new Uint8Array(W * CELL * H * CELL);
  for (let r = (SPRING * CELL) | 0; r < MOUTH * CELL; r++) {
    const Y = (r + 0.5) / CELL,
      X0 = riv(Y),
      hw = half(Y);
    for (let c = Math.max(0, ((X0 - hw - 2) * CELL) | 0); c < Math.min(W * CELL, (X0 + hw + 2) * CELL); c++) {
      const X = (c + 0.5) / CELL;
      if (L.t[(Y | 0) * W + (X | 0)] === BRIDGE && Math.abs(X - X0) > hw + bank(Y, X < X0 ? 0 : 1)) continue;
      if (face(X, Y) > 0) continue;
      under[r * W * CELL + c] = zone(X, Y) + 1;
    }
  }
}

function paintRiver(run, from, to) {
  const wet = now(ui.S).wet,
    a = waterImg.data;
  a.fill(0, from * W * CELL * 4, to * W * CELL * 4);
  for (let r = Math.max(from, (SPRING * CELL) | 0); r < Math.min(to, MOUTH * CELL); r++) {
    const Y = (r + 0.5) / CELL,
      X0 = riv(Y),
      hw = half(Y),
      e = [hw + bank(Y, 0), hw + bank(Y, 1)],
      low = wet && Y < DAM ? 1 : fills(Y, run),
      swing = Math.sin(Y * 0.33) * 0.32,
      foul = dirtRow(Y),
      dark = slagAt(Y);
    for (let c = Math.max(0, ((X0 - hw - 2) * CELL) | 0); c < Math.min(W * CELL, (X0 + hw + 2) * CELL); c++) {
      const lv = under[r * W * CELL + c];
      if (!lv) continue;
      const X = (c + 0.5) / CELL,
        d = X - X0,
        s = d < 0 ? 0 : 1,
        u = Math.abs(d),
        w = e[s] * low,
        n = hash(c, r);
      let R,
        G,
        B1,
        al = 255;
      if (u < w) {
        const t = clamp(Math.abs(d / e[s] / low - swing * (1 - u / w)), 0, 1),
          deep = clamp((1 - t * t) * (2.2 + Math.min(2, hw) * 1.15) * (0.55 + 0.45 * low) + (n - 0.5) * 0.35, 0, 4.99),
          q = Math.floor(deep),
          m = Math.round((deep - q) * 4) / 4,
          p = WATERS[q],
          o = WATERS[q + 1];
        R = p[0] + (o[0] - p[0]) * m;
        G = p[1] + (o[1] - p[1]) * m;
        B1 = p[2] + (o[2] - p[2]) * m;
        if (foul) {
          const f = foul(X) + (n - 0.5) * 0.05;
          if (f > 0.04) {
            const m = Math.min(0.9, Math.pow(f, 0.75) * 1.05);
            R = R * (1 - m) + (MUD[0] + (R - 130) * 0.3) * m;
            G = G * (1 - m) + (MUD[1] + (G - 130) * 0.3) * m;
            B1 = B1 * (1 - m) + (MUD[2] + (B1 - 130) * 0.3) * m;
          }
        }
        if (dark > 0.04) {
          const m = Math.min(0.82, dark * 1.15) * (0.8 + 0.2 * soft(X * 1.4, Y * 0.5));
          R = R * (1 - m) + (58 + (R - 130) * 0.25) * m;
          G = G * (1 - m) + (50 + (G - 130) * 0.25) * m;
          B1 = B1 * (1 - m) + (70 + (B1 - 130) * 0.25) * m;
        }
        // thin at the edge, so the bed shows through
        const thin = (w - u) / 0.34;
        if (thin < 1) {
          const b = BED[lv - 1][0],
            m = 0.35 + 0.65 * thin;
          R = b[0] + (R - b[0]) * m;
          G = b[1] + (G - b[1]) * m;
          B1 = b[2] + (B1 - b[2]) * m;
        }
        // it does not end. It gets shallower, and there is more and more marsh in it
        if (Y > 72) {
          const gone = (Y - 72) / (MOUTH - 72);
          if (soft(X * 0.9 + 7, Y * 0.9) * 0.75 + soft(X * 2.6, Y * 2.6 + 5) * 0.25 + (n - 0.5) * 0.1 < gone * 1.08)
            continue;
          al = 255 * clamp(1.5 - gone * 1.1, 0.35, 1);
        }
      } else {
        // wet ground, drying out as it leaves the water
        const wide = u < e[s] ? e[s] - w + 0.7 : 0.7,
          off = (u - w) / wide;
        if (off >= 1 || Y > 71 + soft(X, Y) * 4) continue;
        const b = BED[lv - 1][n < 0.16 ? 1 : n < 0.3 ? 2 : 0],
          m = Math.min(1, off * 1.7);
        R = 96 + (b[0] - 96) * m;
        G = 82 + (b[1] - 82) * m;
        B1 = 62 + (b[2] - 62) * m;
        al = 255 * clamp((1 - off) * 1.7 + (n - 0.5) * 0.25, 0, 1);
      }
      const k = (r * W * CELL + c) * 4;
      a[k] = R;
      a[k + 1] = G;
      a[k + 2] = B1;
      a[k + 3] = al;
    }
  }
  ui.river.getContext("2d").putImageData(waterImg, 0, 0, 0, from, W * CELL, to - from);
}

/* what runs down to it, and from where. Lies under the river, so the river covers the end of it */
function paintRills() {
  const S = ui.S,
    l = Object.values(S.src || {}),
    sum = l.reduce((q, e) => q + e.v, 0),
    show = Math.max(S.foul[1], S.foul[2]) > 0.06 ? l.filter((e) => e.v / sum > 0.06) : [],
    k = show.map((e) => `${e.x},${e.y},${Math.round((e.v / sum) * 6)}`).join();
  if (k === rillK && ui.rills) return;
  rillK = k;
  if (!ui.rills) {
    ui.rills = document.createElement("canvas");
    ui.rills.width = W * CELL;
    ui.rills.height = H * CELL;
  }
  const x = ui.rills.getContext("2d");
  x.clearRect(0, 0, W * CELL, H * CELL);
  for (const e of show) {
    const y1 = inAt(e),
      x1 = riv(y1),
      y0 = e.y + 0.9,
      n = Math.ceil(Math.hypot(x1 - e.x, y1 - y0) * CELL),
      fat = 0.17 + 0.34 * Math.sqrt(e.v / sum);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        b = Math.sin(t * Math.PI),
        X = (e.x + (x1 - e.x) * t + Math.sin(t * 9 + e.x) * 0.35 * b) * CELL,
        Y = (y0 + (y1 - y0) * t + Math.sin(t * 7 + e.y) * 0.3 * b) * CELL,
        h = fat * (0.6 + 0.7 * t) * CELL;
      for (const [q, c] of [
        [1, "rgba(92,72,38,.3)"],
        [0.6, "#65502c"],
      ]) {
        x.fillStyle = hash(i, 5) < 0.5 ? c : c === "#65502c" ? "#5c4826" : c;
        x.fillRect(Math.round(X - h * q), Math.round(Y - h * q * 0.8), Math.ceil(h * q * 2), Math.ceil(h * q * 1.6));
      }
    }
  }
}

/* boulders in the fast water */
const ROCKS = [14.6, 17.4, 29.8, 32.6, 36.2, 47.5, 60.4].map((y, i) => ({
  y,
  x: riv(y) + (hash(i, 77) - 0.5) * half(y) * 1.1,
  r: 0.6 + hash(i, 31) * 0.3,
}));

let strip = 0,
  doing = null,
  rested = 0;

export function river(run, y0, y1, ms) {
  const S = ui.S,
    z = ui.cam.z,
    C = now(S),
    q = (v) => Math.round(v * 12) / 12,
    k = `${q(run)}|${q(S.foul[1])}|${q(S.foul[2])}|${q(S.slag || 0)}|${leaks().map((e) => e.y.toFixed(1) + Math.round(Math.log2(e.v)))}|${C.wet}`,
    all = H * CELL;
  if (!ui.river) {
    ui.river = document.createElement("canvas");
    ui.river.width = W * CELL;
    ui.river.height = all;
    waterImg = ui.river.getContext("2d").createImageData(W * CELL, all);
    bed();
  }
  // a new canyon gets it whole. After that a change comes down the river a strip at a time
  if (doing !== S) {
    doing = S;
    waterKey = k;
    paintRills();
    paintRiver(q(run), 0, all);
    strip = all;
  } else if (strip < all) {
    const to = Math.min(all, strip + 20);
    paintRiver(q(run), strip, to);
    strip = to;
    if (strip >= all) rested = ms + 900;
  } else if (k !== waterKey && ms > rested) {
    waterKey = k;
    paintRills();
    strip = (SPRING * CELL) | 0;
  }
  g.drawImage(ui.rills, sx(0), sy(0), W * z, H * z);
  g.drawImage(ui.river, sx(0), sy(0), W * z, H * z);

  // the current: short strokes that ride the bends
  const quick = C.wet ? 1.7 : 0.8,
    e = Math.max(1.4, z * 0.07);
  for (let i = 0; i < 110; i++) {
    const span = 72 - SPRING - 1,
      y = SPRING + 1 + ((hash(i, 3) * span + (ms / 1000) * quick * (0.8 + hash(i, 4) * 0.7)) % span);
    if (y < y0 - 1 || y > y1 + 1 || (y > DAM - 1.5 && y < DAM + 3.6) || (y > FALLS - 0.6 && y < FALLS + 3.4)) continue;
    const lane = (hash(i, 5) - 0.5) * 1.5,
      w = half(y) * fills(y, run),
      f = dirtAt(riv(y) + lane * w, y);
    g.fillStyle = f > 0.4 ? "rgba(214,196,140,.42)" : i % 3 ? "rgba(188,234,238,.5)" : "rgba(255,255,255,.62)";
    for (let j = 0; j < 4 + (i % 4); j++) {
      const Y = y - j * 0.17;
      g.fillRect(Math.round(sx(riv(Y) + lane * w)), Math.round(sy(Y)), e, Math.ceil(z * 0.17));
    }
  }
  for (const r of ROCKS) {
    if (r.y < y0 - 2 || r.y > y1 + 2) continue;
    const m = spr("riverrock", 17, 12, (R, o) => {
        o("#5f5c68", 8, 7, 8, 4.5);
        o("#84818e", 7, 6, 6, 3.4);
        o("#a5a2ad", 6, 5, 3.4, 1.8);
      }),
      s = (z / 16) * r.r;
    if (Math.abs(r.x - riv(r.y)) < half(r.y) * fills(r.y, run)) {
      g.fillStyle = "rgba(240,252,253,.8)";
      for (let i = 0; i < 9; i++) {
        const a = 3.5 + (i / 8) * 2.5 + Math.sin(ms / 300 + i) * 0.06;
        g.fillRect(
          sx(r.x + Math.cos(a) * 0.62 * r.r),
          sy(r.y - 0.1 - Math.abs(Math.sin(a)) * -0.36 * r.r) - 4 * s,
          e * 1.5,
          e,
        );
      }
      for (const u of [-0.45, 0.45])
        for (let i = 0; i < 3; i++)
          g.fillRect(sx(r.x + u * r.r * (1 + i * 0.18)), sy(r.y + 0.12 + i * 0.22), e, z * 0.16);
    }
    g.drawImage(m, sx(r.x) - (m.width * s) / 2, sy(r.y) - m.height * s * 0.6, m.width * s, m.height * s);
  }

  if (y0 < FALLS + 6 && y1 > FALLS - 2) falls(run, ms);
}

/* over the edge, down the rock, and into the pool it has dug for itself */
const BRINK = riv(FALLS),
  CURTAIN = half(FALLS) + 0.12,
  THREADS = 26,
  /* where the rock starts and stops under each thread of it */
  FALLING = Array.from({ length: THREADS }, (_, i) => {
    const x = BRINK + ((i + 0.5) / THREADS - 0.5) * 2 * CURTAIN;
    let a = FALLS - 2;
    while (a < FALLS + 3 && face(x, a) <= 0) a += 0.05;
    let b = a;
    while (b < a + 4 && face(x, b) > 0) b += 0.05;
    return { x, a: a - 0.1, b: b + 0.12 };
  });
function falls(run, ms) {
  const z = ui.cam.z,
    w = ((CURTAIN * 2) / THREADS) * z + 1,
    e = Math.max(1.4, z * 0.07),
    f = dirtAt(BRINK, FALLS),
    dark = slagAt(FALLS),
    tone =
      dark > 0.45
        ? ["#5d5568", "#a79db2", "#453e52", "#cfc8d6"]
        : f > 0.35
          ? ["#a99a66", "#d2c696", "#85774a", "#ece3bd"]
          : ["#6fbfce", "#c3eaf0", "#3f8fa8", "#f7fdfe"];
  // the pool, churned white where it lands
  const pool = FALLING[THREADS >> 1].b;
  for (const [r, c, al] of [
    [1.5, tone[2], 0.55],
    [1.22, tone[0], 0.7],
    [0.98, tone[1], 0.75],
  ]) {
    g.globalAlpha = al * (0.45 + 0.55 * run);
    g.fillStyle = c;
    const h = 0.36 + r * 0.36 + Math.sin(ms / 480 + r * 5) * 0.03;
    for (let q = -6; q <= 6; q++) {
      const u = q / 6.5,
        W1 = CURTAIN * run * r * Math.sqrt(1 - u * u) * (1 + 0.05 * Math.sin(ms / 260 + q));
      g.fillRect(sx(BRINK - W1), sy(pool + 0.22 + u * h), W1 * 2 * z, ((h * 2) / 13) * z + 1);
    }
  }
  g.globalAlpha = 1;
  FALLING.forEach((t, i) => {
    const u = ((i + 0.5) / THREADS - 0.5) * 2;
    if (Math.abs(u) > run) return;
    // low water breaks into separate threads
    if (run < 0.8 && hash(i, 57) > run + 0.15) return;
    const n = 16,
      h = (t.b - t.a) / n;
    for (let j = 0; j < n; j++) {
      const y = t.a + h * j,
        fall = (ms / 430 + (hash(i >> 1, 9) + hash(i, 9) * 0.25) * 3 - (j * 0.085) / (1 + j * 0.012) + 9) % 1,
        c = fall < 0.16 ? tone[3] : fall < 0.5 ? tone[1] : hash(i >> 1, 13) < 0.72 ? tone[0] : tone[2];
      g.fillStyle = c;
      g.fillRect(sx(t.x) - w / 2, sy(y), w, h * z + 1);
    }
    // smooth and dark where it bends over, bright just after
    g.fillStyle = tone[2];
    g.fillRect(sx(t.x) - w / 2, sy(t.a) - e * 1.5, w, e * 1.5);
    g.fillStyle = tone[3];
    g.fillRect(sx(t.x) - w / 2, sy(t.a), w, e * (0.8 + hash(i, 4)));
  });
  // spray
  for (let i = 0; i < 26 * run; i++) {
    const t = (ms / 1000 + hash(i, 21)) % 1,
      u = (hash(i, 22) - 0.5) * 2.3,
      s = z * (0.12 + t * 0.26);
    g.fillStyle = `rgba(244,252,253,${0.62 * (1 - t)})`;
    g.fillRect(sx(BRINK + u * CURTAIN * run) - s / 2, sy(pool + 0.1 - t * 0.9 + hash(i, 23) * 0.35), s, s * 0.7);
  }
}

/* plank bridges, square across the current. Each is painted once, in the same small blocks as everything else */
const DECK = 0.58;
let deckArt = null;
const decks = () =>
  (deckArt =
    deckArt ||
    SPANNED.map((b) => {
      const R = Math.ceil(b.r + 1.6),
        c = document.createElement("canvas"),
        n = R * 2 * CELL;
      c.width = c.height = n;
      const x = c.getContext("2d");
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const X = (i + 0.5) / CELL - R,
            Y = (j + 0.5) / CELL - R,
            u = X * b.nx + Y * b.ny,
            v = -X * b.ny + Y * b.nx,
            w = Math.abs(v),
            end = b.r - Math.abs(u);
          let col = "";
          if (end > 0 && w < DECK) {
            const plank = Math.floor((u + b.r) * 3.2),
              seam = (((u + b.r) * 3.2) % 1) * (CELL / 3.2) < 0.9;
            col =
              w > DECK - 0.13 || end < 0.13
                ? INK
                : w > DECK - 0.27
                  ? v < 0
                    ? "#8a5a3a"
                    : "#5d3b28"
                  : seam
                    ? "#6b4529"
                    : ["#b1814f", "#a37243", "#bb8d5b", "#996a3e"][(plank * 7 + (b.y | 0)) % 4];
            // a post at each corner
            if (end < 0.5 && end > 0.13 && w > DECK - 0.36) col = end > 0.38 ? INK : v < 0 ? "#a97648" : "#7d5236";
          } else if (end > 0.1) {
            // its shadow, on the side away from the light
            const s = (X - 0.12) * b.nx + (Y - 0.34) * b.ny,
              q = -(X - 0.12) * b.ny + (Y - 0.34) * b.nx;
            if (Math.abs(q) < DECK && Math.abs(s) < b.r - 0.1) col = "rgba(20,24,40,.34)";
          }
          if (!col) continue;
          x.fillStyle = col;
          x.fillRect(i, j, 1, 1);
        }
      return { c, R };
    }));
export function bridges() {
  const z = ui.cam.z;
  decks().forEach((d, i) => {
    const b = SPANNED[i];
    g.drawImage(d.c, Math.round(sx(b.x - d.R)), Math.round(sy(b.y - d.R)), d.R * 2 * z, d.R * 2 * z);
  });
}

/* what comes down off the snow. It swells when it rains and hardly moves when it does not */
const BECKS = STREAMS.map((l) => {
  const out = [];
  for (let i = 1; i < l.length; i++) {
    const [ax, ay] = l[i - 1],
      [bx, by] = l[i],
      n = Math.ceil(Math.hypot(bx - ax, by - ay) * CELL);
    for (let q = 0; q < n; q++) out.push([ax + ((bx - ax) * q) / n, ay + ((by - ay) * q) / n]);
  }
  // corners worn round
  return out.map((_, i) => {
    let X = 0,
      Y = 0,
      n = 0;
    for (let q = Math.max(0, i - 7); q <= Math.min(out.length - 1, i + 7); q++) {
      X += out[q][0];
      Y += out[q][1];
      n++;
    }
    return [X / n, Y / n];
  });
});
export function becks(full, ms) {
  const z = ui.cam.z,
    w = 0.15 + 0.2 * full,
    block = (X, Y, r, c) => {
      g.fillStyle = c;
      const q = Math.max(1, Math.round(r * 2 * CELL)) / CELL;
      g.fillRect(
        sx(Math.round((X - q / 2) * CELL) / CELL),
        sy(Math.round((Y - q / 2) * CELL) / CELL),
        Math.ceil(q * z),
        Math.ceil(q * z),
      );
    };
  const v = lakeV(ui.S.cap) * clamp(ui.S.R / ui.S.cap, 0, 1);
  for (const l of BECKS) {
    const l2 = l
      .map(([x, y], i) => [x, y, w * (0.55 + (0.6 * i) / l.length)])
      .filter(([x, y]) => !lake(x, y, v) && Math.abs(x - riv(y)) > half(y) * 0.6);
    l2.forEach(([x, y, r], i) => block(x, y + 0.05, r + 0.1 + (hash(i >> 2, 81) < 0.4 ? 0.09 : 0), "#6b6a66"));
    for (const [x, y, r] of l2) block(x, y, r, "#37859f");
    for (const [x, y, r] of l2) block(x - 0.05, y - 0.05, r * 0.55, "#4a9fb8");
    for (let i = 0; i < 16; i++) {
      const at = Math.floor(((ms / 5200) * (0.6 + full) + i / 16) * l2.length) % l2.length,
        p = l2[at];
      if (p) block(p[0], p[1], 0.07, "#e2f6f8");
    }
  }
}

/* where the river itself comes from: over the last ledge, out of the snow */
export function source(full, ms) {
  const z = ui.cam.z,
    X = riv(SPRING + 0.3),
    top = SPRING - 2.5,
    w = 0.5 + 0.3 * full,
    e = 1 / CELL;
  for (let i = -Math.round(w * CELL) - 1; i <= Math.round(w * CELL) + 1; i++)
    for (let j = 0; j < 2.9 * CELL; j++) {
      const edge = Math.abs(i) > w * CELL,
        n = hash(i + 9, j),
        f = (ms / 520 + hash(i, 3) * 2 - j * 0.09 + 9) % 1;
      g.fillStyle = edge ? (n < 0.5 ? "#4c4a59" : "#3d3b49") : f < 0.2 ? "#f7fdfe" : f < 0.55 ? "#a9dbe4" : "#5fb0c4";
      g.fillRect(sx(X + i * e), sy(top + j * e), Math.ceil(z * e), Math.ceil(z * e));
    }
  for (let i = 0; i < 9; i++) {
    const t = (ms / 900 + hash(i, 61)) % 1,
      s = z * (0.14 + t * 0.2);
    g.fillStyle = `rgba(244,252,253,${0.75 * (1 - t)})`;
    g.fillRect(sx(X + (hash(i, 62) - 0.5) * 2) - s / 2, sy(SPRING + 0.4 - t * 0.5), s, s * 0.7);
  }
}

/* the water over the Lowlands: everything lower than it is deep. Painted when it has moved, not every frame */
let floodK = "";
export function flooded() {
  const S = ui.S,
    N = 4,
    // comes up in a day, goes down over the last few
    now1 = S.lastFlood * Math.min(1, Math.max(0, (S.flood - S.day) / 5)),
    e = Math.round(now1 * 25) / 25,
    z = ui.cam.z;
  if (!ui.over) {
    ui.over = document.createElement("canvas");
    ui.over.width = W * N;
    ui.over.height = H * N;
  }
  if (floodK !== e) {
    floodK = e;
    const c = ui.over.getContext("2d");
    c.clearRect(0, 0, W * N, H * N);
    for (let j = Math.floor((FALLS + 1.5) * N); j < H * N; j++)
      for (let i = 0; i < W * N; i++) {
        const x = (i + 0.5) / N,
          y = (j + 0.5) / N;
        if (hi(x, y) > 1 || zone(x, y) < 2) continue;
        const u = e - lie(x, y) - (soft(x * 1.9, y * 1.9) - 0.5) * 0.09,
          t = hash(i, j);
        if (u < 0) continue;
        c.fillStyle =
          u < 0.025
            ? "#d8cfa4"
            : u < 0.07
              ? "#8f9c82"
              : u < 0.3
                ? t < 0.1
                  ? "#7f9a8d"
                  : "#6f8d83"
                : u < 0.6
                  ? t < 0.08
                    ? "#668a86"
                    : "#5a7d7b"
                  : t < 0.06
                    ? "#577c7e"
                    : "#4b6d70";
        c.fillRect(i, j, 1, 1);
      }
  }
  g.drawImage(ui.over, sx(0), sy(0), W * z, H * z);
}
/* a few long ripples going the way the water is going */
export function ripples(ms) {
  const S = ui.S,
    z = ui.cam.z,
    e = Math.max(1.4, z * 0.07),
    d = S.lastFlood * Math.min(1, (S.flood - S.day) / 5);
  for (let i = 0; i < 60; i++) {
    const y = FALLS + 3 + ((hash(i, 71) * 36 + (ms / 1000) * (0.5 + hash(i, 72))) % 36),
      x = hash(i, 73) * W;
    if (lie(x, y) > d - 0.1 || hi(x, y) > 1) continue;
    g.fillStyle = "rgba(214,224,206,.5)";
    g.fillRect(sx(x), sy(y), z * (0.4 + hash(i, 74) * 0.5), e);
  }
}
