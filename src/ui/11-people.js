const tally2 = () => {
  const c = count(S),
    bed = Math.max(0, c.z[1] - S.beds[1]),
    pc = (v) => `${Math.round(v * 100)}%`;
  veil(
    `<h2>The count</h2><table class="tab"><thead><tr><th></th>${LEVELS.map((l) => `<th>${l}</th>`).join("")}</tr></thead><tbody><tr><th>How far they trust you</th>${[0, 1, 2].map((z) => `<td${S.stand[z] < 32 ? ' class="bad"' : ""}>${Math.round(S.stand[z])}%</td>`).join("")}</tr><tr><th>People</th>${c.z.map((n) => `<td>${fmt(n)}</td>`).join("")}</tr><tr><th>Of an age to work</th>${c.w.map((n) => `<td>${fmt(n)}</td>`).join("")}</tr><tr><th>In turf, shacks or huts</th>${S.shsh.map((v, z) => `<td${z === 1 && v > 0.3 ? ' class="bad"' : ""}>${pc(v)}</td>`).join("")}</tr><tr><th>Day spent walking</th>${S.walk.map((v) => `<td${v > 22 ? ' class="bad"' : ""}>${Math.round(v)}%</td>`).join("")}</tr><tr><th>Too sick to work</th>${[
      0, 1, 2,
    ]
      .map((z) => {
        const v = Math.min(1, S.load[z] * 1.15 + (S.ill3 || [0, 0, 0])[z] / Math.max(8, c.z[z]));
        return `<td${v > 0.2 ? ' class="bad"' : ""}>${pc(v)}</td>`;
      })
      .join(
        "",
      )}</tr><tr><th>Months of food</th>${[0, 1, 2].map((z) => `<td${months(S, c, z) < 2 ? ' class="bad"' : ""}>${months(S, c, z).toFixed(0)}</td>`).join("")}</tr><tr><th>Tools they need</th>${S.tl.map((v) => `<td${v < 0.5 ? ' class="bad"' : ""}>${pc(Math.min(1, v))}</td>`).join("")}</tr></tbody></table><h3 style="font-size:21px;margin-top:16px">The works</h3><p style="margin-top:2px"${S.held && S.held !== "nothing" ? ' class="bad"' : ' class="dim"'}>${S.held === "the sick" ? "Too many of them are ill to keep the fires in." : S.held && S.held !== "nothing" ? `Short of ${S.held}.` : (S.strain ?? 1) < 0.9 ? "They have promised more than they can make." : "They have what they need."}</p>${[
      ["Ore", S.ob ?? 1],
      ["Timber to burn", S.tb ?? 1],
      ["Saws", Math.min(1, S.sawn ?? 1)],
      ["What they turn out", Math.min(1, S.made1 ?? 1)],
      ["Banks and drains", S.bank],
    ]
      .map(
        ([n, v]) =>
          `<div class="gr"><div style="display:flex;justify-content:space-between"><span>${n}</span><span>${pc(v)}</span></div><i><b style="width:${Math.round(v * 100)}%"></b></i></div>`,
      )
      .join(
        "",
      )}<h3 style="font-size:21px;margin-top:16px">The land</h3><ul class="rows"><li><span>Lowland woods</span><span${S.wood < 0.45 ? ' class="bad"' : ""}>${pc(S.wood)}</span></li><li><span>High pines</span><span${S.high < 0.35 ? ' class="bad"' : ""}>${pc(S.high)}</span></li><li><span>The lake</span><span${S.lake < 0.4 ? ' class="bad"' : ""}>${S.lake > 0.9 ? "full" : pc(S.lake)}</span></li><li><span>Hands wanted in the city</span><span>${fmt(S.want || 0)}</span></li><li><span>Without a bed</span><span${bed > c.z[1] * 0.12 ? ' class="bad"' : ""}>${fmt(bed)}</span></li><li><span>State of repair</span><span${S.cond < 0.7 ? ' class="bad"' : ""}>${pc(S.cond)}</span></li><li><span>Beds for the sick</span><span>${fmt(S.far)}</span></li><li><span>Harvest lost to fouled ground</span><span${S.sour + S.slag > 0.12 ? ' class="bad"' : ""}>${pc(S.sour + S.slag)}</span></li><li><span>What they say of us on the road</span><span${S.name < 0.4 ? ' class="bad"' : ""}>${S.name > 0.8 ? "go there" : S.name > 0.55 ? "maybe" : S.name > 0.3 ? "be careful" : "keep walking"}</span></li></ul>${X}`,
    "fam",
  );
};
const past = () =>
  veil(
    `<h2>What has happened</h2><ul class="rows">${
      S.news
        .slice(-24)
        .reverse()
        .map(
          (n) =>
            `<li><span${n.kind === "bad" ? ' class="bad"' : n.kind === "good" ? ' class="good"' : ""}>${n.text}</span><span class="dim" style="white-space:nowrap">Year ${n.y}</span></li>`,
        )
        .join("") || "<li>Nothing yet</li>"
    }</ul>${X}`,
    "past",
  );
const DOT = (z) => (z == null || z === "" ? "" : ` style="--c:${COL[z]}" class="evt"`);
const ground = () =>
  `<ul class="rows">${S.tr
    .map((k) => GROUND[k] || LUCK[k])
    .map(
      (g, i) =>
        `<li style="display:block"><b style="font-weight:400${i < 2 ? ";color:var(--red)" : ""}">${g[2]}</b><p class="dim" style="margin:0;font-size:15px">${g[3]}</p></li>`,
    )
    .join("")}</ul>`;
const nm9 = () => (S.nm || "Foulground").replace(/[<>&"]/g, "");
const known = () => {
  const F = S.fate,
    c = count(S),
    H = S.heard;
  return `<h2>${nm9()}</h2><p class="dim">Year ${year(S)}</p><h2 style="font-size:24px">What they know</h2>${
    H.length
      ? `<ul class="rows">${[...H]
          .reverse()
          .map(
            (h) => `<li style="display:block"><span class="dim">Year ${h.y}</span><p style="margin:0">${h.t}</p></li>`,
          )
          .join("")}</ul>`
      : '<p class="dim">Nothing yet. They have only just got here.</p>'
  }${F.said > 1 && !F.done ? `<button type="button" class="opt" data-coming><b>${FATE[F.k].n}</b><span class="bad">${F.on ? "It is here." : when9(S)} ${readyIn(S, c)}</span></button>` : ""}<h3 style="font-size:21px;margin-top:10px">What they can see from the gate</h3><div class="see9 three">${SIGNS.map((q) => `<button type="button" data-sign="${q}">${SIGN(q, lev9(S, q))}<span>${VIEW9[q].n}</span></button>`).join("")}</div><h3 style="font-size:21px;margin-top:10px">This place</h3>${ground()}${deeds()}`;
};
const comers = (a) => {
  const c = count(S),
    row = (z) => {
      const f = fits9(S, c, z);
      return `<button type="button" class="opt" data-ans="${z}" style="border-left:6px solid ${COL[z]}"><b>${LEVELS[z]}</b><span><span class="${f.bed < a.n ? "bad" : "good"}">${f.bed ? `${fmt(f.bed)} beds free` : "No beds free"}</span>, <span class="${f.work < a.n * 0.35 ? "bad" : "good"}">${f.work ? `work for ${fmt(f.work)} more` : "no work for more"}</span>, <span class="${f.mo < 3 ? "bad" : ""}">${f.mo < 1 ? "nothing to eat" : `${f.mo.toFixed(0)} months of food`}</span>. ${fmt(c.z[z])} live there, and trust you ${Math.round(S.stand[z])}</span></button>`;
    };
  veil(
    `<h2>${a.h}</h2><p><b style="font-weight:400" class="said">${fmt(a.n)}</b> of them. ${ROAD9[a.say]}</p><p>Where should they go? Whoever takes them in will grumble, and more so if there is nowhere to put them.</p>${[0, 1, 2].map(row).join("")}<button type="button" class="opt" data-ans="3"><b>Some to each</b><span>About ${Math.floor(a.n / 3)} to every level. Everybody grumbles a little</span></button><button type="button" class="opt" data-ans="4"><b>Send them back</b><span>They will tell people. Fewer will come after this</span></button>`,
    "ask",
  );
};
