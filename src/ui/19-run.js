const popNow = () => {
  if (!S.pop.length) return false;
  const fast = SPEEDS[sp] >= 12 && !slow,
    since = (S.t - (S.popped ?? -99)) / TICKS,
    top = Math.max(...S.pop.map((q) => q.w)),
    L = S.pop
      .filter((q) => fast || q.w >= 2)
      .sort((a, b) => b.w - a.w)
      .slice(0, 3);
  if (!L.length || !(top >= 2 || (fast && since > (top > 1 ? 0.8 : 2)))) {
    S.pop = fast ? S.pop.filter((q) => S.t - q.t < TICKS * 2) : [];
    return false;
  }
  S.popped = S.t;
  S.pop = [];
  const g = L.find((q) => q.go && !(S.lost[+q.go.slice(5)] && q.go.startsWith("build")))?.go;
  veil(
    `<p class="dim" style="margin:0 0 4px">Year ${year(S)}</p>${L.map((q) => `<div${DOT(q.z)}><h2${q.kind === "bad" ? ' class="bad"' : ""}>${q.h}</h2><p>${q.p}</p>${q.more ? `<p class="dim">${q.more}</p>` : ""}</div>`).join("")}<div class="act2" style="display:grid;gap:7px;margin-top:12px">${g ? `<button type="button" class="opt" data-goes="${g}"><b>${GOES[g][0]}</b></button>` : ""}<button type="button" class="opt" data-shut><b>Go on</b></button></div>`,
    "pop",
  );
  return true;
};
function tick1() {
  if (S.t % 4 === 0) gather();
  if (S.first != null) return;
  for (const q of TURNUP) {
    S.shown = S.shown || {};
    if (S.shown[q[0]] || !q[1]()) continue;
    S.shown[q[0]] = 1;
    if (q[2]) S.pop.push({ t: S.t, w: 2, h: q[2], p: q[3], z: null, kind: "", go: q[4] });
  }
  const told = !!S.out?.told;
  if (S.t % TICKS === 0) S.skies.length = S.t / TICKS;
  step(S);
  if (S.t % TICKS === 1) S.skies[Math.floor(S.t / TICKS)] = S.sky;
  if (S.t % TICKS === 0) save();
  if (S.out?.told && !told && HARD[S.out.k].quick) slow = true;
  if (!S.out) slow = false;
  if (S.ask) {
    ask();
    save();
  } else if (!S.over && popNow()) save();
  else if (S.over) {
    play = false;
    past9();
    end();
    try {
      localStorage.removeItem(KEY);
    } catch {}
  }
}
function loop(now) {
  const dt = Math.min(400, now - last);
  last = now;
  if (play && !open && !document.hidden) {
    bank += dt * (slow ? 1 : SPEEDS[sp]);
    let n = 0;
    while (bank >= 5000 && !open && n++ < 4) {
      bank -= 5000;
      tick1();
      if (slow) bank = Math.min(bank, 4999);
    }
    if (n) draw();
  }
  requestAnimationFrame(loop);
}
document.addEventListener("click", (e) => {
  if (
    e.target.id === "veil" &&
    S.first == null &&
    /pol|fam|past|pair|table|sch|build|put|thing|deals|acc|kn|prom|coming/.test(open)
  )
    return shut();
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.menu) return menuDo(d.menu);
  if (d.how) {
    learnt("land", d.how);
    return entry("land." + d.how);
  }
  if (d.prom != null) return promised();
  if (d.coming != null) return coming();
  if (d.sign) return sign(d.sign);
  if (d.order9) return startPut(d.order9);
  if (d.kcat != null) return glossary(d.kcat);
  if (d.kn) return entry(d.kn);
  if (d.tp) {
    const [j, o] = d.tp.split(",");
    picks9[+j] = o;
    return sheet5();
  }
  if (d.tok != null) {
    const sour = S.ask.sour.length;
    rise5(S, picks9);
    shut();
    save();
    draw();
    startR();
    return;
  }
  if (d.pay) {
    payUp(S, +d.pay);
    save();
    draw();
    return dealings();
  }
  if (d.hab) {
    dropHab(S, d.hab, "You told them to stop. Some of them have not.");
    save();
    draw();
    return ways();
  }
  if (d.sweet) {
    sweeten(S, +d.sweet, draft.pre[+d.sweet]);
    draft.pre = {};
    save();
    draw();
    return table(draft.i, true);
  }
  if (d.rush) {
    const [k, z, w] = d.rush.split(",");
    rush(S, k, +z, w === "1");
    window.MAP?.sync(S);
    draw();
    save();
    dealings();
  } else if (d.pj != null) {
    const z = +d.pj,
      q = S.pj[z];
    if (q.on) q.on = 0;
    else startPj(S, z);
    save();
    draw();
    big(z);
  } else if (d.big) {
    big(+d.big);
  } else if (d.goes) {
    more = 0;
    GOES[d.goes][1]();
  } else if (d.bar) {
    const was = !$("#book").hidden;
    $("#book").hidden = d.bar !== "book" || was;
    if (d.bar === "build") {
      more = 0;
      build(pickTab());
    } else if (d.bar === "sch") schemes();
    else if (d.bar === "deals") dealings();
    else if (d.bar === "ways") ways();
    else if (d.bar === "acc") accounts();
  } else if (d.stay != null) {
    S.over = null;
    S.win = "";
    S.kept = 1;
    shut();
    save();
  } else if (d.closebook != null) $("#book").hidden = true;
  else if (d.fly) {
    window.MAP?.look(d.fly);
  } else if (b.id === "folk") tally2();
  else if (b.id === "pause") {
    if (S.over) return;
    play = !play;
  } else if (b.id === "fast") {
    if (slow) slow = false;
    else sp = (sp + 1) % SPEEDS.length;
  } else if (b.id === "say") past();
  else if (b.id === "again") {
    save();
    return menu();
  } else if (b.id === "never")
    veil(
      '<h2>Start again?</h2><p>This canyon will be gone.</p><button type="button" class="opt" data-new><b>Start again</b></button><button type="button" class="opt" data-shut><b>Keep going</b></button>',
      "fam",
    );
  else if (d.pol)
    d.pol === "build" ? build() : d.pol === "sch" ? schemes() : d.pol === "lead" ? tally2() : policy(d.pol);
  else if (d.tab) tab = d.tab;
  else if (d.lev) {
    more = 0;
    build(+d.lev);
  } else if (d.more != null) {
    more = 1;
    build();
  } else if (d.going != null) {
    going = !going;
    build();
  } else if (d.put) startPut(d.put);
  else if (d.putdo) putDo(d.putdo);
  else if (d.pull) {
    const p = S.P.find((q) => q.id === +d.pull);
    if (p) pull(S, p);
    shut();
  } else if (d.patch) {
    const [w, x, y] = d.patch.split(","),
      p = S.land.find((q) => q.x === +x && q.y === +y);
    if (p) w === "fell" ? fell(S, p) : giveUp(S, p);
    shut();
  } else if (d.farm) {
    const [x, y] = d.farm.split(",").map(Number);
    order(S, "farm", { x, y, a: 0 });
    shut();
  } else if (d.undo) {
    cancel(S, +d.undo);
    open === "thing" ? shut() : build();
    save();
  } else if (d.first9) {
    const o = S.q[+d.first9];
    if (o) first9(S, o, !o.first);
    draw();
    open === "thing" ? shut() : build();
    save();
  } else if (d.acc) accounts(+d.acc);
  else if (d.sch) scheme(d.sch);
  else if (d.begin) {
    if (begun(S, d.begin)) {
      save();
      schemes();
    }
  } else if (d.pair) pairSheet(+d.pair);
  else if (d.table) table(+d.table);
  else if (d.amt) {
    const [k, q] = d.amt.split(",");
    draft.t[k] = +q;
    draft.tried = 0;
    table(draft.i, true);
  } else if ("suit" in d) {
    const t = suits9(draft.i);
    if (t) draft.t = t;
    draft.tried = t ? 1 : 2;
    table(draft.i, true);
  } else if ("leave9" in d) {
    if (round9) {
      round9[draft.i] = 1;
      nextT();
    } else shut();
  } else if ("shake" in d) {
    if (strike(S, draft.i, draft.t)) {
      save();
      if (round9) {
        round9[draft.i] = 1;
        nextT();
      } else shut();
    }
  } else if (d.amend) {
    amends(S, +d.amend);
    shut();
  } else if (d.set) {
    const [k, i] = d.set.split(",");
    S.pol[k] = +i;
    shut();
    if (k === "dead") {
      if (+i) {
        S.burnY = S.burnY ?? year(S);
        [0, 1, 2].forEach((z) => trust(S, z, -5));
      } else if (!roomG(S).length) {
        S.un.grave = S.un.grave || S.t;
        return startPut("grave");
      }
    }
  } else if (d.ans) {
    answer(S, +d.ans);
    shut();
    save();
    if (S.wantG && !S.over && S.table == null) {
      S.un.grave = S.un.grave || S.t;
      draw();
      return startPut("grave");
    }
    if (S.over) end();
    else if (S.table != null) {
      const i = S.table;
      S.table = null;
      table(i);
    }
  } else if ("shut" in d) shut();
  else if ("go" in d) {
    S.nm = ($("#nm")?.value || "").trim() || "Foulground";
    shut();
    if (S.first != null) return startPut(FIRST[S.first]);
  } else if ("start" in d) {
    shut();
    play = true;
  } else if ("new" in d) {
    try {
      localStorage.removeItem(KEY);
    } catch {}
    shut();
    begin(true);
    return;
  }
  draw();
});
addEventListener("keydown", (e) => {
  if (S.first != null) return;
  if (e.key === "Escape" && /pol|fam|past|pair|table|sch|build|put|thing|deals|acc|kn|prom|coming/.test(open)) shut();
  if (e.key === " " && !open && e.target === document.body) {
    e.preventDefault();
    play = !play;
    draw();
  }
});
addEventListener("resize", () => draw());
addEventListener("visibilitychange", () => document.hidden && S && !S.over && save());
$("#book").hidden = true;
begin(false);
requestAnimationFrame((t) => {
  last = t;
  loop(t);
});
