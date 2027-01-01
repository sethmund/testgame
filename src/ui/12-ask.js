const ask = () => {
  const a = S.ask;
  if (a.k === "table5") {
    picks9 = [];
    return sheet5();
  }
  if (a.k === "road") return comers(a);
  if (a.k === "offer") {
    const q = SCHEMES[a.id];
    veil(
      `<div${DOT(a.z)}><h2>${a.h}</h2><p>${a.p}</p></div>${q.w
        .map((w, i) => {
          const b = barred(S, w[0]);
          return `<button type="button" class="opt" data-ans="${i}" ${b ? "disabled" : ""}><b>${w[1]}</b><span>${w[2]}.</span>${b ? `<span class="bad">${b}</span>` : ways9(w, i)}</button>`;
        })
        .join(
          "",
        )}<p class="dim">Whichever it is, they live with it from now on.</p><button type="button" class="opt" data-ans="2"><b>Not yet</b><span>They go on living with the trouble. It stays under Schemes</span></button>`,
      "ask",
    );
    return;
  }
  if (PICS[a.k]) {
    veil(
      `<div class="pic">${PICS[a.k]()}<h2>${a.h}</h2><p class="q">${a.p}</p><div class="two2">${a.a.map((o, i) => `<button type="button" data-ans="${i}"><b>${o[0]}</b>${o[1].replace("\n", "<br>")}</button>`).join("")}</div></div>`,
      "ask",
    );
    return;
  }
  veil(
    `<h2>${a.h}</h2><p>${a.p}</p>${a.a.map((o, i) => `<button type="button" class="opt" data-ans="${i}"><b>${o[0]}</b><span>${o[1]}</span></button>`).join("")}`,
    "ask",
  );
};
const BECAUSE = [
  "they were hungry",
  "too many of them were always ill",
  "they were burying people",
  "of where they had to live",
  "of what they held against the other two",
  "they had grown tired of being told",
];
const whyHtml = () => {
  const last = [0, 1, 2]
      .filter((z) => S.lost[z])
      .map((z) => S.why.filter((w) => w.z === z).pop())
      .filter(Boolean)
      .sort((a, b) => a.y - b.y),
    before = S.why.length - last.length;
  return last.length
    ? `<h3 style="font-size:21px;margin-top:12px">Why they stopped listening</h3><ul class="rows" style="margin-bottom:8px">${last.map((w) => `<li style="display:block"><span class="bad">The ${LEVELS[w.z]}, year ${w.y}.</span> Mostly because ${w.k.map((k) => BECAUSE[k]).join(", and because ")}.</li>`).join("")}</ul>${before ? `<p class="dim">You had lost a level ${before === 1 ? "once" : `${before} times`} before that, and won it back.</p>` : ""}`
    : "";
};
