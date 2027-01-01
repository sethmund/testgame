const fmt = (n) => Math.round(n).toLocaleString("en-US");
const season = (t) => {
  const k = t % TICKS;
  return k < 4 ? "Early dry" : k < 7 ? "Late dry" : k < 14 ? "Rain" : k < 17 ? "Harvest" : "Dry";
};
const niceTop = (v) => {
  for (const k of [40, 60, 80, 100, 150, 200, 300, 400, 600, 800, 1000, 1500, 2000, 3000, 4000, 6000, 8000])
    if (k >= v) return k;
  return 1e4;
};
function chart(w, h, all) {
  const H = S.hist,
    n = H.length,
    span = all ? 120 : Math.max(12, Math.min(120, (n / TICKS) * 1.12)),
    L = 42,
    R = w - 14,
    T = 17,
    B = h - 36,
    X = (y) => L + ((R - L) * y) / span,
    step2 = Math.max(1, Math.ceil(n / 300));
  let top = 20;
  for (let i = 0; i < n; i += step2) top = Math.max(top, H[i][0], H[i][1], H[i][2]);
  top = niceTop(top * 1.06);
  const Y = (v) => B - ((B - T) * v) / top;
  let s = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${n ? `Now ${fmt(H[n - 1][1])} in the Midlands, ${fmt(H[n - 1][2])} in the Lowlands and ${fmt(H[n - 1][0])} in the Highlands` : "Nothing yet"}" font-family="'Libre Caslon Text',Georgia,serif" font-size="13" fill="var(--ink)">`;
  for (const v of [0, top / 2, top])
    s += `<path d="M${L} ${Y(v)}H${R}" stroke="var(--ink)" stroke-opacity="${v ? 0.2 : 0.8}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
  const ev = span <= 15 ? 2 : span <= 30 ? 5 : span <= 60 ? 10 : 20;
  for (let y = 0; y <= span; y += ev) s += `<text x="${X(y)}" y="${h - 3}" text-anchor="middle">${y || ""}</text>`;
  (S.skies || []).forEach((k, i) => {
    const x = X(i),
      ww = Math.max(1.2, X(1) - X(0) - 0.8);
    s += `<rect x="${x.toFixed(1)}" y="${B + 5}" width="${ww.toFixed(1)}" height="9" fill="${k === "drought" ? "var(--dry)" : k === "flood" ? "var(--blue)" : "var(--ink)"}" fill-opacity="${k === "fair" ? 0.1 : 1}"/>`;
  });
  for (const o of S.marks)
    if (o.share > 0.01)
      s += `<path d="M${X(o.y - 1) - 4.5} 3h9l-4.5 8z" fill="var(--red)" fill-opacity="${o.share > 0.1 ? 1 : 0.45}"/>`;
  [2, 0, 1].forEach((z) => {
    let d = "";
    for (let i = 0; i < n; i += step2) d += `${d ? "L" : "M"}${X(i / TICKS).toFixed(1)} ${Y(H[i][z]).toFixed(1)}`;
    if (n) d += `L${X(n / TICKS).toFixed(1)} ${Y(H[n - 1][z]).toFixed(1)}`;
    s += `<path d="${d}" fill="none" stroke="${COL[z]}" stroke-width="${z === 1 ? 2.6 : 2.4}" stroke-linejoin="round" ${z === 0 ? 'stroke-dasharray="7 3"' : ""}/>`;
  });
  return s + "</svg>";
}
let tab = "ppl";
const USE = {
  t: [
    ["Burned", "var(--mid)"],
    ["Building", "var(--low)"],
    ["Mending", "var(--high)"],
    ["Schemes", "var(--dry)"],
  ],
  i: [
    ["Tools", "var(--mid)"],
    ["Building", "var(--low)"],
    ["Mending", "var(--high)"],
    ["Schemes", "var(--dry)"],
  ],
};
const key = (l) =>
  `<div class="legend">${l.map(([n, c, line]) => `<span><i style="background:${c}${line ? "" : ";height:10px;width:10px"}"></i>${n}</span>`).join("")}</div>`;
const OWN = ["turf houses", "shacks", "round huts"],
  OWN1 = ["turf", "shacks", "huts"];
const HOMEN = [
  ["row of cabins", "rows of cabins"],
  ["barracks", "barracks"],
  ["yard of stilt houses", "yards of stilt houses"],
];
function ledger(w, h) {
  const L6 = S.led.filter((_, i) => i < Math.max(1, Math.ceil(S.t / TICKS))),
    n = L6.length,
    span = Math.max(12, Math.min(120, n * 1.12)),
    L = 42,
    R = w - 14,
    T = 12,
    B = h - 20,
    X = (y) => L + ((R - L) * y) / span,
    food = tab === "food",
    g = { food: "f", lumber: "t", iron: "i" }[tab];
  const use = L6.map((q) => (food ? [q.f[1], q.f[2], q.f[3]] : q[g].slice(1))),
    got = L6.map((q) => q[g][0]),
    sum = (a) => a.reduce((x, y) => x + y, 0),
    top = niceTop(Math.max(8, ...use.map(sum), ...got) * 1.08),
    Y = (v) => B - ((B - T) * v) / top,
    cols = food ? ["var(--mid)", "var(--high)", "var(--dry)"] : USE[g].map((q) => q[1]);
  let s = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${food ? "Food grown, eaten, not kept and spoiled each year" : `Where the ${tab} went each year`}" font-family="'Libre Caslon Text',Georgia,serif" font-size="13" fill="var(--ink)">`;
  for (const v of [0, top / 2, top])
    s += `<path d="M${L} ${Y(v)}H${R}" stroke="var(--ink)" stroke-opacity="${v ? 0.2 : 0.8}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
  const ev = span <= 15 ? 2 : span <= 30 ? 5 : span <= 60 ? 10 : 20;
  for (let y = 0; y <= span; y += ev) s += `<text x="${X(y)}" y="${h - 3}" text-anchor="middle">${y || ""}</text>`;
  const bw = Math.max(1.4, X(1) - X(0) - (span > 60 ? 0.7 : 2));
  use.forEach((q, i) => {
    let y0 = 0;
    q.forEach((v, k) => {
      const hh = Y(y0) - Y(y0 + v);
      if (hh > 0.25)
        s += `<rect x="${X(i).toFixed(1)}" y="${Y(y0 + v).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0.3, hh - (hh > 3 ? 1.2 : 0)).toFixed(1)}" fill="${cols[k]}"/>`;
      y0 += v;
    });
  });
  s += `<path d="${got.map((v, i) => `${i ? "L" : "M"}${(X(i) + bw / 2).toFixed(1)} ${Y(v).toFixed(1)}`).join("")}" fill="none" stroke="var(--red)" stroke-width="2.2" stroke-linejoin="round"/></svg>`;
  return (
    key(
      food
        ? [
            ["Eaten", "var(--mid)"],
            ["Not kept", "var(--high)"],
            ["Went bad", "var(--dry)"],
            ["Grown", "var(--red)", 1],
          ]
        : [...USE[g], [tab === "lumber" ? "Sawn" : "Made", "var(--red)", 1]],
    ) + s
  );
}
const LEG = `<div class="legend"><span><i style="background:var(--mid)"></i>Midlands</span><span><i style="background:var(--low)"></i>Lowlands</span><span><i style="background:var(--high)"></i>Highlands</span></div>`;
function pyr(b, old) {
  const w = 200,
    h = 176,
    mx = Math.max(6, ...b.map((q) => q[0] + q[1] + q[2])),
    rh = 11.6,
    L = 56;
  let s = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Youngest at the bottom" font-family="'Libre Caslon Text',Georgia,serif" font-size="13" fill="var(--ink)">`;
  b.forEach((q, i) => {
    let x = L;
    const y = h - 6 - (i + 1) * rh;
    [1, 2, 0].forEach((z) => {
      const ww = ((w - L - 4) * q[z]) / mx;
      if (ww > 0.3)
        s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${ww.toFixed(1)}" height="${rh - 1.8}" fill="${COL[z]}"/>`;
      x += ww;
    });
  });
  if (old) {
    const om = Math.max(6, ...old.map((q) => q[0] + q[1] + q[2])),
      k = (w - L - 4) / om;
    let d = "";
    old.forEach((q, i) => {
      const x = (L + (q[0] + q[1] + q[2]) * k).toFixed(1),
        y = h - 6 - i * rh;
      d += `${i ? "L" : "M"}${x} ${y.toFixed(1)}L${x} ${(y - rh).toFixed(1)}`;
    });
    s += `<path d="${d}" fill="none" stroke="var(--red)" stroke-width="1.2" stroke-dasharray="3 2.4"/>`;
  }
  [
    ["child", 1.4],
    ["worker", 6.6],
    ["elder", 12.2],
  ].forEach(([t, i]) => (s += `<text x="${L - 7}" y="${h - 6 - i * rh + 4}" text-anchor="end">${t}</text>`));
  for (const i of [2.8, 11]) s += `<path d="M8 ${h - 6 - i * rh}H${L - 5}" stroke="var(--ink)" stroke-opacity=".5"/>`;
  return s + "</svg>";
}
function draw() {
  const c = count(S),
    y = Math.min(120, year(S)),
    wide = innerWidth > 760,
    W = S.want || 0,
    mo = 0;
  $("#yr b").textContent = `Year ${y}`;
  $("#yr span").textContent =
    `${season(S.t)}${S.sky === "drought" && S.t % TICKS >= 7 ? ", no rain" : S.sky === "flood" && S.t % TICKS >= 9 && S.t % TICKS < 14 ? ", flood" : ""}`;
  $("#folk b").textContent = fmt(c.n);
  stocks(c);
  $("#pause").innerHTML = play
    ? '<svg viewBox="0 0 15 17"><path d="M1 0h4v17H1zM10 0h4v17h-4z" fill="var(--ink)"/></svg>'
    : '<svg viewBox="0 0 15 17"><path d="M1 0 15 8.5 1 17z" fill="var(--ink)"/></svg>';
  $("#pause").setAttribute("aria-label", play ? "Pause" : "Play");
  $("#fast").textContent = `${slow ? 1 : SPEEDS[sp]}×`;
  $("#fast").setAttribute("aria-label", `Speed ${SPEEDS[sp]} times`);
  bar(c);
  if (window.MAP && !S.over) MAP.sync(S);
  if ($("#book").hidden) return;
  $("#know").innerHTML = known();
  const allMo = ((S.fd[0] + S.fd[1] + S.fd[2] + S.barn) / Math.max(1, c.n * 0.9)) * 12,
    short6 = (k) => S.q.some((o) => o.wait === k);
  $("#tabs").innerHTML = [
    ["ppl", "People", fmt(c.n)],
    ["food", "Food", `${Math.round(allMo)} mo`, allMo < 4],
    ["lumber", "Lumber", fmt(Math.floor(S.tm)), short6("lumber")],
    ["iron", "Iron", fmt(Math.floor(S.ir)), short6("iron")],
  ]
    .map(
      ([k, n, v, bad]) =>
        `<button type="button" data-tab="${k}" aria-pressed="${tab === k}"><span>${n}</span><b${bad ? ' class="bad"' : ""}>${v}</b></button>`,
    )
    .join("");
  $("#chart").innerHTML =
    tab === "ppl" ? LEG + chart(wide ? 940 : 356, wide ? 230 : 160) : ledger(wide ? 940 : 356, wide ? 230 : 160);
  const b = pyramid(S),
    o = S.pyr[S.pyr.length - 10];
  $("#pyr").innerHTML =
    `<p>Stages of life<br><span class="${o ? "bad" : "dim"}">${o ? "- - ten years ago" : "youngest at the foot"}</span></p>` +
    pyr(b, o);
  const P = CAUSES.map((_, k) =>
    Math.min(1, [0, 1, 2].reduce((a, x) => a + S.G[x].reduce((q, g) => q + g[k], 0), 0) / 62),
  );
  $("#press").innerHTML = CAUSES.map(
    (n, k) =>
      `<div${P[k] > 0.62 ? ' class="bad"' : ""}><span>${n}</span><i><b style="width:${Math.round(P[k] * 100)}%"></b></i></div>`,
  ).join("");
  $("#facts").innerHTML = `<div style="position:relative">${triad(c)}</div>`;
  const n = S.news[S.news.length - 1];
  if (S.out && S.out.told) {
    const w = S.out.w.slice(-16),
      m = Math.max(3, ...w);
    $("#say").innerHTML =
      `<p class="bad">${HARD[S.out.k].l}. ${fmt(c.ill)} ill now, ${fmt(S.out.dead)} dead.</p><svg viewBox="0 0 104 42" aria-hidden="true">${w.map((v, i) => `<rect x="${i * 6.5}" y="${41 - (v / m) * 38}" width="5" height="${(v / m) * 38 + 1}" fill="var(--red)"/>`).join("")}</svg>`;
  } else
    $("#say").innerHTML = n
      ? `<p${n.kind === "bad" ? ' class="bad"' : n.kind === "good" ? ' class="good"' : ""}>Year ${n.y}. ${n.text}</p>`
      : "<p>Twenty-eight people beside a river. There is good ground, and it is a kind year.</p>";
  $("#pol").innerHTML =
    `<div class="wide duo"><button type="button" data-pol="build"><b>Build</b>${buildLine()}</button><button type="button" data-pol="sch"><b>Schemes</b>${schLine()}</button></div>` +
    Object.entries(POL)
      .map(
        ([k, p]) =>
          `<button type="button" data-pol="${k}" class="${k === "sick" && S.out?.told ? "hot" : ""}"><b>${p[0]}</b>${p[2][S.pol[k]][0]}</button>`,
      )
      .join("");
}
