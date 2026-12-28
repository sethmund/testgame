// The bars, the buttons, and which panel is open.
import { B } from "../data/buildings.js";
import { REQ } from "../data/forks.js";
import { GOALS } from "../data/goals.js";
import { NM } from "../data/levels.js";
import { WALK, isOpen } from "../data/opening.js";
import { TROUBLES, WAYS } from "../data/troubles.js";
import { badHere } from "../draw/frame.js";
import { ICON, portrait, url } from "../draw/looks.js";
import { alarms } from "../sim/alarm.js";
import { room } from "../sim/building.js";
import { CAL, now, year } from "../sim/calendar.js";
import { stays } from "../sim/trade.js";
import { openT } from "../sim/troubles.js";
import { cap } from "../sim/util.js";
import {
  bH,
  buildH,
  damH,
  dealsH,
  forkH,
  gateH,
  goalH,
  ideasH,
  levelH,
  peopleH,
  pitchH,
  roadH,
  stepsH,
  troubleH,
  whoH,
  wks,
  workH,
  workedH,
} from "./panels.js";
import { $, snap, ui } from "./state.js";
import { alarmH, alarmsH, factL, infoH, plainly, rushH, tradeH } from "./watch.js";
import { D2, cnt, outlook, price, speaker, tcol } from "./words.js";

export function set(id, h) {
  if (snap[id] !== h) {
    snap[id] = h;
    $(id).innerHTML = h;
  }
}

/* somebody has said something and is standing there. The days can wait */
export const waitingOn = (S) => !!(S.voice || S.ideas.fresh.length || S.ideas.pitch);

export function hud() {
  const C = now(ui.S),
    n = ui.S.ppl.length,
    o = outlook(ui.S.terms),
    dw = !C.wet && (!o.ok || ui.S.shutAt === ui.S.ci);
  set(
    "bar",
    `<div><b>Year ${year(ui.S)}</b><small>${waitingOn(ui.S) ? "Waiting for you" : `${C.wet ? "Rain" : "Dry"}, ${wks(C.left)} left`}</small><div style="height:5px;border-radius:3px;background:#0007;margin-top:2px;max-width:96px"><i style="display:block;height:100%;border-radius:3px;background:${C.wet ? "#5fb0c4" : "var(--gold)"};width:${Math.round((C.d / C.n) * 20) * 5}%"></i></div></div>${isOpen(ui.S, "levels") ? `<div><b class="${dw || ui.S.R < ui.S.cap * 0.15 ? "lo" : ""}">${ui.S.R | 0}<span class="dim" style="font-size:13px;font-weight:500">/${ui.S.cap}</span></b><small class="${dw ? "lo" : ""}">${C.wet ? "reservoir" : ui.S.shutAt === ui.S.ci ? "sluice shut" : `${Math.min(99, o.d)} days left`}</small></div>` : ""}${isOpen(ui.S, "people") ? `<button data-act="people" class="ppl"><b>${n}</b><small>people</small></button>` : `<div><b>${n}</b><small>people</small></div>`}<div id="speed"><button data-act="pause" aria-label="${ui.speed ? "Pause" : "Play"}" aria-pressed="${!ui.speed}">${ui.speed ? "❚❚" : "▶"}</button><button data-act="fast" aria-label="Speed">${ui.speed > 1 ? ui.speed : 1}×</button></div>`,
  );
  set(
    "lv",
    !isOpen(ui.S, "levels")
      ? ""
      : NM.map((n, z) => {
          const t = ui.S.tr[z],
            f = D2(z, "f"),
            w = D2(z, "w");
          return `<button data-lv="${z}" aria-pressed="${!!(ui.sheet && ui.sheet.lv === z)}">${n}<span class="tb"><i style="width:${Math.round(t / 4) * 4}%;background:${tcol(t)}"></i></span>${ui.S.away[z] ? `<span class="st" style="color:var(--bad)">not talking</span>` : `<span class="st"><span style="color:${f < 6 ? "var(--bad)" : f < 14 ? "var(--gold)" : "inherit"}"><img alt="food" src="${url(ICON.f())}">${f}d</span><span style="color:${w < 6 ? "var(--bad)" : w < 12 ? "var(--gold)" : "inherit"}"><img alt="water" src="${url(ICON.w())}">${w}d</span></span>`}</button>`;
        }).join(""),
  );
  set(
    "news",
    ui.sheet || !$("full").hidden
      ? ""
      : ui.S.news
          .filter((e) => ui.S.day - e.t < 1.2 + ui.speed * 1.2)
          .slice(isOpen(ui.S, "levels") ? -2 : -1)
          .map(
            (e) =>
              `<span class="${e.kind} ${e.z >= 0 ? `z${e.z}` : ""}">${e.z >= 0 && !e.text.includes(NM[e.z]) ? `<i class="f${e.z}">${NM[e.z]}</i> ` : ""}${e.text}</span>`,
          )
          .join(""),
  );
  const c = [],
    rp = ui.S.req && ui.S.ppl.find((p) => p.id === ui.S.req.id);
  if (ui.placing) {
    const no = ui.spot && badHere();
    c.push(
      `<div class="box" style="padding:9px 11px"><b>${B[ui.placing.k].n}</b> <span class="dim" style="font-weight:500">${ui.spot ? no || `${price(ui.placing.k)}. Tap any green ground to move it.` : room(ui.S, ui.placing.k, ui.placing.z).length ? (ui.placing.k === "field" ? "Gold is black river mud. It grows twice as much, and the river comes back for it." : "Tap the green ground.") : ui.placing.k === "wheel" ? "Every good stretch of the river is taken." : B[ui.placing.k].turned ? "No free ground near a wheel with push to spare. Something would have to come down." : "There is no ground left for one. Something would have to come down."}</span>${factL(ui.placing.k, ui.placing.z)}<div class="deal"><button data-act="noplace" style="background:var(--deep);color:var(--ink)">Cancel</button><button class="go" data-act="place" ${!ui.spot || no ? "disabled" : ""}>Build it here</button></div></div>`,
    );
  } else if (!ui.sheet) {
    const Q = GOALS[ui.S.ch];
    if (ui.S.sit) c.push(`<button data-act="sit">They are waiting at the table</button>`);
    else {
      if (Q && isOpen(ui.S, "levels")) {
        const l = Q.g(ui.S),
          k = l.filter((a) => a[1]).length,
          dl = goalDays(Q);
        c.push(
          `<button data-act="goal" class="aim ${dl < 15 && k < l.length ? "soon" : ""}"><b>${Q.n}</b><span>${k} of ${l.length}, ${dl} days left</span></button>`,
        );
      }
      if (ui.S.waiting && isOpen(ui.S, "road") && !ui.S.voice)
        c.push(`<button data-act="gate">${cap(cnt(ui.S.waiting.n))} people at the gate</button>`);
      if (ui.S.trader && !ui.S.trader.hush)
        c.push(
          `<button data-act="trade" class="aim"><b>A trader at the gate</b><span>${stays(ui.S) === 1 ? "last day" : `${stays(ui.S)} days`}</span></button>`,
        );
      if (rp)
        c.push(
          `<button data-act="fork" class="ask z${rp.z}"><img alt="" src="${portrait(rp)}"><span>${REQ[ui.S.req.k].big}</span></button>`,
        );
    }
  }
  // what is about to go wrong, worst first
  const al = ui.sheet || ui.placing || ui.S.sit ? [] : alarms(ui.S);
  if (al.length && !waitingOn(ui.S)) {
    const bell = (q) =>
      `<button data-al="${q.id}" class="aim alarm z${q.z} ${q.hot > 1 ? "hot" : ""}"><b><i class="f${q.z}">${NM[q.z]}</i>${plainly(q.t)}</b><span>${q.s}</span></button>`;
    // two at most, and only one if nothing is urgent
    const top = al.slice(0, al[1] && al[1].hot > 1 ? 2 : 1),
      more = al.length - top.length;
    c.unshift(
      ...top.map(bell),
      more
        ? `<button data-act="alarms" class="aim slimmer"><b>${more} more ${more > 1 ? "warnings" : "warning"}</b><span>see all</span></button>`
        : "",
    );
  }
  // somebody has something to say
  const V = ui.S.voice;
  if (V && !ui.sheet && !ui.placing && !ui.S.sit) {
    const p = speaker(V.z);
    c.push(
      `<div class="box voice"><img alt="" src="${portrait(p)}"><div><b class="f${V.z}">${p.n}</b> <span class="dim">${NM[V.z]}</span><p>${V.text}</p></div><button class="go" data-act="heard">${V.go[2]}</button></div>`,
    );
  }
  // or something is wrong, or something is done
  const I = ui.S.ideas;
  if (!V && !ui.sheet && !ui.placing && !ui.S.sit) {
    if (I.fresh.length) c.unshift(workedH(I.fresh[0]));
    else if (I.pitch) c.unshift(pitchH(I.pitch));
    else if (isOpen(ui.S, "ideas")) {
      // it stays where you can see it, and so does what it is costing
      const l = openT(ui.S);
      if (I.on)
        c.unshift(
          `<button data-act="ideas" class="aim"><b>${WAYS[I.on.k].n}</b><span>${wks(I.on.left)} left</span></button>`,
        );
      else if (l.length)
        c.unshift(
          `<button data-trouble="${l[0]}" class="aim soon z${TROUBLES[l[0]].z}"><b>${TROUBLES[l[0]].n}</b><span>${TROUBLES[l[0]].cost(ui.S)}</span></button>`,
        );
    }
  }
  const quiet = ui.tour != null || !ui.S.on;
  set(
    "call",
    ui.tour != null && ui.S.on
      ? `<div class="box walk"><b ${ui.tour < 3 ? `class="f${WALK[ui.tour][0]}"` : ""}>${WALK[ui.tour][1]}</b><p>${WALK[ui.tour][2]}</p><button class="go" data-act="onward">${ui.tour < WALK.length - 1 ? "Go on" : "Start"}</button><i class="dots">${WALK.map((_, i) => `<u ${i === ui.tour ? 'class="on"' : ""}></u>`).join("")}</i></div>`
      : quiet
        ? ""
        : c.join(""),
  );
  const free = isOpen(ui.S, "ideas") ? openT(ui.S).length : 0;
  const b = (k, t) =>
    isOpen(ui.S, k === "deals" ? "road" : k)
      ? `<button data-act="${k}" aria-pressed="${ui.sheet === k}">${t}</button>`
      : "";
  $("top").hidden = quiet;
  set(
    "acts",
    quiet || ui.placing || (ui.S.sit && !ui.peek)
      ? ""
      : b("build", "Build") +
          b("work", "Work") +
          b("ideas", free ? `Troubles<i class="dot">${free}</i>` : "Troubles") +
          b("deals", "Deals"),
  );
  const f = ui.sheet;
  let h = "";
  if (f === "build") h = buildH();
  else if (f === "work") h = workH();
  else if (f === "ideas") h = ideasH();
  else if (f === "deals") h = dealsH();
  else if (f === "goal") h = goalH();
  else if (f === "fork") h = forkH();
  else if (f === "road") h = roadH();
  else if (f === "people") h = peopleH();
  else if (f === "gate") h = gateH();
  else if (f === "dam") h = damH();
  else if (f === "story")
    h = `<h2>Story so far</h2><ul class="log">${ui.S.log
      .slice(0, 45)
      .map(
        (e) =>
          `<li class="${e.kind} ${e.z >= 0 ? `z${e.z}` : ""}"><b>${CAL[e.ci].wet ? "Rains" : "Dry"} ${CAL[e.ci].y}</b>${e.z >= 0 && !e.text.includes(NM[e.z]) ? `<i class="f${e.z}">${NM[e.z]}</i> ` : ""}${e.text}</li>`,
      )
      .join(
        "",
      )}</ul><button data-act="restart" style="width:100%;margin-top:10px">${ui.rip ? "Tap again to leave this canyon" : "Start again"}</button>`;
  else if (f && f.lv != null) h = levelH(f.lv);
  else if (f && f.tr) h = troubleH(f.tr);
  else if (f && f.al) h = alarmH(f.al);
  else if (f && f.info) h = infoH(f.info);
  else if (f === "alarms") h = alarmsH();
  else if (f === "trade") h = tradeH();
  else if (f === "rush") h = rushH();
  else if (f && f.steps != null) h = stepsH(f.steps);
  else if (f && f.who) h = whoH(f.who);
  else if (f && f.b) h = bH(f.b);
  $("sheet").hidden = !h;
  set("sheet", h);
}

export const goalDays = (Q) => {
  const c = CAL[Q.ci];
  return Math.max(0, Math.ceil(c.s + c.n - ui.S.day));
};
