/* one thing at a time, and somebody who wants it. The years do not start until all five are down */
const WANTED = [
  () =>
    `${S.lead[2].n} has walked the bank twice and says the ground is black all the way down. Where does the first farm go?`,
  () => `They have carried one sack of seed since spring. ${S.lead[2].n} wants a roof over it before anybody gets one.`,
  () => "Everything from here on is made of wood. Where do they start cutting?",
  () =>
    `You cannot build anything out of a tree. ${S.lead[1].n} has a saw, and wants the river to push it. Everybody will have to come here for lumber, which ${S.lead[1].n} has also noticed.`,
  () =>
    `${S.lead[0].n} went up past the falls and came back with a rock. It is a heavy rock. Some of them are staying up there.`,
  () =>
    `The river comes off the cliff hard enough to turn a wheel. ${S.lead[1].n} says somebody has to melt the rock, and it may as well be here.`,
];
const settled = () =>
  veil(
    `<h2>${nm9()}</h2><p>Three places now, and one river. What each of them has is theirs, and the others have to ask. You keep them asking nicely.</p><p>They are sleeping under whatever they could carry, as close to work as they can get. Better homes are up to you.</p><h3 style="font-size:21px;margin-top:10px">What they noticed on the way in</h3>${ground()}<p class="dim">Something is coming, a long way off yet. Come through it, or put a name to what makes them ill, and you have won.</p><button type="button" class="opt" data-start style="text-align:center"><b>Year 1</b></button>`,
    "intro",
  );
// the rest of the bar turns up when there is something to do with it
const TURNUP = [
  [
    "deals",
    () => S.t >= TICKS,
    "They have started counting",
    "Each level is keeping a list of what it sends and what comes back. Trade is where you see it, and where you sit two of them down.",
    "deals",
  ],
  [
    "ways",
    () => Object.keys(S.un).some((k) => k[0] === "_"),
    "Somebody asked how things are done here",
    "Nobody had decided. Rules is where you decide. There will be more to decide as it comes up.",
    "way9",
  ],
  [
    "sch",
    () => seen().length > 0,
    "An idea",
    "People have started having ideas about how to live here. Some of them are good. They will be under Schemes.",
    "sch",
  ],
  ["acc", () => S.t >= TICKS * 0.5, "", "", ""],
];
function begin(fresh) {
  S = (!fresh && load()) || newGame((Math.random() * 1e9) | 0, 1, KN.last);
  // so that the next one is not this one again
  const hard = Object.keys(HARD).filter((k) => !S.never.includes(k));
  KN.last = { hard, dealt: S.dealt ? KN.last?.dealt || [hard] : [hard, ...(KN.last?.dealt || [])].slice(0, 3) };
  S.dealt = 1;
  keepK();
  document.body.classList.toggle("first", S.first != null);
  S.skies = S.skies || [];
  play = false;
  slow = false;
  if (window.MAP) {
    MAP.reset();
    MAP.sync(S, 1);
  }
  draw();
  if (fresh) carry();
  else menu();
}
// at 12x the years go by too fast to read, so more of them stop the clock
const GOES = {
  coming: ["See what it would take", () => coming()],
  way9: ["See what there is to decide", () => ways()],
  word: ["See what you promised", () => promised()],
  deals: ["Look at the deals", () => dealings()],
  ways: ["How the sick are treated", () => policy("sick")],
  sch: ["See what can be done", () => schemes()],
  count: ["See the count", () => tally2()],
  build0: ["Build in the Highlands", () => build(0)],
  build1: ["Build in the Midlands", () => build(1)],
  build2: ["Build in the Lowlands", () => build(2)],
};
