// the bar at the foot, and what needs looking at
function bar(c) {
  {
    const b = $("#dis"),
      F = S.fate,
      it = F.said > 1 && !F.done,
      say = S.sg?.say,
      k0 = it ? F.k : say && S.t - say.t < TICKS * 1.5 ? say.k : "",
      // once it has been looked at it goes, until there is something new to see
      k = k0 && S.sg?.read !== sign9(k0) ? k0 : "";
    // only when there is something to remark on, until they know
    b.hidden = !k;
    if (k) {
      const t = it ? `${FATE[k].n}. ${F.on ? "It is here." : when9(S)}` : say.x,
        g = k + lev9(S, k) + t;
      b.className = it && (F.on || F.y - year(S) < 4) ? "bad" : "";
      if (b.dataset.g !== g) {
        b.dataset.g = g;
        b.innerHTML = `${SIGN(k, lev9(S, k))}<span>${t}</span>`;
      }
    }
  }
  {
    const b = $("#owe"),
      L = [...S.prom].sort((a, b) => a.due - b.due),
      p = L[0];
    b.hidden = !p;
    if (p) {
      b.className = p.due - S.t < TICKS * 1.2 ? "bad" : "";
      b.textContent = `Promised: ${what9(p)}${p.kind === "build" && p.n > 1 ? `, ${got5(S, p)} of ${p.n}` : ""}, by year ${dueY(S, p)}${L.length > 1 ? `. And ${L.length - 1} more` : ""}`;
    }
  }
  for (const [k, y] of TURNUP) {
    const b = $(`#bar [data-bar=${k}]`);
    if (b) b.hidden = !y();
  }
  const hot = {
    build: KINDS.some((k) => lack(k, c)),
    deals:
      PAIRS.some((_, i) => S.pact[i].till) ||
      PAIRS.some((_, i) => state(i).g >= 50) ||
      pleas(S, c).some((p) => !p.rest && (p.k === "food" || p.k === "timber" || p.k === "lumber")),
    sch: idle() > 0,
  };
  document.querySelectorAll("#bar [data-bar]").forEach((b) => b.classList.toggle("hot", !!hot[b.dataset.bar]));
  if (Date.now() - toastT < 4500 && !(S.out && S.out.told)) {
    $("#line").className = "";
    $("#line").textContent = toast9;
    return;
  }
  const n = S.news[S.news.length - 1],
    o = S.out && S.out.told;
  $("#line").className = o || n?.kind === "bad" ? "bad" : "";
  $("#line").textContent = o
    ? `${HARD[S.out.k].l}. ${fmt(c.ill)} ill, ${fmt(S.out.dead)} dead`
    : n && year(S) - n.y < 2
      ? n.text
      : "";
}
const hurry = (c) => {
  const l = pleas(S, c);
  return `<h3 style="font-size:21px;margin-top:16px">In a hurry</h3>${S.loan ? `<p>${S.loan.n} from the ${LEVELS[S.loan.from]} are working in the ${LEVELS[S.loan.to]} until next year.</p>` : ""}${
    l.length
      ? l
          .map((p) => {
            const what = {
                food: `${fmt(p.n)} food`,
                lumber: `${p.n} lumber`,
                timber: `${p.n} timber`,
                iron: `${p.n} iron`,
                ore: `${p.n} loads of ore`,
                hands: `${p.n} people for a year, starting`,
              }[p.k],
              poor = p.poor;
            return `<div class="evt" style="--c:${COL[p.to]}"><p style="margin:0"><b style="font-weight:400">${LEVELS[p.to]}.</b> ${p.why}.</p><p class="dim" style="margin:0 0 6px">The ${LEVELS[p.from]} could send ${what} tonight.</p>${p.rest ? `<p class="dim">They asked not long ago. Nobody will do it again for ${p.rest} year${p.rest > 1 ? "s" : ""}.</p>` : `<div class="act2" style="display:grid;gap:7px;grid-template-columns:1fr 1fr"><button type="button" class="opt" style="margin:0;text-align:center" data-rush="${p.k},${p.to},0" ${poor ? "disabled" : ""}>Pay ${p.much} ${p.g}</button><button type="button" class="opt" style="margin:0;text-align:center" data-rush="${p.k},${p.to},1">On a promise</button></div>`}</div>`;
          })
          .join("")
      : '<p class="dim">Nobody is desperate enough to ask a neighbor for anything tonight.</p>'
  }`;
};
/* what each level took in this year and last, and what it went on */
const MANY9 = (k) =>
  BUILD[k].well
    ? "wells and privies"
    : KY.includes(k)
      ? "lumber yards"
      : KS.includes(k)
        ? "iron stores"
        : MANY[k] || nameOf(k);
let accZ = 1;
const GOODS9 = [
  ["f", "Food"],
  ["w", "Timber"],
  ["t", "Lumber"],
  ["i", "Iron"],
  ["o", "Ore"],
];
const accounts = (z = accZ) => {
  accZ = z;
  const top = open === "acc" ? $("#veil section")?.scrollTop || 0 : 0,
    c = count(S),
    K = keepUp(S, z),
    n1 = (v) =>
      Math.abs(v) < 0.05
        ? "0"
        : `${v > 0 ? "+" : "−"}${Math.abs(v) < 9.95 ? Math.abs(v).toFixed(1).replace(/\.0$/, "") : fmt(Math.abs(v))}`,
    st = stock9(S, z),
    room = {
      f: z === 2 ? `, and dry floor for ${fmt(dryRoom(S))}` : "",
      w: ` of ${capR(S, z)}`,
      t: ` of ${capT(S, z)}`,
      i: ` of ${capI(S, z)}`,
      o: "",
    };
  const part = ([g, name]) => {
    if (g === "o" && z === 2) return "";
    const now = acNow(S, z, g),
      was = S.ac1 ? S.ac1[z][g] : {},
      ref = S.ac1 ? was : now,
      L = [...new Set([...Object.keys(was), ...Object.keys(now)])]
        .map((k) => [k, was[k] || 0, now[k] || 0])
        .filter((q) => Math.abs(q[1]) > 0.05 || Math.abs(q[2]) > 0.05)
        .sort((a, b) => (b[1] || b[2]) - (a[1] || a[2])),
      sum = (q) => Object.values(q).reduce((a, b) => a + b, 0);
    return `<h3 class="acch"><span>${name}</span><span>${fmt(Math.floor(st[g]))}${room[g]}</span></h3>${g === "f" ? `<p class="dim" style="margin:0">${months(S, c, z).toFixed(0)} months, for ${fmt(c.z[z])} people.</p>` : ""}<table class="acc"><thead><tr><th></th><th>Last year</th><th>This year</th></tr></thead><tbody>${L.map(([k, a, b]) => `<tr><th>${k}</th><td${a < 0 ? ' class="out"' : ""}>${S.ac1 ? n1(a) : ""}</td><td${b < 0 ? ' class="out"' : ""}>${n1(b)}</td></tr>`).join("")}<tr class="sum"><th>Left over</th><td${sum(was) < 0 ? ' class="bad"' : ""}>${S.ac1 ? n1(sum(was)) : ""}</td><td${sum(now) < 0 ? ' class="bad"' : ""}>${n1(sum(now))}</td></tr></tbody></table>`;
  };
  veil(
    `<h2>Stores</h2><div class="lvt" style="margin-right:0">${LEVELS.map((n, q) => `<button type="button" data-acc="${q}" aria-pressed="${z === q}">${n}</button>`).join("")}</div>${GOODS9.map(part).join("")}${K.by.length ? `<h3 class="acch"><span>Keeping things standing</span><span>a year</span></h3><table class="acc"><thead><tr><th></th><th>Lumber</th><th>Iron</th></tr></thead><tbody>${K.by.map(([k, t, i]) => `<tr><th>${S.B[k]} ${(S.B[k] === 1 ? nameOf(k) : MANY9(k)).toLowerCase()}</th><td>${t.toFixed(1)}</td><td>${i.toFixed(1)}</td></tr>`).join("")}<tr class="sum"><th>All of it</th><td>${K.t.toFixed(1)}</td><td>${K.i.toFixed(1)}</td></tr></tbody></table>${S.mend[z] < 0.8 ? '<p class="bad">They are not finding all of that, and it shows.</p>' : ""}` : ""}${z === 1 ? `<p class="dim" style="margin-top:12px">The works are turning out ${Math.round(100 * Math.min(1, S.strain ?? 1))}% of the tools that were promised.</p>` : ""}${X}`,
    "acc",
  );
  $("#veil section").scrollTop = top;
};
const dealings = () => {
  const c = count(S);
  veil(
    `<h2>Trade</h2><p class="dim">Touch a line to see what each holds against the other, or to sit them down.</p><div style="position:relative;max-width:300px;margin:12px auto 0">${triad(c)}</div>${owed()}${hurry(c)}${X}`,
    "deals",
  );
};
const ways = () =>
  veil(
    `<h2>Rules</h2>${Object.entries(POL)
      .filter(([k]) => S.un["_" + k])
      .map(
        ([k, p]) =>
          `<button type="button" class="opt" data-pol="${k}"><b>${p[0]}</b><span>${p[2][S.pol[k]][0]}</span></button>`,
      )
      .join("")}${habits()}${X}`,
    "pol",
  );
window.onMapTap = (x, y, id) => {
  if (!S || S.over) return;
  if (open === "put") {
    putAt(x, y);
    return;
  }
  if (S.first != null || (open && open !== "thing")) return;
  if (id != null) {
    const p = S.P.find((q) => q.id === id);
    if (p) return thing(p);
  }
  {
    const o = S.q.find((o) => Math.hypot(o.at.x - x, o.at.y - y) < 17);
    if (o) return site(o);
  }
  const q = patchAt(S, x, y);
  if (q) thing2(q);
  else if (x > 760 && strD(x, y) < 13) thing3([0, 1, 2, 3].sort((a, b) => strD(x, y, a) - strD(x, y, b))[0]);
  else if ((MAP.placed.pyre || []).some((p) => Math.hypot(p.x - x, p.y - y) < 14)) thing6();
  else if (x > 340 && riverD(x, y) < 4) thing5();
  else if (bogAt(S, x, y)) thing4();
  else if (open) shut();
};
const part9 = (h, l) =>
    l.length ? `<h3 class="how">${h}</h3><ul class="how">${l.map((q) => `<li>${q}</li>`).join("")}</ul>` : "",
  rows9 = (h, R) =>
    R.length
      ? `<h3 class="how">${h}</h3><table class="acc fx"><tbody>${R.map(([a, b, bad]) => `<tr><th>${a}</th><td class="w${bad > 0 ? " bad" : bad < 0 ? " good" : ""}">${b}</td></tr>`).join("")}</tbody></table>`
      : "";
const inG = () => S.t > 0,
  pct = (v) => `${Math.round(v * 100)}%`,
  say9 = (v) => (v > 0.005 ? pct(v) : "none");
