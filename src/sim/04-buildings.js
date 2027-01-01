// What you put up. Shacks go up by themselves. t, i: lumber and iron. y: years for one crew
// The Lowlands. Every piece somebody has done something to: t a timber camp, x being cut down, o cleared, f a farm. Everything else is woods, or the meadow round the foot of the mound
const CAMP = 12,
  CLEAR = 3,
  FELL = 4,
  WOODS = 44,
  WETD = 44;
const patch = (s, x, y) => ({
  s,
  x: Math.round(x),
  y: Math.round(y),
  v: 1,
  wet: waterD(x, y) < WETD ? 1 : 0,
  m: meadow(x, y) ? 1 : 0,
});
const newLand = () => [];
const plots = (S, s) => S.land.filter((p) => p.s === s).length;
function fell(S, at) {
  if (S.lost[2]) return false;
  const p = S.land.find((q) => q.s === "t" && Math.hypot(q.x - at.x, q.y - at.y) < 1);
  if (p) {
    S.B.camp--;
    p.s = "x";
    p.v = 1;
  } else {
    if (fit(S, "clear", at)) return false;
    S.land.push(patch("x", at.x, at.y));
  }
  if (waterD(at.x, at.y) < WETD) sore(S, 2, 1, 2, 2);
  S.pv++;
  return true;
}
function giveUp(S, p) {
  if (p.s === "f") {
    if (S.B.farm < 2) return;
    S.B.farm--;
    if (p.m) S.land.splice(S.land.indexOf(p), 1);
    else p.s = "o";
  } else if (p.s === "t") {
    S.B.camp--;
    S.land.splice(S.land.indexOf(p), 1);
  } else if (p.s === "x" && p.v > 0.97) S.land.splice(S.land.indexOf(p), 1);
  S.pv++;
}
const TUNE = Object.assign(
  {
    saw: 48,
    split: 7,
    hab: 1,
    word: 1,
    ik: 0.55,
    scr: 0.5,
    crop: 6.7,
    rot: 0.2,
    refill: 1.5,
    pj: 4.2,
    gn: 1,
    wave: 0.85,
    shift: 0.3,
    grow: 1,
    keep: 0.026,
    way: 1.35,
    sev: 2.8,
    boom: 0.8,
    floor: 0.65,
    sr: 16,
    sw: 0.024,
    sl: 0.8,
    sd: 0.22,
    hr: { moth: 1.3, glass: 1.6, kneel: 2.2, thorn: 1.6, lodger: 1.6, ember: 1.7, vow: 1.5, mega: 1.5 },
    slag: 0.018,
    big: 1.4,
    lo: 0.55,
    trickle: 0.65,
    wild: 24,
    grace: 5,
    tired: 0.18,
    grudge: 0.2,
    hunger: 60,
    forget: 3,
    snap: 84,
    vec: 0.8,
    wat: 0.5,
    boma: 0.13,
    deadly: [0.89, 2.5, 3.95],
    last: 0.2,
    // how many people it takes before a sickness never runs out of somebody new, and how hard it goes on them after that
    ccs: 1000,
    stay: 0.2,
    toll: 0.5,
    wane: 0.15,
    // the share of the sick beds it never gives back, and how much less ready it leaves them for anything else
    beds: 0.35,
    worn: 0.16,
    // years without one before they start to forget, how many of them there have to be, and what forgetting costs when it comes
    quiet: 8,
    many: 900,
    slip: 0.6,
    rust: 0.14,
    nag: 0.15,
    nagm: 0.8,
    // whoever got up from one sickness, when the other one it opens the door to comes round
    wake: 1.6,
    wakecf: 1.3,
    // nobody sleeps well in turf, in a shack or in a hut. What it takes off a day's work if all of them do, and what it adds to the babies
    poor: [0.18, 0.2, 0.18],
    cot: [0.3, 0.45, 0.42],
    // a level with no proper houses in it is not ready for anything
    roof: [0.03, 0.18, 0.17],
    // building it properly is free to decide and dearer to do
    proper: 1.5,
  },
  typeof process !== "undefined" && process.env.TUNE ? JSON.parse(process.env.TUNE) : {},
);
const BUILD = {
  mine: { z: 0, n: "Mine", t: 10, i: 5, y: 0.8, d: "Work for 25 Highlanders. Ore, until the seam thins" },

  cist: {
    z: 0,
    n: "Cistern",
    t: 10,
    i: 3,
    y: 0.7,
    d: "Snowmelt, kept under a lid. It goes down the hill in a dry year",
  },
  hearth: {
    z: 0,
    n: "Long hearth",
    t: 14,
    i: 3,
    y: 0.8,
    d: "One fire that is never let out, with benches all round it. Fewer of them freeze",
  },
  cabin: {
    z: 0,
    n: "Cabins",
    home: 25,
    t: 8,
    i: 1,
    y: 0.6,
    d: "A row of five with a stove in each. Beds for 25. Nobody freezes, and they burn timber",
  },
  barr: { z: 1, n: "Barracks", home: 50, t: 14, i: 3, y: 0.6, d: "Dry beds for 50" },
  grave: {
    z: 2,
    n: "Burying ground",
    t: 0,
    i: 0,
    y: 0.1,
    d: "One does for all three levels. Room for about 240, and the old ones make way for the new. It can go anywhere there is a spade’s depth of ground",
  },
  stilt: {
    z: 2,
    n: "Stilt houses",
    home: 40,
    t: 9,
    i: 1,
    y: 0.6,
    d: "Four of them, with the goats underneath. Beds for 40, out of the water and off the ground",
  },
  w0: { z: 0, n: "Wells and privies", well: 1, t: 5, i: 1, y: 0.4, d: "" },
  w1: { z: 1, n: "Wells and privies", well: 1, t: 5, i: 1, y: 0.4, d: "" },
  w2: { z: 2, n: "Wells and privies", well: 1, t: 5, i: 1, y: 0.4, d: "" },
  works: {
    z: 1,
    n: "Works",
    t: 18,
    i: 9,
    y: 0.9,
    d: "Has its own wheel, so it has to stand by the river. Makes tools for about 150 people, and all the iron anybody builds with",
  },
  saw: {
    z: 1,
    n: "Sawmill",
    t: 9,
    i: 3,
    y: 0.6,
    d: "Has its own wheel, so it has to stand by the river. Turns about 48 timber into lumber in a year",
  },
  far: {
    z: 1,
    n: "Sanatorium",
    t: 16,
    i: 4,
    y: 0.9,
    d: "Beds for 40, a long way from anybody. The sick come in from all three levels",
  },
  bath: {
    z: 1,
    n: "Bathhouse",
    t: 10,
    i: 3,
    y: 0.7,
    d: "For the eight nearest barracks. Less filth, and it burns timber",
  },
  mkt: {
    z: 1,
    n: "Market",
    t: 14,
    i: 2,
    y: 0.7,
    d: "For fourteen barracks. Food gets round, and old arguments get talked out. So does everything else",
  },
  hall: {
    z: 1,
    n: "Meeting hall",
    t: 18,
    i: 5,
    y: 1,
    d: "One is enough. Slow schemes pay off sooner, and deals come easier",
  },
  levee: { z: 2, n: "River wall", t: 13, i: 2, y: 1, d: "Stone and clay along the bank. Floods take less" },
  smoke: {
    z: 2,
    n: "Smokehouse",
    t: 9,
    i: 2,
    y: 0.6,
    d: "Fish and game, hung until they are mostly smoke. It keeps when grain does not",
  },
  farm: { z: 2, n: "Farm", t: 8, i: 0, y: 0.6, d: "Work for 33 hands. It has to have open ground, and it wants water" },
  camp: {
    z: 2,
    n: "Timber camp",
    t: 0,
    i: 1,
    y: 0.4,
    d: "Takes what grows back, every year, for good, and keeps 30 timber stacked until somebody comes for it",
  },
  gran: {
    z: 2,
    n: "Granary",
    t: 11,
    i: 2,
    y: 0.6,
    d: "Keeps a year of food dry for 200. What will not fit stands outside and goes black",
  },
  yard: { z: 2, n: "Lumber yard", t: 5, i: 1, y: 0.4, d: "Room for another 40 lumber" },
  yd1: { z: 1, n: "Lumber yard", t: 5, i: 1, y: 0.4, d: "Room for another 40 lumber" },
  yd0: { z: 0, n: "Lumber yard", t: 5, i: 1, y: 0.4, d: "Room for another 40 lumber" },
  st0: {
    z: 0,
    n: "Iron store",
    t: 9,
    i: 1,
    y: 0.5,
    d: "Room for another 20 iron. It comes up with the tools, if the tools come up",
  },
  st2: {
    z: 2,
    n: "Iron store",
    t: 9,
    i: 1,
    y: 0.5,
    d: "Room for another 20 iron. It comes down with the tools, if the tools come down",
  },
  store: {
    z: 1,
    n: "Iron store",
    t: 9,
    i: 1,
    y: 0.5,
    d: "Room for another 20 iron. The nearer it is, the faster things go up",
  },
};
// nobody walks more than a quarter of the day if they can help it. A well takes ten off how far it feels
const HOME = ["cabin", "barr", "stilt"],
  ROUGH = [0.4, 1, 0.22],
  WELL = 10,
  SPAN = 4,
  willing = (f) => clampN((31 - f) / 18, 0, 1),
  feelsAt = (p) => p.w - WELL * (p.cv || 0) - 5 * (p.mk || 0);
const DAMP = (p) => {
  const d = p.wd;
  return d < 50 ? 0.3 : d < 100 ? 0.2 : d < 170 ? 0.1 : 0.05;
};
