// Turning numbers into words.
import { NM } from "../data/levels.js";
import { costOf } from "../sim/building.js";
import { now, wet } from "../sim/calendar.js";
import { grown, ppl } from "../sim/people.js";
import { SEEP, days, heldBack, live, needW, step } from "../sim/stores.js";
import { and } from "../sim/util.js";
import { ui } from "./state.js";

export const cnt = (n) =>
  ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] || String(n);

export const tcol = (v) => (v < 30 ? "var(--bad)" : v < 45 ? "var(--gold)" : "var(--good)");

export const tword = (v) =>
  v < 26
    ? "are ready to walk away"
    : v < 38
      ? "do not trust you"
      : v < 50
        ? "are waiting to see"
        : v < 66
          ? "trust you"
          : "would follow you";

export const D2 = (z, k) => Math.min(99, Math.floor(days(ui.S, z, k)));

const chip = (t, c) => `<i class="chip ${c}">${t}</i>`;

const seasonN = () => (wet(ui.S) ? "Rains" : "Dry");

export const rg = (v) =>
  v < -2.5
    ? "cannot stand"
    : v < -0.8
      ? "are sore at"
      : v < 0.8
        ? "put up with"
        : v < 2.5
          ? "get along with"
          : "stand by";

const AW = [
  [18, "They think everyone below is complaining."],
  [34, "They have heard it is bad. They hear that every year."],
  [52, "They know it is worse down there than up here. They do not know how much."],
  [72, "Enough of them have seen it. They argue about it at night."],
  [101, "They know exactly what it is like down there."],
];

export const awSay = () => AW.find((a) => ui.S.aware < a[0])[1];

export const price = (k) => {
  const c = costOf(ui.S, k);
  return (
    [
      ["t", "timber"],
      ["y", "clay"],
      ["i", "iron"],
    ]
      .filter(([g]) => c[g])
      .map(([g, n]) => `${c[g]} ${n}`)
      .join(", ") || "nothing"
  );
};

export const speaker = (z) =>
  ppl(ui.S, z)
    .filter((p) => grown(p) && !(p.ill && p.ill.up))
    .sort((a, b) => b.age - a.age)[0] || ppl(ui.S, z)[0];

/* how long the water lasts if this is what is agreed */
export function outlook(t) {
  const n = now(ui.S),
    use =
      needW(ui.S, 0) -
      SEEP +
      live(ui.S, "terr").length * 0.04 +
      (t.hm_w ? step(ui.S, "hm_w", t.hm_w) : 0) +
      (t.hl_w ? step(ui.S, "hl_w", t.hl_w) : 0),
    lk = !!(t.hm_w || t.hl_w),
    d = Math.floor(Math.max(0, ui.S.R - (lk ? heldBack(ui.S) : 0)) / Math.max(0.05, use)),
    left = Math.ceil(n.left);
  return {
    d,
    left,
    ok: d >= left,
  };
}

const resBar = () => `<div class="res"><i style="width:${Math.round((ui.S.R / ui.S.cap) * 50) * 2}%"></i></div>`;

export const NEED = {
  w: "water",
  i: "iron",
  t: "timber",
  f: "food",
  m: "tools",
  o: "ore",
  y: "clay",
};

const mood = (v) =>
  v >= 5 ? ["love it", "g"] : v > 0 ? ["like it", "g"] : v <= -5 ? ["hate it", "b"] : ["dislike it", "b"];

const tags = (t) =>
  `<div class="chips">${[
    ["love it", "g"],
    ["like it", "g"],
    ["dislike it", "b"],
    ["hate it", "b"],
  ]
    .map(([s, c]) => {
      const w = (t || [])
        .map((v, i) => [v, NM[i]])
        .filter((a) => a[0] && mood(a[0])[0] === s)
        .map((a) => a[1]);
      return w.length ? chip(`${and(w)} ${s}`, c) : "";
    })
    .join("")}</div>`;
