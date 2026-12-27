// Painting the land and the reservoir.
import { peaks } from "./peaks.js";
import { INK } from "./pixels.js";
import { now } from "../sim/calendar.js";
import { CAN } from "../sim/index.js";
import {
  BRIDGE,
  DAM,
  GRASS,
  H,
  L,
  ROAD,
  ROCK,
  SPRING,
  W,
  alpine,
  at,
  clay,
  half,
  hash,
  hi,
  lake,
  lakeV,
  riv,
  stone,
  zone,
} from "../sim/land.js";
import { clamp } from "../sim/util.js";
import { P, ui } from "../ui/state.js";

export const LAND = [
  // thin alpine grass
  { g: ["#8c9983", "#98a58e", "#7f8c77"], b: ["#a9aaa6", "#b8b9b5", "#989a97"], t: "#66745f" },
  // earth trodden flat by carts
  { g: ["#94846a", "#9f8f74", "#877860"], b: ["#a09a8c", "#ada799", "#918b7e"], t: "#6f6a4a" },
  { g: ["#93b153", "#9eba5d", "#87a54a"], b: ["#d6bd80", "#dec78d", "#cab072"], t: "#6c8c38" },
];

export const SAND = ["#cf9c63", "#d8a86f", "#c28e57"];

const BOG = ["#5c7a55", "#66855d", "#51704e"];

/* painted in cells a quarter of a tile wide, so slopes, banks and marsh have soft edges */
export function paint() {
  const N = 4,
    C = P / N,
    c = (ui.land = document.createElement("canvas"));
  c.width = W * P;
  c.height = H * P;
  const x = c.getContext("2d"),
    px = (col, i, j) => {
      x.fillStyle = col;
      x.fillRect(i * C, j * C, C, C);
    },
    { lev, face, hash, soft, damp, arid, half } = CAN,
    tt = (i, j) => (i < 0 || j < 0 || i >= W || j >= H ? ROCK : L.t[j * W + i]);
  const wide = W * N,
    LV = new Float32Array(wide * H * N);
  for (let j = 0; j < H * N; j++) for (let i = 0; i < wide; i++) LV[j * wide + i] = lev((i + 0.5) / N, (j + 0.5) / N);
  const lv = (i, j) => (i < 0 || j < 0 || i >= wide || j >= H * N ? 4 : LV[j * wide + i]);
  for (let j = 0; j < H * N; j++)
    for (let i = 0; i < wide; i++) {
      const X = (i + 0.5) / N,
        Y = (j + 0.5) / N,
        h = lv(i, j),
        k = zone(X, Y),
        n = hash(i, j),
        m = soft(X * 1.3, Y * 1.3),
        d = Math.abs(X - riv(Y)),
        pick = n < 0.2 ? 1 : n < 0.4 ? 2 : 0,
        f = h < 4 ? face(X, Y) : 0,
        hw = half(Y);
      if (h >= 4) {
        const w = Math.sin(X * 0.9 + Y * 2.1 + soft(X * 0.3, Y * 0.3) * 9);
        let col = SAND[w > 0.72 ? 1 : w < -0.8 ? 2 : n < 0.12 ? 2 : 0];
        if (m > 0.8) col = "#b98452";
        const up = alpine(X, Y),
          grey = up > 0.3 + soft(X * 0.9, Y * 0.9) * 0.4;
        if (grey) col = ["#77747f", "#83808b", "#6b6874"][pick];
        px(col, i, j);
        const s = lv(i, j + 1) < 4,
          e = lv(i + 1, j) < 4,
          l = lv(i - 1, j) < 4,
          u = lv(i, j - 1) < 4;
        if (s) px(grey ? "#d5d8e0" : "#f4d6a2", i, j);
        else if (e || l) px(grey ? "#bfc2cc" : "#ebc48c", i, j);
        else if (u) px(grey ? "#4d4b59" : "#8a5836", i, j);
        else if (lv(i, j + 2) < 4) px(grey ? "#a5a5b0" : "#dcae76", i, j);
        continue;
      }
      if (f) {
        if (d < hw) {
          px("#4d9ab0", i, j);
          continue;
        }
        let top = h;
        for (let q = 1; q < 15; q++)
          if (lv(i, j - q) > h + 0.1) {
            top = lv(i, j - q);
            break;
          }
        const R =
            top >= 4
              ? alpine(X, Y) > 0.45
                ? ["#8f8d9b", "#7d7b8a", "#6b6979", "#595768"]
                : ["#b9683f", "#a65a36", "#93502f", "#7f4329"]
              : top >= 2.9
                ? ["#8d8893", "#7e7985", "#6f6a76", "#5f5a67"]
                : ["#a0694a", "#8f5c40", "#7e5038", "#6b432f"],
          band = ((Math.floor((Y + Math.sin(X * 0.7) * 0.3) * N) % 5) + 5) % 5;
        let col = R[Math.min(3, Math.floor(f * 3.2 + (band === 0 ? 1 : 0)))];
        if (hash(i, j >> 3) < 0.16) col = R[3];
        else if (n < 0.07) col = R[0];
        px(col, i, j);
        if (lv(i, j - 1) > h + 0.1) px(INK, i, j);
        continue;
      }
      if (h % 1) {
        px(n < 0.5 ? "#8b8a78" : n < 0.8 ? "#97967f" : "#7c7b6b", i, j);
        if (lv(i, j + 1) < h || lv(i - 1, j) < h || lv(i + 1, j) < h) px("#c4c2a8", i, j);
        else if (lv(i, j - 1) < h) px("#5f5e54", i, j);
        else if (k === 1 && n < 0.3) px("#5a7a49", i, j);
        continue;
      }
      const wet = damp(X, Y),
        dry = arid(X, Y),
        dn = soft(X * 2.3 + 40, Y * 2.3);
      let col;
      if (d < hw && !(Y > 74 && wet > 0.62 && dn < (wet - 0.62) * 1.7))
        col = d > hw - 0.28 && Y < 76 ? "#2f6880" : n < 0.06 ? "#4a92aa" : "#3f8199";
      else if (wet > 0.18 && dn + (n - 0.5) * 0.25 < (wet - 0.18) * 1.15)
        col = m > 0.6 - wet * 0.1 ? (n < 0.1 ? "#55908f" : "#3d7075") : BOG[pick];
      else if (d < hw + 0.8 + (dn - 0.5) * 0.7 && Y < 77) col = LAND[k].b[pick];
      else if (dry > 0 && dn * 0.8 + (n - 0.5) * 0.35 + 0.12 < dry)
        col = dry < 0.55 && n < 0.4 ? "#b9ab66" : SAND[pick];
      else if (dry > 0.02 && dn < dry * 1.6) col = ["#aeb05e", "#b7b866", "#a3a556"][pick];
      else if (wet > 0.04 && dn < wet * 3) col = ["#7f9f54", "#88a85c", "#76954d"][pick];
      else if (k === 0 && Y < 17 && soft(X * 0.8 + 3, Y * 0.8) + n * 0.12 > 0.62 + (Y - 11) * 0.05)
        col = ["#e6ecf1", "#f3f6fa", "#cfd9e3"][pick];
      else if (clay(X, Y)) col = ["#b4623f", "#c2714b", "#a05435"][pick];
      else if (k === 1 && m > 0.7) col = ["#7c8556", "#87905f", "#717a4d"][pick];
      else if (k === 0 && stone(X, Y)) col = ["#87838a", "#938f95", "#7a767d"][pick];
      else col = LAND[k].g[pick];
      px(col, i, j);
      if (d > hw && (face(X, Y - 0.3) || face(X, Y - 0.75))) {
        x.fillStyle = "#1d1a2440";
        x.fillRect(i * C, j * C, C, C);
      }
    }
  peaks(x);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const t = tt(i, j),
        X = i * P,
        Y = j * P,
        a = hash(i + 7, j + 3),
        b = hash(i + 31, j + 17),
        k = zone(i + 0.5, j + 0.5);
      if (t === GRASS && a < [0.2, 0.12, 0.4][k] * (1 - arid(i + 0.5, j + 0.5))) {
        const u = X + 2 + ((b * 10) | 0),
          v = Y + 4 + ((hash(i, j + 90) * 8) | 0);
        x.fillStyle = LAND[k].t;
        x.fillRect(u, v, 1, 4);
        x.fillRect(u + 2, v - 1, 1, 5);
        x.fillRect(u + 4, v, 1, 4);
        if (k === 2 && b < 0.22) {
          x.fillStyle = ["#f4ecd8", "#f2c14e", "#d98fb0"][i % 3];
          x.fillRect(u + 6, v, 2, 2);
        }
      }
      if (t === BRIDGE) {
        x.fillStyle = "#8a5e3f";
        x.fillRect(X, Y, P, P);
        x.fillStyle = "#5d3b28";
        for (let n = 0; n < 4; n++) x.fillRect(X + n * 4, Y, 1, P);
        x.fillStyle = "#6b4732";
        if (tt(i, j - 1) !== BRIDGE) x.fillRect(X, Y, P, 2);
        if (tt(i, j + 1) !== BRIDGE) x.fillRect(X, Y + P - 2, P, 2);
      }
      if (t === ROAD) {
        const ramp = [0, 1, 2, 3].some((n) => face(i + 0.5, j + n / 4)),
          des = j > 65 && i > 31;
        for (let n = 0; n < 16; n++) {
          const e = hash(i * 4 + (n % 4), j * 4 + (n >> 2)),
            ed =
              (n % 4 === 0 && tt(i - 1, j) !== ROAD) ||
              (n % 4 === 3 && tt(i + 1, j) !== ROAD) ||
              (n < 4 && tt(i, j - 1) !== ROAD) ||
              (n > 11 && tt(i, j + 1) !== ROAD);
          if (ed && e < 0.35 && !ramp) continue;
          x.fillStyle = des
            ? e < 0.3
              ? "#6c6670"
              : e < 0.5
                ? "#7d7680"
                : "#746d77"
            : e < 0.25
              ? "#c3a980"
              : e < 0.45
                ? "#a88d64"
                : "#b79c72";
          x.fillRect(X + (n % 4) * 4, Y + (n >> 2) * 4, 4, 4);
        }
        if (des && i === 33 && j % 3 === 0) {
          x.fillStyle = "#d9c27a";
          x.fillRect(X + 15, Y + 2, 2, 9);
        }
        if (ramp) {
          for (let n = 0; n < 4; n++) {
            x.fillStyle = "#d9c49a";
            x.fillRect(X, Y + n * 4, P, 2);
            x.fillStyle = "#7d6646";
            x.fillRect(X, Y + n * 4 + 2, P, 2);
          }
          x.fillStyle = INK;
          x.fillRect(X, Y, 1, P);
          x.fillRect(X + 15, Y, 1, P);
        }
      }
    }
}

/* the same land with the green burned out of it */
export function scorch() {
  const c = (ui.dryland = document.createElement("canvas"));
  c.width = ui.land.width;
  c.height = ui.land.height;
  const x = c.getContext("2d");
  x.drawImage(ui.land, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height),
    a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    const R = a[i],
      G = a[i + 1],
      B = a[i + 2];
    // the clay and the trodden ground stay as they are
    if (G > B + 12 && G >= R - 9) {
      const l = (R + G) / 2;
      a[i] = l * 1.16 + 14;
      a[i + 1] = l * 0.98 + 4;
      a[i + 2] = l * 0.56 + 6;
    }
  }
  x.putImageData(d, 0, 0);
}

export const dryness = () => {
  const c = now(ui.S);
  return ui.S.ci === 0 ? 0 : c.wet ? Math.max(0, 1 - c.d / 7) : Math.min(1, c.d / 14);
};

/* the reservoir, redrawn only when it has moved */
export function basin() {
  const full = lakeV(ui.S.cap),
    v = Math.round(clamp(ui.S.R / ui.S.cap, 0, 1) * full * 40) / 40,
    k = v + "|" + Math.round(full * 20);
  if (k === ui.pondK) return;
  ui.pondK = k;
  ui.pond = document.createElement("canvas");
  ui.pond.width = 36 * P;
  ui.pond.height = 22 * P;
  const x = ui.pond.getContext("2d");
  for (let j = 0; j < 88; j++)
    for (let i = 0; i < 144; i++) {
      const X = 10 + (i + 0.5) / 4,
        Y = 6 + (j + 0.5) / 4;
      const ch = Math.abs(X - riv(Y)) < half(Y) && Y < DAM + 1 && Y > SPRING;
      if (!ch && !lake(X, Y, full)) continue;
      const w = (ch && (Y > DAM - 2.6 ? v > 0.02 : v > 0)) || (v > 0.02 && lake(X, Y, v)),
        h = hash(i, j),
        e = w && !(lake(X - 0.3, Y, v) && lake(X + 0.3, Y, v) && lake(X, Y - 0.3, v)) && !ch;
      x.fillStyle = w
        ? e
          ? "#6cb4c6"
          : h < 0.08
            ? "#4a90a8"
            : "#3a7a93"
        : h < 0.16
          ? "#6f5d42"
          : (i + j * 3) % 11 === 0
            ? "#5d4d37"
            : "#86704f";
      x.fillRect(i * 4, j * 4, 4, 4);
    }
}

export const spots = Array.from(
  {
    length: 26,
  },
  (_, i) => {
    const y = 45 + hash(i, 5) * 28,
      x = riv(y) + (hash(i, 9) - 0.5) * 34;
    return {
      x,
      y,
      r: 0.5 + hash(i, 2) * 0.8,
    };
  },
).filter((p) => p.x > 1 && p.x < 32 && hi(p.x, p.y) < 8 && at(p.x, p.y) === GRASS);
