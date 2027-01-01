/* everything anybody has ever found out, in this canyon or the ones before it. It is kept when the canyon is not */
const KKEY = "foulground-known",
  KN = (() => {
    try {
      const o = JSON.parse(localStorage.getItem(KKEY));
      if (o && o.e) return o;
    } catch {}
    return { e: {}, w: {}, past: [] };
  })(),
  keepK = () => {
    try {
      localStorage.setItem(KKEY, JSON.stringify(KN));
    } catch {}
  };
const LAND9 = {
  flood: [
    "The river, over its banks",
    "It comes in the rains, some years twice running. It takes what stands low, and leaves black ground behind it.",
  ],
  dry: ["A year with no rain", "The streams go thin first, then the barrels. Whoever holds the lake holds everything."],
  marsh: [
    "The marsh, on the move",
    "Up the valley in wet years, back down in dry ones. What it leaves is the best ground there is. It always comes back for it.",
  ],
  gnats: [
    "Gnats",
    "They live where the marsh lives, and come up the valley in the rains. Homes and farms near it get bitten most.",
  ],
  fish: [
    "Fish",
    "Four streams run down to the river, and people fish them without being told to. Once there are about 45 Lowlanders working, a full stream feeds 16 people a year, and it is free. A stream gives less when many people live off it, when homes or farms stand along it, when the city is filthy, and in a dry year. Touch a stream on the map to see how it is doing.",
  ],
  fished: [
    "A stream with nothing in it",
    "Too many people at one end, or too many living along it. Left alone, it fills again.",
  ],
  rot: ["Black grain", "What will not fit under a roof goes black from the bottom up."],
  cold: ["Cold", "Turf and canvas do not keep it out. Cabins and lumber do."],
};
const ENDS9 = {
  fate: ["They came through it", "The thing that was coming came, and most of them were still there in the morning."],
  known: [
    "They came through it, and they know",
    "Both of the things that kept coming back have names, and neither is coming back. They came through the other thing as well.",
  ],
  husk: ["More doors than people", "It came, and there was not enough of a town left to call one."],
  split: ["Three canyons", "They stopped sending each other anything, and then they stopped speaking."],
  outed: ["Nobody was asking you", "Two of the three went their own way."],
  empty: ["Nobody", "The river is still there."],
};
const KB = KINDS.filter((k) => !/^(w[12]|yd\d|st\d)$/.test(k)),
  KCAT = [
    ["sick", "Sicknesses", () => [...Object.keys(SOFT), ...Object.keys(HARD)]],
    ["build", "Buildings", () => KB],
    ["ways", "Ideas", () => Object.keys(WAY)],
    ["hab", "Habits", () => Object.keys(HABITS)],
    ["land", "How it works", () => Object.keys(HOW)],
    ["great", "What comes", () => Object.keys(FATE)],
    ["ends", "Endings", () => Object.keys(ENDS9)],
  ];
const kid = (c, k) => `${c}.${k}`,
  kn = (c, k) => KN.e[kid(c, k)] || 0,
  KTOP = { sick: 3, great: 2 },
  kAll = () => KCAT.reduce((a, [c, , f]) => a + f().length, 0),
  kGot = () => KCAT.reduce((a, [c, , f]) => a + f().filter((k) => kn(c, k)).length, 0);
let toast9 = "",
  toastT = 0;
const learnt = (c, k, n = 1) => {
  if (kn(c, k) >= n) return 0;
  KN.e[kid(c, k)] = n;
  KN.fresh = 1;
  toast9 = `Written down: ${title9(c, k)}`;
  toastT = Date.now();
  return 1;
};
const title9 = (c, k) =>
  c === "sick"
    ? SOFT[k]
      ? kn(c, k) > 1
        ? SOFT[k][0]
        : cap9(SOFT[k][1])
      : kn(c, k) > 2
        ? HARD[k].n
        : HARD[k].l
    : c === "build"
      ? nameOf(k)
      : c === "ways"
        ? WAY[k].n
        : c === "hab"
          ? HABITS[k][0]
          : c === "land"
            ? HOW[k][0]
            : c === "great"
              ? kn(c, k) > 1
                ? FATE[k].n
                : "Something they found"
              : ENDS9[k][0];
function gather() {
  let n = 0;
  const m = Math.max(...S.fi);
  S.wv = S.wv || {};
  for (const k in SOFT) {
    const v = Math.max(...S.L[k]),
      on = v > 0.03;
    if (on && !S.wv[k]) ((KN.w[k] = (KN.w[k] || 0) + 1), n++);
    S.wv[k] = on ? 1 : v > 0.01 ? S.wv[k] : 0;
    const w = KN.w[k] || 0;
    if (w) n += learnt("sick", k, w > 13 ? 3 : w > 4 ? 2 : 1);
  }
  for (const k in HARD) {
    if ((S.out && S.out.told && S.out.k === k) || S.marks.some((q) => q.k === k)) n += learnt("sick", k, 1);
    if (S.know[k]) n += learnt("sick", k, S.know[k] > 2 ? 3 : S.know[k] > 1 ? 2 : 1);
  }
  for (const k of KB)
    if (
      S.B[k] ||
      (k === "yard" && (S.B.yd0 || S.B.yd1)) ||
      (k === "store" && (S.B.st0 || S.B.st2)) ||
      (k === "w0" && (S.B.w1 || S.B.w2))
    )
      n += learnt("build", k);
  for (const d of S.done) if (WAY[d.k]) n += learnt("ways", d.k);
  if (S.fed) n += learnt("ways", "feast");
  for (const k in S.hab) n += learnt("hab", k);
  if (S.t > 0 && S.first == null) for (const k in HOW) if (!kn("land", k) && HOW[k][1]()) n += learnt("land", k);
  if (S.fate.said > 1) n += learnt("great", S.fate.k, S.fate.on || S.fate.done ? 2 : 1);
  if (n) keepK();
}
const past9 = () => {
  gather();
  const o = S.over === "stood" ? (S.win === "both" ? "known" : "fate") : S.over;
  if (ENDS9[o]) learnt("ends", o);
  KN.past.unshift({ n: nm9(), y: year(S), o, p: S.ppl.length });
  KN.past.length = Math.min(KN.past.length, 12);
  keepK();
};
const blank9 = '<span class="blank"></span>';
let kcat = "sick",
  kfrom = "";
const glossary = (c = kcat) => {
  kcat = c;
  KN.fresh = 0;
  keepK();
  const [, name, f] = KCAT.find((q) => q[0] === c),
    L = f(),
    pics = c === "sick" || c === "build" || c === "great";
  veil(
    `<h2>What is known</h2><p class="dim">${kGot()} of ${kAll()}. It is kept from one canyon to the next.</p><div class="kc">${KCAT.map(([k, n, g]) => `<button type="button" data-kcat="${k}" aria-pressed="${k === c}">${n}<small>${g().filter((q) => kn(k, q)).length}/${g().length}</small></button>`).join("")}</div>${
      pics
        ? `<div class="tiles kt">${L.map((k) => {
            const v = kn(c, k),
              t = KTOP[c] || 1;
            return v
              ? `<button type="button" data-kn="${c}.${k}">${c === "build" ? signOf(k) : SIGN9["_" + k]}<b>${title9(c, k)}</b>${t > 1 ? `<small class="pips">${Array.from({ length: t }, (_, i) => `<i${i < v ? ' class="f"' : ""}></i>`).join("")}</small>` : ""}</button>`
              : `<div class="unk">${c === "build" ? signOf(k) : SIGN9["_" + k]}${blank9}</div>`;
          }).join("")}</div>`
        : `<ul class="rows kr">${L.map((k) => (kn(c, k) ? `<li><button type="button" data-kn="${c}.${k}">${title9(c, k)}</button></li>` : `<li>${blank9}</li>`)).join("")}</ul>`
    }${document.body.classList.contains("menu") ? '<button type="button" class="opt" data-menu="back" style="text-align:center"><b>Back</b></button>' : X}`,
    "kn",
  );
};
const entry = (id) => {
  const [c, k] = id.split("."),
    v = kn(c, k),
    row = (h, t) => `<p style="margin:10px 0 0"><span class="dim">${h}</span><br>${t || blank9}</p>`;
  let b = "";
  if (c === "sick")
    b = SOFT[k]
      ? row("What it looks like", `${cap9(SOFT[k][1])}.`) +
        row("What they call it", v > 1 && SOFT[k][0]) +
        row("Where it comes from", v > 2 && SOFT[k][2]) +
        row("Hardly anybody dies of it", `It has gone round ${KN.w[k] || 1} time${(KN.w[k] || 1) > 1 ? "s" : ""}.`)
      : row("What it looks like", `${HARD[k].l}.`) +
        row("Something somebody noticed", v > 0 && KN.e[id] && (v > 1 || S.know?.[k] > 0 || v > 0) && CLUES[k][0]) +
        row("Something else", v > 1 && CLUES[k][1]) +
        row("What it was", v > 2 && `${HARD[k].n}. ${HARD[k].how}`);
  else if (c === "build") b = facts(k === "yard" ? "yard" : k);
  else if (c === "ways")
    b = `<p>${WAYT[k]}.</p><p class="dim">The ${WAY[k].all ? "three of them together" : LEVELS[WAY[k].z]} did it.</p>`;
  else if (c === "hab")
    b = `<p>${HABITS[k][1]}.</p><p class="dim">It takes ${HABITS[k][2]}. Whether it does anything is another matter.</p>`;
  else if (c === "land") b = how9(k);
  else if (c === "great")
    b =
      FATE[k].hint.map((h, i) => (v > 1 || i < 3 ? `<p>${h}</p>` : "")).join("") +
      (v > 1 ? "" : `<p class="dim">Nobody has seen it come.</p>${blank9}`);
  else b = `<p>${ENDS9[k][1]}</p>`;
  veil(
    `${c === "sick" || c === "great" ? `<div class="big9">${SIGN9["_" + k]}</div>` : c === "build" ? `<div class="big9">${signOf(k)}</div>` : ""}<h2>${title9(c, k)}</h2>${b}<button type="button" class="opt" data-kcat="${c}" style="text-align:center;margin-top:14px"><b>Back</b></button>`,
    "kn",
  );
};
/* the front page */
const carry = () => {
  document.body.classList.remove("menu");
  document.body.classList.toggle("first", S.first != null);
  if (S.first != null) {
    if (S.first) startPut(FIRST[S.first]);
    else intro();
  } else if (S.t === 0) settled();
  else if (S.ask) ask();
  else shut();
  draw();
};
