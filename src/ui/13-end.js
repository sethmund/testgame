const end = () => {
  const calm = PAIRS.map((_, i) => state(i).g),
    worst = Math.max(...calm),
    G5 = CAUSES.map((_, k) => S.G.reduce((a, x) => a + x.reduce((q, g) => q + g[k], 0), 0)),
    how =
      S.over === "outed"
        ? `The ${S.lost
            .map((v, z) => (v ? LEVELS[z] : 0))
            .filter(Boolean)
            .join(
              " and the ",
            )} went their own way. ${fmt(S.ppl.length)} people still live here. None of them are asking you.`
        : S.over === "split"
          ? "Three places, and three walls. Their children will ask what the bridges were for."
          : S.over === "empty"
            ? "The river goes on without them."
            : S.over === "husk"
              ? "There are more doors than people. Nobody has counted either for some time."
              : worst < 16
                ? "They have mostly stopped saying which level they are from."
                : worst < 50
                  ? "Three neighbors. They count what they send and they count what comes back."
                  : `They still share a river. It is ${CAUSES[G5.indexOf(Math.max(...G5))].toLowerCase()} they would tell you about, if you asked.`,
    T = S.tally,
    D = [
      ["Old age, or their time", T.age],
      ["Before they were grown", T.child],
      ["Hunger", T.hunger],
      ["What was always going round", T.soft],
      ["What came for everybody", T.hard],
      [FATE[S.fate.k].n, T.great || 0],
      ["Drowned", T.flood],
      ["Froze in the Highlands", T.cold || 0],
      ["In the mine", T.mine || 0],
      ["In a fire", T.fire || 0],
      ["At each other’s doors", T.fight || 0],
    ].filter((d) => d[1]),
    all = D.reduce((a, d) => a + d[1], 0) || 1,
    mx = Math.max(...D.map((d) => d[1]), 1),
    pk = S.hist.reduce(
      (a, h, i) => {
        const n = h[0] + h[1] + h[2];
        return n > a[0] ? [n, i] : a;
      },
      [0, 0],
    ),
    big = S.marks.filter((o) => o.share > 0.01);
  veil(
    `<div id="end"><h2>${S.over === "stood" ? (S.win === "known" ? "They know what it was" : `They came through ${FATE[S.fate.k].n.toLowerCase()}${S.win === "both" ? ", and they know what the rest of it was" : ""}`) : S.over === "husk" ? `${FATE[S.fate.k].n}, and what it left` : S.over === "outed" ? `They stopped asking you, year ${year(S)}` : S.over === "split" ? `Three canyons, year ${year(S)}` : `Empty by year ${year(S)}`}</h2><p>${S.over === "stood" || S.over === "husk" ? `${fmt(S.ppl.length)} people live in ${nm9()}. ` : ""}${fmt(T.born)} were born, and ${fmt(T.came)} came in off the road. The most there ever were was ${fmt(pk[0])}, in year ${Math.floor(pk[1] / TICKS) + 1}.</p><p>${S.win === "known" ? `Both of the things that kept coming back have a name now, and neither of them will be back. ` : ""}${how}</p>${S.win === "known" ? '<button type="button" class="opt" data-stay><b>Keep going</b><span>They still say something is coming</span></button>' : ""}${whyHtml()}<p>${((k, b) => (k + b ? `You gave your word ${k + b} time${k + b > 1 ? "s" : ""}, and kept it ${k === k + b ? "every time" : k ? `${k} of them` : "never"}. ` : ""))(S.deeds.filter((d) => /^You kept/.test(d.t)).length, S.deeds.filter((d) => /^You broke/.test(d.t)).length)}${S.breaks ? `Treaties were broken in anger ${S.breaks === 1 ? "once" : S.breaks === 2 ? "twice" : `${S.breaks} times`}.` : S.cut ? "No treaty was broken in anger." : "No treaty was ever broken."}${S.cut ? ` ${S.cut === 1 ? "One ended" : `${S.cut} ended`} because a level had stopped listening to you.` : ""}</p><div style="margin:12px 0 4px">${LEG}${chart(356, 190, 1)}</div>${
      S.built || S.done.length
        ? `<h3 style="font-size:21px;margin-top:12px">What they built</h3><ul class="rows">${KINDS.filter(
            (k) => S.B[k] && MANY[k],
          )
            .map((k) => `<li><span>${MANY[k]}</span><span>${S.B[k]}</span></li>`)
            .join(
              "",
            )}${S.done.map((d) => `<li><span>${WAY[d.k].n}</span><span class="dim">Year ${d.y}</span></li>`).join("")}</ul><p>They sawed ${fmt(S.led.reduce((a, q) => a + q.t[0], 0))} loads of lumber and made ${fmt(S.led.reduce((a, q) => a + q.i[0], 0))} of iron. ${Math.round(100 * S.wood)}% of the woods are still standing.</p>`
        : ""
    }${S.sg ? `<h3 style="font-size:21px;margin-top:12px">What they could see from the gate</h3>${SIGNS.map((k) => `<p style="margin:8px 0 0${k === S.fate.k ? ";color:var(--red)" : ""}">${VIEW9[k].n}</p>${notch9(k)}`).join("")}` : ""}${S.over === "husk" && S.fate.short ? `<p style="margin-top:12px">What they wish they had seen to first: ${S.fate.short.toLowerCase()}.</p>` : ""}<h3 style="font-size:21px;margin-top:12px">How they died</h3><ul class="rows">${D.map((d) => `<li style="display:block"><div style="display:flex;justify-content:space-between"><span>${d[0]}</span><span>${fmt(d[1])}, ${Math.round((100 * d[1]) / all)}%</span></div><div style="height:7px;margin-top:4px;width:${(100 * d[1]) / mx}%;background:var(--ink)"></div></li>`).join("")}</ul>${big.length ? `<h3 style="font-size:21px;margin-top:16px">What came for everybody</h3><ul class="rows">${big.map((o) => `<li style="display:block"><div style="display:flex;justify-content:space-between"><span>Year ${Math.floor(o.y)}, ${HARD[o.k].n}</span><span>${fmt(o.dead)} dead</span></div><p class="dim" style="margin:0;font-size:15px">${Math.round(o.ill * 100)}% caught it, ${Math.round((100 * o.dead) / Math.max(1, o.sick))}% of those died${o.apart > 0.6 ? ", and the sick had somewhere to go" : ""}</p></li>`).join("")}</ul>` : ""}<h3 style="font-size:21px;margin-top:16px">What it was</h3><ul class="rows">${Object.keys(
      HARD,
    )
      .filter((k) => S.hardT[k])
      .map(
        (k) =>
          `<li style="display:block"><b style="font-weight:400">${HARD[k].n}</b><p class="dim" style="margin:0;font-size:15px">${HARD[k].how} ${fmt(S.hardT[k].sick)} ill, ${fmt(S.hardT[k].dead)} dead, over ${S.hardT[k].n} ${S.hardT[k].n > 1 ? "visits" : "visit"}. ${Math.round((100 * S.hardT[k].dead) / Math.max(1, S.hardT[k].sick))} in every hundred who caught it died.${S.gone[k] ? ` Ended for good in year ${S.gone[k]}.` : ""}</p>${spark2(
            S.epi.map((e) => (e[1][k] || 0) / Math.max(1, e[2])),
            "var(--red)",
            (m, y) => `${Math.round(100 * m)}% of everybody caught it, year ${y}`,
          )}</li>`,
      )
      .join("")}${Object.keys(SOFT)
      .filter((k) => S.soft[k])
      .sort((a, b) => S.softT[b][1] - S.softT[a][1])
      .map(
        (k) =>
          `<li style="display:block"><b style="font-weight:400">${SOFT[k][0]}</b><p class="dim" style="margin:0;font-size:15px">${SOFT[k][2]} About ${fmt(S.softT[k][0])} bouts and ${fmt(S.softT[k][1])} dead.</p>${spark2(
            S.epi.map((e) => e[0][Object.keys(SOFT).indexOf(k)]),
            "var(--ink)",
            (m, y) => `${(100 * m).toFixed(m < 0.1 ? 1 : 0)}% down with it at once, year ${y}`,
          )}</li>`,
      )
      .join("")}</ul>${(() => {
      const n = [
        ...Object.keys(HARD)
          .filter((k) => !S.hardT[k])
          .map((k) => HARD[k].n),
        ...Object.keys(SOFT)
          .filter((k) => !S.soft[k])
          .map((k) => SOFT[k][0]),
      ];
      return n.length
        ? `<p>This canyon never saw ${n.length > 1 ? `${n.slice(0, -1).join(", ")} or ${n[n.length - 1]}` : n[0]}. Another one might.</p>`
        : "";
    })()}<button type="button" class="opt" data-new style="text-align:center;margin-top:16px"><b>Begin again</b></button></div>`,
    "end",
  );
};
