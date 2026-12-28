// The tracks people have made, painted from how worn the ground is.
import { rgb } from "./pixels.js";
import { BRIDGE, H, L, ROAD, W, WATER, hash, soft, zone } from "../sim/land.js";
import { worn } from "../sim/paths.js";
import { clamp } from "../sim/util.js";
import { ui } from "../ui/state.js";

const PACKED = [
  ["#b3a78f", "#bfb39b", "#a2967e"],
  ["#c3b190", "#cdbc9c", "#b2a07f"],
  ["#c0a478", "#cbb087", "#ae9269"],
].map((l) => l.map(rgb));
const FINE = 4;
let roadImg = null,
  roadDue = 0,
  roadRow = 0,
  roadFor = null;

export function roads(ms) {
  if (!ui.S.wear) return null;
  // feet do not change the ground in a second. Start again every few seconds, and do a little of it each frame
  if (roadRow >= H) {
    if (ms < roadDue && roadFor === ui.S) return ui.roads;
    roadRow = 0;
  }
  const whole = !ui.roads || roadFor !== ui.S;
  if (whole) roadRow = 0;
  roadFor = ui.S;
  if (!ui.roads) {
    ui.roads = document.createElement("canvas");
    ui.roads.width = W * FINE;
    ui.roads.height = H * FINE;
    roadImg = ui.roads.getContext("2d").createImageData(W * FINE, H * FINE);
  }
  const a = roadImg.data;
  const from = roadRow,
    to = whole ? H : Math.min(H, from + 3);
  a.fill(0, from * FINE * W * FINE * 4, to * FINE * W * FINE * 4);
  for (let y = from; y < to; y++)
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
          v = worn(ui.S, X, Y) + (soft(X * 2.6, Y * 2.6) - 0.5) * 46 + (n - 0.5) * 16;
        if (v < 34) continue;
        const k = (r * W * FINE + c) * 4,
          col = PACKED[z][n < 0.22 ? 1 : n < 0.42 ? 2 : 0];
        a[k] = col[0];
        a[k + 1] = col[1];
        a[k + 2] = col[2];
        a[k + 3] = clamp((v - 26) * 2.6, 30, 255);
      }
    }
  ui.roads.getContext("2d").putImageData(roadImg, 0, 0, 0, from * FINE, W * FINE, (to - from) * FINE);
  roadRow = to;
  if (to >= H) roadDue = ms + 5000;
  return ui.roads;
}
