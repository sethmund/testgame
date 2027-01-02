const coming = () => sign(S.fate.on ? S.fate.k : S.sg?.say?.k || "drought");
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
