/* what is worth stopping for. 2 always stops you, 1 only when the years are going by too fast to read. [what was said, how much it matters, what it is called, where to go about it, years before it is said again] */
const STOP = [
  [/^The river came over/, 2, "The river came over", "build2", 3],
  [/^The rains did not come/, 1.5, "No rain", "", 5],
  [/^The wall went/, 2, "The dam has gone", "", 0],
  [/have stopped listening to you/, 2, "They have turned their backs", "count", 0],
  [/will hear you out again/, 2, "They will hear you out", "", 0],
  [/^It has gone\./, 2, "It has gone", "build1", 0],
  [/roof came down in the mine/, 1.5, "The roof came down", "build0", 10],
  [/^It went up from the third|^A fire went through/, 2, "Fire", "build1", 4],
  [/died hungry/, 2, "They are dying of hunger", "build2", 7],
  [/barns will not last/, 2, "Not enough put by", "build2", 6],
  [/keeping back a quarter/, 2, "Short sacks", "deals", 5],
  [/^The slope came down/, 1.5, "The hill moved", "", 6],
  [/speaks for the/, 1, "A new voice", "", 6],
  [/froze/, 1, "The cold", "build0", 5],
  [/thin harvest/, 1, "A thin harvest", "build2", 5],
  [/went black/, 1, "Rot", "build2", 6],
  [/^One in \d/, 1, "Something is going round", "ways", 3],
  [/left the city to look/, 1, "People are leaving", "", 6],
  [/settled on Lowland/, 1, "They have moved in", "build1", 8],
  [/Nobody has come down/, 1, "An empty road", "", 0],
  [/started trading/, 1, "Trading again", "deals", 0],
  [/^The first /, 1, "Something new", "", 0],
];
const VARY = [
  [
    /^The rains did not come\.$/,
    [
      "The rains did not come.",
      "It clouded over twice, and that was all.",
      "The river is down to its stones.",
      "Nobody has had to wipe their feet since spring.",
      "The Lowlands have started looking at the lake.",
    ],
  ],
  [
    /^A thin harvest\.$/,
    [
      "A thin harvest.",
      "It all fitted in one cart.",
      "They finished bringing it in before lunch.",
      "There is plenty of straw.",
    ],
  ],
  [
    /^The (\w+) and the (\w+) have shaken on it\.$/,
    [
      "The $1 and the $2 have shaken on it.",
      "The $1 and the $2 have agreed, and one of them smiled.",
      "It is settled between the $1 and the $2, for now.",
      "The $1 and the $2 have written it down twice, so that each can keep one.",
    ],
  ],
  [
    /^One in (\w+) in the (\w+) cannot stand up\. Hardly.*$/,
    [
      "One in $1 in the $2 cannot stand up. Hardly any of them will die of it, and nothing is getting done.",
      "One in $1 in the $2 is in bed, and the rest are carrying soup.",
      "Half the doors in the $2 are shut. It is one in $1, and it feels like more.",
      "One in $1 in the $2 is ill. They are bored, mostly, and very loud about it.",
    ],
  ],
  [
    /^The roof came down in the mine\. (\d+) were under it\.$/,
    [
      "The roof came down in the mine. $1 were under it.",
      "The rock came down where they had lit the fire. $1 did not come out.",
      "There was a noise under the hill. $1 people have not come home from it.",
      "They lost a tunnel today, and the $1 who were in it.",
    ],
  ],
  [
    /^(\d+) from the city have settled on Lowland ground\. Nobody.*$/,
    [
      "$1 from the city have settled on Lowland ground. Nobody asked the Lowlands.",
      "$1 more have come down from the city with a tent and a stove. The Lowlands were using that field.",
      "There are $1 new fires in the Lowlands, and city people sitting round them.",
      "The Lowlands woke up to $1 new neighbors.",
    ],
  ],
  [
    /^The river came over the Lowlands\. Nobody drowned\..*$/,
    [
      "The river came over the Lowlands. Nobody drowned. The silt will be good next year.",
      "The river has been in the houses again. Everybody got up a ladder in time.",
      "It came over in the night, and went back by morning. It took the washing.",
    ],
  ],
  [
    /^The river came over the Lowlands\. (\d+) drowned\..*$/,
    [
      "The river came over the Lowlands. $1 drowned. The silt will be good next year.",
      "It came over in the night. $1 people were asleep when it did.",
      "The river took $1 from the Lowlands. It will be a good year for beans.",
    ],
  ],
  [
    /^It has gone\. (\d[\d,]*) had it and (\d[\d,]*) died\. (.*)$/,
    [
      "It has gone. $1 had it and $2 died. $3",
      "Nobody new has it. $1 had it, and $2 are not here any more. $3",
      "It stopped, the way it started, without telling anybody. $1 had it. $2 died. $3",
    ],
  ],
  [
    /^(\d+) of the (\d+) who were lent have gone home\.$/,
    [
      "$1 of the $2 who were lent have gone home.",
      "The year is up. $1 of the $2 have gone home, with opinions.",
      "$1 of the $2 went home. The others have met somebody.",
    ],
  ],
  [
    /^The slope came down in the rain, with (\d+) people on it\.$/,
    [
      "The slope came down in the rain, with $1 people on it.",
      "The burned hill let go in the rain. $1 were living on it.",
      "Where the pines were, the hill moved. $1 people were under the part that moved.",
    ],
  ],
  [
    /^There is more grain than dry floor\..*$/,
    [
      "There is more grain than dry floor. The rest is standing outside, and it went black from the bottom.",
      "They ran out of roof before they ran out of grain. The rest has gone black.",
      "The pile outside the granary has started to steam.",
    ],
  ],
  [
    /^The gnats have come right up the valley\..*$/,
    [
      "The gnats have come right up the valley. People are eating with scarves on.",
      "You can hear the gnats from indoors.",
      "Everybody in the Lowlands is waving. They are not being friendly.",
    ],
  ],
  [
    /^(\d+) died hungry\.$/,
    [
      "$1 died hungry.",
      "$1 people did not get to the next harvest.",
      "There was not enough. $1 of them had less than that.",
    ],
  ],
  [
    /^What is in the barns will not last.*$/,
    [
      "What is in the barns will not last to the next harvest.",
      "Somebody has counted the sacks, and then counted the people.",
      "They have started sweeping the barn floor and keeping what they sweep.",
    ],
  ],
  [
    /^Another piece of the woods is down\..*$/,
    [
      "Another piece of the woods is down. You can see the river from further off.",
      "They have finished clearing it. The birds have moved to the next one.",
      "There is a new field where the woods were. It is mostly stumps.",
    ],
  ],
  [
    /^The (\w+) never got what they were promised\.$/,
    [
      "The $1 never got what they were promised.",
      "The $1 waited, and then they stopped waiting.",
      "The $1 have taken your name off something.",
      "Nobody in the $1 is surprised, which is not a compliment.",
    ],
  ],
  [
    /^(\S+) has crossed something off a list\.$/,
    [
      "$1 has crossed something off a list.",
      "$1 has told everybody that you said it, and then did it.",
      "$1 shook your hand and forgot to let go.",
      "$1 has stopped mentioning it.",
    ],
  ],
  [
    /^The (\w+) sent (.*) to the (\w+) overnight(.*)\. They were paid before they set off\.$/,
    [
      "The $1 sent $2 to the $3 overnight$4. They were paid before they set off.",
      "$2 came to the $3 from the $1 in the dark$4, paid for.",
      "The $1 found $2 for the $3$4. They counted what they were given twice.",
    ],
  ],
  [
    /^(\d+) froze in the turf houses by the mine\.$/,
    [
      "$1 froze in the turf houses by the mine.",
      "They dug the turf houses out in the morning. $1 had not woken up.",
      "The stoves went out up there. $1 people died of it.",
    ],
  ],
  [
    /^A fire went through the shacks\. (.*)$/,
    [
      "A fire went through the shacks. $1",
      "Somebody’s supper took a whole row of shacks with it. $1",
      "The shacks burned until there was a gap wide enough to stop it. $1",
    ],
  ],
  [
    /^Nobody has come down the path this year\..*$/,
    [
      "Nobody has come down the path this year. People talk.",
      "The path has grass on it.",
      "Whoever was coming has heard something, and gone round.",
    ],
  ],
  [
    /^A farm went with it\.$/,
    ["A farm went with it.", "There is a gate standing in the river, and no farm behind it."],
  ],
  [
    /^The river has a skin on it below the city\.$/,
    ["The river has a skin on it below the city.", "You can write your name on the river.", "The ducks have left."],
  ],
  [/^(\d+) people put something up.*$/, ["$&"]],
];
function vary(S, t) {
  for (let i = 0; i < VARY.length; i++) {
    const [re, L] = VARY[i],
      m = re.exec(t);
    if (!m) continue;
    S.vn = S.vn || {};
    const n = (S.vn[i] = (S.vn[i] ?? ((S.rs || 0) >>> 0) % L.length) + 1);
    const v = L[n % L.length].replace(/\$(\d)/g, (_, d) => m[+d] ?? "");
    return v[0].toUpperCase() + v.slice(1);
  }
  return t;
}
// what they say when they want something. Three ways of saying each, and never the same one twice running
const WHYS = {
  cabin: [
    "We are sleeping under turf, and it is not a figure of speech.",
    "# people woke up with grass in their hair.",
    "Somebody’s washing line took part of the roof with it.",
  ],
  w0: [
    "We walk to the lake with a bucket. The lake walks back with it frozen.",
    "It is a long way to go for a wash, and people have stopped going.",
  ],
  hearth: [
    "We buried people last winter who only needed to be warm.",
    "We would like one fire that is nobody’s turn to look after.",
  ],
  cist: [
    "Everybody drank our water last time it was dry. We would like some we can put a lid on.",
    "The lake went down last time, and it went down to them, not to us.",
  ],
  mine: ["There are more of us than there is room to swing at.", "We are taking turns with the rock."],
  barr: [
    "# of us are in shacks. You can hear next door blink.",
    "# people are living in something they made on a Sunday.",
    "It rained in my house. I would like to live in one where it does not. So would # others.",
    "The shacks have started leaning on each other.",
  ],
  w1: [
    "There is one well, and a line for it, and a fight in the line.",
    "People are drinking from the river, because the river has no line.",
    "We have four families to a bucket.",
  ],
  bath: [
    "You must have noticed the smell. We have stopped noticing, and that is what worries us.",
    "Somebody was refused at a wedding.",
    "There is a color people go, and we have all gone it.",
  ],
  far: [
    "When people fall ill they lie down between the ones who have not.",
    "The beds are full, and so is the floor next to them.",
  ],
  mkt: [
    "We buy bread off a wall.",
    "There were three fights about a turnip.",
    "I bought a fish through a window. It was not a fish shop. It was only a window.",
  ],
  hall: ["We decide everything in the road, and carts keep coming through it.", "The last meeting was on some stairs."],
  stilt: [
    "# of us are sleeping at the height of the river.",
    "The floor was wet on Tuesday, and it had not rained.",
    "# of us know the river better than we would like.",
  ],
  w2: ["We drink what the city has finished with.", "The water has a taste, and it is the Midlands."],
  gran: [
    "It went black in the open while we stood and looked at it.",
    "We grew it twice, once in the field and once on the pile.",
  ],
  levee: [
    "The river has been in our kitchens. We would like it to knock.",
    "It leaves a line on the wall. We hang pictures from it.",
  ],
  farm: [
    "There are people down here with nothing to dig.",
    "We have more hands than ground, and they are getting into things.",
  ],
  smoke: ["We could keep fish, if there were somewhere to hang them.", "Nobody can eat that much fish on a Monday."],
};
const said5 = (S, k, z, was) => {
  const L = WHYS[k];
  if (!L) return was;
  S.vs = S.vs || {};
  const n = (S.vs[k] = (S.vs[k] ?? (S.r() * L.length) | 0) + 1);
  return L[n % L.length].replace("#", Math.max(2, Math.round(S.shk[z])));
};
const note = (S, w, h, p, z, kind, go, more) => {
  S.pop.push({ w, h, p, z, kind, go: go || "", more: more || "", t: S.t });
  if (S.pop.length > 6) S.pop.shift();
};
const tell = (S, text0, kind, z) => {
  const text = vary(S, text0);
  S.news.push({ y: year(S), text, kind, z });
  if (S.news.length > 60) S.news.shift();
  if (S.quiet) return;
  const last = S.pop[S.pop.length - 1];
  for (const [re, w, h, go, gap] of STOP)
    if (re.test(text0)) {
      if (S.t - (S.told["stop" + h] ?? -9999) < gap * TICKS) return;
      S.told["stop" + h] = S.t;
      if (last && last.t === S.t && last.z === z) {
        last.p += " " + text;
        last.w = Math.max(last.w, w);
        return;
      }
      note(S, w, h, text, z, kind, go);
      return;
    }
  if (last && last.t === S.t && last.z === z && kind === "bad") last.p += " " + text;
};
