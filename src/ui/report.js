// The long version of what happened, for whoever wants the numbers.
import { NM } from "../data/levels.js";
import { SK } from "../data/sicknesses.js";
import { CAL } from "../sim/calendar.js";
import { report } from "../sim/epi.js";
import { ui } from "./state.js";

const KIND = {
  glass: "Water",
  quick: "Flies and food",
  rye: "Grain",
  kneel: "Flood ground",
  bell: "Breath",
  dregs: "Barrels",
  thorn: "Touch",
  gold: "Rats",
  third: "Gnats",
  lodger: "Breath, slow",
  ember: "Food, by carriers",
  moth: "Breath, from the road",
};

/* the daily chance of catching it, as the rules work it out */
const LAW = {
  glass: "Rains: 0.05 × river foulness, ×1.6 for the first 18 days, ×0.6 after. Dry: 0.006 × river foulness.",
  quick:
    "Rains: 0.012 × street filth + 0.003 × filth × cases on the level + 0.014 while the Lowlands are flooded. Dry: 0.004 × filth. Plus 0.005 × soiled fields for anyone eating from them. ×0.75 with smoked food.",
  rye: "0.0055 in the rains with no raised granary and more than 6 food in store. 0.0008 otherwise.",
  kneel: "Lowland adults in the rains, with pools standing: 0.0035 + 0.009 × share of farm work done on river mud.",
  bell: "0.024 × cases × (0.6 + crowding) ÷ √(8 + people on the level) in the rains, about a third of that in the dry. + 0.02 per case under the same roof.",
  dregs: "Dry only, Midlands and Lowlands: 0.016 × (1.15 − days of water ÷ 14).",
  thorn:
    "(0.02 per case at home + 0.004 per case on the level) × 1.2 in the dry or 0.35 in the rains. ×0.55 where they believe in washing, ×0.3 with a washhouse. + up to 0.0036 when barrels are low.",
  gold: "Dry only: 0.0065 × (1.3 − days of water ÷ 26) × (0.5 + street filth).",
  third:
    "Bites × gnats × (0.005 from the marsh + 0.11 × share of gnats infected). Gnats pick it up at 0.22 × bites on the sick, and 9% of them die a day. In the dry, + 0.0011 per cistern on the level, or per settling pond in the Lowlands. ×0.45 under nets.",
  lodger:
    "0.0007 × (0.4 + crowding), ×1.4 in the dry, ×3 when hungry or thirsty, ×2.4 if already weak. + 0.006 per case at home.",
  ember:
    "0.0022 per carrier + 0.0016 per case on the level + 0.0016 × soiled fields + 0.002 with under 12 days of water. ×0.7 where they believe in washing.",
  moth: "0.05 per case at home + 0.012 per case on the level + 0.003 per case elsewhere. Only after someone brings it in.",
};

const HOW = {
  river: "The river",
  marsh: "Gnats, from the marsh",
  tank: "Gnats, from a cistern or pond",
  gnat: "Gnats, from a sick person",
  food: "Food or filth",
  ground: "Their surroundings",
  home: "Someone under the same roof",
  level: "Someone on their level",
  between: "Someone on another level",
  carrier: "Someone who felt well",
  road: "Arrived with it",
  visit: "Brought back from a visit",
};

const f1 = (v) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)),
  pc = (v) => `${(v * 100).toFixed(v < 0.1 && v > 0 ? 1 : 0)}%`,
  tone = ["var(--f0)", "var(--f1)", "var(--f2)"],
  when = (d) => {
    const i = Math.max(
      0,
      CAL.findIndex((c) => d < c.s + c.n),
    );
    return `year ${CAL[i].y}, day ${Math.floor(d - CAL[i].s) + 1} of the ${CAL[i].wet ? "rains" : "dry"}`;
  };

const BIN = 10,
  SPAN = 330;

/* rains shaded, a tick for each year */
const shaded = (h, a, b) => {
  const X = (d) => ((d - a) / Math.max(1, b - a)) * SPAN;
  return CAL.filter((c) => c.s < b && c.s + c.n > a)
    .map((c) =>
      c.wet
        ? `<rect x="${X(Math.max(a, c.s)).toFixed(1)}" y="0" width="${(X(Math.min(b, c.s + c.n)) - X(Math.max(a, c.s))).toFixed(1)}" height="${h}" fill="#5fb0c4" opacity=".13"/>`
        : "",
    )
    .join("");
};
const years = (a, b) =>
  `<div class="yrs">${CAL.filter((c) => c.wet && c.s >= a - 1 && c.s < b && (b - a < 760 || c.y % 2))
    .map((c) => `<span style="left:${((c.s - a) / Math.max(1, b - a)) * 100}%">${c.y}</span>`)
    .join("")}</div>`;

/* new cases every ten days. One row a level, all three to the same scale */
function curve(r, a, b) {
  const n = Math.max(1, Math.ceil((b - a) / BIN)),
    m = [0, 1, 2].map(() => new Array(n).fill(0)),
    dd = [0, 1, 2].map(() => new Array(n).fill(0));
  for (const c of r.seen) {
    m[c.z][Math.min(n - 1, Math.floor((c.on - a) / BIN))]++;
    if (c.died === 1) dd[c.z][Math.min(n - 1, Math.floor((c.end - a) / BIN))]++;
  }
  const top = Math.max(1, ...m.flat()),
    w = SPAN / n,
    H1 = 26;
  return `<div class="epi" data-n="${n}">${[0, 1, 2]
    .map(
      (z) =>
        `<div class="er"><span>${NM[z]}</span><svg viewBox="0 0 ${SPAN} ${H1}" preserveAspectRatio="none">${shaded(H1, a, b)}${m[
          z
        ]
          .map((v, i) =>
            v
              ? `<rect x="${(i * w).toFixed(2)}" y="${(H1 - (v / top) * (H1 - 3)).toFixed(1)}" width="${Math.max(1.2, w - 0.8).toFixed(2)}" height="${((v / top) * (H1 - 3)).toFixed(1)}" fill="${tone[z]}"/>`
              : "",
          )
          .join("")}${dd[z]
          .map((v, i) =>
            v
              ? `<rect x="${(i * w).toFixed(2)}" y="0" width="${Math.max(1.6, w - 0.8).toFixed(2)}" height="3" fill="#f4ecd8"/>`
              : "",
          )
          .join("")}<line x1="0" x2="${SPAN}" y1="${H1}" y2="${H1}" stroke="#6b6577"/></svg></div>`,
    )
    .join(
      "",
    )}${years(a, b)}<p class="tip" data-tip="${m.map((l) => l.join(".")).join("|")}" data-dead="${dd.map((l) => l.join(".")).join("|")}" data-from="${a}">Tallest bar: ${top} in ten days. Tap the chart to read one.</p></div>`;
}

/* one line, one thing, 0 to its own top */
function trace(l, a, b, name, note) {
  const top = Math.max(0.01, ...l),
    st = Math.max(1, Math.floor(l.length / 220)),
    pts = l
      .map((v, i) => [(i / Math.max(1, l.length - 1)) * SPAN, 34 - (v / top) * 31])
      .filter((_, i) => i % st === 0)
      .map((p) => p.map((v) => v.toFixed(1)).join(","))
      .join(" ");
  return `<div class="tr"><div class="rl"><b>${name}</b><span class="dim">${note}</span></div><svg viewBox="0 0 ${SPAN} 35" preserveAspectRatio="none">${shaded(35, a, b)}<polyline points="${pts}" fill="none" stroke="#5fc0b4" stroke-width="2" vector-effect="non-scaling-stroke"/></svg></div>`;
}

const facts = (l) =>
  `<table class="vals">${l
    .filter(Boolean)
    .map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`)
    .join("")}</table>`;

function one(r, a, b) {
  if (!r.seen.length)
    return `<section class="sk"><h2>${r.n}</h2><p class="dim">${KIND[r.k]}. Active from year ${r.wake}. Nobody caught it.</p>${facts(
      [
        ["Catchability, drawn", `${r.drawn.toFixed(2)} × usual`],
        ["Untreated fatality, drawn", pc(r.base)],
      ],
    )}<details><summary>How the risk is worked out</summary><p>${LAW[r.k]}</p></details></section>`;
  const tot = r.seen.length,
    hs = Object.entries(r.how).sort((p, q) => q[1] - p[1]),
    spread = /bell|thorn|moth|ember|lodger|quick|third/.test(r.k);
  return `<section class="sk"><h2>${r.n}</h2><p class="dim">${KIND[r.k]}. First case: ${r.first.n}, ${NM[r.first.z]}, ${when(r.first.on)}.</p>${curve(r, a, b)}${facts(
    [
      ["Cases", `${tot} in ${r.people} people`],
      ["Deaths", `${r.dead}`],
      ["Fatality, seen", r.shut ? `${pc(r.cfr)} of ${r.shut} finished cases` : "none finished"],
      ["Fatality untreated, drawn", pc(r.base)],
      ["Catchability, drawn", `${r.drawn.toFixed(2)} × usual`],
      ["Active from", `year ${r.wake}`],
      ["Incubation", "2 to 4 days"],
      ["Infectious", `${SK[r.k].days} days`],
      ["Immunity", SK[r.k].once || SK[r.k].carry ? "for life" : "100 to 200 days"],
      ["Peak prevalence", `${pc(r.top)} (${r.topN} ill), ${when(r.topDay)}`],
      ["Person-days ill", `${r.sickDays}`],
      r.carry ? ["Carriers at the end", `${r.carry}`] : null,
      ["Immune at the end", pc(r.immune)],
    ],
  )}<h3>Incidence, per 1,000 person-days</h3>${facts(r.rate.map((v, z) => [NM[z], `${f1(v)} <span class="dim">(${r.by[z]})</span>`]))}${
    spread
      ? `<h3>Person to person</h3>${facts([
          ["New cases per case, mean", `${r.R.toFixed(2)}`],
          [
            "Dispersion, k",
            r.disp == null ? '<span class="dim">no overdispersion, or too few cases</span>' : r.disp.toFixed(2),
          ],
          ["Cases with a known source", `${r.linked} of ${tot}`],
          r.linked ? ["Onset to onset, mean", `${r.gap.toFixed(1)} days`] : null,
          ["Longest chain", `${r.chain} ${r.chain === 1 ? "case" : "cases"}`],
          r.most
            ? ["Gave it to the most", `${r.most.n}, ${NM[r.most.z]}, ${when(r.most.on).split(",")[0]}: ${r.most.v}`]
            : null,
        ])}`
      : ""
  }<h3>Where they got it</h3>${hs
    .map(
      ([k, v]) =>
        `<div class="hb"><span>${HOW[k]}</span><i><u style="width:${((v / tot) * 100).toFixed(1)}%"></u></i><b>${v}</b></div>`,
    )
    .join("")}<h3>By age</h3>${facts(
    ["Under 12", "12 to 54", "55 and over"].map((n, i) => [
      n,
      r.ages[i][0] ? `${r.ages[i][0]} ill, ${r.ages[i][1]} died` : "none",
    ]),
  )}<details><summary>How the risk is worked out</summary><p>${LAW[r.k]}</p><p class="dim">All of it × ${r.pow.toFixed(2)} for this canyon, × a yearly climb from 0.3 to 1.7, × 1.3 for anyone already weak, × 0.8 in the Highlands. Homes on a busy track run up to 1.9 × for whatever travels by breath, touch or flies.</p></details></section>`;
}

export function reportH() {
  const S = ui.S,
    E = S.epi;
  if (!E || !E.pop.length)
    return `<h1>What went round</h1><p>There are no notes for this canyon.</p><button class="go big" data-act="unreport">Back</button>`;
  const a = E.from,
    b = Math.max(a + 1, S.day | 0),
    R = S.sk.map((d) => report(S, d)).sort((p, q) => q.seen.length - p.seen.length),
    cases = R.reduce((n, r) => n + r.seen.length, 0),
    dead = R.reduce((n, r) => n + r.dead, 0),
    pt = E.pop.reduce((n, l) => n + l[0] + l[1] + l[2], 0),
    any = E.pop.map((l, t) => R.reduce((n, r) => n + r.ill[t], 0) / Math.max(1, l[0] + l[1] + l[2])),
    top = Math.max(...any),
    e = (i) => E.env.map((l) => l[i] / 100),
    hi1 = (l) => `highest in ${when(l.indexOf(Math.max(...l)) + a)}`;
  return `<h1>What went round</h1><p class="dim">Seed ${S.seed ?? "not kept"}. ${CAL.find((c) => S.day - 1 < c.s + c.n).y} years, ${b - a} days${a > 1 ? `, notes kept from day ${a}` : ""}. Every infection was logged with its true source, so nothing here is estimated from what people saw.</p><div class="facts four"><div><b>${cases}</b>cases</div><div><b>${dead}</b>deaths</div><div><b>${pc(cases ? dead / cases : 0)}</b>of cases died</div><div><b>${pc(top)}</b>ill at the worst</div></div>${facts(
    [
      ["Worst day, everything together", when(any.indexOf(top) + a)],
      ["Incidence, everything", `${f1((cases / pt) * 1000)} per 1,000 person-days`],
      ["Time at risk", `${pt.toLocaleString("en-US")} person-days`],
      ["Share of all deaths", S.dead.length ? pc(dead / S.dead.length) : "none died"],
    ],
  )}<p class="key"><i style="background:#5fb0c4;opacity:.35"></i>rains <i style="background:#f4ecd8"></i>a death</p>${R.map((r) => one(r, a, b)).join("")}<section class="sk"><h2>What they were living in</h2>${trace(
    e(0),
    a,
    b,
    "River foulness, Lowlands",
    hi1(e(0)),
  )}${trace(e(1), a, b, "Gnats", hi1(e(1)))}${S.sk.some((d) => d.k === "third") ? trace(e(2), a, b, "Share of gnats infected", `peak ${pc(Math.max(...e(2)))}`) : ""}${trace(e(3), a, b, "Soiled fields", hi1(e(3)))}${years(a, b)}</section><h3>Take the data</h3><div class="deal"><button data-act="copylines">Copy line list</button><button data-act="copydays">Copy daily table</button></div><p class="dim" id="copied">Both are CSV. The line list has one row per infection, with its route and the case it came from.</p><button class="go big" data-act="unreport">Back</button>`;
}

/* tapping a chart reads out the ten days under your finger */
export function readChart(ev) {
  const c = ev.target.closest(".epi svg");
  if (!c) return;
  const o = c.closest(".epi"),
    t = o.querySelector(".tip"),
    q = c.getBoundingClientRect(),
    n = +o.dataset.n,
    i = Math.max(0, Math.min(n - 1, Math.floor(((ev.clientX - q.left) / q.width) * n))),
    get = (s) => s.split("|").map((l) => +l.split(".")[i]),
    m = get(t.dataset.tip),
    d = get(t.dataset.dead).reduce((x, y) => x + y, 0),
    w = when(+t.dataset.from + i * BIN);
  t.textContent = `From ${w}: ${m.map((v, z) => `${NM[z]} ${v}`).join(", ")}. ${d ? `${d} died.` : ""}`;
  for (const s of o.querySelectorAll("svg")) {
    let l = s.querySelector(".cur");
    if (!l) s.append((l = document.createElementNS("http://www.w3.org/2000/svg", "rect")));
    l.setAttribute("class", "cur");
    for (const [k, v] of Object.entries({ x: (i * SPAN) / n, y: 0, width: Math.max(1.5, SPAN / n), height: 26 }))
      l.setAttribute(k, v);
  }
}

export function copyOut(text) {
  const say = (s) => {
    const e = document.getElementById("copied");
    if (e) e.textContent = s;
  };
  const old = () => {
    const a = document.createElement("textarea");
    a.value = text;
    a.style.cssText = "position:fixed;top:0;opacity:0";
    document.body.append(a);
    a.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {}
    a.remove();
    say(ok ? "Copied. Paste it into a file ending in .csv." : "This browser would not let the game copy.");
  };
  if (navigator.clipboard)
    navigator.clipboard.writeText(text).then(() => say("Copied. Paste it into a file ending in .csv."), old);
  else old();
}
