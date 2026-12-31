let tabZ = 1,
  more = 0,
  going = false;
const cost9 = (k) => {
  if (!BUILD[k]) return "Only hands";
  if (k === "grave") return "Only spades";
  const q = cost(S, k);
  return [
    [q.t, "lumber", S.Tz[BUILD[k].z]],
    [q.i, "iron", S.Iz[BUILD[k].z]],
  ]
    .filter((v) => v[0])
    .map(([n, w, have]) => `<span${have < n ? ' class="bad"' : ""}>${n} ${w}</span>`)
    .join(", ");
};
const SHORT9 = {
  mine: "Work for 25",
  saw: "48 lumber a year",
  far: "Beds for 40 sick",
  bath: "For 8 barracks",
  mkt: "For 14 barracks",
  hall: "Schemes go faster",
  cist: "Water for a dry year",
  hearth: "Warmth for 110",
  levee: "Floods take less",
  smoke: "Food that keeps",
  grave: "Room for 240, from every level",
  yard: "Room for 40 lumber",
  yd0: "Room for 40 lumber",
  yd1: "Room for 40 lumber",
  store: "Room for 20",
  st0: "Room for 20",
  st2: "Room for 20",
  gran: "Room for 200 people",
  cabin: "Beds for 25",
  barr: "Beds for 50",
  stilt: "Beds for 40",
  works: "Iron, and tools for 150",
  farm: "Work for 33",
  camp: `${CAMP} timber a year, room for 30`,
  clear: `${CAMP * CLEAR} loads a year, ${FELL} years`,
};
// what this level is asking for, in its own words
const wants = (z, c) => {
  const o = [];
  for (const k of KINDS) {
    const q = BUILD[k];
    if ((k === "grave" ? !S.un.grave : q.z !== z || !S.un[k]) || waiting(S, k) || locked(S, k)) continue;
    let why =
      k === "grave"
        ? S.pol.dead === 0 && !roomG(S).length
          ? `${Math.round(S.loose || 0)} people are waiting for a place in it`
          : ""
        : q.well
          ? ""
          : lack(k, c);
    if (q.home && S.empty[z] > 24 && !(S.shk[z] > c.z[z] * 0.25 + 8)) why = "";
    if (q.well) {
      const n = S.P.filter((p) => p.k === HOME[z] && !p.cv && p.w > 13).length;
      if (n) why = `${n} ${n > 1 ? "buildings are" : "building is"} a long walk from work with no well`;
    }
    if (why) o.push([k, why]);
  }
  return o.slice(0, 3);
};
const pickTab = () => {
  const c = count(S),
    l = [1, 2, 0].filter((z) => wants(z, c).length);
  return l.includes(tabZ) || !l.length ? tabZ : l[0];
};
/* one level at a time: what they are asking for first, then everything else, small */
const soon9 = (y) => {
  const m = Math.max(1, Math.ceil(y * 12));
  return m < 12 ? `${m} month${m > 1 ? "s" : ""}` : m < 18 ? "about a year" : `about ${Math.round(m / 12)} years`;
};
// what a thing in the queue is doing, or what it is waiting for
const state9 = (o) => {
  const z = BUILD[o.k].z,
    C = o.C || cost(S, o.k);
  if (o.paid)
    return o.rt ? [`${soon9((1 - o.p) / o.rt)} to go`, "on"] : ["Half built. The crew is on something else", ""];
  if (o.wait === "iron" || o.wait === "lumber") {
    const g = o.wait === "iron" ? "i" : "t",
      have = g === "i" ? S.Iz[z] : S.Tz[z],
      n = Math.max(1, Math.ceil(C[g] - have));
    return [
      C[g] > (g === "i" ? capI : capT)(S, z)
        ? `Takes ${C[g]} ${o.wait}, and there is nowhere to keep that much`
        : `Needs ${n} more ${o.wait}${((v) => (v == null ? "" : v < C[g] * 0.12 ? ", and hardly any is coming in" : `. About ${Math.round(v)} a year comes in`))(S.ac1 ? Object.values(S.ac1[z][g]).reduce((a, b) => a + Math.max(0, b), 0) : null)}`,
      "bad",
    ];
  }
  if (o.wait === "first") {
    const f = kept9(S, z);
    return [f ? `Waiting. First in line: ${nameOf(f.o.k).toLowerCase()}` : "Waiting its turn", ""];
  }
  if (o.wait === "turn") return ["Letting something ahead of it save up", ""];
  if (o.wait === "lost") return [`The ${LEVELS[z]} are not listening`, "bad"];
  return ["Waiting for a crew", ""];
};
const queue9 = (z, c) => {
  const L = S.q.map((o, i) => [o, i]).filter(([o]) => BUILD[o.k].z === z);
  if (!L.length) return "";
  const n = crewsOf(c, z),
    full = going || L.length < 4,
    show = full ? L : L.slice(0, 3);
  return `<div class="queue"><p class="dim">${L.length} to build, and ${n === 1 ? "one crew" : `${n} crews`} to do it.</p>${show
    .map(([o, i], j) => {
      const [t, k] = state9(o),
        C = o.C || cost(S, o.k);
      return `<div class="job${o.paid ? " on" : ""}"><span class="jp">${signOf(o.k)}</span><span class="jt"><b>${nameOf(o.k)}</b><small${k === "bad" ? ' class="bad"' : ""}>${t}</small>${o.paid ? `<i class="prog"><b style="width:${Math.round(o.p * 100)}%"></b></i>` : `<small>${[C.t ? `${C.t} lumber` : "", C.i ? `${C.i} iron` : ""].filter(Boolean).join(", ")}</small>`}</span>${!o.paid && L.length + (S.pj[z].on ? 1 : 0) > 1 ? `<button type="button" class="un f9" data-first9="${i}" aria-pressed="${!!o.first}" aria-label="Build it first">${o.first ? "First" : "▲"}</button>` : ""}<button type="button" class="un" data-undo="${i}" aria-label="Stop building this">×</button></div>`;
    })
    .join(
      "",
    )}${L.length > 3 ? `<button type="button" class="going" data-going>${full ? "Fewer" : `${L.length - 3} more`}</button>` : ""}</div>`;
};
const site = (o) => {
  const [t, k] = state9(o),
    i = S.q.indexOf(o);
  veil(
    `<h2>${nameOf(o.k)}</h2><p${k === "bad" ? ' class="bad"' : ""}>${t}.</p>${o.paid ? `<div class="meter"><b style="width:${Math.round(o.p * 100)}%"></b></div>` : line9(BUILD[o.k].z)}<div class="act2" style="grid-template-columns:1fr 1fr">${o.paid ? `<button type="button" class="main" data-shut>Leave it</button>` : `<button type="button" data-first9="${i}" aria-pressed="${!!o.first}">${o.first ? "No longer first" : "Build it first"}</button>`}<button type="button" data-undo="${i}">Stop building it</button></div>${o.paid ? "" : `<p class="dim">${o.first ? "Nothing else up there gets the lumber or iron this needs until it has it.".replace("up there", ["up there", "in the city", "down there"][BUILD[o.k].z]) : "Built first, it gets lumber and iron ahead of everything else on this level, a major build too."}</p>`}`,
    "thing",
  );
};
const build = (z = tabZ) => {
  tabZ = z;
  const c = count(S);
  for (const k in S.new9) if (BUILD[k]?.z === z) S.new9[k]++ > 2 && delete S.new9[k];
  const top = open === "build" ? $("#veil section")?.scrollTop || 0 : 0,
    W9 = wants(z, c),
    has9 = W9.map((w) => w[0]),
    rest = [
      ...KINDS.filter((k) => (k === "grave" || BUILD[k].z === z) && S.un[k] && !has9.includes(k)),
      ...(z === 2 ? ["clear"] : []),
    ],
    name = (k) => nameOf(k),
    off = (k) => (k === "clear" ? (S.lost[2] ? 1 : 0) : noBuild(S, k)),
    openAll = more || !W9.length,
    lost = S.lost[z];
  veil(
    `<h2>Build</h2><div class="lvt">${LEVELS.map((n, q) => `<button type="button" data-lev="${q}" aria-pressed="${z === q}"${wants(q, c).length ? ' class="dot"' : ""}>${n}</button>`).join("")}</div><p class="yard">${`Their own: ${z === 1 ? `${fmt(Math.floor(S.Rw[1]))} timber to saw, ` : ""}${fmt(Math.floor(S.Tz[z]))} of ${capT(S, z)} lumber, ${fmt(Math.floor(S.Iz[z]))} of ${capI(S, z)} iron.`} <button type="button" class="inl" data-acc="${z}">Where it goes</button>${S.cond < 0.6 ? ' <span class="bad">Everything wants mending.</span>' : ""}</p>${queue9(z, c)}${S.pj[z].on || (S.pj[z].v > 0 && S.pj[z].v < 1) ? bigCard(z) : ""}${lost ? `<p class="bad">The ${LEVELS[z]} are not listening to you.</p>` : ""}${W9.length ? `<div class="wants">${W9.map(([k, why]) => `<button type="button" data-put="${k}" ${off(k) ? "disabled" : ""}>${signOf(k)}<span><b>${name(k)}</b>${why}<small>${cost9(k)}</small></span></button>`).join("")}</div>` : ""}${openAll ? `<div class="tiles">${rest.map((k) => `<button type="button" data-put="${k}" ${off(k) ? "disabled" : ""}>${signOf(k)}${S.new9?.[k] ? '<i class="new">New</i>' : ""}<b>${name(k)}</b>${BUILD[k] && locked(S, k) ? `<small>${locked(S, k)}</small>` : `${BUILD[k]?.well ? "For four homes" : SHORT9[k]}<small>${cost9(k)}</small>`}</button>`).join("")}</div>` : '<button type="button" class="slim" data-more>Something else</button>'}${S.pj[z].on || (S.pj[z].v > 0 && S.pj[z].v < 1) ? "" : bigCard(z)}${X}`,
    "build",
  );
  $("#veil section").scrollTop = top;
};
const YRS = (n) => (n <= 1 ? "about a year" : `${n} years`),
  leftY = (g) => Math.max(1, Math.ceil((g.till - S.t) / TICKS)),
  seen = () => {
    const c = count(S);
    for (const k in SCHEMES) if (!S.seen[k] && SCHEMES[k].when(S, c)) S.seen[k] = S.t || 1;
    return Object.keys(SCHEMES).filter((k) => S.seen[k]);
  };
const schLine = () => {
  const n = idle();
  return n ? `${n} ${n > 1 ? "things" : "thing"} nobody has decided` : "Nothing waiting to be decided";
};
const doneWay = (id) => SCHEMES[id].w.find((w) => has(S, w[0])),
  idle = () => seen().filter((id) => !doneWay(id)).length;
/* how a decision is going: what it does for them, what it does to them */
const going9 = (k) => {
  const a = age9(S, k),
    g = gd(S, k),
    h = hm(S, k),
    bar = (n, v, bad, w) =>
      `<div class="gr"><div style="display:flex;justify-content:space-between"><span>${n}</span><span class="${bad ? "bad" : "dim"}">${w}</span></div><i><b style="width:${Math.round(Math.min(1, v) * 100)}%${bad ? ";background:var(--red)" : ""}"></b></i></div>`,
    end = QUICK[k] ? a >= 30 : a >= 25;
  return `<span class="dim" style="display:block;margin-top:3px">Year ${year(S) - Math.floor((S.t - (S.at9?.[k] ?? S.t)) / TICKS)}. ${QUICK[k] ? "The quick way" : "The slow way"}</span>${bar("What it does for them", g / 1.4, 0, end ? (QUICK[k] ? "as little as it will" : "as much as it will") : QUICK[k] ? "less every year" : "more every year")}${QUICK[k] ? bar("What it does to them", h / 1.65, 1, end ? "as bad as it gets" : "more every year") : ""}${vsW(k)}`;
};
const ways9 = (w, i) =>
  `<span style="display:block;margin-top:4px;color:var(--ink)">${i ? "Hardly helps at first. Better every year, and nothing goes wrong with it" : "Works at once. Worse every year, and so is what is wrong with it"}.${w[4].length ? ` <span class="bad">The ${w[4].map((x) => LEVELS[x[0]]).join(" and the ")} will hold it against them.</span>` : ""}${vsW(w[0])}</span>`;
const BIGW = [
  [
    ["Ore from the mine", "+20%"],
    ["Timber the stoves burn", "−40%"],
    ["People who freeze", "fewer"],
  ],
  [["Sickness that comes by water, in the city", "−45%"]],
  [
    ["Food from every field", "+18%"],
    ["What a flood takes", "−50%"],
    ["Fields in a dry year", "do better"],
  ],
];
const bigOn = (z) => S.pj[z].was || year(S) >= 45,
  bigSt = (z) => {
    const p = S.pj[z];
    return p.v >= 1
      ? p.r > 0.85
        ? ["Finished, and looked after", ""]
        : [`Rusting for want of iron. ${pct(p.r)} of it still works`, "bad"]
      : p.on
        ? p.short
          ? [
              `${p.kp ? `First in line: ${nameOf(p.kp).toLowerCase()}` : p.sh === p.short ? `Sharing the ${p.short} with what else is waiting` : `Slow for want of ${p.short}`}. ${left8(S, z) > 40 ? "At this rate, nobody will see it finished" : `About ${YRS(Math.max(1, Math.ceil(left8(S, z))))} to go`}`,
              "bad",
            ]
          : [`${YRS(Math.max(1, Math.ceil(left8(S, z))))} to go`, ""]
        : p.v
          ? ["Stopped, part way", "bad"]
          : year(S) < 50
            ? ["Still a drawing. They can start in year 50", "dim"]
            : [PROJ[z].s, "dim"];
  };
const bigCard = (z) => {
  if (!bigOn(z)) return "";
  const p = S.pj[z],
    [t, k] = bigSt(z),
    [l, i] = pjPay(S);
  return `<button type="button" class="opt big9b" data-big="${z}"><small>Major build</small><b>${PROJ[z].n}</b><span${k ? ` class="${k}"` : ""}>${t}</span>${p.v > 0 && p.v < 1 ? `<i class="prog"><b style="width:${Math.round(p.v * 100)}%"></b></i>` : p.v ? "" : `<span class="dim" style="display:block">${l * 2} lumber and ${i * 2} iron a year, for ${YEARSP} years</span>`}</button>`;
};
const big = (z) => {
  const p = S.pj[z],
    [t, k] = bigSt(z),
    [l, i] = pjPay(S),
    done = p.v >= 1,
    off = S.lost[z] || year(S) < 50,
    o = [0, 1, 2].filter((q) => q !== z);
  veil(
    `<h2>${PROJ[z].n}</h2><p>${done ? PROJ[z].done : `${PROJ[z].s}.`}</p><p class="${k}">${k === "dim" && !p.v && year(S) >= 50 ? `Nobody has started it. The ${LEVELS[z]} would need to agree on where to stand.`.replace(" would need to agree on where to stand", " have the drawing") : `${t}.`}</p>${p.v > 0 && p.v < 1 ? `<div class="meter"><b style="width:${Math.round(p.v * 100)}%"></b></div>` : ""}${rows9(done ? "What it does" : "When it is finished", BIGW[z].concat(vsBig(z).map((q) => [...q, -1])))}${rows9(
      done ? "To keep it going" : "What it takes",
      done
        ? [
            ["Iron a year", Math.round(Math.max(1, i * 0.25) * 2)],
            [`The ${LEVELS[z]} have`, `${num(S.Iz[z])} iron`, S.Iz[z] < 0.5 ? 1 : 0],
          ]
        : [
            ["At full pace", `${l * 2} lumber and ${i * 2} iron a year`],
            ...(p.on
              ? [
                  [
                    "Getting",
                    `${Math.round(100 * (p.gt ?? 1))}% of the lumber, ${Math.round(100 * (p.gi ?? 1))}% of the iron`,
                    p.short ? 1 : 0,
                  ],
                ]
              : []),
            [
              p.v ? "Still to pay" : "All of it, about",
              `${Math.ceil(l * YEARSP * 2 * (1 - (p.ft ?? p.v)))} lumber, ${Math.ceil(i * YEARSP * 2 * (1 - (p.fi ?? p.v)))} iron`,
            ],
            ["In store", `${num(S.Tz[z])} lumber, ${num(S.Iz[z])} iron`],
          ],
    )}${p.was ? "" : `<p class="bad">It comes out of their own stores. The ${LEVELS[o[0]]} and the ${LEVELS[o[1]]} will want to know why it was not theirs.</p>`}${done || p.v || p.on ? "" : '<p class="dim">It takes lumber and iron as they come in, before any is traded away. Short of them, it goes slower. It does nothing until all of it is finished, and you can stop part way and go back to it.</p>'}<div class="act2 st9" style="display:grid;gap:8px${done ? ";grid-template-columns:1fr!important" : ""}"><button type="button" data-lev="${z}">Back</button>${done ? "" : `<button type="button" class="${p.on ? "" : "main"}" data-pj="${z}" ${off && !p.on ? "disabled" : ""}>${p.on ? "Stop for now" : p.v ? "Go on with it" : "Start it"}</button>`}</div>${X}`,
    "thing",
  );
};
const schemes = () => {
  const s = seen(),
    row = (id) => {
      const q = SCHEMES[id],
        d = doneWay(id);
      return d
        ? `<div class="opt" style="cursor:default"><b>${d[1]}</b><span>${WAYT[d[0]]}.</span>${going9(d[0])}</div>`
        : `<button type="button" class="opt" data-sch="${id}"><b>${q.n}</b><span>Not decided. Until it is, nothing changes</span></button>`;
    };
  veil(
    `<h2>Schemes</h2><p class="dim">Somebody has to decide how things are done. It costs nothing and it starts at once, but there is no going back on it.</p>${[
      0, 1, 2,
    ]
      .map((z) => {
        const l = s.filter((id) => SCHEMES[id].z === z && !SCHEMES[id].all);
        return `<h3 class="lev" style="--c:${COL[z]}">${LEVELS[z]}</h3>${l.length ? l.map(row).join("") : '<p class="dim">They have not asked for anything yet</p>'}`;
      })
      .join(
        "",
      )}${s.includes("peace") ? `<h3 class="lev" style="--c:var(--red)">All three</h3>${row("peace")}` : ""}${X}`,
    "sch",
  );
};
const own9 = (z) => (z < 0 ? [S.tm, S.ir] : [S.Tz[z], S.Iz[z]]),
  pay9 = (z, C) => {
    const h = own9(z);
    return C[0] + C[1]
      ? `<span style="display:block;margin-top:3px;color:var(--ink)">${[
          ["lumber", 0],
          ["iron", 1],
        ]
          .filter(([, i]) => C[i])
          .map(([n, i]) => `<span${h[i] < C[i] ? ' class="bad"' : ""}>${C[i]} ${n}</span>`)
          .join(", ")}</span>`
      : "";
  },
  line9 = (z) => {
    const h = own9(z);
    return `<p class="have">${z < 0 ? "All three have" : `The ${LEVELS[z]} have`} ${fmt(Math.floor(h[0]))} lumber and ${fmt(Math.floor(h[1]))} iron.</p>`;
  };
const scheme = (id) => {
  const q = SCHEMES[id];
  if (doneWay(id)) return schemes();
  veil(
    `<h2>${q.n}</h2><p>${q.q}</p>${q.w
      .map((w, i) => {
        const b = barred(S, w[0]);
        return `<button type="button" class="opt" data-begin="${w[0]}" ${b ? "disabled" : ""}><b>${w[1]}</b><span>${w[2]}.</span>${b ? `<span class="bad">${b}</span>` : ways9(w, i)}</button>`;
      })
      .join(
        "",
      )}<p class="dim">Whichever it is, they live with it from now on.</p><button type="button" class="opt" data-pol="sch" style="text-align:center"><b>Back</b></button>${X}`,
    "sch",
  );
};
