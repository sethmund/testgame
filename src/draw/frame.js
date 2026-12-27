// One frame of the canyon.
import { B } from "../data/buildings.js";
import { THE } from "../data/levels.js";
import { label, put, shade, sx, sy } from "./camera.js";
import { LAND, SAND, basin, dryness, spots } from "./ground.js";
import { JUNK } from "./junk.js";
import { LOOKS, artOf, homeArt } from "./looks.js";
import { ART, INK, person } from "./pixels.js";
import { bad } from "../sim/building.js";
import { now } from "../sim/calendar.js";
import {
  BRIDGE,
  DAM,
  FALLS,
  H,
  L,
  SPRING,
  W,
  WATER,
  at,
  clay,
  face,
  half,
  hash,
  hi,
  lake,
  lakeV,
  riv,
  soft,
  zone,
} from "../sim/land.js";
import { live } from "../sim/stores.js";
import { clamp } from "../sim/util.js";
import { g, ui } from "../ui/state.js";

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
  for (let y = Math.floor(y0); y < Math.min(y1, 78); y++) {
    const f = y < DAM ? 0 : y < FALLS ? ui.S.foul[1] * 0.5 + ui.S.muck[1] * 0.2 * w : Math.min(1, ui.S.foul[2]),
      low = y < DAM ? (w ? 1 : 0.4) : 1 - (1 - run) * dr;
    for (let q = 0; q < 4; q++) {
      const Y = y + q / 4 + 0.125,
        X = riv(Y),
        hw = half(Y);
      if (X + hw < x0 || X - hw > x1 || at(X, y) === BRIDGE) continue;
      const box = (c, a, b) => {
        g.fillStyle = c;
        g.fillRect(sx(a), sy(Y - 0.125), (b - a) * z, z * 0.25 + 0.7);
      };
      if (f > 0.05) box(`rgba(112,96,38,${Math.min(0.75, f * 0.85)})`, X - hw, X + hw);
      if (face(X, Y) > 0) {
        for (let n = 0; n < 7; n++) {
          if (Math.abs(n - 3) > 3.4 * low) continue;
          g.fillStyle = n % 3 === 0 ? "#eefbff" : n % 3 === 1 ? "#a9dbe4" : "#5fa9bd";
          const t = (ms / 240 + n * 0.37 + q * 0.25) % 1;
          g.globalAlpha = 0.55 + t * 0.45;
          g.fillRect(sx(X - hw + (n * hw * 2) / 7), sy(Y - 0.125), z * hw * 0.26, z * 0.25 + 0.7);
        }
        g.globalAlpha = 1;
      } else if (low < 0.98 && Y < 74) {
        const c = LAND[zone(X, Y)].b[hash((Y * 4) | 0, 3) < 0.3 ? 1 : 0];
        box(c, X - hw, X - hw * low);
        box(c, X + hw * low, X + hw);
      }
    }
    if (at(riv(y), y) === WATER && y < 74)
      for (let n = 0; n < 2; n++) {
        const F = (ms / 900 + y * 0.37 + n * 0.5) % 1,
          q = ((y * 7 + n * 5) % 10) / 6 - 0.9;
        g.fillStyle = f > 0.45 ? "#a89a5a88" : "#8fd0dc88";
        g.fillRect(sx(riv(y + F) + q * half(y) * 0.8 * low), sy(y + F), z * 0.3, Math.max(2, z * 0.07));
      }
  }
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
    const q = riv(DAM + 0.5),
      hh = 1.1 + ui.S.dams * 0.22,
      hw = 3.1;
    g.fillStyle = INK;
    g.fillRect(sx(q - hw - 0.1), sy(DAM + 1.25 - hh) - 2, z * (hw * 2 + 0.2), z * hh + 4);
    g.fillStyle = "#8d8893";
    g.fillRect(sx(q - hw), sy(DAM + 1.25 - hh), z * hw * 2, z * hh);
    g.fillStyle = "#b5b1ba";
    g.fillRect(sx(q - hw), sy(DAM + 1.25 - hh), z * hw * 2, z * 0.28);
    g.fillStyle = "#6f6a76";
    for (let n = 0; n < 8; n++)
      g.fillRect(sx(q - hw + 0.4 + n * 0.75), sy(DAM + 1.25 - hh + 0.4), Math.max(1, z * 0.07), z * (hh - 0.5));
    if (ui.S.crack) {
      g.fillStyle = INK;
      for (let n = 0; n < 6; n++)
        g.fillRect(
          sx(q + 1.2 + (n % 2) * 0.16),
          sy(DAM + 1.25 - hh + (n * hh) / 6),
          Math.max(2, z * 0.09),
          (z * hh) / 6,
        );
    }
    if (run > 0.25 && ui.S.R > 1) {
      g.fillStyle = "#cfeef4";
      g.fillRect(sx(q - run * 0.8), sy(DAM + 1.25 - hh + 0.35), z * run * 1.6, z * (hh - 0.3));
      g.fillStyle = "#5fa9bd";
      for (let n = 0; n < 3; n++)
        g.fillRect(
          sx(q - run * 0.7 + n * run * 0.5),
          sy(DAM + 1.25 - hh + 0.35 + ((ms / 260 + n * 0.3) % 1) * (hh - 0.7)),
          z * 0.16,
          z * 0.35,
        );
    }
  }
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
  if (ui.S.flood > ui.S.day) {
    const e = 4 + (ui.S.lastFlood || 0.5) * 11 * Math.min(1, (ui.S.flood - ui.S.day) / 4);
    g.fillStyle = "#58796fc4";
    for (let y = Math.max(42, y0); y < Math.min(y1, 77); y += 0.5) {
      const c = riv(y);
      for (let x = Math.max(0, c - e - 2); x < Math.min(W, c + e + 2); x += 0.5)
        if (
          Math.abs(x - c) < e + soft(x * 0.5, y * 0.5) * 4 - 2 &&
          Math.abs(x - c) > half(y) &&
          !hi(x, y) &&
          at(x, y) !== BRIDGE
        )
          g.fillRect(sx(x), sy(y), z * 0.5 + 1, z * 0.5 + 1);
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
          if (/truck|car|sign|cactus/.test(t.k)) shade(t.x, t.y, t.k === "truck" ? 1.6 : 0.6);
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
  if (ui.placing && B[ui.placing.k].clay) {
    g.fillStyle = `rgba(255,214,120,${0.25 + 0.15 * Math.sin(ms / 260)})`;
    for (let y = 26; y < 40; y += 0.5)
      for (let x = 6; x < 40; x += 0.5) if (clay(x, y)) g.fillRect(sx(x), sy(y), z * 0.5 + 1, z * 0.5 + 1);
  }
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
  zone(ui.spot.x, ui.spot.y) !== ui.placing.z && hi(ui.spot.x, ui.spot.y) < 8
    ? `That is not in ${THE[ui.placing.z]}`
    : bad(ui.S, ui.placing.k, ui.spot.x, ui.spot.y);
