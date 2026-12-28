// Every panel that slides up.
import { asks } from "../data/asks.js";
import { B } from "../data/buildings.js";
import { AMT, CUST, FL, PAIR } from "../data/deals.js";
import { brief, factsOf } from "../data/facts.js";
import { HARD } from "../data/hard.js";
import { G, NM, THE } from "../data/levels.js";
import { isOpen, knows, many } from "../data/opening.js";
import { SCHEMES, WAYS } from "../data/schemes.js";
import { BEL, HABITS, SK } from "../data/sicknesses.js";
import { artOf, portrait, url } from "../draw/looks.js";
import { cant, drowns } from "../sim/building.js";
import { now, wet } from "../sim/calendar.js";
import { DO } from "../sim/choices.js";
import { TAKES } from "../sim/hard.js";
import { lie, runs, silt } from "../sim/land.js";
import { grown, pop, ppl } from "../sim/people.js";
import { pull } from "../sim/road.js";
import { cantDo, openT, priceOf, readyBy } from "../sim/schemes.js";
import { beds, heldBack, live, sleeps, spare } from "../sim/stores.js";
import { legal, pk } from "../sim/table.js";
import { belief } from "../sim/trust.js";
import { and, cap } from "../sim/util.js";
import { driven } from "../sim/work.js";
import { ui } from "./state.js";
import { bookH, chainH, factL, today } from "./watch.js";
import { D2, awSay, cnt, price, rg, tcol, tword } from "./words.js";

/* what pulling it down would mean, once they have tapped it the first time */
const RIP = {
  gate: "There would be nobody to turn anyone away, or to look at them first.",
  graves: "People are in there. Nobody would forgive it quickly.",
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
      return `<button data-put="${k}" class="want ${no ? "no" : ""}">${pic(k)}<span><b>${B[k].n}</b><span>${why}</span>${k === "dam" ? sinks() : ""}<em>${brief(S, k, z)}</em><small>${/walls/.test(no) ? no : price(k)}${no && !/walls/.test(no) ? ". Tap to see what is missing" : ""}</small></span></button>`;
    },
    open = ui.more || !want.length;
  return `<div class="tabs t3" ${isOpen(S, "levels") ? "" : "hidden"}>${NM.map((n, q) => `<button data-tab="${q}" aria-pressed="${z === q}">${n}</button>`).join("")}</div><p class="yard">They have <b>${s.t | 0}</b> timber, <b>${s.y | 0}</b> clay and <b>${s.i | 0}</b> iron${wood(S, z)}</p>${want.length ? `<div class="picks">${want.map(card).join("")}</div>` : ""}${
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
  return `<h2>Who does what</h2>${row("care", "With the sick", ill ? `${ill} ill now` : "nobody ill")}${row("clean", "Clearing the streets", "every level")}${row("night", "Emptying the pits", ["nobody has to", "whoever came last", "Highlands too"][ui.S.jobs.night], ["no one", "new\u00adcomers", "all, in turn"])}${row("wood", "Lowland hands", "in the woods, not the fields", ["few", "some", "most"])}${habitsH()}<h3>Just do it</h3><div class="picks">${Object.entries(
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
                /(Keep the reservoir low for the flood|Open their homes when it floods|Keep their waste out of the river|Keep the steps open, sick or not|Keep the pits off the food|Take in families they have no beds for) to the \w+/g,
                "$1",
              )
          : `<p class="dim">Nothing agreed.</p>`
      }<p class="dim">${cap(THE[a])} ${rg(ui.S.reg[a][b])} ${THE[b]}. ${cap(THE[b])} ${rg(ui.S.reg[b][a])} them.</p></div>`;
    },
  ).join(
    "",
  )}<button data-act="rush" style="width:100%;margin:4px 0">Ask a neighbor for help now</button><button data-act="recall" style="width:100%;margin:4px 0" ${ui.S.recalled === ui.S.ci ? "disabled" : ""}>${ui.S.recalled === ui.S.ci ? "You already called them back this season" : "Call them back to the table"}</button><p class="dim" style="font-size:14px">Once a season. It costs you a little trust, unless somebody is about to run out of food or water.</p><h3>What the Highlands believe</h3><p>${awSay()}</p><div class="res"><i style="width:${Math.round(ui.S.aware)}%;background:var(--f0)"></i></div><p class="dim">The less they know, the less they give, and the sooner they shut the sluice. Right now they would shut it with ${heldBack(ui.S) | 0} still behind it. It fades every season. Marriages, shared tables, visits and floods bring it back.</p>${cu.length ? `<h3>Customs</h3><p class="dim">Kept three years. They hold even when a level walks out.</p>${cu.map((k) => `<p>${k === "dump" ? "The river takes the Midlands' waste." : (CUST[k] || FL[k][3] + ", every year.").split(". ")[0].replace(/\.?$/, ".")}</p>`).join("")}` : `<p class="dim">Any deal kept for three years becomes custom, and holds even when they are not speaking.</p>`}<p class="dim">They sit down again when the ${wet(ui.S) ? "rain stops" : "rain comes"}, in ${Math.ceil(now(ui.S).left)} days.</p>`;
}

export function roadH() {
  const p = pull(ui.S),
    need = (90 + ui.S.ppl.length * 3.2) / 1.7,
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

/* what people have started doing because somebody swears by it. It costs a little, all the time */
const habitsH = () => {
  const S = ui.S,
    l = S.sk.filter((d) => HABITS[d.k] && (d.had > 2 || S.habit[d.k]));
  if (!l.length) return "";
  return `<h3>What people swear by</h3>${l
    .map((d) => {
      const h = HABITS[d.k],
        on = !!S.habit[d.k],
        n = (h.v * S.ppl.length).toFixed(1).replace(".0", "");
      return `<div class="job h2"><div>${h.n}<small>${h.d} ${n} ${G[h.g]} every ten days, from everyone.${on && (S.kept0[d.k] || 0) < 0.6 ? ` <span class="lo">There is not enough ${G[h.g]} to go round.</span>` : ""}</small></div><button data-habit="${d.k}" aria-pressed="${on}">${on ? "yes" : "no"}</button></div>`;
    })
    .join("")}`;
};

/* the great work, while it is going on */
export function workpH() {
  const W = ui.S.work,
    p = HARD.work.plans[W.k];
  return `<h2>${p.n}</h2><p>${p.d}</p><div class="res"><i style="width:${Math.round(W.p * 100)}%;background:var(--gold)"></i></div><p class="dim">${Math.round(W.p * 100)}% done. It is worth something before it is finished, but not all of it.</p>${Object.entries(
    TAKES[W.k],
  )
    .map(
      ([g, n]) =>
        `<div class="rl"><span>${cap(G[g])}</span><b class="${W.got[g] < n * W.p * 0.98 ? "lo" : ""}">${W.got[g] | 0} of ${n}</b></div>`,
    )
    .join(
      "",
    )}<p class="dim" style="margin-top:8px">It takes from whoever has the most, and an eighth of everybody's day.</p>`;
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
  return `<h2>${cap(THE[z])}</h2><p>They ${tword(ui.S.tr[z])}. ${z === 0 ? awSay() : ""}</p><div class="facts"><div><b>${l.length}</b>people, ${bd} beds</div><div><b style="color:${D2(z, "f") < 10 ? "var(--bad)" : "inherit"}">${D2(z, "f")}</b>days of food</div><div><b style="color:${D2(z, "w") < 8 ? "var(--bad)" : "inherit"}">${D2(z, "w")}</b>days of water</div><div><b>${s.t | 0}</b>timber</div><div><b>${s.y | 0}</b>clay</div><div><b>${s.i | 0}</b>iron</div><div><b style="color:${ui.S.tool[z] < 0.8 ? "var(--bad)" : "inherit"}">${s.m | 0}</b>tools</div>${z ? "" : `<div><b>${s.o | 0}</b>ore</div>`}<div><b>${ill}</b>in bed</div></div>${ui.S.tool[z] < 0.75 ? `<p>Their tools are ${ui.S.tool[z] > 0.5 ? "wearing out" : "mostly handles"}.</p>` : ""}${ui.S.hz[z] > 0.15 ? `<p style="color:var(--bad)">They are going hungry.</p>` : ""}${ui.S.th[z] > 0.15 ? `<p style="color:var(--bad)">There is nothing to drink.</p>` : ""}<p>${m > 0.6 ? "You can smell it from the bridge." : m > 0.35 ? "Muck in the street, and flies on it." : m > 0.15 ? "A bit of a mess outside." : "Clean enough."}${z === 2 ? (ui.S.foul[2] > 0.5 ? " The river is foul." : ui.S.foul[2] > 0.22 ? " The river is cloudy." : " The river runs clear.") : ""}${z === 2 && ui.S.pools > 0.3 ? " The flood left pools standing, and gnats on them." : ""}</p><p><b>Mostly ${BEL[q][2]}.</b> ${BEL[q][1]}</p>${z === 1 ? chainH() : ""}${bookH(z)}<button data-act="rush" class="slim">Ask a neighbor for help now</button><p class="dim">${oth.map((o) => `They ${rg(ui.S.reg[z][o])} ${THE[o]}.`).join(" ")}</p>${facesOf(l)}`;
}

export function peopleH() {
  return `<h2>${ui.S.ppl.length} people</h2><p class="dim">${ui.S.born} born here, ${ui.S.came} came up the road, ${ui.S.dead.length} buried.</p><div class="deal three"><button data-act="census">Census</button><button data-act="stores">Stores</button><button data-act="story">Story so far</button></div>${NM.map((n, z) => `<div class="fam"><header><b class="f${z}">${n}</b><span class="bar"><i style="width:${ui.S.tr[z]}%;background:${tcol(ui.S.tr[z])}"></i></span></header>${facesOf(ppl(ui.S, z).sort((a, b) => b.age - a.age))}</div>`).join("")}`;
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
  if (b.wreck > 0) t = `In pieces. It wants ${Math.ceil(b.wreck)} more timber before anybody can start on it.`;
  else if (b.work > 0) t = b.wreck === 0 ? "Being put back together." : "Being built.";
  else if (bd.beds)
    t = `${l.length} of ${sleeps(ui.S, b)} beds taken.${b.busy > 0.45 ? " Everyone walks past this door." : ""}${l.some((p) => p.ill && p.ill.up) ? " Somebody is in bed, and it is not morning." : ""}`;
  else if (b.k === "wheel" && !ui.S.turn) t = "It has stopped. There is not enough water coming down.";
  else if (b.k === "field") {
    t =
      b.c > 0.5
        ? `${Math.round(b.c)} food standing in it. A little comes in every day.`
        : "Nothing much standing in it.";
    if (ui.S.under > ui.S.day && lie(b.x, b.y) < ui.S.lastFlood) t = "Under water. Whatever was in it is gone.";
    else if (!wet(ui.S)) t += ui.S.irr > 0.4 ? " It is getting water." : " It needs more water than they were given.";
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
  if (["smelt", "works", "forge"].includes(b.k) && !(b.work > 0))
    t += driven(ui.S, b)
      ? " The wheel is turning it."
      : b.by
        ? " The wheel has stopped. There is not enough water coming down."
        : " Everything is done by hand.";
  if (b.k === "wheel" && !(b.work > 0)) {
    const l = ui.S.b.filter((q) => q.by === b.id).map((q) => "the " + B[q.k].n.toLowerCase());
    t += l.length ? ` It ${ui.S.turn ? "turns" : "would turn"} ${and(l)}.` : " Nothing is near enough for it to turn.";
  }
  if (b.k === "field" && silt(b.x, b.y))
    t += ui.S.salted
      ? " It was black mud, before the slag."
      : " Black mud. It grows twice what a dry field does. The gnats like it too.";
  if (b.z === 2 && !bd.no && b.k !== "clay") {
    const h = lie(b.x, b.y);
    t +=
      h < 0.25
        ? " Any flood at all reaches here."
        : h < 0.55
          ? " A deep flood reaches here."
          : " Only the worst flood there is would reach here.";
  }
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

const ON = (z) => {
  const o = ui.S.sch.on[z],
    w = WAYS[o.k];
  return `<div class="tr1 busy z${z}"><b>${w.n}</b><div class="res"><i style="width:${Math.round((1 - Math.max(0, o.left) / o.all) * 100)}%;background:var(--gold)"></i></div><span class="dim">About ${wk(o.left)} left. They are a little short of hands until it is done.</span></div>`;
};

/* three levels, three crews, and what each of them would like to be getting on with */
export function ideasH() {
  const S = ui.S,
    l = openT(S);
  return `<h2>Schemes</h2><p class="dim">Each level has its own crew. One thing at a time.</p>${NM.map((n, z) => {
    const mine = l.filter((id) => SCHEMES[id].z === z),
      did = Object.keys(S.sch.way).filter((id) => SCHEMES[id].z === z),
      on = S.sch.on[z];
    return `<h3 class="f${z}">${n}</h3>${on ? ON(z) : ""}${mine
      .map(
        (id) =>
          `<button class="tr1 z${z}" data-trouble="${id}"><b>${SCHEMES[id].n}</b><span>${SCHEMES[id].cost(S)}</span></button>`,
      )
      .join("")}${did
      .map((id) => {
        const w = WAYS[S.sch.way[id]];
        return `<div class="rl"><span><b>${w.n}</b><br><span class="dim">Since year ${S.sch.when[id]}</span></span>${w.quick && !(on && WAYS[on.k].id === id) ? `<button class="mini" data-trouble="${id}">Change it</button>` : ""}</div>`;
      })
      .join("")}${!on && !mine.length && !did.length ? `<p class="dim">Nothing they have brought to you.</p>` : ""}`;
  }).join("")}`;
}

const costLine = (c) =>
  ["t", "y", "i"]
    .filter((g) => c[g])
    .map((g) => `${c[g]} ${G[g]}`)
    .join(", ") || "Nothing";

/* one thing to be done, and the two people who disagree about how */
export function troubleH(id) {
  const S = ui.S,
    t = SCHEMES[id],
    was = S.sch.way[id];
  return `<h2>${t.n}</h2><p class="dim">${was ? `They did it the quick way. The slow way is still there. It costs half as much again, now.` : t.q}</p><p class="cost">${t.cost(S)}</p>${t.ways
    .filter((w) => w.k !== was)
    .map((w, i) => {
      const l = ppl(S, w.by).filter(grown),
        p = l.length ? l[(i * 5 + id.length) % l.length] : null,
        on = ui.way === w.k,
        no = cantDo(S, w.k),
        by = readyBy(S, w.d),
        hurts = (w.harms || []).map((z) => `<span class="f${z}">${NM[z]}</span>`);
      return `<div class="way ${on ? "on" : ""}" data-way="${w.k}" role="button" tabindex="0">${p ? `<img alt="" src="${portrait(p)}">` : ""}<div><b>${w.n}</b><i class="chip ${WAYS[w.k].quick ? "b" : "g"}">${WAYS[w.k].quick ? "quick, does harm" : "slow, does no harm"}</i><small><span class="f${w.by}">${p ? p.n + ", " : ""}${NM[w.by]}.</span> “${w.say}”</small></div><ul>${w.get.map((x) => `<li class="up">${x}</li>`).join("")}${w.pay.map((x) => `<li class="dn">${x}</li>`).join("")}</ul>${hurts.length ? `<p class="tight">Lands on the ${hurts.join(" and the ")}. They can ask for it to stop, or for something to make up for it.</p>` : ""}<p class="dim tight">${costLine(priceOf(S, w.k))} from the ${NM[t.z]}, and ${wk(w.d)}.${on && by ? ` Ready ${by.charAt(0).toLowerCase() + by.slice(1)}.` : ""}</p>${on ? `<button class="go" data-settle="${w.k}" ${no ? "disabled" : ""}>${no || "Do this"}</button>` : ""}</div>`;
    })
    .join("")}`;
}

/* the first anybody tells you of it */
export const pitchH = (id) => {
  const t = SCHEMES[id];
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
