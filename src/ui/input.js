// Dragging, pinching and tapping the map.
import { B } from "../data/buildings.js";
import { isOpen } from "../data/opening.js";
import { dirtAt, slagAt, upstream } from "../draw/river.js";
import { bankAt, room } from "../sim/building.js";
import { wet } from "../sim/calendar.js";
import { DAM, FALLS, H, ROCK, W, WATER, alpine, at, fast, lake, lakeV, riv } from "../sim/land.js";
import { STEPS } from "../sim/paths.js";
import { chose } from "../sim/troubles.js";
import { clamp } from "../sim/util.js";
import { hud } from "./hud.js";
import { $, cv, ui } from "./state.js";

const ptr = new Map();

export const mark = (s, x, y, bad) =>
  ui.marks.push({
    s,
    x,
    y,
    bad,
    t: performance.now(),
  });

cv.addEventListener("pointerdown", (e) => {
  try {
    cv.setPointerCapture(e.pointerId);
  } catch (x) {}
  // a first finger means no other is down, whatever we were told. Tablets forget to say when one lifts
  if (e.isPrimary) ptr.clear();
  ptr.set(e.pointerId, {
    x: e.clientX,
    y: e.clientY,
  });
  if (ptr.size === 1) ui.moved = ui.pinch = 0;
  else if (ptr.size > 2) ui.pinch = 0;
  else {
    ui.moved = 99;
    const [a, b] = [...ptr.values()];
    ui.pinch = Math.hypot(a.x - b.x, a.y - b.y);
  }
});

cv.addEventListener("pointermove", (e) => {
  const p = ptr.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p.x,
    dy = e.clientY - p.y;
  p.x = e.clientX;
  p.y = e.clientY;
  if (ptr.size === 1) {
    ui.moved += Math.hypot(dx, dy);
    if (ui.moved > 9) {
      ui.cam.x -= dx / ui.cam.z;
      ui.cam.y -= dy / ui.cam.z;
    }
  } else if (ptr.size === 2) {
    const [a, b] = [...ptr.values()],
      d = Math.hypot(a.x - b.x, a.y - b.y);
    if (ui.pinch) zoom(d / ui.pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
    ui.pinch = d;
  }
  keep();
});

const lift = (e) => {
  const one = ptr.size === 1;
  ptr.delete(e.pointerId);
  ui.pinch = 0;
  if (e.type === "pointerup" && one && ui.moved <= 9 && ui.S && $("full").hidden) {
    tap(e.clientX, e.clientY);
    hud();
  }
};

cv.addEventListener("pointerup", lift);

cv.addEventListener("pointercancel", lift);

cv.addEventListener("lostpointercapture", (e) => ptr.delete(e.pointerId));

const forget = () => ptr.clear();

addEventListener("blur", forget);

document.addEventListener("visibilitychange", forget);

/* the browser would like to zoom the page: on a double tap, or on two fingers. It must not */
const no = (e) => e.cancelable && e.preventDefault();

for (const t of ["gesturestart", "gesturechange", "gestureend", "dblclick"])
  document.addEventListener(t, no, { passive: false });

for (const t of ["touchstart", "touchend"]) cv.addEventListener(t, no, { passive: false });

document.addEventListener("touchmove", (e) => e.touches.length > 1 && no(e), { passive: false });

cv.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    zoom(e.deltaY < 0 ? 1.12 : 0.89, e.clientX, e.clientY);
  },
  {
    passive: false,
  },
);

function zoom(f, x, y) {
  const wx = (x - ui.vw / 2) / ui.cam.z + ui.cam.x,
    wy = (y - ui.vh / 2) / ui.cam.z + ui.cam.y;
  ui.cam.z = clamp(ui.cam.z * f, Math.max(7, Math.min(ui.vw / W, 22)), 48);
  ui.cam.x = wx - (x - ui.vw / 2) / ui.cam.z;
  ui.cam.y = wy - (y - ui.vh / 2) / ui.cam.z;
  keep();
}

function tap(px, py) {
  if (ui.tour != null) return;
  const x = (px - ui.vw / 2) / ui.cam.z + ui.cam.x,
    y = (py - ui.vh / 2) / ui.cam.z + ui.cam.y;
  ui.rip = 0;
  if (ui.placing) {
    ui.spot = {
      x: Math.round(x * 2) / 2,
      y: Math.round(y * 2) / 2,
    };
    if (ui.placing.k === "wheel") {
      // the nearest bit of bank it could stand on
      const m = room(ui.S, "wheel", 1)
        .map(([X, Y]) => [Math.hypot(X - x, Y - y), X, Y])
        .sort((a, b) => a[0] - b[0])[0];
      if (m && m[0] < 3) ui.spot = { x: m[1], y: m[2] };
      else ui.spot.x = bankAt(ui.spot.x, ui.spot.y);
    }
    return;
  }
  if (ui.sheet) {
    ui.sheet = null;
    return;
  }
  const st = STEPS.findIndex((s) => s.tiles.some((i) => Math.hypot((i % W) + 0.5 - x, ((i / W) | 0) + 0.5 - y) < 1));
  if (st >= 0 && isOpen(ui.S, "levels")) {
    ui.sheet = { steps: st };
    return;
  }
  if (ui.S.waiting && Math.abs(x - 33.8) < 2.6 && Math.abs(y - 76) < 3.4) {
    ui.sheet = "gate";
    return;
  }
  const r = Math.max(0.7, 15 / ui.cam.z),
    p = ui.S.ppl
      .filter((p) => ui.act[p.id] && !ui.act[p.id].in)
      .map((p) => [Math.hypot(ui.act[p.id].x - x, ui.act[p.id].y - 0.6 - y), p])
      .filter((a) => a[0] < r)
      .sort((a, b) => a[0] - b[0])[0],
    b = ui.S.b
      .filter(
        (b) => Math.abs(b.x - x) < B[b.k].s + 0.2 && y > b.y - B[b.k].s * 1.1 - 0.2 && y < b.y + B[b.k].s * 0.7 + 0.3,
      )
      .sort((a, c) => Math.hypot(a.x - x, a.y - y) - Math.hypot(c.x - x, c.y - y))[0];
  if (p && (!b || p[0] < 0.5))
    ui.sheet = {
      who: p[1].id,
    };
  else if (b)
    ui.sheet = {
      b: b.id,
    };
  else if (isOpen(ui.S, "levels") && Math.abs(x - riv(DAM)) < 4.6 && Math.abs(y - DAM + 0.5) < 2.2) ui.sheet = "dam";
  else if (lake(x, y, lakeV(ui.S.cap))) mark(`Reservoir: ${ui.S.R | 0} of ${ui.S.cap}`, x, y);
  else if (at(x, y) === ROCK)
    mark(
      (alpine(x, y) > 0.4
        ? ["Snow", "Nobody goes up there", "Bare rock", "Wind"]
        : ["Sand", "Hot wind", "You can see a very long way", "Nothing"])[(Math.random() * 4) | 0],
      x,
      y,
    );
  else if (at(x, y) === WATER) {
    const f = y < DAM ? 0 : dirtAt(x, y),
      from = upstream(y);
    mark(
      slagAt(y) > 0.18
        ? `${slagAt(y) > 0.45 ? "Black" : "Dark"}, and it stings. That is the fires`
        : !wet(ui.S) && f <= 0.1 && y > DAM && !(ui.S.moved && (ui.S.moved.hm_w || ui.S.moved.hl_w))
          ? "A trickle"
          : f > 0.1 && from
            ? `${f > 0.5 ? "It stinks" : f > 0.25 ? "Brown" : "A bit cloudy"}. Mostly ${from.why}`
            : f > 0.1
              ? "A bit cloudy"
              : !chose(ui.S, "wheel")
                ? "Clear"
                : fast(y)
                  ? "Clear, and running hard"
                  : y > FALLS
                    ? "Clear, and in no hurry"
                    : "Clear, and all rocks",
      x,
      y,
    );
  }
}

export const keep = () => {
  const a = ui.vw / 2 / ui.cam.z,
    b = (ui.vh / 2 - (ui.tour != null || !ui.S || !ui.S.on ? 0 : 84)) / ui.cam.z;
  ui.cam.y = b * 2 > H ? H / 2 : clamp(ui.cam.y, b, H - b);
  const c = clamp(riv(clamp(ui.cam.y, 8, 76)), 16, 30),
    lo = Math.max(a, c - 14 + Math.max(0, a - 10)),
    hi1 = Math.min(W - a, c + 16 - Math.max(0, a - 10));
  ui.cam.x = a * 2 > W ? W / 2 : lo > hi1 ? clamp((lo + hi1) / 2, a, W - a) : clamp(ui.cam.x, lo, hi1);
};

export const look = (z) => {
  [ui.cam.x, ui.cam.y] = [
    [25, 16],
    [22, 32],
    [22, 55],
  ][z];
  keep();
};
