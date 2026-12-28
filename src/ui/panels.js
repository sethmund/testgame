// Every panel that slides up.
import { asks } from "../data/asks.js";
import { B } from "../data/buildings.js";
import { AMT, CUST, FL, PAIR } from "../data/deals.js";
import { brief, factsOf } from "../data/facts.js";
import { REQ } from "../data/forks.js";
import { GOALS } from "../data/goals.js";
import { NM, THE } from "../data/levels.js";
import { isOpen, knows, many } from "../data/opening.js";
import { BEL, SK } from "../data/sicknesses.js";
import { TROUBLES, WAYS } from "../data/troubles.js";
import { artOf, portrait, url } from "../draw/looks.js";
import { cant, drowns } from "../sim/building.js";
import { now, wet } from "../sim/calendar.js";
import { DO, can } from "../sim/choices.js";
import { runs, silt } from "../sim/land.js";
import { grown, pop, ppl } from "../sim/people.js";
import { pull } from "../sim/road.js";
import { beds, heldBack, live, sleeps, spare } from "../sim/stores.js";
import { legal, pk } from "../sim/table.js";
import { cantDo, openT, readyBy } from "../sim/troubles.js";
import { belief } from "../sim/trust.js";
import { and, cap } from "../sim/util.js";
import { driven } from "../sim/work.js";
import { goalDays } from "./hud.js";
import { ui } from "./state.js";
import { bookH, chainH, factL, today } from "./watch.js";
import { D2, awSay, cnt, price, rg, tags, tcol, tword } from "./words.js";

/* what pulling it down would mean, once they have tapped it the first time */
const RIP = {
  gate: "There would be nobody to turn anyone away, or to look at them first.",
  graves: "People are in there. Nobody would forgive it quickly.",
  engine: "It will not go back together.",
  pump: "The Lowlands would be asking for water again.",
  lord: "The riders will not leave empty-handed.",
  wheel: "Whatever it turns will stop.",
};
const ripB = (b, l) => {
  const sure = ui.rip === b.id,
    back = b.work > 0 ? B[b.k].t || 0 : Math.floor((B[b.k].t || 0) / 2),
    n = l.length,
    free = beds(ui.S, b.z) - sleeps(ui.S, b) >= pop(ui.S, b.z),
    why = [
      n
        ? `${cap(cnt(n))} ${n > 1 ? "people live" : "person lives"} here. ${free ? "There are beds for them." : "There are not enough beds for them."}`
        : "",
      RIP[b.k] || "",
      back ? `You get ${back} timber back.` : "",
    ].filter(Boolean);
  return `${sure ? `<p style="margin-top:10px">${why.join(" ")}</p>` : ""}<button data-raze="${b.id}" style="width:100%;margin-top:9px${sure ? ";color:var(--bad)" : ""}">${sure ? "Tap again to pull it down" : "Pull it down"}</button>`;
};

/* the wall itself */
export const damH = () => {
  const S = ui.S,
    low = S.cap < 120,
    sure = ui.rip === "dam";
  return `<h2>The dam</h2><p>It holds ${S.cap}, and there is ${S.R | 0} behind it.${low ? " It is as low as they can make it without letting go of the river." : ""}</p>${low ? "" : `${sure ? `<p>It would hold 60 less, and ${S.R > S.cap - 60 ? "some of the water would go with it" : "nothing would be lost"}. You get ${B.dam.t / 2} timber back.</p>` : ""}<button data-raze="dam" style="width:100%${sure ? ";color:var(--bad)" : ""}">${sure ? "Tap again to take a course off" : "Take a course off"}</button>`}`;
};

/* first what people are asking for, then everything else, small */
export function buildH() {
  const S = ui.S,
    z = ui.tab,
    s = S.st[z],
    can = Object.keys(B).filter(
      (k) =>
        (!B[k].no || (k === "gate" && z === 2 && S.day > 5 && !S.b.some((b) => b.k === "gate"))) &&
        knows(S, k) &&
        (B[k].z == null || B[k].z === z),
    ),
    want = asks(S, z).filter((a) => can.includes(a.k)),
    rest = can.filter((k) => !want.some((a) => a.k === k)).sort((a, b) => (B[a].z == null) - (B[b].z == null)),
    pic = (k) => `<img alt="" src="${url(artOf({ k, id: 1, z }))}">`,
    card = ({ k, why }) => {
      const no = cant(S, k, z);
      return `<button data-put="${k}" class="want ${no ? "no" : ""}">${pic(k)}<span><b>${B[k].n}</b><span>${why}</span>${k === "dam" ? sinks() : ""}<em>${brief(S, k, z)}</em><small>${/first|walls/.test(no) ? no : price(k)}${no && !/first|walls/.test(no) ? ". Tap to see what is missing" : ""}</small></span></button>`;
    },
    open = ui.more || !want.length;
  return `<div class="tabs t3" ${isOpen(S, "levels") ? "" : "hidden"}>${NM.map((n, q) => `<button data-tab="${q}" aria-pressed="${z === q}">${n}</button>`).join("")}</div><p class="yard">They have <b>${s.t | 0}</b> timber and <b>${s.i | 0}</b> good iron${wood(S, z)}</p>${want.length ? `<div class="picks">${want.map(card).join("")}</div>` : ""}${
    !rest.length
      ? ""
      : open
        ? `<div class="opts" style="margin-top:9px">${rest
            .map((k) => {
              const no = cant(S, k, z);
              return `<button data-put="${k}" ${no ? 'class="no"' : ""}>${pic(k)}<b>${B[k].n}</b><em>${brief(S, k, z)}</em><small>${price(k)}</small></button>`;
            })
            .join("")}</div>`
        : `<button data-act="more" class="slim">Something else</button>`
  }`;
}

/* where the next timber is coming from, and how fast */
const wood = (S, z) => {
  if (!isOpen(S, "levels")) return "";
  const k = ["lh_t", "", "lm_t"][z],
    n = Math.round((z === 2 ? (S.rate ? S.rate.cut : 0) : S.moved[k] || 0) * 10);
  return z === 2
    ? `. They cut about ${n} timber every ten days, for all three levels.`
    : n
      ? `. About ${n} timber comes up from the Lowlands every ten days.`
      : ". No timber is coming up from the Lowlands.";
};

/* what goes under if the dam goes up again */
const sinks = () => {
  const l = drowns(ui.S).map((b) => B[b.k].n.toLowerCase());
  return l.length ? ` <b style="display:inline;color:var(--bad)">It would put this under water: ${and(l)}.</b>` : "";
};

export function workH() {
  const ill = ui.S.ppl.filter((p) => p.ill && p.ill.up).length,
    row = (k, n, d, l = ["none", "some", "many"]) =>
      `<div class="job"><div>${n}<small>${d}</small></div>${l.map((t, i) => `<button data-job="${k},${i}" aria-pressed="${ui.S.jobs[k] === i}">${t}</button>`).join("")}</div>`,
    tl = (v) => (v > 0.8 ? "sharp" : v > 0.5 ? "wearing out" : "mostly handles");
  // at first there is only the one job anybody is talking about
  if (!isOpen(ui.S, "levels"))
    return `<h2>Whose job is it?</h2>${row("night", "Emptying the pits", ["nobody has to", "whoever came last", "Highlands too"][ui.S.jobs.night], ["no one", "new\u00adcomers", "all, in turn"])}${row("clean", "Clearing the streets", "every level")}`;
  return `<h2>Who does what</h2>${row("care", "With the sick", ill ? `${ill} ill now` : "nobody ill")}${row("clean", "Clearing the streets", "every level")}${row("night", "Emptying the pits", ["nobody has to", "whoever came last", "Highlands too"][ui.S.jobs.night], ["no one", "new\u00adcomers", "all, in turn"])}${row("wood", "Lowland hands", "in the woods, not the fields", ["few", "some", "most"])}<h3>Just do it</h3><div class="picks">${Object.entries(
    DO,
  )
    .map(
      ([k, d]) =>
        `<button data-do="${k}" ${d.can(ui.S) ? "" : "disabled"}><b>${d.n}</b><span class="dim">${d.d}</span></button>`,
    )
    .join(
      "",
    )}${isOpen(ui.S, "road") ? `<button data-act="road"><b>The gate</b><span class="dim">Who is coming, and who you could send.</span></button>` : ""}<button data-act="walk" ${ui.S.walked === ui.S.ci || ui.S.away[0] ? "disabled" : ""}><b>Bring a Highlander down to look</b><span class="dim">${ui.S.walked === ui.S.ci ? "One a season. They have been." : "The worse it is below, the more it changes minds up top. They might take something home."}</span></button></div>`;
}

export function dealsH() {
  const l = Object.keys(ui.S.terms).filter((k) => legal(ui.S, k)),
    away = ui.S.away.map((v, z) => (v ? z : -1)).filter((z) => z >= 0),
    cu = Object.keys(ui.S.custom);
  return `<h2>What was agreed</h2>${away.map((z) => (!pop(ui.S, z) ? `<div class="fore"><b style="color:var(--bad)">Nobody is left in ${THE[z]}.</b><p style="margin:3px 0 0">Newcomers could settle there. Until somebody does, one more empty chair and the table is finished.</p></div>` : `<div class="fore"><b style="color:var(--bad)">${cap(THE[z])} are not talking.</b><p style="margin:3px 0 7px">Customs still hold. Nothing else does. If two levels leave the table, so do you.</p><button data-plead="${z}" style="width:100%" ${ui.S.pled === ui.S.ci ? "disabled" : ""}>Go and sit on their floor</button><p class="dim" style="margin:6px 0 0;font-size:14px">They come back. The other two trust you less for it.</p></div>`)).join("")}${PAIR.map(
    ([a, b]) => {
      const m = l.filter((k) => FL[k].slice(0, 2).sort().join("") === pk(a, b));
      return `<div class="set"><b>${NM[a]} and ${NM[b]}</b>${
        m.length
          ? m
              .map(
                (k) =>
                  `<div class="rl" style="border:0;padding:2px 0"><span>${FL[k][3]} to ${THE[FL[k][1]]}</span><b style="color:${ui.S.fail[k] ? "var(--bad)" : ui.S.custom[k] ? "var(--good)" : "var(--dim)"}">${ui.S.fail[k] ? "not arriving" : ui.S.custom[k] ? "custom" : FL[k][5] ? "agreed" : AMT[ui.S.terms[k]]}</b></div>`,
              )
              .join("")
              .replace(
                /(Keep the reservoir low for the flood|Open the high hall when it floods|Keep their waste out of the river|Take in families they have no beds for) to the \w+/g,
                "$1",
              )
          : `<p class="dim">Nothing agreed.</p>`
      }<p class="dim">${cap(THE[a])} ${rg(ui.S.reg[a][b])} ${THE[b]}. ${cap(THE[b])} ${rg(ui.S.reg[b][a])} them.</p></div>`;
    },
  ).join(
    "",
  )}<button data-act="rush" style="width:100%;margin:4px 0">Ask a neighbor for help now</button><button data-act="recall" style="width:100%;margin:4px 0" ${ui.S.recalled === ui.S.ci ? "disabled" : ""}>${ui.S.recalled === ui.S.ci ? "You already called them back this season" : "Call them back to the table"}</button><p class="dim" style="font-size:14px">Once a season. It costs you a little trust, unless somebody is about to run out of food or water.</p><h3>What the Highlands believe</h3><p>${awSay()}</p><div class="res"><i style="width:${Math.round(ui.S.aware)}%;background:var(--f0)"></i></div><p class="dim">The less they know, the less they give, and the sooner they shut the sluice. Right now they would shut it with ${heldBack(ui.S) | 0} still behind it. It fades every season. Marriages, shared tables, visits and floods bring it back.</p>${cu.length ? `<h3>Customs</h3><p class="dim">Kept three years. They hold even when a level walks out.</p>${cu.map((k) => `<p>${k === "dump" ? "The river takes the Midlands' waste." : (CUST[k] || FL[k][3] + ", every year.").split(". ")[0].replace(/\.?$/, ".")}</p>`).join("")}` : `<p class="dim">Any deal kept for three years becomes custom, and holds even when they are not speaking.</p>`}<p class="dim">They sit down again when the ${wet(ui.S) ? "rain stops" : "rain comes"}, in ${Math.ceil(now(ui.S).left)} days.</p>`;
}

export function forkH() {
  const R = ui.S.req;
  if (!R) return `<p>They have gone.</p>`;
  const q = REQ[R.k],
    p = ui.S.ppl.find((p) => p.id === R.id);
  return `<h1 style="font-size:25px">${q.big}</h1>${p ? `<div class="asker"><img alt="" src="${portrait(p)}"><div><b class="f${p.z}">${p.n}</b>, ${NM[p.z]}<p>“${q.q}”</p></div></div>` : `<p>${q.q}</p>`}<div class="picks">${q.o
    .map((o, i) => {
      const ok = can(ui.S, o);
      return `<button data-ans="${i}" ${ok ? "" : "disabled"}><b>${o[0]}</b><span class="dim">${ok ? o[1] : "They do not have enough for that."}</span>${tags(o[2].t)}</button>`;
    })
    .join(
      "",
    )}</div><p class="dim" style="margin:9px 0 0;font-size:14px">This comes once. You can close it and think for ${Math.max(1, Math.ceil(R.t + 45 - ui.S.day))} days.</p>`;
}

export function roadH() {
  const p = pull(ui.S),
    need = 60 + ui.S.ppl.length * 3.4,
    d = p.rate > 0 ? Math.ceil((100 - ui.S.draw) / ((p.rate * 100) / need)) : 0,
    pt = ui.S.party,
    ok = !pt && ui.S.st[2].f >= 8;
  return `<h2>The way in</h2><p>${ui.S.waiting ? "There are people at the gate now." : p.rate <= 0 ? (ui.S.day < 40 ? "Nobody out there knows about this place yet." : "Nobody is coming. What puts them off outweighs what brings them.") : `Somebody should reach the gate in about <b>${d} days</b>.`}</p><div class="tb" style="height:9px;margin:0 0 10px"><i style="width:${Math.round(ui.S.draw)}%;background:var(--gold)"></i></div><h3>What they hear about you</h3>${p.why
    .filter((a) => a[0])
    .map(
      ([t, v]) =>
        `<div class="rl"><span>${t}</span><b style="color:${v > 0 ? "var(--good)" : "var(--bad)"}">${v >= 1 ? "brings many" : v > 0 ? "brings some" : v < -0.6 ? "keeps many away" : "keeps some away"}</b></div>`,
    )
    .join(
      "",
    )}${!ui.S.b.some((b) => b.k === "fire") ? `<p class="dim" style="margin-top:8px">A signal fire in the Lowlands would be seen for thirty miles.</p>` : ""}<h3>Send three over the rim</h3><p class="dim">${pt ? `${and(ui.S.ppl.filter((q) => pt.ids.includes(q.id)).map((q) => q.n))} went looking for ${pt.k === "scrap" ? "iron" : "people"}. Back in about ${Math.max(1, Math.ceil(pt.t - ui.S.day))} days.` : "Eighteen days away, 6 food from the Lowlands. About one trip in nine, somebody does not come back."}</p>${pt ? "" : `<div class="deal"><button data-party="people" ${ok ? "" : "disabled"}>To find people</button><button data-party="scrap" ${ok ? "" : "disabled"}>To find iron</button></div>`}`;
}

export const ticks = (Q) =>
  Q.g(ui.S)
    .map(
      ([t, ok, d]) =>
        `<div class="tick ${ok ? "ok" : ""}"><i>${ok ? "✓" : ""}</i><div><b>${t}</b><small>${d}</small></div></div>`,
    )
    .join("");

export function goalH() {
  const Q = GOALS[ui.S.ch];
  return Q
    ? `<h2>${Q.n}</h2><p>${Q.why}</p>${ticks(Q)}<p class="dim" style="margin-top:9px">${goalDays(Q)} days. Do it and every level thinks better of you, and the crew works faster. Miss it and they all think worse.</p>`
    : "";
}

const facesOf = (l) =>
  `<div class="faces">${l.map((p) => `<button data-who="${p.id}" class="${p.ill && p.ill.up ? "ill" : ""}" aria-label="${p.n}"><img alt="" src="${portrait(p, p.ill && p.ill.up)}"></button>`).join("")}</div>`;

export function levelH(z) {
  const l = ppl(ui.S, z),
    ill = l.filter((p) => p.ill && p.ill.up).length,
    s = ui.S.st[z],
    bd = beds(ui.S, z),
    m = ui.S.muck[z],
    q = belief(ui.S, z),
    oth = [0, 1, 2].filter((x) => x !== z);
  return `<h2>${cap(THE[z])}</h2><p>They ${tword(ui.S.tr[z])}. ${z === 0 ? awSay() : ""}</p><div class="facts"><div><b>${l.length}</b>people, ${bd} beds</div><div><b style="color:${D2(z, "f") < 10 ? "var(--bad)" : "inherit"}">${D2(z, "f")}</b>days of food</div><div><b style="color:${D2(z, "w") < 8 ? "var(--bad)" : "inherit"}">${D2(z, "w")}</b>days of water</div><div><b>${s.t | 0}</b>timber</div><div><b>${s.i | 0}</b>iron</div><div><b style="color:${ui.S.tool[z] < 0.8 ? "var(--bad)" : "inherit"}">${s.m | 0}</b>tools</div>${z ? "" : `<div><b>${s.o | 0}</b>ore</div>`}<div><b>${ill}</b>in bed</div></div>${ui.S.tool[z] < 0.75 ? `<p>Their tools are ${ui.S.tool[z] > 0.5 ? "wearing out" : "mostly handles"}.</p>` : ""}${ui.S.hz[z] > 0.15 ? `<p style="color:var(--bad)">They are going hungry.</p>` : ""}${ui.S.th[z] > 0.15 ? `<p style="color:var(--bad)">There is nothing to drink.</p>` : ""}<p>${m > 0.6 ? "You can smell it from the bridge." : m > 0.35 ? "Muck in the street, and flies on it." : m > 0.15 ? "A bit of a mess outside." : "Clean enough."}${z === 2 ? (ui.S.foul[2] > 0.5 ? " The river is foul." : ui.S.foul[2] > 0.22 ? " The river is cloudy." : " The river runs clear.") : ""}${z === 2 && ui.S.pools > 0.3 ? " The flood left pools standing, and gnats on them." : ""}</p><p><b>Mostly ${BEL[q][2]}.</b> ${BEL[q][1]}</p>${z === 1 ? chainH() : ""}${bookH(z)}<button data-act="rush" class="slim">Ask a neighbor for help now</button><p class="dim">${oth.map((o) => `They ${rg(ui.S.reg[z][o])} ${THE[o]}.`).join(" ")}</p>${facesOf(l)}`;
}

export function peopleH() {
  return `<h2>${ui.S.ppl.length} people</h2><p class="dim">${ui.S.born} born here, ${ui.S.came} came up the road, ${ui.S.dead.length} buried.</p><button data-act="story" class="slim">Read the story so far</button>${NM.map((n, z) => `<div class="fam"><header><b class="f${z}">${n}</b><span class="bar"><i style="width:${ui.S.tr[z]}%;background:${tcol(ui.S.tr[z])}"></i></span></header>${facesOf(ppl(ui.S, z).sort((a, b) => b.age - a.age))}</div>`).join("")}`;
}

export function whoH(id) {
  const p = ui.S.ppl.find((q) => q.id === id),
    dd = !p && ui.S.dead.find((q) => q.id === id),
    q = p || dd;
  if (!q) return `<p>They are not here any more.</p>`;
  const all = ui.S.ppl,
    kin = (l, t) => (l.length ? `<h3>${t}</h3>${facesOf(l)}` : "");
  return `<h2 class="f${q.z}">${q.n}</h2><p>${p ? `${p.age < 1 ? "Newborn" : p.age}. Lives in ${THE[p.z]}.${p.from === 3 ? " Came up the road." : p.from !== p.z ? ` Grew up in ${THE[p.from]}.` : ""}${p.ill && p.ill.up ? ` <span style="color:var(--bad)">${p.sex === "f" ? "She" : "He"} ${SK[p.ill.k].sign}.</span>` : ""}${p.weak > 0 ? " Not strong again yet." : ""}` : `Died at ${dd.age}, in year ${dd.y}.`}</p>${
    p
      ? kin(
          all.filter((k) => k.id === p.sp),
          "Married to",
        ) +
        kin(
          all.filter((k) => k.id === p.ma || k.id === p.pa),
          "Parents",
        ) +
        kin(
          all.filter((k) => k.ma === id || k.pa === id),
          "Children",
        )
      : ""
  }`;
}

export function bH(id) {
  const b = ui.S.b.find((q) => q.id === id);
  if (!b) return "";
  const l = ui.S.ppl.filter((p) => p.home === id),
    bd = B[b.k];
  // the gate is where you ask about the road
  if (b.k === "gate" && isOpen(ui.S, "road")) return (ui.S.waiting ? gateH() : roadH()) + ripB(b, l);
  let t = bd.d;
  if (b.work > 0) t = "Being built.";
  else if (bd.beds)
    t = `${l.length} of ${sleeps(ui.S, b)} beds taken.${b.busy > 0.45 ? " Everyone walks past this door." : ""}${l.some((p) => p.ill && p.ill.up) ? " Somebody is in bed, and it is not morning." : ""}`;
  else if (b.k === "wheel" && !ui.S.turn) t = "It has stopped. There is not enough water coming down.";
  else if (b.k === "field") {
    t = wet(ui.S)
      ? `${Math.round(ui.S.crop)} food standing in the fields. It comes in when the rain stops, unless the river takes it.`
      : ui.S.irr > 0.4
        ? "Watered, and still giving a little."
        : "Dust. It needs more water than they were given.";
    const pd = Math.min(99, ...live(ui.S, "pit").map((p) => Math.hypot(p.x - b.x, p.y - b.y)));
    t += pd < 5.5 ? "" : pd > 60 ? " There is no pit anywhere." : " The nearest pit is back by the houses.";
  } else if (b.k === "pit") {
    const f = b.fill || 0;
    t =
      f >= 1
        ? [
            "Full. They go behind the rocks.",
            "Full. They use the alley behind it.",
            "Full. They use the ditch behind it.",
          ][b.z]
        : f > 0.7
          ? "Nearly full. People hold their breath."
          : f > 0.35
            ? "About half full."
            : "Not bad yet.";
    t += ui.S.jobs.night ? "" : " Emptying it is nobody's job.";
  } else if (b.k === "graves") t = ui.S.dead.length ? `${cap(cnt(ui.S.dead.length))} so far.` : "Nobody yet.";
  else if (b.k === "gate" && ui.S.waiting) t = "There are people waiting.";
  if (["smelt", "works", "forge", "saw"].includes(b.k) && !(b.work > 0))
    t += driven(ui.S, b)
      ? b.by
        ? " The wheel is turning it."
        : " The kiln keeps it hot."
      : b.by
        ? " The wheel has stopped. There is not enough water coming down."
        : " Everything is done by hand.";
  if (b.k === "wheel" && !(b.work > 0)) {
    const l = ui.S.b.filter((q) => q.by === b.id).map((q) => "the " + B[q.k].n.toLowerCase());
    t += l.length ? ` It ${ui.S.turn ? "turns" : "would turn"} ${and(l)}.` : " Nothing is near enough for it to turn.";
  }
  if (b.k === "field" && silt(b.x, b.y))
    t += " Black mud. It grows twice what a dry field does. The gnats like it too.";
  if (b.near && !(b.work > 0))
    t +=
      b.near < 0.6
        ? " It is a very long walk from anyone's bed."
        : b.near < 0.85
          ? " It is a fair walk to get here."
          : "";
  if (b.k === "pit" && !(b.work > 0)) {
    const f = runs(b.x, b.y);
    if (b.z)
      t +=
        f > 0.6
          ? " The river is just down the bank."
          : f > 0
            ? " It is not far from the river."
            : " It is a good way from the river. What leaves it goes into the ground.";
  }
  const went = ui.S.src && Object.entries(ui.S.src).find(([k, e]) => k === "p" + b.id && e.v > 0.01);
  if (went) t += " There is a brown line from here down to the river.";
  return `<h2 class="f${b.z}">${bd.n}</h2><p>${t}</p>${today(b)}${b.work > 0 || bd.no ? "" : `<h3>What it is worth</h3>${factL(b.k, b.z)}`}${l.length ? facesOf(l) : ""}${ripB(b, l)}`;
}

export function gateH() {
  const w = ui.S.waiting;
  if (!w) return `<h2>The gate</h2><p>Nobody there.</p>`;
  const sp = spare(ui.S),
    hood = w.sick ? w.sign > 0.4 : w.sign > 0.82;
  return `<h2>${cap(cnt(w.n))} people at the gate</h2><div class="faces">${w.look
    .slice(0, w.n)
    .map(
      (l) =>
        `<img alt="" src="${portrait({
          look: l,
        })}" style="width:46px;height:46px">`,
    )
    .join(
      "",
    )}</div><p>${hood ? "One of them stands apart and keeps a hood up." : w.sign > 0.5 ? "They have walked a long way and they look it." : "They say they can work."} Whichever level takes them gets their hands, and their mouths.</p><div class="deal three">${[0, 1, 2].map((z) => `<button data-gate="${z}">${NM[z]}<small style="${sp[z] >= w.n ? "" : "color:var(--bad)"}">${sp[z]} bed${sp[z] === 1 ? "" : "s"} free</small></button>`).join("")}</div><button class="slim" data-gate="-1">Send them back into the sand</button>`;
}

/* the same, for where there is no room */
export const wks = (d) => (d < 12 ? `${Math.max(1, Math.ceil(d))} days` : `${Math.round(d / 7)} weeks`);

/* "five weeks" says more than "34 days" */
const wk = (d) => (d < 12 ? `${Math.max(1, Math.ceil(d))} days` : `${many(Math.round(d / 7)).toLowerCase()} weeks`);

const ON = () => {
  const o = ui.S.ideas.on,
    w = WAYS[o.k];
  return `<div class="tr1 busy"><b>${w.n}</b><div class="res"><i style="width:${Math.round((1 - Math.max(0, o.left) / o.all) * 100)}%;background:var(--gold)"></i></div><span class="dim">About ${wk(o.left)} left. The ${NM[w.z]} are short of hands until it is done.</span></div>`;
};

/* everything that is wrong, and the one thing being done about it */
export function ideasH() {
  const S = ui.S,
    l = openT(S),
    did = Object.keys(S.ideas.who);
  return `<h2>Troubles</h2>${S.ideas.on ? ON() : `<p class="dim">${l.length ? "The crew has nothing on. It can only take one of these at a time." : "Nothing anybody has brought to you."}</p>`}${l
    .map((id) => {
      const t = TROUBLES[id];
      return `<button class="tr1 z${t.z}" data-trouble="${id}"><b class="f${t.z}">${t.n}</b><span>${t.cost(S)}</span></button>`;
    })
    .join("")}${
    did.length
      ? `<h3>What you settled</h3>${did
          .reverse()
          .map((id) => {
            const w = S.ideas.who[id];
            return `<div class="rl"><span><b>${WAYS[w.k].n}</b><br><span class="dim">Not: ${TROUBLES[id].ways
              .filter((q) => q.k !== w.k)
              .map((q) => q.n.toLowerCase())
              .join(", or ")}</span></span><span class="dim" style="white-space:nowrap">Year ${w.y}</span></div>`;
          })
          .join("")}`
      : ""
  }`;
}

/* one trouble, and the people who disagree about it */
export function troubleH(id) {
  const S = ui.S,
    t = TROUBLES[id];
  return `<h2>${t.n}</h2><p class="dim">${t.q}</p><p class="cost">${t.cost(S)}</p>${t.ways
    .map((w, i) => {
      const l = ppl(S, w.by).filter(grown),
        p = l.length ? l[(i * 5 + id.length) % l.length] : null,
        on = ui.way === w.k,
        no = cantDo(S, w.k),
        by = readyBy(S, w.d);
      return `<div class="way ${on ? "on" : ""}" data-way="${w.k}" role="button" tabindex="0">${p ? `<img alt="" src="${portrait(p)}">` : ""}<div><b>${w.n}</b><small><span class="f${w.by}">${p ? p.n + ", " : ""}${NM[w.by]}.</span> “${w.say}”</small></div><ul>${w.get.map((x) => `<li class="up">${x}</li>`).join("")}${w.pay.map((x) => `<li class="dn">${x}</li>`).join("")}</ul>${on ? `<p class="dim">${w.t} timber${w.i ? ` and ${w.i} iron` : ""} from the ${NM[w.z]}, and ${wk(w.d)}. ${by ? `Ready ${by.charAt(0).toLowerCase() + by.slice(1)}.` : ""}</p><button class="go" data-settle="${w.k}" ${no ? "disabled" : ""}>${no || `Do this. ${t.ways.length > 2 ? "The other ways are" : "The other way is"} gone`}</button>` : ""}</div>`;
    })
    .join("")}`;
}

/* the first anybody tells you of it */
export const pitchH = (id) => {
  const t = TROUBLES[id];
  return `<div class="box pitch"><p class="tag"><b class="f${t.z}">${NM[t.z]}</b></p><h2>${t.n}</h2><p>${t.q}</p><p class="cost">${t.cost(ui.S)}</p><div class="deal"><button data-act="later" style="background:var(--deep);color:var(--ink)">Later</button><button class="go" data-trouble="${id}">Hear them out</button></div></div>`;
};

/* it is done. Here is what it is for */
export function workedH(k) {
  const w = WAYS[k];
  return `<div class="box pitch"><p class="tag"><b class="f${w.by}">${NM[w.by]}</b> The crew is done.</p><h2>${w.n}</h2>${
    w.gives
      ? `<p class="dim">You can build ${w.gives.length > 1 ? "these" : "this"} now.</p>${w.gives
          .map(
            (k) =>
              `<div class="new"><img alt="" src="${url(artOf({ k, id: 1, z: w.z }))}"><span><b>${B[k].n}</b><small>${factsOf(
                ui.S,
                k,
                B[k].z ?? w.z,
              )
                .filter((f) => f[0] > 0)
                .slice(0, 2)
                .map((f) => f[1])
                .join(". ")}.</small></span></div>`,
          )
          .join("")}`
      : `<ul>${w.get.map((x) => `<li class="up">${x}</li>`).join("")}${w.pay.map((x) => `<li class="dn">${x}</li>`).join("")}</ul>`
  }<div class="deal"><button data-act="worked" style="background:var(--deep);color:var(--ink)">Good</button>${w.gives ? `<button class="go" data-act="workedb">Go and build</button>` : ""}</div></div>`;
}

/* the flights of steps: everything that goes between two levels goes up and down these */
export function stepsH(n) {
  const S = ui.S,
    [a, b] = n ? [1, 2] : [0, 1],
    shut = S.shutR[n],
    q = S.haul[`${a}${b}`];
  return `<h2>The steps</h2><p>${shut ? `Closed${shut === 2 ? ", until the sick are up again" : ""}. Nothing on foot goes between ${THE[a]} and ${THE[b]}. Water still does.` : `${q > 1 ? "Worn smooth. The carts hardly slow down." : q > 0.85 ? "A decent track, top and bottom." : q > 0.65 ? "Rough going. Some of every load is lost on the way." : "Hardly a track at all. Half of what they send never gets there."}`}</p><p class="dim">${shut ? "No food, no iron, no visitors, and nothing they were carrying. Both sides like you less every day it lasts." : "Whatever one level has, the other gets it by these."}</p><button data-steps="${n}" style="width:100%">${shut ? "Open them again" : "Close the steps"}</button>`;
}
