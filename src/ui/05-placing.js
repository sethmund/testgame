/* putting something down. It goes wherever it is put, if it can stand there */
let PL = null;
let shadeN = 0;
const shade9 = (k) => {
  const n = ++shadeN,
    A = new Uint8Array(195 * 90 * 4),
    z = BUILD[k]?.z ?? 2;
  let i = 0;
  const go = () => {
    if (n !== shadeN || !PL) return;
    const t = performance.now();
    while (i < 17550 && performance.now() - t < 9) {
      const x = (i % 195) * 8 + 4,
        y = ((i / 195) | 0) * 8 + 4,
        g = cell(x, y);
      A[i * 4] =
        g === 0 ||
        (g === 6 && k !== "works" && k !== "saw") ||
        (k !== "grave" && z === 0 && x > 700) ||
        (k !== "grave" && z === 2 && x < 700 && !BUILD[k]?.home)
          ? 0
          : fit(S, k, { x, y, a: PL.turned ? PL.at.a : z ? lie(k, x, y) : lie9(S, k, x, y) })
            ? 0
            : 255;
      if ((k === "farm" || k === "clear") && (g === 3 || g === 4)) {
        const q = soil9(S, x, y);
        A[i * 4 + 1] = q === 1 ? 255 : 0;
        A[i * 4 + 2] = q === 2 ? 255 : 0;
      }
      i++;
    }
    if (i < 17550) requestAnimationFrame(go);
    else window.MAP?.allow(A);
  };
  requestAnimationFrame(go);
};
const putOff = () => {
    shadeN++;
    window.MAP?.allow(null);
    if (PL) {
      PL = null;
      window.MAP?.ghost(null);
      window.MAP?.reach(S, null);
    }
  },
  nameOf = (k) => (k === "clear" ? ACT.clear : BUILD[k].well ? "Well and privy" : BUILD[k].n);
const startPut = (k, from) => {
  const at = auto(S, k, from) || auto(S, k);
  shut();
  $("#book").hidden = true;
  const J = jobsOf(S, BUILD[k]?.z ?? 2)[0];
  PL = { k, at: at || { x: J?.x ?? 850, y: J?.y ?? 360, a: 0 } };
  const z = BUILD[k]?.z ?? 2;
  if (BUILD[k]?.home || BUILD[k]?.well) window.MAP?.reach(S, z, (31 - 6) / ONFOOT - 15);
  window.MAP?.zone(S, k);
  shade9(k);
  window.MAP?.showAt(PL.at.x, PL.at.y, S.first != null);
  putCard();
};
// what a home in the city has round it
const roundIt = (x, y, sm = smokeAt(S, x, y)) => {
  const by = (k, R) => S.P.some((p) => p.k === k && Math.hypot(p.x - x, p.y - y) < R);
  return `${sm > 0.45 ? '<p class="bad">Thick with smoke from the works. They will cough all year.</p>' : sm > 0.12 ? "<p>Smoke from the works comes this way.</p>" : ""}${by("far", NEARS) ? '<p class="bad">The sanatorium is next door.</p>' : ""}${[
    by("bath", BATHR) && "a bathhouse",
    by("mkt", MKTR) && "a market",
  ]
    .filter(Boolean)
    .join(" and ")
    .replace(/^(.+)$/, "<p>Near $1.</p>")}`;
};
const nearBy = (at, R) => S.P.filter((p) => p.k === "barr" && Math.hypot(p.x - at.x, p.y - at.y) < R).length;
const putAt = (x, y) => {
  if (!PL) return;
  const { k } = PL,
    L = (x, y) => (PL.turned ? PL.at.a : lie9(S, k, x, y));
  let a = L(x, y);
  if (fit(S, k, { x, y, a })) {
    near: for (let d = 3; d < (x < 335 ? 46 : 22); d += 3)
      for (let i = 0; i < 12; i++) {
        const u = x + Math.cos(i * 0.524) * d,
          v = y + Math.sin(i * 0.524) * d,
          b = L(u, v);
        if (!fit(S, k, { x: u, y: v, a: b })) {
          x = u;
          y = v;
          a = b;
          break near;
        }
      }
  }
  PL.at = { x, y, a };
  if (k === "farm") {
    const p = patchAt(S, x, y);
    if (p && p.s === "o") PL.at = { x: p.x, y: p.y, a };
  }
  putCard();
};
const putCard = () => {
  const { k, at } = PL,
    z = BUILD[k]?.z ?? 2,
    q = BUILD[k],
    no = (q ? noBuild(S, k) : "") || fit(S, k, at);
  let tellIt = "";
  if (!no && q?.home) {
    const w = walkFrom(S, z, at.x, at.y),
      n = S.P.filter(
        (p) => p.k === "w" + z && Math.hypot(p.x - at.x, p.y - at.y) < REACH && (p.use || 0) < SPAN,
      ).length,
      f = w - (n ? WELL : 0),
      v = willing(f),
      cap = Math.round(perHome(S, z) * sound(S) * v * (1 + 0.25 * clampN((14 - f) / 9, 0, 1)));
    tellIt = `<p>${Math.round(w)}% of the day walking to work${n ? ", and a well nearby" : ""}.</p><div class="meter"><b style="width:${Math.min(100, (100 * cap) / (perHome(S, z) * 1.25))}%;${v < 0.5 ? "background:var(--red)" : ""}"></b></div>${z === 1 ? roundIt(at.x, at.y) : z === 2 && clampN((at.x - 940) / 110, 0, 1) > 0.3 ? '<p class="bad">The gnats come up this far in the rains.</p>' : ""}<p class="${v < 0.5 ? "bad" : "dim"}">${cap < 1 ? `Nobody would live here. They would put up ${OWN[z]} by the work.` : `About ${cap} would live here${cap > perHome(S, z) * sound(S) ? ", packed in" : v < 0.5 ? ", and the rest would sooner have " + OWN[z] : ""}.`}</p>`;
  } else if (!no && q?.well) {
    const l = S.P.filter((p) => p.k === HOME[z] && Math.hypot(p.x - at.x, p.y - at.y) < REACH).length;
    tellIt = `<p>${l ? `${Math.min(SPAN, l)} building${Math.min(SPAN, l) > 1 ? "s" : ""} would use it${l > SPAN ? `, and ${l - SPAN} would have to go without` : ""}.` : '<span class="bad">There is nobody near enough to use it.</span>'}</p>`;
  } else if (!no && (k === "farm" || k === "clear")) {
    const wet = waterD(at.x, at.y) < WETD;
    tellIt =
      soil9(S, at.x, at.y) === 2
        ? `<p class="bad">${bogAt(S, at.x, at.y) ? "Sour. The marsh is on it, and it would grow about a third of what it should." : "Sour. The marsh comes up this far in a wet year, and then it would grow about a third of what it should."}</p>`
        : k === "farm"
          ? `<p>${cell(at.x, at.y) === 4 ? "Black ground the marsh has left behind. Nothing grows better, and it will be the first to go when the marsh comes back." : wet ? "By the water. It will give all a farm can, and a flood will find it first." : '<span class="bad">Away from the water. Less than half a harvest, and next to nothing in a drought.</span>'}</p>`
          : `<p>${wet ? "By the water. It would make good farmland after." : "Too far from the water to make good farmland after."}</p>`;
  } else if (!no && k === "far") {
    const n = S.P.filter((p) => BUILD[p.k].home && Math.hypot(p.x - at.x, p.y - at.y) < NEARS).length;
    tellIt = n
      ? `<p class="bad">${n} ${n > 1 ? "homes are" : "home is"} close by. They will catch what comes in.</p>`
      : "<p>Nobody lives close by, which is how it should be.</p>";
  } else if (!no && KY.includes(k)) {
    const w = waterD(at.x, at.y),
      c = Math.min(
        999,
        ...S.land.filter((p) => p.s === "t" || p.s === "x").map((p) => Math.hypot(p.x - at.x, p.y - at.y)),
      );
    tellIt = `<p>Room for another 40 lumber.${z !== 2 ? "" : c < 110 ? " Close to the camps." : c > 260 ? ' <span class="bad">A long way from the camps.</span>' : ""}</p>${w < 48 && cell(at.x, at.y) !== 2 ? '<p class="bad">This close to the river, a flood would take most of it.</p>' : ""}`;
  } else if (!no && KS.includes(k))
    tellIt = "<p>Room for another 20 iron. Whatever is built near it goes up faster.</p>";
  else if (!no && k === "grave") {
    const v = seep(S, at),
      w = S.P.some((q) => /^w\d$/.test(q.k) && Math.hypot(q.x - at.x, q.y - at.y) < 46),
      h = S.P.filter((p) => BUILD[p.k].home && Math.hypot(p.x - at.x, p.y - at.y) < 50).length;
    tellIt = `<p>Room for about 240.${S.loose > 1 ? ` ${Math.min(240, Math.round(S.loose))} are waiting for it.` : ""} ${at.x < 335 ? "The ground is hard up here, and all of it runs to the lake." : v > 0.6 ? "Easy digging, down by the water." : v > 0.25 ? "It is damp a few feet down." : "Dry ground, and a long way to carry anybody."}</p>${w ? "<p>There is a well close by.</p>" : ""}${h ? `<p>${h} ${h > 1 ? "homes look" : "home looks"} out on it.</p>` : ""}`;
  } else if (!no && k === "gran") {
    const n = S.P.filter((p) => BUILD[p.k].home && Math.hypot(p.x - at.x, p.y - at.y) < 62).length;
    tellIt = n
      ? `<p>Room for a year of food for 200.</p><p class="bad">${n} ${n > 1 ? "homes are" : "home is"} right beside it. In a wet year people say odd things about living next to one.</p>`
      : "<p>Room for a year of food for 200. Nobody lives close to it.</p>";
  } else if (!no && /cist|hearth|levee|smoke/.test(k)) tellIt = `<p>${q.d}.</p>`;
  else if (!no && k === "saw")
    tellIt =
      "<p>Turns about 48 timber a year into lumber. Nobody minds living next to it, once they stop hearing it.</p>";
  else if (!no && k === "works") {
    const f = S.P.filter((p) => p.k === "barr" && Math.hypot(p.x - at.x, p.y - at.y) < SMOKE).length;
    tellIt = `<p>Nothing can be built inside the ring.${f ? ` <span class="bad">The smoke will reach ${f} barracks.</span>` : ""} What runs out of it goes down to the farms.</p>`;
  } else if (!no && (k === "bath" || k === "mkt")) {
    const n = nearBy(at, k === "bath" ? BATHR : MKTR),
      m = k === "bath" ? 8 : 14;
    tellIt = n
      ? `<p>${Math.min(n, m)} barracks would use it.${n > m ? ` ${n - m} more are close enough, but there is no room.` : ""}</p>`
      : '<p class="bad">There are no barracks near enough to use it.</p>';
  }
  veil(
    `<h2>${S.first != null ? ["The first farm", "A granary", "A timber camp", "A sawmill", "A mine", "The works"][S.first] : nameOf(k)}</h2>${S.first != null ? `<p>${WANTED[S.first]()}</p>` : ""}${no ? `<p class="bad">${no}</p>` : tellIt || '<p class="dim">This will do.</p>'}${S.first == null ? vsLine(k) : ""}${k === "farm" || k === "clear" ? '<p class="key9"><i style="background:#a9d69a"></i>Best <i style="background:#ecd467"></i>Dry <i style="background:#a8967c"></i>Sour, or a stream</p>' : ""}<p class="dim">Touch the map or drag it. ${k === "farm" ? "Nothing will grow on gray ground until the trees are gone." : k === "clear" ? "" : "Green ground will take it."} ${S.first != null || k === "grave" ? "" : q ? ((C) => [C.t ? `${C.t} lumber` : "", C.i ? `${C.i} iron` : ""].filter(Boolean).join(", ") + ".")(cost(S, k)) : ""}</p><div class="act2"${S.first != null ? ' style="grid-template-columns:' + (S.first ? "1fr 1fr 1.4fr" : "1fr 1.5fr") + '"' : ""}>${S.first ? '<button type="button" data-putdo="back">Go back</button>' : S.first != null ? "" : '<button type="button" data-putdo="done">Done</button>'}<button type="button" data-putdo="turn" ${q && FOOT[k] ? "" : "disabled"}>Turn it</button><button type="button" class="main" data-putdo="yes" ${no ? "disabled" : ""}>${k === "clear" ? "Clear it" : "Build here"}</button></div>`,
    "put",
  );
  window.MAP?.ghost(S, k, at, no);
};
const putDo = (w) => {
  if (!PL) return shut();
  const { k, at } = PL;
  if (w === "done") {
    shut();
    return;
  }
  if (w === "back") return unfound();
  if (w === "turn") {
    PL.at = { ...at, a: (at.a || 0) + Math.PI / 12 };
    PL.turned = 1;
    return putCard();
  }
  if (S.first != null) {
    if (!found(S, at)) return putCard();
    window.MAP?.sync(S);
    draw();
    if (S.first != null) startPut(FIRST[S.first]);
    else {
      shut();
      document.body.classList.remove("first");
      window.MAP?.look("all");
      draw();
      settled();
    }
    save();
    return;
  }
  if (k === "grave") {
    if (!dig(S, at)) return putCard();
    window.MAP?.sync(S);
    shut();
    draw();
    save();
    return;
  }
  const ok = k === "clear" ? fell(S, at) : order(S, k, at);
  if (!ok) return putCard();
  window.MAP?.sync(S);
  const nx = auto(S, k, at, 200);
  if (nx) {
    PL.at = PL.turned ? { ...nx, a: at.a } : nx;
    if (PL.turned && fit(S, k, PL.at)) PL.at = nx;
  }
  putCard();
};
