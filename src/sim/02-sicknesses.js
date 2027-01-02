//ILL
// Every sickness. None of them has a name until the end. Six wear people down for as long as they live badly; six come for everybody
const SOFT = {
  quick: [
    "Quickhand",
    "up all night, then too weak to stand",
    "Flies, from the filth to the plate.",
    (S, z, q) => S.filth * (q.rain ? 1.4 : 0.8) * [0.3, 1, 0.95][z],
  ],
  rye: [
    "Crow Rye",
    "saying the walls were breathing",
    "It was the grain, gone damp in the store.",
    (S, z, q) => Math.min(1.2, q.mo[z] / 9) * (1 + 0.6 * (S.ryeN || 0)) * (S.sky === "flood" ? 1.5 : 0.4),
  ],
  bell: [
    "Bellringer",
    "in bed the same day as the neighbors",
    "Too many to a room, breathing each other.",
    (S, z, q) => clampN((q.crowd[z] - 0.75) * 1.7, 0, 1.5) * (q.rain ? 1.2 : 0.7),
  ],
  dregs: [
    "Dregs",
    "keeping nothing down",
    "The last few inches of the barrel.",
    (S, z) => (S.sky === "drought" ? 1.25 : 0.12) * [0.15, 1, 1][z],
  ],
  gold: [
    "Ditch Gold",
    "yellow in the eyes by morning",
    "Rats. They came for the grain and stayed for the filth.",
    (S, z, q) => Math.min(1.2, S.filth * 0.75 * (0.4 + q.mo[z] / 8)) * [0.4, 1, 0.9][z],
  ],
  third: [
    "Thirdnight",
    "shaking every third night",
    "Gnats, up from the marsh and off whatever the flood left standing.",
    (S, z) => [0, 0.12, 0.5 + S.silt * 4][z],
  ],
  court: [
    "Sweetheart’s Itch",
    "scratching, and not saying why",
    "Each other. It went wherever anybody went courting, and home again.",
    () => 1,
  ],
};
// D: half months ill. cf: how many of those it kills with nobody ready. R: how many each one gives it to, level by level
const HARD = {
  moth: {
    n: "Pale Moth",
    l: "Pale marks",
    D: 1,
    cf: 0.3,
    quick: 1,
    how: "On the breath, to anybody who had never had it. It left when it ran out of them.",
    omen: "A family off the road says the last place they stopped was empty.",
    R: (S, q) => [4.6, 7.5 * Math.min(1.5, 0.75 + q.crowd[1] * 0.3), 4.4],
    air: 1,
  },
  glass: {
    n: "Glasswater",
    l: "They cannot stop drinking",
    D: 1,
    cf: 0.4,
    quick: 1,
    how: "A dry season of filth, washed into the water by the first rain.",
    omen: "The river has a skin on it below the city.",
    R: (S, q) => [0.7, 0.5 + 4.2 * S.filth, 0.6 + 4 * S.filth * (1 - 0.4 * S.bank)],
  },
  kneel: {
    n: "The Kneeling",
    l: "Black sores",
    D: 1,
    cf: 0.44,
    quick: 1,
    how: "The flood dug up ground that somebody had buried something in.",
    omen: "The flood has opened up some old ground, and it is black.",
    R: () => [0.3, 0.6, 0.8],
  },
  thorn: {
    n: "Thornface",
    l: "Thorns on the face",
    D: 1,
    cf: 0.38,
    quick: 1,
    how: "Skin and bedding, once there was no water to wash with.",
    omen: "They are sleeping four to a blanket, and nobody has washed one since the rains.",
    R: (S, q) => [1.7, 1.9 * Math.min(1.7, q.crowd[1]) * (S.sky === "drought" ? 1.35 : 1), 1.9],
    air: 1,
  },
  lodger: {
    n: "The Lodger",
    l: "The thin ones",
    D: 22,
    cf: 0.4,
    how: "It slept in people for years, and woke when they went hungry or were packed too close.",
    omen: "There is a cough in the shacks that does not go when the rains do.",
    R: (S, q) => [2.2, 3 * Math.min(1.7, q.crowd[1]) * (1 + 2 * S.hunger[1]), 2.6 * (1 + 2 * S.hunger[2])],
    air: 1,
  },
  ember: {
    n: "Slow Ember",
    l: "They talk all night",
    D: 2,
    cf: 0.36,
    quick: 1,
    how: "Food and water, by way of people who felt perfectly well.",
    omen: "Two houses that share a cook have both been up all night.",
    R: (S) => [1.5, 1.4 + 1.5 * S.filth, 1.3 + 1.2 * S.filth],
    air: 1,
  },
  vow: {
    n: "The Long Promise",
    l: "A sore that goes away",
    D: 34,
    cf: 0.4,
    how: "It went from husband to wife and from wife to husband, and now and then to somebody else, and it took years to say so.",
    omen: "Two weddings have been called off, and neither family will say why.",
    R: (S, q) => {
      const m = [1, 0.66, 1.25][S.pol.court || 0];
      return [2.3 * m, (3.1 + 0.8 * S.mktd) * m, 2.7 * m];
    },
  },
};
// the one thing that would end it. Nobody can know that until it is done
const CURE = {
  moth: {
    h: "It would take all of it",
    p: (S) =>
      `They say whoever lived through it carries the answer in their blood, dried and breathed in. ${S.lead[S.cz].n} of the ${LEVELS[S.cz]} has a child who lived.`,
    y: ["Take the blood", "If they are right, nobody has it again. The child dies"],
    f: (S) => {
      const z = S.cz;
      trust(S, z, -34);
      S.lead[z].temper = 2;
      for (const b of [0, 1, 2])
        if (b !== z) {
          trust(S, b, 5);
          hurt(S, z, b, 4, 24);
        }
      return `The child went out under the old tree with two people it trusted. By the end of the month nobody had the marks.`;
    },
  },
  thorn: {
    h: "It lives in the bedding",
    p: (S) =>
      `In the straw, and in the walls behind the straw. They say you would have to burn every home in the ${LEVELS[S.cz]}.`,
    y: ["Burn them", "If they are right, nobody has it again. They sleep outside until it is built back"],
    f: (S) => {
      const z = S.cz;
      lose(S, z, 0.7);
      S.shk[z] *= 0.3;
      S.wood = Math.max(0.03, S.wood - 0.05);
      trust(S, z, -26);
      return `They carried out the old and the babies, and lit it. It burnt for two days.`;
    },
  },
  lodger: {
    h: "A mold on the wet grain",
    p: () =>
      "The ones who ate it because they had nothing else are the ones who got fatter again. It would take nearly all the grain there is.",
    y: ["Let the grain rot", "If they are right, nobody has it again. Nine tenths of the food is gone"],
    f: (S) => {
      S.fd = S.fd.map((v) => v * 0.1);
      [0, 1, 2].forEach((z) => trust(S, z, z === 2 ? -22 : -10));
      return "They wetted it down and shut the doors on it, and later they ate what was growing there. Nobody has got thinner since. Not from that.";
    },
  },
  ember: {
    h: "They look perfectly well",
    p: () =>
      "Everybody who ever got up from it still has it, they say. They cook for people. It goes wherever they go, so they would have to go somewhere else.",
    y: ["Send them all away", "If they are right, nobody has it again. Most of them are grown and strong"],
    f: (S) => {
      let n = 0;
      S.ppl = S.ppl.filter((p) => {
        if ((p.h || p.c) && !p.i) {
          n++;
          return false;
        }
        return true;
      });
      [0, 1, 2].forEach((z) => trust(S, z, -14));
      return `${n} of them went up over the rim before it was light, so that nobody would have to watch. Everybody watched.`;
    },
  },
  vow: {
    h: "Everybody would have to say who",
    p: (S) =>
      "It goes from one to the next, and never any other way. If everybody grown stood up and said who, all of them on the same night, it would have nowhere left to go.",
    y: [
      "Ring the bell, and make them say",
      "If they are right, nobody has it again. Nobody forgets what they heard, either",
    ],
    f: (S) => {
      for (const a of [0, 1, 2]) {
        trust(S, a, -15);
        for (const b of [0, 1, 2]) if (a !== b) sore(S, a, b, 3, 13);
      }
      return "It took until it was light. There are families who have changed which side of the river they live on.";
    },
  },
  glass: {
    h: "It is in the bed of the river",
    p: (S) =>
      `One great push of clean water would scour it to the rock. ${S.lead[0].n} says it took years to fill that lake.`,
    y: ["Empty the lake", "If they are right, nobody has it again. It goes through the Lowlands on its way"],
    f: (S) => {
      S.lake = 0.05;
      S.dam = Math.max(1, S.dam - 0.5);
      S.lakeless = S.t + TICKS * 4;
      let n = 0;
      S.ppl = S.ppl.filter((p) => {
        if (p.z === 2 && S.r() < 0.025) {
          n++;
          return false;
        }
        return true;
      });
      S.tally.flood += n;
      trust(S, 0, -26);
      trust(S, 2, -12);
      return `It went brown, and then white, and then clear. You could see the stones. ${n} in the Lowlands did not get out of the way.`;
    },
  },
  kneel: {
    h: "Nothing lives under slag",
    p: () =>
      "Whatever died in that ground is not finished. There is plenty of slag. You would have to put it on all of the black mud, and nothing much would grow there again.",
    y: ["Bury the black ground", "If they are right, nobody has it again. A fifth of every harvest is gone for good"],
    f: (S) => {
      S.slag = 0.2;
      trust(S, 2, -24);
      return "They came down with it in carts until there was no black left, only gray. Nobody has knelt since. Nothing has come up, either.";
    },
  },
};
// some of them leave a door open for another. Always the same ones, in every canyon. The words are what anybody would notice, and no more
const OPENS = {
  moth: {
    lodger: "The thin ones are mostly the ones who still have the pale marks.",
    thorn: "It went first to the houses that had buried somebody with the pale marks.",
  },
  glass: {
    lodger: "Nobody who drank all those buckets ever got properly fat again. Now they are thinner.",
    ember: "The ones up talking all night are the ones who could not stop drinking.",
  },
  kneel: { lodger: "He got up off his knees, that year. He has not got up this year." },
  thorn: { vow: "They noticed it on the scarred ones first. The scarred ones had noticed already." },
  vow: { lodger: "It is in the same beds. They have hardly had time to change the straw." },
  ember: { moth: "The cook’s houses had it first, and had it worst." },
  lodger: { ember: "The thin ones do not sleep now, either." },
};
const opened = (p, k) => !!(p.wk && OPENS[p.wk]?.[k]);
