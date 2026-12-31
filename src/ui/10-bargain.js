/* what they say across it. It goes by what is on the table and what they are short of */
const WANT9 = {
  Food: [
    "We cannot eat promises. More food.",
    "Our children are eating the bread for the goats.",
    "Put more food in it, and we can talk.",
  ],
  Ore: ["There is nothing to work with. We need ore.", "The fires are lit and there is nothing on them."],
  "Water when it is dry": [
    "When it is dry, we want water. Say it now, while it is easy.",
    "Say you will open the sluice, and mean it.",
  ],
  "Tools and iron": [
    "Our tools are mostly handles.",
    "We are digging with things that used to be something else.",
    "We want iron in it.",
  ],
  "Banks and drains": [
    "It all comes down to us. Help us dig.",
    "Send somebody to see to the drains. They are your drains.",
  ],
  Timber: ["We need timber. The saws are cutting air.", "There is nothing to burn and nothing to build with."],
  Lumber: [
    "We want boards. You cannot put a roof on with good wishes.",
    "Send lumber. We have been building the same shed for two years.",
  ],
};
const HURT9 = {
  Food: ["That is food off our own table.", "You have not seen what is left in there."],
  Ore: ["We dug that by hand. That is too much.", "What do they do with it all, eat it?"],
  "Water when it is dry": [
    "That much, and we go thirsty with them.",
    "They had water last week. How fast do they drink it?",
  ],
  "Tools and iron": ["We would be at it all night.", "There is no more iron than that. Come and count it."],
  "Banks and drains": ["Every morning? In that?", "We have our own holes to dig."],
  Timber: ["Who is meant to cut all that?", "You could see further last year. It was all trees."],
  Lumber: ["The saws only have two ends.", "We would have nothing to stand a bed on."],
};
const parts9 = (c, i, t, q) => {
  const z = PAIRS[i][q],
    v = weigh(S, c, i, t)[q];
  let best = null,
    bv = 0.4,
    worst = null,
    wv = 0.4,
    get = 0,
    give = 0;
  for (const k of mine(i)) {
    const got = FLOW[k][1] === z,
      base = weigh(S, c, i, { ...t, [k]: 0 })[q];
    if (got) {
      get += v - base;
      if (t[k] < 3) {
        const u = weigh(S, c, i, { ...t, [k]: t[k] + 1 })[q] - v;
        if (u > bv) {
          bv = u;
          best = k;
        }
      }
    } else {
      give += base - v;
      if (base - v > wv) {
        wv = base - v;
        worst = k;
      }
    }
  }
  return { v, best, worst, get, give };
};
const voice9 = (c, i, t, q) => {
  const z = PAIRS[i][q],
    p = parts9(c, i, t, q),
    one = (l) => l[(year(S) + z + (p.worst ? 1 : 0)) % l.length];
  if (p.v >= 0)
    return [
      p.v > 3 ? "Done. Before you change your mind." : p.v > 1.2 ? "We can shake on that." : "All right. Just.",
      p,
    ];
  if (p.give > 0.3 && p.get < 0.1) return ["And what do we get?", p];
  if (grudge(S, z, PAIRS[i][1 - q]) > 70 && p.v < -2)
    return ["Not with them. Not for anything you could put on a table.", p];
  return [
    p.worst && p.give > p.get * 0.8
      ? one(HURT9[FLOW[p.worst][2]])
      : p.best
        ? one(WANT9[FLOW[p.best][2]])
        : "Not like that.",
    p,
  ];
};
/* terms both would take: as much moving as either will stand */
const suits9 = (i) => {
  const c = count(S),
    ks = mine(i),
    W = {
      hm_o: 3,
      lm_f: 2.5,
      lh_f: 2,
      ml_m: 1.5,
      mh_m: 1.2,
      ml_c: 1.4,
      lm_t: 2,
      mh_l: 1.7,
      ml_l: 1.8,
      hm_w: 0.5,
      hl_w: 0.8,
    };
  let best = null,
    bv = -1;
  for (let m = 0; m < 4 ** ks.length; m++) {
    const t = {};
    let q = m,
      v = 0;
    for (const k of ks) {
      t[k] = q % 4;
      q >>= 2;
      v += Math.min(t[k], 2.2) * W[k] - (S.cus?.[k] && !t[k] ? 4 : 0);
    }
    if (v <= bv) continue;
    const w = weigh(S, c, i, t);
    if (w[0] >= 0 && w[1] >= 0) {
      best = t;
      bv = v + Math.min(1, Math.min(...w)) * 0.3;
    }
  }
  return best;
};
/* what each of them would have a year from now, if this is an ordinary year. It plays the year out and looks */
let ahead9 = {};
const ahead = (i, t) => {
  const key = `${S.t}|${Object.values({ ...S.terms, ...t }).join("")}|${S.q.length}`;
  if (ahead9.key === key) return ahead9.v;
  const { r, ...o } = S;
  const n = JSON.parse(JSON.stringify(o));
  n.r = rng(n);
  bind5(n);
  Object.assign(n.terms, t);
  n.pact[i].on = true;
  n.pact[i].till = 0;
  n.ask = null;
  n.out = null;
  for (const p of n.ppl) p.i = 0;
  n.pop = [];
  n.lat = [];
  n.due = 1e9;
  n.omen = "";
  n.fate = { ...n.fate, y: 9999, on: 0, at: [9e3, 9e3, 9e3, 9e3] };
  n.path = 0;
  n.world = 0;
  const sick = n.soft;
  n.soft = {};
  for (const k in sick) n.soft[k] = 0;
  n.lastAsk = n.t + 999;
  n.tabY = year(n) + 1;
  for (let q = 0; q < TICKS; q++) {
    if (n.t % TICKS === 0) {
      step(n);
      n.sky = "fair";
      n.clim = 1;
    } else step(n);
    n.ask = null;
    n.table = null;
    if (n.over) break;
  }
  ahead9 = { key, v: n };
  return n;
};
const look9 = (i) => {
  const [a, b] = PAIRS[i],
    n = ahead(i, draft.t),
    G = [
      ["Food", (Q, z) => Q.fd[z]],
      ["Timber", (Q, z) => (i === 1 ? Q.Rw[z] : null)],
      ["Lumber", (Q, z) => Q.Tz[z]],
      ["Iron", (Q, z) => Q.Iz[z]],
      ["Ore", (Q, z) => (z === 0 ? Q.om || 0 : z === 1 && i === 0 ? Q.or : null)],
      ["Tools", (Q, z) => (z === 1 ? null : Q.tl[z] * 100)],
    ].filter(([, f]) => f(S, a) != null || f(S, b) != null),
    cell = (f, z) => {
      const x = f(S, z),
        y = f(n, z);
      return x == null
        ? "<td></td>"
        : `<td class="${y < x * 0.8 - 1 ? "bad" : y > x * 1.1 + 1 ? "good" : ""}">${Math.round(x)} → ${Math.round(y)}</td>`;
    };
  return `<table class="acc fx led"><thead><tr><th>A year from now</th><th>${LEVELS[a]}</th><th>${LEVELS[b]}</th></tr></thead><tbody>${G.map(([g, f]) => `<tr><th>${g === "Tools" ? "Tools, of 100 needed" : g}</th>${cell(f, a)}${cell(f, b)}</tr>`).join("")}</tbody></table><p class="dim" style="margin:0 0 6px;font-size:14.5px">If it is an ordinary year and nothing goes wrong.</p>`;
};
let round9 = null;
const free9 = (i) => !PAIRS[i].some((z) => S.lost[z]) && (round9 ? !round9[i] : !wait(i));
const table = (i, keep) => {
  if (!keep) {
    draft = { i, t: Object.fromEntries(mine(i).map((k) => [k, S.pact[i].on ? S.terms[k] : 0])), tried: 0 };
  }
  const [a, b] = PAIRS[i],
    c = count(S),
    V = [0, 1].map((q) => voice9(c, i, draft.t, q)),
    v = V.map((x) => x[1].v),
    ok = v[0] >= 0 && v[1] >= 0,
    top = keep ? $("#veil section")?.scrollTop || 0 : 0,
    same = mine(i).every((k) => draft.t[k] === S.terms[k]) && S.pact[i].on;
  const say = (z, q) =>
    `<div class="vo${v[q] >= 0 ? " y" : ""}" style="--c:${COL[z]}"><b>${LEVELS[z]}</b><small>${S.lead[z].n}</small><div class="mt"><i style="${v[q] >= 0 ? `left:50%;width:${Math.max(3, Math.min(50, v[q] * 9))}%` : `right:50%;width:${Math.max(3, Math.min(50, -v[q] * 9))}%;background:var(--red)`}"></i><u></u></div><p>“${V[q][0]}”</p></div>`;
  const row = (k) => {
    const n = S.kept9?.[k] || 0,
      cu = S.cus?.[k];
    return `<div class="tm9"><p>${FLOW[k][2]}${cu ? ' <span class="good">custom</span>' : n > 2 ? ` <span class="dim">kept ${n} of 15 years</span>` : ""}</p>${NOTE[k] ? `<p class="dim nt">${NOTE[k]}</p>` : ""}<div class="tabs">${AMT.map(
      (m, q) => {
        const w = draft.t[k] === q ? null : weigh(S, c, i, { ...draft.t, [k]: q });
        return `<button type="button" data-amt="${k},${q}" class="${w && w[0] >= 0 && w[1] >= 0 ? "ok9" : ""}" aria-pressed="${draft.t[k] === q}">${m}</button>`;
      },
    ).join(
      "",
    )}</div>${cu && !draft.t[k] ? '<p class="bad nt">This ends a custom. They will not forget it.</p>' : ""}</div>`;
  };
  const give = (z) => {
    const l = mine(i).filter((k) => FLOW[k][0] === z);
    return l.length ? `<h3 class="lev" style="--c:${COL[z]}">The ${LEVELS[z]} give</h3>${l.map(row).join("")}` : "";
  };
  veil(
    `${`<div class="lvt pr9">${PAIRS.map(([x, y], q) => `<button type="button" data-table="${q}" aria-pressed="${q === i}" ${free9(q) || q === i ? "" : "disabled"}>${LEVELS[x].slice(0, -5).replace("High", "High").replace("Mid", "Mid").replace("Low", "Low")}, ${LEVELS[y].slice(0, -5).toLowerCase()}${round9?.[q] ? " ✓" : ""}</button>`).join("")}</div>`}<div class="top9"><div class="two9">${say(a, 0)}${say(b, 1)}</div></div><button type="button" class="slim" data-suit>Ask what they would both take</button><p class="dim nt" style="margin:4px 0 0">${draft.tried === 2 ? "There is nothing they would both shake on today. A promise might help, or making amends." : draft.tried === 1 ? `Fair to these two. Nobody asked the ${LEVELS[3 - a - b]}.` : "A thick edge means they would both still shake on it."}</p>${give(a)}${give(b)}${look9(i)}${[
      a,
      b,
    ]
      .map((z, q) => {
        if (v[q] >= 0 || v[q] < -1.9 || (S.sweet[z] || 0) > S.t || S.prom.length > 5) return "";
        draft.pre ??= {};
        const p = (draft.pre[z] = offer5(S, z) || 0);
        return p
          ? `<button type="button" class="opt" data-sweet="${z}"><b>Promise the ${LEVELS[z]} something</b><span>${p.kind === "pol" ? cap9(p.t) : `${cap9(p.t)}, by year ${year(S) + (p.yrs || 4)}`}. It would help them say yes. They will hold you to it</span></button>`
          : "";
      })
      .join(
        "",
      )}<p class="dim nt">Anything kept up for 15 years becomes custom. It is easier to agree to after that, and food and timber keep moving even when they are not speaking.</p><div class="act2 st9" style="display:grid;gap:8px"><button type="button" data-leave9>${same || !round9 ? "Leave it" : "Leave it as it was"}</button><button type="button" class="main" data-shake ${ok ? "" : "disabled"}>${ok ? "Shake on it" : `${v[0] < 0 && v[1] < 0 ? "Neither would" : v[0] < 0 ? `The ${LEVELS[a]} will not` : `The ${LEVELS[b]} will not`}`}</button></div>${round9 ? "" : X.replace('class="x"', 'class="x" style="top:14px"')}`,
    "table",
  );
  $("#veil section").scrollTop = top;
};
/* once everybody has said what they want, they may as well go through what they send each other */
const nextT = () => {
  const q = [0, 1, 2].find((x) => free9(x));
  if (q == null) {
    round9 = null;
    shut();
    draw();
  } else table(q);
};
const startR = () => {
  round9 = [0, 0, 0];
  nextT();
};
