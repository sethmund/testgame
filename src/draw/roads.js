// The roads people have made, painted from how worn the ground is.
import { rgb } from "./pixels.js";
import { BRIDGE, H, L, ROAD, W, WATER, hash, soft, zone } from "../sim/land.js";
import { worn } from "../ui/paths.js";
import { ui } from "../ui/state.js";

const PACKED = [
  ["#a8a196", "#b4ada1", "#978f84"],
  ["#c3b190", "#cdbc9c", "#b2a07f"],
  ["#c0a478", "#cbb087", "#ae9269"],
].map((l) => l.map(rgb));
const BRICK = ["#9c6350", "#a96d58", "#8a5545"].map(rgb);
const FINE = 4;
let roadImg = null,
  roadDue = 0;

export function roads(ms) {
  if (!ui.S.wear) return null;
  if (ui.roads && ms < roadDue) return ui.roads;
  roadDue = ms + 1600;
  if (!ui.roads) {
    ui.roads = document.createElement("canvas");
    ui.roads.width = W * FINE;
    ui.roads.height = H * FINE;
    roadImg = ui.roads.getContext("2d").createImageData(W * FINE, H * FINE);
  }
  const a = roadImg.data;
  a.fill(0);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const w = ui.S.wear,
        i = y * W + x;
      // nothing near here, nothing to paint
      if (!(
        w[i] ||
        w[i + 1] ||
        w[i - 1] ||
        w[i + W] ||
        w[i - W] ||
        w[i + W + 1] ||
        w[i - W - 1] ||
        w[i + W - 1] ||
        w[i - W + 1]
      ))
        continue;
      const t = L.t[i];
      if (t === WATER || t === BRIDGE || t === ROAD) continue;
      const z = zone(x + 0.5, y + 0.5);
      for (let q = 0; q < FINE * FINE; q++) {
        const c = x * FINE + (q % FINE),
          r = y * FINE + ((q / FINE) | 0),
          X = (c + 0.5) / FINE,
          Y = (r + 0.5) / FINE,
          n = hash(c, r),
          v = worn(X, Y) + (soft(X * 2.6, Y * 2.6) - 0.5) * 46 + (n - 0.5) * 16;
        if (v < 34) continue;
        const k = (r * W * FINE + c) * 4,
          bricks = z === 1 && v > 238,
          col = bricks
            ? BRICK[(r + ((c >> 1) & 1)) % 2 ? (n < 0.4 ? 1 : 0) : 2]
            : PACKED[z][n < 0.22 ? 1 : n < 0.42 ? 2 : 0];
        a[k] = col[0];
        a[k + 1] = col[1];
        a[k + 2] = col[2];
        a[k + 3] = v > 88 ? 255 : v > 58 ? 165 : 75;
      }
    }
  ui.roads.getContext("2d").putImageData(roadImg, 0, 0);
  return ui.roads;
}
