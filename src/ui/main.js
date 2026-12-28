// Buttons, saving, and the loop that runs it all.
import { B } from "../data/buildings.js";
import { HARD } from "../data/hard.js";
import { WALK, beat } from "../data/opening.js";
import { WAYS } from "../data/schemes.js";
import { badHere, frame } from "../draw/frame.js";
import { paint, scorch } from "../draw/ground.js";
import { alarms } from "../sim/alarm.js";
import { build, cant, lower, putNear, raze, room } from "../sim/building.js";
import { DO, walk } from "../sim/choices.js";
import { newGame, tick } from "../sim/day.js";
import { dailyList, lineList } from "../sim/epi.js";
import { ready } from "../sim/flood.js";
import { decide, standBy, wait0 } from "../sim/hard.js";
import { CAN } from "../sim/index.js";
import { DAM, riv } from "../sim/land.js";
import { signOff } from "../sim/last.js";
import { closeSteps } from "../sim/paths.js";
import { admit, party } from "../sim/road.js";
import { borrow, rush, shelter } from "../sim/rush.js";
import { later, settle } from "../sim/schemes.js";
import { carryOn, goOn, pairs, plead, recall, shake, skip } from "../sim/table.js";
import { sendOff, swap } from "../sim/trade.js";
import { clamp } from "../sim/util.js";
import { hud, waitingOn } from "./hud.js";
import { keep, look, mark } from "./input.js";
import { copyOut, readChart } from "./report.js";
import { ending, full, recordH, seasonH, title } from "./screens.js";
import { $, BUILD, KEY, cv, ui } from "./state.js";
import { openTable, propose, tableH } from "./table.js";
import { walkers } from "./walkers.js";
import { lastH, lastIntro, weighH } from "./weigh.js";

function endTour() {
  ui.tour = null;
  look(1);
  hud();
}

function begin(s) {
  ui.S = s;
  ui.S.on = 1;
  ui.act = {};
  ui.sheet = null;
  ui.placing = null;
  ui.pairAt = null;
  ui.peek = 0;
  ui.speed = 1;
  ui.pondK = "";
  full("");
  look(1);
  // a new canyon: whatever they agreed before you came is already running
  if (s.day === 0) {
    s.open = {};
    s.heard = [];
    for (const [a, b] of pairs(s)) if (s.sit) carryOn(s, a, b);
    ui.tab = 1;
    ui.tour = 0;
    look(0);
  }
  hud();
  save();
  if (ui.S.sit) seasonH();
  ui.S.shown = ui.S.ci;
}

document.addEventListener("click", (e) => {
  // one of the ways to deal with a trouble: a tap opens it up, and nothing is decided yet
  const way = !e.target.closest("button") && e.target.closest("[data-way]");
  if (way) {
    ui.way = way.dataset.way;
    hud();
    return $("sheet").querySelector(".way.on")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  const d = e.target.closest("button")?.dataset;
  if (!d) return;
  const a = d.act;
  if (a !== "restart" && !d.raze && a !== "hforce" && a !== "lastsign") ui.rip = 0;
  if (a === "new") return begin(newGame((Math.random() * 1e9) | 0));
  if (a === "resume") {
    try {
      return begin(JSON.parse(localStorage.getItem(KEY)));
    } catch (x) {
      return begin(newGame((Math.random() * 1e9) | 0));
    }
  }
  if (!ui.S) return;
  if (a === "on") {
    goOn(ui.S);
    ui.S.told = 0;
    return begin(ui.S);
  }
  if (a === "recall") {
    if (recall(ui.S)) {
      ui.S.shown = ui.S.ci;
      ui.pairAt = null;
      return openTable();
    }
    return;
  }
  if (a === "heard") {
    if (!ui.S.voice) return hud();
    const [open, z, , k] = ui.S.voice.go;
    ui.S.voice = null;
    ui.tab = z;
    look(z);
    // they asked for one thing. Go straight to it, with somewhere sensible already picked
    if (k && !cant(ui.S, k, z)) {
      const own = ui.S.b.filter((b) => b.z === z && B[b.k].beds)[0] || { x: ui.cam.x, y: ui.cam.y },
        m = room(ui.S, k, z)
          .map(([x, y]) => [Math.abs(Math.hypot(x - own.x, y - own.y) - 4.5), x, y])
          .sort((a, b) => a[0] - b[0])[0];
      if (m) {
        ui.placing = { k, z };
        ui.spot = { x: m[1], y: m[2] };
        ui.cam.x = m[1];
        ui.cam.y = m[2] + (ui.vh * 0.1) / ui.cam.z;
        keep();
        return hud();
      }
    }
    ui.sheet = /^lv/.test(open) ? { lv: +open[2] } : open === "gate" && !ui.S.waiting ? null : open;
    return hud();
  }
  if (a === "onward") {
    if (++ui.tour >= WALK.length) endTour();
    return hud();
  }
  if (d.rec || a === "census" || a === "stores") {
    ui.sheet = null;
    recordH(d.rec || (a === "census" ? "people" : "goods"), !!ui.S.over);
    $("full").firstElementChild.scrollTop = 0;
    return;
  }
  if (d.good) {
    ui.good = d.good;
    return recordH("goods", ui.whole);
  }
  if (a === "unreport") return ui.S.over ? ending() : full("");
  // the hard ones
  if (a === "hopen") {
    ui.sheet = null;
    ui.hs = 0;
    if (ui.S.hard) ui.S.hard.hush = 1;
    full(weighH(), 1);
    $("full").firstElementChild.scrollTop = 0;
    return hud();
  }
  if (a === "hhide") {
    if (ui.S.hard) ui.S.hard.hush = 1;
    full("");
    return hud();
  }
  if (a === "hnext" || a === "hback") {
    const at = Math.max(ui.hs || 0, HARD[ui.S.hard.k].who ? 0 : 1);
    ui.hs = at + (a === "hnext" ? 1 : -1);
    full(weighH(), 1);
    $("full").firstElementChild.scrollTop = 0;
    return;
  }
  if (d.pick || d.arg || d.pro) {
    const H = ui.S.hard;
    if (d.pick) {
      const to = /^\d+$/.test(d.pick) ? +d.pick : d.pick;
      if (to !== H.pick) {
        H.args = [];
        H.pro = {};
      }
      H.pick = to;
    } else if (d.arg) standBy(ui.S, +d.arg);
    else {
      const [k, v] = d.pro.split(",");
      H.pro[k] = +v;
    }
    return full(weighH(), 1);
  }
  if (a === "hforce" && ui.rip !== "force") {
    ui.rip = "force";
    return full(weighH(), 1);
  }
  if (a === "hdo" || a === "hforce") {
    if (decide(ui.S, a === "hforce")) full("");
    ui.rip = 0;
    ui.pondK = "";
    hud();
    return save();
  }
  if (a === "hwait" || a === "hslow") {
    wait0(ui.S, a === "hslow");
    full("");
    return hud();
  }
  if (a === "hafter") {
    ui.S.after = null;
    return hud();
  }
  // the last one
  if (a === "lastgo" || d.last) {
    if (d.last) {
      const [k, v] = d.last.split(",");
      ui.S.last0.on[k] = +v;
    }
    ui.lastOn = 1;
    return full(lastH(), 1);
  }
  if (a === "lastsign") {
    if (ui.rip !== "last") {
      ui.rip = "last";
      return full(lastH(), 1);
    }
    ui.rip = 0;
    signOff(ui.S);
    return;
  }
  if (a === "copylines") return copyOut(lineList(ui.S));
  if (a === "copydays") return copyOut(dailyList(ui.S));
  if (a === "later") {
    later(ui.S);
    return hud();
  }
  if (a === "worked" || a === "workedb") {
    const k = ui.S.sch.fresh.shift(),
      b = k && (WAYS[k].gives || [])[0];
    if (a === "workedb" && b) {
      ui.tab = B[b].z != null ? B[b].z : WAYS[k].z;
      ui.more = 1;
      ui.sheet = "build";
      look(ui.tab);
    }
    return hud();
  }
  if (a === "sit") return openTable();
  if (a === "peek") {
    ui.peek = 1;
    full("");
    hud();
    return;
  }
  if (a === "nottrade" || a === "sendoff") {
    if (a === "sendoff") sendOff(ui.S, 1);
    else if (ui.S.trader) ui.S.trader.hush = 1;
    ui.sheet = null;
    return hud();
  }
  if (a === "unbar") {
    ui.S.shutR.forEach((v, n) => v && closeSteps(ui.S, n));
    ui.sheet = null;
    return hud();
  }
  if (a === "propose") {
    propose();
    return full(tableH(), 1);
  }
  if (d.pair) {
    ui.tried = 0;
    ui.pairAt = d.pair.split(",").map(Number);
    $("full").firstElementChild.scrollTop = 0;
    return full(tableH(), 1);
  }
  if (d.term) {
    const [k, v] = d.term.split(",");
    ui.S.sit.terms[k] = +v;
    ui.tried = 0;
    return full(tableH(), 1);
  }
  if (a === "shake" || a === "leave") {
    const [x, y] = ui.pairAt;
    ui.tried = 0;
    if (a === "shake") {
      if (!shake(ui.S, x, y)) return;
    } else skip(ui.S, x, y);
    if ($("full").firstElementChild) $("full").firstElementChild.scrollTop = 0;
    openTable();
    hud();
    save();
    return;
  }
  if (a === "pause") ui.speed = ui.speed ? 0 : 1;
  else if (a === "fast") ui.speed = ui.speed === 1 ? 2 : ui.speed === 2 ? 4 : 1;
  else if (
    ["build", "work", "ideas", "deals", "road", "people", "gate", "workp", "story", "trade", "alarms", "rush"].includes(
      a,
    )
  ) {
    ui.sheet = ui.sheet === a ? null : a;
    if (a === "build") {
      ui.more = 0;
      if (ui.sheet) look(ui.tab);
    }
  } else if (d.tab) {
    ui.tab = +d.tab;
    ui.more = 0;
    look(ui.tab);
  } else if (a === "walk") {
    walk(ui.S);
    ui.sheet = null;
  } else if (d.trouble) {
    later(ui.S);
    ui.way = null;
    ui.sheet = { tr: d.trouble };
  } else if (d.settle) {
    if (settle(ui.S, d.settle)) ui.sheet = null;
  } else if (d.al) {
    const al = alarms(ui.S).find((q) => q.id === d.al);
    if (al) look(al.z);
    if (al) ui.tab = al.z;
    if (al) ui.ask = al.z;
    ui.sheet = { al: d.al };
  } else if (d.swap) {
    swap(ui.S, +d.swap, ui.to ?? 1);
  } else if (d.ask) {
    ui.ask = +d.ask;
  } else if (d.rush) {
    const [g, w] = d.rush.split(",");
    rush(ui.S, ui.ask, g, +w);
  } else if (d.to) {
    ui.to = +d.to;
  } else if (d.info) {
    ui.sheet = { info: d.info };
  } else if (d.goput) {
    ui.tab = B[d.goput].z != null ? B[d.goput].z : ui.tab;
    ui.sheet = { info: d.goput };
  } else if (d.steps) {
    closeSteps(ui.S, +d.steps);
  } else if (d.plead) {
    if (plead(ui.S, +d.plead)) {
      ui.sheet = null;
      ui.pairAt = null;
      return openTable();
    }
  } else if (d.party) {
    party(ui.S, d.party);
    ui.sheet = null;
  } else if (d.ready) {
    ready(ui.S, d.ready);
    ui.pondK = "";
  } else if (d.shelter) {
    shelter(ui.S, +d.shelter);
  } else if (d.borrow) {
    const [q, w] = d.borrow.split(",");
    borrow(ui.S, ui.ask, +q, +w);
  } else if (d.habit) {
    ui.S.habit[d.habit] = ui.S.habit[d.habit] ? 0 : 1;
  } else if (d.lv) {
    look(+d.lv);
    ui.tab = +d.lv;
    ui.ask = +d.lv;
    ui.sheet =
      ui.sheet && ui.sheet.lv === +d.lv
        ? null
        : {
            lv: +d.lv,
          };
  } else if (a === "restart") {
    if (ui.rip) {
      ui.rip = 0;
      ui.sheet = null;
      return begin(newGame((Math.random() * 1e9) | 0));
    }
    ui.rip = -1;
  } else if (a === "more") ui.more = 1;
  else if (d.put) {
    const no = cant(ui.S, d.put, ui.tab);
    if (no) {
      ui.sheet = { info: d.put };
      return hud();
    }
    ui.more = 0;
    if (d.put === "gate") {
      ui.S.st[2].t -= B.gate.t;
      putNear(ui.S, "gate", 33.9, 74.4);
      ui.sheet = null;
    } else if (d.put === "dam") {
      if (build(ui.S, "dam", 0, 0)) {
        ui.sheet = null;
        ui.pondK = "";
        ui.cam.x = riv(DAM) + 4;
        ui.cam.y = DAM;
        keep();
      }
    } else {
      ui.placing = {
        k: d.put,
        z: B[d.put].z != null ? B[d.put].z : ui.tab,
      };
      ui.spot = null;
      ui.sheet = null;
      look(ui.placing.z);
    }
  } else if (a === "noplace") ui.placing = null;
  else if (a === "place" && ui.spot) {
    if (!badHere() && build(ui.S, ui.placing.k, ui.spot.x, ui.spot.y)) {
      mark(B[ui.placing.k].n, ui.spot.x, ui.spot.y);
      ui.placing = null;
    }
  } else if (d.job) {
    const [k, v] = d.job.split(",");
    ui.S.jobs[k] = +v;
  } else if (d.do) {
    DO[d.do].go(ui.S);
    ui.sheet = null;
  } else if (d.who) {
    ui.sheet = {
      who: +d.who,
    };
    const A = ui.act[+d.who];
    if (A) {
      ui.cam.x = A.x;
      ui.cam.y = A.y + (ui.vh * 0.18) / ui.cam.z;
      keep();
    }
  } else if (d.raze) {
    const id = d.raze === "dam" ? "dam" : +d.raze;
    if (ui.rip === id) {
      if (id === "dam") {
        lower(ui.S);
        ui.pondK = "";
      } else raze(ui.S, id);
      ui.rip = 0;
      ui.sheet = null;
    } else ui.rip = id;
  } else if (d.gate) {
    admit(ui.S, +d.gate);
    ui.sheet = null;
  }
  hud();
  if ((a && a !== "more") || d.tab || d.who) $("sheet").scrollTop = 0;
});

document.addEventListener("pointerdown", readChart);

document.addEventListener("pointermove", (e) => {
  if (e.pointerType === "mouse") readChart(e);
});

document.addEventListener("keydown", (e) => {
  const m = {
    ArrowLeft: [-2, 0],
    ArrowRight: [2, 0],
    ArrowUp: [0, -2],
    ArrowDown: [0, 2],
  }[e.key];
  if (m) {
    ui.cam.x += m[0];
    ui.cam.y += m[1];
    keep();
  } else if (e.key === "Escape") {
    ui.sheet = null;
    ui.placing = null;
    if (ui.S) hud();
  }
});

function size() {
  ui.dpr = Math.min(3, devicePixelRatio || 1);
  // the page's own size, not what is left of it if the browser has zoomed in
  const was = ui.vw;
  ui.vw = document.documentElement.clientWidth;
  ui.vh = document.documentElement.clientHeight;
  cv.width = ui.vw * ui.dpr;
  cv.height = ui.vh * ui.dpr;
  if (ui.vw !== was) ui.cam.z = clamp(ui.vw / 21, 15, 30);
  keep();
}

addEventListener("resize", size);

const save = () => {
  if (ui.S && ui.S.on && !ui.S.over)
    try {
      localStorage.setItem(KEY, JSON.stringify(ui.S));
    } catch (e) {}
};

addEventListener("pagehide", save);

document.addEventListener("visibilitychange", () => {
  if (document.hidden) save();
});

function loop(t) {
  requestAnimationFrame(loop);
  try {
    turn(t);
    ui.fails = 0;
  } catch (e) {
    console.error(e);
    if (++ui.fails === 3) {
      ui.sheet = null;
      ui.placing = null;
      if (ui.S && !ui.S.over) full("");
    }
  }
}

function turn(t) {
  const dt = Math.min(0.1, (t - ui.last) / 1000 || 0);
  ui.last = t;
  if (!ui.S) return;
  // behind the title the camera drifts down the river. Then it walks the three levels, as fast as you care to read
  if (ui.tour != null) {
    const [x, y] = [ui.cam.x, ui.cam.y];
    look(WALK[ui.tour][0]);
    const e = 1 - Math.exp(-dt * 2.6);
    ui.cam.x = x + (ui.cam.x - x) * e;
    ui.cam.y = y + (ui.cam.y - y) * e;
  } else if (!ui.S.on && !$("full").hidden) {
    ui.cam.y = 14 + 28 * (1 - Math.cos(t / 9000));
    ui.cam.x = riv(Math.max(12, ui.cam.y)) + 1;
    keep();
  }
  const shut = $("full").hidden,
    stop =
      !shut ||
      ui.tour != null ||
      ui.S.sit ||
      ui.placing ||
      waitingOn(ui.S) ||
      (ui.sheet &&
        !ui.sheet.lv &&
        ui.sheet.lv !== 0 &&
        !ui.sheet.who &&
        !ui.sheet.b &&
        ui.sheet !== "work" &&
        ui.sheet.steps == null &&
        ui.sheet !== "people");
  if (ui.S.on && !ui.S.over && shut) {
    if (beat(ui.S)) hud();
    if (ui.S.last0) {
      ui.sheet = null;
      ui.placing = null;
      full(lastIntro());
      hud();
      save();
    } else if (ui.S.sit && ui.S.shown !== ui.S.ci) {
      ui.S.shown = ui.S.ci;
      ui.sheet = null;
      ui.placing = null;
      ui.pairAt = null;
      ui.peek = 0;
      hud();
      seasonH();
      save();
    }
  }
  if (!stop && ui.speed && !ui.S.over && ui.S.on) {
    tick(ui.S, dt * ui.speed * 0.125);
    const now =
      (ui.S.waiting ? "g" : "") +
      (ui.S.sch.pitch ? "i" : "") +
      (ui.S.trader && !ui.S.trader.hush ? "t" : "") +
      "!".repeat(alarms(ui.S).filter((q) => q.hot > 1).length);
    if (now.length > ui.held.length && ui.speed > 1) ui.speed = 1;
    ui.held = now;
  }
  if (ui.dayN !== (ui.S.day | 0)) {
    ui.dayN = ui.S.day | 0;
  }
  if (shut && !(ui.sheet && stop)) walkers(dt * (ui.speed ? Math.min(2.2, 0.55 + ui.speed * 0.35) : 0));
  if (ui.S.over && ui.S.on && !ui.S.told) {
    ui.S.told = 1;
    ui.sheet = null;
    ui.placing = null;
    hud();
    ending();
  }
  frame();
  if ((ui.hudT += dt) > 0.25) {
    ui.hudT = 0;
    if (!ui.S.over) hud();
  }
  if ((ui.saveT += dt) > 20) {
    ui.saveT = 0;
    save();
  }
}

paint();

scorch();

size();

ui.S = newGame(7);

ui.S.sit = null;

hud();

title();

window.__c = {
  get S() {
    return ui.S;
  },
  set sheet(v) {
    ui.sheet = v;
    hud();
  },
  get sheet() {
    return ui.sheet;
  },
  endTour,
  set speed(v) {
    ui.speed = v;
  },
  set tab(v) {
    ui.tab = v;
  },
  get cam() {
    return ui.cam;
  },
  set cam(v) {
    Object.assign(ui.cam, v);
    keep();
  },
  CAN,
  begin,
  hud,
  full,
};

requestAnimationFrame(loop);

// GitHub and the browser both hold on to old copies for a while. Ask for the newest number, and go and get it
if (location.hostname.endsWith(".github.io"))
  fetch("version.txt?" + Date.now(), { cache: "no-store" })
    .then((r) => (r.ok ? r.text() : BUILD))
    .then((v) => {
      v = v.trim();
      if (/^\w{4,12}$/.test(v) && v !== BUILD && !ui.S.on && !location.search.includes(v)) location.replace("?v=" + v);
    })
    .catch(() => {});
