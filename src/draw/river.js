// The river: how deep, how low, how dirty, and which way it is going.
import { sx, sy } from "./camera.js";
import { INK, rgb, spr } from "./pixels.js";
import { now } from "../sim/calendar.js";
import { BRIDGE, DAM, FALLS, H, L, SPRING, W, face, half, hash, hi, riv, soft, zone } from "../sim/land.js";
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
const MOUTH = 75.5;
/* the banks are not parallel */
const bank = (y, s) => (soft(y * 0.62, s * 9 + 20) - 0.5) * 0.75 + (soft(y * 2.3, s * 5 + 40) - 0.5) * 0.26;
let waterImg = null,
  waterKey = "";

/* how much of its bed the river fills, here */
const fills = (y, run) => (y < DAM ? (now(ui.S).wet ? 1 : 0.55) : run);

function paintRiver(run, dirt) {
  const S = ui.S,
    wet = now(S).wet;
  if (!ui.river) {
    ui.river = document.createElement("canvas");
    ui.river.width = W * CELL;
    ui.river.height = H * CELL;
    waterImg = ui.river.getContext("2d").createImageData(W * CELL, H * CELL);
  }
  const a = waterImg.data;
  a.fill(0);
  for (let r = (SPRING * CELL) | 0; r < MOUTH * CELL; r++) {
    const Y = (r + 0.5) / CELL,
      X0 = riv(Y),
      hw = half(Y),
      e = [hw + bank(Y, 0), hw + bank(Y, 1)],
      low = wet && Y < DAM ? 1 : fills(Y, run),
      f = Y < DAM ? 0 : dirt[Y < FALLS + 2 ? 0 : 1],
      swing = Math.sin(Y * 0.33) * 0.32;
    for (let c = Math.max(0, ((X0 - hw - 1) * CELL) | 0); c < Math.min(W * CELL, (X0 + hw + 1) * CELL); c++) {
      const X = (c + 0.5) / CELL,
        d = X - X0,
        s = d < 0 ? 0 : 1,
        u = Math.abs(d),
        w = e[s] * low,
        n = hash(c, r);
      if (L.t[(Y | 0) * W + (X | 0)] === BRIDGE && u > e[s]) continue;
      if (face(X, Y) > 0) continue;
      let col,
        al = 255;
      if (u < w) {
        const t = clamp(Math.abs(d / e[s] / low - swing * (1 - u / w)), 0, 1),
          deep = (1 - t * t) * (2.2 + hw * 1.15) * (0.55 + 0.45 * low) + 0.5 + (((c + r) & 1) - 0.5) * 0.55;
        col = u > w - 0.13 ? WATERS[n < 0.5 ? 0 : 1] : WATERS[clamp(Math.round(deep), 1, 5)];
        if (f > 0.03) {
          const m = Math.min(0.82, f * 0.95);
          col = col.map((v, i) => v * (1 - m) + (MUD[i] + (v - 130) * 0.3) * m);
        }
        if (Y > MOUTH - 3 && n < (Y - MOUTH + 3) / 3) continue;
      } else if (u < e[s]) col = u < w + 0.14 ? [92, 80, 62] : BED[zone(X, Y)][n < 0.16 ? 1 : n < 0.3 ? 2 : 0];
      else if (u < Math.max(e[s] + 0.13, hw + 0.06)) {
        if (Y > 73) continue;
        col = u < e[s] + 0.13 ? [66, 56, 62] : EDGES[zone(X, Y)];
        al = u < e[s] + 0.13 ? 150 : 255;
      } else continue;
      const k = (r * W * CELL + c) * 4;
      a[k] = col[0];
      a[k + 1] = col[1];
      a[k + 2] = col[2];
      a[k + 3] = al;
    }
  }
  ui.river.getContext("2d").putImageData(waterImg, 0, 0);
}

/* boulders in the fast water */
const ROCKS = [14.6, 17.4, 29.8, 32.6, 36.2, 47.5, 60.4].map((y, i) => ({
  y,
  x: riv(y) + (hash(i, 77) - 0.5) * half(y) * 1.1,
  r: 0.6 + hash(i, 31) * 0.3,
}));

const SPANS = (() => {
  const out = [];
  for (let y = 0; y < H; y++) {
    let a = -1;
    for (let x = 0; x <= W; x++) {
      const on = x < W && L.t[y * W + x] === BRIDGE;
      if (on && a < 0) a = x;
      if (!on && a >= 0) {
        const p = out.find((s) => s.y + s.h === y);
        if (p) {
          p.h++;
          p.a = Math.min(p.a, a);
          p.b = Math.max(p.b, x);
        } else out.push({ y, h: 1, a, b: x });
        a = -1;
      }
    }
  }
  return out;
})();

export function river(run, y0, y1, ms) {
  const S = ui.S,
    z = ui.cam.z,
    C = now(S),
    q = (v) => Math.round(v * 12) / 12,
    dirt = [q(S.foul[1] * 0.5 + S.muck[1] * 0.2 * C.wet), q(Math.min(1, S.foul[2]))],
    k = `${q(run)}|${dirt}|${C.wet}`;
  if (k !== waterKey || !ui.river) {
    waterKey = k;
    paintRiver(q(run), dirt);
  }
  g.drawImage(ui.river, sx(0), sy(0), W * z, H * z);

  // the current: short strokes that ride the bends
  const quick = C.wet ? 1.7 : 0.8,
    e = Math.max(1.4, z * 0.07);
  for (let i = 0; i < 150; i++) {
    const span = MOUTH - 4 - SPRING - 1,
      y = SPRING + 1 + ((hash(i, 3) * span + (ms / 1000) * quick * (0.8 + hash(i, 4) * 0.7)) % span);
    if (y < y0 - 1 || y > y1 + 1 || (y > DAM - 1.5 && y < DAM + 3.6) || (y > FALLS - 0.6 && y < FALLS + 3.4)) continue;
    const lane = (hash(i, 5) - 0.5) * 1.5,
      w = half(y) * fills(y, run),
      f = y < DAM ? 0 : dirt[y < FALLS ? 0 : 1];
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

  // the falls
  if (y0 < FALLS + 5 && y1 > FALLS - 2) {
    const top = FALLS - 0.05,
      foot = FALLS + 3.05,
      f = dirt[0],
      strands = 15;
    for (let i = 0; i < strands; i++) {
      const u = ((i + 0.5) / strands - 0.5) * 2;
      if (Math.abs(u) > run) continue;
      const X0 = riv(top) + u * half(top),
        X1 = riv(foot) + u * half(foot) * 1.05,
        w = (half(foot) * 2.1 * z) / strands + 1;
      for (let j = 0; j < 12; j++) {
        const t = j / 12,
          m = (ms / 520 + hash(i, 9) - j * 0.09 + 2) % 1,
          c = f > 0.35 ? ["#a99a66", "#c8bb8b", "#8d7f50"] : ["#7cc6d3", "#e9f8fa", "#4b9db4"];
        g.fillStyle = m < 0.34 ? c[1] : hash(i, (j / 4) | 0) < 0.62 ? c[0] : c[2];
        g.fillRect(sx(X0 + (X1 - X0) * t) - w / 2, sy(top + (foot - top) * t), w, ((foot - top) / 12) * z + 1);
      }
    }
    g.fillStyle = "#e9f8fa";
    g.fillRect(sx(riv(top) - half(top) * run), sy(top) - e, half(top) * run * 2 * z, e * 1.6);
    for (let i = 0; i < 22 * run; i++) {
      const t = (ms / 900 + hash(i, 21)) % 1,
        u = (hash(i, 22) - 0.5) * 2.5;
      g.fillStyle = `rgba(244,252,253,${0.75 * (1 - t)})`;
      const s = z * (0.16 + t * 0.2);
      g.fillRect(
        sx(riv(foot) + u * half(foot) * run) - s / 2,
        sy(foot + 0.05 - t * 0.55 + hash(i, 23) * 0.3),
        s,
        s * 0.7,
      );
    }
  }
}

/* plank bridges, drawn over the water */
export function bridges() {
  const z = ui.cam.z,
    k = z / 16;
  for (const s of SPANS) {
    const a = s.a - 0.55,
      w = s.b - s.a + 1.1,
      x = sx(a),
      y = sy(s.y + 0.06),
      h = (s.h - 0.12) * z;
    g.fillStyle = "rgba(20,24,40,.34)";
    g.fillRect(x + 3 * k, y + h, w * z - 6 * k, 5 * k);
    g.fillStyle = INK;
    g.fillRect(x - k, y - 3 * k, w * z + 2 * k, h + 5 * k);
    const n = Math.round(w * 4);
    for (let i = 0; i < n; i++) {
      g.fillStyle = ["#a87a4e", "#98693f", "#b38658", "#8f6340"][(i * 7 + s.y) % 4];
      g.fillRect(x + (i * w * z) / n, y, (w * z) / n - Math.max(1, k * 0.7), h);
    }
    for (const Y of [y - 2 * k, y + h - 1.5 * k]) {
      g.fillStyle = "#5d3b28";
      g.fillRect(x, Y, w * z, 2.4 * k);
      g.fillStyle = "#7d5236";
      g.fillRect(x, Y, w * z, k);
    }
    g.fillStyle = "#4d3124";
    for (let i = 0; i <= Math.round(w / 1.3); i++)
      for (const Y of [y - 5 * k, y + h - 4 * k])
        g.fillRect(x + (i * (w * z - 2.6 * k)) / Math.round(w / 1.3), Y, 2.6 * k, 5.6 * k);
  }
}

/* the river out of its bed: brown at the edge, deeper toward the middle */
export function flooded(y0, y1) {
  const S = ui.S,
    reach = 4 + (S.lastFlood || 0.5) * 11 * Math.min(1, (S.flood - S.day) / 4),
    n = 0.25;
  for (let y = Math.max(FALLS + 2, y0); y < Math.min(y1, 76); y += n) {
    const c = riv(y),
      Y = Math.round(sy(y)),
      h = Math.round(sy(y + n)) - Y;
    for (let x = Math.max(0, Math.floor(c - reach - 3)); x < Math.min(W, c + reach + 3); x += n) {
      const d = Math.abs(x - c),
        e = reach + soft(x * 0.5, y * 0.5) * 4 - 2 + soft(x * 1.9, y * 1.9);
      if (d > e || d < half(y) - 0.4 || hi(x, y) > 1) continue;
      const t = hash((x / n) | 0, (y / n) | 0);
      g.fillStyle =
        e - d < 0.35 ? "#b9b48a" : e - d < 1.4 ? (t < 0.2 ? "#83937c" : "#8c9b82") : t < 0.12 ? "#7f9a8d" : "#6c8a80";
      const X = Math.round(sx(x));
      g.fillRect(X, Y, Math.round(sx(x + n)) - X, h);
    }
  }
}
