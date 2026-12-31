/* what is standing there already */
const pc = (f) => `${f >= 1 ? "+" : "−"}${Math.round(Math.abs(f - 1) * 100)}%`,
  num = (v) => (Math.abs(v) < 9.95 ? v.toFixed(1).replace(/\.0$/, "") : fmt(v));
const facts = (k, p) => {
  const c = count(S),
    z = BUILD[k]?.z ?? 2,
    ab = S.ab9 || [1, 1, 1],
    ok = sound(S),
    F = [],
    add = (n, f) => {
      if (Math.abs(f - 1) > 0.015) F.push([n, f]);
    },
    sick = () => {
      add("Sick, or walking too far", ab[z]);
      add("Things need mending", ok);
    },
    dry = S.sky === "drought",
    P9 = S.pol;
  let base = 0,
    unit = "",
    does = "",
    rest = [];
  if (k === "mine") {
    does = "Digs ore for the works to melt.";
    base = 34;
    unit = "ore a year";
    if (has(S, "fset")) add(WAY.fset.n, up9(S, "fset", 1.8));
    if (has(S, "prop")) add(WAY.prop.n, up9(S, "prop", 1.5));
    add(S.mul.ore < 1 ? "The seam is thin" : "A deep seam", S.mul.ore);
    add("Iron stoves and the rail", 1 + 0.2 * eff(S, 0));
    add("Digging deeper every year", 0.4 + 0.6 * Math.exp(-S.dug / 2600));
    add("Short of tools", (0.6 + 0.5 * S.tl[0]) / 1.1);
    add("Not enough hands", Math.min(1, c.w[0] / Math.max(1, S.B.mine * 25)));
    sick();
    rest = [
      ["Work for", "25 Highlanders"],
      ["Waiting at the top", `${num(S.om || 0)} ore`],
      ["Sent down last year", `${num(-(S.ac1?.[0].o["Sent down"] || 0))} ore`],
    ];
  }
  if (k === "works") {
    const cut = [0.14, 0.32, 0.58][P9.forge];
    does =
      "Melts ore into iron. Some is made into tools, which let the fields and the mine do more, and the rest is the iron everybody builds with.";
    base = 8;
    unit = "iron a year, before it is shared out";
    if (has(S, "night")) add(WAY.night.n, up9(S, "night", 1.5));
    if (has(S, "race")) add(WAY.race.n, up9(S, "race", 1.35));
    add("Short of ore", 0.42 + 0.58 * (S.ob ?? 1));
    add("Short of timber to burn", 0.35 + 0.65 * (S.tb ?? 1));
    if (dry) add("The river is low", 0.45);
    add("Sick, or walking too far", 0.35 + 0.65 * ab[1]);
    add("Not enough hands", Math.min(1, (c.w[1] * 0.6) / Math.max(1, S.B.works * 18)));
    add("Things need mending", ok);
    rest = [
      ["Goes into tools", `${Math.round(100 - cut * 100)}%`],
      ["Goes to build with", `${Math.round(cut * 100)}%`],
      ["Tools made, of those promised", `${Math.round(100 * Math.min(1, S.strain ?? 1))}%`],
      ["Iron made last year, by all of them", num(S.ac1?.[1].i["Made by the works"] || 0)],
    ];
  }
  if (k === "saw") {
    does = "Saws timber into lumber. Everything in the canyon is built of it.";
    base = 48;
    unit = "lumber a year";
    if (dry) add("The river is low", 0.5);
    add("Sick, or walking too far", 0.35 + 0.65 * ab[1]);
    add("Not enough hands", Math.min(1, c.w[1] / Math.max(6, S.B.saw * 6)));
    add("Things need mending", ok);
    add("Waiting for timber, or for room", Math.min(1, Math.max(0.02, S.sawn ?? 1)));
    rest = [
      ["Timber waiting", `${num(S.Rw[1])} of ${capR(S, 1)}`],
      ["Lumber stacked", `${num(S.Tz[1])} of ${capT(S, 1)}`],
    ];
  }
  if (k === "camp") {
    does = "Cuts what grows back, and keeps it stacked until the Midlands come for it.";
    base = CAMP;
    unit = "timber a year";
    add(S.mul.wood < 1 ? "Poor timber" : "Tall timber", S.mul.wood);
    sick();
    rest = [
      ["Room for", "30 timber"],
      ["Stacked at all the camps", `${num(S.Rw[2])} of ${capR(S, 2)}`],
    ];
  }
  if (k === "farm") {
    does = "Grows what everybody eats. A person eats about one food in a year.";
    base = 140;
    unit = "food a year";
    if (p) {
      if (!p.wet) add("Too far from water", dry ? 0.12 : 0.42);
      if (bogAt(S, p.x, p.y)) add("The marsh has come over it", 0.35);
      if (cell(p.x, p.y) === 4) add("Black ground the marsh left", 1.3);
    } else if (dry) add("No rain, away from the water", 0.12);
    add(S.mul.soil < 1 ? "Sour ground" : "Black ground", S.mul.soil);
    if (has(S, "fresh")) add(WAY.fresh.n, up9(S, "fresh", 1.35));
    if (has(S, "rot")) add(WAY.rot.n, up9(S, "rot", 1.24));
    add("Tools", (0.74 + 0.33 * S.tl[2]) / 0.9);
    add("Iron plows", 1 + 0.18 * eff(S, 2));
    add("What the works leave in the river", 1 - (S.slag || 0));
    add("This year’s weather", S.clim || 1);
    add("Not enough hands", Math.min(1, c.w[2] / Math.max(1, S.B.farm * 33)));
    sick();
    rest = [
      ["Work for", "33 Lowlanders"],
      ["Last harvest, all of it", `${num(S.made || 0)} food`],
    ];
  }
  if (BUILD[k]?.home) {
    does = {
      cabin: "Beds with a stove, so nobody freezes. The stoves burn timber.",
      barr: "Dry beds. Everybody who does not get one is in a shack.",
      stilt: "Beds up out of the water, away from what crawls and what floods.",
    }[k];
    base = BUILD[k].home;
    unit = "beds";
    if (k === "barr") {
      if (has(S, "stack")) add(WAY.stack.n, up9(S, "stack", 1.75));
      if (has(S, "brick")) add(WAY.brick.n, up9(S, "brick", 1.4));
    }
    add("Things need mending", ok);
    if (p) {
      rest = [
        ["Living here", num(Math.floor(p.n || 0))],
        ["Of the day spent walking", `${Math.round(p.w || 0)}%`],
        ["Well close by", p.cv ? "Yes" : "No"],
      ];
      if (k === "barr")
        rest.push(["Bathhouse close by", p.ba ? "Yes" : "No"], ["Market close by", p.mk ? "Yes" : "No"]);
    }
  }
  if (BUILD[k]?.well) {
    does =
      "Clean water at one end and a pit at the other. Fewer of them catch what comes by water. It does next to nothing about the rest.";
    rest = [["Serves", "4 homes, if they are close"], ...(p ? [["Using it now", `${p.use || 0}`]] : [])];
  }
  if (k === "far") {
    does =
      "The sick are looked after a long way from everybody else. Fewer of them die, and fewer catch it. It does nothing unless Rules says the sick are sent here.";
    base = 40;
    unit = "beds";
    add("Things need mending", ok);
    rest = [
      ["Beds in all of them", num(S.far || 0)],
      ["The sick are", ["kept at home", "sent here", "put out of the house"][P9.sick]],
    ];
  }
  if (k === "bath") {
    does = "Less filth in the city, so fewer people fall ill from it. It burns timber.";
    rest = [
      ["Serves", "the 8 nearest barracks"],
      ["Burns", "1.5 timber a year"],
      ...(p ? [["Using it now", `${p.use || 0}`]] : []),
    ];
  }
  if (k === "mkt") {
    does =
      "Food gets round better when there is not much of it, and old arguments fade faster. So does sickness get round, a little.";
    rest = [["Serves", "the 14 nearest barracks"], ...(p ? [["Using it now", `${p.use || 0}`]] : [])];
  }
  if (k === "hall") {
    does = "Everybody is readier to agree to things, and slow schemes pay off sooner. One is enough.";
  }
  if (k === "cist")
    does = "Snowmelt under a lid. In a dry year each one saves a twentieth of the harvest, up to four of them.";
  if (k === "hearth") {
    does = "Fewer people freeze.";
    rest = [
      ["Keeps warm", "about 110 people"],
      ["Burns", "1.2 timber a year"],
    ];
  }
  if (k === "levee") {
    does = "Floods drown fewer people and take fewer farms.";
    base = 0;
    rest = [
      ["Each one", "−16% from a flood"],
      ["All of them now", `−${Math.round(Math.min(65, 16 * S.B.levee))}% (65% at most)`],
    ];
  }
  if (k === "smoke") {
    does = "Fish and game, hung until they keep. It does not go black, and it does not go gray.";
    base = 9;
    unit = "food at every harvest";
  }
  if (k === "gran") {
    does = "Keeps grain dry. What will not fit stands outside and goes black.";
    base = 210;
    unit = "food kept dry";
    add("Things need mending", ok);
    rest = [
      ["In store", num(S.fd[2])],
      ["Dry room in all of them", num(dryRoom(S))],
    ];
  }
  if (KY.includes(k)) {
    does = "Somewhere to keep lumber. Bigger things need more of it in one place before anybody can start.";
    base = 40;
    unit = "more lumber";
    rest = [[`The ${LEVELS[z]} have`, `${num(S.Tz[z])} of ${capT(S, z)}`]];
  }
  if (KS.includes(k)) {
    does = "Somewhere to keep iron.";
    base = 20;
    unit = "more iron";
    rest = [[`The ${LEVELS[z]} have`, `${num(S.Iz[z])} of ${capI(S, z)}`]];
  }
  if (k === "grave") {
    does = "Where the dead go. It matters what is downhill of it.";
    base = 240;
    unit = "places";
    if (p) rest = [["In it", num(p.dead || 0)]];
  }
  const now = F.reduce((a, [, f]) => a * f, base);
  return (
    `<p>${does}</p>${base || rest.length ? `<table class="acc fx"><tbody>${base ? `<tr><th>${F.length ? "To begin with" : "Each one"}</th><td>${num(base)}</td></tr>${F.map(([n, f]) => `<tr><th>${n}</th><td class="${f < 1 ? "bad" : "good"}">${pc(f)}</td></tr>`).join("")}${F.length ? `<tr class="sum"><th>Now, ${unit}</th><td>${num(now)}</td></tr>` : `<tr class="sum"><th class="dim">${cap9(unit)}</th><td></td></tr>`}` : ""}${rest.map(([a, b]) => `<tr><th>${a}</th><td class="w">${b}</td></tr>`).join("")}</tbody></table>` : ""}` +
    vsLine(k)
  );
};
const thing = (p) => {
  const q = BUILD[p.k],
    z = q.z;
  measure(S);
  const cap = perHome(S, z) * sound(S),
    f = q.home ? feelsAt(p) : 0;
  veil(
    `<h2>${nameOf(p.k)}</h2>${q.home ? `<div class="meter"><b style="width:${Math.min(100, (100 * (p.n || 0)) / Math.max(1, cap))}%"></b></div>` : ""}${facts(p.k, p)}${q.home && willing(f) < 0.5 ? '<p class="bad">Most people think it is too far to walk.</p>' : ""}${p.k === "gran" && S.fd[2] > dryRoom(S) + 8 ? '<p class="bad">What will not fit is standing outside, going black.</p>' : ""}${p.k === "mine" && (S.om || 0) > 6 ? '<p class="bad">Ore is waiting for somebody to bring it down.</p>' : ""}<div class="act2" style="grid-template-columns:1fr 1fr"><button type="button" data-shut>Leave it</button><button type="button" data-pull="${p.id}" ${p.k === "grave" || (S.B[p.k] < 2 && !q.home && !q.well && !/far|bath|mkt|hall|cist|hearth|levee|smoke|yard|store|yd|st\d/.test(p.k)) ? "disabled" : ""}>Pull it down</button></div>`,
    "thing",
  );
};
const thing2 = (p) => {
  const n = { f: "Farm", t: "Timber camp", x: "Coming down", o: "Cleared ground" }[p.s],
    id = `${p.x},${p.y}`,
    y = Math.max(1, Math.ceil(p.v * FELL));
  veil(
    `<h2>${n}</h2><p>${{ f: p.wet ? "Good ground by the water, and the first to go under in a flood." : "Thin ground, away from the water. Less than half a harvest.", t: `Cuts what grows back, about ${CAMP} loads a year, for as long as anybody wants.`, x: `About ${y} more year${y > 1 ? "s" : ""} and it will all be down.`, o: p.wet ? "By the water. A farm here would give all a farm can." : "Away from the water. A farm here would give less than half." }[p.s]}</p>${p.s === "f" ? facts("farm", p) : p.s === "t" ? facts("camp", p) : ""}<div class="act2" style="grid-template-columns:1fr 1fr">${p.s === "o" ? `<button type="button" data-shut>Leave it</button><button type="button" class="main" data-farm="${id}">Farm it, ${cost(S, "farm").t} lumber</button>` : p.s === "t" ? `<button type="button" data-patch="give,${id}">Take it out</button><button type="button" data-patch="fell,${id}">Clear it all</button>` : p.s === "f" ? `<button type="button" data-shut>Leave it</button><button type="button" data-patch="give,${id}" ${S.B.farm < 2 ? "disabled" : ""}>Give it up</button>` : '<button type="button" data-shut>Good</button>'}</div>`,
    "thing",
  );
};
