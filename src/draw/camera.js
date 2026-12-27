// From map tiles to the screen.
import { clamp } from "../sim/util.js";
import { g, ui } from "../ui/state.js";

export const sx = (x) => (x - ui.cam.x) * ui.cam.z + ui.vw / 2;

export const sy = (y) => (y - ui.cam.y) * ui.cam.z + ui.vh / 2;

export function put(img, x, y, scale = 1, flip = false, rot = 0) {
  const k = (ui.cam.z / 16) * scale,
    w = img.width * k,
    h = img.height * k;
  g.save();
  g.translate(Math.round(sx(x)), Math.round(sy(y)));
  if (rot) {
    g.translate(0, -h * 0.22);
    g.rotate(rot);
    g.translate(0, h * 0.45);
  }
  if (flip) g.scale(-1, 1);
  g.drawImage(img, -w / 2, -h, w, h);
  g.restore();
}

export function shade(x, y, w) {
  g.fillStyle = "#1d1a2438";
  g.beginPath();
  g.ellipse(sx(x), sy(y), w * ui.cam.z, w * ui.cam.z * 0.38, 0, 0, 7);
  g.fill();
}

const cell = (x, y) => {
  const X = Math.round(sx(x)),
    Y = Math.round(sy(y));
  g.fillRect(X, Y, Math.round(sx(x + 1)) - X, Math.round(sy(y + 1)) - Y);
};

export const label = (t, x, y, col = "#f4ecd8", bg = "#1d1a24d9") => {
  g.font = `700 14px ui-rounded, "Nunito", system-ui, sans-serif`;
  g.textAlign = "center";
  const w = g.measureText(t).width + 14,
    X = clamp(sx(x), w / 2 + 4, ui.vw - w / 2 - 4),
    Y = sy(y);
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(X - w / 2, Y - 12, w, 23, 8);
  g.fill();
  g.fillStyle = col;
  g.fillText(t, X, Y + 5);
};
