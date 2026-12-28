// The bargaining table on screen.
import { AMT, FL, PAIR } from "../data/deals.js";
import { NM, THE } from "../data/levels.js";
import { inPlay, onTable } from "../data/opening.js";
import { WAYS } from "../data/schemes.js";
import { portrait } from "../draw/looks.js";
import { ledger, suits, takes } from "../sim/advise.js";
import { now } from "../sim/calendar.js";
import { harmed } from "../sim/schemes.js";
import { heldBack, step } from "../sim/stores.js";
import { carryOn, legal, pairs, pk, rise, view } from "../sim/table.js";
import { cap } from "../sim/util.js";
import { full } from "./screens.js";
import { ui } from "./state.js";
import { NEED, outlook, speaker } from "./words.js";

function voice(z, o, t) {
  const v = view(ui.S, z, o, t),
    low = z === 0 && ui.S.aware < 45;
  if (v.ok)
    return [
      v.v > 1.1 ? "Done. Before you change your mind." : v.v > 0.45 ? "We can shake on that." : "All right. Just.",
      v,
    ];
  const seen = (k) => k && inPlay(ui.S, k, FL[k][2]),
    w = seen(v.worst) && FL[v.worst][2],
    b = seen(v.best) && FL[v.best][2];
  if (v.give > 0 && v.get === 0) return ["And what do we get?", v];
  const no = {
      w: low ? "They had water last week. How fast do they drink it?" : "That much, and we go thirsty with them.",
      o: low ? "What do they do with it all, eat it?" : "We dug that by hand. That is too much.",
      i: "There is no more iron than that. Come and count it.",
      t: "Who is meant to cut all that?",
      m: "We would be at it all night.",
      f: "That is food off our own table.",
      y: "It has to be dug, you know. It does not come up by itself.",
      k: low ? "Pour away good water, in case it rains?" : "An empty reservoir is a hard thing to look at.",
      r: low ? "All of them? In my kitchen? It has never flooded up here." : "That is a lot of coughing in one house.",
      c: "And put it where? We live on top of each other.",
      h: "We have not got the beds for that.",
    },
    yes = {
      w: "We need more water than that.",
      o: "There is nothing to work with. We need ore.",
      i: "We want iron to build with.",
      t: "We want timber in it.",
      y: "We want clay. A bucket or two.",
      m: "Our tools are falling apart.",
      f: "We cannot eat promises. More food.",
      k: "Leave room for the flood, or it comes to us.",
      r: "When the river comes up, open your doors.",
      c: "Stop putting it in the river.",
      h: "Take some of our families. We have no beds.",
    };
  return [v.give > v.get * 0.8 && w ? no[w] : b ? yes[b] : "Not like that.", v];
}

/* where they stand: the middle is where they would just about shake */
const meter = (v) => {
  const at = Math.round(50 + Math.max(-1, Math.min(1, (v.v + 0.05) / 2.4)) * 48),
    ok = v.ok;
  return `<div class="meter" role="img" aria-label="${ok ? "would shake" : "would not shake"}"><i style="${ok ? `left:50%;width:${Math.max(4, at - 50)}%;background:var(--good)` : `left:${Math.min(46, at)}%;width:${50 - Math.min(46, at)}%;background:var(--bad)`}"></i><u></u></div><div class="mk"><span>no</span><span>yes</span></div>`;
};

/* what each side has now, and what it will have when the season ends */
const LAB = { f: "Food", w: "Water", t: "Timber", y: "Clay", i: "Iron", o: "Ore", m: "Tools" };
const sums = (a, b, t) => {
  const S = ui.S,
    A = ledger(S, a, t, `${a}${b}`),
    B2 = Object.fromEntries(ledger(S, b, t, `${a}${b}`)),
    cell = (x) =>
      x.out != null
        ? `<td class="lo">${x.now | 0} → 0<small>gone in ${x.out < 1 ? "a day" : `${x.out} days`}</small></td>`
        : `<td class="${x.end > x.now * 1.05 ? "hi" : ""}">${x.now | 0} → ${Math.round(x.end)}</td>`;
  return `<table class="sum"><tr><th>By the end of the ${now(S).wet ? "rain" : "dry"}</th><th class="f${a}">${NM[a]}</th><th class="f${b}">${NM[b]}</th></tr>${A.filter(
    ([g, x]) => g !== "y" || x.now + B2.y.now > 1,
  )
    .map(([g, x]) => `<tr><th>${LAB[g]}</th>${cell(x)}${cell(B2[g])}</tr>`)
    .join("")}</table>`;
};

/* the ones who are not in the room */
const third = (a, b) => {
  const z = 3 - a - b;
  return `Nobody asked ${THE[z]}.`;
};

/* terms they would both take, tried once for each pair */
export function propose() {
  const [a, b] = ui.pairAt,
    t = suits(ui.S, a, b);
  if (t) Object.assign(ui.S.sit.terms, t);
  ui.tried = t ? 1 : 2;
}

const nextPair = () => pairs(ui.S).find(([a, b]) => !ui.S.sit.done[pk(a, b)]);

/* what the water on offer comes to. The first time round it says less */
const waterLine = (o, t) => {
  const S = ui.S,
    P = (h) => `<p style="margin-bottom:5px;font-size:14.5px">${h}</p>`;
  if (S.ci === 1 && S.open && !t.hl_w) return P("With this, no water comes down to the Lowlands.");
  if (!t.hl_w && !t.hm_w) return P(`With this, no water comes down at all. The dry lasts ${o.left} days.`);
  const keep = heldBack(S) | 0,
    more =
      S.ci === 1 && S.open
        ? ""
        : ` The Highlands will keep the last ${keep} for themselves${S.aware < 45 ? ". They do not think it is that bad down there" : ""}.`;
  return `${P(`With this, there is water to send for <b style="color:${o.ok ? "var(--good)" : "var(--bad)"}">${o.ok ? "all of the dry" : `${o.d} of the ${o.left} dry days`}</b>.${more}`)}<div class="res"><i style="width:${Math.min(100, (o.d / o.left) * 100)}%;background:${o.ok ? "var(--good)" : "var(--bad)"}"></i></div>`;
};

export function tableH() {
  const t = ui.S.sit.terms,
    C = now(ui.S);
  if (!ui.pairAt || ui.S.sit.done[pk(...ui.pairAt)] || ui.S.away[ui.pairAt[0]] || ui.S.away[ui.pairAt[1]])
    ui.pairAt = nextPair();
  if (!ui.pairAt) return "";
  const [a, b] = ui.pairAt,
    say = (z) => {
      const [q, v] = voice(z, z === a ? b : a, t),
        p = speaker(z);
      return [
        `<div class="say ${v.ok ? "y" : "n"}"><header><img alt="" src="${portrait(p)}"><span>${NM[z]}<br><span class="dim" style="font-weight:500">${p.n}</span></span></header>${meter(v)}<p>“${q}”</p></div>`,
        v.ok,
      ];
    },
    [A, ao] = say(a),
    [B1, bo] = say(b),
    o = outlook(t);
  const row = (k) => {
    const [x, y, q, n, , mx] = FL[k],
      u = t[k] || 0,
      m = mx || 3,
      cu = ui.S.custom[k],
      kp = ui.S.kept[k] || 0,
      cov =
        q === "w" && now(ui.S).wet
          ? [
              "",
              "a promise: half of what they need, when it is dry",
              "a promise: all they need, when it is dry",
              "a promise: more than they need, when it is dry",
            ][u]
          : NEED[q] && (q === "f" || q === "w" || q === "m")
            ? ["", "half of what they need", "all they need", "more than they need"][u]
            : "ityo".includes(q)
              ? u
                ? `about ${(step(ui.S, k, u) * 10).toFixed(0)} every ten days`
                : ""
              : "";
    return `<div class="tm"><div><span>${n}</span><em>${cu ? "<span style='color:var(--good)'>custom</span>" : kp >= 1 ? `kept ${Math.floor(kp)} of 3 years` : cov}</em></div><div class="seg">${Array.from(
      {
        length: m + 1,
      },
      (_, i) =>
        `<button data-term="${k},${i}" class="${u !== i && takes(ui.S, a, b, t, k, i) ? "ok" : ""}" aria-pressed="${u === i}">${m === 1 ? ["No", "Yes"][i] : cap(AMT[i])}</button>`,
    ).join(
      "",
    )}</div>${cu && !u ? `<em style="color:var(--bad)">This ends a custom.</em>` : cov && (cu || kp >= 1) ? `<em>${cov}</em>` : ""}</div>`;
  };
  const owed = [a, b].filter((z) => harmed(ui.S, z, z === a ? b : a, t)),
    sore = owed
      .map((z) => {
        const o = z === a ? b : a,
          w = Object.values(ui.S.sch.way).find((k) => WAYS[k].z === o && (WAYS[k].harms || []).includes(z));
        return `<p class="sore"><b class="f${z}">${NM[z]}</b> are living with this: ${WAYS[w].n.charAt(0).toLowerCase() + WAYS[w].n.slice(1)}. They want it stopped, or something to make up for it.</p>`;
      })
      .join("");
  const give = (z, o) => {
    const l = Object.keys(FL).filter(
      (k) => FL[k][0] === z && FL[k][1] === o && legal(ui.S, k) && inPlay(ui.S, k, FL[k][2]),
    );
    return l.length ? `<div class="gv"><h3 class="f${z}">${cap(THE[z])} give</h3>${l.map(row).join("")}</div>` : "";
  };
  const open = PAIR.filter(([x, y]) => onTable(ui.S, x, y));
  const tabs = open
      .map(([x, y]) => {
        const d = ui.S.sit.done[pk(x, y)],
          aw = ui.S.away[x] || ui.S.away[y];
        return `<button data-pair="${x},${y}" aria-pressed="${x === a && y === b}" ${d || aw ? "disabled" : ""}>${["High", "Mid", "Low"][x]}, ${["High", "Mid", "Low"][y]}${d === 1 ? " ✓" : d ? " ✗" : ""}</button>`;
      })
      .join(""),
    wat = !C.wet && a === 0;
  return `${open.length > 1 ? `<div class="tabs t3" style="grid-template-columns:repeat(${open.length},1fr)">${tabs}</div>` : ""}<div class="two">${A}${B1}</div>${wat ? waterLine(o, t) : ""}${sums(a, b, t)}${sore}<button data-act="propose" class="slim">Ask what they would both take</button>${ui.tried ? `<p class="dim tip">${ui.tried > 1 ? "There is nothing on this table they would both shake on today." : `Fair to these two. ${third(a, b)}`}</p>` : `<p class="dim tip">A green edge means they would both still shake on it.</p>`}${give(a, b)}${give(b, a)}<div class="stick"><div class="deal"><button data-act="leave">Leave it</button><button class="go" data-act="shake" style="background:var(--gold)" ${ao && bo ? "" : "disabled"}>${ao && bo ? "Shake on it" : `${!ao && !bo ? "Neither side" : "The " + NM[ao ? b : a]} will not`}</button></div><button class="slim" data-act="peek">Look at the canyon first</button></div>`;
}

export function openTable() {
  ui.sheet = null;
  ui.placing = null;
  ui.peek = 0;
  if (!ui.S.sit) {
    full("");
    return;
  }
  for (const [a, b] of pairs(ui.S))
    if (ui.S.sit && !ui.S.sit.done[pk(a, b)] && !onTable(ui.S, a, b)) carryOn(ui.S, a, b);
  if (!ui.S.sit || !nextPair()) {
    if (ui.S.sit) rise(ui.S);
    full("");
    return;
  }
  full(tableH(), 1);
}
