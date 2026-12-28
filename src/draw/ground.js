// Painting the land and the reservoir.
import { peaks } from "./peaks.js";
import { INK, rgb } from "./pixels.js";
import { WATERS } from "./river.js";
import { now } from "../sim/calendar.js";
import { CAN } from "../sim/index.js";
import {
  FALLS,
  GRASS,
  H,
  L,
  ROAD,
  ROCK,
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
  silt,
  stone,
  zone,
} from "../sim/land.js";
import { clamp } from "../sim/util.js";
import { P, ui } from "../ui/state.js";

const LAND = [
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
  /* how many cells from the edge of the floor, on either side of it. The rim is painted from this */
  const rows = H * N,
    near = new Uint8Array(wide * rows).fill(99);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < wide; i++) {
      const a = LV[j * wide + i] >= 4;
      if (
        (i && LV[j * wide + i - 1] >= 4 !== a) ||
        (i < wide - 1 && LV[j * wide + i + 1] >= 4 !== a) ||
        (j && LV[(j - 1) * wide + i] >= 4 !== a) ||
        (j < rows - 1 && LV[(j + 1) * wide + i] >= 4 !== a)
      )
        near[j * wide + i] = 0;
    }
  for (const back of [0, 1])
    for (let q = 0; q < wide * rows; q++) {
      const k = back ? wide * rows - 1 - q : q,
        i = k % wide,
        o = back ? 1 : -1,
        ok = back ? i < wide - 1 : i > 0;
      let v = near[k];
      if (ok) v = Math.min(v, near[k + o] + 1);
      if (k + o * wide >= 0 && k + o * wide < wide * rows) v = Math.min(v, near[k + o * wide] + 1);
      near[k] = v;
    }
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
        // broad quiet patches. The mountains are what there is to look at
        if (grey)
          col =
            soft(X * 0.45 + 3, Y * 0.7) > 0.6 ? "#7c7988" : soft(X * 0.5 + 9, Y * 0.8) < 0.3 ? "#64616f" : "#716e7c";
        px(col, i, j);
        const s = lv(i, j + 1) < 4,
          away = near[j * wide + i];
        if (s) px(grey ? "#e3e6ec" : "#f8dfb0", i, j);
        else if (away < 7) {
          // a lip of broken stone all the way round, whichever side you are looking at it from
          const over = lv(i, j + 2) < 4 || lv(i, j + 3) < 4,
            block = hash((i + (j >> 2) * 3) >> 2, j >> 2),
            seam = (i + (j >> 2) * 3) % 4 === 0 || j % 4 === 0,
            C1 = grey ? ["#c9ccd6", "#aeb0bd", "#8e8f9e", "#5a5868"] : ["#f0cf98", "#d9a56c", "#b97b4a", "#7d4c30"];
          if (over) px(C1[1], i, j);
          else if (away === 0) px(INK, i, j);
          else if (away === 1) px(C1[0], i, j);
          else if (away < 4 + block * 2) px(seam ? C1[3] : block < 0.35 ? C1[2] : block < 0.75 ? C1[1] : C1[0], i, j);
          else if (away < 5 + block * 2.4) px(grey ? "#625f6f" : "#a9713f", i, j);
        }
        continue;
      }
      if (f) {
        // the water comes over in one place. The rock either side of it is wet
        const lip = Y > FALLS - 1.6 ? Math.abs(X - riv(FALLS)) - half(FALLS) : d - hw + (Y > 26 ? 9 : 0);
        if (lip < 0) {
          px(n < 0.2 ? "#4c5a55" : n < 0.4 ? "#3a4448" : "#424e50", i, j);
          continue;
        }
        const soaked = lip < 0.9 + n * 0.5;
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
        if (soaked) col = n < 0.25 ? "#5b7352" : R[3];
        px(col, i, j);
        // grass and loose stone hanging over the top of it
        if (lv(i, j - 1) > h + 0.1) px(INK, i, j);
        else if (top < 4 && lv(i, j - 2) > h + 0.1 && hash(i, 7) < 0.45) px(top >= 2.9 ? "#7c8a72" : "#7a7048", i, j);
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
        col = Y < 73 + (n - 0.5) * 3 ? LAND[k].b[pick] : n < 0.06 ? "#4a92aa" : "#3f8199";
      else if (wet > 0.18 && dn + (n - 0.5) * 0.25 < (wet - 0.18) * 1.15)
        col = m > 0.6 - wet * 0.1 ? (n < 0.1 ? "#55908f" : "#3d7075") : BOG[pick];
      else if (d < hw + 0.8 + (dn - 0.5) * 0.7 && Y < 72.5 + dn * 3) col = LAND[k].b[pick];
      else if (dry > 0 && dn * 0.8 + (n - 0.5) * 0.35 + 0.12 < dry)
        col = dry < 0.55 && n < 0.4 ? "#b9ab66" : SAND[pick];
      else if (dry > 0.02 && dn < dry * 1.6) col = ["#aeb05e", "#b7b866", "#a3a556"][pick];
      else if (wet > 0.04 && dn < wet * 3) col = ["#7f9f54", "#88a85c", "#76954d"][pick];
      else if (k === 0 && Y < 17 && soft(X * 0.8 + 3, Y * 0.8) + n * 0.12 > 0.62 + (Y - 11) * 0.05)
        col = ["#e6ecf1", "#f3f6fa", "#cfd9e3"][pick];
      else if (clay(X, Y)) col = ["#a8765a", "#b48266", "#97674d"][pick];
      else if (k === 2 && silt(X, Y)) col = n < 0.1 ? "#5f6b34" : ["#6f8a3c", "#789443", "#667f36"][pick];
      else if (k === 1 && m > 0.7) col = ["#7c8556", "#87905f", "#717a4d"][pick];
      else if (k === 0 && stone(X, Y)) col = ["#87838a", "#938f95", "#7a767d"][pick];
      else col = LAND[k].g[pick];
      px(col, i, j);
      // the near rim stands over the floor, and you are looking across the top of it
      const rim = near[j * wide + i];
      if (rim < 5 && d > hw) {
        x.fillStyle = rim < 2 ? "rgba(29,26,36,.42)" : rim < 4 ? "rgba(29,26,36,.26)" : "rgba(29,26,36,.13)";
        x.fillRect(i * C, j * C, C, C);
      }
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
      if (t === ROAD) {
        for (let n = 0; n < 4; n++) {
          x.fillStyle = "#d9c49a";
          x.fillRect(X, Y + n * 4, P, 2);
          x.fillStyle = "#7d6646";
          x.fillRect(X, Y + n * 4 + 2, P, 2);
        }
        x.fillStyle = INK;
        if (tt(i - 1, j) !== ROAD) x.fillRect(X, Y, 1, P);
        if (tt(i + 1, j) !== ROAD) x.fillRect(X + 15, Y, 1, P);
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
/* how full the reservoir has to be before the water reaches each spot. Worked out once: 9 is never */
const PN = 8,
  PW = 44 * PN,
  PH = 22 * PN;
let rises = null,
  pondImg = null;
function shoreline() {
  rises = new Float32Array(PW * PH).fill(9);
  for (let j = 0; j < PH; j++)
    for (let i = 0; i < PW; i++) {
      const X = 1 + (i + 0.5) / PN,
        Y = 6 + (j + 0.5) / PN;
      if (!lake(X, Y, 1)) continue;
      let a = 0,
        b = 1;
      for (let q = 0; q < 6; q++) {
        const m = (a + b) / 2;
        if (lake(X, Y, m)) b = m;
        else a = m;
      }
      rises[j * PW + i] = b;
    }
}
const MUDS = ["#6f5f45", "#7a684c", "#9a835f", "#8b7554"].map(rgb);

export function basin() {
  const full = lakeV(ui.S.cap),
    v = Math.round(clamp(ui.S.R / ui.S.cap, 0, 1) * full * 50) / 50,
    k = v + "|" + Math.round(full * 20);
  if (k === ui.pondK && ui.pond) return;
  ui.pondK = k;
  if (!rises) shoreline();
  if (!ui.pond) {
    ui.pond = document.createElement("canvas");
    ui.pond.width = PW;
    ui.pond.height = PH;
    pondImg = ui.pond.getContext("2d").createImageData(PW, PH);
  }
  const d = pondImg.data,
    at1 = (i, j) => (i < 0 || j < 0 || i >= PW || j >= PH ? 9 : rises[j * PW + i]);
  d.fill(0);
  for (let j = 0; j < PH; j++)
    for (let i = 0; i < PW; i++) {
      const t = rises[j * PW + i];
      if (t > full) continue;
      const n = hash(i, j);
      let c;
      if (v > 0.02 && t <= v) {
        const edge = at1(i - 1, j) > v || at1(i + 1, j) > v || at1(i, j - 1) > v,
          u = at1(i, j + 2),
          deep = [0.05, 0.12, 0.22, 0.34].filter((q) => v - q > u).length;
        c = WATERS[edge ? (n < 0.55 ? 0 : 1) : Math.min(5, 1 + deep + (n < 0.16 ? 1 : 0))];
      } else {
        // the river still runs down the middle of it
        const Y = 6 + (j + 0.5) / PN;
        if (Math.abs(1 + (i + 0.5) / PN - riv(Y)) < half(Y) + 0.3) continue;
        // old waterlines, one under another
        const ring = [0.1, 0.2, 0.3, 0.4, 0.5].some((q) => {
          const a = v + (full - v) * q * 1.8;
          return t <= a && at1(i, j - 1) > a;
        });
        c = MUDS[ring ? 0 : n < 0.14 ? 1 : n < 0.26 ? 2 : 3];
      }
      const k1 = (j * PW + i) * 4;
      d[k1] = c[0];
      d[k1 + 1] = c[1];
      d[k1 + 2] = c[2];
      d[k1 + 3] = 255;
    }
  ui.pond.getContext("2d").putImageData(pondImg, 0, 0);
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
