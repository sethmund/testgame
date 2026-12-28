// The canyon's own records: people and goods. They can be read any day. What went round is only for the end.
import { G, NM } from "../data/levels.js";
import { AGES, census, pages } from "../sim/book.js";
import { year } from "../sim/calendar.js";
import { ui } from "./state.js";

const TONE = ["var(--f0)", "var(--f1)", "var(--f2)"];
const n0 = (v) => Math.round(v || 0).toLocaleString("en-US");
const sum = (a) => a.reduce((x, y) => x + (y || 0), 0);
const DIED = {
  age: "Old age",
  birth: "Before they were two",
  hunger: "Hunger",
  thirst: "Thirst",
  flood: "Drowned",
  mine: "In the mine",
  sand: "Beyond the gate",
  given: "Given, for the others",
};
const LIVES = {
  home: "A home",
  row: "A brick row",
  tall: "A tenement",
  stilt: "A stilt house",
  shack: "A shack",
  none: "No bed at all",
};

const table = (head, l) =>
  `<div class="scroll"><table class="vals grid"><tr>${head.map((h, i) => `<th${i ? ' class="r"' : ""}>${h}</th>`).join("")}</tr>${l
    .map((r) => `<tr>${r.map((v, i) => (i ? `<td>${v}</td>` : `<th>${v}</th>`)).join("")}</tr>`)
    .join("")}</table></div>`;

/* one bar for each year, split by level */
function stack(P, pick, name) {
  const top = Math.max(1, ...P.map((p) => sum(pick(p)))),
    w = 330 / Math.max(12, P.length),
    H0 = 92;
  return `<div class="tr"><div class="rl"><b>${name}</b><span class="key2">${NM.map((n, z) => `<i style="background:${TONE[z]}"></i>${n}`).join(" ")}</span></div><svg class="yearly" viewBox="0 0 330 ${H0 + 14}" role="img" aria-label="${name}, by year">${P.map(
    (p, i) => {
      let y = H0;
      const v = pick(p),
        x = i * w + 2;
      return `${v
        .map((n, z) => {
          const h = (n / top) * (H0 - 16);
          y -= h;
          return h > 0.4
            ? `<rect x="${x.toFixed(1)}" y="${(y + (z < 2 ? 0 : 0)).toFixed(1)}" width="${(w - 4).toFixed(1)}" height="${Math.max(0.6, h - 1.2).toFixed(1)}" fill="${TONE[z]}"/>`
            : "";
        })
        .join(
          "",
        )}<text x="${(x + w / 2 - 2).toFixed(1)}" y="${(y - 3).toFixed(1)}">${n0(sum(v))}</text><text class="yr" x="${(x + w / 2 - 2).toFixed(1)}" y="${H0 + 11}">${p.y}</text>`;
    },
  ).join("")}</svg></div>`;
}

export function censusH() {
  const S = ui.S;
  census(S);
  const P = pages(S),
    last = P[P.length - 1],
    all = (k) => sum(P.map((p) => (Array.isArray(p[k]) ? sum(p[k]) : p[k]))),
    causes = {},
    ill = {};
  for (const p of P)
    for (const k in p.died) (DIED[k] ? causes : ill)[k] = ((DIED[k] ? causes : ill)[k] || 0) + p.died[k];
  const sick = sum(Object.values(ill)),
    born = all("born"),
    baby = all("baby"),
    dead = sum(Object.values(causes)) + sick;
  return `<h2>The census</h2><p class="dim">Year ${year(S)}. ${S.ppl.length} people.</p>${stack(P, (p) => p.stood.pop, "People, at the end of each year")}${table(
    ["Year", "Born", "Came", "Died", "Under 2", "Moved"],
    P.map((p) => [p.y, sum(p.born), sum(p.came), sum(Object.values(p.died)), sum(p.baby), p.moved]),
  )}<div class="facts" style="margin-top:12px"><div><b>${born}</b>born here</div><div><b>${born ? Math.round((baby / born) * 100) : 0}%</b>of them died before two</div><div><b>${dead}</b>died in all</div></div><h3>How old they are now</h3>${table(
    ["Age", ...NM.map((n) => n.replace("lands", ""))],
    AGES.map(([n], i) => [n, ...[0, 1, 2].map((z) => last.stood.ageZ[z][i])]),
  )}<h3>Where they sleep</h3>${table(
    ["Under", "People", "Share"],
    Object.entries(last.stood.home)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => [LIVES[k] || k, v, `${Math.round((v / Math.max(1, S.ppl.length)) * 100)}%`]),
  )}<h3>What they died of</h3>${table(
    ["", "People"],
    [
      ...Object.entries(causes).map(([k, v]) => [DIED[k], v]),
      ...(sick ? [["Something that was going round", sick]] : []),
    ].sort((a, b) => b[1] - a[1]),
  )}<h3>Buried, by level</h3>${table(
    ["", ...NM.map((n) => n.replace("lands", ""))],
    [
      ["Died", ...[0, 1, 2].map((z) => sum(P.map((p) => p.diedZ[z])))],
      ["Born", ...[0, 1, 2].map((z) => sum(P.map((p) => p.born[z])))],
      ["Settled from outside", ...[0, 1, 2].map((z) => sum(P.map((p) => p.came[z])))],
    ],
  )}<p class="dim">${all("lent")} people were lent between levels. ${S.turned || 0} were turned away at the gate. ${S.sentOff || 0} were sent out of it.</p>`;
}

/* made, used, spoiled, washed away, and what each level leaned on the others for */
export function storesH() {
  const S = ui.S;
  census(S);
  const P = pages(S),
    g = ui.good || "f",
    of = (what, z) => P.map((p) => p[what][z][g] || 0),
    tot = (what) => sum([0, 1, 2].map((z) => sum(of(what, z)))),
    pairs = {};
  for (const p of P)
    for (const k in p.sent) if (k[2] === g) pairs[k.slice(0, 2)] = (pairs[k.slice(0, 2)] || 0) + p.sent[k];
  const goods = ["f", "t", "y", "o", "i", "m", "w"],
    water = g === "w",
    ate = [0, 1, 2].map((z) => sum(of("used", z))),
    got = [0, 1, 2].map((z) => sum(Object.entries(pairs).map(([k, v]) => (+k[1] === z ? v : 0))));
  return `<h2>The stores</h2><div class="tabs t7">${goods.map((q) => `<button data-good="${q}" aria-pressed="${q === g}">${G[q].charAt(0).toUpperCase() + G[q].slice(1)}</button>`).join("")}</div>${
    water
      ? ""
      : `${stack(P, (p) => [0, 1, 2].map((z) => p.made[z][g] || 0), `${G[g].charAt(0).toUpperCase() + G[g].slice(1)} made, each year`)}${table(
          ["Year", "Made", "Used", "Spoiled", "Flood", "Left"],
          P.map((p) => [
            p.y,
            n0(sum([0, 1, 2].map((z) => p.made[z][g]))),
            n0(sum([0, 1, 2].map((z) => p.used[z][g]))),
            n0(sum([0, 1, 2].map((z) => p.lost[z][g]))),
            n0(sum([0, 1, 2].map((z) => p.flood[z][g]))),
            n0(sum([0, 1, 2].map((z) => p.stood.st[z][g]))),
          ]),
        )}<p class="dim">${n0(tot("made"))} made in all, ${n0(tot("used"))} used${tot("lost") > 1 ? `, ${n0(tot("lost"))} gone bad` : ""}${tot("flood") > 1 ? `, ${n0(tot("flood"))} washed away` : ""}.</p>`
  }<h3>Who sent it to whom</h3>${
    Object.keys(pairs).length
      ? table(
          ["From and to", "Sent", "Last year"],
          Object.entries(pairs)
            .sort((a, b) => b[1] - a[1])
            .map(([k, v]) => [
              `${NM[k[0]]} to ${NM[k[1]]}`,
              n0(v),
              n0(P.length > 1 ? P[P.length - 2].sent[k + g] : P[0].sent[k + g]),
            ]),
        )
      : `<p>None of it has gone anywhere.</p>`
  }${
    water
      ? ""
      : `<h3>What each level leaned on the others for</h3>${table(
          ["", "Used", "Came from others"],
          [0, 1, 2].map((z) => [
            NM[z],
            n0(ate[z]),
            ate[z] ? `${Math.min(100, Math.round((got[z] / ate[z]) * 100))}%` : "none",
          ]),
        )}`
  }`;
}
