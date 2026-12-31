// One scripted player at the page itself, up to year y. Used by play.py
const PLAYER = (y) => {
  if (S.first != null) {
    while (S.first != null) found(S, auto(S, FIRST[S.first]));
    document.body.classList.remove("first");
    shut();
  }
  while (S.t < y * 24 && !S.over) {
    tick1();
    if (S.over) break;
    const c = count(S);
    if (S.t % 6 === 0) {
      for (const k of ["store", "yard", "yd1", "yd0", "st0", "st2", "farm", "saw", "works", "mine", "gran", "far"])
        if (waiting(S, k) < 1 && lack(k, c)) order(S, k);
      if (S.Rw[2] < 20 && S.B.camp < 1 + c.n / 70 && waiting(S, "camp") < 1) order(S, "camp");
      for (const z of [1, 0, 2])
        if (waiting(S, HOME[z]) < 2 && S.shk[z] > c.z[z] * (z ? 0.25 : 0.4) + 8) order(S, HOME[z]);
      if (S.t % 96 === 0) for (const z of [0, 1, 2]) order(S, "w" + z);
      if (plots(S, "x") < 1 && !auto(S, "farm") && c.w[2] > S.B.farm * 30) {
        const a = auto(S, "clear");
        if (a) fell(S, a);
      }
      S.pol.pits = S.pol.sick = S.pol.grain = 1;
    }
    if (S.t % 24 === 0)
      for (let i = 0; i < 3; i++) {
        const p = S.pact[i];
        if (!p.on || p.open) {
          let best = null,
            bv = -1;
          for (let m = 0; m < 256; m++) {
            const t = {};
            let q = m,
              v = 0;
            for (const k of mine(i)) {
              t[k] = q % 4;
              q >>= 2;
              v += t[k];
            }
            if (v > bv && weigh(S, c, i, t).every((w) => w >= 0)) {
              best = t;
              bv = v;
            }
          }
          best ? strike(S, i, best) : amends(S, i);
        }
      }
    if (S.wantG) dig(S, auto(S, "grave"));
    for (const q of [...S.prom]) {
      if (q.kind === "pay") payUp(S, q.id);
      else if (q.kind === "build" && waiting(S, q.k) < 1) order(S, q.k);
    }
    if (S.ask) {
      answer(S, S.ask.k === "table5" ? S.ask.d.map((q) => q.opts[0]) : 0);
      S.table = null;
      shut();
    }
  }
};
// Four whole games through the page: every sheet opened, saves loaded back, anything odd written down
const GAMES = () => {
  const out = [],
    sn7 = {},
    er = [];
  const tap = (q) => {
    const b = document.querySelector(q);
    if (b && !b.disabled) b.click();
  };
  document.querySelector("[data-go]").click();
  play = false;
  for (let k = 0; k < 4; k++) {
    begin(true);
    document.querySelector("[data-go]").click();
    for (let i = 0; i < 9 && S.first != null; i++) document.querySelector("[data-putdo=yes]").click();
    if (S.first != null) er.push("not founded");
    document.querySelector("[data-start]")?.click();
    play = false;
    let worst = 0;
    for (let y = 1; y <= 121 && !S.over; y++) {
      while (S.t < y * 24 && !S.over && S.t % 24 !== 3) PLAYER((S.t + 1) / 24);
      if (y % 4 === 0 && !S.over) {
        for (const fn of [
          () => build(y % 3),
          () => dealings(),
          () => schemes(),
          () => accounts(y % 3),
          () => glossary(KCAT[y % 7][0]),
          () => {
            const e = Object.keys(KN.e);
            if (e.length) entry(e[y % e.length]);
          },
          () => {
            const i = seen().find((i) => !doneWay(i));
            if (i) scheme(i);
          },
          () => ways(),
          () => {
            pairSheet(y % 3);
          },
          () => {
            if (S.pact.length) table(y % 3);
          },
        ]) {
          fn();
          const x = document.querySelector("#veil").innerText;
          if (/undefined|NaN|null|\[object/.test(x)) er.push(x.match(/.{0,50}(undefined|NaN|null|\[object).{0,40}/)[0]);
          const w = document.querySelector("#veil section");
          if (w && w.scrollWidth > w.clientWidth + 1) sn7["wide " + fn] = 1;
        }
        tap("[data-sweet]");
        if (S.prom.length) sn7.prom = (sn7.prom || 0) + 1;
        shut();
        sitDown(S, count(S));
        if (S.ask) {
          ask();
          const x = document.querySelector("#veil").innerText;
          if (/undefined|NaN|null/.test(x)) er.push(x.match(/.{0,50}(undefined|NaN|null).{0,40}/)[0]);
          sn7.tables = (sn7.tables || 0) + 1;
          S.ask.d.forEach((q, j) => tap(`[data-tp="${j},${q.opts[((y / 4 + j) % q.opts.length) | 0]}"]`));
          tap("[data-tok]");
          if (S.ask) er.push("stuck");
          shut();
        }
      }
      PLAYER(y);
      const t = performance.now();
      draw();
      worst = Math.max(worst, performance.now() - t);
      if (y % 30 === 0 && !S.over) {
        $("#book").hidden = false;
        draw();
        const x = $("#book").innerText;
        if (/undefined|NaN/.test(x)) er.push("book " + x.match(/.{0,50}(undefined|NaN).{0,40}/)[0]);
        $("#book").hidden = true;
        save();
        const a = [S.ppl.length, S.tm.toFixed(3), S.Iz.join(), S.ppl.filter((p) => p.lent).length].join("|");
        S = load();
        draw();
        if ([S.ppl.length, S.tm.toFixed(3), S.Iz.join(), S.ppl.filter((p) => p.lent).length].join("|") !== a)
          er.push("load mismatch");
      }
    }
    if (S.over) {
      end();
      out.push(document.querySelector("#end").innerText.slice(0, 420));
    }
    out.push([S.over, (S.t / 24) | 0, Math.round(worst) + "ms", S.deeds.length, Object.keys(S.hab).length]);
    shut();
  }
  return JSON.stringify([out, sn7, [...new Set(er)]], null, 1);
};
