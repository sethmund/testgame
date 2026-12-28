// The one big thing they build together, as much of it as there is.
import { sx, sy } from "./camera.js";
import { INK } from "./pixels.js";
import { FALLS, H, W, at, half, hash, riv } from "../sim/land.js";
import { g, ui } from "../ui/state.js";

const G8 = 8;
/* the line of the cut, from the bottom of the Midlands to off the edge of the map */
const CUT = [
  [35.4, 40.4],
  [39.4, 43.6],
  [42, 48],
  [42.6, 54],
  [41.4, 61],
  [40.8, 68],
  [42, 76],
  [42.6, 86],
];

const along = (l, step) => {
  const out = [];
  for (let i = 1; i < l.length; i++) {
    const [ax, ay] = l[i - 1],
      [bx, by] = l[i],
      n = Math.ceil(Math.hypot(bx - ax, by - ay) / step);
    for (let q = 0; q < n; q++) out.push([ax + ((bx - ax) * q) / n, ay + ((by - ay) * q) / n]);
  }
  return out.map((_, i) => {
    const k = Math.round(1.4 / step),
      a = out.slice(Math.max(0, i - k), i + k + 1);
    return [a.reduce((s, p) => s + p[0], 0) / a.length, a.reduce((s, p) => s + p[1], 0) / a.length];
  });
};

let art = null,
  artK = "";
function paintWork(W0) {
  const c = document.createElement("canvas");
  c.width = W * G8;
  c.height = H * G8;
  const x = c.getContext("2d"),
    px = (col, X, Y, w = 1, h = 1) => {
      x.fillStyle = col;
      x.fillRect(Math.round(X * G8), Math.round(Y * G8), w, h);
    };
  if (W0.k === "wall") {
    // course by course, from the falls down. Pegs where it has not got to
    for (const s of [-1, 1])
      for (let y = FALLS + 3; y < 73; y += 1 / G8) {
        const X = riv(y) + s * (half(y) + 1.55),
          t = (y - FALLS - 3) / (70 - FALLS);
        if (at(X, y) === 9 || at(riv(y), y) === 9) continue;
        if (t > W0.p) {
          if (Math.round(y * G8) % 12 === 0) {
            px(INK, X - 0.12, y - 0.4, 3, 5);
            px("#c9a26a", X, y - 0.4, 1, 4);
          }
          continue;
        }
        const row = Math.round(y * G8),
          joint = (row + (s > 0 ? 3 : 0)) % 7 === 0;
        px("rgba(20,24,40,.3)", X + 0.4, y, 5, 2);
        px(INK, X - 0.62, y, 10, 1);
        px(joint ? "#8d8169" : hash(row >> 2, s) < 0.4 ? "#bdb196" : "#d0c5aa", X - 0.5, y, 8, 1);
        px("#ece3cb", X - 0.5, y, 2, 1);
        px("#9b8f75", X + 0.3, y, 2, 1);
      }
  } else if (W0.k === "cut") {
    const l = along(CUT, 0.1),
      n = Math.floor(l.length * W0.p);
    l.slice(0, n).forEach(([X, Y]) => px("#5b4630", X - 0.95, Y - 0.75, 15, 12));
    l.slice(0, n).forEach(([X, Y], i) => px(i % 9 < 5 ? "#a98d62" : "#94784f", X - 0.8, Y - 0.62, 13, 10));
    l.slice(0, n).forEach(([X, Y]) => px(W0.p >= 1 ? "#3f8fa8" : "#6f5a3d", X - 0.52, Y - 0.38, 8, 6));
    if (W0.p >= 1) l.forEach(([X, Y], i) => i % 13 < 4 && px("#8fd0da", X - 0.2 + hash(i >> 3, 2) * 0.3, Y, 2, 1));
    l.slice(n).forEach(([X, Y], i) => {
      if (i % 16) return;
      px(INK, X - 0.12, Y - 0.4, 3, 5);
      px("#c9a26a", X, Y - 0.4, 1, 4);
    });
  }
  return c;
}

export function greatWork() {
  const w = ui.S.work;
  if (!w || !w.k || w.k === "town") return;
  const k = `${w.k}${Math.round(w.p * 60)}`;
  if (k !== artK) {
    artK = k;
    art = paintWork(w);
  }
  g.drawImage(art, sx(0), sy(0), W * ui.cam.z, H * ui.cam.z);
}
