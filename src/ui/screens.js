// Full-screen moments: title, new season, new goal, ending.
import { CUST, FL } from "../data/deals.js";
import { REQ } from "../data/forks.js";
import { GOALS } from "../data/goals.js";
import { NM, THE } from "../data/levels.js";
import { SK } from "../data/sicknesses.js";
import { CAL, now, year } from "../sim/calendar.js";
import { pop } from "../sim/people.js";
import { and, cap } from "../sim/util.js";
import { goalDays, set } from "./hud.js";
import { ticks } from "./panels.js";
import { $, KEY, ui } from "./state.js";
import { cnt } from "./words.js";

export function full(h, wide) {
  const o = $("full"),
    b = o.firstElementChild,
    st = b && wide && b.className.includes("wide") ? b.scrollTop : 0;
  o.hidden = !h;
  set("full", h ? `<div class="box ${wide ? "wide" : ""}">${h}</div>` : "");
  if (h && o.firstElementChild) o.firstElementChild.scrollTop = st;
}

export function title() {
  let sv = null;
  try {
    sv = localStorage.getItem(KEY);
  } catch (e) {}
  full(
    `<h1>Hearth & Humour</h1><p>The world above went to sand a long time ago. This canyon still has a river, and for half the year it still rains.</p><p>The Highlands have the water and the iron. The Midlands have the workshops and the crowds. The Lowlands have the fields, the woods and whatever washes down. None of them can live without the other two, and none of them will say so.</p><p>You own nothing. You are the one they all still talk to.</p><button class="go big" data-act="${sv ? "resume" : "new"}">${sv ? "Carry on" : "Sit them down"}</button>${sv ? `<button data-act="new" style="width:100%;margin-top:9px">New canyon</button>` : ""}`,
  );
}

export function seasonH() {
  const C = now(ui.S),
    R = ui.S.rep,
    first = !R;
  const d = (z) => (R ? R.tr[z] - R.was[z] : 0),
    prev = CAL[ui.S.ci - 2];
  full(
    `<h1>${C.wet ? (first ? "It is raining" : "Rain") : ui.S.year11 || C.y === 11 ? "The rain has stopped early" : "The rain has stopped"}</h1><p>${first ? "Year 1. There are about six weeks of rain left, and then nothing for a month. Fill the reservoir, fill the stores, and get a roof over everyone." : C.wet ? `Year ${C.y}. ${R.muck[1] > 0.35 ? "A whole dry season of filth is going down the river in one morning. The Lowlands drink that." : "The streets are clean enough that it is only water."} There will be ${C.y > 2 ? "more than one storm" : "a storm"} before it stops.` : `About <b>${C.n} dry days</b>${prev && C.n > prev.n ? `, ${cnt(C.n - prev.n)} more than last year` : ""}. The reservoir has ${ui.S.R | 0} in it. What is in it is all there is.`}</p>${R ? `<h3>${R.wet ? "The rains" : "The dry"}, year ${R.y}</h3><p>${R.dead ? `${cap(cnt(R.dead))} died.` : "Nobody died."}${R.born ? ` ${cap(cnt(R.born))} born.` : ""}${R.came ? ` ${cap(cnt(R.came))} came up the road.` : ""}</p>${NM.map((n, z) => `<div class="rl"><span>${n}</span><b style="color:${d(z) > 2 ? "var(--good)" : d(z) < -2 ? "var(--bad)" : "var(--dim)"}">${d(z) > 9 ? "trust you far more" : d(z) > 2 ? "trust you more" : d(z) < -9 ? "trust you far less" : d(z) < -2 ? "trust you less" : "feel the same"}</b></div>`).join("")}${R.newc.length ? `<h3>Custom now</h3>${R.newc.map((k) => `<p>${CUST[k] || FL[k][3] + ", every year."}</p>`).join("")}` : ""}` : `<h3>How it works</h3><p>The levels sit down twice a year, when the rain comes and when it stops. You go between them until they shake on something. Whatever is not agreed does not happen.</p>`}${ui.S.away.some(Boolean) ? `<p style="color:var(--bad)">${ui.S.away.map((v, z) => (v ? `${pop(ui.S, z) ? cap(THE[z]) + " did not come to the table" : "Nobody is left in " + THE[z]}. ` : "")).join("")} Only customs hold with them. You can go to them yourself, from Deals.</p>` : ""}<button class="go big" data-act="sit">Go to the table</button>`,
  );
}

export function turnH(t) {
  const Q = GOALS[ui.S.ch];
  full(
    `<h2 style="color:${t.ok ? "var(--good)" : "var(--bad)"}">${t.was}: ${t.ok ? "done" : "not in time"}</h2><p>${t.ok ? "Every level thinks better of you for it." : "Every level noticed."}</p>${Q ? `<h1 style="font-size:25px;margin-top:14px">${Q.n}</h1><p>${Q.why}</p>${ticks(Q)}<p class="dim">${goalDays(Q)} days.</p>` : `<p>What is stored is stored. The rest is waiting.</p>`}<button class="go big" data-act="turned">Get to it</button>`,
  );
}

/* where it went, at the end, when it can be said out loud */
function wentH() {
  const d = ui.S.pitDays;
  if (!d || !d.all) return "";
  const share = Math.round((d.full / d.all) * 100),
    by = d.by.indexOf(Math.max(...d.by));
  return `<h3>Where it went</h3><p>${share > 5 ? `A pit you walked past was full ${share} days in every hundred.` : "The pits hardly ever stood full."} ${["Mostly nobody emptied them, because nobody was asked to.", "Mostly the newcomers emptied them.", "Mostly everyone took a turn, and never forgave you."][by]} ${ui.S.soil > 0.35 ? "In the fields they went where they stood. That went on the food, and the food went up the ramps." : ""} Nobody once brought any of it up at the table as the thing that was killing them.</p>`;
}

export function ending() {
  const o = ui.S.over,
    D = {};
  for (const d of ui.S.dead) D[d.k] = (D[d.k] || 0) + 1;
  if (o !== "stood")
    try {
      localStorage.removeItem(KEY);
    } catch (e) {}
  const aw = ui.S.away.map((v, z) => (v ? THE[z] : 0)).filter(Boolean),
    T0 = {
      stood: "The rain came",
      table: "Nobody came to the table",
      empty: "Too few to carry on",
    }[o],
    lines = {
      stood: `${ui.S.ppl.length} people live here, and ${ui.S.born} were born here. The oldest of those sat at the last table. ${ui.S.aware > 60 ? "The Highlands know what it costs to live below them, and mostly act like it." : "The Highlands still think it was easy."}`,
      table: `Year ${year(ui.S)}. ${cap(and(aw))} did not come. A canyon where only one level will sit down does not need someone to go between.`,
      empty: "The ones who were left took the road.",
    }[o],
    bl = ui.S.said,
    hit = bl.filter((s) => SK[s.k].bel === s.b).length,
    cu = Object.keys(ui.S.custom);
  full(
    `<h1>${T0}</h1><p>${lines}</p><p>${ui.S.dead.length} died. ${[
      ["hunger", "of hunger"],
      ["thirst", "of thirst"],
      ["flood", "in floods"],
      ["sand", "beyond the gate"],
      ["age", "of old age"],
    ]
      .map(([k, t]) => (D[k] ? `${D[k]} ${t}. ` : ""))
      .join(
        "",
      )}${ui.S.turned ? `${ui.S.turned} were turned away. ` : ""}</p>${o === "stood" ? `<button class="go big" data-act="on" style="margin-bottom:8px">Keep going</button>` : ""}<h3>What it was</h3>${ui.S.sk
      .map((d) => {
        const k = SK[d.k],
          b = d.byz || [0, 0, 0],
          h = b.indexOf(Math.max(...b));
        return `<div class="was"><b>${k.n}</b><p>${d.had ? `${k.how} ${d.first.n} had it first, in ${THE[d.first.z]}, in year ${d.first.y}. ${d.had > 4 ? `It was worst in ${THE[h]}. ` : ""}${d.had} fell ill and ${d.took || "nobody"} died.` : "It was here the whole time, and never got anyone."}</p></div>`;
      })
      .join("")}${
      bl.length
        ? `<h3>What they said it was</h3><p>${bl
            .slice(0, 4)
            .map(
              (s) =>
                `After ${s.n}, ${THE[s.z]} said it was ${["dirt on the hands", "somebody who brought it in", "the filth and the smell"][s.b]}. It was ${SK[s.k].n}.`,
            )
            .join(
              "<br>",
            )}</p><p class="dim">They were right ${hit ? `${cnt(hit)} time${hit > 1 ? "s" : ""} out of ${cnt(bl.length)}` : "about none of it"}.</p>`
        : ""
    }${wentH()}${
      cu.length
        ? `<h3>What became custom</h3>${ui.S.hist
            .filter((h, i) => h.k && ui.S.custom[h.k] && !ui.S.hist.some((q, j) => j < i && q.k === h.k))
            .map(
              (h) =>
                `<div class="set"><p>${h.k === "dump" ? "The river takes the Midlands' waste." : (CUST[h.k] || FL[h.k][3] + ".").split(". ")[0].replace(/\.?$/, ".")} <span class="dim">Since year ${h.y}.</span></p></div>`,
            )
            .join("")}`
        : ""
    }${
      ui.S.hist.some((h) => h.r)
        ? `<h3>The roads you took</h3>${ui.S.hist
            .filter((h) => h.r)
            .map(
              (h) =>
                `<div class="set"><b>${REQ[h.r].big}</b><p>${REQ[h.r].o[h.i][0]}. <span class="dim">Year ${h.y}.</span></p></div>`,
            )
            .join("")}`
        : ""
    }<button class="${o === "stood" ? "" : "go"} big" data-act="new" style="margin-top:12px">Another canyon</button>`,
  );
}
