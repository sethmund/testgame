// One frame of the canyon.
import { B } from "../data/buildings.js";
import { THE } from "../data/levels.js";
import { label, put, shade, sx, sy } from "./camera.js";
import { dam } from "./dam.js";
import { SAND, basin, dryness, spots } from "./ground.js";
import { JUNK } from "./junk.js";
import { LOOKS, artOf, homeArt } from "./looks.js";
import { ART, INK, person } from "./pixels.js";
import { bridges, flooded, river } from "./river.js";
import { roads } from "./roads.js";
import { bad, room } from "../sim/building.js";
import { now } from "../sim/calendar.js";
import { front, thick } from "../sim/gnats.js";
import { DAM, H, L, SPRING, W, hash, hi, lake, lakeV, riv, silt, zone } from "../sim/land.js";
import { STEPS } from "../sim/paths.js";
import { live } from "../sim/stores.js";
import { clamp } from "../sim/util.js";
import { driven } from "../sim/work.js";
import { g, ui } from "../ui/state.js";

const SOOT = ["works", "saw", "kiln", "forge"];

/* where the smoke comes out: across, up, how thick */
const STACK = { works: [1.45, 2.1, 0.8], kiln: [-0.9, 2.2, 1], forge: [-1.25, 2.7, 1.3] };

function smoke(b, ms) {
  const [dx, dy, q] = STACK[b.k],
    z = ui.cam.z;
  for (let i = 0; i < 5; i++) {
    const t = (ms / 3600 + i / 5 + b.id * 0.13) % 1,
      s = (0.28 + t * 0.75) * q * z;
    g.fillStyle = `rgba(${70 + t * 50},${64 + t * 50},${72 + t * 48},${0.55 * (1 - t)})`;
    g.fillRect(
      Math.round(sx(b.x + dx + t * 1.5 + Math.sin(t * 6 + i) * 0.15) - s / 2),
      Math.round(sy(b.y - dy - t * 2.6) - s / 2),
      s,
      s * 0.8,
    );
  }
}

/* where the thing you are holding could go */
let roomKey = null,
  roomPic = null;
function where() {
  const l = room(ui.S, ui.placing.k, ui.placing.z);
  if (l !== roomKey) {
    roomKey = l;
    roomPic = document.createElement("canvas");
    roomPic.width = W * 2;
    roomPic.height = H * 2;
    const c = roomPic.getContext("2d");
    for (const [x, y] of l) {
      c.fillStyle = ui.placing.k === "field" && silt(x, y) ? "#ffd45e" : "#c8f08a";
      c.fillRect(Math.round(x * 2), Math.round(y * 2), 1, 1);
    }
  }
  const z = ui.cam.z;
  if (ui.placing.k === "wheel") {
    for (const [x, y] of l) {
      g.fillStyle = "#c8f08a";
      g.globalAlpha = 0.55 + 0.25 * Math.sin(performance.now() / 260);
      g.fillRect(sx(x) - z * 0.22, sy(y), z * 0.44, z * 0.5 + 1);
    }
  } else {
    g.globalAlpha = 0.36 + 0.1 * Math.sin(performance.now() / 260);
    g.drawImage(roomPic, sx(0) - z * 0.25, sy(0) - z * 0.25, W * z, H * z);
  }
  g.globalAlpha = 1;
}

function workBar(b) {
  const X = sx(b.x),
    Y = sy(b.y) + 16;
  g.fillStyle = INK;
  g.fillRect(X - 17, Y, 34, 8);
  g.fillStyle = "#f2b84b";
  g.fillRect(X - 15, Y + 2, 30 * (1 - Math.max(0, b.work) / b.all), 4);
}

export function frame() {
  const z = ui.cam.z,
    k = z / 16,
    ms = performance.now(),
    hop = Math.floor(ms / 170) % 2,
    C = now(ui.S),
    w = C.wet,
    dr = dryness();
  g.setTransform(ui.dpr, 0, 0, ui.dpr, 0, 0);
  g.imageSmoothingEnabled = false;
  g.fillStyle = SAND[0];
  g.fillRect(0, 0, ui.vw, ui.vh);
  // above the map there is only more mountain
  g.fillStyle = "#6b6874";
  g.fillRect(0, 0, ui.vw, Math.max(0, sy(0) + 1));
  g.drawImage(ui.land, sx(0), sy(0), W * z, H * z);
  if (dr > 0.02) {
    g.globalAlpha = dr * 0.85;
    g.drawImage(ui.dryland, sx(0), sy(0), W * z, H * z);
    g.globalAlpha = 1;
  }
  const y0 = Math.max(0, (ui.cam.y - ui.vh / 2 / z) | 0),
    y1 = Math.min(H, ui.cam.y + ui.vh / 2 / z + 1),
    x0 = ui.cam.x - ui.vw / 2 / z - 2,
    x1 = ui.cam.x + ui.vw / 2 / z + 2;
  // the river: full in the wet, whatever the sluice lets through in the dry
  const run = w
    ? 1
    : clamp(0.22 + 0.2 * ((ui.S.terms.hm_w || 0) + (ui.S.terms.hl_w || 0)) * (ui.S.R > 1 ? 1 : 0), 0.22, 0.85);
  const low = 1 - (1 - run) * dr,
    trod = roads(ms);
  if (trod) g.drawImage(trod, sx(0), sy(0), W * z, H * z);
  if (ui.S.flood > ui.S.day) flooded(y0, y1);
  river(low, y0, y1, ms);
  // the spring
  if (y0 < SPRING + 2) {
    const X = riv(SPRING + 0.4),
      Y = SPRING + 0.35,
      strong = w ? 1 : 0.6;
    g.fillStyle = "#17151f";
    g.beginPath();
    g.ellipse(sx(X), sy(Y - 0.75), 0.95 * z, 0.75 * z, 0, 0, 7);
    g.fill();
    g.fillStyle = "#2f6880";
    g.beginPath();
    g.ellipse(sx(X), sy(Y + 0.25), 1.35 * z, 0.62 * z, 0, 0, 7);
    g.fill();
    g.fillStyle = "#5fb0c4";
    g.beginPath();
    g.ellipse(sx(X), sy(Y + 0.2), 1.05 * z, 0.42 * z, 0, 0, 7);
    g.fill();
    for (let n = 0; n < 7; n++) {
      const t = (ms / 620 + n * 0.29) % 1;
      g.fillStyle = n % 2 ? "#eefbff" : "#a9dbe4";
      g.globalAlpha = 1 - t * 0.7;
      g.fillRect(sx(X + (n - 3) * 0.2 * strong), sy(Y - 0.75 + t * 1.0), z * 0.15, z * 0.24);
    }
    g.globalAlpha = 1;
  }
  if (y0 < DAM + 3) {
    basin();
    g.drawImage(ui.pond, sx(10), sy(6), 36 * z, 22 * z);
    dam(low, ms);
  }
  bridges();
  if (ui.S.pools > 0.15)
    for (let i = 0; i < Math.min(spots.length, ui.S.pools * 20); i++) {
      const p = spots[i],
        q = p.r * Math.min(1, 0.5 + ui.S.pools * 0.5);
      g.fillStyle = "#50695a";
      g.beginPath();
      g.ellipse(sx(p.x), sy(p.y), q * 1.15 * z, q * 0.6 * z, 0, 0, 7);
      g.fill();
      g.fillStyle = "#6d8f86";
      g.beginPath();
      g.ellipse(sx(p.x), sy(p.y), q * z, q * 0.46 * z, 0, 0, 7);
      g.fill();
      if (!w) {
        g.fillStyle = INK;
        for (let j = 0; j < 4; j++)
          g.fillRect(
            sx(p.x) + Math.sin(ms / 210 + i * 3 + j * 2) * z * 0.6,
            sy(p.y) - z * 0.5 + Math.cos(ms / 170 + j * 3 + i) * z * 0.3,
            Math.max(1, k),
            Math.max(1, k),
          );
      }
    }
  STEPS.forEach((s, n) => {
    if (!ui.S.shutR[n]) return;
    for (const Y of [s.y0 + 0.3, s.y1 - 0.3]) {
      const X = sx(s.x - 1.3),
        w1 = 2.6 * z;
      g.fillStyle = INK;
      g.fillRect(X, sy(Y) - 7 * k, w1, 5 * k);
      g.fillRect(X, sy(Y) - 1 * k, w1, 5 * k);
      g.fillStyle = "#a87a4e";
      g.fillRect(X, sy(Y) - 6 * k, w1, 3 * k);
      g.fillRect(X, sy(Y), w1, 3 * k);
      for (const u of [0, 1.25, 2.4]) {
        g.fillStyle = INK;
        g.fillRect(X + u * z, sy(Y) - 10 * k, 4 * k, 15 * k);
      }
    }
  });
  // black ground round the works, and the shafts that turn them
  for (const b of ui.S.b) {
    if (!SOOT.includes(b.k) || b.y < y0 - 5 || b.y > y1 + 5) continue;
    for (const [q, al] of [
      [1.35, 0.16],
      [1.12, 0.22],
    ]) {
      g.fillStyle = `rgba(34,27,30,${al})`;
      g.beginPath();
      g.ellipse(sx(b.x), sy(b.y + 0.25), B[b.k].s * q * z, B[b.k].s * 0.78 * q * z, 0, 0, 7);
      g.fill();
    }
    const m = b.by && ui.S.b.find((q) => q.id === b.by);
    if (!m || b.work > 0 || m.work > 0) continue;
    const X0 = sx(m.x),
      Y0 = sy(m.y - 0.1),
      X1 = sx(b.x),
      Y1 = sy(b.y + 0.2),
      n = Math.ceil(Math.hypot(X1 - X0, Y1 - Y0) / (3 * k)),
      roll = ui.S.turn ? Math.floor(ms / 90) : 0;
    for (const [c, t, o] of [
      [INK, 6, -3],
      ["#8a5e3f", 4, -2],
    ])
      for (let i = 0; i <= n; i++) {
        g.fillStyle = t === 4 && (i + roll) % 5 === 0 ? "#d9a870" : c;
        g.fillRect(X0 + ((X1 - X0) * i) / n + o * k, Y0 + ((Y1 - Y0) * i) / n + o * k, t * k, t * k);
      }
  }
  const D = [];
  for (const b of ui.S.b) {
    if (b.y < y0 - 4 || b.y > y1 + 4) continue;
    if (b.k === "field") {
      const X = sx(b.x - 1.7),
        Y = sy(b.y - 1.35),
        W1 = z * 3.4,
        h = z * 2.7,
        ripe = w ? (C.left < 12 ? "#e0b84a" : C.d < 8 ? "#a98d5c" : "#8fae5a") : ui.S.irr > 0.4 ? "#9db152" : "#b0925a";
      g.fillStyle = "#6d5a45";
      g.fillRect(X, Y, W1, h);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = b.work > 0 ? "#5d4c3b" : ripe;
        g.fillRect(X + k * 3, Y + k * (3 + i * 6.8), W1 - k * 6, k * 3.6);
      }
      g.strokeStyle = "#5d3b28";
      g.lineWidth = Math.max(1, k * 1.5);
      g.strokeRect(X, Y, W1, h);
      if (b.work > 0) D.push([b.y, () => workBar(b)]);
      continue;
    }
    const hm = B[b.k].beds && !(b.work > 0);
    if (hm && ui.S.muck[b.z] > 0.1) {
      const n = Math.ceil(ui.S.muck[b.z] * 10);
      for (let i = 0; i < n; i++) {
        const a = b.id * 1.7 + i * 2.4,
          X = sx(b.x + Math.cos(a) * (1.1 + (i % 3) * 0.4)),
          Y = sy(b.y + 0.7 + Math.sin(a) * 0.8);
        g.fillStyle = "#4d3527";
        g.fillRect(X, Y, 5 * k, 3 * k);
        g.fillStyle = "#73523a";
        g.fillRect(X + k, Y - k, 3 * k, 2 * k);
        if (i < 3) {
          g.fillStyle = INK;
          const t = ms / 160 + i * 3 + b.id;
          for (let j = 0; j < 2; j++)
            g.fillRect(
              X + Math.cos(t + j * 2) * 6 * k,
              Y - 7 * k + Math.sin(t * 1.7 + j) * 4 * k,
              Math.max(1, k),
              Math.max(1, k),
            );
        }
      }
    }
    D.push([
      b.y,
      () => {
        shade(b.x, b.y + 0.5, B[b.k].s * 0.9);
        if (b.work > 0) {
          put(ART.site(), b.x, b.y + 0.7, 1.3);
          return workBar(b);
        }
        const ill = hm && ui.S.ppl.some((p) => p.home === b.id && p.ill && p.ill.up);
        put(b.k === "home" ? homeArt(b, 0, ill) : LOOKS[b.k](), b.x, b.y + 0.8, 1);
        if (STACK[b.k] && (b.k !== "forge" || driven(ui.S, b))) smoke(b, ms);
        if (ill && b.k !== "home") {
          g.fillStyle = "#c8553d";
          g.fillRect(sx(b.x) - 3 * k, sy(b.y - 0.2), 6 * k, 7 * k);
        }
      },
    ]);
  }
  for (const t of L.trees)
    if (
      !ui.S.cut.includes(t.id) &&
      t.y > y0 - 1 &&
      t.y < y1 + 2 &&
      t.x > x0 &&
      t.x < x1 &&
      !lake(t.x, t.y, lakeV(ui.S.cap) + 0.03)
    )
      D.push([
        t.y,
        () => {
          shade(t.x, t.y, 0.5);
          put(ART.tree(t.v), t.x, t.y + 0.1, zone(t.x, t.y) === 0 ? 0.85 : zone(t.x, t.y) === 1 ? 1.12 : 1);
        },
      ]);
  for (const t of L.junk)
    if (
      t.y > y0 - 1 &&
      t.y < y1 + 4 &&
      t.x > x0 - 1 &&
      t.x < x1 + 1 &&
      !lake(t.x, t.y, lakeV(ui.S.cap) + 0.03) &&
      !ui.S.b.some((b) => Math.abs(b.x - t.x) < 1.6 && Math.abs(b.y - t.y) < 1.3)
    )
      D.push([
        t.y,
        () => {
          if (t.k === "cactus") shade(t.x, t.y, 0.6);
          put(JUNK[t.k](), t.x, t.y + 0.1, 1.05);
        },
      ]);
  for (const t of L.bushes)
    if (
      t.y > y0 - 1 &&
      t.y < y1 + 1 &&
      !lake(t.x, t.y, lakeV(ui.S.cap) + 0.03) &&
      !ui.S.b.some((b) => Math.abs(b.x - t.x) < 1.6 && Math.abs(b.y - t.y) < 1.4)
    )
      D.push([t.y, () => put(ART.bush(w ? (t.r ? 3 : 1) : 0), t.x, t.y, 0.9)]);
  if (ui.S.waiting)
    ui.S.waiting.look.slice(0, ui.S.waiting.n).forEach((l, i) =>
      D.push([
        77 + i * 0.1,
        () => {
          const X = 32.6 + (i % 3) * 0.95,
            Y = 77 + ((i / 3) | 0) * 0.9 + (i % 2) * 0.3;
          shade(X, Y, 0.35);
          put(person(l, "i", false, 3), X, Y, 1.05);
        },
      ]),
    );
  for (const p of ui.S.ppl) {
    const a = ui.act[p.id];
    if (!a || a.in || p.held || a.y < y0 - 1 || a.y > y1 + 2) continue;
    const kid = p.age < 12 ? 0.62 + p.age * 0.025 : 1;
    D.push([
      a.y,
      () => {
        shade(a.x, a.y, 0.34 * kid);
        put(
          person(
            p.look,
            a.go ? (hop ? "a" : "b") : a.busy && hop ? "work" : "i",
            (p.ill && p.ill.up) || (ui.S.hz[p.z] > 0.5 && p.id % 2),
            p.z,
          ),
          a.x,
          a.y,
          1.05 * kid,
          a.dir < 0,
        );
      },
    ]);
  }
  D.sort((a, b) => a[0] - b[0]);
  for (const d of D) d[1]();
  // gnats, as far up as they have come
  if (y1 > front(ui.S)) {
    const G = ui.S.gnat || 0;
    for (let i = 0; i < 70; i++) {
      const Y = 46 + hash(i, 41) * 33,
        X = riv(Y) + (hash(i, 43) - 0.5) * 24;
      if (Y < y0 || Y > y1 || hash(i, 47) > thick(ui.S, X, Y) * (0.4 + G)) continue;
      const a = Math.sin(ms / 1900 + i) * 0.7,
        q = Math.max(2, k * 1.7);
      for (let j = 0; j < 13; j++) {
        g.fillStyle = j % 3 ? "#2a2430" : "#e8dfc6";
        g.fillRect(
          sx(X + a + Math.sin(ms / 190 + i * 3 + j * 2.1) * 0.55),
          sy(Y + Math.cos(ms / 150 + j * 3 + i) * 0.4 - 0.5),
          q,
          q,
        );
      }
    }
  }
  if (w) {
    const f = Math.min(1, C.d / 2, C.left / 3),
      st = ui.S.flood > ui.S.day + 5;
    g.fillStyle = `rgba(40,62,92,${(st ? 0.3 : 0.15) * f})`;
    g.fillRect(0, 0, ui.vw, ui.vh);
    g.fillStyle = `rgba(190,220,236,${0.42 * f})`;
    const n = st ? 150 : 70;
    for (let i = 0; i < n; i++) {
      const X = (i * 97.3 - ms * 0.16) % (ui.vw + 60),
        Y = ((i * 53.9 + ms * (0.62 + (i % 5) * 0.08)) % (ui.vh + 30)) - 20;
      g.fillRect(X < 0 ? X + ui.vw + 60 : X, Y, 1.6, 11 + (i % 4) * 4);
    }
  } else {
    g.fillStyle = `rgba(255,196,96,${0.1 * dr})`;
    g.fillRect(0, 0, ui.vw, ui.vh);
    for (let i = 0; i < 26 * dr; i++) {
      const X = ((i * 97.3 + ms * (0.05 + (i % 5) * 0.02)) % (ui.vw + 80)) - 40,
        Y = (i * 53.9 + Math.sin(ms / 900 + i) * 14) % ui.vh;
      g.fillStyle = "rgba(255,226,170,.3)";
      g.fillRect(X, Y, 8 + (i % 4) * 8, 2);
    }
  }
  for (const b of live(ui.S, "fire")) {
    const q = z * (2.4 + Math.sin(ms / 160) * 0.2),
      Y = sy(b.y - 1.6),
      G = g.createRadialGradient(sx(b.x), Y, 0, sx(b.x), Y, q);
    G.addColorStop(0, "rgba(255,180,80,.5)");
    G.addColorStop(1, "rgba(255,180,80,0)");
    g.fillStyle = G;
    g.fillRect(sx(b.x) - q, Y - q, q * 2, q * 2);
  }
  if (ui.placing) where();
  if (ui.placing && ui.spot) {
    const no = badHere(),
      s = B[ui.placing.k].s;
    g.fillStyle = no ? "#ff5d4566" : "#9fd66b66";
    g.fillRect(sx(ui.spot.x - s), sy(ui.spot.y - s * 0.8), s * 2 * z, s * 1.7 * z);
    g.globalAlpha = 0.8;
    put(
      artOf({
        k: ui.placing.k,
        id: 1,
      }),
      ui.spot.x,
      ui.spot.y + 0.8,
      1,
    );
    g.globalAlpha = 1;
  }
  if (ui.tour != null)
    for (const [t, y] of [
      ["Highlands", 16],
      ["Midlands", 33],
      ["Lowlands", 56],
    ])
      label(t, riv(y), y, "#f2b84b");
  for (const m of ui.marks) {
    const a = (ms - m.t) / 1500;
    if (a < 1) label(m.s, m.x, m.y - 1 - a, m.bad ? "#ff8a5c" : "#f4ecd8");
  }
  ui.marks = ui.marks.filter((m) => ms - m.t < 1500);
}

export const badHere = () =>
  ui.placing.k !== "wheel" && zone(ui.spot.x, ui.spot.y) !== ui.placing.z && hi(ui.spot.x, ui.spot.y) < 8
    ? `That is not in ${THE[ui.placing.z]}`
    : bad(ui.S, ui.placing.k, ui.spot.x, ui.spot.y);
