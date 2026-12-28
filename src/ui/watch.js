// Warnings, the trader, and what a building is worth.
import { B } from "../data/buildings.js";
import { factsOf } from "../data/facts.js";
import { NM, THE } from "../data/levels.js";
import { knows } from "../data/opening.js";
import { artOf, portrait, url } from "../draw/looks.js";
import { alarms, foodDay, foodLeft, harvest } from "../sim/alarm.js";
import { cant } from "../sim/building.js";
import { now } from "../sim/calendar.js";
import { DO } from "../sim/choices.js";
import { pop } from "../sim/people.js";
import { capF, live } from "../sim/stores.js";
import { nextTrader, stays, swapOf } from "../sim/trade.js";
import { cap } from "../sim/util.js";
import { driven } from "../sim/work.js";
import { ui } from "./state.js";
import { price } from "./words.js";

const li = (l) => `<ul class="fx">${l.map(([s, t]) => `<li class="${s > 0 ? "up" : "dn"}">${t}</li>`).join("")}</ul>`;

export const factL = (k, z) => li(factsOf(ui.S, k, z));

/* a warning without its "they", because the level is already named beside it */
export const plainly = (t) =>
  t
    .replace(/^They (are |will )?/, (_, v) => v || "")
    .replace(/^Their /, "")
    .replace(/^./, (c) => c.toUpperCase());

/* what is short, and who has some */
function missing(k, z) {
  const S = ui.S,
    out = [];
  for (const [g, n, name] of [
    ["t", B[k].t || 0, "timber"],
    ["i", B[k].i || 0, "iron"],
  ]) {
    const short = Math.ceil(n - S.st[z][g]);
    if (short <= 0) continue;
    const o = [0, 1, 2].filter((q) => q !== z && S.st[q][g] >= 4).sort((p, q) => S.st[q][g] - S.st[p][g])[0];
    out.push(
      `${short} more ${name}. ${o == null ? "Nobody has any to spare." : `${cap(THE[o])} have ${S.st[o][g] | 0}.`}${g === "i" ? (S.trader ? " So does the trader at the gate." : ` A trader is due in about ${nextTrader(S)} days.`) : ""}`,
    );
  }
  return out;
}

/* a building you have not put up yet, or cannot */
export function infoH(k) {
  const S = ui.S,
    z = B[k].z != null ? B[k].z : ui.tab,
    no = cant(S, k, z),
    m = missing(k, z);
  return `<div class="new"><img alt="" src="${url(artOf({ k, id: 1, z }))}"><span><b>${B[k].n}</b><small>${price(k)}, from ${THE[z]}</small></span></div><p style="margin-top:8px">${B[k].d}</p>${factL(k, z)}${no ? `<h3>Still needed</h3>${(m.length ? m : [no + "."]).map((t) => `<p class="lo">${t}</p>`).join("")}` : ""}<div class="deal"><button data-act="build">Back</button>${no ? `<button data-act="recall" ${S.recalled === S.ci ? "disabled" : ""}>Call the table</button>` : `<button class="go" data-put="${k}">Choose a place</button>`}</div>`;
}

const GO = {
  open: [`data-act="unbar"`, (S) => (S.shutR.some(Boolean) ? "Open the steps" : "")],
  work: [`data-act="work"`, () => "Move hands between jobs"],
  recall: [`data-act="recall"`, (S) => (S.recalled === S.ci ? "" : "Call them back to the table")],
  trade: [`data-act="trade"`, (S) => (S.trader ? "See the trader" : "")],
  feast: [`data-do="feast"`, (S) => (DO.feast.can(S) ? "Share a table: every level +3 trust" : "")],
};

const act = (g) => {
  if (!g) return "";
  if (GO[g]) {
    const t = GO[g][1](ui.S);
    return t ? `<button ${GO[g][0]}>${t}</button>` : "";
  }
  return knows(ui.S, g) ? `<button data-goput="${g}">Build: ${B[g].n.toLowerCase()}</button>` : "";
};

/* one warning: how long, why, and what you could do about it */
export function alarmH(id) {
  const q = alarms(ui.S).find((a) => a.id === id);
  if (!q) return `<h2>That has passed</h2><p>It is not a worry any more.</p>`;
  return `<p class="tag"><b class="f${q.z}">${NM[q.z]}</b></p><h2>${q.t}</h2><p class="cost">${cap(q.s)}</p><h3>Why</h3><ul class="why">${q.why.map((w) => `<li>${w}</li>`).join("")}</ul>${id.startsWith("food") ? bookH(q.z) : ""}<div class="picks acts2">${q.go.map(act).join("")}</div>`;
}

export const alarmsH = () => {
  const l = alarms(ui.S);
  return `<h2>Warnings</h2>${l.length ? l.map((q) => `<button class="tr1 z${q.z} ${q.hot > 1 ? "hot" : ""}" data-al="${q.id}"><b><i class="f${q.z}">${NM[q.z]}</i> ${plainly(q.t)}</b><span>${cap(q.s)}</span></button>`).join("") : `<p>Nothing is about to go wrong that anybody can see.</p>`}`;
};

/* where a level's food goes, every ten days */
export function bookH(z) {
  const S = ui.S,
    f = foodDay(S, z),
    n = now(S),
    d = foodLeft(S, z),
    row = (t, v, s) =>
      v < 0.005
        ? ""
        : `<div class="rl"><span>${t}</span><b class="${s > 0 ? "hi" : ""}">${s > 0 ? "+" : "−"}${(v * 10).toFixed(v * 10 < 10 ? 1 : 0)}</b></div>`,
    due = harvest(S),
    fl = live(S, "field");
  return `<h3>Food, every ten days</h3>${row(z === 2 ? "Off the fields" : z ? "" : "Off the terraces", f.grew, 1)}${row("From the Lowlands", f.got, 1)}${row("Eaten", f.eat, -1)}${row("Sent to the others", f.sent, -1)}${row("Lost to damp and rats", f.rot, -1)}<div class="rl"><span><b>${S.st[z].f | 0}</b> in store, room for ${Math.round(capF(S, z))}</span><b class="${d < 20 ? "lo" : ""}">${d > 300 ? "holding" : `${Math.round(d)} days left`}</b></div>${z === 2 && n.wet && fl.length ? `<div class="rl"><span>Standing in the fields. Comes in when the rain stops, in ${Math.ceil(n.left)} days</span><b class="hi">about ${Math.round(due)}</b></div>` : ""}`;
}

/* someone with a mule and no opinion about any of you */
export function tradeH() {
  const S = ui.S,
    T0 = S.trader;
  if (!T0) return `<h2>The trader has gone</h2><p>Another should come by in about ${nextTrader(S)} days.</p>`;
  const N = { t: "timber", f: "food", i: "iron" };
  return `<div class="asker"><img alt="" src="${portrait({ look: T0.look })}"><div><b>A trader</b><p>“I have been up six canyons. Yours smells the best. That is not a compliment.”</p></div></div><p class="dim">Leaves in ${stays(S)} days. It all comes out of the Lowlands: <b>${S.st[2].t | 0}</b> timber and <b>${S.st[2].f | 0}</b> food.</p><h3>Who gets what you buy</h3><div class="tabs t3">${NM.map((n, z) => `<button data-to="${z}" aria-pressed="${ui.to === z}">${n}</button>`).join("")}</div><p class="dim">${ui.to === 2 ? "The Lowlands keep what their goods bought." : `${cap(THE[ui.to])} trust you 2 more for each. The Lowlands trust you 1 less.`} They have ${S.st[ui.to].i | 0} iron.</p><div class="picks">${[
    0, 1, 2,
  ]
    .map((i) => {
      const w = swapOf(S, i),
        have = S.st[2][w.a] >= w.n;
      return `<button data-swap="${i}" ${w.left > 0 && have ? "" : "disabled"}><b>${w.n} ${N[w.a]} for ${w.m} ${N[w.b]}</b><span class="dim">${w.left < 1 ? "That is all they have." : have ? `${w.left} more like it, and each one costs more.` : `The Lowlands only have ${S.st[2][w.a] | 0} ${N[w.a]}.`}</span></button>`;
    })
    .join("")}</div>`;
}

/* what a finished building is doing today */
export function today(b) {
  const S = ui.S;
  if (b.work > 0) return "";
  const out = [];
  if (b.k === "field") {
    const n = b.at || 0;
    out.push([
      n >= 2.5 ? 1 : -1,
      n < 0.3 ? "Nobody is working in it" : `${n.toFixed(n % 1 > 0.05 ? 1 : 0)} of 4 places worked`,
    ]);
  } else if (b.k === "mine")
    out.push([
      (b.at || 0) >= 3 ? 1 : -1,
      `${Math.round(b.at || 0)} of 6 places worked. All mines: ${((S.rate ? S.rate.dug : 0) * 10).toFixed(1)} iron every ten days`,
    ]);
  else if (b.k === "works" || b.k === "forge") {
    const j = B[b.k].jobs,
      n = Math.round(b.at || 0);
    out.push(
      [n > j / 2 ? 1 : -1, `${n} of ${j} benches busy`],
      [driven(S, b) ? 1 : -1, driven(S, b) ? "Something is driving it" : "Done by hand"],
    );
  } else if (b.k === "gran" || b.k === "shed")
    out.push([1, `${cap(THE[b.z])} have ${S.st[b.z].f | 0} food, and room for ${Math.round(capF(S, b.z))}`]);
  else if (b.k === "fire") out.push([1, `${S.ppl.length} people here now`]);
  else if (b.k === "pit")
    out.push([
      (b.fill || 0) > 0.7 ? -1 : 1,
      `${Math.min(100, Math.round((b.fill || 0) * 100))}% full. ${live(S, "pit", b.z).length * 12} places for ${pop(S, b.z)} people here`,
    ]);
  if (b.near && b.near < 0.85 && ["field", "mine", "works", "forge"].includes(b.k))
    out.push([-1, `A long walk: ${Math.round((1 - b.near) * 100)}% of the day is lost on it`]);
  return out.length ? `<h3>Today</h3>${li(out)}` : "";
}
