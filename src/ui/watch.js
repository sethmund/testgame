// Warnings, the trader, and what a building is worth.
import { B } from "../data/buildings.js";
import { factsOf } from "../data/facts.js";
import { G, NM, THE } from "../data/levels.js";
import { knows } from "../data/opening.js";
import { artOf, portrait, url } from "../draw/looks.js";
import { alarms, foodDay, foodLeft, harvest } from "../sim/alarm.js";
import { cant } from "../sim/building.js";
import { now } from "../sim/calendar.js";
import { DO } from "../sim/choices.js";
import { runs } from "../sim/land.js";
import { pop } from "../sim/people.js";
import { pleas, waitFor } from "../sim/rush.js";
import { capF, live } from "../sim/stores.js";
import { nextTrader, stays, swapOf } from "../sim/trade.js";
import { openT } from "../sim/troubles.js";
import { cap } from "../sim/util.js";
import { CHAIN, driven } from "../sim/work.js";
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
  rush: [`data-act="rush"`, () => "Ask a neighbor for help now"],
  ideas: [`data-act="ideas"`, (S) => (openT(S).length ? "See what people want to do about it" : "")],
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

/* rock to spade, a step at a time, and where it is stuck */
const STEP = [
  ["o", "Ore", "", "Dug in the Highlands"],
  ["c", "Crude iron", "smelt", "Smelter: ore and timber"],
  ["i", "Good iron", "forge", "Forge: crude iron and a little timber"],
  ["m", "Tools", "works", "Workshop: good iron and a little timber"],
];
export function chainH() {
  const S = ui.S,
    M = S.st[1],
    R = S.rate || {},
    made = R.made || {},
    used = R.used || {},
    ten = (v) => (v * 10).toFixed(v * 10 < 10 ? 1 : 0),
    // the first step with something to work on and nobody getting through it
    stuck = STEP.findIndex(
      ([g, , k], n) => n && ((!live(S, k).length && M[STEP[n - 1][0]] > 1) || (M[STEP[n - 1][0]] < 0.6 && M[g] < 6)),
    );
  return `<h3>From rock to spade</h3><div class="chain">${STEP.map(([g, n, k, how], q) => {
    const l = k ? live(S, k) : [],
      at = Math.round(l.reduce((a, b) => a + (b.at || 0), 0));
    return `<div class="${q === stuck ? "stuck" : ""}"><b>${M[g] < 10 ? M[g].toFixed(M[g] < 0.05 ? 0 : 1) : M[g] | 0}</b><span>${n}<small>${k && !l.length ? `Nobody can make it. There is no ${B[k].n.toLowerCase()}.` : how}</small></span><em>${q ? `+${ten(made[g] || 0)}` : `${S.moved.hm_o ? `+${ten(S.moved.hm_o)}` : "none coming"}`}${used[g] ? `<br>−${ten(used[g])}` : ""}<small>${k && l.length ? `${at} of ${l.length * 6} places` : "in ten days"}</small></em></div>`;
  }).join(
    "",
  )}</div><p class="dim">They burnt ${ten(used.t || 0)} timber in ten days doing it, and have ${M.t < 2 ? `<b class="lo">${M.t | 0}</b>` : M.t | 0} left.${M.t < 2 ? " Nothing gets hot without it." : ""} ${S.idle > 1.5 ? `${Math.round(S.idle)} people have nothing to do.` : "Everybody has a bench."}</p>`;
}

/* knocking on a neighbor's door in the middle of the season */
export function rushH() {
  const S = ui.S,
    z = ui.ask ?? 1,
    l = pleas(S, z),
    wait = waitFor(S, z);
  return `<h2>Ask for help now</h2><p class="dim">No table, no waiting. It comes overnight, and it costs twice what it is worth. Or they take your word for it, and hold it against you.</p><div class="tabs t3">${NM.map((n, q) => `<button data-ask="${q}" aria-pressed="${z === q}">${n}</button>`).join("")}</div>${wait ? `<p class="lo">${cap(THE[z])} have only just asked. They cannot ask again for ${wait} days.</p>` : ""}${
    l.length
      ? l
          .map(
            (p) =>
              `<div class="plea z${p.from}"><p><b>${p.n} ${G[p.g]}</b> from <i class="f${p.from}">${NM[p.from]}</i>${p.shut ? `<br><span class="lo">The steps are shut.</span>` : p.away ? `<br><span class="lo">They are not talking to you.</span>` : ""}</p><div class="deal"><button data-rush="${p.g},0" ${p.pay && !wait && !p.shut && !p.away ? "" : "disabled"}>${p.pay ? `Pay ${p.much} ${G[p.pay]}` : "Nothing to pay with"}</button><button data-rush="${p.g},1" ${!wait && !p.shut && !p.away ? "" : "disabled"}>Their trust, −9</button></div></div>`,
          )
          .join("")
      : `<p>Nobody has anything ${THE[z]} could use, and could do without it themselves.</p>`
  }`;
}

/* someone with a mule and no opinion about any of you */
export function tradeH() {
  const S = ui.S,
    T0 = S.trader;
  if (!T0) return `<h2>The trader has gone</h2><p>Another should come by in about ${nextTrader(S)} days.</p>`;
  return `<div class="asker"><img alt="" src="${portrait({ look: T0.look })}"><div><b>A trader</b><p>“I have been up six canyons. Yours smells the best. That is not a compliment.”</p></div></div><h3>Who gets what you buy</h3><div class="tabs t3">${NM.map((n, z) => `<button data-to="${z}" aria-pressed="${ui.to === z}">${n}</button>`).join("")}</div><div class="picks">${T0.offers
    .map((_, i) => {
      const w = swapOf(S, i),
        have = S.st[w.z][w.a] >= w.n;
      return `<button data-swap="${i}" class="z${w.z}" ${w.left > 0 && have ? "" : "disabled"}><b>${w.n} ${G[w.a]} for ${w.m} ${G[w.b]}</b><span class="dim">Out of the <i class="f${w.z}">${NM[w.z]}</i>, who have ${S.st[w.z][w.a] | 0}. ${w.left < 1 ? "That is all the trader wants." : `${cap(THE[ui.to])} have ${S.st[ui.to][w.b] | 0} ${G[w.b]}.`}</span></button>`;
    })
    .join(
      "",
    )}</div><p class="dim" style="margin-top:9px">Each one costs a fifth more than the last. A level whose goods go to somebody else trusts you 1 less, and whoever gets them 2 more. Leaving in ${stays(S)} days.</p><div class="deal"><button data-act="nottrade">Not now</button><button data-act="sendoff">Send them on their way</button></div>`;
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
    if (b.burnt > 0.04) out.push([-1, `${Math.round(b.burnt * 100)}% of it is scorched by what comes down the river`]);
  } else if (b.k === "mine")
    out.push([
      (b.at || 0) >= 3 ? 1 : -1,
      `${Math.round(b.at || 0)} of 6 places worked. All mines: ${((S.rate ? S.rate.dug : 0) * 10).toFixed(1)} ore every ten days`,
    ]);
  else if (CHAIN[b.k]) {
    const j = B[b.k].jobs,
      n = Math.round(b.at || 0),
      R = CHAIN[b.k],
      no = Object.keys(R.uses).filter((g) => S.st[1][g] < 0.6);
    if (no.length)
      out.push([-1, `Held up. There is no ${no.map((g) => ({ ...G, c: "crude iron" })[g]).join(" and no ")}`]);
    out.push(
      [n > j / 2 ? 1 : -1, `${n} of ${j} places worked`],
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
  if (B[b.k].beds && b.dirt > 0.12) {
    out.push([-1, b.dirt > 0.5 ? "It is ankle deep outside the door" : "There is muck outside the door"]);
    if (runs(b.x, b.y) > 0.3) out.push([-1, "When it rains, that goes in the river"]);
  }
  if (b.near && b.near < 0.85 && ["field", "mine", "smelt", "forge", "works"].includes(b.k))
    out.push([-1, `A long walk: ${Math.round((1 - b.near) * 100)}% of the day is lost on it`]);
  return out.length ? `<h3>Today</h3>${li(out)}` : "";
}
