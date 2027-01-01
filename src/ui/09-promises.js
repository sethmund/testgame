/* what a thing is worth when the worst comes. Only for what they have reason to think about */
const FEAR = { flood: () => S.wet0 > 0, drought: () => S.dry0 > 0, plague: () => S.marks.length > 0 },
  FNAME = { flood: "In a great flood", drought: "In a great drought", plague: "In a great sickness" },
  fears = () => Object.keys(FEAR).filter((f) => (S.fate.said > 1 ? S.fate.k === f : FEAR[f]()));
const vsOf = (f, go, name) => needs(S, count(S), f).find((q) => q.go === go && (!name || q.n === name));
const p1 = (v) => `+${v * 100 < 9.95 ? (v * 100).toFixed(1).replace(/\.0$/, "") : Math.round(v * 100)}%`;
const per9 = (e, m) => (e >= m * 0.99 ? `${p1(m)} ready, and one is enough` : `${p1(e)} ready each, ${p1(m)} at most`);
const vsB = (k) =>
  fears().flatMap((f) => {
    const each = (go) => {
        const q = vsOf(f, go);
        return q ? [[FNAME[f], per9(q.w / q.want, q.w)]] : [];
      },
      all = (go, t, name) => {
        const q = vsOf(f, go, name);
        return q ? [[FNAME[f], `${t}, ${p1(q.w)} ready`]] : [];
      };
    if (k === "levee" || k === "cist" || k === "smoke" || k === "hearth") return each(k);
    if (k === "far") {
      const q = vsOf(f, "far");
      return q ? [[FNAME[f], per9((q.w * 40) / q.want, q.w)]] : [];
    }
    if (k === "gran") return f === "drought" ? all("gran", "ten months in store") : [];
    if (k === "farm") return f === "drought" ? all("build2", "all of them beside water") : [];
    if (BUILD[k]?.well) return f === "plague" ? all("w1", "one close to three in four") : [];
    if (k === "bath") return f === "plague" ? [[FNAME[f], `a clean city, ${p1(0.15)} ready`]] : [];
    if (k === "stilt" && f === "flood")
      return [
        [FNAME[f], `nobody in huts, ${p1(0.1)} ready`],
        ["", `homes back from the water, ${p1(0.08)} ready`],
      ];
    if (BUILD[k]?.home && f === "plague") return all("barr", "nobody in shacks");
    return [];
  });
const vsS = {
    earth: ["flood", "drought"],
    core: ["flood", "drought"],
    bank: ["flood"],
    legs: ["flood"],
    pipe: ["plague"],
    lined: ["plague"],
  },
  vsW = (k) =>
    fears()
      .filter((f) => (vsS[k] || []).includes(f))
      .map(
        (f) =>
          `${FNAME[f]}, up to ${p1(k === "pipe" || k === "lined" ? 0.15 : f === "flood" ? 0.12 : 0.13)} ready${k === "pipe" || k === "lined" ? ", if it leaves the city clean" : ""}`,
      )
      .map((t) => `<span class="good" style="display:block">${t}</span>`)
      .join("");
const vsBig = (z) =>
  fears().flatMap((f) => {
    const q = vsOf(f, "big" + z);
    return q ? [[FNAME[f], `${p1(q.w)} ready`]] : [];
  });
const vsLine = (k) =>
  vsB(k)
    .map(([n, t]) => `<p class="good" style="margin:0">${n ? `${n}: ` : "And "}${t}.</p>`)
    .join("");
const feel9 = (p) => {
  const k = takes9(S, p);
  return k > 0.8
    ? ["Hardly anybody would live through it", 1]
    : k > 0.5
      ? ["Most of them would die", 1]
      : k > 0.35
        ? ["Too many would die to call it a town", 1]
        : k > 0.15
          ? ["Most of them would live", 0]
          : ["Nearly all of them would live", 0];
};
// what anybody could see by walking about. What it means is for them to work out
const lapsed = () =>
  [
    S.slip && S.slipY ? `Nobody has kept it up since year ${S.slipY}.` : "",
    S.stay ? "There is always somebody in the sick beds." : "",
    ...[0, 1, 2].map((z) =>
      S.shsh[z] > 0.25 && S.shk[z] > 8 ? `${fmt(S.shk[z])} in the ${LEVELS[z]} have nothing better than ${OWN[z]}.` : "",
    ),
  ]
    .filter(Boolean)
    .map((t) => `<p class="bad" style="margin:4px 0 0">${t}</p>`)
    .join("");
const coming = () => {
  const F = S.fate,
    p = F.on ? F.p : ready(S),
    [t, b] = feel9(p);
  veil(
    `<h2>${FATE[F.k].n}</h2><p class="bad">${F.on ? "It is here." : left9()}</p><p>${FATE[F.k].hint[1]}</p><p>${FATE[F.k].hint[2]}</p><div class="rd9"><div class="meter"><b style="width:${Math.round(p * 100)}%"></b></div><div style="display:flex;justify-content:space-between;gap:10px"><b class="said" style="font-weight:400;flex:none">${pct(p)} ready</b><span class="${b ? "bad" : "good"}" style="text-align:right">${t}</span></div></div>${lapsed()}<p class="dim">${F.on ? "There is nothing more to be done about it now." : `What can be built, decided or agreed says for itself what it would be worth. ${F.k === "plague" ? "This wants very nearly all of it." : "It wants most of it."}`}</p>${X}`,
    "coming",
  );
};
const promised = () =>
  veil(
    `<h2>What you promised</h2>${
      S.prom.length
        ? [...S.prom]
            .sort((a, b) => a.due - b.due)
            .map((p) => {
              const left = (p.due - S.t) / TICKS,
                got = p.kind === "build" ? got5(S, p) : 0,
                L = p.kind === "build" ? S.q.filter((o) => o.k === p.k).slice(0, p.n - got) : [],
                short = p.kind === "build" ? p.n - got - L.length : 0,
                can = p.kind === "pay" && held9(S, p.g, p.from) >= p.n;
              return `<div class="evt" style="--c:${COL[p.z]}"><p class="said" style="margin:0">${cap9(what9(p))}</p><p style="margin:0">For the ${LEVELS[p.z]}, by the end of year ${dueY(S, p)}. <span class="${left < 1.2 ? "bad" : "dim"}">${cap9(due9(p))}.</span></p>${p.kind === "build" ? `<div class="pbar">${Array.from({ length: p.n }, (_, i) => `<i class="${i < got ? "f" : i < got + L.length ? "h" : ""}"></i>`).join("")}<span>${got} of ${p.n} finished</span></div>${L.map((o) => `<p class="${state9(o)[1] === "bad" ? "bad" : "dim"}" style="margin:0">One ${o.paid ? "going up" : "on the list"}: ${state9(o)[0][0].toLowerCase()}${state9(o)[0].slice(1)}.</p>`).join("")}${short > 0 ? `<button type="button" class="slim" style="margin-top:6px" data-order9="${p.k}">Build ${short > 1 ? `the first of ${short}` : got + L.length ? "the last one" : "it"}</button>` : ""}` : p.kind === "pay" ? `<button type="button" class="slim" style="margin-top:6px" data-pay="${p.id}" ${can ? "" : "disabled"}>${can ? "Hand it over" : `The ${LEVELS[p.from]} have ${Math.floor(held9(S, p.g, p.from))} of the ${p.n}`}</button>` : `<p class="dim" style="margin:0">${Math.round(S.pj[p.z].v * 100)}% finished.</p><button type="button" class="slim" style="margin-top:6px" data-big="${p.z}">Go and see it</button>`}</div>`;
            })
            .join("")
        : '<p class="dim">Nothing, at the moment.</p>'
    }${((D) =>
      D.length
        ? `<h3 style="font-size:21px;margin-top:16px">Before this</h3>${D.map((d) => `<p class="${d.ok < 0 ? "bad" : "good"}" style="margin:0 0 4px">Year ${d.y}. ${d.t}</p>`).join("")}`
        : "")(
      S.deeds
        .filter((d) => /^You (kept|broke)/.test(d.t))
        .slice(-5)
        .reverse(),
    )}${X}`,
    "prom",
  );
const owed = () =>
  S.prom.length
    ? `<button type="button" class="opt" data-prom style="margin-top:14px"><b>What you promised</b><span>${S.prom.length} still to keep</span></button>`
    : "";
const habits = () => {
  const K = Object.keys(S.hab),
    n = count(S).n;
  return K.length
    ? `<h3 style="font-size:21px;margin-top:16px">What people do anyway</h3>${K.map((k) => {
        const h = HABITS[k];
        return `<button type="button" class="opt" data-hab="${k}"><b>${h[0]}</b><span>Since year ${S.hab[k].y}. About ${Math.max(1, Math.round((h[3] * n) / 100))} ${h[2]} a year${S.hab[k].ok < 0.8 ? ', <span class="bad">and there is not enough of it</span>' : ""}. Touch to make them stop, and be blamed for the next time</span></button>`;
      }).join("")}`
    : "";
};
const deeds = () =>
  S.deeds.length
    ? `<h2 style="font-size:24px;margin-top:12px">What you decided</h2><ul class="rows">${S.deeds
        .slice(-14)
        .reverse()
        .map(
          (d) =>
            `<li style="border-left:4px solid ${COL[d.z] || "var(--ink)"};padding-left:9px;gap:10px"><span style="flex:1 1 0;min-width:0"${d.ok < 0 ? ' class="bad"' : ""}>${d.t}</span><span class="dim" style="white-space:nowrap">Year ${d.y}</span></li>`,
        )
        .join("")}</ul>`
    : "";
