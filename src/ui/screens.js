// Full-screen moments: title, new season, ending.
import { CUST, FL } from "../data/deals.js";
import { NM, THE } from "../data/levels.js";
import { SK } from "../data/sicknesses.js";
import { CAL, now, year } from "../sim/calendar.js";
import { ENDS, TERMS } from "../sim/last.js";
import { pop } from "../sim/people.js";
import { days } from "../sim/stores.js";
import { and, cap } from "../sim/util.js";
import { set } from "./hud.js";
import { censusH, storesH } from "./record.js";
import { reportH } from "./report.js";
import { $, BUILD, KEY, ui } from "./state.js";
import { cnt } from "./words.js";

export function full(h, wide) {
  const o = $("full"),
    b = o.firstElementChild,
    st = b && wide && b.className.includes("wide") ? b.scrollTop : 0;
  o.hidden = !h;
  o.className = "";
  set("full", h ? `<div class="box ${wide ? "wide" : ""}">${h}</div>` : "");
  if (h && o.firstElementChild) o.firstElementChild.scrollTop = st;
}

export function title() {
  let sv = null;
  try {
    sv = localStorage.getItem(KEY);
  } catch (e) {}
  full(
    `<h1>Foulground</h1><button class="go big" data-act="${sv ? "resume" : "new"}">${sv ? "Carry on" : "Begin"}</button>${sv ? `<button data-act="new" class="big">New canyon</button>` : ""}<p class="ver">Version ${BUILD}</p>`,
  );
  $("full").className = "bare";
}

/* a new season. Short: what changed, who is gone, and the table */
export function seasonH() {
  const S = ui.S,
    C = now(S),
    R = S.rep,
    prev = CAL[S.ci - 2],
    moved = R ? NM.map((n, z) => [n, R.tr[z] - R.was[z]]).filter((a) => Math.abs(a[1]) > 3) : [];
  const head = C.wet ? "Rain" : "The rain has stopped";
  let line;
  if (S.ci === 1 && S.open) {
    line = `It will not rain for ${C.n} days. The Lowlands have ${Math.floor(days(S, 2, "w"))} days of water in their barrels, as long as nobody waters a field. The Highlands have a lake.`;
    // last year's terms never said anything about water
    if (S.sit) Object.assign(S.sit.terms, { hl_w: 0, lh_f: 1 });
  } else if (S.ci === 2 && S.open)
    line = "Everyone below remembers how the dry went. So do the Highlands, differently.";
  else if (C.wet)
    line =
      R && R.muck[1] > 0.35
        ? "A whole dry season of filth goes down the river in one morning."
        : `Year ${C.y}. The river is up by evening.`;
  else
    line = `${S.R | 0} behind the wall, and about ${C.n} days${prev && C.n > prev.n ? `. That is ${cnt(C.n - prev.n)} more than last year` : ""}.`;
  const died =
    R &&
    [
      R.dead ? `${cap(cnt(R.dead))} died.` : "",
      R.born ? `${cap(cnt(R.born))} born.` : "",
      R.came ? `${cap(cnt(R.came))} came up the road.` : "",
    ]
      .filter(Boolean)
      .join(" ");
  full(
    `<h1>${head}</h1><p>${line}</p>${died ? `<p class="dim">${died}</p>` : ""}${
      S.ci > 2
        ? moved
            .map(
              ([n, d]) =>
                `<div class="rl"><span>${n}</span><b style="color:${d > 0 ? "var(--good)" : "var(--bad)"}">trust you ${Math.abs(d) > 9 ? "far " : ""}${d > 0 ? "more" : "less"}</b></div>`,
            )
            .join("")
        : ""
    }${R && R.newc.length ? R.newc.map((k) => `<p>${CUST[k] || FL[k][3] + ", every year."}</p>`).join("") : ""}${S.away.some(Boolean) ? `<p style="color:var(--bad)">${S.away.map((v, z) => (v ? `${pop(S, z) ? cap(THE[z]) + " did not come to the table" : "Nobody is left in " + THE[z]}. ` : "")).join("")}</p>` : ""}<button class="go big" data-act="sit">${S.ci === 1 && S.open ? "Go between them" : "Go to the table"}</button>`,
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

const uncap = (t) => t.charAt(0).toLowerCase() + t.slice(1);

/* everything that was put to the three of them, and how it went */
function hardH() {
  const S = ui.S,
    l = S.hard0 || [];
  if (!l.length) return "";
  return `<h3>What you asked of them</h3>${l
    .map(
      (h) =>
        `<div class="set"><b>${h.act}</b><p>${h.forced ? `Year ${h.y}. ${cap(and(h.l.map((v, z) => (v <= 0 ? THE[z] : "")).filter(Boolean)))} never agreed to it.` : `Year ${h.y}.`}${h.k !== "work" && SK[h.k] ? ` It was ${SK[h.k].n}, and that was what stopped it.` : ""}</p></div>`,
    )
    .join(
      "",
    )}${(S.prom || []).length ? `<h3>What you promised</h3>${S.prom.map((p) => `<div class="rl"><span>${p.n}</span><b class="${p.bad ? "lo" : "hi"}">${p.bad ? "broken" : "kept"}</b></div>`).join("")}` : ""}`;
}

export function ending() {
  const S = ui.S,
    o = S.over,
    E = S.last0 && S.last0.end,
    D = {};
  for (const d of S.dead) D[d.k] = (D[d.k] || 0) + 1;
  if (o !== "stood")
    try {
      localStorage.removeItem(KEY);
    } catch (e) {}
  const aw = S.away.map((v, z) => (v ? THE[z] : 0)).filter(Boolean),
    [T0, text] = E
      ? [ENDS[E][0], ENDS[E][1](S)]
      : o === "table"
        ? [
            "It empties",
            `Year ${year(S)}. ${cap(and(aw))} did not come to the table. A canyon where only one level will sit down does not need someone to go between.`,
          ]
        : ["It empties", "The ones who were left took the road."],
    bl = S.said,
    hit = bl.filter((s) => SK[s.k].bel === s.b).length,
    cu = Object.keys(S.custom),
    on = E ? TERMS.filter((t) => S.last0.done.includes(t.k)) : [];
  full(
    `<h1>${T0}</h1><p>${text}</p>${
      E
        ? `${on.length ? `<p>${on.map((t) => `<b>${t.n}:</b> ${uncap(t.o[1])}.`).join(" ")}</p>` : ""}<p class="dim">${S.last0.in1.map((v, z) => `${cap(THE[z])} ${v ? "signed" : "did not sign"}.`).join(" ")}</p>`
        : ""
    }<p>${S.ppl.length} people live here. ${S.dead.length} died. ${[
      ["hunger", "of hunger"],
      ["thirst", "of thirst"],
      ["flood", "in floods"],
      ["mine", "in the mine"],
      ["sand", "beyond the gate"],
      ["birth", "before they were two"],
      ["age", "of old age"],
    ]
      .map(([k, t]) => (D[k] ? `${D[k]} ${t}. ` : ""))
      .join(
        "",
      )}${D.given ? `${D.given === 1 ? "One was" : `${D.given} were`} asked to. ` : ""}${S.turned ? `${S.turned} were turned away. ` : ""}${S.sentOff ? `${S.sentOff} were sent out. ` : ""}</p>${o === "stood" ? `<button class="go big" data-act="on" style="margin-bottom:8px">Keep going</button>` : ""}<h3>The full record</h3><div class="deal three" style="margin-bottom:10px"><button data-rec="people">Census</button><button data-rec="goods">Stores</button><button data-rec="sick">What went round</button></div>${S.sk
      .map((d) => {
        const k = SK[d.k],
          b = d.byz || [0, 0, 0],
          h = b.indexOf(Math.max(...b));
        return `<div class="was"><b>${k.n}</b><p>${d.had ? `${k.how} ${d.first.n} had it first, in ${THE[d.first.z]}, in year ${d.first.y}. ${d.had > 4 ? `It was worst in ${THE[h]}. ` : ""}${d.had} fell ill and ${d.took || "nobody"} died.` : "It never got anyone."}</p></div>`;
      })
      .join("")}${hardH()}${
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
        ? `<h3>What became custom</h3>${S.hist
            .filter((h, i) => h.k && S.custom[h.k] && !S.hist.some((q, j) => j < i && q.k === h.k))
            .map(
              (h) =>
                `<div class="set"><p>${h.k === "dump" ? "The river takes the Midlands' waste." : (CUST[h.k] || FL[h.k][3] + ".").split(". ")[0].replace(/\.?$/, ".")} <span class="dim">Since year ${h.y}.</span></p></div>`,
            )
            .join("")}`
        : ""
    }<button class="${o === "stood" ? "" : "go"} big" data-act="new" style="margin-top:12px">Another canyon</button>`,
    1,
  );
}

/* the whole record, one page of it at a time */
export function recordH(at, whole) {
  const l = [
    ["people", "Census"],
    ["goods", "Stores"],
    ["sick", "What went round"],
  ].filter(([k]) => whole || k !== "sick");
  ui.rec = at;
  ui.whole = whole;
  full(
    `<div class="tabs t${l.length}">${l.map(([k, n]) => `<button data-rec="${k}" aria-pressed="${k === at}">${n}</button>`).join("")}</div>${at === "people" ? censusH() : at === "goods" ? storesH() : reportH()}<button class="go big" data-act="unreport">Back</button>`,
    1,
  );
}
