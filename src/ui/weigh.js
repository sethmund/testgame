// The screens for the hard decisions, and for the last table.
import { HARD } from "../data/hard.js";
import { NM, THE } from "../data/levels.js";
import { portrait } from "../draw/looks.js";
import { TAKES, about, agreed, choices, facts0, pleaded, swayed } from "../sim/hard.js";
import { TERMS, carries, stand, whoSigns } from "../sim/last.js";
import { grown, ppl } from "../sim/people.js";
import { and, cap } from "../sim/util.js";
import { ui } from "./state.js";

const plus = (v) => (v > 0 ? `+${v}` : `−${-v}`);
const eff = (e) =>
  e
    .map((v, z) => [v, NM[z]])
    .filter((a) => a[0])
    .map(([v, n]) => `<span class="${v > 0 ? "hi" : "lo"}">${n} ${plus(v)}</span>`)
    .join("<br>") || `<span class="dim">Nobody is moved by it</span>`;

const bar = (v, top) => {
  const w = Math.min(50, (Math.abs(v) / top) * 50);
  return `<div class="meter"><i style="${v > 0 ? `left:50%;width:${w}%;background:var(--good)` : `left:${50 - w}%;width:${w}%;background:var(--bad)`}"></i><u></u></div>`;
};
const rows = (l, top, words) =>
  l
    .map(
      (v, z) =>
        `<div class="ln"><span class="f${z}">${NM[z]}</span>${bar(v, top)}<span class="${words[z][1]}">${words[z][0]}</span></div>`,
    )
    .join("");

const leanH = () => {
  const S = ui.S,
    l = swayed(S);
  return rows(
    l,
    10,
    l.map((v, z) =>
      S.away[z] ? ["not here", "dim"] : v > 0 ? ["for", "hi"] : v < 0 ? ["against", "lo"] : ["unsure", "dim"],
    ),
  );
};

/* what it has done so far, in what people can see */
export const tollOf = (S, k) => {
  if (k === "work") return `${S.lost.homes || 0} roofs and ${S.lost.drowned} people lost to the river so far`;
  const d = about(S, k),
    now = S.ppl.filter((p) => p.ill && p.ill.k === k && p.ill.up).length;
  return `${d.took} dead. ${now} in bed now.`;
};

const mug = (z, i) => {
  const l = ppl(ui.S, z).filter(grown);
  return l.length ? `<img alt="" src="${portrait(l[(i * 7 + 3) % l.length])}">` : "";
};

/* who, or where, or which of three */
function whoStep(H, h) {
  const S = ui.S,
    l = choices(S);
  const card = (c) => {
    let img = "",
      text = "";
    if (h.who === "person") {
      const p = c.p,
        kids = S.ppl.filter((q) => q.age < 12 && (q.ma === p.id || q.pa === p.id)).length,
        sp = S.ppl.find((q) => q.id === p.sp),
        she = p.sex === "f" ? "She" : "He";
      img = `<img alt="" src="${portrait(p)}">`;
      text = `<b>${p.n}, ${p.age}</b>, <span class="f${p.z}">${NM[p.z]}</span><small>Had it and got up again. ${sp ? `Married to ${sp.n}. ` : ""}${kids ? `${she} has ${kids > 1 ? `${kids} children` : "a child"}. ` : ""}${p.from === 3 ? "Came up the road. " : ""}</small>${c.offer ? `<em>${she} is offering</em>` : ""}`;
    } else if (h.who === "level") {
      img = mug(c.z, 1);
      text = `<b class="f${c.z}">${NM[c.z]}</b><small>${c.took} dead of it and ${c.ill} in bed. ${c.homes} roofs would have to go.</small>`;
    } else {
      text = `<b>${c.n}</b><small>${c.d}</small><em>${c.good}</em><em class="lo">${c.bad}</em><small>Takes about ${Object.entries(
        TAKES[c.id],
      )
        .map(([g, n]) => `${n} ${{ t: "timber", y: "clay", i: "iron", m: "tools" }[g]}`)
        .join(", ")}, and most of two years.</small>`;
    }
    return `<button class="q1 ${img ? "" : "noimg"} ${H.pick === c.id ? "on" : ""}" data-pick="${c.id}">${img}<div>${text}</div></button>`;
  };
  const hid = h.who === "person" ? [0, 1, 2].filter((z) => S.tr[z] < 38) : [];
  return `<h3>${h.ask}</h3>${l.length ? l.map(card).join("") : `<p>Nobody who had it is still alive, or nobody will say so.</p>`}${hid.length ? `<p class="dim">${cap(and(hid.map((z) => THE[z])))} ${hid.length > 1 ? "say nobody there ever got better. They" : "say nobody there ever got better. They"} do not trust you enough to say anything else.</p>` : ""}<div class="stick"><div class="deal"><button data-act="hwait">${H.k === "work" ? "Do nothing" : "Nobody"}</button><button class="go" data-act="hnext" ${H.pick == null ? "disabled" : ""}>${H.pick == null ? "Choose" : HARD[H.k].take(facts0(S))}</button></div></div>`;
}

const what = (C, step) =>
  `<div class="q1 ${C.p ? "" : "noimg"}">${C.p ? `<img alt="" src="${portrait(C.p)}">` : ""}<div><b>${C.h.act(C)}</b><small>${C.h.small ? C.h.small(C) : `${C.h.d || ""} Two levels have to agree.`}</small></div></div>${step ? "" : ""}`;

const verdict = (C) => {
  const l = swayed(ui.S),
    y = l.map((v, z) => (v > 0 && !ui.S.away[z] ? THE[z] : "")).filter(Boolean);
  return y.length ? `Only ${and(y)} would agree` : "Nobody agrees";
};

/* what each side says. Two of them you can stand behind */
function argStep(H) {
  const S = ui.S,
    C = facts0(S),
    [f, a] = pleaded(S),
    card = (x) =>
      `<button class="ar ${H.args.includes(x.i) ? "on" : ""}" data-arg="${x.i}"><header>${mug(x.z, x.i)}<span class="f${x.z}">${NM[x.z]}</span></header><p>“${x.q}”</p><u>${eff(x.e)}</u></button>`;
  return `${what(C)}${leanH()}<p class="dim tight">Stand behind two of these. Whoever said it will think better of you. ${H.args.length ? `${2 - H.args.length || "No"} more.` : ""}</p><div class="arg"><div><h3 class="hi">For</h3>${f.map(card).join("")}</div><div><h3 class="lo">Against</h3>${a.map(card).join("")}</div></div><div class="stick"><div class="deal"><button data-act="${HARD[H.k].who ? "hback" : "hwait"}">${HARD[H.k].who ? "Back" : C.h.keep ? C.h.keep(C) : "Wait"}</button><button class="go" data-act="hnext">What to promise</button></div></div>`;
}

/* what is promised for it, and what is likely to come of it */
function proStep(H) {
  const S = ui.S,
    C = facts0(S),
    ok = agreed(S),
    l = swayed(S),
    d = about(S, H.k),
    no = l.map((v, z) => (v <= 0 ? THE[z] : "")).filter(Boolean),
    seg = (p) => {
      const at = H.pro[p.k] || 0,
        o = p.o || ["No", "Yes"],
        e = p.e(C);
      return `<div class="tm"><div><span>${p.n}</span></div><div class="seg">${o.map((t, i) => `<button data-pro="${p.k},${i}" aria-pressed="${at === i}">${t}</button>`).join("")}</div><em class="effs">${(
        e[at || 1] || []
      )
        .map((v, z) => (v ? `<span class="${v > 0 ? "hi" : "lo"}">${NM[z]} ${plus(v)}</span>` : ""))
        .join(" ")}</em></div>`;
    },
    gone =
      H.k === "work"
        ? [
            [1, C.good],
            [-1, C.bad],
            [-1, "Every level gets an eighth less done until it is finished"],
          ]
        : C.h.yes(C),
    left = d ? Math.max(1, Math.round((d.cap - d.n) * d.cfr)) : 0,
    wait =
      H.k === "work"
        ? [[-1, "Nothing is ready when it comes, except what each level does for itself"]]
        : [[-1, `It has further to go. Perhaps ${left} more dead before it is finished with everybody`]];
  const li = (x) => x.map(([s, t]) => `<li class="${s > 0 ? "up" : "dn"}">${t}</li>`).join("");
  return `${what(C)}${leanH()}<h3>What is promised for it</h3>${(C.h.pro || []).map(seg).join("")}<h3>If you do it</h3><ul class="fx">${li(
    [
      ...gone,
      ...(no.length
        ? [
            [
              -1,
              ok
                ? `${cap(and(no))} trust${no.length > 1 ? "" : ""} you 5 less`
                : `Forced: ${and(no)} trust you 15 less, and stop sending anything`,
            ],
          ]
        : []),
      ...(Object.values(H.pro).some(Boolean) ? [[-1, "What you promised comes up again at the last table"]] : []),
    ],
  )}</ul><h3>If you wait</h3><ul class="fx">${li(wait)}</ul><div class="stick"><div class="deal"><button data-act="hback">Back</button>${ok ? `<button class="go gold" data-act="hdo">${C.h.act(C)}</button>` : `<button disabled>${verdict(C)}</button>`}</div>${ok ? "" : `<button class="slim danger" data-act="hforce">${ui.rip === "force" ? "Tap again. They will not forget it" : `Do it anyway: ${C.h.act(C).charAt(0).toLowerCase() + C.h.act(C).slice(1)}`}</button>`}<div class="deal"><button data-act="hwait">${C.h.keep ? C.h.keep(C) : "Do nothing"}</button>${H.k === "work" ? `<button data-act="hhide">Think about it</button>` : `<button data-act="hslow">Keep people apart for now</button>`}</div></div>`;
}

export function weighH() {
  const S = ui.S,
    H = S.hard;
  if (!H) return "";
  const h = HARD[H.k],
    step = ui.hs || 0,
    first = h.who ? 0 : 1,
    at = Math.max(step, first);
  return `<div class="dots left">${[0, 1, 2]
    .filter((i) => i >= first)
    .map((i) => `<u class="${i === at ? "on" : ""}"></u>`)
    .join(
      "",
    )}</div><h2>${h.n}</h2><p class="cost tight">${tollOf(S, H.k)}</p>${at === first ? `<p>${h.say}</p>` : ""}${at === 0 ? whoStep(H, h) : at === 1 ? argStep(H) : proStep(H)}`;
}

/* somebody has brought it up. It can wait a little */
export const pitchHard = () => {
  const S = ui.S,
    H = S.hard,
    h = HARD[H.k];
  return `<div class="box pitch grave"><h2>${h.n}</h2><p class="cost">${tollOf(S, H.k)}</p><p>${h.say}</p><div class="deal"><button data-act="hhide" style="background:var(--deep);color:var(--ink)">Later</button><button class="go" data-act="hopen">Hear them out</button></div></div>`;
};

export const afterH = () => {
  const A = ui.S.after,
    W = ui.S.work;
  return `<div class="box pitch"><h2>${A.k === "work" ? "It is started" : "It is done"}</h2><p>${A.text || { wall: "Every level sends its share. By evening there is a line of pegs down both sides of the river.", cut: "They began by taking the doors off. You do not want to waste a door.", town: "The first house went up the hill in pieces, on people's backs." }[W.k]}</p>${A.forced ? `<p class="lo">${cap(and(A.l.map((v, z) => (v <= 0 ? THE[z] : "")).filter(Boolean)))} did not agree to it, and are not sending anything to anybody.</p>` : ""}<div class="deal one"><button data-act="hafter" class="go">Go on</button></div></div>`;
};

/* ------- the last table ------- */

export function lastIntro() {
  const S = ui.S;
  return `<h1>Twelve years</h1><p>There are ${S.ppl.length} people in the canyon. You started with ${19}. ${S.born} were born here, and the oldest of those have come to sit at the back.</p><p>Every table until now was for a season. What is agreed at this one stays agreed. Each level has brought all twelve years with it.</p><button class="go big" data-act="lastgo">Sit down</button>`;
}

export function lastH() {
  const S = ui.S,
    v = [0, 1, 2].map((z) => stand(S, z)),
    names = whoSigns(S),
    n = names.length;
  return `<h2>The last table</h2><p class="tight">Change what you like. Each level puts its name to it, or does not.</p><div class="sticktop">${rows(
    v,
    14,
    v.map((x) => (x >= 0 ? ["will sign", "hi"] : ["will not", "lo"])),
  )}</div>${TERMS.map((t) => {
    const on = S.last0.on[t.k] ? 1 : 0;
    return `<div class="tm lastt"><div><b>${t.n}</b></div><div class="seg">${t.o.map((o, i) => `<button data-last="${t.k},${i}" aria-pressed="${on === i}">${o}</button>`).join("")}</div>${t
      .e(S)
      .map(
        ([w, why], z) =>
          `<div class="why1 ${on ? "" : "off"}"><i class="f${z}">${NM[z]}</i><span>${why}</span><b class="${w > 0 ? "hi" : w < 0 ? "lo" : "dim"}">${w ? plus(w) : "0"}</b></div>`,
      )
      .join("")}</div>`;
  }).join("")}<h3>What they brought with them</h3>${[0, 1, 2]
    .map(
      (z) =>
        `<div class="set"><b class="f${z}">${NM[z]}</b>${
          carries(S, z)
            .map(
              ([w, t]) => `<div class="why1"><span>${t}</span><b class="${w > 0 ? "hi" : "lo"}">${plus(w)}</b></div>`,
            )
            .join("") || `<p class="dim">Nothing much, either way.</p>`
        }</div>`,
    )
    .join(
      "",
    )}<div class="stick"><button class="go big ${n === 3 ? "gold" : ""}" data-act="lastsign">${ui.rip === "last" ? "Tap again. It cannot be taken back" : n === 3 ? "All three will sign. Finish it" : n ? `Finish it with only the ${and(names)}` : "Nobody will sign this. Finish it anyway"}</button></div>`;
}
