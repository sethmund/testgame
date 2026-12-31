const pairSheet = (i) => {
  round9 = null;
  const [a, b] = PAIRS[i],
    w = wait(i),
    side = (x, y) => {
      const g = S.G[x][y]
        .map((v, k) => [v, k])
        .filter((q) => q[0] > 1.5)
        .sort((p, q) => q[0] - p[0]);
      return `<div><h3>${LEVELS[x]}</h3><p class="dim" style="margin:0">${S.lead[x].n}, ${TEMPER[S.lead[x].temper]}</p><p style="margin-top:5px"${S.stand[x] < 32 ? ' class="bad"' : ""}>${HEAR(x)}.</p>${S.scar[x][y] > 3 ? `<div class="gr"><span>Old wrongs</span><i><b style="width:${Math.min(100, S.scar[x][y] * 2.9)}%"></b></i></div>` : ""}${g.length ? g.map(([v, k]) => `<div class="gr"><span>${CAUSES[k]}</span><i><b style="width:${Math.min(100, v * 2.2)}%"></b></i></div>`).join("") : S.scar[x][y] > 3 ? "" : '<p style="margin-top:7px">Nothing worth raising</p>'}</div>`;
    };
  const list = mine(i)
    .map(
      (k) =>
        `<li><span>${FLOW[k][2]} to the ${LEVELS[FLOW[k][1]]}</span><span>${S.pact[i].on ? AMT[S.terms[k]] : "nothing"}</span></li>`,
    )
    .join("");
  veil(
    `<h2>${LEVELS[a]} and ${LEVELS[b]}</h2><p class="${state(i).g >= 50 ? "bad" : "dim"}">${S.pact[i].on ? `${way(S, a, b) ? `Things are ${state(i).t}.` : "The path between them is shut, so nothing moves."}` : "They are not dealing."} What each holds against the other:</p><div class="sides">${side(a, b)}${side(b, a)}</div><ul class="rows">${list}</ul><button type="button" class="opt" data-table="${i}" ${w || PAIRS[i].some((z) => S.lost[z]) ? "disabled" : ""}><b>Sit them down</b><span>${PAIRS[i].some((z) => S.lost[z]) ? "Not while one of them will not listen to you. Amends might help" : w ? `They shook on this lately. Ask again in ${w} year${w > 1 ? "s" : ""}` : S.pact[i].on ? "Go through what was agreed" : "Nothing moves until both would shake on it"}</span></button><button type="button" class="opt" data-amend="${i}" ${S.t - (S.pact[i].paid ?? -999) < TICKS * 3 ? "disabled" : ""}><b>Make amends</b><span>${S.t - (S.pact[i].paid ?? -999) < TICKS * 3 ? "That was done not long ago" : "Whoever is less wronged pays the other, and resents it a little"}</span></button>${X}`,
    "pair",
  );
};
const NOTE = {
  hm_o: "The works slow to scrap without it",
  mh_l: "Nothing goes up without it, and nothing up there can saw it",
  ml_l: "Their own trees, sawn and sent back",
  ml_c: "Floods do less, fewer fall ill, and wet ground can be planted",
  lm_t: "The saws and the fires both need it",
  mh_m: "They dig more with them. Most of the nails they get come up with the tools",
  ml_m: "They grow more with them. Most of the nails they get come down with the tools",
};
let draft = null,
  picks9 = [];
const cap9 = (s) => s[0].toUpperCase() + s.slice(1);
/* every five years, across one table */
const MOOD5 = [
  ["smiles at you", "has saved you a chair", "has brought bread"],
  ["has brought a list", "waits until everybody has sat down", "has said this over on the way here"],
  ["does not sit", "looks at the others before you", "has not taken off a coat"],
];
const minds = (z) => {
  const W = S.word[z];
  return !W
    ? ""
    : W.ok
      ? `<p class="good">You gave your word in year ${W.y}, and kept it.</p>`
      : `<p class="bad">You promised ${W.t}. They never got it.</p>`;
};
const sheet5 = () => {
  const a = S.ask,
    top = open === "ask" ? $("#veil section")?.scrollTop || 0 : 0,
    full = a.d.every((_, j) => picks9[j]);
  veil(
    `<h2>The table</h2><p>Year ${year(S)}. They are all in one room${a.d.length < 3 ? ", and two of them want something" : ", and each of them wants something"}.</p>${a.d
      .map((q, j) => {
        const l = S.lead[q.z],
          by = year(S) + (q.yrs || 4),
          C = q.kind === "build" ? cost(S, q.k) : null;
        return `<div class="evt" style="--c:${COL[q.z]}"><p><b style="font-weight:400" class="said">${l.n}</b>, for the ${LEVELS[q.z]}, ${MOOD5[l.temper][((year(S) / 5 + q.z) % 3) | 0]}.</p>${minds(q.z)}<p>“${q.why}”</p><p>They want <b style="font-weight:400" class="said">${q.t}</b>.${C ? ` <span class="dim">${[C.t * q.n ? `${C.t * q.n} lumber` : "", C.i * q.n ? `${C.i * q.n} iron` : ""].filter(Boolean).join(" and ")}. They have ${Math.floor(S.Tz[q.z])} and ${Math.floor(S.Iz[q.z])}.</span>` : q.kind === "send" ? ` <span class="dim">The ${LEVELS[q.from]} have ${fmt(Math.floor(held9(S, q.g, q.from)))}, and will mind.</span>` : q.kind === "turn" ? ' <span class="dim">Before either of the others.</span>' : ""}</p></div><div class="pick">${q.opts.map((o) => `<button type="button" data-tp="${j},${o}" aria-pressed="${picks9[j] === o}">${{ now: q.kind === "pol" ? "Do it" : "Send it now", word: `Promise it by year ${by}`, no: "No" }[o]}</button>`).join("")}</div>`;
      })
      .join("")}${a.sour
      .map(({ i, x }) => {
        const w = PAIRS[i].find((q) => q !== x);
        return `<p class="bad">The ${LEVELS[x]} will not go on dealing with the ${LEVELS[w]} on these terms. In two years they stop, unless somebody sits them down.</p>`;
      })
      .join(
        "",
      )}<button type="button" class="opt" data-tok ${full ? "" : "disabled"} style="text-align:center"><b>${full ? "That is settled" : "They are all waiting"}</b></button>`,
    "ask",
  );
  $("#veil section").scrollTop = top;
};
/* what you said you would do */
const due9 = (p) => {
  const y = Math.max(0, Math.ceil((p.due - S.t) / TICKS));
  return y < 1 ? "this year" : y === 1 ? "one more year" : `${y} more years`;
};
const what9 = (p) =>
  p.kind === "build"
    ? (p.n > 1
        ? `${p.n} ${MANY9(p.k).toLowerCase()}`
        : `${/^[aeiou]/i.test(nameOf(p.k)) ? "an" : "a"} ${nameOf(p.k).toLowerCase()}`
      )
        .replace("a cabins", "a row of cabins")
        .replace("a stilt houses", "a row of stilt houses")
        .replace("a barracks", "one barracks")
        .replace("a works", "one works")
    : p.t;
const left9 = () => {
  const y = S.fate.y - year(S),
    a = Math.max(1, Math.round(y / 5) * 5);
  return S.fate.said < 3
    ? `In about ${Math.max(5, a)} years.`
    : y > 3
      ? `In about ${y > 9 ? 10 : 5} years.`
      : "Any day now.";
};
