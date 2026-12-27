// The dam: a stone wall built along the browAt of the Highlands, with one gate in it.
import { sx, sy } from "./camera.js";
import { DAM, hash, riv, zone } from "../sim/land.js";
import { g, ui } from "../ui/state.js";

const GRAIN = 8;
const MID = riv(DAM + 0.6);
const WIDE = 4.3;
const X0 = MID - WIDE - 0.6;
const Y0 = DAM - 5;
const COLS = Math.ceil((WIDE * 2 + 1.2) * GRAIN);
const ROWS = 10 * GRAIN;
const DROP = 2.95;

/* where the Highlands end, under each foot of wall */
const BROW = Array.from({ length: COLS }, (_, i) => {
  const x = X0 + (i + 0.5) / GRAIN;
  let y = DAM - 5;
  while (zone(x, y) === 0 && y < DAM + 6) y += 0.04;
  return y;
});
const BAY = 1.45;
/* the courses step down with the ground, a block at a time */
const browAt = (i) => {
  const c = Math.min(COLS - 3, Math.floor(i / 3) * 3 + 1);
  return (BROW[c] + BROW[Math.max(0, c - 3)] + BROW[Math.min(COLS - 1, c + 3)]) / 3;
};

let wallArt = null,
  damKey = "";

function buildWall(open, dams, crack) {
  wallArt = document.createElement("canvas");
  wallArt.width = COLS;
  wallArt.height = ROWS;
  const x = wallArt.getContext("2d"),
    px = (c, i, j) => {
      x.fillStyle = c;
      x.fillRect(i, j, 1, 1);
    },
    rise = 0.45 + dams * 0.24;
  for (let i = 0; i < COLS; i++) {
    const X = X0 + (i + 0.5) / GRAIN - MID,
      u = Math.abs(X);
    if (u > WIDE) continue;
    const tower = u > WIDE - 0.95,
      gate = u < 0.95,
      top = browAt(i) - rise - (tower ? 0.62 : 0),
      foot = browAt(i) + DROP,
      a = Math.round((top - Y0) * GRAIN),
      b = Math.round((foot - Y0) * GRAIN),
      part = ((((X + BAY / 2) % BAY) + BAY) % BAY) - BAY / 2,
      rib = !gate && !tower && Math.abs(Math.abs(part) - BAY / 2) < 0.2;
    for (let j = a; j <= b; j++) {
      const r = (j - a) / GRAIN,
        d = (j - a) / (b - a),
        n = hash(i, j),
        edge = j === a || j === b || u > WIDE - 1 / GRAIN || (tower && u < WIDE - 0.95 + 1 / GRAIN);
      if (edge) {
        px("#1d1a24", i, j);
        continue;
      }
      // the walkway along the top
      if (r < (tower ? 0.3 : 0.42)) {
        px(tower ? (r < 0.17 ? "#6d7386" : "#565b6d") : r < 0.16 ? "#f8f3e4" : n < 0.2 ? "#d8cfb8" : "#e9e1cc", i, j);
        continue;
      }
      if (r < (tower ? 0.42 : 0.56)) {
        px("#6b6252", i, j);
        continue;
      }
      if (gate) {
        const post = u > 0.72,
          shutAt = 0.56 + (1 - open) * 1.75;
        if (post) px(n < 0.3 ? "#5d3b28" : "#6f4930", i, j);
        else if (r < shutAt)
          px(
            (j - a) % 4 === 0 ? "#4d3124" : Math.abs(u - 0.36) < 0.08 ? "#8d8a96" : n < 0.3 ? "#94683f" : "#a5764a",
            i,
            j,
          );
        else px(d > 0.9 ? "#4a6a70" : "#2c2a37", i, j);
        continue;
      }
      // cut stone, laid in courses
      const course = Math.floor(r / 0.38),
        seam = Math.floor((r % 0.38) * GRAIN) === 0,
        block = Math.floor((X + 20) * 1.55 + (course % 2) * 0.5),
        joint = Math.floor((((X + 20) * 1.55 + (course % 2) * 0.5) % 1) * 5) === 0,
        tone = hash(block, course + 50);
      let c = tone < 0.25 ? "#bdb196" : tone < 0.55 ? "#d0c5aa" : tone < 0.8 ? "#c7bb9f" : "#b0a489";
      if (seam || joint) c = "#8d8169";
      if (rib) c = part > 0 === BAY / 2 > Math.abs(part) ? "#e2d8bf" : "#a2967b";
      if (rib && part < 0) c = "#9b8f75";
      if (d > 0.66 && n < (d - 0.6) * 1.7) c = n < 0.2 ? "#768259" : "#94966f";
      if (d > 0.93) c = "#5f6a5c";
      px(c, i, j);
      if (tower && r > 0.95 && r < 1.45 && Math.abs(u - (WIDE - 0.48)) < 0.14) px("#f2c14e", i, j);
      if (crack && Math.abs(X - 1.9 - Math.sin(r * 5) * 0.18 - r * 0.12) < 0.07 && r > 0.6) px("#1d1a24", i, j);
      if (crack && d > 0.55 && Math.abs(X - 2.15) < 0.12 && n < 0.6) px("#7cc6d3", i, j);
    }
    // the wall throws a shadow on the ground below it
    if (!gate)
      for (let j = b + 1; j < b + 4; j++) {
        x.fillStyle = "rgba(29,26,36,.3)";
        x.fillRect(i, j, 1, 1);
      }
  }
}

export function dam(run, ms) {
  const S = ui.S,
    z = ui.cam.z,
    // a gate that is wide open in the rains, and wound down to what was agreed in the dry
    open = S.R < 1 ? 0 : Math.round(run * 6) / 6,
    k = `${open}|${S.dams}|${S.crack}`;
  if (k !== damKey || !wallArt) {
    damKey = k;
    buildWall(open, S.dams, S.crack);
  }
  g.drawImage(wallArt, sx(X0), sy(Y0), (COLS / GRAIN) * z, (ROWS / GRAIN) * z);
  const rise = 0.45 + S.dams * 0.24,
    L0 = BROW[Math.round((MID - X0) * GRAIN)],
    top = L0 - rise + 0.56 + (1 - open) * 1.75,
    foot = L0 + DROP + 0.1;
  if (open > 0.1) {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 9; j++) {
        const m = (ms / 420 + hash(i, 9) - j * 0.1 + 2) % 1,
          Y = top + ((foot - top) * j) / 9;
        g.fillStyle = m < 0.36 ? "#eefafb" : hash(i, (j / 3) | 0) < 0.6 ? "#8fd0da" : "#5dadc1";
        g.fillRect(sx(MID - 0.7 + i * 0.175), sy(Y), 0.18 * z + 1, ((foot - top) / 9) * z + 1);
      }
    for (let i = 0; i < 16; i++) {
      const t = (ms / 800 + hash(i, 41)) % 1,
        s = z * (0.14 + t * 0.2);
      g.fillStyle = `rgba(244,252,253,${0.8 * (1 - t)})`;
      g.fillRect(sx(MID + (hash(i, 42) - 0.5) * 2.3) - s / 2, sy(foot - t * 0.5 + hash(i, 43) * 0.25), s, s * 0.7);
    }
  }
  // the windlass
  const wy = L0 - rise - 0.05,
    a = open * 7,
    e = Math.max(1.5, z * 0.09);
  g.fillStyle = "#4d3124";
  g.fillRect(sx(MID - 0.62), sy(wy - 0.62), e * 1.6, z * 0.75);
  g.fillRect(sx(MID + 0.5), sy(wy - 0.62), e * 1.6, z * 0.75);
  g.fillStyle = "#8a5e3f";
  g.fillRect(sx(MID - 0.62), sy(wy - 0.5), z * 1.25, e * 2);
  g.strokeStyle = "#5d3b28";
  g.lineWidth = e;
  g.beginPath();
  g.arc(sx(MID), sy(wy - 0.42), z * 0.36, 0, 7);
  for (let i = 0; i < 3; i++) {
    g.moveTo(sx(MID) - Math.cos(a + i * 1.05) * z * 0.36, sy(wy - 0.42) - Math.sin(a + i * 1.05) * z * 0.36);
    g.lineTo(sx(MID) + Math.cos(a + i * 1.05) * z * 0.36, sy(wy - 0.42) + Math.sin(a + i * 1.05) * z * 0.36);
  }
  g.stroke();
}
