// The bargaining table on screen.
import { AMT, FL, PAIR } from "../data/deals.js";
import { NM, THE } from "../data/levels.js";
import { inPlay, onTable } from "../data/opening.js";
import { portrait } from "../draw/looks.js";
import { now } from "../sim/calendar.js";
import { heldBack, step } from "../sim/stores.js";
import { carryOn, dry, legal, pairs, pk, rise, view } from "../sim/table.js";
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
      i: low ? "What do they do with it all, eat it?" : "That is too much iron.",
      t: "Who is meant to cut all that?",
      m: "We would have to mend all night.",
      f: "That is food off our own table.",
      k: low ? "Pour away good water, in case it rains?" : "An empty reservoir is a hard thing to look at.",
      r: low
        ? "All of them? In the hall? It has never flooded up here."
        : "That is a lot of sick people under one roof.",
      c: "And put it where? We live on top of each other.",
      h: "We have not got the beds for that.",
    },
    yes = {
      w: "We need more water than that.",
      i: "We want iron in it.",
      t: "We want timber in it.",
      m: "Our tools are falling apart.",
      f: "We cannot eat promises. More food.",
      k: "Leave room for the flood, or it comes to us.",
      r: "When the river comes up, open the hall.",
      c: "Stop putting it in the river.",
      h: "Take some of our families. We have no beds.",
    };
  return [v.give > v.get * 0.8 && w ? no[w] : b ? yes[b] : "Not like that.", v];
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
        `<div class="say ${v.ok ? "y" : "n"}"><header><img alt="" src="${portrait(p)}"><span>${NM[z]}<br><span class="dim" style="font-weight:500">${p.n}</span></span></header><p>“${q}”</p></div>`,
        v.ok,
      ];
    },
    [A, ao] = say(a),
    [B1, bo] = say(b),
    o = outlook(t);
  const has = [
      `${ui.S.st[0].i | 0} iron. Reservoir ${ui.S.R | 0} of ${ui.S.cap}`,
      `${ui.S.st[1].i | 0} iron, ${ui.S.st[1].t | 0} timber`,
      `${ui.S.st[2].f | 0} food, ${ui.S.st[2].t | 0} timber`,
    ],
    stk = (z) => ((z === 2 && b === 2 && a === 0) || z ? has[z] : has[0]);
  const row = (k) => {
    const [x, y, q, n, , mx] = FL[k],
      u = t[k] || 0,
      m = mx || 3,
      cu = ui.S.custom[k],
      kp = ui.S.kept[k] || 0,
      cov =
        NEED[q] && (q === "f" || q === "w" || q === "m")
          ? ["", "half of what they need", "all they need", "more than they need"][u]
          : q === "i" || q === "t"
            ? u
              ? `about ${(step(ui.S, k, u) * 10).toFixed(0)} every ten days`
              : ""
            : "";
    return `<div class="tm"><div><span>${n}</span><em>${cu ? "<span style='color:var(--good)'>custom</span>" : kp >= 1 ? `kept ${Math.floor(kp)} of 3 years` : cov}</em></div><div class="seg">${Array.from(
      {
        length: m + 1,
      },
      (_, i) =>
        `<button data-term="${k},${i}" aria-pressed="${u === i}">${m === 1 ? ["No", "Yes"][i] : cap(AMT[i])}</button>`,
    ).join(
      "",
    )}</div>${cu && !u ? `<em style="color:var(--bad)">This ends a custom.</em>` : cov && (cu || kp >= 1) ? `<em>${cov}</em>` : ""}</div>`;
  };
  const give = (z, o) => {
    const l = Object.keys(FL).filter(
      (k) => FL[k][0] === z && FL[k][1] === o && legal(ui.S, k) && inPlay(ui.S, k, FL[k][2]),
    );
    return l.length
      ? `<div class="gv"><h3>${cap(THE[z])} give<span>${stk(z)}</span></h3>${l.map(row).join("")}</div>`
      : "";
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
  return `${open.length > 1 ? `<div class="tabs t3" style="grid-template-columns:repeat(${open.length},1fr)">${tabs}</div>` : ""}<div class="two">${A}${B1}</div>${wat ? waterLine(o, t) : ""}${[
    a,
    b,
  ]
    .flatMap((z) =>
      ["w", "f"].map((g) => {
        const d = dry(ui.S, z, g, t);
        return d == null
          ? ""
          : `<p style="color:var(--bad);margin-bottom:5px;font-size:14.5px">${cap(THE[z])} ${d < 1 ? "have no" : "run out of"} ${NEED[g]}${d < 1 ? "" : ` in ${d} days`}${z ? "" : ""}.</p>`;
      }),
    )
    .join(
      "",
    )}${give(a, b)}${give(b, a)}<div class="stick"><div class="deal"><button data-act="leave">Leave it</button><button class="go" data-act="shake" style="background:var(--gold)" ${ao && bo ? "" : "disabled"}>${ao && bo ? "Shake on it" : `${!ao && !bo ? "Neither side" : "The " + NM[ao ? b : a]} will not`}</button></div><button class="slim" data-act="peek">Look at the canyon first</button></div>`;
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
