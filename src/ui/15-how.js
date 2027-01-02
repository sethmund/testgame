/* [name, when it is worth telling, what it is, what makes it go up or down, what you can do, how it stands now] */
const HOW = {
  fish: [
    "Fish",
    () => S.catch > 1.5,
    "Four streams leave the river, and there are fish in all of them. The Lowlands fish without being told to, and the catch goes into their food. There is nothing to build and nobody to send.",
    [
      "A full stream feeds 16 people for a year, so all four feed 64",
      "It takes 45 Lowlanders of an age to work to catch all of that. Fewer catch less",
      "A dry year leaves about a third of the catch. A wet one leaves four fifths",
      "Fish breed back by themselves, quickest when a stream is about half full",
      "More Lowlanders, homes and fields within a short walk of the bank, and filth from the city all empty it faster",
    ],
    [
      "Build homes and farms a little way back from the streams",
      "Carry the filth away, or line the pits",
      "Do not count on fish once the Lowlands are crowded. Build farms before then",
    ],
    () =>
      FISH.map((n, q) => [
        cap9(n),
        `${pct(S.fi[q])} full, feeds ${Math.round(fishOf(S, q) * Math.min(1, count(S).w[2] / 45))}`,
        S.fi[q] < 0.35 ? 1 : 0,
      ]).concat([
        [
          "Caught in a year, at this rate",
          `${num(FISH.reduce((a, n, q) => a + fishOf(S, q), 0) * Math.min(1, count(S).w[2] / 45))} food`,
        ],
      ]),
  ],
  marsh: [
    "The marsh",
    () => S.bog > 0.6 || S.bog < 0.24,
    "The low end of the valley is under water some years and not others. Ground the marsh leaves is black, and the best there is.",
    [
      "It comes up the valley in wet years and goes back in dry ones, a little at a time",
      "A farm with the marsh over it grows about a third of what it did",
      "A farm on black ground the marsh has left grows 30% more",
      "Only stilt houses can stand in it. Nothing else can be built or planted there",
    ],
    [
      "Plant up the valley if you want to be safe, and down it if you want more food",
      "Draining it, under Schemes, halves how far it comes, for a while",
    ],
    () => {
      const F = S.land.filter((p) => p.s === "f");
      return [
        [
          "How far up it is",
          S.bog > 0.55 ? "A long way" : S.bog < 0.25 ? "Far back" : "The usual",
          S.bog > 0.55 ? 1 : 0,
        ],
        [
          "It is",
          S.sky === "flood"
            ? "coming up"
            : S.sky === "drought"
              ? "going back"
              : S.bog > 0.43
                ? "going back"
                : S.bog < 0.37
                  ? "coming up a little"
                  : "holding",
        ],
        ["Farms under it", `${F.filter((p) => bogAt(S, p.x, p.y)).length} of ${F.length}`],
      ];
    },
  ],
  gnats: [
    "Gnats",
    () => S.told.gnat != null || S.bite > 0.03,
    "They live in the marsh and come up the valley with the rains. Homes and farms nearest the wet get the worst of them.",
    [
      "A wet year brings the most, and a dry one hardly any",
      "People in huts are bitten more than people in stilt houses",
      "People who are bitten all summer are not well in the autumn. Nobody has agreed on why",
    ],
    [
      "Put Lowland homes further from the marsh",
      "Give everybody a proper house",
      "Nets, or draining the ditches, if anybody has thought of them",
    ],
    () => [
      ["In the air now", S.gnat > 0.6 ? "Thick" : S.gnat > 0.25 ? "Some" : "Hardly any", S.gnat > 0.6 ? 1 : 0],
      [
        "How badly the Lowlands are bitten",
        S.bite > 0.25 ? "Badly" : S.bite > 0.08 ? "Somewhat" : "Hardly",
        S.bite > 0.25 ? 1 : 0,
      ],
    ],
  ],
  flood: [
    "A wet year",
    () => S.wet0 > 0,
    "The river comes over once in a wet year, at the height of the rains. The Lowlands take all of it.",
    [
      "People drown, and more of them if they live in huts",
      "Any farm by the water has about one chance in nine of going",
      "Homes, granaries and yards close to the river can go too. Nearer is worse",
      "The silt it leaves is good for next year",
    ],
    [
      "Each river wall takes 16% off, up to 65%",
      "Stilt houses, instead of huts",
      "Build away from the river. Past about 100 paces, nothing you build is taken",
      "A higher dam, and the bank, under Schemes",
    ],
    () => [
      ["River walls", `${S.B.levee}, for −${Math.round(Math.min(65, 16 * S.B.levee))}%`],
      ["Drowned so far", num(S.tally.flood || 0)],
      ["Lowlanders in huts", say9(S.shsh[2])],
    ],
  ],
  dry: [
    "A dry year",
    () => S.dry0 > 0,
    "No rain, for a whole year. Everything that needs water does less, and the Highlands have the lake.",
    [
      "A farm away from water grows about an eighth of what one beside the river or a stream does",
      "The sawmills do about half, and so do the works",
      "The streams feed a third as many",
      "If the Highlands do not send water down, the other two will hold it against them",
    ],
    [
      "Keep farms beside water",
      "Fill the granaries before it comes",
      "Agree on water, under Trade",
      "Cisterns, once somebody has thought of them",
    ],
    () => {
      const F = S.land.filter((p) => p.s === "f");
      return [
        [
          "This year",
          S.sky === "drought" ? "Dry" : S.sky === "flood" ? "Wet" : "Ordinary",
          S.sky === "drought" ? 1 : 0,
        ],
        ["Farms beside water", `${F.filter((p) => p.wet).length} of ${F.length}`],
      ];
    },
  ],
  rot: [
    "Black grain",
    () => S.told.rot != null,
    "Grain that is not under a roof goes black, and what goes black is gone.",
    [
      "Each granary keeps 210 dry. There is room for 30 without one",
      "Every two weeks, about a tenth of whatever is outside is lost",
      "Some of what is inside goes too, more in a wet year",
      "Granaries that need mending keep less",
    ],
    ["Build another granary before a good harvest, not after", "Smokehouses. Smoked food does not go black"],
    () => [
      ["Grain", num(S.fd[2])],
      ["Dry room", num(dryRoom(S))],
      ["Standing outside", num(Math.max(0, S.fd[2] - dryRoom(S))), S.fd[2] > dryRoom(S) ? 1 : 0],
    ],
  ],
  cold: [
    "Cold",
    () => S.told.cold != null,
    "Turf and canvas do not keep it out. It is worst in the Highlands.",
    ["Cabins burn Highland timber. With no timber, a cabin is a cold room", "Huts have no stove at all"],
    [
      "Build cabins, and see that there is timber for them",
      "A great hearth keeps about 110 people warm, once somebody has thought of it",
    ],
    () => [
      ["Highlanders in huts", say9(S.shsh[0]), S.shsh[0] > 0.3 ? 1 : 0],
      ["Timber the stoves are getting", pct(S.tbH ?? 1), (S.tbH ?? 1) < 0.8 ? 1 : 0],
    ],
  ],
  trust: [
    "Trust",
    () => S.t >= TICKS,
    "How far each level is willing to go along with you, out of 100. It moves slowly toward whatever their lives deserve.",
    [
      "Hunger, sickness, deaths, bad homes, long walks and grudges all pull it down",
      "Below 16 they stop listening. Nothing can be built or agreed there until it is back above 33",
      "If two of the three stay that way, it is over",
      "After year 45 everybody is a little more tired of you",
    ],
    [
      "Keep your promises. Breaking one costs more than keeping it earns",
      "Mend whatever is pulling hardest, below",
      "A meeting hall",
    ],
    () => {
      const n = ["Hunger", "Sickness", "Deaths and grief", "Homes, walking and smoke", "Grudges", "Tired of you"],
        R = [];
      for (const z of [0, 1, 2]) {
        R.push([LEVELS[z], Math.round(S.stand[z]), S.stand[z] < 32 ? 1 : 0]);
        S.con[z]
          .map((v, k) => [v, k])
          .filter((q) => q[0] > 1.5)
          .sort((a, b) => b[0] - a[0])
          .slice(0, 3)
          .forEach(([v, k]) =>
            R.push([`<span class="dim" style="padding-left:14px">${n[k]}</span>`, `−${Math.round(v)}`]),
          );
      }
      return R;
    },
  ],
  grudge: [
    "Grudges",
    () => S.t >= TICKS,
    "What each level holds against each of the others. It is why trade gets difficult.",
    [
      "Going short, being crowded, losing woods, bad tools, sickness and broken words all add to it",
      "Old grudges fade over years, and faster with a market",
      "Past 38, a fifth of what they send goes missing. Past 55, nearly half does",
      "Bad enough, and they stop trading. Eight years with nobody trading at all, and it is over",
    ],
    [
      "Under Trade, touch the line between two of them to see what it is about",
      "Send what they are short of, or make amends",
    ],
    () =>
      PAIRS.map(([a, b]) => {
        const v = Math.max(grudge(S, a, b), grudge(S, b, a));
        return [`${LEVELS[a]} and ${LEVELS[b]}`, Math.round(v), v > 38 ? 1 : 0];
      }),
  ],
  word: [
    "Promises",
    () => S.prom.length > 0 || S.deeds.length > 0,
    "Every five years they all sit down and each asks for something. What you agree to, you have a few years to do.",
    [
      "Buildings count when they are finished, from the day you promised. Losing an old one does not undo it",
      "What you promised goes to the front of the building list",
      "Goods have to be handed over, from Trade or from the promise itself",
      "Late is broken",
    ],
    [
      "Say no to what you cannot do. It costs less than breaking your word, unless you keep saying it",
      "Touch the line at the top of the screen to see how each one is going",
    ],
    () => [["Still to keep", S.prom.length]],
  ],
  sch: [
    "Schemes",
    () => S.done.length > 0 || Object.keys(S.seen).length > 0,
    "Ways of doing things. Each one is a decision: all of it now, or a little more every year. They start at once, and nobody can go back on them.",
    [
      "Each level asks once it has been through something. One at a time",
      "One way is all of it at once. The other is a little more every year",
      "If a bank or a dam gives way, that decision is open again",
    ],
    [
      "Take the quick way when you will not last without it",
      "Take the slow way early",
      "A meeting hall makes the slow ways pay off sooner",
    ],
    () =>
      Object.keys(S.did)
        .filter((k) => has(S, k))
        .map((k) => [
          WAY[k].n,
pct(gd(S, k)),
          0,
        ]),
  ],
  road: [
    "People on the path",
    () => S.tally.came > 0,
    "People come looking for somewhere to live, and wait until there are enough of them to knock. You say where they go.",
    [
      "They come every few years, and a good many at once. More of them when people speak well of this place, when nobody is hungry, and when there is work",
      "Whoever takes them in trusts you a little less, and a good deal less if there are no beds",
      "Hardly anybody moves between the levels afterward. A few families go where there is a great deal of work, slowly",
      "A very dry year anywhere brings a great many at once",
    ],
    [
      "Build beds before they come",
      "Send them where there is work",
      "Sending them back costs you nothing today. Fewer come after",
    ],
    () => [
      ["Came so far", num(S.tally.came)],
      ["Sent back", num(S.sent9 || 0)],
      ["Waiting on the path", num(S.path || 0)],
      [
        "What they say of this place",
        S.name > 0.8 ? "go there" : S.name > 0.55 ? "maybe" : S.name > 0.3 ? "be careful" : "keep walking",
        S.name < 0.4 ? 1 : 0,
      ],
    ],
  ],
  major: [
    "Major builds",
    () => year(S) >= 45,
    "One big thing for each level, under Build. It is paid for bit by bit, out of that level’s own stores.",
    [
      "Nobody can start one before year 50",
      "It takes lumber and iron as they come in, for nine years at the quickest. If there is not enough, it goes slower",
      "It goes at half pace while something else on that level is waiting for the same thing",
      "Anything you mark to be built first gets its lumber and iron before the major build does",
      "It does nothing until it is finished",
      "Once it is, it wants a little iron every year, or it rusts and does less",
      "The first time you start one, the other two levels hold it against you and against them",
    ],
    [
      "Build a lumber yard and an iron store in that level first",
      "Start the one that helps with whatever they say is coming",
    ],
    () => [0, 1, 2].map((z) => [PROJ[z].n, S.pj[z].v >= 1 ? "finished" : S.pj[z].v ? pct(S.pj[z].v) : "not started"]),
  ],
  great: [
    "What is coming",
    () => S.fate.said > 1 || year(S) > 15,
    "Every canyon has one thing on its way: a great flood, a great drought or a great sickness. It takes a long time to get here, and it does come.",
    [
      "From the gate you can see the lake, the marks on the rock and the lamps up the valley. All three come and go in ordinary years",
      "One of them slowly stops going all the way back. Sometimes another looks as if it has, for ten or twenty years, and then it does",
      "About fifteen years before it comes, somebody works it out and says so. That much is always true",
      "Half ready is not ready. Below about three quarters, hardly any town lives through it, and the great sickness wants more than that",
    ],
    [
      "Look at the notches for each of them. It is the short years that tell you, not the long ones",
      "Buildings, schemes, major builds and trade all say what they would be worth when the worst comes",
      "Major builds take nine years, and nobody can start one before year 50. Waiting to be told leaves time for one",
      "Once they know what it is, everybody turns out, and whatever is built only for that costs half",
    ],
    () =>
      S.fate.said > 1
        ? [[FATE[S.fate.k].n, S.fate.on ? "here" : "coming"]]
        : SIGNS.map((k) => [VIEW9[k].n, ["as it should be", "a little out", "a long way out", "as bad as anybody remembers", "past anything"][lev9(S, k)]]),
  ],
  goods: [
    "Timber, lumber and iron",
    () => S.B.saw > 0 && S.t > 0,
    "The Lowlands cut timber, the Midlands saw it, and everybody builds with the lumber. The Highlands dig ore, and the Midlands make iron of it. Each level can only build with what is in its own stores.",
    [
      "How much moves is whatever has been agreed under Trade",
      "Stoves and furnaces are fed timber before the saws are",
      "Everything standing needs a little lumber and iron every year to mend it",
      "A store that is full stops filling",
    ],
    [
      "If timber is piling up in the Lowlands, agree to send more, or build a sawmill",
      "If the saws are idle, build timber camps",
      "Under Stores you can see where every bit of it went",
    ],
    () => [
      ["Timber at the camps", num(S.Rw[2])],
      ["Timber waiting for the saws", num(S.Rw[1]), S.Rw[1] < 4 ? 1 : 0],
      ["The saws are running", pct(S.sawn ?? 1), (S.sawn ?? 1) < 0.5 ? 1 : 0],
      ["Lumber, in all three", num(S.tm)],
      ["Iron, in all three", num(S.ir)],
    ],
  ],
  tools: [
    "Tools",
    () => S.B.works > 0 && S.t > TICKS,
    "Most of what the works make is tools. They wear out, so the Highlands and Lowlands need more every year.",
    [
      "With no tools the fields grow about a third less, and the mine digs about half as much",
      "The works need ore, timber and hands, and do less without any of them",
      "If more is promised than the works can make, everybody gets less",
    ],
    [
      "Agree on tools, under Trade",
      "Build another works, or feed the ones you have",
      "Under Rules, the works can make more tools and less iron",
    ],
    () => [
      ["The Highlands have", `${pct(Math.min(1, S.tl[0]))} of what they need`, S.tl[0] < 0.6 ? 1 : 0],
      ["The Lowlands have", `${pct(Math.min(1, S.tl[2]))} of what they need`, S.tl[2] < 0.6 ? 1 : 0],
      ["The works are held up by", S.held === "nothing" ? "nothing" : S.held || "nothing"],
    ],
  ],
  walk: [
    "Walking to work",
    () => S.B.cabin + S.B.barr + S.B.stilt > 0,
    "People live where you put the houses, and walk to the nearest work from there.",
    [
      "Once the walk is more than about an eighth of the day, some people will not take the bed. Past a third, nobody will",
      "Time spent walking is not spent working",
      "A well or a market close by makes people put up with a longer walk",
    ],
    [
      "Put homes near the mine, the works or the fields, but not so near a works that they breathe it",
      "The card says how long the walk is before you build",
    ],
    () => LEVELS.map((l, z) => [l, `${Math.round(S.walk[z])}% of the day`, S.walk[z] > 17 ? 1 : 0]),
  ],
  shack: [
    "Shacks and huts",
    () => Math.max(...S.shk) > 3,
    "Anybody without a bed puts something up for themselves, near their work. It costs you nothing at first.",
    [
      "Sickness gets round faster in them, and more people die of it",
      "Nobody sleeps well in one, and it shows in the work, on every level",
      "There are always more babies in them",
      "In the Highlands they freeze, in the Midlands they burn, and in the Lowlands they drown",
      "After about year 12, people start to blame you for them",
    ],
    [
      "Build homes, close enough to work that people will use them",
      "Empty beds and full shacks at the same time means the beds are too far away",
    ],
    () =>
      LEVELS.map((l, z) => [
        l,
        `${num(Math.round(S.shk[z]))} people, ${num(Math.round(S.free[z] || 0))} beds free`,
        S.shsh[z] > 0.35 ? 1 : 0,
      ]),
  ],
  mend: [
    "Mending",
    () => S.cond < 0.93,
    "Everything you build wears. A little lumber and iron goes on it every year, before anything new is built.",
    [
      "When there is not enough, everything does less: homes hold fewer, granaries keep less, fields grow less",
      "Badly enough, and buildings fall in",
    ],
    ["Keep a little lumber in every level", "Pull down what you do not use"],
    () => [["How sound everything is", pct(S.cond), S.cond < 0.8 ? 1 : 0]],
  ],
  filth: [
    "Filth and smoke",
    () => S.filth > 0.3 || S.smk > 0.1,
    "What a city leaves behind it. The more people and the fewer beds, the more there is.",
    [
      "It ends up downstream, in the fields and in the fish",
      "More than two works, and what they leave in the river costs the Lowlands some of the harvest",
      "Smoke from a works carries further than the ring you see when you place one",
      "The Lowlands know whose it is",
    ],
    [
      "Wells and bathhouses, near where people live",
      "The chores, under Rules",
      "Keep barracks well away from the works",
    ],
    () => [
      [
        "Filth in the city",
        S.filth > 0.6 ? "Everywhere" : S.filth > 0.3 ? "A good deal" : "Not much",
        S.filth > 0.6 ? 1 : 0,
      ],
      ["Harvest lost to the works", say9(S.slag || 0), S.slag > 0.1 ? 1 : 0],
      ["Harvest lost to filth", say9(S.sour || 0), S.sour > 0.1 ? 1 : 0],
    ],
  ],
};
const how9 = (k) => {
  const h = HOW[k];
  return `<p>${h[2]}</p>${inG() ? rows9("Now", h[5]()) : ""}${part9("How it works", h[3])}${part9("What you can do", h[4])}`;
};
const thing3 = (q) => {
  const f = S.fi[q],
    n = S.near9?.[q] || 0,
    c = count(S),
    W = Math.min(1, c.w[2] / 45),
    D = [
      ["Lowlanders fishing", 0.12 + Math.min(0.55, c.z[2] / 900)],
      ["Homes and fields along it", n],
      ["Filth from the city", 0.2 * S.filth],
    ].filter((d) => d[1] * W * f > 0.01),
    up = 0.9 * f * (1 - f) + 0.025,
    go = up - D.reduce((a, d) => a + d[1] * f * W, 0);
  veil(
    `<h2>${cap9(FISH[q])}</h2><p${f < 0.18 ? ' class="bad"' : ""}>${f < 0.18 ? "It is fished out." : f < 0.4 ? "The fish are getting small." : f < 0.7 ? "There are fish in it, if you are patient." : "You could walk across on the fish."} People fish it by themselves, and it costs nothing.</p>${rows9("Now", [["Fish left in it", pct(f), f < 0.35 ? 1 : 0], ["Feeds", `${Math.round(fishOf(S, q) * W)} people a year, of 16`], ...(S.sky === "drought" ? [["It is a dry year", "a third of the catch", 1]] : []), ...(W < 1 ? [["Not enough people to fish it", `${pct(W)} of the catch`, 1]] : [])])}${rows9("In a year, at this rate", [["Fish breeding", `+${Math.round(up * 100)}%`, -1], ...D.map(([h, v]) => [h, `−${Math.max(1, Math.round(v * f * W * 100))}%`, 1]), ["So it is", go > 0.015 ? "filling up" : go < -0.015 ? "emptying" : "holding steady", go < -0.015 ? 1 : go > 0.015 ? -1 : 0]])}<div class="act2" style="grid-template-columns:1fr 1.6fr"><button type="button" data-shut>Leave it</button><button type="button" data-how="fish">How fish work</button></div>`,
    "thing",
  );
};
// what is in the river, whose it is, and what it does further down. What it does to people is for them to notice
const thing5 = () => {
  const c = count(S),
    m = murk(S),
    w = cinder(S),
    a = [
      ["People in the city, and how crowded they are", (c.z[1] / 900) ** 0.6 * Math.min(1.6, c.n ? c.z[1] / Math.max(6, S.beds[1]) : 0) * [1.35, 0.85, 0.42][S.pol.pits] * (1 - 0.6 * S.bathd) * dn9(S, "lined", 0.55) * dn9(S, "pipe", 0.7) * (1 - 0.25 * S.served[1]) * (0.85 + 0.2 * S.close[1] + 0.5 * S.shsh[1])],
      ["The works", Math.min(0.2, S.B.works * 0.011) + 0.14 * hm(S, "night")],
    ],
    t = Math.max(0.01, a.reduce((q, x) => q + x[1], 0)),
    say = m > 0.75 ? "You can hear it. It has stopped sounding like water." : m > 0.45 ? "The Lowlands have started letting it stand in a bucket overnight. Something settles." : m > 0.15 ? "It goes past the city blue on one side and not on the other." : w > 0.2 ? "There are black streaks in it below the works." : "You can see the stones.";
  veil(
    `<h2>The river, below the city</h2><p class="${m > 0.45 ? "bad" : ""}">${say}</p>${
      m > 0.05 || w > 0.05
        ? rows9("Where the filth comes from", a.filter((x) => x[1] / t > 0.03).sort((x, y) => y[1] - x[1]).map(([h, v]) => [h, pct(v / t), 0]))
        : ""
    }${rows9("What it is doing further down", [
      ["Harvest, from filth", S.sour > 0.005 ? `−${pct(S.sour)}` : "nothing", S.sour > 0.05 ? 1 : 0],
      ["Harvest, from the works", S.slag > 0.005 ? `−${pct(S.slag)}` : "nothing", S.slag > 0.05 ? 1 : 0],
      ["Fish, every year", S.filth > 0.05 ? `−${Math.max(1, Math.round(20 * S.filth * Math.min(1, c.w[2] / 45)))}%` : "nothing", S.filth > 0.4 ? 1 : 0],
      ["The Lowlands", S.filth > 0.3 ? "know whose it is" : "have not said anything", S.filth > 0.3 ? 1 : 0],
    ])}<div class="act2" style="grid-template-columns:1fr 1.6fr"><button type="button" data-shut>Leave it</button><button type="button" data-how="filth">What can be done</button></div>`,
    "thing",
  );
};
const thing6 = () =>
  veil(
    `<h2>The pyre</h2><p>This is where they burn the dead. You told them to, under Rules. It is lit whenever somebody has died, and they put it up well away from the houses.</p><div class="act2" style="grid-template-columns:1fr 1.6fr"><button type="button" data-shut>Leave it</button><button type="button" data-pol="dead">Change the rule</button></div>`,
    "thing",
  );
const thing4 = () =>
  veil(
    `<h2>The marsh</h2><p>${S.bog > 0.55 ? "It has come up a long way. It will go back when the wet years do." : S.bog < 0.25 ? "It has gone back further than anybody remembers." : "It comes up in wet years and goes back in dry ones."}</p>${rows9("Now", HOW.marsh[5]())}<div class="act2" style="grid-template-columns:1fr 1.6fr"><button type="button" data-shut>Leave it</button><button type="button" data-how="marsh">How the marsh works</button></div>`,
    "thing",
  );
window.onMapDrag = (x, y) => {
  if (open === "put") putAt(x, y);
};
window.mapReady = () => {
  MAP.reset();
  MAP.sync(S, 1);
  if (S.first != null && open === "put") startPut(FIRST[S.first]);
};
window.mapFailed = () => {
  $("#book").hidden = false;
  draw();
};
